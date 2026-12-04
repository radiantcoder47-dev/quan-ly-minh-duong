# KẾ HOẠCH THIẾT KẾ GIAO DIỆN 2 CHẾ ĐỘ (PC & ĐIỆN THOẠI) VỚI HỆ THỐNG ĐO PIXEL TỪ TRÌNH DUYỆT

## 1. Xác nhận hiện trạng & Mục tiêu
- **Hiện trạng:** Giao diện hiện nay mới có **1 bố cục duy nhất** (Mobile-first căn giữa `max-w-5xl` với Bottom Navigation ở dưới đáy cho cả PC lẫn điện thoại).
- **Mục tiêu nâng cấp:**
  1. Tách giao diện thành **2 chế độ chuyên biệt**: **PC (Desktop Workspace)** và **Điện thoại / Telegram Mini App**.
  2. Mọi object giao diện chính đều nhận kích thước **`width × height` tính bằng pixel (`px`) chính xác từ kích thước trình duyệt đo được theo thời gian thực** (`window.visualViewport` / `window.innerWidth` & `window.innerHeight`).

---

## 2. Engine Đo & Tính Pixel Thời gian thực (`ViewportLayoutEngine`)

### 2.1. Cơ chế đo trực tiếp từ trình duyệt
- Xây dựng hàm tính toán thuần [src/lib/layout-metrics.ts](src/lib/layout-metrics.ts) và provider [src/contexts/ViewportLayoutContext.tsx](src/contexts/ViewportLayoutContext.tsx).
- Ở phía client:
  - Đọc `vw = Math.round(window.visualViewport?.width ?? window.innerWidth)` và `vh = Math.round(window.visualViewport?.height ?? window.innerHeight)`.
  - Lắng nghe `resize`, `visualViewport.resize`, `orientationchange`, gom nhịp qua `requestAnimationFrame` để cập nhật mượt ở 60fps.
  - Trước khi mount trên client (`isMounted === false`), dùng thông số mặc định an toàn để không gây lỗi Hydration Mismatch của Next.js.
- Gắn các CSS variables (`--app-vw`, `--app-vh`, `--sidebar-w`, `--topbar-h`, ...) và truyền object `metrics` (toàn bộ là số nguyên `px`) xuống từng component để áp trực tiếp qua `style={{ width: `${...}px`, height: `${...}px` }}`.

### 2.2. Bộ chuyển 3 chế độ trên Top Bar (lưu `localStorage`)
1. **`Tự động` (`auto` — mặc định):** `vw >= 1024px` (và không nằm trong Telegram Mini App hẹp) → dùng **Chế độ PC**; `vw < 1024px` → dùng **Chế độ Điện thoại**.
2. **`PC` (`pc`):** Ép hiển thị bố cục Desktop Workspace.
3. **`Điện thoại` (`mobile`):**
   - Trên điện thoại thật: bung kín `vw × vh` đo được.
   - Khi đang mở **trên màn hình PC** mà chọn chế độ **Điện thoại**: tự động co khung ứng dụng về khung điện thoại căn giữa kích thước `min(vw - 32, 412)px × (vh - 24)px`, giúp bạn kiểm tra giao diện điện thoại ngay trên máy tính mà không cần mở DevTools `F12`.

### 2.3. Công cụ Kiểm chứng Pixel (`📐 px` Pixel Inspector — Bật/Tắt)
- Thêm 1 nút nhỏ **`📐 px`** trên thanh Top Bar (mặc định tắt).
- Khi bật:
  - Hiện thanh HUD góc màn hình ghi rõ: `Viewport thật: <vw> × <vh> px • Chế độ: PC / Điện thoại`.
  - Hiện nhãn `W × H px` (kèm viền nét đứt mảnh) trên từng object chính (Sidebar, TopBar, Cột ngày, Khối ca học, Thẻ chuyên đề, Ô bài tập `[1..N]`, Cột Học ngay, Cột Minh bạch) để kiểm chứng mọi phép đo pixel ngay trên trình duyệt.

---

## 3. Bảng Công thức Kích thước Pixel cho từng Object

### 3.1. Chế độ PC (Desktop Workspace — `vw >= 1024px`)

```mermaid
flowchart LR
  subgraph PC["PC Viewport (vw × vh px)"]
    SB["Left Sidebar\nW: clamp(220, round(vw*0.16), 260) px\nH: vh px"]
    subgraph RIGHT["Right Area (vw - sidebarW) × vh px"]
      TB["Top Bar\nW: mainW px | H: 60 px"]
      MAIN["Main Workspace\nW: mainW px | H: vh - 60 px\n(padding 20px -> contentW = mainW - 40)"]
    end
  end
```

