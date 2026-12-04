# IMPLEMENTATION PLAN: HỆ THỐNG QUẢN LÝ & GIÁM SÁT TỰ HỌC (WEB APP + TELEGRAM BOT)

> Tài liệu này lưu lại bản kế hoạch kiến trúc và triển khai đã được thống nhất cho hệ thống quản lý tự học học sinh chuyên Tin theo nguyên tắc **Học sinh tự chủ lập kế hoạch – Gia đình giám sát minh bạch qua thông báo tự động**.

---

## 1. Kiến trúc thư mục dự án

Sử dụng **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **Shadcn/UI**, **Lucide Icons**, **Zod** (validate dữ liệu đầu vào) và **Supabase JS SDK**.

```text
.
├── IMPLEMENTATION_PLAN.md                 # Bản kế hoạch triển khai này
├── README.md                              # Giới thiệu dự án + link nổi bật tới hướng dẫn chi tiết
├── HUONG_DAN_CAI_DAT_VA_SU_DUNG.md        # Tài liệu hướng dẫn cầm tay chỉ việc (5 phần)
├── .env.example                           # Danh sách đầy đủ biến môi trường cần thiết
├── supabase/
│   ├── schema.sql                         # Tạo 4 bảng chính + 1 bảng phụ trợ Cron, indexes, RLS
│   └── seed.sql                           # Dữ liệu mẫu chuyên đề Tin & TKB chuẩn tự gắn theo tuần hiện tại
└── src/
    ├── app/
    │   ├── layout.tsx                     # Root layout, font hỗ trợ Tiếng Việt, nạp telegram-web-app.js
    │   ├── globals.css                    # Tailwind CSS + biến màu Shadcn/UI
    │   ├── page.tsx                       # Module 2: Thời khóa biểu tuần (Weekly Planner - Mobile-first)
    │   ├── study-now/
    │   │   └── page.tsx                   # Module 3: Màn hình học tập, đồng hồ đếm ngược & nghiệm thu ca
    │   ├── topics/
    │   │   └── page.tsx                   # Module 1: Kho chuyên đề & lưới ô bài tập [1..N]
    │   ├── audit/
    │   │   └── page.tsx                   # Nhật ký học tập & Lịch sử chỉnh sửa kế hoạch (Minh bạch)
    │   └── api/
    │       ├── auth/
    │       │   └── verify-pin/route.ts    # Xác thực STUDENT_PIN phía server
    │       ├── topics/
    │       │   ├── route.ts               # GET danh sách chuyên đề; POST thêm mới (có PIN + audit)
    │       │   └── [id]/route.ts          # PATCH cập nhật thông tin/ô bài tập; DELETE (có PIN + audit)
    │       ├── schedule/
    │       │   ├── route.ts               # GET TKB theo week_start_date; POST tạo ca mới
    │       │   ├── [id]/route.ts          # PATCH sửa ca; DELETE xóa ca (bắt buộc edit_reason + Telegram alert)
    │       │   ├── clone-week/route.ts    # POST sao chép TKB từ tuần trước sang tuần đích
    │       │   └── rollover/route.ts      # POST dời các bài còn nợ sang ca cùng môn gần nhất
    │       ├── sessions/
    │       │   ├── route.ts               # GET nhật ký học tập (lọc theo ngày/tuần)
    │       │   ├── start/route.ts         # POST bấm "Bắt đầu ngồi vào bàn" (ghi started_at)
    │       │   └── checkin/route.ts       # POST nghiệm thu cuối ca (cập nhật topics + gợi ý rollover)
    │       ├── audit/
    │       │   └── route.ts               # GET lịch sử schedule_audit_logs
    │       ├── cron/
    │       │   └── tick/route.ts          # Endpoint Cron mỗi 1–5 phút (nhắc vào bàn, nghiệm thu, missed, 21:35)
    │       └── telegram/
    │           ├── setup/route.ts         # 1-click cấu hình Webhook + Menu Button "📅 Mở App Học Tập"
    │           └── webhook/route.ts       # Xử lý Inline Keyboard callbacks & lệnh bot (/app, /today)
    ├── components/
    │   ├── ui/                            # Các component Shadcn/UI (Button, Card, Dialog, Badge, Progress, Input, Select...)
    │   ├── layout/
    │   │   ├── AppShell.tsx               # TopBar (chế độ Gia đình/Học sinh) + Bottom Navigation 4 tab
    │   │   ├── PinUnlockModal.tsx         # Modal nhập STUDENT_PIN mở khóa quyền Học sinh
    │   │   └── TelegramProvider.tsx       # Khởi tạo Telegram WebApp (tg.ready, tg.expand, safe-area)
    │   ├── shared/
    │   │   └── ReasonModal.tsx            # Modal bắt buộc nhập edit_reason (>=10 ký tự) + chip gợi ý nhanh
    │   ├── topics/
    │   │   ├── TopicCard.tsx              # Thẻ chuyên đề + Progress Bar
    │   │   ├── ProblemGrid.tsx            # Lưới ô [1..N] (Xanh: xong + ngày; Vàng đứt nét: tuần này; Xám: chưa làm)
    │   │   └── TopicFormModal.tsx         # Form thêm/sửa chuyên đề
    │   ├── schedule/
    │   │   ├── WeeklyPlanner.tsx          # Giao diện chọn ngày (mobile) / lưới 7 ngày (desktop) từ 04:30 - 21:30
    │   │   ├── SlotCard.tsx               # Hiển thị ca fixed vs study, trạng thái nghiệm thu
    │   │   └── SlotFormModal.tsx          # Form tạo/sửa ca học (chọn môn -> chuyên đề -> tick bài chưa làm -> lý do)
    │   └── study/
    │       ├── StudyNowView.tsx           # Thẻ ca hiện tại/sắp tới, đồng hồ đếm ngược, nút mở đề & bắt đầu
    │       ├── CheckinForm.tsx            # Form tick bài đã xong + chọn excuse_category/excuse_note nếu chưa đủ
    │       └── RolloverBanner.tsx         # Gợi ý Auto-Rollover đẩy bài nợ sang ca gần nhất
    ├── contexts/
    │   └── AuthContext.tsx                # Quản lý trạng thái Read-Only vs Student Mode (lưu localStorage)
    └── lib/
        ├── supabase.ts                    # Client đọc (anon) và Admin client (service_role chỉ dùng ở server)
        ├── time.ts                        # Bộ xử lý múi giờ Asia/Ho_Chi_Minh (UTC+7) độc lập với giờ server
        ├── auth.ts                        # Helper kiểm tra header x-student-pin, CRON_SECRET & STUDENT_TELEGRAM_USER_ID
        ├── telegram.ts                    # Wrapper gọi Telegram Bot API + formatter 4 luồng thông báo Tiếng Việt
        ├── constants.ts                   # Danh mục môn học, màu sắc, excuse_category, chip lý do sửa lịch
        └── types.ts                       # TypeScript interfaces dùng chung cho toàn dự án
```

