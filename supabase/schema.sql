-- ============================================================================
-- HỆ THỐNG QUẢN LÝ & GIÁM SÁT TỰ HỌC HỌC SINH CHUYÊN TIN
-- File: supabase/schema.sql
-- Múi giờ chuẩn hệ thống: Asia/Ho_Chi_Minh (UTC+7)
-- Chạy toàn bộ file này 1 lần trong Supabase -> SQL Editor
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Trigger tự động cập nhật cột updated_at theo thời gian thực
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. BẢNG TOPICS (Kho chuyên đề & danh sách bài tập)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject TEXT NOT NULL,
  title TEXT NOT NULL,
  problem_url TEXT,
  total_problems INTEGER NOT NULL CHECK (total_problems > 0),
  completed_indices JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_topics_subject ON public.topics (subject, created_at DESC);

DROP TRIGGER IF EXISTS trg_topics_updated_at ON public.topics;
CREATE TRIGGER trg_topics_updated_at
  BEFORE UPDATE ON public.topics
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. BẢNG SCHEDULE_SLOTS (Thời khóa biểu tuần)
-- day_of_week: 2 (Thứ 2) .. 8 (Chủ nhật)
-- slot_type: 'fixed' (cố định, không nhắc/không tính KPI) | 'study' (tự học)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.schedule_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start_date DATE NOT NULL,
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 2 AND 8),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  subject TEXT NOT NULL,
  slot_type TEXT NOT NULL CHECK (slot_type IN ('fixed', 'study')),
  topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
  target_count INTEGER NOT NULL DEFAULT 0 CHECK (target_count >= 0),
  target_indices INTEGER[] NOT NULL DEFAULT '{}',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT check_end_after_start CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_schedule_slots_week_day
  ON public.schedule_slots (week_start_date, day_of_week, start_time);

CREATE INDEX IF NOT EXISTS idx_schedule_slots_topic
  ON public.schedule_slots (topic_id)
  WHERE topic_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_schedule_slots_updated_at ON public.schedule_slots;
CREATE TRIGGER trg_schedule_slots_updated_at
  BEFORE UPDATE ON public.schedule_slots
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. BẢNG SESSION_LOGS (Nhật ký học tập & Giải trình từng ca)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.session_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id UUID NOT NULL REFERENCES public.schedule_slots(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  started_at TIMESTAMPTZ,
  checked_in_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'completed', 'incomplete', 'missed')),
  actual_completed_count INTEGER NOT NULL DEFAULT 0 CHECK (actual_completed_count >= 0),
  completed_problem_indices INTEGER[] NOT NULL DEFAULT '{}',
  excuse_category TEXT,
  excuse_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_session_slot_date UNIQUE (slot_id, date)
);

CREATE INDEX IF NOT EXISTS idx_session_logs_date_status
  ON public.session_logs (date DESC, status);

DROP TRIGGER IF EXISTS trg_session_logs_updated_at ON public.session_logs;
CREATE TRIGGER trg_session_logs_updated_at
  BEFORE UPDATE ON public.session_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. BẢNG SCHEDULE_AUDIT_LOGS (Lịch sử chỉnh sửa kế hoạch & Lý do giải trình)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.schedule_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action_type TEXT NOT NULL
    CHECK (action_type IN ('CREATE_SLOT', 'UPDATE_SLOT', 'DELETE_SLOT', 'CLONE_WEEK', 'UPDATE_TOPIC')),
  subject TEXT,
  day_label TEXT,
  change_summary TEXT NOT NULL,
  edit_reason TEXT NOT NULL CHECK (char_length(trim(edit_reason)) >= 10),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_schedule_audit_logs_created_at
  ON public.schedule_audit_logs (created_at DESC);

-- ============================================================================
-- 5. BẢNG PHỤ TRỢ NOTIFICATION_DISPATCHES (Chống gửi trùng Cron & lưu Reaction)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.notification_dispatches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispatch_key TEXT NOT NULL UNIQUE,
  dispatch_type TEXT NOT NULL
    CHECK (dispatch_type IN ('start_reminder', 'end_reminder', 'daily_summary')),
  telegram_message_id BIGINT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notification_dispatches_type_created
  ON public.notification_dispatches (dispatch_type, created_at DESC);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Cho phép đọc công khai (chế độ Gia đình Read-Only), khóa toàn bộ ghi từ client.
-- Mọi thao tác ghi bắt buộc qua Next.js API Route dùng SERVICE_ROLE_KEY + STUDENT_PIN.
-- ============================================================================
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_dispatches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read topics" ON public.topics;
CREATE POLICY "Allow read topics" ON public.topics
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow read schedule_slots" ON public.schedule_slots;
CREATE POLICY "Allow read schedule_slots" ON public.schedule_slots
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow read session_logs" ON public.session_logs;
CREATE POLICY "Allow read session_logs" ON public.session_logs
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow read schedule_audit_logs" ON public.schedule_audit_logs;
CREATE POLICY "Allow read schedule_audit_logs" ON public.schedule_audit_logs
  FOR SELECT TO anon, authenticated USING (true);

-- ============================================================================
-- (TÙY CHỌN) CẤU HÌNH SUPABASE PG_CRON THAY CHO CRON-JOB.ORG
-- Nếu muốn chạy Cron trực tiếp bên trong Supabase (gói Free có hỗ trợ pg_cron + pg_net),
-- hãy bỏ chú thích đoạn dưới đây, thay <CRON_SECRET> rồi chạy lại trong SQL Editor:
-- ============================================================================
-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- CREATE EXTENSION IF NOT EXISTS pg_net;
-- SELECT cron.schedule(
--   'study-monitor-tick-5m',
--   '*/5 * * * *',
--   $$
--   SELECT net.http_get(
--     url := 'https://quan-ly-minh-duong-p22j.vercel.app/api/cron/tick',
--     headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>')
--   );
--   $$
-- );
