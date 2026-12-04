import { timeToMinutes } from "@/lib/time";

export type LayoutModePreference = "auto" | "pc" | "mobile";
export type ActiveLayoutMode = "pc" | "mobile";

export interface LayoutMetrics {
  viewportWidth: number;
  viewportHeight: number;
  preference: LayoutModePreference;
  activeMode: ActiveLayoutMode;
  isSimulatedMobileOnPc: boolean;
  sidebarOpen: boolean;

  // Khung chính
  shellWidth: number;
  shellHeight: number;
  sidebarWidth: number;
  sidebarHeight: number;
  sidebarItemWidth: number;
  sidebarItemHeight: number;
  topBarHeight: number;
  bottomNavHeight: number;
  bottomNavItemWidth: number;
  bottomNavItemHeight: number;
  mainAreaWidth: number;
  mainAreaHeight: number;
  contentPaddingX: number;
  contentWidth: number;

  // Lịch tuần PC (7 cột + trục giờ)
  timeAxisWidth: number;
  timetableGap: number;
  dayColWidth: number;
  hourRowHeight: number;
  timetableTotalHeight: number;
  timetableInnerWidth: number;

  // Lịch tuần Mobile (7 nút ngày + thẻ)
  dayPillWidth: number;
  dayPillHeight: number;
  mobileStudyCardMinHeight: number;
  mobileFixedCardMinHeight: number;

  // Học ngay
  studyGap: number;
  studyLeftPaneWidth: number;
  studyRightPaneWidth: number;
  countdownHeight: number;
  checkinButtonCols: number;
  checkinButtonWidth: number;
  checkinButtonHeight: number;

  // Kho chuyên đề & lưới ô [1..N]
  topicCols: number;
  topicGap: number;
  topicCardWidth: number;
  problemCellsPerRow: number;
  problemCellGap: number;
  problemCellSize: number;

  // Nhật ký
  kpiCardWidth: number;
  kpiCardHeight: number;
  auditColWidth: number;
  auditPanelHeight: number;

  // Modal / Dialog
  modalWidth: number;
  modalMaxHeight: number;
}

