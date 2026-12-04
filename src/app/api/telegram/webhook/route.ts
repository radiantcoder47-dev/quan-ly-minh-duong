import { NextResponse } from "next/server";
import {
  getTelegramWebhookSecret,
  isAllowedStudentTelegramUser,
} from "@/lib/auth";
import { syncCompletedProblemsToTopic } from "@/lib/study-sync";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  answerCallbackQuery,
  callTelegramApi,
  editTelegramMessage,
  escapeHtml,
  formatDailySummaryMessage,
  getAppBaseUrl,
  type InlineKeyboardButton,
} from "@/lib/telegram";
import {
  calculateDelayMinutes,
  expandCompactDate,
  formatTimeHHMM,
  formatVNDayLabel,
  formatVNTimeFromISO,
  getDayOfWeekFromDate,
  getVNDayRangeUTC,
  getVNNow,
  getWeekStartDate,
} from "@/lib/time";
import type {
  DailyReactions,
  ScheduleAuditLog,
  ScheduleSlot,
  SessionLog,
  Topic,
} from "@/lib/types";

interface TelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
}

interface TelegramUpdate {
  message?: {
    message_id: number;
    chat: { id: number };
    from?: TelegramUser;
    text?: string;
  };
  callback_query?: {
    id: string;
    from: TelegramUser;
    data?: string;
    message?: {
      message_id: number;
      chat: { id: number };
      text?: string;
    };
  };
}

