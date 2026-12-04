# PLAN 04: HƯỚNG DẪN DEPLOY VERCEL, THÔNG TIN CẦN NHẬP & KẾ HOẠCH HOÀN THIỆN BẢN SỬ DỤNG CHÍNH THỨC

> **Hiện trạng hệ thống trước khi triển khai chính thức:**
> - **Local (`http://localhost:3000`):** Đã kết nối trực tiếp thành công với **Supabase thật** (`7` chuyên đề, `42` ca mẫu trong `schedule_slots`, `5` bảng sẵn sàng) và **Telegram Bot `@tu_hoc_minh_duong_bot`** đã gửi tin thành công vào nhóm **`Nam Thuy's family`**.
> - **Mã nguồn & Git:** Máy đã cài sẵn `git 2.56.1`, nhưng thư mục dự án chưa khởi tạo `.git` để đẩy lên GitHub và kết nối Vercel (vì trên máy chưa cài GitHub CLI `gh` và Vercel CLI).

---

## PHẦN 1: HƯỚNG DẪN CHI TIẾT HOÀN THÀNH VERCEL & KÍCH HOẠT ONLINE (4 BƯỚC)

### Bước 1: Tạo Repository GitHub (Private)
1. Truy cập `https://github.com/new` và đăng nhập tài khoản GitHub của bạn.
2. Điền thông tin tạo kho lưu trữ mới:
   - **Repository name:** `quan-ly-tu-hoc-minh-duong` *(hoặc tên tùy ý viết liền không dấu)*.
   - **Visibility:** Chọn **Private** (bắt buộc chọn Private để bảo mật dữ liệu học tập của gia đình).
   - **KHÔNG tick** chọn *Add a README file* hay *Add .gitignore* (vì dự án đã có sẵn).
3. Bấm **Create repository**.
4. Copy đường dẫn Repo vừa tạo (dạng `https://github.com/<ten-tai-khoan>/quan-ly-tu-hoc-minh-duong.git`) để điền vào **Mục 1 của Phần 3** bên dưới.
   *(Sau khi bạn bấm Proceed, tôi sẽ tự động khởi tạo Git, kiểm tra `.gitignore` khóa chặt `.env.local`, commit code bản hoàn thiện và hướng dẫn/thực hiện `git push` lên Repo này).*

---

### Bước 2: Deploy lên Vercel & Nhập đủ 9 Biến môi trường
1. Truy cập `https://vercel.com` → bấm **Continue with GitHub** để đăng nhập bằng chính tài khoản GitHub ở Bước 1.
2. Bấm **Add New… → Project** → tìm đúng Repo `quan-ly-tu-hoc-minh-duong` → bấm **Import**.
3. Mở mục **Environment Variables**, thêm đầy đủ **9 biến** dưới đây *(toàn bộ giá trị bí mật bạn copy trực tiếp từ file `.env.local` đang có sẵn trên máy để đảm bảo an toàn)*:

| STT | Key (Tên biến) | Nguồn lấy giá trị để dán vào Vercel |
| :-: | :--- | :--- |
| 1 | `NEXT_PUBLIC_SUPABASE_URL` | Copy từ dòng `NEXT_PUBLIC_SUPABASE_URL` trong `.env.local` |
| 2 | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Copy từ dòng `NEXT_PUBLIC_SUPABASE_ANON_KEY` trong `.env.local` |
| 3 | `SUPABASE_SERVICE_ROLE_KEY` | Copy từ dòng `SUPABASE_SERVICE_ROLE_KEY` trong `.env.local` |
| 4 | `TELEGRAM_BOT_TOKEN` | Copy từ dòng `TELEGRAM_BOT_TOKEN` trong `.env.local` |
| 5 | `TELEGRAM_FAMILY_CHAT_ID` | Copy từ dòng `TELEGRAM_FAMILY_CHAT_ID` trong `.env.local` |
| 6 | `STUDENT_TELEGRAM_USER_ID` | ID Telegram của em học sinh (lấy từ `@userinfobot`, điền ở Phần 3 nếu muốn khóa nút bấm) |
| 7 | `STUDENT_PIN` | `123456` (hoặc mã PIN bạn muốn dùng trên bản chính thức) |
| 8 | `CRON_SECRET` | Copy từ dòng `CRON_SECRET` trong `.env.local` |
| 9 | `NEXT_PUBLIC_APP_URL` | Tạm điền `https://quan-ly-tu-hoc.vercel.app` (sẽ sửa lại đúng link thật ngay ở ý 5 dưới đây) |

4. Bấm **Deploy** và chờ khoảng 1–2 phút cho đến khi màn hình báo chúc mừng kèm link thật (ví dụ: `https://quan-ly-tu-hoc-minh-duong.vercel.app`).
5. **Cập nhật lại tên miền thật (Rất quan trọng để nút Telegram hoạt động):**
   - Copy chính xác đường dẫn Vercel vừa cấp (**không** có dấu `/` ở cuối).
   - Vào **Project Settings → Environment Variables → tìm `NEXT_PUBLIC_APP_URL`** → bấm **Edit** → dán đường dẫn thật → **Save**.
   - Chuyển sang tab **Deployments** → bấm dấu `...` ở bản deploy trên cùng → chọn **Redeploy**.

