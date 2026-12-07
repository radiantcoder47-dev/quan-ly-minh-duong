import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStudentPin } from "@/lib/auth";
import { demoGetSlotWithTopic, demoStartSession } from "@/lib/demo-store";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { sendStudyStartAlert } from "@/lib/telegram";
import { getVNNow } from "@/lib/time";
import type { ScheduleSlot, Topic } from "@/lib/types";

const startSessionSchema = z.object({
  slot_id: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function POST(req: Request) {
  const authError = requireStudentPin(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const parsed = startSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Thiếu mã ca học hợp lệ." },
        { status: 400 }
      );
    }

    const dateStr = parsed.data.date || getVNNow().dateStr;
    if (!isSupabaseConfigured()) {
      const session = demoStartSession(parsed.data.slot_id, dateStr);
      const slotInfo = demoGetSlotWithTopic(parsed.data.slot_id);
      if (slotInfo && session.started_at) {
        await sendStudyStartAlert({
          slot: slotInfo.slot,
          topic: slotInfo.topic,
          dateStr,
          startedAtIso: session.started_at,
        });
      }
      return NextResponse.json({ session, demoMode: true });
    }

    const supabase = getSupabaseAdmin();

    const [{ data: existing }, { data: slotData }] = await Promise.all([
      supabase
        .from("session_logs")
        .select("*")
        .eq("slot_id", parsed.data.slot_id)
        .eq("date", dateStr)
        .maybeSingle(),
      supabase
        .from("schedule_slots")
        .select("*, topic:topics(*)")
        .eq("id", parsed.data.slot_id)
        .maybeSingle(),
    ]);

    const nowIso = new Date().toISOString();
    const { data: saved, error } = await supabase
      .from("session_logs")
      .upsert(
        {
          slot_id: parsed.data.slot_id,
          date: dateStr,
          started_at: existing?.started_at ?? nowIso,
          status:
            existing?.status === "completed" ||
            existing?.status === "incomplete"
              ? existing.status
              : "in_progress",
        },
        { onConflict: "slot_id,date" }
      )
      .select("*")
      .single();

    if (error || !saved) {
      return NextResponse.json(
        { error: error?.message ?? "Không thể ghi nhận giờ vào bàn" },
        { status: 500 }
      );
    }

    if (!existing?.started_at && slotData && saved.started_at) {
      const slotWithTopic = slotData as ScheduleSlot & { topic: Topic | null };
      await sendStudyStartAlert({
        slot: slotWithTopic,
        topic: slotWithTopic.topic,
        dateStr,
        startedAtIso: saved.started_at,
      });
    }

    return NextResponse.json({ session: saved });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lỗi server" },
      { status: 500 }
    );
  }
}
