import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStudentPin, validateEditReason } from "@/lib/auth";
import { demoDeleteSlot, demoUpdateSlot } from "@/lib/demo-store";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { sendAuditAlert } from "@/lib/telegram";
import {
  formatTimeHHMM,
  formatVNDayLabel,
  getDateForWeekDay,
  isFutureWeek,
  timeToMinutes,
} from "@/lib/time";
import type { ScheduleSlot, Topic } from "@/lib/types";

const patchSlotSchema = z.object({
  day_of_week: z.coerce.number().int().min(2).max(8).optional(),
  start_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).optional(),
  end_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).optional(),
  subject: z.string().trim().min(1).optional(),
  slot_type: z.enum(["fixed", "study"]).optional(),
  topic_id: z.string().uuid().nullable().optional(),
  target_count: z.coerce.number().int().min(0).max(200).optional(),
  target_indices: z.array(z.coerce.number().int().min(1)).optional(),
  notes: z.string().trim().nullable().optional(),
  edit_reason: z.string().optional().default(""),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireStudentPin(req);
  if (authError) return authError;

  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = patchSlotSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const result = demoUpdateSlot(id, {
        day_of_week: parsed.data.day_of_week,
        start_time: parsed.data.start_time,
        end_time: parsed.data.end_time,
        subject: parsed.data.subject,
        slot_type: parsed.data.slot_type,
        topic_id: parsed.data.topic_id,
        target_count: parsed.data.target_count,
        target_indices: parsed.data.target_indices,
        notes: parsed.data.notes,
        edit_reason: parsed.data.edit_reason,
      });
      if (!result) {
        return NextResponse.json(
          { error: "Không tìm thấy ca học." },
          { status: 404 }
        );
      }
      if ("error" in result) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      return NextResponse.json({
        slot: result.slot,
        notified: result.notified,
        demoMode: true,
      });
    }

    const supabase = getSupabaseAdmin();
    const { data: existingData, error: fetchErr } = await supabase
      .from("schedule_slots")
      .select("*, topic:topics(*)")
      .eq("id", id)
      .single();

    if (fetchErr || !existingData) {
      return NextResponse.json(
        { error: "Không tìm thấy ca học." },
        { status: 404 }
      );
    }

    const prev = existingData as ScheduleSlot & { topic: Topic | null };
    const futureWeek = isFutureWeek(prev.week_start_date);
    const editReason = validateEditReason(parsed.data.edit_reason);
    if (!futureWeek && !editReason) {
      return NextResponse.json(
        { error: "Lý do sửa ca học phải có ít nhất 10 ký tự." },
        { status: 400 }
      );
    }
    const nextStart = formatTimeHHMM(
      parsed.data.start_time ?? prev.start_time
    );
    const nextEnd = formatTimeHHMM(parsed.data.end_time ?? prev.end_time);

    if (timeToMinutes(nextEnd) <= timeToMinutes(nextStart)) {
      return NextResponse.json(
        { error: "Giờ kết thúc phải lớn hơn giờ bắt đầu." },
        { status: 400 }
      );
    }

    const nextSlotType = parsed.data.slot_type ?? prev.slot_type;
    const isStudy = nextSlotType === "study";
    const nextDay = parsed.data.day_of_week ?? prev.day_of_week;
    const nextSubject = parsed.data.subject ?? prev.subject;
    const nextTopicId = isStudy
      ? parsed.data.topic_id !== undefined
        ? parsed.data.topic_id
        : prev.topic_id
      : null;

    const nextIndices = isStudy
      ? parsed.data.target_indices !== undefined
        ? Array.from(new Set(parsed.data.target_indices)).sort((a, b) => a - b)
        : prev.target_indices ?? []
      : [];

    const nextTargetCount = isStudy
      ? parsed.data.target_indices !== undefined
        ? nextIndices.length > 0
          ? nextIndices.length
          : parsed.data.target_count ?? 0
        : parsed.data.target_count ?? prev.target_count
      : 0;

    const nextNotes =
      parsed.data.notes !== undefined ? parsed.data.notes || null : prev.notes;

    const { data: updated, error: updateErr } = await supabase
      .from("schedule_slots")
      .update({
        day_of_week: nextDay,
        start_time: nextStart,
        end_time: nextEnd,
        subject: nextSubject,
        slot_type: nextSlotType,
        topic_id: nextTopicId,
        target_count: nextTargetCount,
        target_indices: nextIndices,
        notes: nextNotes,
      })
      .eq("id", id)
      .select("*, topic:topics(*)")
      .single();

    if (updateErr || !updated) {
      return NextResponse.json(
        { error: updateErr?.message ?? "Không thể cập nhật ca học" },
        { status: 500 }
      );
    }

    const prevTime = `${formatTimeHHMM(prev.start_time)}-${formatTimeHHMM(
      prev.end_time
    )}`;
    const nextTime = `${nextStart}-${nextEnd}`;
    const changes: string[] = [];

    if (prev.subject !== nextSubject) {
      changes.push(`đổi môn ${prev.subject} → ${nextSubject}`);
    }
    if (prevTime !== nextTime) {
      changes.push(`đổi giờ ${prevTime} → ${nextTime}`);
    }
    if (prev.day_of_week !== nextDay) {
      const oldDate = getDateForWeekDay(prev.week_start_date, prev.day_of_week);
      const newDate = getDateForWeekDay(prev.week_start_date, nextDay);
      changes.push(
        `chuyển ngày ${formatVNDayLabel(oldDate)} → ${formatVNDayLabel(
          newDate
        )}`
      );
    }
    if (prev.target_count !== nextTargetCount) {
      changes.push(
        `đổi mục tiêu từ ${prev.target_count} bài → ${nextTargetCount} bài`
      );
    }
    if (
      JSON.stringify(prev.target_indices ?? []) !== JSON.stringify(nextIndices)
    ) {
      const oldList =
        prev.target_indices?.length > 0
          ? prev.target_indices.map((i) => `#${i}`).join(", ")
          : "chưa chọn";
      const newList =
        nextIndices.length > 0
          ? nextIndices.map((i) => `#${i}`).join(", ")
          : "chưa chọn";
      changes.push(`bài tập [${oldList}] → [${newList}]`);
    }
    if (prev.topic_id !== nextTopicId) {
      changes.push(
        `chuyên đề "${prev.topic?.title ?? "Không có"}" → "${
          updated.topic?.title ?? "Không có"
        }"`
      );
    }
    if (changes.length === 0) {
      changes.push("cập nhật ghi chú / chi tiết ca học");
    }

    const slotDate = getDateForWeekDay(prev.week_start_date, nextDay);
    const dayLabel = formatVNDayLabel(slotDate);
    const changeSummary = `Ca ${nextSubject} ${nextTime}: ${changes.join("; ")}`;

    if (!futureWeek && editReason) {
      await supabase.from("schedule_audit_logs").insert({
        action_type: "UPDATE_SLOT",
        subject: nextSubject,
        day_label: dayLabel,
        change_summary: changeSummary,
        edit_reason: editReason,
      });

      await sendAuditAlert({
        changeSummary,
        editReason,
        dayLabel,
      });
    }

    return NextResponse.json({ slot: updated, notified: !futureWeek });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lỗi server" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireStudentPin(req);
  if (authError) return authError;

  try {
    const { id } = await params;
    const body = (await req.json().catch(() => ({}))) as {
      edit_reason?: string;
    };

    if (!isSupabaseConfigured()) {
      const result = demoDeleteSlot(id, body?.edit_reason);
      if (!result) {
        return NextResponse.json(
          { error: "Không tìm thấy ca học." },
          { status: 404 }
        );
      }
      if ("error" in result) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      return NextResponse.json({
        deleted: true,
        notified: result.notified,
        demoMode: true,
      });
    }

    const supabase = getSupabaseAdmin();
    const { data: existingData } = await supabase
      .from("schedule_slots")
      .select("*, topic:topics(*)")
      .eq("id", id)
      .single();

    if (!existingData) {
      return NextResponse.json(
        { error: "Không tìm thấy ca học." },
        { status: 404 }
      );
    }

    const prev = existingData as ScheduleSlot & { topic: Topic | null };
    const futureWeek = isFutureWeek(prev.week_start_date);
    const editReason = validateEditReason(body?.edit_reason);
    if (!futureWeek && !editReason) {
      return NextResponse.json(
        { error: "Lý do xóa ca học phải có ít nhất 10 ký tự." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("schedule_slots")
      .delete()
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!futureWeek && editReason) {
      const slotDate = getDateForWeekDay(prev.week_start_date, prev.day_of_week);
      const dayLabel = formatVNDayLabel(slotDate);
      const timeRange = `${formatTimeHHMM(prev.start_time)}-${formatTimeHHMM(
        prev.end_time
      )}`;
      const changeSummary = `Xóa ca ${prev.subject} ${timeRange}${
        prev.topic ? ` (${prev.topic.title})` : ""
      }`;

      await supabase.from("schedule_audit_logs").insert({
        action_type: "DELETE_SLOT",
        subject: prev.subject,
        day_label: dayLabel,
        change_summary: changeSummary,
        edit_reason: editReason,
      });

      await sendAuditAlert({
        changeSummary,
        editReason,
        dayLabel,
      });
    }

    return NextResponse.json({ deleted: true, notified: !futureWeek });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lỗi server" },
      { status: 500 }
    );
  }
}