---

## 2. Thiết kế Database Schema (`supabase/schema.sql` & `supabase/seed.sql`)

Toàn bộ cấu trúc được thiết kế trên PostgreSQL (Supabase), chạy 1 lần trong SQL Editor:

### 4 Bảng chính theo yêu cầu
1. **`topics` (Kho chuyên đề & bài tập):**
   - `id` (`UUID`, PK), `subject` (`TEXT`), `title` (`TEXT`), `problem_url` (`TEXT`), `total_problems` (`INTEGER > 0`), `completed_indices` (`JSONB`, mặc định `{}` — VD: `{"1": "2026-12-01"}`), `status` (`'in_progress' | 'completed'`), `created_at`, `updated_at`.
2. **`schedule_slots` (Thời khóa biểu tuần):**
   - `id` (`UUID`, PK), `week_start_date` (`DATE` — Thứ Hai đầu tuần), `day_of_week` (`SMALLINT` từ `2` đến `8`, trong đó `2` = Thứ 2, `8` = Chủ nhật), `start_time` (`TIME`), `end_time` (`TIME`, ràng buộc `end_time > start_time`), `subject` (`TEXT`), `slot_type` (`'fixed' | 'study'`), `topic_id` (`UUID` FK → `topics.id` `ON DELETE SET NULL`), `target_count` (`INTEGER`), `target_indices` (`INTEGER[]`), `notes` (`TEXT`), `created_at`, `updated_at`.
   - Index tối ưu truy vấn: `(week_start_date, day_of_week, start_time)`.