---

### Bước 3: Kích hoạt Webhook & Nút Mini App `"📅 Mở App Học Tập"` (1 cú click)
Sau khi bản **Redeploy** ở Bước 2 chuyển sang trạng thái **Ready**:
1. Mở trình duyệt truy cập đúng đường dẫn:
   ```text
   https://<DOMAIN_VERCEL_CUA_BAN>/api/telegram/setup?secret=<CRON_SECRET_TRONG_ENV_LOCAL>
   ```
2. Kết quả trên màn hình trả về JSON có `"ok": true` ở cả `setWebhook`, `setChatMenuButton` và `setMyCommands` là thành công.
3. Mở Telegram trên điện thoại → vào chat với Bot `@tu_hoc_minh_duong_bot` → kiểm tra nút màu xanh **`📅 Mở App Học Tập`** đã hiện ngay góc trái ô nhập tin nhắn và bấm thử để xem App mở toàn màn hình ngay trong Telegram.

---

### Bước 4: Cấu hình `cron-job.org` chạy tự động mỗi 5 phút (Phương án A)
1. Đăng nhập `https://cron-job.org` → bấm **Create cronjob**:
   - **Title:** `Tu Hoc Chuyen Tin - Tick 5 phut`
   - **URL:** `https://<DOMAIN_VERCEL_CUA_BAN>/api/cron/tick`
   - **Execution schedule:** chọn **Every 5 minutes** (`*/5 * * * *`).
   - **Timezone:** chọn **`Asia/Ho_Chi_Minh`** (UTC+7).
   - **Request method:** `GET`
   - **Headers:** bấm **+ Add**:
     - **Key:** `Authorization`
     - **Value:** `Bearer <CRON_SECRET_TRONG_ENV_LOCAL>`
2. Bấm **Create**, sau đó bấm nút **TEST RUN** ở góc phải — thấy mã **`200 OK`** và nội dung JSON `{ "ok": true, ... }` là hoàn tất toàn bộ hệ thống tự động (nhắc trước 5 phút, nhắc nghiệm thu cuối ca, đánh dấu bỏ lỡ và báo cáo tổng kết `22:35`).

---

## PHẦN 2: KẾ HOẠCH HOÀN THIỆN GIAO DIỆN & TÍNH NĂNG ĐỂ SỬ DỤNG CHÍNH THỨC

Trước khi đẩy code lên GitHub/Vercel, tôi đề xuất thực hiện một đợt đánh bóng toàn diện (Production Polish) để bản chính thức chạy mượt mà cho cả **PC** lẫn **Telegram Mini App trên điện thoại**:

### 2.1. Hoàn thiện Giao diện (UI/UX Production Polish)
1. **Hệ thống Toast thông báo mượt (thay thế hoàn toàn `alert()`):**
   - Hiện tại khi xóa lỗi, sao chép tuần hoặc bấm nhầm vẫn dùng `alert()` của trình duyệt (dễ bị kẹt hoặc giao diện thô trong Telegram WebView trên iOS/Android). Sẽ thay toàn bộ bằng Toast nổi gọn nhẹ, tự tắt sau 3–4 giây.
2. **Đường chỉ giờ hiện tại (`Current Time Line`) trên bảng giờ PC 7 cột:**
   - Vẽ một đường mảnh màu đỏ kèm chấm tròn thời gian thực theo giờ `Asia/Ho_Chi_Minh` chạy ngang qua cột ngày hôm nay trong `DesktopTimetableGrid`, giúp nhìn lướt biết ngay đang ở ca nào hay sắp đến giờ học nào.
3. **Popup xem nhanh & thao tác trực tiếp trên khối ca ở bảng giờ PC:**
   - Hiện tại các ca ngắn (30–45 phút) trên bảng giờ PC bị ẩn bớt chi tiết vì chiều cao nhỏ. Khi bấm trực tiếp vào bất kỳ khối ca nào trên bảng giờ 7 cột sẽ mở Popup xem đầy đủ: tên chuyên đề, danh sách bài `#...`, nút **Mở đề bài**, nút **Vào học / Nghiệm thu**, và nút **Sửa / Xóa** (nếu đang mở PIN).
4. **Tinh gọn thanh Top Bar cho người dùng cuối (Bố Mẹ & Học sinh):**
   - Gọn hóa thanh Top Bar, tùy chọn ẩn/thu gọn nút đo pixel `📐 px` (theo xác nhận của bạn ở Phần 3) để giao diện sạch sẽ, chuyên nghiệp như sản phẩm thương mại.
5. **Cá nhân hóa tiêu đề & tên hiển thị:**
   - Cập nhật tiêu đề App theo tên bạn chọn (VD: *Tự Học — Minh Dương*).

