export type TopicStatus = "in_progress" | "completed";
export type SlotType = "fixed" | "study";
export type SessionStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "incomplete"
  | "missed";
export type AuditActionType =
  | "CREATE_SLOT"
  | "UPDATE_SLOT"
  | "DELETE_SLOT"
  | "CLONE_WEEK"
  | "UPDATE_TOPIC";

export interface Topic {
  id: string;
  subject: string;
  title: string;
  problem_url: string | null;
  total_problems: number;
  completed_indices: Record<string, string>;
  status: TopicStatus;
  created_at: string;
  updated_at: string;
}

export interface ScheduledSlotReference {
  slot_id: string;
  day_of_week: number;
  day_label: string;
  start_time: string;
  end_time: string;
}

export interface TopicWithSchedule extends Topic {
  scheduled_indices_this_week?: Record<string, ScheduledSlotReference[]>;
}

export interface ScheduleSlot {
  id: string;
  week_start_date: string;
  day_of_week: number; // 2 (Thứ 2) .. 8 (Chủ nhật)
  start_time: string; // HH:mm hoặc HH:mm:ss
  end_time: string;
  subject: string;
  slot_type: SlotType;
  topic_id: string | null;
  target_count: number;
  target_indices: number[];
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SessionLog {
  id: string;
  slot_id: string;
  date: string; // YYYY-MM-DD
  started_at: string | null;
  checked_in_at: string | null;
  status: SessionStatus;
  actual_completed_count: number;
  completed_problem_indices: number[];
  excuse_category: string | null;
  excuse_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface ScheduleSlotWithRelations extends ScheduleSlot {
  topic: Topic | null;
  session_log: SessionLog | null;
  slot_date?: string;
}

export interface SessionLogWithSlot extends SessionLog {
  slot: (ScheduleSlot & { topic: Topic | null }) | null;
}

export interface ScheduleAuditLog {
  id: string;
  action_type: AuditActionType;
  subject: string | null;
  day_label: string | null;
  change_summary: string;
  edit_reason: string;
  created_at: string;
}

export interface ReactionActor {
  id: number;
  name: string;
}

export interface DailyReactions {
  praise: ReactionActor[];
  seen: ReactionActor[];
}

export interface NotificationDispatch {
  id: string;
  dispatch_key: string;
  dispatch_type: "start_reminder" | "end_reminder" | "daily_summary";
  telegram_message_id: number | null;
  metadata: {
    reactions?: DailyReactions;
    [key: string]: unknown;
  };
  created_at: string;
}

export interface RolloverSuggestion {
  target_slot_id: string;
  target_date: string;
  day_label: string;
  start_time: string;
  end_time: string;
  subject: string;
  remaining_indices: number[];
  remaining_count: number;
}

export interface MakeupSlotSuggestion {
  week_start_date: string;
  day_of_week: number;
  date: string;
  day_label: string;
  start_time: string;
  end_time: string;
}
