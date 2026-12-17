import { addDays } from "@/lib/time";
import type { ScheduleSlot, Topic } from "@/lib/types";

export interface TinProgressStats {
  todayDate: string;
  totalTopics: number;
  completedTopics: number;
  totalProblems: number;
  completedProblems: number;
  remainingProblems: number;
  percent: number;
  plannedThisWeek: number;
  solvedLast7Days: number;
  solvedLast28Days: number;
  actualWeeklyRate: number;
  recommendedWeeklyPace: number;
}

function diffDaysInclusive(earlierDate: string, laterDate: string): number {
  const t1 = Date.parse(`${earlierDate}T00:00:00Z`);
  const t2 = Date.parse(`${laterDate}T00:00:00Z`);
  if (Number.isNaN(t1) || Number.isNaN(t2) || t2 < t1) return 1;
  return Math.floor((t2 - t1) / 86400000) + 1;
}

export function computeTinProgressStats(params: {
  tinTopics: Topic[];
  thisWeekTinSlots: ScheduleSlot[];
  todayDate: string;
}): TinProgressStats {
  const { tinTopics, thisWeekTinSlots, todayDate } = params;

  const totalTopics = tinTopics.length;
  let completedTopics = 0;
  let totalProblems = 0;
  let completedProblems = 0;

  const minRecent7 = addDays(todayDate, -6);
  const minRecent28 = addDays(todayDate, -27);
  let solvedLast7Days = 0;
  let solvedLast28Days = 0;
  let earliestIn28: string | null = null;

  for (const topic of tinTopics) {
    totalProblems += topic.total_problems;
    const entries = Object.entries(topic.completed_indices ?? {});
    const done = Math.min(topic.total_problems, entries.length);
    completedProblems += done;

    if (topic.status === "completed" || done >= topic.total_problems) {
      completedTopics += 1;
    }

    for (const [, dateVal] of entries) {
      if (typeof dateVal !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
        continue;
      }
      if (dateVal >= minRecent7 && dateVal <= todayDate) {
        solvedLast7Days += 1;
      }
      if (dateVal >= minRecent28 && dateVal <= todayDate) {
        solvedLast28Days += 1;
        if (!earliestIn28 || dateVal < earliestIn28) {
          earliestIn28 = dateVal;
        }
      }
    }
  }

  const remainingProblems = Math.max(0, totalProblems - completedProblems);
  const percent =
    totalProblems > 0
      ? Math.round((completedProblems / totalProblems) * 1000) / 10
      : 0;

  const plannedThisWeek = thisWeekTinSlots
    .filter((s) => s.slot_type === "study")
    .reduce((sum, s) => sum + (s.target_count || 0), 0);

  let actualWeeklyRate = 0;
  if (solvedLast28Days > 0 && earliestIn28) {
    const spanDays = Math.max(7, diffDaysInclusive(earliestIn28, todayDate));
    const observedWeeks = Math.min(4, spanDays / 7);
    actualWeeklyRate =
      Math.round((solvedLast28Days / observedWeeks) * 10) / 10;
  }

  const recommendedWeeklyPace =
    plannedThisWeek > 0
      ? plannedThisWeek
      : actualWeeklyRate >= 1
      ? Math.round(actualWeeklyRate)
      : 14;

  return {
    todayDate,
    totalTopics,
    completedTopics,
    totalProblems,
    completedProblems,
    remainingProblems,
    percent,
    plannedThisWeek,
    solvedLast7Days,
    solvedLast28Days,
    actualWeeklyRate,
    recommendedWeeklyPace,
  };
}
