import {
  addDays,
  formatVNDayLabel,
  getDateForWeekDay,
  getDayOfWeekFromDate,
  getVNNow,
  getWeekStartDate,
  minutesToHHMM,
  timeToMinutes,
} from "@/lib/time";
import type { MakeupSlotSuggestion, ScheduleSlot, Topic } from "@/lib/types";

const DAY_START_MIN = 4 * 60 + 30; // 04:30
const DAY_END_MIN = 22 * 60 + 30; // 22:30
const LUNCH_START_MIN = 11 * 60 + 30; // 11:30
const LUNCH_END_MIN = 13 * 60 + 30; // 13:30

/**
 * Thứ tự gốc 26 chuyên đề Tin học trong file Excel GO GO VOI 2027.xlsx.
 */
export const EXCEL_TOPIC_ORDER: string[] = [
  "bfs - dfs",
  "khớp cầu",
  "tplt mạnh + dag + siêu đồ thị",
  "dijkstra 1",
  "dijkstra 2",
  "rmq",
  "segment tree + fenwick tree",
  "sweepline",
  "dsu",
  "lca",
  "euler tour",
  "hash",
  "trie",
  "số học cơ bản",
  "modulo, tổ hợp, bao hàm loại trừ",
  "catalan",
  "dp bitmask",
  "dp digit",
  "dp sos",
  "dp nhân ma trận",
  "kmp",
  "dp thứ tự từ điển",
  "dp on tree",
  "hình học",
  "chia căn",
  "dp chia để trị",
];

const EXCEL_TOPIC_ORDER_MAP = new Map<string, number>(
  EXCEL_TOPIC_ORDER.map((name, idx) => [name, idx])
);

function getTopicDisplayBucket(topic: Topic): number {
  const doneCount = Object.keys(topic.completed_indices ?? {}).length;
  const isCompleted =
    topic.status === "completed" || doneCount >= topic.total_problems;
  if (isCompleted) return 2; // Đã hoàn thành -> cuối danh sách
  if (doneCount > 0) return 0; // Đang học -> đầu danh sách
  return 1; // Chưa bắt đầu -> ở giữa
}

/**
 * So sánh thứ tự hiển thị chuyên đề:
 * 1. Đang học lên đầu (bucket 0) -> Chưa bắt đầu (bucket 1) -> Đã hoàn thành xuống cuối (bucket 2)
 * 2. Trong cùng nhóm: chuyên đề thêm mới sau đứng trước (created_at mới hơn lên trước),
 *    còn các chuyên đề gốc trong file Excel giữ nguyên đúng thứ tự gốc.
 */
export function compareTopicsForDisplay(a: Topic, b: Topic): number {
  const bucketDiff = getTopicDisplayBucket(a) - getTopicDisplayBucket(b);
  if (bucketDiff !== 0) return bucketDiff;

  const idxA = EXCEL_TOPIC_ORDER_MAP.get(a.title.trim().toLowerCase()) ?? -1;
  const idxB = EXCEL_TOPIC_ORDER_MAP.get(b.title.trim().toLowerCase()) ?? -1;

  if (idxA === -1 && idxB === -1) {
    const timeA = Date.parse(a.created_at) || 0;
    const timeB = Date.parse(b.created_at) || 0;
    if (timeA !== timeB) return timeB - timeA;
    return a.title.localeCompare(b.title);
  }
  if (idxA === -1) return -1;
  if (idxB === -1) return 1;
  return idxA - idxB;
}

export function sortTopicsForDisplay<T extends Topic>(topics: T[]): T[] {
  return [...topics].sort(compareTopicsForDisplay);
}

/**
 * Môn học giám sát tiến độ theo kho Chuyên đề [1..N] (mặc định là TIN).
 */
export function isTopicTrackedSubject(subject: string): boolean {
  return subject.trim().toUpperCase() === "TIN";
}

/**
 * Ca tự học có giám sát theo chuyên đề / số bài cụ thể hay là tự học theo ghi chú.
 */