function getDisplayName(user: TelegramUser): string {
  const full = [user.first_name, user.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  return full || user.username || `User ${user.id}`;
}

export async function POST(req: Request) {
  const expectedSecret = getTelegramWebhookSecret();
  if (expectedSecret) {
    const headerSecret = req.headers.get("x-telegram-bot-api-secret-token");
    if (headerSecret && headerSecret !== expectedSecret) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  try {
    const update = (await req.json()) as TelegramUpdate;

    // ------------------------------------------------------------------
    // 1. XỬ LÝ INLINE KEYBOARD CALLBACKS
    // ------------------------------------------------------------------
    if (update.callback_query) {
      const cq = update.callback_query;
      const data = cq.data || "";
      const parts = data.split(":");
      const action = parts[0];

      // A. Học sinh bấm "▶️ Đã vào bàn học": st:<slotId>:<YYYYMMDD>
      if (action === "st" && parts.length === 3) {
        if (!isAllowedStudentTelegramUser(cq.from?.id)) {
          await answerCallbackQuery(
            cq.id,
            "Chỉ học sinh mới có thể xác nhận ca học này",
            true
          );
          return NextResponse.json({ ok: true });
        }

        const slotId = parts[1];
        const dateStr = expandCompactDate(parts[2]) || getVNNow().dateStr;
        const supabase = getSupabaseAdmin();

        const { data: slotData } = await supabase
          .from("schedule_slots")
          .select("*, topic:topics(*)")
          .eq("id", slotId)
          .single();

        if (!slotData) {
          await answerCallbackQuery(cq.id, "Không tìm thấy ca học này.", true);
          return NextResponse.json({ ok: true });
        }

        const slot = slotData as ScheduleSlot & { topic: Topic | null };
        const { data: existingLog } = await supabase
          .from("session_logs")
          .select("*")
          .eq("slot_id", slotId)
          .eq("date", dateStr)
          .maybeSingle();

        const startedAt = existingLog?.started_at ?? new Date().toISOString();
        const nextStatus =
          existingLog?.status === "completed" ||
          existingLog?.status === "incomplete"
            ? existingLog.status
            : "in_progress";

        await supabase.from("session_logs").upsert(
          {
            slot_id: slotId,
            date: dateStr,
            started_at: startedAt,
            status: nextStatus,
          },
          { onConflict: "slot_id,date" }
        );

        const delay = calculateDelayMinutes(dateStr, slot.start_time, startedAt);
        const startHHMM = formatVNTimeFromISO(startedAt);
        const punctualityLabel =
          delay <= 5 ? "Đúng giờ" : `Trễ ${delay} phút`;

        if (cq.message) {
          const appUrl = getAppBaseUrl();
          const timeWindow = `${formatTimeHHMM(
            slot.start_time
          )} - ${formatTimeHHMM(slot.end_time)}`;
          const targetDesc =
            slot.target_indices?.length > 0
              ? `${slot.target_indices.length} bài (${slot.target_indices
                  .map((i) => `#${i}`)
                  .join(", ")})`
              : `${slot.target_count} bài`;

          const updatedHtml = [
            `⏰ <b>[${timeWindow}]</b> Đến giờ học <b>${escapeHtml(
              slot.subject
            )}</b>!`,
            `• <b>Chuyên đề:</b> ${escapeHtml(
              slot.topic?.title ?? "Tự ôn tập"
            )}`,
            `• <b>Mục tiêu:</b> ${escapeHtml(targetDesc)}`,
            "",
            `✅ <b>Đã vào bàn học lúc ${startHHMM}</b> (${punctualityLabel})`,
          ].join("\n");

          const buttons: InlineKeyboardButton[] = [];
          if (slot.topic?.problem_url) {
            buttons.push({ text: "🔗 Mở đề bài", url: slot.topic.problem_url });
          }
          buttons.push({
            text: "📱 Mở App",
            url: `${appUrl}/study-now?slotId=${slot.id}&date=${dateStr}`,
          });

          await editTelegramMessage(
            cq.message.chat.id,
            cq.message.message_id,
            updatedHtml,
            { inline_keyboard: [buttons] }
          );
        }

        await answerCallbackQuery(
          cq.id,
          `Đã ghi nhận vào bàn lúc ${startHHMM} (${punctualityLabel})!`
        );
        return NextResponse.json({ ok: true });
      }

      // B. Học sinh bấm "✅ Xong 100% mục tiêu": ok:<slotId>:<YYYYMMDD>
      if (action === "ok" && parts.length === 3) {
        if (!isAllowedStudentTelegramUser(cq.from?.id)) {
          await answerCallbackQuery(
            cq.id,
            "Chỉ học sinh mới có thể xác nhận ca học này",
            true
          );
          return NextResponse.json({ ok: true });
        }

        const slotId = parts[1];
        const dateStr = expandCompactDate(parts[2]) || getVNNow().dateStr;
        const supabase = getSupabaseAdmin();

        const { data: slotData } = await supabase
          .from("schedule_slots")
          .select("*, topic:topics(*)")
          .eq("id", slotId)
          .single();

        if (!slotData) {
          await answerCallbackQuery(cq.id, "Không tìm thấy ca học này.", true);
          return NextResponse.json({ ok: true });
        }

        const slot = slotData as ScheduleSlot & { topic: Topic | null };
        const { data: existingLog } = await supabase
          .from("session_logs")
          .select("*")
          .eq("slot_id", slotId)
          .eq("date", dateStr)
          .maybeSingle();

        const nowIso = new Date().toISOString();
        const completedIndices = slot.target_indices ?? [];
        const completedCount =
          completedIndices.length > 0
            ? completedIndices.length
            : slot.target_count;

        await supabase.from("session_logs").upsert(
          {
            slot_id: slotId,
            date: dateStr,
            started_at: existingLog?.started_at ?? nowIso,
            checked_in_at: nowIso,
            status: "completed",
            actual_completed_count: completedCount,
            completed_problem_indices: completedIndices,
            excuse_category: null,
            excuse_note: null,
          },
          { onConflict: "slot_id,date" }
        );

        await syncCompletedProblemsToTopic({
          supabase,
          topicId: slot.topic_id,
          completedIndices,
          dateStr,
        });

        if (cq.message) {
          const appUrl = getAppBaseUrl();
          const timeWindow = `${formatTimeHHMM(
            slot.start_time
          )} - ${formatTimeHHMM(slot.end_time)}`;
          const doneList =
            completedIndices.length > 0
              ? completedIndices.map((i) => `#${i}`).join(", ")
              : `${completedCount} bài`;

          const updatedHtml = [
            `🏁 Ca <b>${escapeHtml(slot.subject)}</b> (${timeWindow})`,
            ...(slot.topic
              ? [`• <b>Chuyên đề:</b> ${escapeHtml(slot.topic.title)}`]
              : []),
            "",
            `✅ <b>ĐÃ HOÀN THÀNH 100% MỤC TIÊU!</b> (${escapeHtml(doneList)})`,
          ].join("\n");

          await editTelegramMessage(
            cq.message.chat.id,
            cq.message.message_id,
            updatedHtml,
            {
              inline_keyboard: [
                [
                  {
                    text: "📱 Xem tiến độ trên App",
                    url: `${appUrl}/topics`,
                  },
                ],
              ],
            }
          );
        }

        await answerCallbackQuery(
          cq.id,
          "Tuyệt vời! Đã đánh dấu hoàn thành 100% mục tiêu."
        );
        return NextResponse.json({ ok: true });
      }

      // C. Phụ huynh/gia đình bấm "[👏 Khen ngợi]" hoặc "[👀 Đã xem]" trên bản tin 22:35
      if (action === "rx" && parts.length === 3) {
        const rxType = parts[1] as "praise" | "seen";
        const dateStr = expandCompactDate(parts[2]) || getVNNow().dateStr;
        const dailyKey = `daily:${dateStr}`;
        const supabase = getSupabaseAdmin();

        const { data: dispatch } = await supabase
          .from("notification_dispatches")
          .select("*")
          .eq("dispatch_key", dailyKey)
          .maybeSingle();

        const currentReactions: DailyReactions = {
          praise: dispatch?.metadata?.reactions?.praise ?? [],
          seen: dispatch?.metadata?.reactions?.seen ?? [],
        };

        const actor = {
          id: cq.from.id,
          name: getDisplayName(cq.from),
        };

        const targetList =
          rxType === "praise" ? currentReactions.praise : currentReactions.seen;
        if (!targetList.some((a) => a.id === actor.id)) {
          targetList.push(actor);
        }

        if (dispatch) {
          await supabase
            .from("notification_dispatches")
            .update({
              metadata: {
                ...(dispatch.metadata ?? {}),
                reactions: currentReactions,
              },
            })
            .eq("dispatch_key", dailyKey);
        }

        if (cq.message) {
          const weekStart = getWeekStartDate(dateStr);
          const dayOfWeek = getDayOfWeekFromDate(dateStr);
          const { startIso, endIso } = getVNDayRangeUTC(dateStr);

          const [{ data: slotsData }, { data: auditData }] = await Promise.all([
            supabase
              .from("schedule_slots")
              .select("*, topic:topics(*)")
              .eq("week_start_date", weekStart)
              .eq("day_of_week", dayOfWeek)
              .eq("slot_type", "study")
              .order("start_time", { ascending: true }),
            supabase
              .from("schedule_audit_logs")
              .select("*")
              .gte("created_at", startIso)
              .lte("created_at", endIso)
              .order("created_at", { ascending: true }),
          ]);

          const slots = (slotsData ?? []) as Array<
            ScheduleSlot & { topic: Topic | null }
          >;
          const slotIds = slots.map((s) => s.id);
          const logMap = new Map<string, SessionLog>();

          if (slotIds.length > 0) {
            const { data: logsData } = await supabase
              .from("session_logs")
              .select("*")
              .in("slot_id", slotIds)
              .eq("date", dateStr);
            for (const log of (logsData ?? []) as SessionLog[]) {
              logMap.set(log.slot_id, log);
            }
          }

          const rendered = formatDailySummaryMessage({
            dateStr,
            studySlots: slots.map((s) => ({
              slot: s,
              topic: s.topic,
              log: logMap.get(s.id) ?? null,
            })),
            auditLogs: (auditData ?? []) as ScheduleAuditLog[],
            reactions: currentReactions,
          });

          await editTelegramMessage(
            cq.message.chat.id,
            cq.message.message_id,
            rendered.html,
            rendered.replyMarkup
          );
        }

        await answerCallbackQuery(
          cq.id,
          rxType === "praise"
            ? "Đã gửi lời khen ngợi tới em!"
            : "Đã xác nhận đã xem báo cáo!"
        );
        return NextResponse.json({ ok: true });
      }

      await answerCallbackQuery(cq.id, "Thao tác đã được ghi nhận.");
      return NextResponse.json({ ok: true });
    }

    // ------------------------------------------------------------------
    // 2. XỬ LÝ LỆNH NHẮN TIN (/app, /today, /help)
    // ------------------------------------------------------------------
    if (update.message?.text) {
      const text = update.message.text.trim();
      const chatId = update.message.chat.id;
      const appUrl = getAppBaseUrl();

      if (text.startsWith("/start") || text.startsWith("/app")) {
        await callTelegramApi("sendMessage", {
          chat_id: chatId,
          text:
            "📅 <b>Hệ thống Quản lý Tự học Chuyên Tin</b>\n" +
            "Bấm nút bên dưới để mở ứng dụng xem Thời khóa biểu, Kho chuyên đề & Nhật ký học tập:",
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [[{ text: "📱 Mở App Học Tập", url: appUrl }]],
          },
        });
      } else if (text.startsWith("/today")) {
        const vnNow = getVNNow();
        const supabase = getSupabaseAdmin();
        const { data: slotsData } = await supabase
          .from("schedule_slots")
          .select("*, topic:topics(*)")
          .eq("week_start_date", vnNow.weekStartDate)
          .eq("day_of_week", vnNow.dayOfWeek)
          .eq("slot_type", "study")
          .order("start_time", { ascending: true });

        const slots = (slotsData ?? []) as Array<
          ScheduleSlot & { topic: Topic | null }
        >;
        const dayLabel = formatVNDayLabel(vnNow.dateStr);
        const lines = [`📅 <b>Lịch tự học ${escapeHtml(dayLabel)}:</b>`];
        if (slots.length === 0) {
          lines.push("• Hôm nay chưa có ca tự học nào được lên lịch.");
        } else {
          for (const s of slots) {
            const time = `${formatTimeHHMM(s.start_time)}-${formatTimeHHMM(
              s.end_time
            )}`;
            const topicText = s.topic ? ` — ${s.topic.title}` : "";
            lines.push(`• <b>[${time}] ${escapeHtml(s.subject)}</b>${escapeHtml(topicText)}`);
          }
        }

        await callTelegramApi("sendMessage", {
          chat_id: chatId,
          text: lines.join("\n"),
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [[{ text: "📱 Mở App Học Tập", url: appUrl }]],
          },
        });
      } else if (text.startsWith("/help")) {
        await callTelegramApi("sendMessage", {
          chat_id: chatId,
          text:
            "ℹ️ <b>Hướng dẫn nhanh:</b>\n" +
            "• <code>/app</code> — Mở Web App học tập\n" +
            "• <code>/today</code> — Xem lịch tự học hôm nay\n" +
            "• Bố mẹ dùng nút <b>📅 Mở App Học Tập</b> ở góc trái ô nhập tin nhắn để xem TKB và tiến độ bất kỳ lúc nào (chế độ Chỉ xem an toàn).",
          parse_mode: "HTML",
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Telegram Webhook] Lỗi:", error);
    return NextResponse.json({ ok: true });
  }
}
