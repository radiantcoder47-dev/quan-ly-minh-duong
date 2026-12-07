import { NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  buildEndReminderPayload,
  buildStartReminderPayload,
  formatDailySummaryMessage,
  sendFamilyMessage,
} from "@/lib/telegram";
import {
  formatTimeHHMM,
  getVNDayRangeUTC,
  getVNNow,
  timeToMinutes,
} from "@/lib/time";
import type {
  ScheduleAuditLog,
  ScheduleSlot,
  SessionLog,
  Topic,
} from "@/lib/types";

async function claimDispatch(
  dispatchKey: string,
  dispatchType: "start_reminder" | "end_reminder" | "daily_summary"
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("notification_dispatches").insert({
    dispatch_key: dispatchKey,
    dispatch_type: dispatchType,
  });

  if (error) {
    // 23505 = unique_violation (đã gửi trước đó)
    if (error.code === "23505") return false;
    console.error("[Cron] Lỗi claim dispatch:", error.message);
    return false;
  }
  return true;
}

async function releaseDispatch(dispatchKey: string) {
  const supabase = getSupabaseAdmin();
  await supabase
    .from("notification_dispatches")
    .delete()
    .eq("dispatch_key", dispatchKey);
}

const TRACKED_END_LIMIT_MINUTE = 21 * 60 + 30; // 21:30