3. **`session_logs` (Nhật ký học tập & giải trình từng ca):**
   - `id` (`UUID`, PK), `slot_id` (`UUID` FK → `schedule_slots.id` `ON DELETE CASCADE`), `date` (`DATE`), `started_at` (`TIMESTAMPTZ`), `checked_in_at` (`TIMESTAMPTZ`), `status` (`'pending' | 'in_progress' | 'completed' | 'incomplete' | 'missed'`), `actual_completed_count` (`INTEGER`), `completed_problem_indices` (`INTEGER[]`), `excuse_category` (`TEXT`), `excuse_note` (`TEXT`), `created_at`, `updated_at`.
   - Ràng buộc `UNIQUE (slot_id, date)` giúp mọi thao tác bắt đầu / nghiệm thu / cron không bao giờ tạo trùng bản ghi cho cùng 1 ca trong ngày.
4. **`schedule_audit_logs` (Lịch sử chỉnh sửa kế hoạch & lý do):**
   - `id` (`UUID`, PK), `action_type` (`'CREATE_SLOT' | 'UPDATE_SLOT' | 'DELETE_SLOT' | 'CLONE_WEEK' | 'UPDATE_TOPIC'`), `subject` (`TEXT`), `day_label` (`TEXT`, VD: `"Thứ 4 (04/12)"`), `change_summary` (`TEXT`), `edit_reason` (`TEXT` với `CHECK (char_length(trim(edit_reason)) >= 10)`), `created_at`.

### Bảng phụ trợ (Chống gửi trùng tin nhắn Cron & lưu tương tác gia đình)
5. **`notification_dispatches`:**
   - `id` (`UUID`, PK), `dispatch_key` (`TEXT UNIQUE` — VD: `'start:<slot_id>:2026-12-03'`, `'end:<slot_id>:2026-12-03'`, `'daily:2026-12-03'`), `dispatch_type` (`'start_reminder' | 'end_reminder' | 'daily_summary'`), `telegram_message_id` (`BIGINT`), `metadata` (`JSONB` — lưu danh sách người thân đã bấm `[👏 Khen ngợi]` / `[👀 Đã xem]` trên báo cáo `21:35`), `created_at`.
   - *Lợi ích:* Đảm bảo khi `cron-job.org` hoặc `pg_cron` gọi mỗi 1–5 phút, mỗi thông báo chỉ được gửi **chính xác 1 lần duy nhất** (idempotent), không bao giờ spam nhóm gia đình.

### Bảo mật & Phân quyền dữ liệu (RLS)
- Bật **Row Level Security (RLS)** trên tất cả các bảng: cho phép `SELECT` phục vụ chế độ Gia đình (Read-Only), **khóa toàn bộ quyền ghi trực tiếp từ client**.
- Mọi thao tác thay đổi dữ liệu đều đi qua Next.js API Routes sử dụng `SUPABASE_SERVICE_ROLE_KEY`, bắt buộc kiểm tra header `x-student-pin === process.env.STUDENT_PIN` và validate `edit_reason >= 10 ký tự` ở cả Frontend lẫn Backend.

### Dữ liệu mẫu (`supabase/seed.sql`)
- Tự động tính `week_start_date` theo Thứ Hai của **tuần hiện tại theo giờ UTC+7** (`date_trunc('week', (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::date`) để khi chạy seed xong, mở App lên thấy ngay dữ liệu của tuần hiện tại:
  - 5 chuyên đề Tin học chuẩn (`BFS - DFS` 15/15, `Khớp cầu` 4/8, `TPLT mạnh + DAG` 0/12, `Dijkstra` 0/11, `Segment tree + Fenwick tree` 15/30) + chuyên đề mẫu cho `IELTS` và `BT CÔ HẠNH`.
  - TKB 7 ngày đầy đủ các ca `NDU GIFTED SCHOOL`, `TIN` (`04:30 - 06:00`, `19:00 - 21:30`), `CÔ HẠNH`, `IELTS`, `BT IELTS`, `exercise`, `eat + go to bath`.

---

## 3. Luồng API, Cơ chế Nghiệm Thu & Auto-Rollover

