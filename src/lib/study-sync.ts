import type { SupabaseClient } from "@supabase/supabase-js";
import type { ScheduleSlot, Topic } from "@/lib/types";

/**
 * Đồng bộ các bài đã làm xong trong ca vào `topics.completed_indices` (kèm ngày UTC+7)
 * và tự động cập nhật `topics.status` = 'completed' nếu đã hoàn thành >= total_problems.
 */
export async function syncCompletedProblemsToTopic(params: {
  supabase: SupabaseClient;
  topicId: string | null;
  completedIndices: number[];
  dateStr: string;
}): Promise<Topic | null> {
  const { supabase, topicId, completedIndices, dateStr } = params;
  if (!topicId || completedIndices.length === 0) return null;

  const { data: topic, error } = await supabase
    .from("topics")
    .select("*")
    .eq("id", topicId)
    .single();

  if (error || !topic) return null;

  const currentMap: Record<string, string> = {
    ...(topic.completed_indices ?? {}),
  };

  for (const idx of completedIndices) {
    if (idx >= 1 && idx <= topic.total_problems) {
      const key = String(idx);
      if (!currentMap[key]) {
        currentMap[key] = dateStr;
      }
    }
  }

  const completedCount = Object.keys(currentMap).length;
  const newStatus =
    completedCount >= topic.total_problems ? "completed" : "in_progress";

  const { data: updated } = await supabase
    .from("topics")
    .update({
      completed_indices: currentMap,
      status: newStatus,
    })
    .eq("id", topicId)
    .select("*")
    .single();

  return (updated as Topic) ?? (topic as Topic);
}

/**
 * Lọc danh sách target_indices khi clone lịch tuần trước sang tuần mới.
 * Theo yêu cầu bổ sung #3: nếu chuyên đề cũ đã hoàn thành hết hoặc lọc xong mảng rỗng,
 * vẫn tạo ca với target_indices = [], target_count = 0 và gắn ghi chú nhắc chọn chuyên đề mới.
 */
export function prepareClonedSlotPayload(
  sourceSlot: ScheduleSlot,
  topic: Topic | null,
  targetWeekStart: string
): Omit<ScheduleSlot, "id" | "created_at" | "updated_at"> {
  if (sourceSlot.slot_type === "fixed") {
    return {
      week_start_date: targetWeekStart,
      day_of_week: sourceSlot.day_of_week,
      start_time: sourceSlot.start_time,
      end_time: sourceSlot.end_time,
      subject: sourceSlot.subject,
      slot_type: "fixed",
      topic_id: null,
      target_count: 0,
      target_indices: [],
      notes: sourceSlot.notes,
    };
  }

  const completedKeys = new Set(
    Object.keys(topic?.completed_indices ?? {}).map(Number)
  );
  const originalIndices = sourceSlot.target_indices ?? [];
  const remainingIndices = originalIndices.filter(
    (idx) => !completedKeys.has(idx)
  );

  const hadExplicitIndicesOrCompletedTopic =
    (originalIndices.length > 0 && remainingIndices.length === 0) ||
    topic?.status === "completed";

  if (hadExplicitIndicesOrCompletedTopic && remainingIndices.length === 0) {
    const reminderNote =
      "⚠️ Chuyên đề cũ đã hoàn thành — hãy chọn chuyên đề / bài tập mới";
    const combinedNotes = sourceSlot.notes
      ? `${sourceSlot.notes} | ${reminderNote}`
      : reminderNote;

    return {
      week_start_date: targetWeekStart,
      day_of_week: sourceSlot.day_of_week,
      start_time: sourceSlot.start_time,
      end_time: sourceSlot.end_time,
      subject: sourceSlot.subject,
      slot_type: "study",
      topic_id: sourceSlot.topic_id,
      target_count: 0,
      target_indices: [],
      notes: combinedNotes,
    };
  }

  return {
    week_start_date: targetWeekStart,
    day_of_week: sourceSlot.day_of_week,
    start_time: sourceSlot.start_time,
    end_time: sourceSlot.end_time,
    subject: sourceSlot.subject,
    slot_type: "study",
    topic_id: sourceSlot.topic_id,
    target_count:
      remainingIndices.length > 0
        ? remainingIndices.length
        : sourceSlot.target_count,
    target_indices: remainingIndices,
    notes: sourceSlot.notes,
  };
}
