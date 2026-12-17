-- ============================================================================
-- DỮ LIỆU MẪU THỰC TẾ - HỌC SINH CHUYÊN TIN
-- File: supabase/seed.sql
-- Tự động gắn lịch vào tuần hiện tại theo múi giờ Asia/Ho_Chi_Minh (UTC+7).
-- An toàn khi chạy lại (nếu đã có dữ liệu chuyên đề thì tự bỏ qua).
-- ============================================================================

DO $$
DECLARE
  v_today DATE := (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  -- date_trunc('week', date) trong PostgreSQL luôn trả về Thứ Hai đầu tuần (ISO week)
  v_week_start DATE := date_trunc('week', (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::date;

  v_topic_bfs UUID;
  v_topic_khop_cau UUID;
  v_topic_tplt UUID;
  v_topic_dijkstra UUID;
  v_topic_segtree UUID;
  v_topic_ielts UUID;
  v_topic_co_hanh UUID;

  v_slot_past_1 UUID;
  v_slot_past_2 UUID;
BEGIN
  IF EXISTS (SELECT 1 FROM public.topics LIMIT 1) THEN
    RAISE NOTICE 'Bảng topics đã có dữ liệu, bỏ qua seed để tránh trùng lặp.';
    RETURN;
  END IF;

  -- ==========================================================================
  -- 1. SEED KHO CHUYÊN ĐỀ (26 CHUYÊN ĐỀ TIN HỌC - GO GO VOI 2027 - TỔNG 384 BÀI)
  -- ==========================================================================

  -- 1. BFS - DFS: 15/15 bài (Đã hoàn thành)
  INSERT INTO public.topics (subject, title, problem_url, total_problems, completed_indices, status, created_at)
  VALUES (
    'TIN',
    'BFS - DFS',
    'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w24',
    15,
    jsonb_build_object(
      '1', to_char(v_today - 14, 'YYYY-MM-DD'),
      '2', to_char(v_today - 14, 'YYYY-MM-DD'),
      '3', to_char(v_today - 13, 'YYYY-MM-DD'),
      '4', to_char(v_today - 13, 'YYYY-MM-DD'),
      '5', to_char(v_today - 12, 'YYYY-MM-DD'),
      '6', to_char(v_today - 12, 'YYYY-MM-DD'),
      '7', to_char(v_today - 11, 'YYYY-MM-DD'),
      '8', to_char(v_today - 11, 'YYYY-MM-DD'),
      '9', to_char(v_today - 10, 'YYYY-MM-DD'),
      '10', to_char(v_today - 10, 'YYYY-MM-DD'),
      '11', to_char(v_today - 9, 'YYYY-MM-DD'),
      '12', to_char(v_today - 9, 'YYYY-MM-DD'),
      '13', to_char(v_today - 8, 'YYYY-MM-DD'),
      '14', to_char(v_today - 8, 'YYYY-MM-DD'),
      '15', to_char(v_today - 8, 'YYYY-MM-DD')
    ),
    'completed',
    TIMESTAMPTZ '2026-11-01 00:00:00+00'
  ) RETURNING id INTO v_topic_bfs;

  -- 2. Khớp cầu: 4/8 bài
  INSERT INTO public.topics (subject, title, problem_url, total_problems, completed_indices, status, created_at)
  VALUES (
    'TIN',
    'Khớp cầu',
    'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w25',
    8,
    jsonb_build_object(
      '1', to_char(v_today - 3, 'YYYY-MM-DD'),
      '2', to_char(v_today - 3, 'YYYY-MM-DD'),
      '3', to_char(v_today - 2, 'YYYY-MM-DD'),
      '4', to_char(v_today - 2, 'YYYY-MM-DD')
    ),
    'in_progress',
    TIMESTAMPTZ '2026-11-01 01:00:00+00'
  ) RETURNING id INTO v_topic_khop_cau;

  -- 3. TPLT mạnh + DAG + siêu đồ thị: 9/12 bài
  INSERT INTO public.topics (subject, title, problem_url, total_problems, completed_indices, status, created_at)
  VALUES (
    'TIN',
    'TPLT mạnh + DAG + siêu đồ thị',
    'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w26',
    12,
    jsonb_build_object(
      '1', to_char(v_today - 6, 'YYYY-MM-DD'),
      '2', to_char(v_today - 6, 'YYYY-MM-DD'),
      '3', to_char(v_today - 5, 'YYYY-MM-DD'),
      '4', to_char(v_today - 5, 'YYYY-MM-DD'),
      '5', to_char(v_today - 4, 'YYYY-MM-DD'),
      '6', to_char(v_today - 4, 'YYYY-MM-DD'),
      '7', to_char(v_today - 1, 'YYYY-MM-DD'),
      '8', to_char(v_today - 1, 'YYYY-MM-DD'),
      '9', to_char(v_today, 'YYYY-MM-DD')
    ),
    'in_progress',
    TIMESTAMPTZ '2026-11-01 02:00:00+00'
  ) RETURNING id INTO v_topic_tplt;

  -- 4. Dijkstra 1: 11/11 bài (Đã hoàn thành)
  INSERT INTO public.topics (subject, title, problem_url, total_problems, completed_indices, status, created_at)
  VALUES (
    'TIN',
    'Dijkstra 1',
    'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w27',
    11,
    jsonb_build_object(
      '1', to_char(v_today - 9, 'YYYY-MM-DD'),
      '2', to_char(v_today - 9, 'YYYY-MM-DD'),
      '3', to_char(v_today - 8, 'YYYY-MM-DD'),
      '4', to_char(v_today - 8, 'YYYY-MM-DD'),
      '5', to_char(v_today - 7, 'YYYY-MM-DD'),
      '6', to_char(v_today - 7, 'YYYY-MM-DD'),
      '7', to_char(v_today - 6, 'YYYY-MM-DD'),
      '8', to_char(v_today - 2, 'YYYY-MM-DD'),
      '9', to_char(v_today - 2, 'YYYY-MM-DD'),
      '10', to_char(v_today - 1, 'YYYY-MM-DD'),
      '11', to_char(v_today, 'YYYY-MM-DD')
    ),
    'completed',
    TIMESTAMPTZ '2026-11-01 03:00:00+00'
  ) RETURNING id INTO v_topic_dijkstra;

  -- 5. Dijkstra 2 & 6. RMQ
  INSERT INTO public.topics (subject, title, problem_url, total_problems, completed_indices, status, created_at)
  VALUES
    ('TIN', 'Dijkstra 2', 'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w28', 20, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 04:00:00+00'),
    ('TIN', 'RMQ', 'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w31', 18, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 05:00:00+00');

  -- 7. Segment tree + Fenwick tree: 15/30 bài
  INSERT INTO public.topics (subject, title, problem_url, total_problems, completed_indices, status, created_at)
  VALUES (
    'TIN',
    'Segment tree + Fenwick tree',
    'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w32',
    30,
    jsonb_build_object(
      '1', to_char(v_today - 10, 'YYYY-MM-DD'),
      '2', to_char(v_today - 10, 'YYYY-MM-DD'),
      '3', to_char(v_today - 9, 'YYYY-MM-DD'),
      '4', to_char(v_today - 9, 'YYYY-MM-DD'),
      '5', to_char(v_today - 8, 'YYYY-MM-DD'),
      '6', to_char(v_today - 8, 'YYYY-MM-DD'),
      '7', to_char(v_today - 7, 'YYYY-MM-DD'),
      '8', to_char(v_today - 7, 'YYYY-MM-DD'),
      '9', to_char(v_today - 6, 'YYYY-MM-DD'),
      '10', to_char(v_today - 6, 'YYYY-MM-DD'),
      '11', to_char(v_today - 5, 'YYYY-MM-DD'),
      '12', to_char(v_today - 5, 'YYYY-MM-DD'),
      '13', to_char(v_today - 4, 'YYYY-MM-DD'),
      '14', to_char(v_today - 4, 'YYYY-MM-DD'),
      '15', to_char(v_today - 3, 'YYYY-MM-DD')
    ),
    'in_progress',
    TIMESTAMPTZ '2026-11-01 06:00:00+00'
  ) RETURNING id INTO v_topic_segtree;

  -- 8..26. Các chuyên đề còn lại trong lộ trình GO GO VOI 2027
  INSERT INTO public.topics (subject, title, problem_url, total_problems, completed_indices, status, created_at)
  VALUES
    ('TIN', 'Sweepline', 'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w35', 13, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 07:00:00+00'),
    ('TIN', 'DSU', 'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w36', 16, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 08:00:00+00'),
    ('TIN', 'LCA', 'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w37', 11, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 09:00:00+00'),
    ('TIN', 'Euler tour', 'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w38', 13, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 10:00:00+00'),
    ('TIN', 'Hash', 'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w39', 13, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 11:00:00+00'),
    ('TIN', 'Trie', 'https://oj.vnoi.info/contest/gogovoi_gogovoi03_div1_w40', 13, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 12:00:00+00'),
    ('TIN', 'Số học cơ bản', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week1', 24, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 13:00:00+00'),
    ('TIN', 'Modulo, tổ hợp, bao hàm loại trừ', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week2', 21, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 14:00:00+00'),
    ('TIN', 'Catalan', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week2_1', 13, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 15:00:00+00'),
    ('TIN', 'DP bitmask', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week3', 15, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 16:00:00+00'),
    ('TIN', 'DP digit', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week4', 12, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 17:00:00+00'),
    ('TIN', 'DP SOS', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week5', 6, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 18:00:00+00'),
    ('TIN', 'DP nhân ma trận', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week6', 11, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 19:00:00+00'),
    ('TIN', 'KMP', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week7', 9, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 20:00:00+00'),
    ('TIN', 'DP thứ tự từ điển', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week8', 11, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 21:00:00+00'),
    ('TIN', 'DP on tree', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week9', 13, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 22:00:00+00'),
    ('TIN', 'Hình học', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week10', 26, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-01 23:00:00+00'),
    ('TIN', 'Chia căn', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week13', 23, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-02 00:00:00+00'),
    ('TIN', 'DP chia để trị', 'https://oj.vnoi.info/contest/gogovoi_luyende02_week17', 7, '{}'::jsonb, 'in_progress', TIMESTAMPTZ '2026-11-02 01:00:00+00');

  -- IELTS Reading Test
  INSERT INTO public.topics (subject, title, problem_url, total_problems, completed_indices, status)
  VALUES (
    'IELTS',
    'IELTS Reading Cambridge 19',
    'https://drive.google.com/',
    8,
    jsonb_build_object(
      '1', to_char(v_today - 6, 'YYYY-MM-DD'),
      '2', to_char(v_today - 5, 'YYYY-MM-DD'),
      '3', to_char(v_today - 4, 'YYYY-MM-DD'),
      '4', to_char(v_today - 2, 'YYYY-MM-DD')
    ),
    'in_progress'
  ) RETURNING id INTO v_topic_ielts;

  -- BT CÔ HẠNH
  INSERT INTO public.topics (subject, title, problem_url, total_problems, completed_indices, status)
  VALUES (
    'BT CÔ HẠNH',
    'Đề luyện HSG Quốc gia tuần này',
    'https://drive.google.com/',
    5,
    jsonb_build_object(
      '1', to_char(v_today - 4, 'YYYY-MM-DD'),
      '2', to_char(v_today - 2, 'YYYY-MM-DD')
    ),
    'in_progress'
  ) RETURNING id INTO v_topic_co_hanh;

  -- ==========================================================================
  -- 2. SEED THỜI KHÓA BIỂU TUẦN HIỆN TẠI (THỨ 2 ĐẾN CHỦ NHẬT)
  -- ==========================================================================

  -- ---------- THỨ 2 (day_of_week = 2) ----------
  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES (v_week_start, 2, '04:30', '06:00', 'TIN', 'study', v_topic_khop_cau, 2, ARRAY[5, 6], 'Luyện bài Khớp cầu mức vừa')
  RETURNING id INTO v_slot_past_1;

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, notes)
  VALUES
    (v_week_start, 2, '07:00', '11:30', 'NDU GIFTED SCHOOL', 'fixed', 'Học chính khóa buổi sáng'),
    (v_week_start, 2, '13:30', '17:00', 'NDU GIFTED SCHOOL', 'fixed', 'Học đội tuyển chiều'),
    (v_week_start, 2, '17:15', '18:00', 'exercise', 'study', 'Chạy bộ / thể dục'),
    (v_week_start, 2, '18:00', '19:00', 'eat + go to bath', 'fixed', 'Ăn tối cùng gia đình & vệ sinh cá nhân');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES (v_week_start, 2, '19:00', '21:30', 'TIN', 'study', v_topic_segtree, 3, ARRAY[16, 17, 18], 'Code Segment Tree Lazy Propagation');

  -- ---------- THỨ 3 (day_of_week = 3) ----------
  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES (v_week_start, 3, '04:30', '06:00', 'TIN', 'study', v_topic_tplt, 2, ARRAY[1, 2], 'Tarjan tìm TPLT mạnh');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, notes)
  VALUES
    (v_week_start, 3, '07:00', '11:30', 'NDU GIFTED SCHOOL', 'fixed', 'Học chính khóa buổi sáng'),
    (v_week_start, 3, '13:30', '17:00', 'NDU GIFTED SCHOOL', 'fixed', 'Học chính khóa buổi chiều'),
    (v_week_start, 3, '17:15', '18:00', 'exercise', 'study', 'Thể dục'),
    (v_week_start, 3, '18:00', '19:00', 'eat + go to bath', 'fixed', 'Ăn tối & nghỉ ngơi'),
    (v_week_start, 3, '19:00', '20:30', 'IELTS', 'fixed', 'Lớp học IELTS');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES (v_week_start, 3, '20:30', '21:30', 'BT IELTS', 'study', NULL, 0, '{}', 'Làm full Test 5 Reading')
  RETURNING id INTO v_slot_past_2;

  -- ---------- THỨ 4 (day_of_week = 4) ----------
  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES (v_week_start, 4, '04:30', '06:00', 'TIN', 'study', v_topic_khop_cau, 2, ARRAY[7, 8], 'Hoàn thành nốt chuyên đề Khớp cầu');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, notes)
  VALUES
    (v_week_start, 4, '07:00', '11:30', 'NDU GIFTED SCHOOL', 'fixed', 'Học chính khóa buổi sáng'),
    (v_week_start, 4, '13:30', '17:00', 'NDU GIFTED SCHOOL', 'fixed', 'Bồi dưỡng HSG Tin'),
    (v_week_start, 4, '17:15', '18:00', 'exercise', 'study', 'Chạy bộ / đá bóng'),
    (v_week_start, 4, '18:00', '19:00', 'eat + go to bath', 'fixed', 'Ăn tối & vệ sinh cá nhân');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES (v_week_start, 4, '19:00', '21:30', 'TIN', 'study', v_topic_segtree, 3, ARRAY[19, 20, 21], 'Bài tập Fenwick Tree 2D & Segment Tree');

  -- ---------- THỨ 5 (day_of_week = 5) ----------
  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES (v_week_start, 5, '04:30', '06:00', 'TIN', 'study', v_topic_dijkstra, 2, ARRAY[1, 2], 'Ôn lại Dijkstra & Priority Queue');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, notes)
  VALUES
    (v_week_start, 5, '07:00', '11:30', 'NDU GIFTED SCHOOL', 'fixed', 'Học chính khóa buổi sáng'),
    (v_week_start, 5, '13:30', '17:00', 'NDU GIFTED SCHOOL', 'fixed', 'Học chính khóa buổi chiều'),
    (v_week_start, 5, '17:15', '18:00', 'exercise', 'study', 'Thể dục'),
    (v_week_start, 5, '18:00', '19:00', 'eat + go to bath', 'fixed', 'Ăn tối & nghỉ ngơi'),
    (v_week_start, 5, '19:00', '20:30', 'IELTS', 'fixed', 'Lớp học IELTS');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES (v_week_start, 5, '20:30', '21:30', 'BT IELTS', 'study', NULL, 0, '{}', 'Làm Test 6 & chữa từ vựng');

  -- ---------- THỨ 6 (day_of_week = 6) ----------
  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES (v_week_start, 6, '04:30', '06:00', 'TIN', 'study', v_topic_tplt, 2, ARRAY[3, 4], 'DAG + Quy hoạch động trên DAG');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, notes)
  VALUES
    (v_week_start, 6, '07:00', '11:30', 'NDU GIFTED SCHOOL', 'fixed', 'Học chính khóa buổi sáng'),
    (v_week_start, 6, '13:30', '17:00', 'NDU GIFTED SCHOOL', 'fixed', 'Bồi dưỡng HSG Tin'),
    (v_week_start, 6, '17:15', '18:00', 'exercise', 'study', 'Thể dục'),
    (v_week_start, 6, '18:00', '19:00', 'eat + go to bath', 'fixed', 'Ăn tối & vệ sinh cá nhân');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES (v_week_start, 6, '19:00', '21:30', 'TIN', 'study', v_topic_segtree, 3, ARRAY[22, 23, 24], 'Giải bài tổng hợp Segment Tree');

  -- ---------- THỨ 7 (day_of_week = 7) ----------
  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES (v_week_start, 7, '04:30', '06:00', 'TIN', 'study', v_topic_dijkstra, 2, ARRAY[3, 4], 'Dijkstra biến thể trạng thái');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, notes)
  VALUES
    (v_week_start, 7, '07:30', '10:30', 'CÔ HẠNH', 'fixed', 'Học chuyên đề cùng cô Hạnh'),
    (v_week_start, 7, '17:15', '18:00', 'exercise', 'study', 'Thể dục cuối tuần'),
    (v_week_start, 7, '18:00', '19:00', 'eat + go to bath', 'fixed', 'Ăn tối & nghỉ ngơi');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES (v_week_start, 7, '19:00', '21:30', 'BT CÔ HẠNH', 'study', NULL, 0, '{}', 'Giải đề cô Hạnh giao về nhà');

  -- ---------- CHỦ NHẬT (day_of_week = 8) ----------
  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES
    (v_week_start, 8, '08:00', '11:00', 'TIN', 'study', v_topic_tplt, 3, ARRAY[5, 6, 7], 'Ôn tập đồ thị có hướng cuối tuần');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, notes)
  VALUES
    (v_week_start, 8, '17:15', '18:00', 'exercise', 'study', 'Thể dục'),
    (v_week_start, 8, '18:00', '19:00', 'eat + go to bath', 'fixed', 'Ăn tối cùng gia đình');

  INSERT INTO public.schedule_slots (week_start_date, day_of_week, start_time, end_time, subject, slot_type, topic_id, target_count, target_indices, notes)
  VALUES
    (v_week_start, 8, '19:00', '20:15', 'BT IELTS', 'study', NULL, 0, '{}', 'Luyện đề Reading Test 7'),
    (v_week_start, 8, '20:15', '21:30', 'BT CÔ HẠNH', 'study', NULL, 0, '{}', 'Hoàn tất bài cuối của cô Hạnh');

  -- ==========================================================================
  -- 3. SEED NHẬT KÝ MẪU & LỊCH SỬ KẾ HOẠCH
  -- ==========================================================================
  INSERT INTO public.session_logs (slot_id, date, started_at, checked_in_at, status, actual_completed_count, completed_problem_indices)
  VALUES (
    v_slot_past_1,
    v_week_start,
    (v_week_start::text || ' 04:31:00+07')::timestamptz,
    (v_week_start::text || ' 05:58:00+07')::timestamptz,
    'completed',
    2,
    ARRAY[5, 6]
  );

  INSERT INTO public.session_logs (slot_id, date, started_at, checked_in_at, status, actual_completed_count, completed_problem_indices, excuse_category, excuse_note)
  VALUES (
    v_slot_past_2,
    v_week_start + 1,
    ((v_week_start + 1)::text || ' 20:32:00+07')::timestamptz,
    ((v_week_start + 1)::text || ' 21:30:00+07')::timestamptz,
    'incomplete',
    0,
    ARRAY[]::integer[],
    'Nhiều bài tập trên trường',
    'Chưa kịp làm xong passage 3 do ưu tiên hoàn thành bài kiểm tra trên lớp'
  );

  INSERT INTO public.schedule_audit_logs (action_type, subject, day_label, change_summary, edit_reason)
  VALUES
    (
      'UPDATE_SLOT',
      'TIN',
      'Thứ 4 (' || to_char(v_week_start + 2, 'DD/MM') || ')',
      'Ca TIN 19:00-21:30: Giảm mục tiêu từ 4 bài xuống 3 bài (#19, #20, #21)',
      'Điều chỉnh khối lượng cho vừa sức vì bài Fenwick 2D khá dài'
    );
END $$;
