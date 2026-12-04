import { NextResponse } from "next/server";
import { getTelegramWebhookSecret, requireCronSecret } from "@/lib/auth";
import { callTelegramApi, getAppBaseUrl } from "@/lib/telegram";

export async function GET(req: Request) {
  const authErr = requireCronSecret(req);
  if (authErr) return authErr;

  const appUrl = getAppBaseUrl();
  if (!appUrl.startsWith("https://")) {
    return NextResponse.json(
      {
        error:
          "NEXT_PUBLIC_APP_URL phải là HTTPS (ví dụ https://ten-app.vercel.app) để Telegram cho phép gắn Webhook và Mini App Menu Button.",
        currentAppUrl: appUrl,
      },
      { status: 400 }
    );
  }

  const webhookUrl = `${appUrl}/api/telegram/webhook`;
  const secretToken = getTelegramWebhookSecret();

  // 1. Đăng ký Webhook
  const webhookResult = await callTelegramApi("setWebhook", {
    url: webhookUrl,
    ...(secretToken ? { secret_token: secretToken } : {}),
    allowed_updates: ["message", "callback_query"],
  });

  // 2. Gắn nút Menu Button mở thẳng Web App trong Telegram
  const menuButtonResult = await callTelegramApi("setChatMenuButton", {
    menu_button: {
      type: "web_app",
      text: "📅 Mở App Học Tập",
      web_app: { url: appUrl },
    },
  });

  // 3. Cài đặt danh sách lệnh nhanh
  const commandsResult = await callTelegramApi("setMyCommands", {
    commands: [
      { command: "app", description: "Mở ứng dụng quản lý tự học" },
      { command: "today", description: "Xem các ca tự học hôm nay" },
      { command: "help", description: "Xem hướng dẫn nhanh" },
    ],
  });

  return NextResponse.json({
    ok: webhookResult.ok && menuButtonResult.ok,
    appUrl,
    webhookUrl,
    results: {
      setWebhook: webhookResult,
      setChatMenuButton: menuButtonResult,
      setMyCommands: commandsResult,
    },
  });
}