export function isTopicTrackedSlot(
  slot: Pick<
    ScheduleSlot,
    "slot_type" | "topic_id" | "target_indices" | "target_count"
  >
): boolean {
  return (
    slot.slot_type === "study" &&
    (Boolean(slot.topic_id) ||
      (slot.target_indices?.length ?? 0) > 0 ||
      (slot.target_count ?? 0) > 0)
  );
}

/**
 * Chuẩn hóa chuỗi hiển thị nội dung học chính của ca tự học, ví dụ: "Bài 7 (Dijkstra)".
 */
export function formatStudyWhat(
  slot: Pick<
    ScheduleSlot,
    "slot_type" | "target_indices" | "target_count"
  >,
  topic: Pick<Topic, "title"> | null | undefined
): string | null {
  if (slot.slot_type !== "study") return null;

  const indices = slot.target_indices ?? [];
  if (topic) {
    if (indices.length > 0) {
      return `Bài ${indices.join(", ")} (${topic.title})`;
    }
    if ((slot.target_count ?? 0) > 0) {
      return `${slot.target_count} bài (${topic.title})`;
    }
    return topic.title;
  }

  if (indices.length > 0) {
    return `Bài ${indices.join(", ")}`;
  }
  if ((slot.target_count ?? 0) > 0) {
    return `${slot.target_count} bài`;
  }
  return null;
}

function roundUpTo15(minutes: number): number {
  return Math.ceil(minutes / 15) * 15;
}

function scoreFreeWindow(startMin: number): number {
  // Ưu tiên khung tối (19:00-22:30), chiều muộn (15:00-17:15), sáng sớm (04:30-06:30)
  if (startMin >= 19 * 60 && startMin < 22 * 60 + 30) return 0;
  if (startMin >= 15 * 60 && startMin < 17 * 60 + 15) return 1;
  if (startMin >= 4 * 60 + 30 && startMin < 6 * 60 + 30) return 2;
  return 3;
}

