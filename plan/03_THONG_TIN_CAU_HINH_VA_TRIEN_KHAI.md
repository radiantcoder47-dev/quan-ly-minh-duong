# 📋 HƯỚNG DẪN LẤY KHÓA & MẪU ĐIỀN THÔNG TIN ĐỂ HOÀN THIỆN DỰ ÁN

> **Cách sử dụng file này:**
> 1. Làm theo từng hướng dẫn chi tiết ở **Mục 1 → Mục 4** để lấy các khóa (API keys), ID nhóm Telegram và thông số cài đặt.
> 2. Kéo xuống **Mục 5 (Mẫu điền thông tin)**, bôi đen các dòng giá trị cần điền, **comment trực tiếp thông tin của bạn** (hoặc trả lời trong chat) rồi bấm **Proceed**.
> 3. Ngay sau khi bạn bấm **Proceed**, tôi sẽ tự động cấu hình `.env.local`, nạp cấu trúc vào hệ thống, kiểm tra kết nối Supabase + Telegram Bot thật và kích hoạt Webhook + Menu Button hoàn chỉnh cho bạn.

---

## MỤC 1: CƠ SỞ DỮ LIỆU SUPABASE (Bắt buộc — Miễn phí)

### Bước 1.1: Tạo Project Supabase & Nạp 5 Bảng Dữ liệu
1. Truy cập `https://supabase.com` → đăng nhập bằng GitHub hoặc Google.
2. Bấm **New Project**:
   - **Name:** `quan-ly-tu-hoc`
   - **Database Password:** tự đặt mật khẩu bất kỳ và ghi nhớ.
   - **Region:** chọn **Southeast Asia (Singapore)** để tốc độ tại Việt Nam nhanh nhất.
   - Bấm **Create new project** và chờ 1–2 phút.
3. Mở **SQL Editor** (biểu tượng `>_` bên menu trái) → bấm **+ New query**:
   - Copy **toàn bộ nội dung** file `supabase/schema.sql` trong dự án → dán vào → bấm **Run** (thấy `Success` là đạt).
4. Bấm **+ New query** lần 2:
   - Copy **toàn bộ nội dung** file `supabase/seed.sql` → dán vào → bấm **Run** (để nạp sẵn 5 chuyên đề Tin học chuẩn và Thời khóa biểu mẫu tuần hiện tại).

### Bước 1.2: Lấy 3 khóa kết nối Supabase
Vào **Project Settings** (bánh răng góc dưới bên trái) → chọn **API**, copy 3 thông tin sau:
1. **Project URL** → `NEXT_PUBLIC_SUPABASE_URL` *(dạng `https://abcdefghijkl.supabase.co`)*
2. **Project API keys → `anon` `public`** → `NEXT_PUBLIC_SUPABASE_ANON_KEY` *(chuỗi dài bắt đầu bằng `eyJ...`)*
3. **Project API keys → `service_role` `secret`** (bấm nút **Reveal** để hiện) → `SUPABASE_SERVICE_ROLE_KEY` *(chuỗi dài bắt đầu bằng `eyJ...`)*

---

## MỤC 2: TELEGRAM BOT & NHÓM GIA ĐÌNH (Bắt buộc + 1 Tùy chọn)

### Bước 2.1: Tạo Bot Telegram lấy `TELEGRAM_BOT_TOKEN`
1. Mở Telegram, tìm tài khoản **`@BotFather`** (có dấu tích xanh) → bấm **Start**.
2. Gửi lệnh `/newbot`.
3. Nhập **tên hiển thị** của Bot (VD: `Trợ Lý Tự Học Chuyên Tin`).
4. Nhập **username** của Bot — viết liền không dấu, bắt buộc kết thúc bằng `bot` (VD: `tu_hoc_minh_duong_bot`).
5. `@BotFather` sẽ trả về đoạn tin nhắn chứa **HTTP API Token** (dạng `7123456789:AAHxxxxxxxxxxxxxxxxxxxxxxxxxxxx`). Đây chính là **`TELEGRAM_BOT_TOKEN`**.

### Bước 2.2: Tạo Nhóm Gia Đình & Cấp quyền Admin cho Bot
1. Tạo một **Group Telegram** mới (VD: `Đồng Hành Tự Học - Gia Đình`), thêm **Bố, Mẹ, Anh/Chị** và **em học sinh** vào nhóm.
2. Thêm **Bot vừa tạo** ở Bước 2.1 vào nhóm này.
3. **Cấp quyền Quản trị viên (Admin) cho Bot:** Bấm vào tên nhóm → **Edit (Chỉnh sửa)** → **Administrators** → **Add Admin** → chọn Bot → **Save**.
4. *(Khuyến nghị)* Vào lại `@BotFather` → gửi `/setprivacy` → chọn Bot của bạn → chọn **Disable** (để Bot nhận được các lệnh `/today`, `/app` trong nhóm).

### Bước 2.3: Lấy ID Nhóm Gia Đình (`TELEGRAM_FAMILY_CHAT_ID`)
*(Lưu ý: Bot cần ID số dạng `-100xxxxxxxxxx`, không phải link mời `https://t.me/...`; tuy nhiên nếu nhóm của bạn đã có link mời, hãy thực hiện nhanh 2 bước dưới để lấy ID số chính xác)*:
1. Gửi 1 tin nhắn bất kỳ vào nhóm gia đình (VD: `test bot`).
2. Mở trình duyệt và truy cập (thay `<TOKEN>` bằng Token ở Bước 2.1):
   ```text
   https://api.telegram.org/bot<TOKEN>/getUpdates
   ```