async function runCronTick() {
  const vnNow = getVNNow();
  const supabase = getSupabaseAdmin();

  const { data: slotsData, error: slotsErr } = await supabase
    .from("schedule_slots")
    .select("*, topic:topics(*)")
    .eq("week_start_date", vnNow.weekStartDate)
    .eq("day_of_week", vnNow.dayOfWeek)
    .eq("slot_type", "study")
    .order("start_time", { ascending: true });

  if (slotsErr) {
    throw new Error(slotsErr.message);
  }

  // Chỉ ghi nhận & nhắc nhở các ca học kết thúc <= 21:30; ca 21:30-22:30 chỉ hiển thị để xem
  const studySlots = ((slotsData ?? []) as Array<
    ScheduleSlot & { topic: Topic | null }
  >).filter((slot) => timeToMinutes(slot.end_time) <= TRACKED_END_LIMIT_MINUTE);
  const slotIds = studySlots.map((s) => s.id);

  const logMap = new Map<string, SessionLog>();
  if (slotIds.length > 0) {
    const { data: logsData } = await supabase
      .from("session_logs")
      .select("*")
      .in("slot_id", slotIds)
      .eq("date", vnNow.dateStr);

    for (const log of (logsData ?? []) as SessionLog[]) {
      logMap.set(log.slot_id, log);
    }
  }

  let sentStartReminders = 0;
  let sentEndReminders = 0;
  let markedMissed = 0;
  let sentDailySummary = false;

  for (const slot of studySlots) {
    const startMin = timeToMinutes(slot.start_time);
    const endMin = timeToMinutes(slot.end_time);
    const existingLog = logMap.get(slot.id);

    // 1. Luồng 2 — Nhắc vào bàn học (cửa sổ từ start_time - 7 phút đến start_time + 5 phút)
    if (
      vnNow.totalMinutes >= startMin - 7 &&
      vnNow.totalMinutes <= startMin + 5 &&
      !existingLog?.started_at
    ) {
      const dispatchKey = `start:${slot.id}:${vnNow.dateStr}`;
      if (await claimDispatch(dispatchKey, "start_reminder")) {
        const payload = buildStartReminderPayload({
          slot,
          topic: slot.topic,
          dateStr: vnNow.dateStr,
          compactDate: vnNow.compactDate,
        });
        const res = await sendFamilyMessage(payload.html, payload.replyMarkup);
        if (res.ok && res.result?.message_id) {
          await supabase
            .from("notification_dispatches")
            .update({ telegram_message_id: res.result.message_id })
            .eq("dispatch_key", dispatchKey);
          sentStartReminders += 1;
        } else if (!res.skipped) {
          await releaseDispatch(dispatchKey);
        }

        if (!existingLog) {
          const { data: insertedLog } = await supabase
            .from("session_logs")
            .upsert(
              {
                slot_id: slot.id,
                date: vnNow.dateStr,
                status: "pending",
              },
              { onConflict: "slot_id,date" }
            )
            .select("*")
            .single();
          if (insertedLog) logMap.set(slot.id, insertedLog as SessionLog);
        }
      }
    }

    // 2. Luồng 3 — Nhắc nghiệm thu cuối ca (từ end_time đến end_time + 15 phút)
    const isFinished =
      existingLog?.status === "completed" ||
      existingLog?.status === "incomplete";

    if (
      vnNow.totalMinutes >= endMin &&
      vnNow.totalMinutes <= endMin + 15 &&
      !isFinished
    ) {
      const dispatchKey = `end:${slot.id}:${vnNow.dateStr}`;
      if (await claimDispatch(dispatchKey, "end_reminder")) {
        const payload = buildEndReminderPayload({
          slot,
          topic: slot.topic,
          dateStr: vnNow.dateStr,
          compactDate: vnNow.compactDate,
        });
        const res = await sendFamilyMessage(payload.html, payload.replyMarkup);
        if (res.ok && res.result?.message_id) {
          await supabase
            .from("notification_dispatches")
            .update({ telegram_message_id: res.result.message_id })
            .eq("dispatch_key", dispatchKey);
          sentEndReminders += 1;
        } else if (!res.skipped) {
          await releaseDispatch(dispatchKey);
        }
      }
    }

    // 3. Tự động đánh dấu missed nếu quá end_time + 30 phút (hoặc đến 21:35) mà chưa nghiệm thu
    const isDailySummaryTime = vnNow.totalMinutes >= 21 * 60 + 35;
    const isPastGrace =
      vnNow.totalMinutes >= endMin + 30 ||
      (isDailySummaryTime && vnNow.totalMinutes >= endMin);

    if (
      isPastGrace &&
      (!existingLog ||
        existingLog.status === "pending" ||
        existingLog.status === "in_progress")
    ) {
      const { data: missedLog } = await supabase
        .from("session_logs")
        .upsert(
          {
            slot_id: slot.id,
            date: vnNow.dateStr,
            started_at: existingLog?.started_at ?? null,
            status: "missed",
          },
          { onConflict: "slot_id,date" }
        )
        .select("*")
        .single();
      if (missedLog) {
        logMap.set(slot.id, missedLog as SessionLog);
        markedMissed += 1;
      }
    }
  }

  // 4. Luồng 4 — Báo cáo tổng kết cuối ngày lúc 21:35 (Asia/Ho_Chi_Minh)
  if (vnNow.totalMinutes >= 21 * 60 + 35) {
    const dailyKey = `daily:${vnNow.dateStr}`;
    if (await claimDispatch(dailyKey, "daily_summary")) {
      const { startIso, endIso } = getVNDayRangeUTC(vnNow.dateStr);
      const { data: auditData } = await supabase
        .from("schedule_audit_logs")
        .select("*")
        .gte("created_at", startIso)
        .lte("created_at", endIso)
        .order("created_at", { ascending: true });

      const summaryPayload = formatDailySummaryMessage({
        dateStr: vnNow.dateStr,
        studySlots: studySlots.map((slot) => ({
          slot,
          topic: slot.topic,
          log: logMap.get(slot.id) ?? null,
        })),
        auditLogs: (auditData ?? []) as ScheduleAuditLog[],
      });

      const res = await sendFamilyMessage(
        summaryPayload.html,
        summaryPayload.replyMarkup
      );
      if (res.ok && res.result?.message_id) {
        await supabase
          .from("notification_dispatches")
          .update({
            telegram_message_id: res.result.message_id,
          })
          .eq("dispatch_key", dailyKey);
        sentDailySummary = true;
      } else if (!res.skipped) {
        await releaseDispatch(dailyKey);
      }
    }
  }

  return {
    ok: true,
    vnTime: `${vnNow.dateStr} ${formatTimeHHMM(
      `${String(vnNow.hour).padStart(2, "0")}:${String(vnNow.minute).padStart(
        2,
        "0"
      )}`
    )}`,
    studySlotsToday: studySlots.length,
    sentStartReminders,
    sentEndReminders,
    markedMissed,
    sentDailySummary,
  };
}

export async function GET(req: Request) {
  const authErr = requireCronSecret(req);
  if (authErr) return authErr;

  try {
    const result = await runCronTick();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Lỗi chạy cron/tick",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  return GET(req);
}
