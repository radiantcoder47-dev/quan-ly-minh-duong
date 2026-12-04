import { NextResponse } from "next/server";
import { demoGetAudits } from "@/lib/demo-store";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { getVNDayRangeUTC } from "@/lib/time";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = Math.min(Number(searchParams.get("limit") || "50"), 100);
    const dateParam = searchParams.get("date");

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        logs: demoGetAudits({ limit, date: dateParam }),
        demoMode: true,
      });
    }

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from("schedule_audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (dateParam) {
      const { startIso, endIso } = getVNDayRangeUTC(dateParam);
      query = query.gte("created_at", startIso).lte("created_at", endIso);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ logs: data ?? [] });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lỗi tải lịch sử" },
      { status: 500 }
    );
  }
}