3. Tìm phần `"chat":{"id":-100xxxxxxxxxx,"title":"..."}`. Con số âm **`-100xxxxxxxxxx`** (nhớ lấy cả dấu trừ `-`) chính là **`TELEGRAM_FAMILY_CHAT_ID`**.

### Bước 2.4: Lấy ID Telegram riêng của Học sinh (`STUDENT_TELEGRAM_USER_ID` — Tùy chọn)
Nếu bạn muốn **chỉ tài khoản Telegram của em học sinh** mới bấm được nút *"▶️ Đã vào bàn học"* và *"✅ Xong 100% mục tiêu"* trong nhóm (tránh bố mẹ bấm nhầm):
1. Bảo em học sinh mở Telegram trên điện thoại của em, tìm **`@userinfobot`** → bấm **Start**.
2. Bot sẽ trả về dòng `Id: 123456789`. Dãy số dương đó chính là **`STUDENT_TELEGRAM_USER_ID`**.

---

## MỤC 3: MÃ PIN, CRON SECRET, TÊN MIỀN & LỊCH TỰ ĐỘNG

1. **`STUDENT_PIN`:** Mã PIN bí mật chỉ học sinh biết để mở khóa chỉnh sửa TKB trên Web App (mặc định đang để `2468`, bạn nên đổi sang số riêng 4–6 chữ số).
2. **`CRON_SECRET`:** Chuỗi bí mật bảo vệ API tự động nhắc lịch `/api/cron/tick`. *(Bạn có thể bỏ trống — tôi sẽ tự sinh cho bạn một chuỗi ngẫu nhiên bảo mật 32 ký tự).*
3. **`NEXT_PUBLIC_APP_URL`:**
   - Nếu bạn đã tạo sẵn project trên Vercel (hoặc có tên miền HTTPS riêng): điền link dạng `https://ten-app.vercel.app`.
   - Nếu chưa deploy lên Vercel (muốn chạy kết nối Supabase + Bot trên máy trước rồi mới đẩy Vercel): ghi **"Chưa có domain, dùng local trước"** (tôi sẽ hướng dẫn hoặc hỗ trợ bước đẩy Vercel ngay sau đó; lưu ý Webhook & Mini App của Telegram yêu cầu link HTTPS công khai).
4. **Cách chạy Cron mỗi 5 phút (chọn 1 trong 2 phương án miễn phí):**
   - **Phương án A (`cron-job.org`):** Dễ nhất, chạy ngoài Vercel mỗi 5 phút (`Asia/Ho_Chi_Minh`).
   - **Phương án B (`Supabase pg_cron`):** Chạy thẳng trong SQL Editor của Supabase bằng đoạn lệnh ở cuối `supabase/schema.sql`.

---

## MỤC 4: TÙY CHỈNH CÁ NHÂN HÓA (Tùy chọn)

Nếu bạn muốn cá nhân hóa sẵn trong giao diện & dữ liệu:
1. **Tên hiển thị của học sinh / tiêu đề App:** (mặc định đang để *Tự Học Chuyên Tin*).
2. **Danh mục môn học / Lịch cố định mặc định:** (mặc định gồm `TIN`, `IELTS`, `BT IELTS`, `BT CÔ HẠNH`, `NDU GIFTED SCHOOL`, `CÔ HẠNH`, `exercise`, `eat + go to bath`, `KHÁC`).
3. **Giờ gửi Báo cáo tổng kết cuối ngày:** (mặc định `22:35` theo giờ Việt Nam `UTC+7`).

---

## MỤC 5: MẪU ĐIỀN THÔNG TIN (Bôi đen & Comment trực tiếp bên dưới rồi bấm Proceed)

> 🔒 **Cam kết bảo mật:** Toàn bộ thông tin bạn điền chỉ được lưu vào file `.env.local` trên máy của bạn (file này đã được khai báo trong `.gitignore` nên không bao giờ bị đẩy lên GitHub công khai).

| Hạng mục | Giá trị của bạn (Điền vào đây) | Ghi chú |
| :--- | :--- | :--- |
| **1. `NEXT_PUBLIC_SUPABASE_URL`** | `https://...supabase.co` | Bắt buộc |
| **2. `NEXT_PUBLIC_SUPABASE_ANON_KEY`** | `eyJ...` | Bắt buộc |
| **3. `SUPABASE_SERVICE_ROLE_KEY`** | `eyJ...` | Bắt buộc |
| **4. `TELEGRAM_BOT_TOKEN`** | `123456789:AAH...` | Bắt buộc |
| **5. `TELEGRAM_FAMILY_CHAT_ID`** | `-100...` | Bắt buộc (hoặc gửi link mời nhóm sau khi tạo để hướng dẫn lấy ID) |
| **6. `STUDENT_TELEGRAM_USER_ID`** | `Để trống hoặc điền ID số của em` | Tùy chọn (khóa nút bấm trên Telegram) |
| **7. `STUDENT_PIN`** | `2468` *(hoặc đổi số mới)* | Bắt buộc |
| **8. `CRON_SECRET`** | `Tự động tạo giúp tôi` *(hoặc tự điền)* | Tùy chọn |
| **9. `NEXT_PUBLIC_APP_URL`** | `https://...vercel.app` *(hoặc `local`)* | Bắt buộc để gắn Webhook/Mini App |
| **10. Phương án Cron** | `cron-job.org` *(hoặc `Supabase pg_cron`)* | Mặc định `cron-job.org` |
| **11. Tùy chỉnh riêng (tên em, môn học, giờ tổng kết...)** | `Giữ mặc định` *(hoặc ghi yêu cầu thêm)* | Tùy chọn |
