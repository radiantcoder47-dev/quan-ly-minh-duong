import { NextResponse } from "next/server";
import { getTelegramWebhookSecret } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  answerCallbackQuery,
  callTelegramApi,
  escapeHtml,
  getAppBaseUrl,
} from "@/lib/telegram";
import { formatTimeHHMM, formatVNDayLabel, getVNNow } from "@/lib/time";
import type { ScheduleSlot, Topic } from "@/lib/types";

interface TelegramUpdate {
  message?: {
    message_id: number;
    chat: { id: number };
    text?: string;
  };
  callback_query?: {
    id: string;
  };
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

    // Bot chỉ dùng để gửi thông báo (nếu còn tin nhắn cũ có nút callback thì phản hồi nhẹ)
    if (update.callback_query) {
      await answerCallbackQuery(
        update.callback_query.id,
        "Bot chỉ dùng để gửi thông báo. Vui lòng mở Web App để thao tác.",
        false
      );
      return NextResponse.json({ ok: true });
    }

    // Lệnh xem nhanh (/app, /today, /help)
    if (update.message?.text) {
      const text = update.message.text.trim();
      const chatId = update.message.chat.id;
      const appUrl = getAppBaseUrl();

      if (text.startsWith("/start") || text.startsWith("/app")) {
        await callTelegramApi("sendMessage", {
          chat_id: chatId,
          text:
            "📅 <b>Hệ thống Quản lý Tự học Chuyên Tin</b>\n" +
            "Bấm nút bên dưới để mở ứng dụng xem Thời khóa biểu, Kho chuyên đề & Nhật ký:",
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
            lines.push(
              `• <b>[${time}] ${escapeHtml(s.subject)}</b>${escapeHtml(
                topicText
              )}`
            );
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
            "• Bot tự động gửi thông báo nhắc giờ học, nhật ký học tập và nhật ký chỉnh sửa lịch vào nhóm.\n" +
            "• Gõ <code>/app</code> hoặc bấm <b>📅 Mở App Học Tập</b> để thao tác trên Web App.",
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
