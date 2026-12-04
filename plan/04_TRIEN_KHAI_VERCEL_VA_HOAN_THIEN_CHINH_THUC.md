# PLAN 04: HƯỚNG DẪN DEPLOY VERCEL, THÔNG TIN CẦN NHẬP & KẾ HOẠCH HOÀN THIỆN BẢN SỬ DỤNG CHÍNH THỨC

> **Hiện trạng hệ thống trước khi triển khai chính thức:**
> - **Local (`http://localhost:3000`):** Đã kết nối trực tiếp thành công với **Supabase thật** (`7` chuyên đề, `42` ca mẫu trong `schedule_slots`, `5` bảng sẵn sàng) và **Telegram Bot `@tu_hoc_minh_duong_bot`** đã gửi tin thành công vào nhóm **`Nam Thuy's family`**.
> - **Git Local (`git init` + Commit `094049b`):** Đã khởi tạo nhánh `main`, xác minh `.env.local` **không** bị đưa vào Git, đã commit sạch 70 file và gắn `origin` = `https://github.com/radiantcoder47-dev/quan-ly-minh-duong.git`.
> - **Lưu ý khi `git push`:** Lệnh `git push -u origin main` vừa báo `remote: Repository not found` do tài khoản Git đang lưu trên máy (`hmanh0201`) khác với tài khoản `radiantcoder47-dev` sở hữu repo Private (xem cách xử lý 10 giây ngay ở Bước 1 dưới đây). Sau khi đẩy xong code lên GitHub thì lỗi *"repository is empty"* trên Vercel sẽ biến mất ngay.

---

## PHẦN 1: HƯỚNG DẪN CHI TIẾT HOÀN THÀNH VERCEL & KÍCH HOẠT ONLINE (4 BƯỚC)

### Bước 1: Đẩy code đã commit lên GitHub (`radiantcoder47-dev/quan-ly-minh-duong`)
Vì đây là Repo **Private** thuộc tài khoản `radiantcoder47-dev`, trong khi máy tính đang đăng nhập Git bằng tài khoản `hmanh0201`, GitHub ẩn Repo Private thành lỗi `Repository not found`. Bạn chọn **1 trong 2 cách** nhanh nhất dưới đây:

- **Cách A (Khuyên dùng — 10 giây, đổi tài khoản Git trên máy):**
  Mở PowerShell ngay trong thư mục dự án `d:\Antigravity Data\Quan ly Minh Duong` và chạy 2 dòng lệnh:
  ```powershell
  cmdkey /delete:git:https://github.com
  git push -u origin main
  ```
  Cửa sổ trình duyệt đăng nhập GitHub sẽ bật lên → đăng nhập bằng tài khoản **`radiantcoder47-dev`** là code sẽ tự động đẩy lên GitHub.
- **Cách B (Không cần đăng xuất tài khoản cũ):**
  Vào Repo `https://github.com/radiantcoder47-dev/quan-ly-minh-duong` → **Settings → Collaborators → Add people** → mời tài khoản **`hmanh0201`** làm Collaborator (chấp nhận lời mời qua email), rồi nhắn tôi chạy lại `git push -u origin main`.

---

### Bước 2: Deploy lên Vercel & Nhập đủ 9 Biến môi trường
Sau khi nhánh `main` trên GitHub đã có code (lỗi *"repository is empty"* trên Vercel sẽ hết):
1. Truy cập `https://vercel.com` → bấm **Continue with GitHub** (đăng nhập bằng tài khoản **`radiantcoder47-dev`**).
2. Bấm **Add New… → Project** → chọn Repo `quan-ly-minh-duong` → bấm **Import**.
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
| 9 | `NEXT_PUBLIC_APP_URL` | Tạm điền `https://quan-ly-minh-duong.vercel.app` (sẽ sửa lại đúng link thật ngay ở ý 5 dưới đây) |

4. Bấm **Deploy** và chờ khoảng 1–2 phút cho đến khi màn hình báo chúc mừng kèm link thật.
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

Trước khi chạy bản chính thức cho cả nhà sử dụng hằng ngày, tôi đề xuất hoàn thiện các hạng mục sau cho cả **PC** lẫn **Telegram Mini App trên điện thoại**:

### 2.1. Hoàn thiện Giao diện (UI/UX Production Polish)
1. **Hệ thống Toast thông báo mượt (thay thế hoàn toàn `alert()`):**
   - Thay toàn bộ `alert()` trình duyệt bằng Toast nổi tự tắt sau 3–4 giây để không bị khựng/xấu trên Telegram WebView iOS/Android.
2. **Đường chỉ giờ hiện tại (`Current Time Line`) trên bảng giờ PC 7 cột:**
   - Vẽ đường mảnh màu đỏ theo thời gian thực `Asia/Ho_Chi_Minh` chạy ngang qua cột ngày hôm nay trong `DesktopTimetableGrid`.