| Object trên PC | Công thức tính Pixel từ `(vw, vh)` | Ví dụ ở `1440 × 820 px` |
| :--- | :--- | :--- |
| **Left Sidebar** | `W = clamp(220, round(vw * 0.16), 260)`, `H = vh` | `230 × 820 px` |
| **Nút menu trong Sidebar** | `W = sidebarW - 24`, `H = 46` | `206 × 46 px` |
| **Bottom Navigation** | Ẩn hoàn toàn trên PC | `0 × 0 px` |
| **Top Bar** | `W = vw - sidebarW`, `H = 60` | `1210 × 60 px` |
| **Main Workspace** | `W = vw - sidebarW`, `H = vh - 60`, `contentW = mainW - 40` | `1210 × 760 px` (`contentW = 1170 px`) |
| **Lịch tuần (`/`) — Trục giờ `04:30–22:30`** | `timeAxisW = 64`, `hourH = clamp(48, round((vh - 220) / 10), 64)`, tổng cao `18 * hourH` | `64 × 1080 px` (`hourH = 60px`) |
| **Lịch tuần (`/`) — Cột ngày `T2 → CN`** | `dayColW = max(142, floor((contentW - 64 - 48) / 7))` | `151 × 1080 px` / cột |
| **Lịch tuần (`/`) — Khối ca học** | `W = dayColW - 8`, `top = round((startMin - 270) * hourH / 60)`, `H = max(44, round(durationMin * hourH / 60))` | Ca `04:30–06:00` (90p): `143 × 90 px`<br>Ca `19:00–22:30` (210p): `143 × 210 px` |
| **Học ngay (`/study-now`) — Split Pane** | Trái: `W = floor((contentW - 20) * 0.46)`, Phải: `W = contentW - leftW - 20`, Đồng hồ: `H = clamp(76, round(vh * 0.10), 96)` | Trái `529 px`, Phải `621 px`, Đồng hồ `82 px` |
| **Kho Chuyên đề (`/topics`) — Thẻ Topic** | `cols = contentW >= 1120 ? 3 : 2`, `topicCardW = floor((contentW - (cols - 1) * 16) / cols)` | `379 px` / thẻ (3 cột) |
| **Kho Chuyên đề (`/topics`) — Ô `[1..N]`** | `cellsPerRow = topicCardW >= 420 ? 10 : 8`, `cellSize = floor((topicCardW - 34 - (cellsPerRow - 1) * 6) / cellsPerRow)` | `38 × 38 px` (ô vuông chính xác) |
| **Minh bạch (`/audit`) — 3 Thẻ KPI** | `W = floor((contentW - 32) / 3)`, `H = 92` | `379 × 92 px` |
| **Minh bạch (`/audit`) — 2 Bảng song song** | Trái (`Sửa kế hoạch`) & Phải (`Nhật ký ca`): `W = floor((contentW - 20) / 2)`, `H = max(360, vh - 270)` | `575 × 550 px` mỗi bảng |
| **Modal / Dialog** | `W = min(560, vw - 48)`, `maxH = round(vh * 0.88)` | `560 × max 722 px` |

---

### 3.2. Chế độ Điện thoại / Telegram Mini App (`vw < 1024px` hoặc ép Mobile)

```mermaid
flowchart TD
  TB["Sticky Top Bar\nW: shellW px | H: 56 px"] --> MAIN["Scrollable Content\nW: shellW px | minH: shellH - 120 px\n(padding ngang 12px -> contentW = shellW - 24)"]
  MAIN --> BN["Sticky Bottom Navigation\nW: shellW px | H: 64 px\n4 nút: floor((shellW - 24)/4) × 50 px"]
```

