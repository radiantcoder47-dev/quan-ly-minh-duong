import { DAY_LABELS } from "@/lib/constants";

export const VN_TIMEZONE = "Asia/Ho_Chi_Minh";
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export interface VNNowInfo {
  dateStr: string; // YYYY-MM-DD
  compactDate: string; // YYYYMMDD
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  totalMinutes: number;
  dayOfWeek: number; // 2 (Thứ 2) .. 8 (Chủ nhật)
  weekStartDate: string; // YYYY-MM-DD (Thứ 2 đầu tuần)
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Trả về thông tin ngày giờ hiện tại theo múi giờ Asia/Ho_Chi_Minh (UTC+7),
 * độc lập hoàn toàn với múi giờ của server chạy Node.js/Vercel.
 */
export function getVNNow(referenceDate: Date = new Date()): VNNowInfo {
  const shifted = new Date(referenceDate.getTime() + VN_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hour = shifted.getUTCHours();
  const minute = shifted.getUTCMinutes();
  const second = shifted.getUTCSeconds();

  const dateStr = `${year}-${pad2(month)}-${pad2(day)}`;
  const compactDate = `${year}${pad2(month)}${pad2(day)}`;

  const jsDay = shifted.getUTCDay(); // 0 = CN, 1 = T2 ... 6 = T7
  const dayOfWeek = jsDay === 0 ? 8 : jsDay + 1;

  return {
    dateStr,
    compactDate,
    year,
    month,
    day,
    hour,
    minute,
    second,
    totalMinutes: hour * 60 + minute,
    dayOfWeek,
    weekStartDate: getWeekStartDate(dateStr),
  };
}

/**
 * Parse YYYY-MM-DD thành Date tại 00:00 UTC để tính toán cộng/trừ ngày an toàn.
 */
function parseDateUTC(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatDateUTC(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(
    date.getUTCDate()
  )}`;
}

/**
 * Tìm Thứ Hai đầu tuần (YYYY-MM-DD) cho bất kỳ ngày YYYY-MM-DD nào.
 */
export function getWeekStartDate(dateStr: string): string {
  const d = parseDateUTC(dateStr);
  const jsDay = d.getUTCDay(); // 0 = CN, 1 = T2 ... 6 = T7
  const offsetToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  d.setUTCDate(d.getUTCDate() + offsetToMonday);
  return formatDateUTC(d);
}

export function addDays(dateStr: string, days: number): string {
  const d = parseDateUTC(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return formatDateUTC(d);
}

/**
 * Lấy ngày YYYY-MM-DD ứng với dayOfWeek (2..8) trong tuần weekStartDate.
 */
export function getDateForWeekDay(
  weekStartDate: string,
  dayOfWeek: number
): string {
  return addDays(weekStartDate, dayOfWeek - 2);
}

export function getDayOfWeekFromDate(dateStr: string): number {
  const d = parseDateUTC(dateStr);
  const jsDay = d.getUTCDay();
  return jsDay === 0 ? 8 : jsDay + 1;
}

/**
 * Định dạng nhãn ngày kiểu Tiếng Việt: "Thứ 4 (04/12)" hoặc "Chủ nhật (06/12)".
 */
export function formatVNDayLabel(dateStr: string): string {
  const dayOfWeek = getDayOfWeekFromDate(dateStr);
  const [, mm, dd] = dateStr.split("-");
  const dayName = DAY_LABELS[dayOfWeek] ?? `Thứ ${dayOfWeek}`;
  return `${dayName} (${dd}/${mm})`;
}

export function formatVNShortDate(dateStr: string): string {
  if (!dateStr || !dateStr.includes("-")) return dateStr;
  const [yyyy, mm, dd] = dateStr.split("-");
  return `${dd}/${mm}/${yyyy}`;
}

export function formatVNDayMonth(dateStr: string): string {
  if (!dateStr || !dateStr.includes("-")) return dateStr;
  const [, mm, dd] = dateStr.split("-");
  return `${dd}/${mm}`;
}

export function formatTimeHHMM(timeStr: string): string {
  if (!timeStr) return "";
  return timeStr.slice(0, 5);
}

export function timeToMinutes(timeStr: string): number {
  const [h, m] = formatTimeHHMM(timeStr).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Chuyển tổng số phút từ 00:00 sang chuỗi "HH:mm".
 */
export function minutesToHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  return `${pad2(Math.floor(clamped / 60))}:${pad2(clamped % 60)}`;
}

/**
 * Kiểm tra tuần weekStartDate có nằm sau Chủ nhật của tuần hiện tại hay không.
 * Lập/chỉnh sửa lịch cho tuần tương lai không ghi Nhật ký chỉnh sửa & không báo nhóm.
 */
export function isFutureWeek(
  weekStartDate: string,
  now: VNNowInfo = getVNNow()
): boolean {
  return getWeekStartDate(weekStartDate) > now.weekStartDate;
}

/**
 * Chuyển ISO timestamp sang HH:mm theo giờ UTC+7.
 */
export function formatVNTimeFromISO(isoStr: string | null | undefined): string {
  if (!isoStr) return "";
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return "";
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  return `${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}`;
}

/**
 * Chuyển ISO timestamp sang "dd/MM HH:mm" theo giờ UTC+7.
 */
export function formatVNDateTimeFromISO(
  isoStr: string | null | undefined
): string {
  if (!isoStr) return "";
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return "";
  const shifted = new Date(date.getTime() + VN_OFFSET_MS);
  return `${pad2(shifted.getUTCDate())}/${pad2(
    shifted.getUTCMonth() + 1
  )} ${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}`;
}

/**
 * Khoảng thời gian UTC ISO tương ứng 00:00:00 -> 23:59:59.999 của một ngày UTC+7.
 */
export function getVNDayRangeUTC(dateStr: string): {
  startIso: string;
  endIso: string;
} {
  const start = new Date(`${dateStr}T00:00:00+07:00`);
  const end = new Date(`${dateStr}T23:59:59.999+07:00`);
  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
  };
}

/**
 * Tính số phút đi trễ (> 0) hoặc vào sớm (<= 0) so với start_time (UTC+7).
 */
export function calculateDelayMinutes(
  dateStr: string,
  startTime: string,
  startedAtIso: string
): number {
  const scheduledStart = new Date(
    `${dateStr}T${formatTimeHHMM(startTime)}:00+07:00`
  );
  const actualStart = new Date(startedAtIso);
  return Math.round(
    (actualStart.getTime() - scheduledStart.getTime()) / 60000
  );
}

/**
 * Chuyển YYYYMMDD -> YYYY-MM-DD.
 */
export function expandCompactDate(compactDate: string): string | null {
  if (!/^\d{8}$/.test(compactDate)) return null;
  return `${compactDate.slice(0, 4)}-${compactDate.slice(
    4,
    6
  )}-${compactDate.slice(6, 8)}`;
}
