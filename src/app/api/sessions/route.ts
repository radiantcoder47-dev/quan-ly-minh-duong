import { NextResponse } from "next/server";
import { demoGetSessions } from "@/lib/demo-store";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { addDays, formatTimeHHMM, getVNNow, getWeekStartDate } from "@/lib/time";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date");
    const weekStartParam = searchParams.get("weekStart");
    const limitParam = Number(searchParams.get("limit") || "50");

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ...demoGetSessions({
          date: dateParam,
          weekStart: weekStartParam,
          limit: Math.min(limitParam, 100),
        }),
        demoMode: true,
      });
    }

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("session_logs")
      .select("*, slot:schedule_slots(*, topic:topics(*))")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });

    if (dateParam) {
      query = query.eq("date", dateParam);
    } else if (weekStartParam) {
      const ws = getWeekStartDate(weekStartParam);
      const we = addDays(ws, 6);
      query = query.gte("date", ws).lte("date", we);
    } else {
      query = query.limit(Math.min(limitParam, 100));
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const logs = (data ?? []).map((item) => ({
      ...item,
      slot: item.slot
        ? {
            ...item.slot,
            start_time: formatTimeHHMM(item.slot.start_time),
            end_time: formatTimeHHMM(item.slot.end_time),
          }
        : null,
    }));

    return NextResponse.json({
      logs,
      todayDate: getVNNow().dateStr,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lỗi tải nhật ký" },
      { status: 500 }
    );
  }
}
