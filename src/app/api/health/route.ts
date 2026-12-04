import { NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { formatTimeHHMM, getVNNow } from "@/lib/time";

export async function GET() {
  const vnNow = getVNNow();
  const timeStr = `${vnNow.dateStr} ${formatTimeHHMM(
    `${String(vnNow.hour).padStart(2, "0")}:${String(vnNow.minute).padStart(
      2,
      "0"
    )}`
  )} (UTC+7)`;

  const configured = isSupabaseConfigured();
  let connected = false;
  let topicCount: number | null = null;
  let dbError: string | null = null;

  if (configured) {
    try {
      const supabase = getSupabaseAdmin();
      const { count, error } = await supabase
        .from("topics")
        .select("*", { count: "exact", head: true });

      if (error) {
        dbError = error.message;
      } else {
        connected = true;
        topicCount = count ?? 0;
      }
    } catch (err) {
      dbError = err instanceof Error ? err.message : "Database error";
    }
  }

  const botTokenConfigured = Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim());
  const familyChatConfigured = Boolean(
    process.env.TELEGRAM_FAMILY_CHAT_ID?.trim()
  );
  const cronSecretConfigured = Boolean(process.env.CRON_SECRET?.trim());

  const ok =
    configured &&
    connected &&
    botTokenConfigured &&
    familyChatConfigured &&
    cronSecretConfigured;

  return NextResponse.json(
    {
      ok,
      timestampVN: timeStr,
      weekStartDate: vnNow.weekStartDate,
      supabase: {
        configured,
        connected,
        topicCount,
        ...(dbError ? { error: dbError } : {}),
      },
      telegram: {
        botTokenConfigured,
        familyChatConfigured,
        mode: "notification_only",
      },
      cronSecretConfigured,
    },
    { status: ok ? 200 : 503 }
  );
}