3. **Popup xem nhanh & thao tác trực tiếp trên khối ca ở bảng giờ PC:**
   - Bấm trực tiếp vào bất kỳ khối ca nào trên bảng giờ 7 cột sẽ mở Popup xem đầy đủ: tên chuyên đề, danh sách bài `#...`, nút **Mở đề bài**, nút **Vào học / Nghiệm thu**, và nút **Sửa / Xóa** (khi đã mở PIN).
4. **Tinh gọn thanh Top Bar cho người dùng cuối (Bố Mẹ & Học sinh):**
   - Gọn hóa thanh Top Bar, tùy chọn ẩn/thu gọn nút đo pixel `📐 px` (theo xác nhận của bạn ở Phần 3).
5. **Cá nhân hóa tiêu đề & tên hiển thị** theo lựa chọn của bạn ở Phần 3.

### 2.2. Hoàn thiện Tính năng & Độ tin cậy (Production Features)
1. **Cảnh báo trùng khung giờ (`Overlap Warning`)** khi thêm hoặc sửa ca học bị đè giờ trong cùng một ngày.
2. **Bộ lọc thông minh cho trang `Nhật Ký` (`/audit`):** Lọc nhanh theo môn học (`TIN`, `IELTS`, `BT CÔ HẠNH`) và lọc riêng **Các ca Chưa đủ / Bỏ lỡ**.
3. **Khóa nút bấm học sinh trên Telegram (`STUDENT_TELEGRAM_USER_ID`):** Bảo vệ nút `▶️ Đã vào bàn học` và `✅ Xong 100% mục tiêu` trong nhóm `Nam Thuy's family` không bị người thân bấm nhầm.
4. **Endpoint kiểm tra sức khỏe hệ thống (`/api/health`):** Kiểm tra nhanh kết nối Supabase, cấu hình Telegram Bot và múi giờ `Asia/Ho_Chi_Minh` sau khi lên Vercel.
5. **Đồng bộ Tài liệu Hướng dẫn (`HUONG_DAN_CAI_DAT_VA_SU_DUNG.md` & `README.md`)** theo các thay đổi UI mới nhất (2 chế độ PC/ĐT, menu trái kiểu YouTube, đổi tên `Nhật Ký`).

### 2.3. Lộ trình Thực hiện sau khi bạn bấm Proceed
- **Giai đoạn 1:** Implement toàn bộ **Mục 2.1 + 2.2**, kiểm tra `npx tsc --noEmit` và `npm run build` đạt `0` lỗi.
- **Giai đoạn 2:** Commit phần nâng cấp lên nhánh `main` để bạn (hoặc agent sau khi có quyền push) đẩy lên GitHub → Vercel tự động build lại bản chính thức.
- **Giai đoạn 3:** Kiểm tra `/api/health`, chạy `/api/telegram/setup`, test thực tế nút bấm trong nhóm Telegram + `cron-job.org`.

---

## PHẦN 3: BẢNG THÔNG TIN BẠN CẦN ĐIỀN / XÁC NHẬN (Comment trực tiếp vào các dòng dưới rồi bấm Proceed)

| STT | Hạng mục cần bạn cung cấp / xác nhận | Giá trị mặc định / Trạng thái (Bôi đen để comment) |
| :-: | :--- | :--- |
| **1** | **Link GitHub Repository (Private)** | `https://github.com/radiantcoder47-dev/quan-ly-minh-duong.git` *(Đã nhận — hãy chạy Cách A hoặc Cách B ở Bước 1 để hoàn tất `git push`)* |
| **2** | **`STUDENT_TELEGRAM_USER_ID`** (ID số nguyên của em học sinh lấy từ `@userinfobot`) | `Để trống (ai trong nhóm cũng bấm được) — hoặc dán dãy số ID của em vào đây` |
| **3** | **Tên hiển thị trên tiêu đề App** | `Tự Học Chuyên Tin` *(hoặc đổi thành "Tự Học — Minh Dương" / tên khác)* |
| **4** | **Dữ liệu mẫu trên Supabase hiện tại** | `Giữ nguyên bộ 7 chuyên đề + 42 ca mẫu để em tự chỉnh sửa dần` *(hoặc "Reset sạch lịch mẫu để nhập mới từ đầu")* |
| **5** | **Nút thước đo `📐 px` trên Top Bar ở bản chính thức** | `Ẩn gọn (chỉ giữ chuyển chế độ Tự động / PC / ĐT)` *(hoặc "Vẫn giữ nút 📐 px trên Top Bar")* |
| **6** | **Phạm vi nâng cấp ở Phần 2** | `Làm toàn bộ Mục 2.1 + 2.2` *(hoặc ghi chú thêm/bớt tính năng bạn muốn)* |
| **7** | **Domain Vercel** *(sau khi bạn Import & Deploy xong)* | `Chưa deploy — dán link https://...vercel.app vào đây sau khi xong Bước 2` |
