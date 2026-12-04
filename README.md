# 📚 HỆ THỐNG QUẢN LÝ & GIÁM SÁT TỰ HỌC HỌC SINH CHUYÊN TIN

> 👉 **BẮT ĐẦU TẠI ĐÂY:** Nếu bạn là người cài đặt hệ thống hoặc phụ huynh/học sinh sử dụng lần đầu, hãy mở ngay tài liệu hướng dẫn chi tiết từng bước:
>
> ### 🔗 **[HƯỚNG DẪN CÀI ĐẶT VÀ SỬ DỤNG CHI TIẾT (TỪ SỐ 0 ĐẾN ONLINE)](./HUONG_DAN_CAI_DAT_VA_SU_DUNG.md)**
>
> *(Xem thêm kiến trúc kỹ thuật tại [plan/01_IMPLEMENTATION_PLAN.md](./plan/01_IMPLEMENTATION_PLAN.md) và thiết kế giao diện 2 chế độ tại [plan/02_UI_DUAL_MODE_PIXEL_PLAN.md](./plan/02_UI_DUAL_MODE_PIXEL_PLAN.md))*

---

## Giới thiệu nhanh

Hệ thống kết hợp **Web App (Next.js + Telegram Mini App)** và **Telegram Bot** giúp gia đình và học sinh chuyên Tin đồng hành theo nguyên tắc:

> **Học sinh tự chủ lập kế hoạch – Gia đình giám sát minh bạch qua thông báo tự động.**

### Các tính năng nổi bật
- **Chế độ Gia đình (Mặc định - Chỉ xem):** Bố mẹ mở App trực tiếp trong Telegram xem Thời khóa biểu tuần, Kho chuyên đề `[1..N]`, Nhật ký học tập và Lịch sử chỉnh sửa mà không cần đăng nhập và không lo bấm nhầm làm hỏng lịch của con.
- **Chế độ Học sinh (Mở khóa bằng `STUDENT_PIN`):** Học sinh tự lên lịch, quản lý chuyên đề, sao chép lịch tuần trước, dời bài nợ (`Auto-Rollover`), và **bắt buộc nhập lý do** mỗi khi thay đổi kế hoạch.
- **4 Luồng thông báo tự động về nhóm Telegram gia đình (UTC+7):**
  1. Báo động ngay lập tức khi học sinh thêm/sửa/xóa lịch (kèm lý do).
  2. Nhắc vào bàn học trước `5 phút` (có nút 1 chạm **`▶️ Đã vào bàn học`**).
  3. Nhắc nghiệm thu cuối ca (có nút **`✅ Xong 100% mục tiêu`** hoặc mở form báo cáo chi tiết).
  4. Tổng kết cuối ngày lúc **`22:35`** kèm tỷ lệ hoàn thành, lý do giải trình và nút **`👏 Khen ngợi`** / **`👀 Đã xem`** cho bố mẹ.

---

## Tech Stack (100% Hạ tầng Miễn phí)
- **Framework:** Next.js 15 (App Router, TypeScript), Tailwind CSS, Shadcn/UI, Lucide Icons
- **Database:** Supabase (PostgreSQL) — file [`supabase/schema.sql`](./supabase/schema.sql) & [`supabase/seed.sql`](./supabase/seed.sql)
- **Scheduler / Cron:** Endpoint `/api/cron/tick` tương thích `cron-job.org` (1–5 phút/lần) và Supabase `pg_cron`
- **Tích hợp Telegram:** Webhook + Inline Keyboard + Menu Button mở thẳng Mini App
