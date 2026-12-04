import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStudentPin, validateEditReason } from "@/lib/auth";
import { demoRollover } from "@/lib/demo-store";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { sendAuditAlert } from "@/lib/telegram";
import { formatTimeHHMM, formatVNDayLabel, getDateForWeekDay } from "@/lib/time";
import type { ScheduleSlot } from "@/lib/types";

const rolloverSchema = z.object({
  source_slot_id: z.string().uuid(),
  target_slot_id: z.string().uuid(),
  problem_indices: z.array(z.coerce.number().int().min(1)).default([]),
  remaining_count: z.coerce.number().int().min(1).default(1),
  edit_reason: z.string(),
});

export async function POST(req: Request) {
  const authError = requireStudentPin(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const parsed = rolloverSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu dời bài không hợp lệ." },
        { status: 400 }
      );
    }

    const editReason = validateEditReason(parsed.data.edit_reason);
    if (!editReason) {
      return NextResponse.json(
        { error: "Lý do dời bài phải có ít nhất 10 ký tự." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const updated = demoRollover({
        target_slot_id: parsed.data.target_slot_id,
        problem_indices: parsed.data.problem_indices,
        remaining_count: parsed.data.remaining_count,
        edit_reason: editReason,
      });
      if (!updated) {
        return NextResponse.json(
          { error: "Không tìm thấy ca học đích để dời bài." },
          { status: 404 }
        );
      }
      return NextResponse.json({ slot: updated, demoMode: true });
    }

    const supabase = getSupabaseAdmin();
    const { data: targetData, error: targetErr } = await supabase
      .from("schedule_slots")
      .select("*")
      .eq("id", parsed.data.target_slot_id)
      .single();

    if (targetErr || !targetData) {
      return NextResponse.json(
        { error: "Không tìm thấy ca học đích để dời bài." },
        { status: 404 }
      );
    }

    const target = targetData as ScheduleSlot;
    const mergedIndices = Array.from(
      new Set([...(target.target_indices ?? []), ...parsed.data.problem_indices])
    ).sort((a, b) => a - b);

    const nextTargetCount =
      mergedIndices.length > 0
        ? Math.max(mergedIndices.length, target.target_count)
        : target.target_count + parsed.data.remaining_count;

    const { data: updated, error: updateErr } = await supabase
      .from("schedule_slots")
      .update({
        target_indices: mergedIndices,
        target_count: nextTargetCount,
      })
      .eq("id", target.id)
      .select("*")
      .single();

    if (updateErr || !updated) {
      return NextResponse.json(
        { error: updateErr?.message ?? "Không thể cập nhật ca học đích" },
        { status: 500 }
      );
    }

    const targetDate = getDateForWeekDay(
      target.week_start_date,
      target.day_of_week
    );
    const dayLabel = formatVNDayLabel(targetDate);
    const timeRange = `${formatTimeHHMM(target.start_time)}-${formatTimeHHMM(
      target.end_time
    )}`;
    const movedDesc =
      parsed.data.problem_indices.length > 0
        ? parsed.data.problem_indices.map((i) => `#${i}`).join(", ")
        : `${parsed.data.remaining_count} bài`;

    const changeSummary = `Dời bài nợ (${movedDesc}) vào ca ${target.subject} ${timeRange} (mục tiêu mới: ${nextTargetCount} bài)`;

    await supabase.from("schedule_audit_logs").insert({
      action_type: "UPDATE_SLOT",
      subject: target.subject,
      day_label: dayLabel,
      change_summary: changeSummary,
      edit_reason: editReason,
    });

    await sendAuditAlert({
      changeSummary,
      editReason,
      dayLabel,
    });

    return NextResponse.json({ slot: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lỗi server" },
      { status: 500 }
    );
  }
}