| Nhóm API | Hành vi & Logic cốt lõi |
| :--- | :--- |
| **`POST /api/auth/verify-pin`** | So sánh mã PIN người dùng nhập với `process.env.STUDENT_PIN`. Nếu đúng, client lưu vào `localStorage` để giữ phiên mở khóa trong Telegram WebView và gửi kèm header `x-student-pin` trong mọi request ghi. |
| **`POST/PATCH/DELETE /api/schedule`** | Kiểm tra PIN + `edit_reason` (>= 10 ký tự) → Cập nhật `schedule_slots` → Tự động tạo chuỗi mô tả `change_summary` (cũ → mới) → Ghi vào `schedule_audit_logs` → Bắn ngay **Luồng 1 (Real-time Audit Alert)** vào nhóm Telegram gia đình. |
| **`POST /api/schedule/clone-week`** | Sao chép toàn bộ các ca từ tuần nguồn sang tuần đích (giữ nguyên khung giờ `fixed` và `study`, tự động lọc bỏ các bài đã hoàn thành trong `target_indices`) → Ghi 1 bản ghi `CLONE_WEEK` vào `schedule_audit_logs` + gửi thông báo Telegram. |
| **`POST /api/sessions/start`** | Ghi nhận `started_at = NOW()` và chuyển trạng thái ca sang `in_progress`. Tính chênh lệch phút so với `start_time` để hiển thị *Đúng giờ* hoặc *Trễ X phút*. |
| **`POST /api/sessions/checkin`** | Lưu `completed_problem_indices`, `actual_completed_count`, `checked_in_at`. Nếu thiếu bài (`< target_count`), bắt buộc có `excuse_category` + `excuse_note`. Tự động đồng bộ các bài đã làm vào `topics.completed_indices` (kèm ngày UTC+7) và tự đổi `topics.status = 'completed'` khi đủ `N/N` bài. Đồng thời trả về gợi ý **ca học gần nhất cùng môn** để hiển thị nút **Auto-Rollover**. |
| **`POST /api/schedule/rollover`** | Nhận các `remaining_indices` + `target_slot_id` + `edit_reason` → Gộp bài nợ vào `target_indices` & cộng thêm `target_count` của ca đích → Ghi `UPDATE_SLOT` vào `schedule_audit_logs` + gửi thông báo Telegram. |

---

## 4. Cơ chế Cron (`/api/cron/tick`) & Xử lý Múi giờ UTC+7

- **Chuẩn hóa thời gian:** Toàn bộ tính toán ngày, thứ (`2..8`), giờ phút (`HH:mm`), và tuần (`week_start_date`) sử dụng bộ helper `src/lib/time.ts` cố định theo múi giờ **`Asia/Ho_Chi_Minh` (UTC+7)** — hoàn toàn miễn nhiễm với múi giờ UTC của Vercel.
- **Bảo vệ endpoint:** Chấp nhận `Authorization: Bearer <CRON_SECRET>` (khuyến nghị cho `cron-job.org` & `pg_cron`) hoặc query `?secret=<CRON_SECRET>`.
- **4 tác vụ tự động chạy trên mỗi lần tick (1–5 phút/lần):**
  1. **Luồng 2 — Nhắc vào bàn học (trước `start_time` 5 phút, chỉ `slot_type = 'study'`):**
     - Cửa sổ kích hoạt: từ `start_time - 7 phút` đến `start_time + 5 phút` (đảm bảo không bị sót dù Cron bị trễ nhẹ 1–2 phút, nhưng không gửi trùng nhờ khóa `start:<slot_id>:<YYYY-MM-DD>` trong `notification_dispatches`).
     - Gửi tin nhắn kèm Inline Keyboard: `[▶️ Đã vào bàn học]`, `[🔗 Mở đề bài]` (nếu có URL), `[📱 Mở App]`.
  2. **Luồng 3 — Nhắc nghiệm thu cuối ca (đúng `end_time`):**
     - Cửa sổ kích hoạt: từ `end_time` đến `end_time + 15 phút` cho các ca chưa được nghiệm thu (khóa `end:<slot_id>:<YYYY-MM-DD>`).
     - Gửi tin nhắn kèm Inline Keyboard: `[✅ Xong 100% mục tiêu]` và `[📝 Báo cáo chi tiết / Chưa xong]`.
  3. **Tự động cập nhật ca bỏ lỡ (`missed`):**
     - Các ca `study` trong ngày đã quá `end_time + 30 phút` (hoặc đến thời điểm tổng kết `21:35`) mà vẫn chưa nghiệm thu sẽ tự chuyển `status = 'missed'`.
  4. **Luồng 4 — Báo cáo tổng kết cuối ngày lúc `21:35`:**
     - Kích hoạt khi giờ UTC+7 `>= 21:35` và chưa tồn tại khóa `daily:<YYYY-MM-DD>`.
     - Tổng hợp: Tỷ lệ hoàn thành toàn ngày, chi tiết từng ca (đúng giờ/trễ, bài đã làm), lý do giải trình các ca `incomplete`/`missed`, và mục **Minh bạch lịch trình** (tổng hợp số lần sửa TKB trong ngày kèm lý do).
     - Kèm nút tương tác cho gia đình: `[👏 Khen ngợi]` và `[👀 Đã xem]`.