function mergeBusyIntervals(
  intervals: Array<{ start: number; end: number }>
): Array<{ start: number; end: number }> {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [sorted[0]];
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr.start <= prev.end) {
      prev.end = Math.max(prev.end, curr.end);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

/**
 * Tìm tối đa maxSuggestions khung giờ rảnh (04:30 -> 22:30) để gợi ý xếp lịch học bù
 * khi ca tự học chưa hoàn thành.
 */
export function findFreeMakeupSlots(params: {
  sourceSlot: ScheduleSlot;
  sourceDate: string;
  allSlots: ScheduleSlot[];
  maxSuggestions?: number;
  nowTotalMinutes?: number;
  nowDateStr?: string;
}): MakeupSlotSuggestion[] {
  const {
    sourceSlot,
    sourceDate,
    allSlots,
    maxSuggestions = 3,
    nowTotalMinutes,
    nowDateStr,
  } = params;

  const rawDuration =
    timeToMinutes(sourceSlot.end_time) - timeToMinutes(sourceSlot.start_time);
  const duration = Math.min(90, Math.max(30, roundUpTo15(rawDuration || 45)));

  const vnNow = getVNNow();
  const currentNowDate = nowDateStr ?? vnNow.dateStr;
  const currentNowMin = nowTotalMinutes ?? vnNow.totalMinutes;

  const slotsByDate = new Map<string, ScheduleSlot[]>();
  for (const s of allSlots) {
    const d = getDateForWeekDay(s.week_start_date, s.day_of_week);
    const list = slotsByDate.get(d) ?? [];
    list.push(s);
    slotsByDate.set(d, list);
  }

  const primarySuggestions: MakeupSlotSuggestion[] = [];
  const lunchFallbackSuggestions: MakeupSlotSuggestion[] = [];

  for (let offset = 0; offset <= 5; offset += 1) {
    if (primarySuggestions.length >= maxSuggestions) break;

    const targetDate = addDays(sourceDate, offset);
    let minAllowedStart = DAY_START_MIN;

    if (offset === 0) {
      minAllowedStart = Math.max(
        minAllowedStart,
        roundUpTo15(timeToMinutes(sourceSlot.end_time))
      );
    }
    if (targetDate < currentNowDate) {
      continue;
    }
    if (targetDate === currentNowDate) {
      minAllowedStart = Math.max(minAllowedStart, roundUpTo15(currentNowMin));
    }

    if (minAllowedStart + duration > DAY_END_MIN) continue;

    const busy = mergeBusyIntervals(
      (slotsByDate.get(targetDate) ?? []).map((s) => ({
        start: timeToMinutes(s.start_time),
        end: timeToMinutes(s.end_time),
      }))
    );

    const freeGaps: Array<{ start: number; end: number }> = [];
    let cursor = minAllowedStart;
    for (const b of busy) {
      if (b.end <= cursor) continue;
      if (b.start > cursor) {
        freeGaps.push({ start: cursor, end: Math.min(b.start, DAY_END_MIN) });
      }
      cursor = Math.max(cursor, b.end);
      if (cursor >= DAY_END_MIN) break;
    }
    if (cursor < DAY_END_MIN) {
      freeGaps.push({ start: cursor, end: DAY_END_MIN });
    }

    const dayPrimary: Array<{ start: number; end: number; score: number }> = [];
    const dayLunchFallback: Array<{ start: number; end: number; score: number }> =
      [];

    for (const gap of freeGaps) {
      if (gap.end - gap.start < duration) continue;

      // Tách phần ngoài giờ nghỉ trưa 11:30-13:30 trước
      const candidates: Array<{ start: number; isLunch: boolean }> = [];
      if (gap.start < LUNCH_START_MIN) {
        const beforeLunchEnd = Math.min(gap.end, LUNCH_START_MIN);
        if (beforeLunchEnd - gap.start >= duration) {
          candidates.push({ start: gap.start, isLunch: false });
        }
      }
      if (gap.end > LUNCH_END_MIN) {
        const afterLunchStart = Math.max(gap.start, LUNCH_END_MIN);
        if (gap.end - afterLunchStart >= duration) {
          candidates.push({ start: afterLunchStart, isLunch: false });
        }
      }
      if (candidates.length === 0) {
        candidates.push({ start: gap.start, isLunch: true });
      }

      for (const c of candidates) {
        const item = {
          start: c.start,
          end: c.start + duration,
          score: scoreFreeWindow(c.start),
        };
        if (c.isLunch) {
          dayLunchFallback.push(item);
        } else {
          dayPrimary.push(item);
        }
      }
    }

    dayPrimary.sort((a, b) => a.score - b.score || a.start - b.start);
    const weekStartDate = getWeekStartDate(targetDate);
    const dayOfWeek = getDayOfWeekFromDate(targetDate);
    const dayLabel = formatVNDayLabel(targetDate);

    for (const pick of dayPrimary.slice(0, 2)) {
      if (primarySuggestions.length >= maxSuggestions) break;
      primarySuggestions.push({
        week_start_date: weekStartDate,
        day_of_week: dayOfWeek,
        date: targetDate,
        day_label: dayLabel,
        start_time: minutesToHHMM(pick.start),
        end_time: minutesToHHMM(pick.end),
      });
    }

    for (const pick of dayLunchFallback.slice(0, 1)) {
      lunchFallbackSuggestions.push({
        week_start_date: weekStartDate,
        day_of_week: dayOfWeek,
        date: targetDate,
        day_label: dayLabel,
        start_time: minutesToHHMM(pick.start),
        end_time: minutesToHHMM(pick.end),
      });
    }
  }

  if (primarySuggestions.length > 0) {
    return primarySuggestions.slice(0, maxSuggestions);
  }
  return lunchFallbackSuggestions.slice(0, maxSuggestions);
}
