import { formatStudyWhat, isTopicTrackedSlot } from "@/lib/study-helpers";
import {
  calculateDelayMinutes,
  formatTimeHHMM,
  formatVNDayLabel,
  formatVNTimeFromISO,
} from "@/lib/time";
import type {
  DailyReactions,
  ScheduleAuditLog,
  ScheduleSlot,
  SessionLog,
  Topic,
} from "@/lib/types";

export interface TelegramApiResponse<T = unknown> {
  ok: boolean;
  result?: T;
  description?: string;
  skipped?: boolean;
}

export interface InlineKeyboardButton {
  text: string;
  callback_data?: string;
  url?: string;
}

export interface InlineKeyboardMarkup {
  inline_keyboard: InlineKeyboardButton[][];
}

export function getAppBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function callTelegramApi<T = unknown>(
  method: string,
  payload: Record<string, unknown>
): Promise<TelegramApiResponse<T>> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    console.warn(`[Telegram] Bỏ qua ${method} vì chưa cấu hình TELEGRAM_BOT_TOKEN.`);
    return { ok: false, skipped: true, description: "Missing TELEGRAM_BOT_TOKEN" };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as TelegramApiResponse<T>;
    if (!data.ok) {
      console.error(`[Telegram] Lỗi ${method}:`, data.description);
    }
    return data;
  } catch (error) {
    console.error(`[Telegram] Ngoại lệ khi gọi ${method}:`, error);
    return {
      ok: false,
      description: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

export async function sendFamilyMessage(
  html: string,
  replyMarkup?: InlineKeyboardMarkup
): Promise<TelegramApiResponse<{ message_id: number }>> {
  const chatId = process.env.TELEGRAM_FAMILY_CHAT_ID?.trim();
  if (!chatId) {
    console.warn("[Telegram] Bỏ qua gửi tin vì chưa cấu hình TELEGRAM_FAMILY_CHAT_ID.");
    return { ok: false, skipped: true, description: "Missing TELEGRAM_FAMILY_CHAT_ID" };
  }

  return callTelegramApi<{ message_id: number }>("sendMessage", {
    chat_id: chatId,
    text: html,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    disable_notification: false,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export async function editTelegramMessage(
  chatId: string | number,
  messageId: number,
  html: string,
  replyMarkup?: InlineKeyboardMarkup
) {
  return callTelegramApi("editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text: html,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
}

export async function answerCallbackQuery(
  callbackQueryId: string,
  text: string,
  showAlert = false
) {
  return callTelegramApi("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    text,
    show_alert: showAlert,
  });
}

/**
 * Luồng 1 — Thông báo Nhật ký chỉnh sửa lịch trong tuần (Real-time Audit Alert)
 */
export async function sendAuditAlert(params: {
  changeSummary: string;
  editReason: string;
  dayLabel?: string | null;
}) {
  const appUrl = getAppBaseUrl();
  const lines = [
    "✏️ <b>NHẬT KÝ CHỈNH SỬA LỊCH TRONG TUẦN</b>",
    ...(params.dayLabel
      ? [`• <b>Ngày:</b> ${escapeHtml(params.dayLabel)}`]
      : []),
    `• <b>Thay đổi:</b> ${escapeHtml(params.changeSummary)}`,
    `• <b>Lý do của em:</b> <i>${escapeHtml(params.editReason)}</i>`,
  ];

  return sendFamilyMessage(lines.join("\n"), {
    inline_keyboard: [[{ text: "📱 Xem Nhật ký trên App", url: `${appUrl}/audit` }]],
  });
}

/**
 * Nhật ký học tập — Thông báo khi học sinh bấm "Bắt đầu ngồi vào bàn"
 */
export async function sendStudyStartAlert(params: {
  slot: ScheduleSlot;
  topic: Topic | null;
  dateStr: string;
  startedAtIso: string;
}) {
  const appUrl = getAppBaseUrl();
  const dayLabel = formatVNDayLabel(params.dateStr);
  const timeRange = `${formatTimeHHMM(params.slot.start_time)} - ${formatTimeHHMM(
    params.slot.end_time
  )}`;
  const startHHMM = formatVNTimeFromISO(params.startedAtIso);
  const delay = calculateDelayMinutes(
    params.dateStr,
    params.slot.start_time,
    params.startedAtIso
  );
  const punctuality = delay <= 5 ? "Đúng giờ" : `Trễ ${delay} phút`;

  const studyWhat = formatStudyWhat(params.slot, params.topic);
  const lines = [
    "📘 <b>NHẬT KÝ HỌC TẬP — ĐÃ VÀO BÀN HỌC</b>",
    `• <b>Ngày:</b> ${escapeHtml(dayLabel)}`,
    `• <b>Ca học:</b> ${escapeHtml(params.slot.subject)} (${timeRange})`,
    ...(studyWhat
      ? [`• <b>Nội dung:</b> ${escapeHtml(studyWhat)}`]
      : []),
    ...(params.slot.notes
      ? [`• <b>Ghi chú:</b> ${escapeHtml(params.slot.notes)}`]
      : []),
    `• <b>Thời điểm vào bàn:</b> ${startHHMM} (${punctuality})`,
  ];

  return sendFamilyMessage(lines.join("\n"), {
    inline_keyboard: [
      [
        {
          text: "📱 Xem Nhật ký trên App",
          url: `${appUrl}/audit`,
        },
      ],
    ],
  });
}

/**
 * Nhật ký học tập — Thông báo khi học sinh gửi báo cáo nghiệm thu ca
 */
export async function sendStudyCheckinAlert(params: {
  slot: ScheduleSlot;
  topic: Topic | null;
  dateStr: string;
  status: "completed" | "incomplete";
  actualCompletedCount: number;
  completedIndices: number[];
  excuseCategory?: string | null;
  excuseNote?: string | null;
}) {
  const appUrl = getAppBaseUrl();
  const dayLabel = formatVNDayLabel(params.dateStr);
  const timeRange = `${formatTimeHHMM(params.slot.start_time)} - ${formatTimeHHMM(
    params.slot.end_time
  )}`;
  const topicTracked = isTopicTrackedSlot(params.slot);
  const studyWhat = formatStudyWhat(params.slot, params.topic);
  const doneList =
    params.completedIndices.length > 0
      ? ` (${params.completedIndices.map((i) => `#${i}`).join(", ")})`
      : "";
  const statusLine = topicTracked
    ? params.status === "completed"
      ? `✅ Hoàn thành mục tiêu (${params.actualCompletedCount}/${params.slot.target_count} bài${doneList})`
      : `⚠️ Chưa đủ mục tiêu (${params.actualCompletedCount}/${params.slot.target_count} bài${doneList})`
    : params.status === "completed"
    ? "✅ Đã hoàn thành"
    : "⚠️ Chưa hoàn thành";

  const lines = [
    "📝 <b>NHẬT KÝ HỌC TẬP — BÁO CÁO NGHIỆM THU</b>",
    `• <b>Ngày:</b> ${escapeHtml(dayLabel)}`,
    `• <b>Ca học:</b> ${escapeHtml(params.slot.subject)} (${timeRange})`,
    ...(studyWhat
      ? [`• <b>Nội dung:</b> ${escapeHtml(studyWhat)}`]
      : []),
    ...(params.slot.notes
      ? [`• <b>Ghi chú:</b> ${escapeHtml(params.slot.notes)}`]
      : []),
    `• <b>Kết quả:</b> ${escapeHtml(statusLine)}`,
    ...(params.status === "incomplete" &&
    (params.excuseCategory || params.excuseNote)
      ? [
          `• <b>Giải trình:</b> <i>${escapeHtml(
            [params.excuseCategory, params.excuseNote].filter(Boolean).join(": ")
          )}</i>`,
        ]
      : []),
  ];

  return sendFamilyMessage(lines.join("\n"), {
    inline_keyboard: [
      [
        {
          text: "📱 Xem Nhật ký trên App",
          url: `${appUrl}/audit`,
        },
      ],
    ],
  });
}

function formatProblemTargets(
  targetCount: number,
  targetIndices: number[]
): string {
  if (targetIndices && targetIndices.length > 0) {
    const list = targetIndices.map((i) => `#${i}`).join(", ");
    return `${targetIndices.length} bài (${list})`;
  }
  if (targetCount > 0) {
    return `${targetCount} bài`;
  }
  return "Chưa gắn bài cụ thể";
}

/**
 * Luồng 2 — Nhắc vào bàn học (trước start_time 5 phút) — Chỉ thông báo + link mở App
 */
export function buildStartReminderPayload(params: {
  slot: ScheduleSlot;
  topic: Topic | null;
  dateStr: string;
  compactDate?: string;
}): { html: string; replyMarkup: InlineKeyboardMarkup } {
  const { slot, topic, dateStr } = params;
  const appUrl = getAppBaseUrl();
  const timeWindow = `${formatTimeHHMM(slot.start_time)} - ${formatTimeHHMM(
    slot.end_time
  )}`;
  const topicTracked = isTopicTrackedSlot(slot);
  const studyWhat = formatStudyWhat(slot, topic);
  const targetDesc = formatProblemTargets(
    slot.target_count,
    slot.target_indices
  );

  const htmlLines = [
    `⏰ <b>[${timeWindow}]</b> Đến giờ học <b>${escapeHtml(
      slot.subject
    )}</b>!`,
    ...(topicTracked
      ? [
          ...(studyWhat
            ? [`• <b>Nội dung:</b> ${escapeHtml(studyWhat)}`]
            : [
                `• <b>Chuyên đề:</b> ${escapeHtml(
                  topic?.title ?? "Tự ôn tập"
                )}`,
                `• <b>Mục tiêu:</b> ${escapeHtml(targetDesc)}`,
              ]),
          ...(slot.notes
            ? [`• <b>Ghi chú:</b> ${escapeHtml(slot.notes)}`]
            : []),
        ]
      : [
          `• <b>Nội dung:</b> ${escapeHtml(slot.notes || slot.subject)}`,
        ]),
    `• <i>Mở App để bấm bắt đầu ngồi vào bàn học nhé.</i>`,
  ];

  const buttons: InlineKeyboardButton[] = [];
  if (topic?.problem_url) {
    buttons.push({ text: "🔗 Mở đề bài", url: topic.problem_url });
  }
  buttons.push({
    text: "📱 Mở App để bắt đầu học",
    url: `${appUrl}/study-now?slotId=${slot.id}&date=${dateStr}`,
  });

  return {
    html: htmlLines.join("\n"),
    replyMarkup: { inline_keyboard: [buttons] },
  };
}

/**
 * Luồng 3 — Nhắc nghiệm thu cuối ca (đúng end_time) — Chỉ thông báo + link mở App
 */
export function buildEndReminderPayload(params: {
  slot: ScheduleSlot;
  topic: Topic | null;
  dateStr: string;
  compactDate?: string;
}): { html: string; replyMarkup: InlineKeyboardMarkup } {
  const { slot, topic, dateStr } = params;
  const appUrl = getAppBaseUrl();
  const timeWindow = `${formatTimeHHMM(slot.start_time)} - ${formatTimeHHMM(
    slot.end_time
  )}`;
  const topicTracked = isTopicTrackedSlot(slot);
  const studyWhat = formatStudyWhat(slot, topic);
  const targetDesc = formatProblemTargets(
    slot.target_count,
    slot.target_indices
  );

  const html = [
    `🏁 Hết giờ ca <b>${escapeHtml(slot.subject)}</b> (${timeWindow}). Em hãy mở App để nghiệm thu kết quả nhé!`,
    ...(topicTracked
      ? studyWhat
        ? [`• <b>Nội dung:</b> ${escapeHtml(studyWhat)}`]
        : [
            ...(topic ? [`• <b>Chuyên đề:</b> ${escapeHtml(topic.title)}`] : []),
            `• <b>Mục tiêu ca:</b> ${escapeHtml(targetDesc)}`,
          ]
      : [
          `• <b>Nội dung:</b> ${escapeHtml(slot.notes || slot.subject)}`,
        ]),
    ...(topicTracked && slot.notes
      ? [`• <b>Ghi chú:</b> ${escapeHtml(slot.notes)}`]
      : []),
  ].join("\n");

  return {
    html,
    replyMarkup: {
      inline_keyboard: [
        [
          {
            text: "📝 Mở App để nghiệm thu ca học",
            url: `${appUrl}/study-now?slotId=${slot.id}&date=${dateStr}`,
          },
        ],
      ],
    },
  };
}

export interface DailySlotSummaryItem {
  slot: ScheduleSlot;
  topic: Topic | null;
  log: SessionLog | null;
}

/**
 * Luồng 4 — Báo cáo tổng kết cuối ngày lúc 21:35
 * Xử lý an toàn ngày có 0 ca study (không chia 0 / không hiển thị NaN%).
 */
export function formatDailySummaryMessage(params: {
  dateStr: string;
  studySlots: DailySlotSummaryItem[];
  auditLogs: ScheduleAuditLog[];
  reactions?: DailyReactions;
}): { html: string; replyMarkup: InlineKeyboardMarkup } {
  const { dateStr, studySlots, auditLogs } = params;
  const appUrl = getAppBaseUrl();
  const dayLabel = formatVNDayLabel(dateStr);

  const lines: string[] = [
    `📊 <b>BÁO CÁO TỔNG KẾT TỰ HỌC - ${escapeHtml(dayLabel)}</b>`,
    "",
  ];

  if (studySlots.length === 0) {
    lines.push("📅 Hôm nay không có ca tự học nào được lên lịch.");
  } else {
    const completedSlots = studySlots.filter(
      (item) => item.log?.status === "completed"
    ).length;
    const totalSlots = studySlots.length;
    const completionPct = Math.round((completedSlots / totalSlots) * 100);

    const trackedItems = studySlots.filter((item) =>
      isTopicTrackedSlot(item.slot)
    );
    const totalTargetProblems = trackedItems.reduce(
      (acc, item) => acc + (item.slot.target_count || 0),
      0
    );
    const totalDoneProblems = trackedItems.reduce(
      (acc, item) => acc + (item.log?.actual_completed_count || 0),
      0
    );

    lines.push(
      `🎯 <b>Tỷ lệ hoàn thành:</b> ${completedSlots}/${totalSlots} ca (${completionPct}%)` +
        (totalTargetProblems > 0
          ? ` — ${totalDoneProblems}/${totalTargetProblems} bài`
          : "")
    );
    lines.push("");
    lines.push("<b>Chi tiết từng ca học:</b>");

    for (const { slot, topic, log } of studySlots) {
      const timeWindow = `${formatTimeHHMM(slot.start_time)}-${formatTimeHHMM(
        slot.end_time
      )}`;
      const status = log?.status ?? "missed";
      const topicTracked = isTopicTrackedSlot(slot);
      const studyWhat = formatStudyWhat(slot, topic) ?? slot.notes;

      let icon = "❌";
      let statusText = "Bỏ lỡ";
      if (status === "completed") {
        icon = "✅";
        statusText = "Hoàn thành";
      } else if (status === "incomplete") {
        icon = "⚠️";
        statusText = topicTracked
          ? `Chưa đủ (${log?.actual_completed_count ?? 0}/${
              slot.target_count
            } bài)`
          : "Chưa hoàn thành";
      } else if (status === "in_progress") {
        icon = "⏳";
        statusText = "Chưa nghiệm thu";
      }

      let punctuality = "";
      if (log?.started_at) {
        const delay = calculateDelayMinutes(
          dateStr,
          slot.start_time,
          log.started_at
        );
        const startHHMM = formatVNTimeFromISO(log.started_at);
        if (delay <= 5) {
          punctuality = `Vào bàn ${startHHMM} (Đúng giờ)`;
        } else {
          punctuality = `Vào bàn ${startHHMM} (Trễ ${delay} phút)`;
        }
      } else {
        punctuality = "Chưa bấm vào bàn";
      }

      const doneIndicesText =
        topicTracked &&
        log?.completed_problem_indices &&
        log.completed_problem_indices.length > 0
          ? ` | Xong bài: ${log.completed_problem_indices
              .map((i) => `#${i}`)
              .join(", ")}`
          : "";

      lines.push(
        `${icon} <b>[${timeWindow}] ${escapeHtml(slot.subject)}</b>${
          studyWhat ? ` (${escapeHtml(studyWhat)})` : ""
        }`
      );
      lines.push(`   • ${statusText} • ${punctuality}${doneIndicesText}`);

      if (status === "incomplete" || status === "missed") {
        if (log?.excuse_category || log?.excuse_note) {
          const reasonParts = [log.excuse_category, log.excuse_note]
            .filter(Boolean)
            .join(": ");
          lines.push(`   • <i>Giải trình:</i> ${escapeHtml(reasonParts)}`);
        } else {
          lines.push(`   • <i>Giải trình:</i> Chưa ghi nhận lý do`);
        }
      }
    }
  }

  lines.push("");
  lines.push(
    `🛡️ <b>Nhật ký chỉnh sửa:</b> ${auditLogs.length} lần chỉnh sửa lịch trong ngày`
  );
  for (const audit of auditLogs.slice(0, 5)) {
    lines.push(
      `   • ${escapeHtml(audit.change_summary)} — <i>Lý do: ${escapeHtml(
        audit.edit_reason
      )}</i>`
    );
  }

  return {
    html: lines.join("\n"),
    replyMarkup: {
      inline_keyboard: [
        [
          {
            text: "📱 Xem Nhật Ký trên App",
            url: `${appUrl}/audit`,
          },
        ],
      ],
    },
  };
}