| Object trên Điện thoại | Công thức tính Pixel từ `(shellW, shellH)` | Ví dụ ở `390 × 844 px` |
| :--- | :--- | :--- |
| **Khung Shell Mobile** | Máy thật: `shellW = vw`, `shellH = vh`<br>Giả lập trên PC: `shellW = min(vw - 32, 412)`, `shellH = vh - 24` | `390 × 844 px` |
| **Sticky Top Bar** | `W = shellW`, `H = 56` | `390 × 56 px` |
| **Vùng nội dung chính** | `W = shellW`, `contentW = shellW - 24` | `contentW = 366 px` |
| **Sticky Bottom Navigation** | `W = shellW`, `H = 64`; 4 nút mỗi nút `W = floor((shellW - 24) / 4)`, `H = 50` | `91 × 50 px` / nút |
| **Lịch tuần (`/`) — 7 nút ngày (`T2..CN`)** | `W = floor((contentW - 30) / 7)`, `H = clamp(58, round(shellH * 0.075), 68)` | `48 × 63 px` / nút |
| **Lịch tuần (`/`) — Thẻ ca học** | `W = contentW`, `minH = 104` (ca `study`) / `72` (ca `fixed`) | `366 × ≥104 px` |
| **Học ngay (`/study-now`) — 1 cột dọc** | `W = contentW`, đồng hồ `H = 72`, nút bài `W = floor((contentW - 48) / 3)`, `H = 46`, nút chính `H = 50` | Nút bài `106 × 46 px` |
| **Kho Chuyên đề (`/topics`) — Thẻ & Ô `[1..N]`** | 1 cột `W = contentW`, `cellsPerRow = contentW >= 350 ? 7 : 6`, `cellSize = floor((contentW - 34 - (cellsPerRow - 1) * 6) / cellsPerRow)` | Ô vuông `42 × 42 px` (`>= 38 × 38 px`) |
| **Minh bạch (`/audit`) — KPI & Tabs** | KPI: `W = floor((contentW - 16) / 3)`, `H = 84`; Tabs & Card: `W = contentW` | KPI `116 × 84 px` |
| **Modal / Dialog** | `W = min(shellW - 20, 400)`, `maxH = round(shellH * 0.88)` | `370 × max 743 px` |

---

## 4. Danh sách File Tạo mới & Chỉnh sửa

### Tạo mới
1. `UI_DUAL_MODE_PIXEL_PLAN.md` — File kế hoạch tại thư mục gốc dự án.
2. `src/lib/layout-metrics.ts` — Hàm thuần `computeLayoutMetrics(vw, vh, preferredMode)` tính kích thước pixel cho mọi object ở cả 2 chế độ.
3. `src/contexts/ViewportLayoutContext.tsx` — Context đo kích thước trình duyệt real-time (`visualViewport` / `innerWidth` & `innerHeight`), quản lý chế độ (`auto | pc | mobile`) và bật/tắt `Pixel Inspector`.
4. `src/components/layout/PixelOverlayBadge.tsx` — Nhãn hiển thị kích thước thực `W × H px` và HUD tổng quan khi bật `📐 px`.
5. `src/components/schedule/DesktopTimetableGrid.tsx` — Bảng thời khóa biểu 7 cột (`T2 → CN`) kèm trục giờ `04:30 – 22:30` tính tọa độ và chiều cao từng ca theo pixel dành riêng cho chế độ PC.

### Cập nhật
1. `src/app/layout.tsx` — Bọc toàn ứng dụng trong `ViewportLayoutProvider`.
2. `src/components/layout/AppShell.tsx` — Tách 2 layout (PC: Left Sidebar + TopBar + Workspace; Điện thoại: Mobile Frame + TopBar + Bottom Nav), thêm nút chuyển chế độ `Tự động / PC / ĐT` và nút `📐 px`.
3. `src/components/ui/dialog.tsx` — Áp `modalWidth` và `modalMaxHeight` (px) theo chế độ đang chạy.
4. `src/components/schedule/WeeklyPlanner.tsx` & `SlotCard.tsx` — Tích hợp `DesktopTimetableGrid` trên PC (kèm nút đổi dạng cột thẻ), giữ dải 7 ngày pixel trên Mobile.
5. `src/components/study/StudyNowView.tsx` & `CheckinForm.tsx` — PC chia Split-Pane 2 cột; Mobile xếp 1 cột dọc.
6. `src/app/topics/page.tsx`, `TopicCard.tsx`, `ProblemGrid.tsx` — PC chia lưới 2–3 cột; Mobile 1 cột; ô bài tập `[1..N]` vuông chính xác theo pixel.
7. `src/app/audit/page.tsx` — PC hiện 2 cột song song (`Sửa kế hoạch` | `Nhật ký ca`); Mobile hiện 2 Tab.

---

## 5. Kế hoạch Kiểm thử & Xác minh
1. Unit test `computeLayoutMetrics` với 6 độ phân giải thực tế: PC (`1920×1080`, `1440×820`, `1024×768`) và Mobile (`390×844`, `360×740`, `768×1024`) + chế độ giả lập Mobile trên PC.
2. Chạy `npx tsc --noEmit` và `npm run build` đạt `0` lỗi.
3. Mở `http://localhost:3000` kiểm tra chuyển qua lại **PC ↔ Điện thoại**, bật nút **`📐 px`** để kiểm chứng kích thước pixel hiển thị trên mọi object ở cả 4 trang.
