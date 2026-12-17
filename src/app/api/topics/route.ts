import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStudentPin } from "@/lib/auth";
import { demoCreateTopic, demoGetTopics } from "@/lib/demo-store";
import { sortTopicsForDisplay } from "@/lib/study-helpers";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { formatTimeHHMM, formatVNDayLabel, getDateForWeekDay, getVNNow } from "@/lib/time";
import type { ScheduledSlotReference, ScheduleSlot, Topic } from "@/lib/types";

const createTopicSchema = z.object({
  subject: z.string().trim().min(1, "Vui lòng chọn môn học"),
  title: z.string().trim().min(2, "Tên chuyên đề tối thiểu 2 ký tự"),
  problem_url: z.string().trim().optional().nullable(),
  total_problems: z.coerce.number().int().min(1).max(500),
  edit_reason: z.string().optional(),
});

export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ...demoGetTopics(), demoMode: true });
    }
    const supabase = getSupabaseAdmin();
    const vnNow = getVNNow();

    const [{ data: topics, error: topicsErr }, { data: weekSlots }] =
      await Promise.all([
        supabase
          .from("topics")
          .select("*")
          .order("subject", { ascending: true })
          .order("created_at", { ascending: true }),
        supabase
          .from("schedule_slots")
          .select("*")
          .eq("week_start_date", vnNow.weekStartDate)
          .eq("slot_type", "study")
          .not("topic_id", "is", null),
      ]);

    if (topicsErr) {
      return NextResponse.json({ error: topicsErr.message }, { status: 500 });
    }

    const scheduleMap: Record<
      string,
      Record<string, ScheduledSlotReference[]>
    > = {};

    for (const slot of (weekSlots ?? []) as ScheduleSlot[]) {
      if (!slot.topic_id) continue;
      if (!scheduleMap[slot.topic_id]) scheduleMap[slot.topic_id] = {};
      const slotDate = getDateForWeekDay(
        slot.week_start_date,
        slot.day_of_week
      );
      const ref: ScheduledSlotReference = {
        slot_id: slot.id,
        day_of_week: slot.day_of_week,
        day_label: formatVNDayLabel(slotDate),
        start_time: formatTimeHHMM(slot.start_time),
        end_time: formatTimeHHMM(slot.end_time),
      };
      for (const idx of slot.target_indices ?? []) {
        const key = String(idx);
        if (!scheduleMap[slot.topic_id][key]) {
          scheduleMap[slot.topic_id][key] = [];
        }
        scheduleMap[slot.topic_id][key].push(ref);
      }
    }

    const enriched = sortTopicsForDisplay(
      ((topics ?? []) as Topic[]).map((t) => ({
        ...t,
        scheduled_indices_this_week: scheduleMap[t.id] ?? {},
      }))
    );

    return NextResponse.json({
      topics: enriched,
      weekStartDate: vnNow.weekStartDate,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Lỗi tải danh sách chuyên đề",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const authError = requireStudentPin(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const parsed = createTopicSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const topic = demoCreateTopic({
        subject: parsed.data.subject,
        title: parsed.data.title,
        problem_url: parsed.data.problem_url || null,
        total_problems: parsed.data.total_problems,
      });
      return NextResponse.json({ topic, demoMode: true }, { status: 201 });
    }

    const supabase = getSupabaseAdmin();
    const { data: created, error } = await supabase
      .from("topics")
      .insert({
        subject: parsed.data.subject,
        title: parsed.data.title,
        problem_url: parsed.data.problem_url || null,
        total_problems: parsed.data.total_problems,
        completed_indices: {},
        status: "in_progress",
      })
      .select("*")
      .single();

    if (error || !created) {
      return NextResponse.json(
        { error: error?.message ?? "Không thể tạo chuyên đề mới" },
        { status: 500 }
      );
    }

    return NextResponse.json({ topic: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lỗi server" },
      { status: 500 }
    );
  }
}
