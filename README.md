# 📚 HỆ THỐNG QUẢN LÝ & GIÁM SÁT TỰ HỌC HỌC SINH CHUYÊN TIN

> 👉 **BẮT ĐẦU TẠI ĐÂY:** Nếu bạn là người cài đặt hệ thống hoặc phụ huynh/học sinh sử dụng lần đầu, hãy mở ngay tài liệu hướng dẫn chi tiết từng bước:
>
> ### 🔗 **[HƯỚNG DẪN CÀI ĐẶT VÀ SỬ DỤNG CHI TIẾT (TỪ SỐ 0 ĐẾN ONLINE)](./HUONG_DAN_CAI_DAT_VA_SU_DUNG.md)**
>
> *(Xem thêm kiến trúc kỹ thuật tại [plan/01_IMPLEMENTATION_PLAN.md](./plan/01_IMPLEMENTATION_PLAN.md) và thiết kế giao diện 2 chế độ tại [plan/02_UI_DUAL_MODE_PIXEL_PLAN.md](./plan/02_UI_DUAL_MODE_PIXEL_PLAN.md))*

---

## Giới thiệu nhanh.

Hệ thống kết hợp **Web App (Next.js + Telegram Mini App)** và **Telegram Bot** giúp gia đình và học sinh chuyên Tin đồng hành theo nguyên tắc:

> **Học sinh tự chủ lập kế hoạch – Gia đình giám sát minh bạch qua thông báo tự động.**

### Các tính năng nổi bật
- **2 chế độ giao diện tách biệt (PC & Điện thoại/Telegram):** Trên PC có thanh menu trái bật/tắt kiểu YouTube + bảng lịch 7 cột theo trục giờ `04:30 – 21:30` kèm vạch chỉ giờ hiện tại; trên điện thoại tối ưu thao tác một chạm.
- **Chế độ Gia đình (Mặc định - Chỉ xem):** Bố mẹ mở App trực tiếp trong Telegram xem Thời khóa biểu tuần, Kho chuyên đề `[1..N]` và **Nhật ký** mà không cần đăng nhập và không lo bấm nhầm.
- **Chế độ Học sinh (Mở khóa bằng `STUDENT_PIN`):** Học sinh tự lên lịch, sao chép lịch tuần trước, dời bài nợ (`Auto-Rollover`), bắt đầu vào bàn và nghiệm thu cuối ca. Tạo lịch mới không ghi log; mọi chỉnh sửa lịch trong tuần đều lưu vào **Nhật ký chỉnh sửa** kèm lý do.
- **Telegram Bot chỉ dùng để thông báo minh bạch về nhóm gia đình (UTC+7):**
  1. Thông báo **Nhật ký chỉnh sửa** ngay khi học sinh sửa/xóa/dời ca trong tuần (kèm lý do).
  2. Thông báo **Nhắc vào bàn học** trước `5 phút` (kèm link mở thẳng Web App).
  3. Thông báo **Nhắc nghiệm thu cuối ca** & **Nhật ký học tập** ngay khi học sinh bấm vào bàn hoặc báo cáo kết quả.
  4. Tổng kết cuối ngày lúc **`21:35`** kèm tỷ lệ hoàn thành và lý do giải trình.

---

## Tech Stack (100% Hạ tầng Miễn phí)
- **Framework:** Next.js 15 (App Router, TypeScript), Tailwind CSS, Shadcn/UI, Lucide Icons
- **Database:** Supabase (PostgreSQL) — file [`supabase/schema.sql`](./supabase/schema.sql) & [`supabase/seed.sql`](./supabase/seed.sql)
- **Scheduler / Cron:** Endpoint `/api/cron/tick` tương thích `cron-job.org` (1–5 phút/lần) và Supabase `pg_cron`
- **Tích hợp Telegram:** Webhook + Inline Keyboard + Menu Button mở thẳng Mini App
