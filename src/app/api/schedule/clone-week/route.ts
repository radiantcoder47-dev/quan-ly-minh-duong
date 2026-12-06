import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStudentPin } from "@/lib/auth";
import { demoCloneWeek } from "@/lib/demo-store";
import { prepareClonedSlotPayload } from "@/lib/study-sync";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { isTopicTrackedSubject } from "@/lib/study-helpers";
import { formatVNDayMonth, getWeekStartDate } from "@/lib/time";
import type { ScheduleSlot, Topic } from "@/lib/types";

const cloneWeekSchema = z.object({
  source_week_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  target_week_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  replace_existing: z.boolean().optional().default(true),
  edit_reason: z.string().optional(),
});

export async function POST(req: Request) {
  const authError = requireStudentPin(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const parsed = cloneWeekSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu sao chép tuần không hợp lệ." },
        { status: 400 }
      );
    }

    const sourceWeek = getWeekStartDate(parsed.data.source_week_start);
    const targetWeek = getWeekStartDate(parsed.data.target_week_start);

    if (sourceWeek === targetWeek) {
      return NextResponse.json(
        { error: "Tuần nguồn và tuần đích không được trùng nhau." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const result = demoCloneWeek({
        source_week_start: sourceWeek,
        target_week_start: targetWeek,
        replace_existing: parsed.data.replace_existing,
      });
      if ("error" in result) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      return NextResponse.json({ ...result, demoMode: true });
    }

    const supabase = getSupabaseAdmin();
    const { data: sourceSlotsData, error: fetchErr } = await supabase
      .from("schedule_slots")
      .select("*, topic:topics(*)")
      .eq("week_start_date", sourceWeek)
      .order("day_of_week", { ascending: true })
      .order("start_time", { ascending: true });

    if (fetchErr) {
      return NextResponse.json({ error: fetchErr.message }, { status: 500 });
    }

    const sourceSlots = (sourceSlotsData ?? []) as Array<
      ScheduleSlot & { topic: Topic | null }
    >;

    if (sourceSlots.length === 0) {
      return NextResponse.json(
        {
          error: `Tuần bắt đầu ${formatVNDayMonth(
            sourceWeek
          )} chưa có lịch nào để sao chép.`,
        },
        { status: 400 }
      );
    }

    if (parsed.data.replace_existing) {
      await supabase
        .from("schedule_slots")
        .delete()
        .eq("week_start_date", targetWeek);
    }

    const payloads = sourceSlots.map((slot) =>
      prepareClonedSlotPayload(slot, slot.topic, targetWeek)
    );

    const { data: inserted, error: insertErr } = await supabase
      .from("schedule_slots")
      .insert(payloads)
      .select("id");

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    const needNewTopicCount = payloads.filter(
      (p) =>
        p.slot_type === "study" &&
        (Boolean(p.topic_id) || isTopicTrackedSubject(p.subject)) &&
        p.target_count === 0
    ).length;

    // Lập/sao chép lịch tuần mới không ghi vào Nhật ký chỉnh sửa
    return NextResponse.json({
      clonedCount: inserted?.length ?? payloads.length,
      needNewTopicCount,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lỗi server" },
      { status: 500 }
    );
  }
}
