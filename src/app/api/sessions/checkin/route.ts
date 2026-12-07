import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStudentPin } from "@/lib/auth";
import { demoCheckinSession, demoGetSlotWithTopic } from "@/lib/demo-store";
import { findFreeMakeupSlots, isTopicTrackedSlot } from "@/lib/study-helpers";
import { syncCompletedProblemsToTopic } from "@/lib/study-sync";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { sendStudyCheckinAlert } from "@/lib/telegram";
import {
  addDays,
  formatTimeHHMM,
  formatVNDayLabel,
  getDateForWeekDay,
  getVNNow,
  timeToMinutes,
} from "@/lib/time";
import type {
  MakeupSlotSuggestion,
  RolloverSuggestion,
  ScheduleSlot,
  Topic,
} from "@/lib/types";

const checkinSchema = z.object({
  slot_id: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  completed_problem_indices: z
    .array(z.coerce.number().int().min(1))
    .default([]),
  actual_completed_count: z.coerce.number().int().min(0).optional(),
  completed: z.boolean().optional(),
  excuse_category: z.string().trim().nullable().optional(),
  excuse_note: z.string().trim().nullable().optional(),
});

export async function POST(req: Request) {
  const authError = requireStudentPin(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const parsed = checkinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu nghiệm thu không hợp lệ." },
        { status: 400 }
      );
    }

    const vnNow = getVNNow();
    const dateStr = parsed.data.date || vnNow.dateStr;
    if (!isSupabaseConfigured()) {
      const result = demoCheckinSession({
        slot_id: parsed.data.slot_id,
        date: dateStr,
        completed_problem_indices: parsed.data.completed_problem_indices,
        actual_completed_count: parsed.data.actual_completed_count,
        completed: parsed.data.completed,
        excuse_category: parsed.data.excuse_category,
        excuse_note: parsed.data.excuse_note,
      });
      if ("error" in result) {
        return NextResponse.json(
          { error: result.error },
          { status: result.status }
        );
      }
      const slotInfo = demoGetSlotWithTopic(parsed.data.slot_id);
      if (slotInfo) {
        await sendStudyCheckinAlert({
          slot: slotInfo.slot,
          topic: slotInfo.topic,
          dateStr,
          status: result.session.status === "completed" ? "completed" : "incomplete",
          actualCompletedCount: result.session.actual_completed_count,
          completedIndices: result.session.completed_problem_indices,
          excuseCategory: result.session.excuse_category,
          excuseNote: result.session.excuse_note,
        });
      }
      return NextResponse.json({ ...result, demoMode: true });
    }

    const supabase = getSupabaseAdmin();

    const { data: slotData, error: slotErr } = await supabase
      .from("schedule_slots")
      .select("*, topic:topics(*)")
      .eq("id", parsed.data.slot_id)
      .single();

    if (slotErr || !slotData) {
      return NextResponse.json(
        { error: "Không tìm thấy ca học." },
        { status: 404 }
      );
    }

    const slot = slotData as ScheduleSlot & { topic: Topic | null };
    const topicTracked = isTopicTrackedSlot(slot);

    const uniqueCompleted = topicTracked
      ? Array.from(new Set(parsed.data.completed_problem_indices)).sort(
          (a, b) => a - b
        )
      : [];

    const actualCount = topicTracked
      ? parsed.data.actual_completed_count !== undefined
        ? Math.max(parsed.data.actual_completed_count, uniqueCompleted.length)
        : uniqueCompleted.length
      : 0;

    const isCompleted = topicTracked
      ? parsed.data.completed === false
        ? false
        : slot.target_count === 0 || actualCount >= slot.target_count
      : parsed.data.completed !== undefined
      ? parsed.data.completed
      : true;

    if (!isCompleted) {
      if (!parsed.data.excuse_category?.trim()) {
        return NextResponse.json(
          {
            error: topicTracked
              ? "Số bài hoàn thành chưa đạt mục tiêu, vui lòng chọn nhóm lý do."
              : "Ca học chưa hoàn thành, vui lòng chọn nhóm lý do.",
          },
          { status: 400 }
        );
      }
      if (!parsed.data.excuse_note?.trim()) {
        return NextResponse.json(
          {
            error: topicTracked
              ? "Số bài hoàn thành chưa đạt mục tiêu, vui lòng nhập ghi chú giải trình ngắn."
              : "Ca học chưa hoàn thành, vui lòng nhập ghi chú giải trình ngắn.",
          },
          { status: 400 }
        );
      }
    }

    const { data: existingLog } = await supabase
      .from("session_logs")
      .select("*")
      .eq("slot_id", slot.id)
      .eq("date", dateStr)
      .maybeSingle();

    const alreadyCheckedIn =
      Boolean(existingLog?.checked_in_at) ||
      existingLog?.status === "completed" ||
      existingLog?.status === "incomplete";

    if (alreadyCheckedIn) {
      return NextResponse.json(
        {
          error:
            "Ca học này đã được xác nhận nghiệm thu trước đó và đã khóa, không thể xác nhận lại.",
          alreadyCheckedIn: true,
          session: existingLog,
        },
        { status: 409 }
      );
    }

    const nowIso = new Date().toISOString();
    const { data: savedLog, error: logErr } = await supabase
      .from("session_logs")
      .upsert(
        {
          slot_id: slot.id,
          date: dateStr,
          started_at: existingLog?.started_at ?? nowIso,
          checked_in_at: nowIso,
          status: isCompleted ? "completed" : "incomplete",
          actual_completed_count: actualCount,
          completed_problem_indices: uniqueCompleted,
          excuse_category: isCompleted
            ? null
            : parsed.data.excuse_category ?? null,
          excuse_note: isCompleted ? null : parsed.data.excuse_note ?? null,
        },
        { onConflict: "slot_id,date" }
      )
      .select("*")
      .single();

    if (logErr || !savedLog) {
      return NextResponse.json(
        { error: logErr?.message ?? "Không thể lưu kết quả nghiệm thu" },
        { status: 500 }
      );
    }

    const updatedTopic = await syncCompletedProblemsToTopic({
      supabase,
      topicId: slot.topic_id,
      completedIndices: uniqueCompleted,
      dateStr,
    });

    await sendStudyCheckinAlert({
      slot,
      topic: updatedTopic ?? slot.topic,
      dateStr,
      status: isCompleted ? "completed" : "incomplete",
      actualCompletedCount: actualCount,
      completedIndices: uniqueCompleted,
      excuseCategory: isCompleted ? null : parsed.data.excuse_category ?? null,
      excuseNote: isCompleted ? null : parsed.data.excuse_note ?? null,
    });

    // Tìm gợi ý Auto-Rollover (cho ca theo chuyên đề) & Đề xuất giờ rảnh học bù
    let rolloverSuggestion: RolloverSuggestion | null = null;
    let makeupSuggestions: MakeupSlotSuggestion[] = [];
    if (!isCompleted) {
      if (topicTracked) {
        const doneSet = new Set(uniqueCompleted);
        const remainingIndices = (slot.target_indices ?? []).filter(
          (idx) => !doneSet.has(idx)
        );
        const remainingCount = Math.max(
          remainingIndices.length,
          slot.target_count - actualCount
        );

        if (remainingCount > 0) {
          const nextWeekStart = addDays(slot.week_start_date, 7);
          const { data: candidateSlots } = await supabase
            .from("schedule_slots")
            .select("*")
            .eq("subject", slot.subject)
            .eq("slot_type", "study")
            .in("week_start_date", [slot.week_start_date, nextWeekStart])
            .neq("id", slot.id);

          const upcoming = ((candidateSlots ?? []) as ScheduleSlot[])
            .map((c) => ({
              slot: c,
              slotDate: getDateForWeekDay(c.week_start_date, c.day_of_week),
            }))
            .filter(({ slot: c, slotDate }) => {
              if (slotDate > dateStr) return true;
              if (slotDate === dateStr) {
                return (
                  timeToMinutes(c.start_time) > timeToMinutes(slot.end_time)
                );
              }
              return false;
            })
            .sort((a, b) => {
              if (a.slotDate !== b.slotDate) {
                return a.slotDate.localeCompare(b.slotDate);
              }
              return (
                timeToMinutes(a.slot.start_time) -
                timeToMinutes(b.slot.start_time)
              );
            });

          if (upcoming.length > 0) {
            const best = upcoming[0];
            rolloverSuggestion = {
              target_slot_id: best.slot.id,
              target_date: best.slotDate,
              day_label: formatVNDayLabel(best.slotDate),
              start_time: formatTimeHHMM(best.slot.start_time),
              end_time: formatTimeHHMM(best.slot.end_time),
              subject: best.slot.subject,
              remaining_indices: remainingIndices,
              remaining_count: remainingCount,
            };
          }
        }
      }

      if (!topicTracked || !rolloverSuggestion) {
        const nextWeekStart = addDays(slot.week_start_date, 7);
        const { data: allWeekSlots } = await supabase
          .from("schedule_slots")
          .select("*")
          .in("week_start_date", [slot.week_start_date, nextWeekStart]);

        makeupSuggestions = findFreeMakeupSlots({
          sourceSlot: slot,
          sourceDate: dateStr,
          allSlots: (allWeekSlots ?? []) as ScheduleSlot[],
          maxSuggestions: 3,
        });
      }
    }

    return NextResponse.json({
      session: savedLog,
      topic: updatedTopic,
      rolloverSuggestion,
      makeupSuggestions,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lỗi server" },
      { status: 500 }
    );
  }
}
