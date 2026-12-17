import { NextResponse } from "next/server";
import { demoGetTinProgress } from "@/lib/demo-store";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { computeTinProgressStats } from "@/lib/tin-progress";
import { getVNNow } from "@/lib/time";
import type { ScheduleSlot, Topic } from "@/lib/types";

export async function GET() {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ...demoGetTinProgress(),
        demoMode: true,
      });
    }

    const vnNow = getVNNow();
    const supabase = getSupabaseAdmin();

    const [{ data: topicsData, error: tErr }, { data: weekSlotsData, error: sErr }] =
      await Promise.all([
        supabase
          .from("topics")
          .select("*")
          .eq("subject", "TIN")
          .order("created_at", { ascending: true }),
        supabase
          .from("schedule_slots")
          .select("*")
          .eq("week_start_date", vnNow.weekStartDate)
          .eq("subject", "TIN")
          .eq("slot_type", "study"),
      ]);

    if (tErr) {
      return NextResponse.json({ error: tErr.message }, { status: 500 });
    }
    if (sErr) {
      return NextResponse.json({ error: sErr.message }, { status: 500 });
    }

    const stats = computeTinProgressStats({
      tinTopics: (topicsData ?? []) as Topic[],
      thisWeekTinSlots: (weekSlotsData ?? []) as ScheduleSlot[],
      todayDate: vnNow.dateStr,
    });

    return NextResponse.json(stats);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Lỗi tính thống kê tiến độ Tin học",
      },
      { status: 500 }
    );
  }
}
