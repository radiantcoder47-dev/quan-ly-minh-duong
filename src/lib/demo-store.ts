import crypto from "crypto";
import { validateEditReason } from "@/lib/auth";
import {
  findFreeMakeupSlots,
  isTopicTrackedSlot,
  isTopicTrackedSubject,
  sortTopicsForDisplay,
} from "@/lib/study-helpers";
import { prepareClonedSlotPayload } from "@/lib/study-sync";
import {
  computeTinProgressStats,
  type TinProgressStats,
} from "@/lib/tin-progress";
import {
  addDays,
  formatTimeHHMM,
  formatVNDayLabel,
  formatVNDayMonth,
  getDateForWeekDay,
  getVNDayRangeUTC,
  getVNNow,
  getWeekStartDate,
  isFutureWeek,
  timeToMinutes,
} from "@/lib/time";
import type {
  MakeupSlotSuggestion,
  RolloverSuggestion,
  ScheduleAuditLog,
  ScheduleSlot,
  ScheduleSlotWithRelations,
  ScheduledSlotReference,
  SessionLog,
  SessionLogWithSlot,
  Topic,
  TopicWithSchedule,
} from "@/lib/types";

interface DemoDatabase {
  topics: Topic[];
  slots: ScheduleSlot[];
  sessions: SessionLog[];
  audits: ScheduleAuditLog[];
}

const globalForDemo = globalThis as unknown as {
  __mdStudyDemoDb?: DemoDatabase;
};

function makeRangeMap(
  from: number,
  to: number,
  baseDate: string
): Record<string, string> {
  const result: Record<string, string> = {};
  for (let i = from; i <= to; i++) {
    result[String(i)] = addDays(baseDate, -Math.max(1, 16 - i));
  }
  return result;
}

