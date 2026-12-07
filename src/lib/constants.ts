export interface SubjectStyle {
  label: string;
  defaultSlotType: "study" | "fixed";
  defaultTrackByTopic?: boolean;
  badgeClass: string;
  borderClass: string;
  bgTintClass: string;
}

export const SUBJECT_OPTIONS: string[] = [
  "TIN",
  "IELTS",
  "BT IELTS",
  "BT CÔ HẠNH",
  "NDU GIFTED SCHOOL",
  "CÔ HẠNH",
  "exercise",
  "eat + go to bath",
  "KHÁC",
];

export const TOPIC_SUBJECT_OPTIONS: string[] = [
  "TIN",
  "IELTS",
  "BT IELTS",
  "BT CÔ HẠNH",
  "KHÁC",
];

export const AUDIT_SUBJECT_OPTIONS: string[] = [
  "TIN",
  "BT IELTS",
  "BT CÔ HẠNH",
  "exercise",
  "IELTS",
  "KHÁC",
];

export const SUBJECT_STYLES: Record<string, SubjectStyle> = {
  TIN: {
    label: "Chuyên Tin",
    defaultSlotType: "study",
    defaultTrackByTopic: true,
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
    borderClass: "border-l-blue-600",
    bgTintClass: "bg-blue-50/70",
  },
  IELTS: {
    label: "Lớp IELTS",
    defaultSlotType: "fixed",
    defaultTrackByTopic: false,
    badgeClass: "bg-violet-100 text-violet-800 border-violet-200",
    borderClass: "border-l-violet-500",
    bgTintClass: "bg-violet-50/50",
  },
  "BT IELTS": {
    label: "Bài tập IELTS",
    defaultSlotType: "study",
    defaultTrackByTopic: false,
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    borderClass: "border-l-indigo-600",
    bgTintClass: "bg-indigo-50/70",
  },
  "CÔ HẠNH": {
    label: "Học Cô Hạnh",
    defaultSlotType: "fixed",
    defaultTrackByTopic: false,
    badgeClass: "bg-teal-100 text-teal-800 border-teal-200",
    borderClass: "border-l-teal-500",
    bgTintClass: "bg-teal-50/50",
  },
  "BT CÔ HẠNH": {
    label: "Bài tập Cô Hạnh",
    defaultSlotType: "study",
    defaultTrackByTopic: false,
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    borderClass: "border-l-emerald-600",
    bgTintClass: "bg-emerald-50/70",
  },
  "NDU GIFTED SCHOOL": {
    label: "Trường Chuyên",
    defaultSlotType: "fixed",
    defaultTrackByTopic: false,
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    borderClass: "border-l-slate-400",
    bgTintClass: "bg-slate-50/70",
  },
  exercise: {
    label: "Thể dục",
    defaultSlotType: "study",
    defaultTrackByTopic: false,
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    borderClass: "border-l-amber-500",
    bgTintClass: "bg-amber-50/40",
  },
  "eat + go to bath": {
    label: "Ăn uống & Sinh hoạt",
    defaultSlotType: "fixed",
    defaultTrackByTopic: false,
    badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
    borderClass: "border-l-stone-400",
    bgTintClass: "bg-stone-50/60",
  },
  KHÁC: {
    label: "Môn khác",
    defaultSlotType: "study",
    defaultTrackByTopic: false,
    badgeClass: "bg-cyan-100 text-cyan-800 border-cyan-200",
    borderClass: "border-l-cyan-600",
    bgTintClass: "bg-cyan-50/60",
  },
};

const CUSTOM_SUBJECT_PALETTE = [
  {
    badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
    borderClass: "border-l-sky-600",
    bgTintClass: "bg-sky-50/60",
  },
  {
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    borderClass: "border-l-rose-600",
    bgTintClass: "bg-rose-50/60",
  },
  {
    badgeClass: "bg-orange-100 text-orange-800 border-orange-200",
    borderClass: "border-l-orange-500",
    bgTintClass: "bg-orange-50/60",
  },
  {
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
    borderClass: "border-l-purple-600",
    bgTintClass: "bg-purple-50/60",
  },
  {
    badgeClass: "bg-lime-100 text-lime-800 border-lime-200",
    borderClass: "border-l-lime-600",
    bgTintClass: "bg-lime-50/60",
  },
];

function hashSubject(subject: string): number {
  let h = 0;
  for (let i = 0; i < subject.length; i += 1) {
    h = (h * 31 + subject.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getSubjectStyle(subject: string): SubjectStyle {
  const known = SUBJECT_STYLES[subject];
  if (known) return known;
  const palette =
    CUSTOM_SUBJECT_PALETTE[
      hashSubject(subject.trim().toLowerCase()) % CUSTOM_SUBJECT_PALETTE.length
    ];
  return {
    label: subject,
    defaultSlotType: "study",
    defaultTrackByTopic: false,
    ...palette,
  };
}

export const DAY_LABELS: Record<number, string> = {
  2: "Thứ 2",
  3: "Thứ 3",
  4: "Thứ 4",
  5: "Thứ 5",
  6: "Thứ 6",
  7: "Thứ 7",
  8: "Chủ nhật",
};

export const DAY_SHORT_LABELS: Record<number, string> = {
  2: "T2",
  3: "T3",
  4: "T4",
  5: "T5",
  6: "T6",
  7: "T7",
  8: "CN",
};

export const EXCUSE_CATEGORIES: string[] = [
  "Bài khó / kẹt thuật toán",
  "Nhiều bài tập trên trường",
  "Dậy muộn / mệt",
  "Mất tập trung",
  "Việc đột xuất",
];

export const EDIT_REASON_SUGGESTIONS: string[] = [
  "Đổi lịch học thêm",
  "Điều chỉnh khối lượng cho vừa sức",
  "Bù bài từ hôm trước",
  "Bận việc đột xuất",
  "Lập kế hoạch học tuần mới",
];

export const SESSION_STATUS_LABELS: Record<
  string,
  { label: string; className: string }
> = {
  pending: {
    label: "Chờ học",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
  in_progress: {
    label: "Đang học",
    className: "bg-blue-100 text-blue-800 border-blue-200",
  },
  completed: {
    label: "Hoàn thành",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  incomplete: {
    label: "Chưa đủ",
    className: "bg-amber-100 text-amber-800 border-amber-200",
  },
  missed: {
    label: "Bỏ lỡ",
    className: "bg-rose-100 text-rose-800 border-rose-200",
  },
};