### 2.2. Hoàn thiện Tính năng & Độ tin cậy (Production Features)
1. **Cảnh báo trùng khung giờ (`Overlap Warning`) khi lập/sửa lịch:**
   - Khi thêm hoặc sửa một ca học bị trùng giờ với ca đã có trong cùng ngày, hiển thị cảnh báo rõ ràng ngay trên form để học sinh tránh xếp nhầm 2 ca đè lên nhau.
2. **Bộ lọc thông minh cho trang `Nhật Ký` (`/audit`):**
   - Thêm bộ lọc nhanh theo **Môn học** (`Tất cả`, `TIN`, `IELTS`, `BT CÔ HẠNH`) và lọc riêng **Các ca Chưa đủ / Bỏ lỡ** ở mục `Nhật ký học tập` để bố mẹ tra cứu nhanh các buổi cần lưu ý.
3. **Khóa nút bấm học sinh trên Telegram (`STUDENT_TELEGRAM_USER_ID`):**
   - Khi bạn điền ID Telegram của em ở Phần 3, cập nhật vào `.env.local` và hướng dẫn thêm vào Vercel để chỉ duy nhất em học sinh bấm được nút `▶️ Đã vào bàn học` và `✅ Xong 100% mục tiêu` trong nhóm `Nam Thuy's family`.
4. **Endpoint kiểm tra sức khỏe hệ thống (`/api/health`):**
   - Tạo route `GET /api/health` kiểm tra nhanh kết nối Supabase, cấu hình Telegram Bot, và giờ hiện tại `Asia/Ho_Chi_Minh` (không lộ secret) để sau khi deploy lên Vercel chỉ cần mở `/api/health` là biết toàn hệ thống đã xanh 100%.
5. **Đồng bộ Tài liệu Hướng dẫn (`HUONG_DAN_CAI_DAT_VA_SU_DUNG.md` & `README.md`):**
   - Cập nhật lại hướng dẫn sử dụng theo đúng các tính năng mới nhất (2 chế độ PC/Điện thoại, nút bật/tắt menu trái kiểu YouTube, đổi tên `Nhật Ký`, quy trình tạo mới không ghi nhật ký chỉnh sửa).

### 2.3. Lộ trình Thực hiện sau khi bạn bấm Proceed
- **Giai đoạn 1:** Code hoàn thiện toàn bộ **Mục 2.1 + 2.2**, kiểm thử lại `npx tsc --noEmit` và `npm run build` đạt `0` lỗi.
- **Giai đoạn 2:** Khởi tạo Git an toàn (`git init`, xác minh `.env.local` tuyệt đối không nằm trong vùng theo dõi của Git), commit toàn bộ mã nguồn sạch và đẩy lên Repo GitHub bạn cung cấp (hoặc đưa lệnh đẩy 1 dòng nếu cần đăng nhập trình duyệt).
- **Giai đoạn 3:** Hướng dẫn bạn kiểm tra link Vercel, `/api/health`, chạy `/api/telegram/setup`, test thực tế nút bấm trong nhóm Telegram + `cron-job.org`.

---

## PHẦN 3: BẢNG THÔNG TIN BẠN CẦN ĐIỀN / XÁC NHẬN (Comment trực tiếp vào các dòng dưới rồi bấm Proceed)

| STT | Hạng mục cần bạn cung cấp / xác nhận | Giá trị mặc định / Gợi ý (Bôi đen để comment) |
| :-: | :--- | :--- |
| **1** | **Link GitHub Repository (Private)** bạn vừa tạo ở Bước 1 | `https://github.com/<user>/<ten-repo>.git` *(hoặc ghi "Chưa tạo, hãy hướng dẫn tôi tạo khi xong Giai đoạn 1")* |
| **2** | **`STUDENT_TELEGRAM_USER_ID`** (ID số nguyên của em học sinh lấy từ `@userinfobot`) | `Để trống (ai trong nhóm cũng bấm được) — hoặc dán dãy số ID của em vào đây` |
| **3** | **Tên hiển thị trên tiêu đề App** | `Tự Học Chuyên Tin` *(hoặc đổi thành "Tự Học — Minh Dương" / tên khác)* |
| **4** | **Dữ liệu mẫu trên Supabase hiện tại** | `Giữ nguyên bộ 7 chuyên đề + 42 ca mẫu để em tự chỉnh sửa dần` *(hoặc "Reset sạch lịch mẫu để nhập mới từ đầu")* |
| **5** | **Nút thước đo `📐 px` trên Top Bar ở bản chính thức** | `Ẩn gọn (chỉ giữ chuyển chế độ Tự động / PC / ĐT)` *(hoặc "Vẫn giữ nút 📐 px trên Top Bar")* |
| **6** | **Phạm vi nâng cấp ở Phần 2** | `Làm toàn bộ Mục 2.1 + 2.2` *(hoặc ghi chú thêm/bớt tính năng bạn muốn)* |
| **7** | **Domain Vercel** *(nếu bạn đã có sẵn)* | `Chưa deploy, làm ở bước tiếp theo sau khi push GitHub` |