function clamp(min: number, val: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function computeLayoutMetrics(
  vw: number,
  vh: number,
  preference: LayoutModePreference = "auto",
  isInTelegram = false,
  sidebarOpen = true
): LayoutMetrics {
  const safeVw = Math.max(320, Math.round(Number.isFinite(vw) ? vw : 390));
  const safeVh = Math.max(480, Math.round(Number.isFinite(vh) ? vh : 844));

  const activeMode: ActiveLayoutMode =
    preference === "pc" ||
    (preference === "auto" && !isInTelegram && safeVw >= 1024)
      ? "pc"
      : "mobile";

  const isSimulatedMobileOnPc =
    activeMode === "mobile" && safeVw >= 768 && !isInTelegram;

  if (activeMode === "pc") {
    const shellWidth = safeVw;
    const shellHeight = safeVh;
    const topBarHeight = 60;
    const sidebarWidth = sidebarOpen
      ? clamp(220, Math.round(safeVw * 0.16), 260)
      : 0;
    const sidebarHeight = sidebarOpen
      ? Math.max(400, safeVh - topBarHeight)
      : 0;
    const sidebarItemWidth = sidebarOpen ? sidebarWidth - 24 : 0;
    const sidebarItemHeight = 46;
    const bottomNavHeight = 0;
    const bottomNavItemWidth = 0;
    const bottomNavItemHeight = 0;

    const mainAreaWidth = Math.max(600, safeVw - sidebarWidth);
    const mainAreaHeight = Math.max(400, safeVh - topBarHeight);
    const contentPaddingX = 20;
    const contentWidth = Math.max(560, mainAreaWidth - contentPaddingX * 2);

    const timeAxisWidth = 64;
    const timetableGap = 8;
    const dayColWidth = Math.max(
      142,
      Math.floor((contentWidth - timeAxisWidth - 6 * timetableGap) / 7)
    );
    const hourRowHeight = clamp(48, Math.round((safeVh - 220) / 10), 64);
    const timetableTotalHeight = 18 * hourRowHeight; // 04:30 -> 22:30 (18 giờ)
    const timetableInnerWidth =
      timeAxisWidth + 7 * dayColWidth + 6 * timetableGap;

    const studyGap = 20;
    const studyLeftPaneWidth = Math.floor((contentWidth - studyGap) * 0.46);
    const studyRightPaneWidth = contentWidth - studyLeftPaneWidth - studyGap;
    const countdownHeight = clamp(76, Math.round(safeVh * 0.1), 96);
    const checkinButtonCols = 4;
    const checkinButtonWidth = Math.max(
      72,
      Math.floor((studyRightPaneWidth - 36 - 3 * 8) / checkinButtonCols)
    );
    const checkinButtonHeight = 46;

    const topicCols = contentWidth >= 1120 ? 3 : 2;
    const topicGap = 16;
    const topicCardWidth = Math.floor(
      (contentWidth - (topicCols - 1) * topicGap) / topicCols
    );
    const problemCellsPerRow = topicCardWidth >= 420 ? 10 : 8;
    const problemCellGap = 6;
    const problemCellSize = Math.max(
      28,
      Math.floor(
        (topicCardWidth - 34 - (problemCellsPerRow - 1) * problemCellGap) /
          problemCellsPerRow
      )
    );

    const kpiCardWidth = Math.floor((contentWidth - 32) / 3);
    const kpiCardHeight = 92;
    const auditColWidth = Math.floor((contentWidth - 20) / 2);
    const auditPanelHeight = Math.max(360, safeVh - 270);

    const modalWidth = Math.min(560, safeVw - 48);
    const modalMaxHeight = Math.round(safeVh * 0.88);

    return {
      viewportWidth: safeVw,
      viewportHeight: safeVh,
      preference,
      activeMode,
      isSimulatedMobileOnPc: false,
      sidebarOpen,
      shellWidth,
      shellHeight,
      sidebarWidth,
      sidebarHeight,
      sidebarItemWidth,
      sidebarItemHeight,
      topBarHeight,
      bottomNavHeight,
      bottomNavItemWidth,
      bottomNavItemHeight,
      mainAreaWidth,
      mainAreaHeight,
      contentPaddingX,
      contentWidth,
      timeAxisWidth,
      timetableGap,
      dayColWidth,
      hourRowHeight,
      timetableTotalHeight,
      timetableInnerWidth,
      dayPillWidth: Math.floor((contentWidth - 6 * 8) / 7),
      dayPillHeight: 56,
      mobileStudyCardMinHeight: 96,
      mobileFixedCardMinHeight: 68,
      studyGap,
      studyLeftPaneWidth,
      studyRightPaneWidth,
      countdownHeight,
      checkinButtonCols,
      checkinButtonWidth,
      checkinButtonHeight,
      topicCols,
      topicGap,
      topicCardWidth,
      problemCellsPerRow,
      problemCellGap,
      problemCellSize,
      kpiCardWidth,
      kpiCardHeight,
      auditColWidth,
      auditPanelHeight,
      modalWidth,
      modalMaxHeight,
    };
  }

  // Chế độ Điện thoại / Telegram Mini App
  const shellWidth = isSimulatedMobileOnPc
    ? Math.min(safeVw - 32, 412)
    : safeVw;
  const shellHeight = isSimulatedMobileOnPc
    ? Math.max(640, safeVh - 24)
    : safeVh;

  const topBarHeight = 56;
  const bottomNavHeight = 64;
  const bottomNavItemWidth = Math.floor((shellWidth - 24) / 4);
  const bottomNavItemHeight = 50;

  const mainAreaWidth = shellWidth;
  const mainAreaHeight = Math.max(
    320,
    shellHeight - topBarHeight - bottomNavHeight
  );
  const contentPaddingX = 12;
  const contentWidth = Math.max(296, shellWidth - contentPaddingX * 2);

  const dayPillWidth = Math.floor((contentWidth - 6 * 5) / 7);
  const dayPillHeight = clamp(58, Math.round(shellHeight * 0.075), 68);
  const mobileStudyCardMinHeight = 104;
  const mobileFixedCardMinHeight = 72;

  const studyGap = 16;
  const studyLeftPaneWidth = contentWidth;
  const studyRightPaneWidth = contentWidth;
  const countdownHeight = 72;
  const checkinButtonCols = 3;
  const checkinButtonWidth = Math.max(
    76,
    Math.floor((contentWidth - 34 - 2 * 8) / checkinButtonCols)
  );
  const checkinButtonHeight = 46;

  const topicCols = 1;
  const topicGap = 12;
  const topicCardWidth = contentWidth;
  const problemCellsPerRow = contentWidth >= 350 ? 7 : 6;
  const problemCellGap = 6;
  const problemCellSize = Math.max(
    36,
    Math.floor(
      (contentWidth - 34 - (problemCellsPerRow - 1) * problemCellGap) /
        problemCellsPerRow
    )
  );

  const kpiCardWidth = Math.floor((contentWidth - 16) / 3);
  const kpiCardHeight = 84;
  const auditColWidth = contentWidth;
  const auditPanelHeight = Math.max(320, shellHeight - 280);

  const modalWidth = Math.min(shellWidth - 20, 400);
  const modalMaxHeight = Math.round(shellHeight * 0.88);

  return {
    viewportWidth: safeVw,
    viewportHeight: safeVh,
    preference,
    activeMode,
    isSimulatedMobileOnPc,
    sidebarOpen: false,
    shellWidth,
    shellHeight,
    sidebarWidth: 0,
    sidebarHeight: 0,
    sidebarItemWidth: 0,
    sidebarItemHeight: 0,
    topBarHeight,
    bottomNavHeight,
    bottomNavItemWidth,
    bottomNavItemHeight,
    mainAreaWidth,
    mainAreaHeight,
    contentPaddingX,
    contentWidth,
    timeAxisWidth: 52,
    timetableGap: 6,
    dayColWidth: 142,
    hourRowHeight: 48,
    timetableTotalHeight: 18 * 48,
    timetableInnerWidth: 52 + 7 * 142 + 6 * 6,
    dayPillWidth,
    dayPillHeight,
    mobileStudyCardMinHeight,
    mobileFixedCardMinHeight,
    studyGap,
    studyLeftPaneWidth,
    studyRightPaneWidth,
    countdownHeight,
    checkinButtonCols,
    checkinButtonWidth,
    checkinButtonHeight,
    topicCols,
    topicGap,
    topicCardWidth,
    problemCellsPerRow,
    problemCellGap,
    problemCellSize,
    kpiCardWidth,
    kpiCardHeight,
    auditColWidth,
    auditPanelHeight,
    modalWidth,
    modalMaxHeight,
  };
}

export const TIMETABLE_START_MINUTE = 4 * 60 + 30; // 04:30 = 270
export const TIMETABLE_END_MINUTE = 22 * 60 + 30; // 22:30 = 1350

/**
 * Tính vị trí topPx và chiều cao heightPx chính xác theo tỷ lệ phút -> pixel
 * trên bảng thời khóa biểu PC từ 04:30 đến 22:30.
 */
export function computeTimetableBlockRect(
  startTime: string,
  endTime: string,
  hourRowHeight: number
): { topPx: number; heightPx: number } {
  const startMin = clamp(
    TIMETABLE_START_MINUTE,
    timeToMinutes(startTime),
    TIMETABLE_END_MINUTE - 15
  );
  const endMin = clamp(
    startMin + 15,
    timeToMinutes(endTime),
    TIMETABLE_END_MINUTE
  );

  const topPx = Math.round(
    ((startMin - TIMETABLE_START_MINUTE) * hourRowHeight) / 60
  );
  const rawHeight = Math.round(((endMin - startMin) * hourRowHeight) / 60);
  const heightPx = Math.max(44, rawHeight);

  return { topPx, heightPx };
}