- **Tương thích hạ tầng miễn phí:** Tương thích 100% với **cron-job.org** (gọi mỗi 5 phút) và có kèm đoạn SQL mẫu sẵn sàng cho **Supabase `pg_cron` + `pg_net`**.

---

## 5. Tích hợp Telegram Bot, Webhook & Telegram Web App

1. **Auto-Setup 1 chạm (`/api/telegram/setup?secret=<CRON_SECRET>`):**
   - Gọi `setWebhook` đăng ký `${NEXT_PUBLIC_APP_URL}/api/telegram/webhook` (kèm `secret_token` bảo mật).
   - Gọi `setChatMenuButton` gắn nút **`📅 Mở App Học Tập`** (kiểu `web_app`) trỏ về trang chủ Web App để cả học sinh và bố mẹ mở app ngay trong giao diện Telegram.
   - Gọi `setMyCommands` cài lệnh nhanh (`/app`, `/today`, `/help`).
2. **Lưu ý kỹ thuật quan trọng về nút mở App trong Group Telegram:**
   - Telegram API chỉ cho phép loại nút `web_app` trên Menu Button hoặc chat riêng với Bot; trong **Group chat**, Telegram chỉ chấp nhận nút kiểu `url` (dùng `web_app` trong Group sẽ bị lỗi `BUTTON_TYPE_INVALID`).
   - Do đó: Menu Button ở thanh chat sẽ là **`web_app` (mở Mini App toàn màn hình)**, còn các nút `[📱 Mở App]` / `[📝 Báo cáo chi tiết / Chưa xong]` bên trong tin nhắn Group sẽ dùng nút **`url`** trỏ thẳng về `${NEXT_PUBLIC_APP_URL}` hoặc `${NEXT_PUBLIC_APP_URL}/study-now?slotId=...&date=...` (trên điện thoại Telegram vẫn mở mượt trong trình duyệt tích hợp của Telegram mà không lỗi API).
3. **Tối ưu Telegram WebView / Mini App:**
   - Nạp `https://telegram.org/js/telegram-web-app.js`, tự động gọi `tg.ready()` & `tg.expand()`.
   - Tối ưu thao tác một chạm, kích thước nút chạm tối thiểu `44px`, Bottom Navigation 4 tab (`Lịch tuần`, `Học ngay`, `Chuyên đề`, `Minh bạch`), xử lý an toàn vùng bottom safe-area trên iOS/Android.
4. **Xử lý Callback trong `/api/telegram/webhook`:**
   - `st:<slotId>:<YYYYMMDD>` → Ghi `started_at`, cập nhật dòng trạng thái ngay trên tin nhắn Telegram (Đúng giờ / Trễ X phút).
   - `ok:<slotId>:<YYYYMMDD>` → Nghiệm thu nhanh 100% mục tiêu, tự động tick xanh các bài trong `topics.completed_indices`, cập nhật tin nhắn xác nhận.
   - `rx:praise:<YYYYMMDD>` / `rx:seen:<YYYYMMDD>` → Lưu phản hồi của phụ huynh/anh chị vào `notification_dispatches.metadata` và cập nhật trực tiếp danh sách người đã khen ngợi/đã xem ngay dưới bản tin `21:35`.

---

## 6. Cấu trúc Tài liệu Hướng dẫn (`HUONG_DAN_CAI_DAT_VA_SU_DUNG.md`)

