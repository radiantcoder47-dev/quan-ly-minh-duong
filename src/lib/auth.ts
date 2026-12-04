import { NextResponse } from "next/server";

export function verifyStudentPin(pin: string | null | undefined): boolean {
  const expected = process.env.STUDENT_PIN?.trim();
  if (!expected || !pin) return false;
  return pin.trim() === expected;
}

/**
 * Kiểm tra header `x-student-pin` cho mọi API ghi dữ liệu của Học sinh.
 * Trả về NextResponse 401 nếu sai/thiếu, hoặc null nếu hợp lệ.
 */
export function requireStudentPin(req: Request): NextResponse | null {
  const pin = req.headers.get("x-student-pin");
  if (!verifyStudentPin(pin)) {
    return NextResponse.json(
      {
        error:
          "Bạn đang ở chế độ Gia đình (Chỉ xem) hoặc mã PIN học sinh không đúng.",
      },
      { status: 401 }
    );
  }
  return null;
}

/**
 * Xác thực CRON_SECRET qua Header `Authorization: Bearer <secret>` hoặc query `?secret=<secret>`.
 */
export function requireCronSecret(req: Request): NextResponse | null {
  const expected = process.env.CRON_SECRET?.trim();
  if (!expected) {
    return NextResponse.json(
      { error: "Hệ thống chưa cấu hình biến môi trường CRON_SECRET." },
      { status: 500 }
    );
  }

  const authHeader = req.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;
  const querySecret = new URL(req.url).searchParams.get("secret")?.trim();

  if (bearerToken === expected || querySecret === expected) {
    return null;
  }

  return NextResponse.json(
    { error: "Sai hoặc thiếu CRON_SECRET." },
    { status: 401 }
  );
}

/**
 * Bảo vệ nút bấm xác nhận ca học (`st:` và `ok:`) trên Telegram:
 * Nếu biến môi trường `STUDENT_TELEGRAM_USER_ID` được cấu hình thì chỉ user có ID khớp mới được phép bấm.
 * Nếu bỏ trống thì cho phép mặc định để dễ thiết lập ban đầu.
 */
export function isAllowedStudentTelegramUser(
  telegramUserId?: number | string | null
): boolean {
  const configuredId = process.env.STUDENT_TELEGRAM_USER_ID?.trim();
  if (!configuredId) return true;
  if (telegramUserId === undefined || telegramUserId === null) return false;
  return String(telegramUserId).trim() === configuredId;
}

/**
 * Ràng buộc lý do chỉnh sửa kế hoạch tối thiểu 10 ký tự.
 */
export function validateEditReason(reason: unknown): string | null {
  if (typeof reason !== "string") return null;
  const trimmed = reason.trim();
  if (trimmed.length < 10) return null;
  return trimmed;
}

/**
 * Tạo secret_token hợp lệ cho Telegram setWebhook (chỉ gồm A-Za-z0-9_-).
 */
export function getTelegramWebhookSecret(): string | undefined {
  const raw = process.env.CRON_SECRET?.trim();
  if (!raw) return undefined;
  const sanitized = raw.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 128);
  return sanitized.length > 0 ? sanitized : undefined;
}
