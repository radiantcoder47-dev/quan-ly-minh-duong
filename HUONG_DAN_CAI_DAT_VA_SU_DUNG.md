# 📖 HƯỚNG DẪN CÀI ĐẶT VÀ SỬ DỤNG TOÀN DIỆN

Chào mừng gia đình đến với **Hệ thống Quản lý & Giám sát Tự học dành cho Học sinh Chuyên Tin**.
Tài liệu này được viết theo phong cách **"cầm tay chỉ việc"** — dù không chuyên về lập trình, bạn vẫn có thể tự cài đặt hoàn chỉnh từ con số 0 lên mạng Internet (miễn phí 100%) và hướng dẫn cả nhà sử dụng chỉ trong khoảng **20–30 phút**.

---

## MỤC LỤC
1. [Phần 1: Chuẩn bị & Cài đặt Hệ thống (Từ số 0 lên Online)](#phần-1-chuẩn-bị--cài-đặt-hệ-thống-từ-số-0-lên-online)
2. [Phần 2: Thiết lập Telegram Bot & Nhúng App vào Telegram](#phần-2-thiết-lập-telegram-bot--nhúng-app-vào-telegram)
3. [Phần 3: Hướng dẫn Sử dụng dành cho Học sinh (Em trai/gái)](#phần-3-hướng-dẫn-sử-dụng-dành-cho-học-sinh-em-traigái)
4. [Phần 4: Hướng dẫn Sử dụng dành cho Phụ huynh & Gia đình](#phần-4-hướng-dẫn-sử-dụng-dành-cho-phụ-huynh--gia-đình)
5. [Phần 5: Xử lý Sự cố Thường gặp (Troubleshooting)](#phần-5-xử-lý-sự-cố-thường-gặp-troubleshooting)

---

## PHẦN 1: CHUẨN BỊ & CÀI ĐẶT HỆ THỐNG (TỪ SỐ 0 LÊN ONLINE)

### Bước 1.1: Cài đặt và chạy thử trên máy tính cá nhân (Local)
Nếu bạn đã tải mã nguồn về máy (hoặc clone từ GitHub):

1. Cài đặt **Node.js** (phiên bản 20 trở lên) từ trang chủ: `https://nodejs.org`
2. Mở Terminal (hoặc PowerShell / Command Prompt) tại thư mục dự án và chạy lần lượt:
   ```bash
   # Nếu clone từ GitHub:
   git clone <LINK_REPO_GITHUB_CUA_BAN>
   cd <TEN_THU_MUC_DU_AN>

   # Cài đặt thư viện
   npm install
   ```
3. Tạo file `.env.local` từ file mẫu `.env.example`:
   - Trên Windows: copy file `.env.example`, dán và đổi tên thành `.env.local`.
   - Trên macOS/Linux: `cp .env.example .env.local`
4. Điền các thông số sau khi hoàn tất Bước 1.2 và Phần 2, rồi có thể chạy thử giao diện trên máy bằng lệnh:
   ```bash
   npm run dev
   ```
   Mở trình duyệt vào `http://localhost:3000`.

---

### Bước 1.2: Tạo Cơ sở dữ liệu Supabase (Miễn phí) & Chạy Schema/Seed

1. Truy cập `https://supabase.com` → bấm **Start your project** → đăng nhập bằng tài khoản GitHub hoặc Google.
2. Bấm **New Project**:
   - **Name:** `quan-ly-tu-hoc`
   - **Database Password:** tự đặt mật khẩu bất kỳ (nên lưu lại).
   - **Region:** chọn **Southeast Asia (Singapore)** để tốc độ truy cập tại Việt Nam nhanh nhất.
   - Bấm **Create new project** và đợi khoảng 1–2 phút để Supabase khởi tạo.
3. **Chạy file tạo bảng (`supabase/schema.sql`):**
   - Ở thanh menu bên trái của Supabase, bấm vào **SQL Editor** (biểu tượng `>_`).
   - Bấm **+ New query**.
   - Mở file `supabase/schema.sql` trong máy của bạn, copy **toàn bộ nội dung**, dán vào khung SQL Editor của Supabase rồi bấm nút **Run** (hoặc `Ctrl + Enter`).
   - Thấy báo **Success. No rows returned** là thành công!
4. **Nạp dữ liệu mẫu (`supabase/seed.sql`):**
   - Bấm **+ New query** thêm 1 tab mới.
   - Copy **toàn bộ nội dung** file `supabase/seed.sql`, dán vào và bấm **Run**.
   - Dữ liệu mẫu (5 chuyên đề Tin học chuẩn + Thời khóa biểu 7 ngày của tuần hiện tại + nhật ký mẫu) đã sẵn sàng!
5. **Lấy 3 khóa kết nối của Supabase:**
   - Vào **Project Settings** (biểu tượng bánh răng ở góc dưới bên trái) → chọn **API**.
   - Bạn sẽ thấy và copy sẵn 3 thông tin sau ra Notepad:
     1. **Project URL** → dùng cho `NEXT_PUBLIC_SUPABASE_URL`
     2. **Project API keys → `anon` `public`** → dùng cho `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     3. **Project API keys → `service_role` `secret`** (bấm **Reveal** để hiện) → dùng cho `SUPABASE_SERVICE_ROLE_KEY` *(Lưu ý: khóa này cực kỳ quan trọng, không chia sẻ công khai)*.

---

### Bước 1.3: Đưa mã nguồn lên GitHub và Deploy lên Vercel (Miễn phí)

1. Tạo một **Repository** mới trên `https://github.com` (có thể đặt chế độ **Private** để bảo mật thông tin gia đình) và đẩy toàn bộ code của dự án lên GitHub:
   ```bash
   git init
   git add .
   git commit -m "Khoi tao he thong quan ly tu hoc chuyen Tin"
   git branch -M main
   git remote add origin https://github.com/<TEN_USER>/<TEN_REPO>.git
   git push -u origin main
   ```
2. Truy cập `https://vercel.com` → đăng nhập bằng GitHub.
3. Bấm **Add New... → Project** → chọn đúng Repository vừa tạo → bấm **Import**.
4. Trước khi bấm Deploy, mở mục **Environment Variables** và nhập lần lượt các biến sau:

| Tên biến môi trường | Giá trị cần điền | Bắt buộc? |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL lấy ở Bước 1.2 | Có |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Khóa `anon public` lấy ở Bước 1.2 | Có |
| `SUPABASE_SERVICE_ROLE_KEY` | Khóa `service_role secret` lấy ở Bước 1.2 | Có |
| `TELEGRAM_BOT_TOKEN` | Token Bot lấy ở Phần 2 | Có |
| `TELEGRAM_FAMILY_CHAT_ID` | ID nhóm gia đình (dạng `-100...`) lấy ở Phần 2 | Có |
| `STUDENT_TELEGRAM_USER_ID` | ID Telegram cá nhân của học sinh (lấy ở Phần 2 để khóa nút bấm trong nhóm) | Tùy chọn |
| `STUDENT_PIN` | Mã PIN riêng chỉ học sinh biết (VD: `2468` hoặc `200912`) | Có |
| `CRON_SECRET` | Tự nghĩ 1 chuỗi bí mật dài bất kỳ (VD: `md_cron_2026_secret_998877`) | Có |
| `NEXT_PUBLIC_APP_URL` | Tạm điền `https://ten-du-an.vercel.app` (sau khi Deploy xong sẽ cập nhật lại cho khớp domain thật) | Có |

5. Bấm **Deploy** và đợi 1–2 phút.
6. Khi Deploy xong, Vercel sẽ cấp cho bạn một đường dẫn chính thức dạng `https://quan-ly-tu-hoc-xxx.vercel.app`.
   - Hãy copy đường dẫn đó (không có dấu `/` ở cuối), vào **Vercel → Project Settings → Environment Variables → sửa `NEXT_PUBLIC_APP_URL`** thành đúng đường dẫn này, rồi vào tab **Deployments → bấm `...` → Redeploy** để áp dụng.

---

### Bước 1.4: Cấu hình chạy tự động mỗi 5 phút bằng cron-job.org (Miễn phí)

Gói miễn phí của Vercel chỉ cho chạy Cron 1 lần/ngày, trong khi hệ thống cần kiểm tra nhắc giờ học mỗi 5 phút và tổng kết lúc `22:35`. Giải pháp miễn phí, ổn định nhất là dùng **cron-job.org**:

1. Đăng ký tài khoản miễn phí tại `https://cron-job.org` và đăng nhập.
2. Vào **Dashboard → Create cronjob**:
   - **Title:** `Tu Hoc - Nhac lich & Tong ket 22h35`
   - **URL:** `https://<DOMAIN_VERCEL_CUA_BAN>/api/cron/tick`
     *(Thay `<DOMAIN_VERCEL_CUA_BAN>` bằng tên miền Vercel của bạn)*.
   - **Execution schedule (Lịch chạy):** chọn **Every 5 minutes** (hoặc chọn *Custom* và điền `*/5 * * * *` nếu muốn, hoặc `*/1 * * * *` nếu muốn nhắc chính xác từng phút).
   - **Timezone (RẤT QUAN TRỌNG):** mở phần *Advanced* hoặc *Schedule*, chọn múi giờ **`Asia/Ho_Chi_Minh`** (UTC+7).
   - **Headers:** bấm **+ Add** ở mục *Headers*:
     - **Key:** `Authorization`
     - **Value:** `Bearer <CRON_SECRET_CUA_BAN>` *(ví dụ: `Bearer md_cron_2026_secret_998877`)*
   - **Request method:** `GET`
3. Bấm **Create** (và có thể bấm nút **TEST RUN** ngay bên cạnh để kiểm tra — thấy trả về mã `200 OK` và JSON `{ "ok": true, ... }` là hoạt động hoàn hảo!).

> 💡 **Tùy chọn nâng cao (Không cần cron-job.org):** Nếu muốn chạy ngay bên trong Supabase, ở cuối file `supabase/schema.sql` đã có sẵn đoạn lệnh mẫu `pg_cron` + `pg_net` để bạn bỏ chú thích và chạy trong SQL Editor.

---

## PHẦN 2: THIẾT LẬP TELEGRAM BOT & NHÚNG APP VÀO TELEGRAM

### Bước 2.1: Tạo Bot Telegram qua `@BotFather`
1. Mở ứng dụng Telegram, tìm kiếm tài khoản có dấu tích xanh **`@BotFather`** và bấm **Start**.
2. Gửi tin nhắn `/newbot`.
3. BotFather hỏi tên hiển thị của Bot (có thể đặt Tiếng Việt): ví dụ `Trợ Lý Tự Học Chuyên Tin`.
4. BotFather hỏi `username` của Bot (phải viết liền không dấu, kết thúc bằng chữ `bot`): ví dụ `tro_ly_tu_hoc_minh_duong_bot`.
5. BotFather sẽ trả về một đoạn tin nhắn chứa **HTTP API Token** (dạng `7123456789:AAHxxx...`). Hãy copy chuỗi này điền vào biến **`TELEGRAM_BOT_TOKEN`** trên Vercel.

---

### Bước 2.2: Tạo Nhóm Gia Đình & Cấp quyền Admin cho Bot
1. Trong Telegram, tạo một **Group mới** đặt tên tùy ý (ví dụ: `Đồng Hành Tự Học - Gia Đình`), thêm **Bố, Mẹ, Anh/Chị** và **em học sinh** vào nhóm.
2. Thêm **con Bot vừa tạo ở Bước 2.1** vào nhóm này (tìm theo `@username` của Bot).
3. **BẮT BUỘC — Cấp quyền Quản trị viên (Admin) cho Bot** để Bot gửi tin và nhận sự kiện khi cả nhà bấm nút tương tác trong nhóm:
   - Bấm vào tên Nhóm → chọn biểu tượng bút chì **Edit (Chỉnh sửa)** → chọn **Administrators** → **Add Admin** → chọn Bot → bấm **Save / Done**.
4. *(Khuyến nghị bổ sung)* Vào lại `@BotFather` → gửi `/setprivacy` → chọn Bot của bạn → chọn **Disable** (tắt Group Privacy) để Bot nhận được đầy đủ lệnh `/today`, `/app` trong nhóm.

---

### Bước 2.3: Lấy chính xác `TELEGRAM_FAMILY_CHAT_ID` (và ID riêng của Học sinh)

#### Cách 1: Lấy `TELEGRAM_FAMILY_CHAT_ID` (ID Nhóm gia đình, luôn có dấu trừ ở đầu, VD: `-1001234567890`)
1. Sau khi đã thêm Bot vào nhóm và cấp Admin, hãy nhắn vào nhóm gia đình một câu bất kỳ, ví dụ: `Xin chao bot`.
2. Mở trình duyệt web, dán đường dẫn sau (nhớ thay `<TOKEN>` bằng `TELEGRAM_BOT_TOKEN` của bạn):
   ```text
   https://api.telegram.org/bot<TOKEN>/getUpdates
   ```
3. Tìm trong đoạn chữ hiện ra phần `"chat":{"id": -100xxxxxxxxxx, "title":"Đồng Hành Tự Học..."}`.
4. Con số `-100xxxxxxxxxx` (nhớ lấy cả dấu trừ `-`) chính là **`TELEGRAM_FAMILY_CHAT_ID`**. Điền số này vào Vercel Environment Variables!

*(Mẹo khác: Bạn có thể thêm tạm bot `@userinfobot` hoặc `@RawDataBot` vào nhóm, nó sẽ nhắn ngay ra ID nhóm rồi bạn kick bot đó ra khỏi nhóm).*

#### Cách 2 (Tùy chọn): Lấy `STUDENT_TELEGRAM_USER_ID` để khóa nút bấm học sinh
Nếu bạn muốn **chỉ duy nhất tài khoản Telegram của em học sinh** mới bấm được nút *"▶️ Đã vào bàn học"* và *"✅ Xong 100% mục tiêu"* trong nhóm (tránh bố mẹ bấm nhầm):
1. Bảo em học sinh mở Telegram trên điện thoại của em, tìm **`@userinfobot`** và bấm **Start**.
2. Bot sẽ trả về dòng `Id: 123456789`.
3. Copy dãy số nguyên đó điền vào biến **`STUDENT_TELEGRAM_USER_ID`** trên Vercel (rồi **Redeploy** Vercel sau khi cập nhật đủ biến môi trường).

---

### Bước 2.4: Kích hoạt Webhook & Gắn nút "📅 Mở App Học Tập" chỉ bằng 1 cú click
Sau khi đã điền đủ biến môi trường trên Vercel và **Redeploy** thành công:

1. Mở trình duyệt web và truy cập đúng đường dẫn sau (thay tên miền Vercel và `CRON_SECRET` của bạn):
   ```text
   https://<DOMAIN_VERCEL_CUA_BAN>/api/telegram/setup?secret=<CRON_SECRET_CUA_BAN>
   ```
2. Nếu màn hình hiện JSON có `"ok": true` và cả `setWebhook`, `setChatMenuButton` đều `"ok": true` là **HOÀN TẤT!**
3. **Cách kiểm tra nút Menu đã hiện trên điện thoại chưa:**
   - Mở Telegram trên điện thoại → vào khung chat **nhắn riêng với Bot** (hoặc bấm vào tên Bot).
   - Ở góc trái dưới cùng (ngay cạnh ô gõ tin nhắn), bạn sẽ thấy nút màu xanh tên **`📅 Mở App Học Tập`**.
   - Bấm vào đó, toàn bộ Web App sẽ mở bung toàn màn hình ngay bên trong Telegram mà không cần thoát ra trình duyệt ngoài!
   - *(Ngoài ra, trong mọi tin nhắn thông báo ở nhóm gia đình cũng đều có sẵn nút **`📱 Mở App`** để cả nhà bấm mở trực tiếp).*

---

## PHẦN 3: HƯỚNG DẪN SỬ DỤNG DÀNH CHO HỌC SINH (EM TRAI/GÁI)

### 1. Mở App & Mở khóa Chế độ Học sinh
- Mở Telegram → vào Bot (bấm nút **`📅 Mở App Học Tập`**) hoặc bấm nút **`📱 Mở App`** trong nhóm gia đình.
- Mặc định App đang ở chế độ **Gia đình (Chỉ xem)** để bảo vệ dữ liệu.
- Để lập lịch hoặc xác nhận bài, em bấm nút **PIN / Mở khóa Học sinh** ở góc phải trên cùng → nhập mã **`STUDENT_PIN`**.
- Mã PIN sẽ được ghi nhớ trên máy của em (`localStorage`), những lần mở sau trong Telegram em không cần nhập lại.

### 2. Quy trình Đầu tuần (Chủ nhật tối hoặc sáng Thứ 2)
1. **Kiểm tra Kho Chuyên Đề (Tab `Chuyên đề`):**
   - Xem các chuyên đề hiện có (`Khớp cầu`, `TPLT mạnh + DAG`, `Dijkstra`, `Segment tree + Fenwick tree`...).
   - Bấm **`+ Thêm chuyên đề`** nếu tuần này học mảng thuật toán hoặc bộ đề mới, điền tên, link đề (VNOJ, Codeforces, Drive...) và tổng số bài `N`.
   - Ý nghĩa màu của lưới ô **`[1] [2] ... [N]`**:
     - 🟩 **Màu xanh lá:** Đã làm xong (bấm vào ô sẽ hiện ngày hoàn thành).
     - 🟨 **Màu vàng viền nét đứt:** Đang được xếp vào lịch học tuần này.
     - ⬜ **Màu xám:** Chưa làm.
2. **Lập Thời khóa biểu tuần mới (Tab `Lịch tuần`):**
   - Bấm nút **`Sao chép tuần trước`** → nhập lý do (VD: *"Lập kế hoạch học tuần mới bám sát lịch đội tuyển trường"*).
   - Hệ thống sẽ tự giữ nguyên các ca cố định (`NDU GIFTED SCHOOL`, `CÔ HẠNH`, `IELTS`, `exercise`...) và **tự động loại bỏ các bài đã làm xong** khỏi tuần mới. Nếu chuyên đề cũ đã hoàn thành 100%, hệ thống vẫn giữ khung giờ và nhắc em chọn chuyên đề mới.
   - Bấm vào từng ca tự học để gắn chuyên đề và **tick chọn đúng số thứ tự bài** dự kiến làm (VD: tick bài `#5`, `#6`).

### 3. Quy trình Điều chỉnh Lịch Đột xuất
- Khi cần **tạo mới** chuyên đề, thêm ca mới hoặc sao chép tuần mới, em thực hiện bình thường (không ghi vào Nhật ký chỉnh sửa).
- Khi cần **sửa giờ, đổi mục tiêu hoặc xóa ca** đã lên trong tuần, em bắt buộc phải nhập **Lý do chỉnh sửa** (tối thiểu 10 ký tự, có sẵn thẻ gợi ý nhanh). Ngay khi Lưu, Bot sẽ gửi thông báo **Nhật ký chỉnh sửa** vào nhóm Telegram gia đình.

### 4. Quy trình Học & Nghiệm thu Mỗi ngày (Ca 04:30 sáng & Ca tối)
1. **Trước giờ học 5 phút:** Bot nhắn tin nhắc vào nhóm gia đình kèm nút **`📱 Mở App để bắt đầu học`**.
   - Em bấm mở App → vào tab **`Học ngay`** → bấm **`▶️ Bắt đầu ngồi vào bàn`**. Hệ thống ghi nhận giờ vào bàn và tự động gửi thông báo **Nhật ký học tập** về nhóm gia đình.
2. **Hết giờ ca học:** Bot nhắn tin nhắc nghiệm thu kèm nút **`📝 Mở App để nghiệm thu ca học`**:
   - Em mở App → tick trực tiếp các bài đã xong (hoặc nhập số bài) → nếu chưa đạt mục tiêu, chọn nhóm lý do và ghi chú ngắn → bấm Xác nhận.
   - Kết quả nghiệm thu tự động tô xanh các bài trong Kho chuyên đề, gửi báo cáo **Nhật ký học tập** vào nhóm Telegram, và gợi ý **Auto-Rollover** để đẩy bài còn thiếu sang ca gần nhất cùng môn trong tuần.

---

## PHẦN 4: HƯỚNG DẪN SỬ DỤNG DÀNH CHO PHỤ HUYNH & GIA ĐÌNH

### 1. Cài đặt trên điện thoại Bố Mẹ & Bật Thông báo Nổi khi Khóa màn hình
- Cài ứng dụng **Telegram** trên điện thoại Bố Mẹ, tham gia vào nhóm gia đình ở Phần 2 và **Pin (Ghim)** nhóm lên đầu danh sách chat.
- **Cách đảm bảo tin nhắn hiện thông báo nổi kể cả khi không mở Telegram / đang khóa màn hình:**
  - Trong Telegram: vào nhóm gia đình → kiểm tra biểu tượng chuông ở chế độ **Unmute (Bật thông báo)** (không để Mute/Tắt tiếng).
  - Trên **iPhone (iOS):** Vào *Cài đặt (Settings) → Thông báo (Notifications) → Telegram* → Bật **Cho phép thông báo**, tích đủ cả **Màn hình khóa (Lock Screen)**, **Trung tâm thông báo** và **Biểu ngữ (Banners)** + bật **Âm thanh**.
  - Trên **Android (Samsung, Xiaomi, Oppo...):** Vào *Cài đặt → Ứng dụng → Telegram → Thông báo* → Bật thông báo nổi trên màn hình khóa; đồng thời vào mục **Pin (Battery)** chọn **Không hạn chế (Unrestricted)** để hệ thống không ngủ đông Telegram khi tắt màn hình.

### 2. Mở App xem Toàn cảnh (Chế độ Chỉ xem — Hoàn toàn an toàn)
- Bố mẹ chỉ cần bấm vào nút **`📱 Mở App`** dưới các tin nhắn của Bot (hoặc mở chat riêng với Bot và bấm **`📅 Mở App Học Tập`**). Trên PC có thể bấm nút **`☰`** ở góc trái trên cùng để ẩn thanh menu trái, xem trọn vẹn bảng lịch 7 ngày.
- App mặc định ở chế độ **👁️ Gia đình (Chỉ xem)**: toàn bộ nút Thêm / Sửa / Xóa đều bị khóa. Bố mẹ xem thoải mái 4 mục:
  - **Lịch tuần:** Xem toàn cảnh thời khóa biểu tuần, các ca chính khóa và các ca tự học.
  - **Học ngay:** Xem ca học đang diễn ra và đồng hồ đếm ngược.
  - **Chuyên đề:** Xem từng chuyên đề con đã giải được bao nhiêu phần trăm (`4/8`, `15/30`...) qua lưới ô màu.
  - **Nhật ký:** Gồm 2 phần rõ ràng: **Nhật ký chỉnh sửa** (các lần sửa lịch trong tuần kèm lý do) và **Nhật ký học tập** (báo cáo vào bàn + nghiệm thu từng ca, có bộ lọc theo môn và ca chưa đủ/bỏ lỡ).

### 3. Ý nghĩa các loại tin nhắn tự động từ Bot
*(Lưu ý: Bot chỉ đóng vai trò gửi thông báo minh bạch và cung cấp nút mở App; mọi thao tác bấm vào bàn/nghiệm thu đều thực hiện trực tiếp bên trong Web App để đảm bảo chính xác).*
1. **✏️ Nhật ký chỉnh sửa lịch trong tuần:** Gửi ngay khi con sửa/xóa/dời ca trong tuần, kèm rõ thay đổi và **lý do của con**.
2. **⏰ Nhắc vào bàn học (trước 5 phút) & 🏁 Nhắc nghiệm thu cuối ca:** Nhắc con đúng giờ học.
3. **📘 / 📝 Nhật ký học tập:** Báo ngay về nhóm mỗi khi con bấm *"Bắt đầu ngồi vào bàn"* (đúng giờ hay trễ bao nhiêu phút) và khi con gửi *"Báo cáo nghiệm thu"* cuối ca.
4. **📊 Báo cáo tổng kết cuối ngày lúc 22:35:** Tổng hợp tỷ lệ hoàn thành trong ngày, giờ vào bàn từng ca, các ca chưa xong/bỏ lỡ kèm lý do giải trình và số lần chỉnh sửa lịch trong ngày.

---

## PHẦN 5: XỬ LÝ SỰ CỐ THƯỜNG GẶP (TROUBLESHOOTING)

| Sự cố gặp phải | Nguyên nhân phổ biến | Cách khắc phục nhanh |
| :--- | :--- | :--- |
| **Bot không gửi tin nhắn nhắc lịch vào nhóm** | 1. Chưa cấu hình `cron-job.org` hoặc sai `CRON_SECRET`.<br>2. Bot chưa được cấp quyền **Admin** trong nhóm.<br>3. Sai `TELEGRAM_FAMILY_CHAT_ID` (thiếu dấu `-100`). | 1. Mở `cron-job.org` kiểm tra lịch sử chạy xem có trả về `200 OK` không, kiểm tra Header `Authorization: Bearer <CRON_SECRET>`.<br>2. Vào Cài đặt nhóm Telegram → Administrators → thêm Bot làm Admin.<br>3. Mở `https://<domain>/api/health` để kiểm tra trạng thái cấu hình và kết nối Supabase. |
| **Điện thoại khóa màn hình không thấy thông báo nổi của nhóm** | Nhóm bị Mute trong Telegram, hoặc điện thoại chặn thông báo màn hình khóa / tối ưu pin Telegram. | Bật Unmute nhóm trong Telegram, bật đủ quyền thông báo *Màn hình khóa + Biểu ngữ* trong Cài đặt điện thoại (Android cần tắt hạn chế pin cho Telegram). |
| **Bấm lệnh `/today` hoặc nút mở App không phản hồi** | 1. Chưa chạy link `/api/telegram/setup?secret=...` sau khi đổi domain.<br>2. `NEXT_PUBLIC_APP_URL` bị gõ sai hoặc thiếu `https://`. | 1. Kiểm tra `NEXT_PUBLIC_APP_URL` trên Vercel (đúng dạng `https://ten-app.vercel.app`, không có `/` ở cuối).<br>2. Truy cập lại `https://<domain>/api/telegram/setup?secret=<CRON_SECRET>` và thấy `"ok": true`. |
| **Thông báo nhắc sai giờ (lệch 7 tiếng)** | Trên `cron-job.org` chưa chọn đúng múi giờ, hoặc URL cron chạy nhầm lịch. | Lưu ý: Logic giờ trong code đã cố định theo `Asia/Ho_Chi_Minh` (UTC+7). Hãy đảm bảo `cron-job.org` chạy đều đặn **mỗi 5 phút** (`*/5 * * * *`), không phụ thuộc múi giờ trình duyệt. |
| **Quên mã `STUDENT_PIN` hoặc muốn đổi mã PIN mới** | Quên mật khẩu mở khóa chế độ Học sinh. | Vào **Vercel Dashboard → Project → Settings → Environment Variables** → tìm `STUDENT_PIN` → sửa thành mã mới → vào tab **Deployments → Redeploy** bản mới nhất. |
| **Mở App trên điện thoại báo lỗi thiếu Supabase** | Quên nhập 1 trong 3 khóa Supabase hoặc quên Redeploy sau khi nhập biến môi trường. | Kiểm tra đủ `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` trên Vercel và bấm **Redeploy**. |