function createInitialDemoDb(): DemoDatabase {
  const vnNow = getVNNow();
  const weekStart = vnNow.weekStartDate;
  const nowIso = new Date().toISOString();

  const idBfs = "11111111-1111-4111-8111-111111111101";
  const idKhopCau = "11111111-1111-4111-8111-111111111102";
  const idTplt = "11111111-1111-4111-8111-111111111103";
  const idDijkstra = "11111111-1111-4111-8111-111111111104";
  const idSegTree = "11111111-1111-4111-8111-111111111105";
  const idIelts = "11111111-1111-4111-8111-111111111106";
  const idCoHanh = "11111111-1111-4111-8111-111111111107";

  const makeTinTopic = (
    id: string,
    title: string,
    url: string,
    total: number,
    doneCount = 0
  ): Topic => ({
    id,
    subject: "TIN",
    title,
    problem_url: url,
    total_problems: total,
    completed_indices: doneCount > 0 ? makeRangeMap(1, doneCount, vnNow.dateStr) : {},
    status: doneCount >= total ? "completed" : "in_progress",
    created_at: nowIso,
    updated_at: nowIso,
  });

  const topics: Topic[] = [
    makeTinTopic(idBfs, "BFS - DFS", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w24", 15, 15),
    makeTinTopic(idKhopCau, "Khớp cầu", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w25", 8, 4),
    makeTinTopic(idTplt, "TPLT mạnh + DAG + siêu đồ thị", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w26", 12, 9),
    makeTinTopic(idDijkstra, "Dijkstra 1", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w27", 11, 11),
    makeTinTopic("11111111-1111-4111-8111-111111111108", "Dijkstra 2", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w28", 20, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111109", "RMQ", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w31", 18, 0),
    makeTinTopic(idSegTree, "Segment tree + Fenwick tree", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w32", 30, 15),
    makeTinTopic("11111111-1111-4111-8111-111111111110", "Sweepline", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w35", 13, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111111", "DSU", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w36", 16, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111112", "LCA", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w37", 11, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111113", "Euler tour", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w38", 13, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111114", "Hash", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w39", 13, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111115", "Trie", "https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w40", 13, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111116", "Số học cơ bản", "https://oj.vnoi.info/contest/gogovoi_luyende02_week1", 24, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111117", "Modulo, tổ hợp, bao hàm loại trừ", "https://oj.vnoi.info/contest/gogovoi_luyende02_week2", 21, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111118", "Catalan", "https://oj.vnoi.info/contest/gogovoi_luyende02_week2_1", 13, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111119", "DP bitmask", "https://oj.vnoi.info/contest/gogovoi_luyende02_week3", 15, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111120", "DP digit", "https://oj.vnoi.info/contest/gogovoi_luyende02_week4", 12, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111121", "DP SOS", "https://oj.vnoi.info/contest/gogovoi_luyende02_week5", 6, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111122", "DP nhân ma trận", "https://oj.vnoi.info/contest/gogovoi_luyende02_week6", 11, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111123", "KMP", "https://oj.vnoi.info/contest/gogovoi_luyende02_week7", 9, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111124", "DP thứ tự từ điển", "https://oj.vnoi.info/contest/gogovoi_luyende02_week8", 11, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111125", "DP on tree", "https://oj.vnoi.info/contest/gogovoi_luyende02_week9", 13, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111126", "Hình học", "https://oj.vnoi.info/contest/gogovoi_luyende02_week10", 26, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111127", "Chia căn", "https://oj.vnoi.info/contest/gogovoi_luyende02_week13", 23, 0),
    makeTinTopic("11111111-1111-4111-8111-111111111128", "DP chia để trị", "https://oj.vnoi.info/contest/gogovoi_luyende02_week17", 7, 0),
    {
      id: idIelts,
      subject: "IELTS",
      title: "IELTS Reading Cambridge 19",
      problem_url: "https://drive.google.com/",
      total_problems: 8,
      completed_indices: makeRangeMap(1, 4, vnNow.dateStr),
      status: "in_progress",
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: idCoHanh,
      subject: "BT CÔ HẠNH",
      title: "Đề luyện HSG Quốc gia tuần này",
      problem_url: "https://drive.google.com/",
      total_problems: 5,
      completed_indices: makeRangeMap(1, 2, vnNow.dateStr),
      status: "in_progress",
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const makeSlot = (
    id: string,
    day: number,
    start: string,
    end: string,
    subject: string,
    slotType: "fixed" | "study",
    topicId: string | null = null,
    targetIndices: number[] = [],
    notes: string | null = null
  ): ScheduleSlot => ({
    id,
    week_start_date: weekStart,
    day_of_week: day,
    start_time: start,
    end_time: end,
    subject,
    slot_type: slotType,
    topic_id: topicId,
    target_count: targetIndices.length,
    target_indices: targetIndices,
    notes,
    created_at: nowIso,
    updated_at: nowIso,
  });

  const monMorningId = "22222222-2222-4222-8222-222222222201";
  const tueIeltsId = "22222222-2222-4222-8222-222222222208";

  const slots: ScheduleSlot[] = [
    // Thứ 2
    makeSlot(monMorningId, 2, "04:30", "06:00", "TIN", "study", idKhopCau, [5, 6], "Luyện bài Khớp cầu mức vừa"),
    makeSlot(crypto.randomUUID(), 2, "07:00", "11:30", "NDU GIFTED SCHOOL", "fixed", null, [], "Học chính khóa buổi sáng"),
    makeSlot(crypto.randomUUID(), 2, "13:30", "17:00", "NDU GIFTED SCHOOL", "fixed", null, [], "Học đội tuyển chiều"),
    makeSlot(crypto.randomUUID(), 2, "17:15", "18:00", "exercise", "study", null, [], "Chạy bộ / thể dục"),
    makeSlot(crypto.randomUUID(), 2, "18:00", "19:00", "eat + go to bath", "fixed", null, [], "Ăn tối cùng gia đình & vệ sinh cá nhân"),
    makeSlot(crypto.randomUUID(), 2, "19:00", "21:30", "TIN", "study", idSegTree, [16, 17, 18], "Code Segment Tree Lazy Propagation"),

    // Thứ 3
    makeSlot(crypto.randomUUID(), 3, "04:30", "06:00", "TIN", "study", idTplt, [1, 2], "Tarjan tìm TPLT mạnh"),
    makeSlot(crypto.randomUUID(), 3, "07:00", "11:30", "NDU GIFTED SCHOOL", "fixed", null, [], "Học chính khóa buổi sáng"),
    makeSlot(crypto.randomUUID(), 3, "13:30", "17:00", "NDU GIFTED SCHOOL", "fixed", null, [], "Học chính khóa buổi chiều"),
    makeSlot(crypto.randomUUID(), 3, "17:15", "18:00", "exercise", "study", null, [], "Thể dục"),
    makeSlot(crypto.randomUUID(), 3, "18:00", "19:00", "eat + go to bath", "fixed", null, [], "Ăn tối & nghỉ ngơi"),
    makeSlot(crypto.randomUUID(), 3, "19:00", "20:30", "IELTS", "fixed", null, [], "Lớp học IELTS"),
    makeSlot(tueIeltsId, 3, "20:30", "21:30", "BT IELTS", "study", null, [], "Làm full Test 5 Reading"),

    // Thứ 4
    makeSlot(crypto.randomUUID(), 4, "04:30", "06:00", "TIN", "study", idKhopCau, [7, 8], "Hoàn thành nốt chuyên đề Khớp cầu"),
    makeSlot(crypto.randomUUID(), 4, "07:00", "11:30", "NDU GIFTED SCHOOL", "fixed", null, [], "Học chính khóa buổi sáng"),
    makeSlot(crypto.randomUUID(), 4, "13:30", "17:00", "NDU GIFTED SCHOOL", "fixed", null, [], "Bồi dưỡng HSG Tin"),
    makeSlot(crypto.randomUUID(), 4, "17:15", "18:00", "exercise", "study", null, [], "Chạy bộ / đá bóng"),
    makeSlot(crypto.randomUUID(), 4, "18:00", "19:00", "eat + go to bath", "fixed", null, [], "Ăn tối & vệ sinh cá nhân"),
    makeSlot(crypto.randomUUID(), 4, "19:00", "21:30", "TIN", "study", idSegTree, [19, 20, 21], "Bài tập Fenwick Tree 2D & Segment Tree"),

    // Thứ 5
    makeSlot(crypto.randomUUID(), 5, "04:30", "06:00", "TIN", "study", idDijkstra, [1, 2], "Ôn lại Dijkstra & Priority Queue"),
    makeSlot(crypto.randomUUID(), 5, "07:00", "11:30", "NDU GIFTED SCHOOL", "fixed", null, [], "Học chính khóa buổi sáng"),
    makeSlot(crypto.randomUUID(), 5, "13:30", "17:00", "NDU GIFTED SCHOOL", "fixed", null, [], "Học chính khóa buổi chiều"),
    makeSlot(crypto.randomUUID(), 5, "17:15", "18:00", "exercise", "study", null, [], "Thể dục"),
    makeSlot(crypto.randomUUID(), 5, "18:00", "19:00", "eat + go to bath", "fixed", null, [], "Ăn tối & nghỉ ngơi"),
    makeSlot(crypto.randomUUID(), 5, "19:00", "20:30", "IELTS", "fixed", null, [], "Lớp học IELTS"),
    makeSlot(crypto.randomUUID(), 5, "20:30", "21:30", "BT IELTS", "study", null, [], "Làm Test 6 & chữa từ vựng"),

    // Thứ 6
    makeSlot(crypto.randomUUID(), 6, "04:30", "06:00", "TIN", "study", idTplt, [3, 4], "DAG + Quy hoạch động trên DAG"),
    makeSlot(crypto.randomUUID(), 6, "07:00", "11:30", "NDU GIFTED SCHOOL", "fixed", null, [], "Học chính khóa buổi sáng"),
    makeSlot(crypto.randomUUID(), 6, "13:30", "17:00", "NDU GIFTED SCHOOL", "fixed", null, [], "Bồi dưỡng HSG Tin"),
    makeSlot(crypto.randomUUID(), 6, "17:15", "18:00", "exercise", "study", null, [], "Thể dục"),
    makeSlot(crypto.randomUUID(), 6, "18:00", "19:00", "eat + go to bath", "fixed", null, [], "Ăn tối & vệ sinh cá nhân"),
    makeSlot(crypto.randomUUID(), 6, "19:00", "21:30", "TIN", "study", idSegTree, [22, 23, 24], "Giải bài tổng hợp Segment Tree"),

    // Thứ 7
    makeSlot(crypto.randomUUID(), 7, "04:30", "06:00", "TIN", "study", idDijkstra, [3, 4], "Dijkstra biến thể trạng thái"),
    makeSlot(crypto.randomUUID(), 7, "07:30", "10:30", "CÔ HẠNH", "fixed", null, [], "Học chuyên đề cùng cô Hạnh"),
    makeSlot(crypto.randomUUID(), 7, "17:15", "18:00", "exercise", "study", null, [], "Thể dục cuối tuần"),
    makeSlot(crypto.randomUUID(), 7, "18:00", "19:00", "eat + go to bath", "fixed", null, [], "Ăn tối & nghỉ ngơi"),
    makeSlot(crypto.randomUUID(), 7, "19:00", "21:30", "BT CÔ HẠNH", "study", null, [], "Giải đề cô Hạnh giao về nhà"),

    // Chủ nhật
    makeSlot(crypto.randomUUID(), 8, "08:00", "11:00", "TIN", "study", idTplt, [5, 6, 7], "Ôn tập đồ thị có hướng cuối tuần"),
    makeSlot(crypto.randomUUID(), 8, "17:15", "18:00", "exercise", "study", null, [], "Thể dục"),
    makeSlot(crypto.randomUUID(), 8, "18:00", "19:00", "eat + go to bath", "fixed", null, [], "Ăn tối cùng gia đình"),
    makeSlot(crypto.randomUUID(), 8, "19:00", "20:15", "BT IELTS", "study", null, [], "Luyện đề Reading Test 7"),
    makeSlot(crypto.randomUUID(), 8, "20:15", "21:30", "BT CÔ HẠNH", "study", null, [], "Hoàn tất bài cuối của cô Hạnh"),
  ];

  const sessions: SessionLog[] = [
    {
      id: crypto.randomUUID(),
      slot_id: monMorningId,
      date: weekStart,
      started_at: `${weekStart}T04:31:00+07:00`,
      checked_in_at: `${weekStart}T05:58:00+07:00`,
      status: "completed",
      actual_completed_count: 2,
      completed_problem_indices: [5, 6],
      excuse_category: null,
      excuse_note: null,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: crypto.randomUUID(),
      slot_id: tueIeltsId,
      date: addDays(weekStart, 1),
      started_at: `${addDays(weekStart, 1)}T20:32:00+07:00`,
      checked_in_at: `${addDays(weekStart, 1)}T21:30:00+07:00`,
      status: "incomplete",
      actual_completed_count: 0,
      completed_problem_indices: [],
      excuse_category: "Nhiều bài tập trên trường",
      excuse_note: "Chưa kịp làm xong passage 3 do ưu tiên bài kiểm tra trên lớp",
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const audits: ScheduleAuditLog[] = [
    {
      id: crypto.randomUUID(),
      action_type: "UPDATE_SLOT",
      subject: "TIN",
      day_label: formatVNDayLabel(addDays(weekStart, 2)),
      change_summary:
        "Ca TIN 19:00-21:30: Giảm mục tiêu từ 4 bài xuống 3 bài (#19, #20, #21)",
      edit_reason: "Điều chỉnh khối lượng cho vừa sức vì bài Fenwick 2D khá dài",
      created_at: nowIso,
    },
  ];

  return { topics, slots, sessions, audits };
}

function getDb(): DemoDatabase {
  if (!globalForDemo.__mdStudyDemoDb) {
    globalForDemo.__mdStudyDemoDb = createInitialDemoDb();
  }
  return globalForDemo.__mdStudyDemoDb;
}

export function demoGetTopics(): {
  topics: TopicWithSchedule[];
  weekStartDate: string;
} {
  const db = getDb();
  const vnNow = getVNNow();

  const scheduleMap: Record<
    string,
    Record<string, ScheduledSlotReference[]>
  > = {};

  for (const slot of db.slots) {
    if (
      slot.week_start_date !== vnNow.weekStartDate ||
      slot.slot_type !== "study" ||
      !slot.topic_id
    ) {
      continue;
    }
    if (!scheduleMap[slot.topic_id]) scheduleMap[slot.topic_id] = {};
    const slotDate = getDateForWeekDay(slot.week_start_date, slot.day_of_week);
    const ref: ScheduledSlotReference = {
      slot_id: slot.id,
      day_of_week: slot.day_of_week,
      day_label: formatVNDayLabel(slotDate),
      start_time: formatTimeHHMM(slot.start_time),
      end_time: formatTimeHHMM(slot.end_time),
    };
    for (const idx of slot.target_indices) {
      const key = String(idx);
      if (!scheduleMap[slot.topic_id][key]) {
        scheduleMap[slot.topic_id][key] = [];
      }
      scheduleMap[slot.topic_id][key].push(ref);
    }
  }

  const topics = sortTopicsForDisplay(
    db.topics.map((t) => ({
      ...t,
      scheduled_indices_this_week: scheduleMap[t.id] ?? {},
    }))
  );

  return { topics, weekStartDate: vnNow.weekStartDate };
}

export function demoCreateTopic(input: {
  subject: string;
  title: string;
  problem_url: string | null;
  total_problems: number;
  edit_reason?: string;
}): Topic {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const topic: Topic = {
    id: crypto.randomUUID(),
    subject: input.subject,
    title: input.title,
    problem_url: input.problem_url,
    total_problems: input.total_problems,
    completed_indices: {},
    status: "in_progress",
    created_at: nowIso,
    updated_at: nowIso,
  };
  db.topics.unshift(topic);

  return topic;
}

export function demoUpdateTopic(
  id: string,
  input: {
    subject?: string;
    title?: string;
    problem_url?: string | null;
    total_problems?: number;
    completed_indices?: Record<string, string>;
    edit_reason: string;
  }
): Topic | null {
  const db = getDb();
  const idx = db.topics.findIndex((t) => t.id === id);
  if (idx === -1) return null;

  const prev = db.topics[idx];
  const nextTotal = input.total_problems ?? prev.total_problems;
  const rawCompleted = input.completed_indices ?? prev.completed_indices;
  const filtered: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawCompleted)) {
    const n = Number(k);
    if (n >= 1 && n <= nextTotal) filtered[k] = v;
  }

  const completedCount = Object.keys(filtered).length;
  const updated: Topic = {
    ...prev,
    subject: input.subject ?? prev.subject,
    title: input.title ?? prev.title,
    problem_url:
      input.problem_url !== undefined ? input.problem_url : prev.problem_url,
    total_problems: nextTotal,
    completed_indices: filtered,
    status: completedCount >= nextTotal ? "completed" : "in_progress",
    updated_at: new Date().toISOString(),
  };
  db.topics[idx] = updated;

  const prevCount = Object.keys(prev.completed_indices).length;
  db.audits.unshift({
    id: crypto.randomUUID(),
    action_type: "UPDATE_TOPIC",
    subject: updated.subject,
    day_label: formatVNDayLabel(getVNNow().dateStr),
    change_summary: `Cập nhật chuyên đề [${updated.subject}] "${updated.title}": tiến độ ${prevCount}/${prev.total_problems} → ${completedCount}/${nextTotal} bài`,
    edit_reason: input.edit_reason,
    created_at: new Date().toISOString(),
  });

  return updated;
}

export function demoDeleteTopic(id: string, editReason: string): boolean {
  const db = getDb();
  const idx = db.topics.findIndex((t) => t.id === id);
  if (idx === -1) return false;
  const [removed] = db.topics.splice(idx, 1);
  for (const slot of db.slots) {
    if (slot.topic_id === id) slot.topic_id = null;
  }
  db.audits.unshift({
    id: crypto.randomUUID(),
    action_type: "UPDATE_TOPIC",
    subject: removed.subject,
    day_label: formatVNDayLabel(getVNNow().dateStr),
    change_summary: `Xóa chuyên đề [${removed.subject}] "${removed.title}"`,
    edit_reason: editReason,
    created_at: new Date().toISOString(),
  });
  return true;
}

export function demoGetSchedule(rawWeekStart?: string): {
  weekStartDate: string;
  weekEndDate: string;
  todayDate: string;
  slots: ScheduleSlotWithRelations[];
} {
  const db = getDb();
  const vnNow = getVNNow();
  const weekStartDate = getWeekStartDate(rawWeekStart || vnNow.weekStartDate);
  const weekEndDate = addDays(weekStartDate, 6);

  const slots = db.slots
    .filter((s) => s.week_start_date === weekStartDate)
    .sort((a, b) => {
      if (a.day_of_week !== b.day_of_week) return a.day_of_week - b.day_of_week;
      return timeToMinutes(a.start_time) - timeToMinutes(b.start_time);
    })
    .map((slot) => {
      const slotDate = getDateForWeekDay(weekStartDate, slot.day_of_week);
      const topic = db.topics.find((t) => t.id === slot.topic_id) ?? null;
      const sessionLog =
        db.sessions.find(
          (l) => l.slot_id === slot.id && l.date === slotDate
        ) ?? null;
      return {
        ...slot,
        start_time: formatTimeHHMM(slot.start_time),
        end_time: formatTimeHHMM(slot.end_time),
        topic,
        session_log: sessionLog,
        slot_date: slotDate,
      };
    });

  return { weekStartDate, weekEndDate, todayDate: vnNow.dateStr, slots };
}

export function demoGetSlotWithTopic(
  slotId: string
): { slot: ScheduleSlot; topic: Topic | null } | null {
  const db = getDb();
  const slot = db.slots.find((s) => s.id === slotId);
  if (!slot) return null;
  const topic = db.topics.find((t) => t.id === slot.topic_id) ?? null;
  return { slot, topic };
}

export function demoCreateSlot(input: {
  week_start_date: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  subject: string;
  slot_type: "fixed" | "study";
  topic_id: string | null;
  target_count: number;
  target_indices: number[];
  notes: string | null;
  edit_reason?: string;
}): ScheduleSlot & { topic: Topic | null } {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const weekStartDate = getWeekStartDate(input.week_start_date);
  const isStudy = input.slot_type === "study";
  const uniqueIndices = isStudy
    ? Array.from(new Set(input.target_indices)).sort((a, b) => a - b)
    : [];
  const targetCount = isStudy
    ? uniqueIndices.length > 0
      ? uniqueIndices.length
      : input.target_count
    : 0;

  const slot: ScheduleSlot = {
    id: crypto.randomUUID(),
    week_start_date: weekStartDate,
    day_of_week: input.day_of_week,
    start_time: formatTimeHHMM(input.start_time),
    end_time: formatTimeHHMM(input.end_time),
    subject: input.subject,
    slot_type: input.slot_type,
    topic_id: isStudy ? input.topic_id : null,
    target_count: targetCount,
    target_indices: uniqueIndices,
    notes: input.notes,
    created_at: nowIso,
    updated_at: nowIso,
  };
  db.slots.push(slot);

  const topic = db.topics.find((t) => t.id === slot.topic_id) ?? null;
  return { ...slot, topic };
}

export function demoUpdateSlot(
  id: string,
  input: {
    day_of_week?: number;
    start_time?: string;
    end_time?: string;
    subject?: string;
    slot_type?: "fixed" | "study";
    topic_id?: string | null;
    target_count?: number;
    target_indices?: number[];
    notes?: string | null;
    edit_reason?: string;
  }
):
  | { slot: ScheduleSlot & { topic: Topic | null }; notified: boolean }
  | { error: string }
  | null {
  const db = getDb();
  const idx = db.slots.findIndex((s) => s.id === id);
  if (idx === -1) return null;

  const prev = db.slots[idx];
  const futureWeek = isFutureWeek(prev.week_start_date);
  const editReason = validateEditReason(input.edit_reason);
  if (!futureWeek && !editReason) {
    return { error: "Lý do sửa ca học phải có ít nhất 10 ký tự." };
  }

  const nextStart = formatTimeHHMM(input.start_time ?? prev.start_time);
  const nextEnd = formatTimeHHMM(input.end_time ?? prev.end_time);
  if (timeToMinutes(nextEnd) <= timeToMinutes(nextStart)) {
    return { error: "Giờ kết thúc phải lớn hơn giờ bắt đầu." };
  }

  const nextSlotType = input.slot_type ?? prev.slot_type;
  const isStudy = nextSlotType === "study";
  const nextDay = input.day_of_week ?? prev.day_of_week;
  const nextSubject = input.subject ?? prev.subject;
  const nextTopicId = isStudy
    ? input.topic_id !== undefined
      ? input.topic_id
      : prev.topic_id
    : null;
  const nextIndices = isStudy
    ? input.target_indices !== undefined
      ? Array.from(new Set(input.target_indices)).sort((a, b) => a - b)
      : prev.target_indices
    : [];
  const nextTargetCount = isStudy
    ? input.target_indices !== undefined
      ? nextIndices.length > 0
        ? nextIndices.length
        : input.target_count ?? 0
      : input.target_count ?? prev.target_count
    : 0;

  const updated: ScheduleSlot = {
    ...prev,
    day_of_week: nextDay,
    start_time: nextStart,
    end_time: nextEnd,
    subject: nextSubject,
    slot_type: nextSlotType,
    topic_id: nextTopicId,
    target_count: nextTargetCount,
    target_indices: nextIndices,
    notes: input.notes !== undefined ? input.notes : prev.notes,
    updated_at: new Date().toISOString(),
  };
  db.slots[idx] = updated;

  const topic = db.topics.find((t) => t.id === updated.topic_id) ?? null;
  if (!futureWeek && editReason) {
    const slotDate = getDateForWeekDay(
      updated.week_start_date,
      updated.day_of_week
    );
    db.audits.unshift({
      id: crypto.randomUUID(),
      action_type: "UPDATE_SLOT",
      subject: updated.subject,
      day_label: formatVNDayLabel(slotDate),
      change_summary: `Cập nhật ca ${updated.subject} ${nextStart}-${nextEnd} (mục tiêu ${nextTargetCount} bài)`,
      edit_reason: editReason,
      created_at: new Date().toISOString(),
    });
  }

  return { slot: { ...updated, topic }, notified: !futureWeek };
}

export function demoDeleteSlot(
  id: string,
  editReasonRaw?: string
): { deleted: true; notified: boolean } | { error: string } | null {
  const db = getDb();
  const idx = db.slots.findIndex((s) => s.id === id);
  if (idx === -1) return null;

  const prev = db.slots[idx];
  const futureWeek = isFutureWeek(prev.week_start_date);
  const editReason = validateEditReason(editReasonRaw);
  if (!futureWeek && !editReason) {
    return { error: "Lý do xóa ca học phải có ít nhất 10 ký tự." };
  }

  const [removed] = db.slots.splice(idx, 1);
  db.sessions = db.sessions.filter((s) => s.slot_id !== id);
  if (!futureWeek && editReason) {
    const slotDate = getDateForWeekDay(
      removed.week_start_date,
      removed.day_of_week
    );
    db.audits.unshift({
      id: crypto.randomUUID(),
      action_type: "DELETE_SLOT",
      subject: removed.subject,
      day_label: formatVNDayLabel(slotDate),
      change_summary: `Xóa ca ${removed.subject} ${formatTimeHHMM(
        removed.start_time
      )}-${formatTimeHHMM(removed.end_time)}`,
      edit_reason: editReason,
      created_at: new Date().toISOString(),
    });
  }
  return { deleted: true, notified: !futureWeek };
}

export function demoCloneWeek(input: {
  source_week_start: string;
  target_week_start: string;
  replace_existing: boolean;
  edit_reason?: string;
}): { clonedCount: number; needNewTopicCount: number } | { error: string } {
  const db = getDb();
  const sourceWeek = getWeekStartDate(input.source_week_start);
  const targetWeek = getWeekStartDate(input.target_week_start);
  if (sourceWeek === targetWeek) {
    return { error: "Tuần nguồn và tuần đích không được trùng nhau." };
  }

  const sourceSlots = db.slots.filter((s) => s.week_start_date === sourceWeek);
  if (sourceSlots.length === 0) {
    return {
      error: `Tuần bắt đầu ${formatVNDayMonth(
        sourceWeek
      )} chưa có lịch nào để sao chép.`,
    };
  }

  if (input.replace_existing) {
    db.slots = db.slots.filter((s) => s.week_start_date !== targetWeek);
  }

  const nowIso = new Date().toISOString();
  const cloned = sourceSlots.map((slot) => {
    const topic = db.topics.find((t) => t.id === slot.topic_id) ?? null;
    const payload = prepareClonedSlotPayload(slot, topic, targetWeek);
    return {
      ...payload,
      id: crypto.randomUUID(),
      created_at: nowIso,
      updated_at: nowIso,
    };
  });

  db.slots.push(...cloned);
  const needNewTopicCount = cloned.filter(
    (s) =>
      s.slot_type === "study" &&
      (Boolean(s.topic_id) || isTopicTrackedSubject(s.subject)) &&
      s.target_count === 0
  ).length;

  return { clonedCount: cloned.length, needNewTopicCount };
}

export function demoRollover(input: {
  target_slot_id: string;
  problem_indices: number[];
  remaining_count: number;
  edit_reason: string;
}): ScheduleSlot | null {
  const db = getDb();
  const target = db.slots.find((s) => s.id === input.target_slot_id);
  if (!target) return null;

  const merged = Array.from(
    new Set([...target.target_indices, ...input.problem_indices])
  ).sort((a, b) => a - b);
  target.target_indices = merged;
  target.target_count =
    merged.length > 0
      ? Math.max(merged.length, target.target_count)
      : target.target_count + input.remaining_count;
  target.updated_at = new Date().toISOString();

  const targetDate = getDateForWeekDay(
    target.week_start_date,
    target.day_of_week
  );
  db.audits.unshift({
    id: crypto.randomUUID(),
    action_type: "UPDATE_SLOT",
    subject: target.subject,
    day_label: formatVNDayLabel(targetDate),
    change_summary: `Dời bài nợ vào ca ${target.subject} ${target.start_time}-${target.end_time} (mục tiêu mới: ${target.target_count} bài)`,
    edit_reason: input.edit_reason,
    created_at: new Date().toISOString(),
  });

  return target;
}

export function demoGetSessions(params: {
  date?: string | null;
  weekStart?: string | null;
  limit?: number;
}): { logs: SessionLogWithSlot[]; todayDate: string } {
  const db = getDb();
  let items = [...db.sessions];
  if (params.date) {
    items = items.filter((l) => l.date === params.date);
  } else if (params.weekStart) {
    const ws = getWeekStartDate(params.weekStart);
    const we = addDays(ws, 6);
    items = items.filter((l) => l.date >= ws && l.date <= we);
  }

  items.sort((a, b) => b.date.localeCompare(a.date));
  if (params.limit) items = items.slice(0, params.limit);

  const logs: SessionLogWithSlot[] = items.map((log) => {
    const slot = db.slots.find((s) => s.id === log.slot_id);
    const topic = slot
      ? db.topics.find((t) => t.id === slot.topic_id) ?? null
      : null;
    return {
      ...log,
      slot: slot
        ? {
            ...slot,
            start_time: formatTimeHHMM(slot.start_time),
            end_time: formatTimeHHMM(slot.end_time),
            topic,
          }
        : null,
    };
  });

  return { logs, todayDate: getVNNow().dateStr };
}

export function demoStartSession(
  slotId: string,
  dateStr?: string
): SessionLog {
  const db = getDb();
  const date = dateStr || getVNNow().dateStr;
  const nowIso = new Date().toISOString();
  const existing = db.sessions.find(
    (l) => l.slot_id === slotId && l.date === date
  );
  if (existing) {
    existing.started_at = existing.started_at ?? nowIso;
    if (existing.status === "pending" || existing.status === "missed") {
      existing.status = "in_progress";
    }
    existing.updated_at = nowIso;
    return existing;
  }

  const created: SessionLog = {
    id: crypto.randomUUID(),
    slot_id: slotId,
    date,
    started_at: nowIso,
    checked_in_at: null,
    status: "in_progress",
    actual_completed_count: 0,
    completed_problem_indices: [],
    excuse_category: null,
    excuse_note: null,
    created_at: nowIso,
    updated_at: nowIso,
  };
  db.sessions.unshift(created);
  return created;
}

export function demoCheckinSession(input: {
  slot_id: string;
  date?: string;
  completed_problem_indices: number[];
  actual_completed_count?: number;
  completed?: boolean;
  excuse_category?: string | null;
  excuse_note?: string | null;
}):
  | {
      session: SessionLog;
      topic: Topic | null;
      rolloverSuggestion: RolloverSuggestion | null;
      makeupSuggestions: MakeupSlotSuggestion[];
    }
  | { error: string; status: number } {
  const db = getDb();
  const dateStr = input.date || getVNNow().dateStr;
  const slot = db.slots.find((s) => s.id === input.slot_id);
  if (!slot) return { error: "Không tìm thấy ca học.", status: 404 };

  const topicTracked = isTopicTrackedSlot(slot);
  const uniqueCompleted = topicTracked
    ? Array.from(new Set(input.completed_problem_indices)).sort((a, b) => a - b)
    : [];
  const actualCount = topicTracked
    ? input.actual_completed_count !== undefined
      ? Math.max(input.actual_completed_count, uniqueCompleted.length)
      : uniqueCompleted.length
    : 0;
  const isCompleted = topicTracked
    ? input.completed === false
      ? false
      : slot.target_count === 0 || actualCount >= slot.target_count
    : input.completed !== undefined
    ? input.completed
    : true;

  if (!isCompleted) {
    if (!input.excuse_category?.trim()) {
      return {
        error: topicTracked
          ? "Số bài hoàn thành chưa đạt mục tiêu, vui lòng chọn nhóm lý do."
          : "Ca học chưa hoàn thành, vui lòng chọn nhóm lý do.",
        status: 400,
      };
    }
    if (!input.excuse_note?.trim()) {
      return {
        error: topicTracked
          ? "Số bài hoàn thành chưa đạt mục tiêu, vui lòng nhập ghi chú giải trình ngắn."
          : "Ca học chưa hoàn thành, vui lòng nhập ghi chú giải trình ngắn.",
        status: 400,
      };
    }
  }

  const nowIso = new Date().toISOString();
  let log = db.sessions.find(
    (l) => l.slot_id === slot.id && l.date === dateStr
  );
  const alreadyCheckedIn =
    Boolean(log?.checked_in_at) ||
    log?.status === "completed" ||
    log?.status === "incomplete";
  if (alreadyCheckedIn) {
    return {
      error:
        "Ca học này đã được xác nhận nghiệm thu trước đó và đã khóa, không thể xác nhận lại.",
      status: 409,
    };
  }
  if (log) {
    log.started_at = log.started_at ?? nowIso;
    log.checked_in_at = nowIso;
    log.status = isCompleted ? "completed" : "incomplete";
    log.actual_completed_count = actualCount;
    log.completed_problem_indices = uniqueCompleted;
    log.excuse_category = isCompleted ? null : input.excuse_category ?? null;
    log.excuse_note = isCompleted ? null : input.excuse_note ?? null;
    log.updated_at = nowIso;
  } else {
    log = {
      id: crypto.randomUUID(),
      slot_id: slot.id,
      date: dateStr,
      started_at: nowIso,
      checked_in_at: nowIso,
      status: isCompleted ? "completed" : "incomplete",
      actual_completed_count: actualCount,
      completed_problem_indices: uniqueCompleted,
      excuse_category: isCompleted ? null : input.excuse_category ?? null,
      excuse_note: isCompleted ? null : input.excuse_note ?? null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    db.sessions.unshift(log);
  }

  let updatedTopic: Topic | null = null;
  if (slot.topic_id && uniqueCompleted.length > 0) {
    const topic = db.topics.find((t) => t.id === slot.topic_id);
    if (topic) {
      for (const idx of uniqueCompleted) {
        if (idx >= 1 && idx <= topic.total_problems) {
          const key = String(idx);
          if (!topic.completed_indices[key]) {
            topic.completed_indices[key] = dateStr;
          }
        }
      }
      topic.status =
        Object.keys(topic.completed_indices).length >= topic.total_problems
          ? "completed"
          : "in_progress";
      topic.updated_at = nowIso;
      updatedTopic = topic;
    }
  }

  let rolloverSuggestion: RolloverSuggestion | null = null;
  let makeupSuggestions: MakeupSlotSuggestion[] = [];
  if (!isCompleted) {
    if (topicTracked) {
      const doneSet = new Set(uniqueCompleted);
      const remainingIndices = slot.target_indices.filter(
        (idx) => !doneSet.has(idx)
      );
      const remainingCount = Math.max(
        remainingIndices.length,
        slot.target_count - actualCount
      );
      if (remainingCount > 0) {
        const nextWeekStart = addDays(slot.week_start_date, 7);
        const upcoming = db.slots
          .filter(
            (c) =>
              c.subject === slot.subject &&
              c.slot_type === "study" &&
              c.id !== slot.id &&
              (c.week_start_date === slot.week_start_date ||
                c.week_start_date === nextWeekStart)
          )
          .map((c) => ({
            slot: c,
            slotDate: getDateForWeekDay(c.week_start_date, c.day_of_week),
          }))
          .filter(({ slot: c, slotDate }) => {
            if (slotDate > dateStr) return true;
            if (slotDate === dateStr) {
              return timeToMinutes(c.start_time) > timeToMinutes(slot.end_time);
            }
            return false;
          })
          .sort((a, b) =>
            a.slotDate !== b.slotDate
              ? a.slotDate.localeCompare(b.slotDate)
              : timeToMinutes(a.slot.start_time) -
                timeToMinutes(b.slot.start_time)
          );

        if (upcoming.length > 0) {
          const best = upcoming[0];
          rolloverSuggestion = {
            target_slot_id: best.slot.id,
            target_date: best.slotDate,
            day_label: formatVNDayLabel(best.slotDate),
            start_time: formatTimeHHMM(best.slot.start_time),
            end_time: formatTimeHHMM(best.slot.end_time),
            subject: best.slot.subject,
            remaining_indices: remainingIndices,
            remaining_count: remainingCount,
          };
        }
      }
    }

    if (!topicTracked || !rolloverSuggestion) {
      makeupSuggestions = findFreeMakeupSlots({
        sourceSlot: slot,
        sourceDate: dateStr,
        allSlots: db.slots,
        maxSuggestions: 3,
      });
    }
  }

  return {
    session: log,
    topic: updatedTopic,
    rolloverSuggestion,
    makeupSuggestions,
  };
}

export function demoGetAudits(params: {
  limit?: number;
  date?: string | null;
}): ScheduleAuditLog[] {
  const db = getDb();
  let items = [...db.audits];
  if (params.date) {
    const { startIso, endIso } = getVNDayRangeUTC(params.date);
    items = items.filter(
      (a) => a.created_at >= startIso && a.created_at <= endIso
    );
  }
  return items.slice(0, params.limit ?? 50);
}

export function demoGetTinProgress(): TinProgressStats {
  const db = getDb();
  const vnNow = getVNNow();
  return computeTinProgressStats({
    tinTopics: db.topics.filter((t) => t.subject === "TIN"),
    thisWeekTinSlots: db.slots.filter(
      (s) =>
        s.week_start_date === vnNow.weekStartDate &&
        s.subject === "TIN" &&
        s.slot_type === "study"
    ),
    todayDate: vnNow.dateStr,
  });
}