Tài liệu được viết bằng Tiếng Việt, phong cách **cầm tay chỉ việc** (kèm liên kết nổi bật ngay đầu `README.md`), gồm đầy đủ 5 phần:
1. **Phần 1: Chuẩn bị & Cài đặt Hệ thống (Từ số 0 lên Online)** — Cài local, tạo Supabase & chạy `schema.sql`/`seed.sql`, lấy 3 khóa, đẩy GitHub & deploy Vercel, thiết lập `cron-job.org` 5 phút/lần với múi giờ `Asia/Ho_Chi_Minh` (kèm tùy chọn `pg_cron`).
2. **Phần 2: Thiết lập Telegram Bot & Nhúng App vào Telegram** — Tạo Bot qua `@BotFather`, tạo nhóm gia đình, tắt Group Privacy / cấp quyền Admin, lấy `TELEGRAM_FAMILY_CHAT_ID` dạng `-100...`, kích hoạt 1 chạm qua `/api/telegram/setup?secret=...` và kiểm tra nút Menu trên điện thoại.
3. **Phần 3: Hướng dẫn Sử dụng dành cho Học sinh** — Mở khóa bằng `STUDENT_PIN`, quy trình lập lịch đầu tuần (tạo chuyên đề, lưới ô `[1..N]`, sao chép tuần trước), quy trình sửa lịch đột xuất kèm lý do, và quy trình học & nghiệm thu mỗi ngày (04:30 sáng & tối).
4. **Phần 4: Hướng dẫn Sử dụng dành cho Phụ huynh & Gia đình** — Cài Telegram & ghim nhóm, mở App ở chế độ *Chỉ xem* (an tâm không thể sửa nhầm), giải thích 4 loại tin nhắn tự động và cách bấm `[👏 Khen ngợi]` / `[👀 Đã xem]` lúc `21:35`.
5. **Phần 5: Xử lý Sự cố Thường gặp (Troubleshooting)** — Bảng tra cứu nhanh nguyên nhân & cách khắc phục (Bot không gửi tin, nút bấm xoay vòng, sai múi giờ, quên `STUDENT_PIN`...).

---

## 7. Kế hoạch Kiểm thử & Xác minh sau khi Code

- Chạy `npm run build` và `npx tsc --noEmit` để đảm bảo không có lỗi TypeScript hay build Next.js.
- Kiểm tra tính hợp lệ cú pháp SQL của `supabase/schema.sql` và `supabase/seed.sql`.
- Kiểm thử toàn bộ các hàm xử lý thời gian `Asia/Ho_Chi_Minh` (đổi tuần, thứ 2–8, cửa sổ cron nhắc trước 5 phút, cửa sổ 21:35).
- Kiểm thử luồng bảo mật: xác nhận mọi API ghi trả về `401 Unauthorized` khi thiếu/sai `STUDENT_PIN`, trả về `400 Bad Request` khi `edit_reason` < 10 ký tự.
- Kiểm thử giao diện trực quan trên trình duyệt ở kích thước Mobile (390×844) và Desktop.

---

## 8. 3 Bổ sung đã xác nhận khi triển khai

1. **Bảo vệ nút bấm của học sinh trên Telegram (`STUDENT_TELEGRAM_USER_ID`):**
   - Thêm biến môi trường tùy chọn `STUDENT_TELEGRAM_USER_ID` vào `.env.example` và `src/lib/auth.ts`.
   - Trong `/api/telegram/webhook`, nếu biến này được cấu hình thì chỉ `from.id` khớp với ID của học sinh mới kích hoạt được callback `st:` (vào bàn) và `ok:` (xong 100%); nếu người khác trong nhóm bấm nhầm, trả về `answerCallbackQuery` thông báo *"Chỉ học sinh mới có thể xác nhận ca học này"* (dạng alert).
2. **Xử lý ngày trống ca tự học lúc `21:35`:**
   - Trong luồng tổng kết `21:35` (`/api/cron/tick` + `src/lib/telegram.ts`), nếu ngày hôm đó có `0` ca `study`, không tính phần trăm hoàn thành để tránh `NaN%` mà hiển thị thông báo *"Hôm nay không có ca tự học nào được lên lịch"*.
3. **Clone tuần khi chuyên đề cũ đã hoàn thành:**
   - Khi `/api/schedule/clone-week` lọc bỏ các bài đã xong, nếu `target_indices` trở thành mảng rỗng thì vẫn tạo ca học mới với `target_count = 0` và gắn ghi chú nhắc học sinh chọn chuyên đề mới, không trả về lỗi.
