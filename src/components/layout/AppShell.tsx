"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  Eye,
  GraduationCap,
  History,
  Lock,
  Menu,
  Monitor,
  PlayCircle,
  Ruler,
  Smartphone,
  Sparkles,
  Unlock,
} from "lucide-react";
import { PinUnlockModal } from "@/components/layout/PinUnlockModal";
import {
  PixelTag,
  PixelViewportHud,
} from "@/components/layout/PixelOverlayBadge";
import { useTelegram } from "@/components/layout/TelegramProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useViewportLayout } from "@/contexts/ViewportLayoutContext";
import type { LayoutModePreference } from "@/lib/layout-metrics";
import { formatVNDayLabel, getVNNow } from "@/lib/time";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Lịch tuần", icon: CalendarDays },
  { href: "/study-now", label: "Học ngay", icon: PlayCircle },
  { href: "/topics", label: "Chuyên đề", icon: BookOpen },
  { href: "/audit", label: "Nhật ký", icon: History },
];

function ModeSwitcher({ compact = false }: { compact?: boolean }) {
  const {
    modePreference,
    setModePreference,
    showPixelInspector,
    setShowPixelInspector,
  } = useViewportLayout();

  const options: Array<{
    key: LayoutModePreference;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: "auto", label: "Tự động", shortLabel: "Auto", icon: Sparkles },
    { key: "pc", label: "PC", shortLabel: "PC", icon: Monitor },
    { key: "mobile", label: "Điện thoại", shortLabel: "ĐT", icon: Smartphone },
  ];

  return (
    <div className="flex items-center gap-1">
      <div
        role="group"
        aria-label="Chế độ giao diện"
        className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5"
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          const active = modePreference === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setModePreference(opt.key)}
              title={`Chế độ ${opt.label}`}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                active
                  ? "bg-white text-blue-700 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {!compact && <span>{opt.label}</span>}
              {compact && opt.key !== "auto" && <span>{opt.shortLabel}</span>}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => setShowPixelInspector((prev) => !prev)}
        title="Bật/tắt thước đo kích thước pixel thực từ trình duyệt"
        className={cn(
          "inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold transition-colors cursor-pointer",
          showPixelInspector
            ? "border-fuchsia-500 bg-fuchsia-600 text-white shadow-xs"
            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
        )}
      >
        <Ruler className="h-3.5 w-3.5" />
        {!compact && <span>px</span>}
      </button>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isStudent, lock } = useAuth();
  const { isInTelegram } = useTelegram();
  const { metrics, sidebarOpen, toggleSidebar, showPixelInspector } =
    useViewportLayout();
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const vnNow = getVNNow();

  const isPc = metrics.activeMode === "pc";

  if (isPc) {
    const activeTitle =
      NAV_ITEMS.find((i) =>
        i.href === "/" ? pathname === "/" : pathname.startsWith(i.href)
      )?.label ?? "Quản lý tự học";

    return (
      <div
        style={{
          width: `${metrics.shellWidth}px`,
          height: `${metrics.shellHeight}px`,
        }}
        className="flex flex-col overflow-hidden bg-slate-50"
      >
        {/* TOP BAR TOÀN CHIỀU NGANG KIỂU YOUTUBE (Có nút Hamburger bật/tắt Menu trái) */}
        <header
          style={{
            width: `${metrics.shellWidth}px`,
            height: `${metrics.topBarHeight}px`,
          }}
          className={cn(
            "relative flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4",
            showPixelInspector &&
              "outline-1 outline-dashed outline-fuchsia-500"
          )}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={
                sidebarOpen
                  ? "Thu gọn thanh menu bên trái"
                  : "Mở thanh menu bên trái"
              }
              title={
                sidebarOpen
                  ? "Thu gọn menu trái để mở rộng bảng lịch cả tuần"
                  : "Mở thanh menu bên trái"
              }
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-xs font-extrabold text-white shadow-xs">
                TIN
              </span>
              <span className="text-sm font-bold text-slate-900">
                Tự Học Chuyên Tin
              </span>
              <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {activeTitle}
              </span>
            </div>

            <PixelTag
              label="TopBar"
              width={metrics.shellWidth}
              height={metrics.topBarHeight}
            />
          </div>

          <div className="flex items-center gap-3">
            <ModeSwitcher />

            {isStudent ? (
              <div className="flex items-center gap-2">
                <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>Học sinh</span>
                </Badge>
                <Button variant="outline" size="sm" onClick={lock}>
                  <Lock className="h-3.5 w-3.5" />
                  <span>Khóa</span>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Badge className="border-slate-200 bg-slate-100 text-slate-700">
                  <Eye className="h-3.5 w-3.5" />
                  <span>Gia đình (Chỉ xem)</span>
                </Badge>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setPinModalOpen(true)}
                >
                  <Unlock className="h-3.5 w-3.5" />
                  <span>Mở khóa Học sinh</span>
                </Button>
              </div>
            )}
          </div>
        </header>

        {/* PHẦN DƯỚI TOP BAR: SIDEBAR TRÁI (BẬT/TẮT) + WORKSPACE */}
        <div
          style={{
            width: `${metrics.shellWidth}px`,
            height: `${metrics.mainAreaHeight}px`,
          }}
          className="flex overflow-hidden"
        >
          {metrics.sidebarOpen && metrics.sidebarWidth > 0 && (
            <aside
              style={{
                width: `${metrics.sidebarWidth}px`,
                height: `${metrics.sidebarHeight}px`,
              }}
              className={cn(
                "relative flex shrink-0 flex-col justify-between border-r border-slate-200 bg-white px-3 py-3",
                showPixelInspector &&
                  "outline-1 outline-dashed outline-fuchsia-500"
              )}
            >
              <div className="space-y-3">
                <nav aria-label="Điều hướng PC" className="space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(item.href);

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        style={{
                          width: `${metrics.sidebarItemWidth}px`,
                          height: `${metrics.sidebarItemHeight}px`,
                        }}
                        className={cn(
                          "flex items-center gap-3.5 rounded-xl px-3 text-sm font-medium transition-colors",
                          active
                            ? "bg-slate-100 font-bold text-slate-900"
                            : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-5 w-5 shrink-0",
                            active ? "text-blue-600" : "text-slate-500"
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>

                <div className="border-t border-slate-200 pt-3">
                  <p className="px-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Trạng thái
                  </p>
                  <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                    <p className="font-bold text-slate-800">
                      {formatVNDayLabel(vnNow.dateStr)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {isStudent
                        ? "Đang mở khóa Học sinh"
                        : "Gia đình (Chỉ xem)"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                <span className="text-[11px] text-slate-400">
                  Múi giờ UTC+7
                </span>
                <PixelTag
                  label="Menu"
                  width={metrics.sidebarWidth}
                  height={metrics.sidebarHeight}
                />
              </div>
            </aside>
          )}

          <main
            style={{
              width: `${metrics.mainAreaWidth}px`,
              height: `${metrics.mainAreaHeight}px`,
              padding: `${metrics.contentPaddingX}px`,
            }}
            className="overflow-y-auto"
          >
            <div style={{ width: `${metrics.contentWidth}px` }}>{children}</div>
          </main>
        </div>

        <PinUnlockModal open={pinModalOpen} onOpenChange={setPinModalOpen} />
        <PixelViewportHud />
      </div>
    );
  }

  // CHẾ ĐỘ ĐIỆN THOẠI / TELEGRAM MINI APP (Hoặc giả lập khung điện thoại trên PC)
  const mobileShell = (
    <div
      style={{
        width: `${metrics.shellWidth}px`,
        height: `${metrics.shellHeight}px`,
      }}
      className={cn(
        "relative flex flex-col overflow-hidden bg-slate-50",
        metrics.isSimulatedMobileOnPc &&
          "rounded-[28px] border-4 border-slate-800 shadow-2xl"
      )}
    >
      <header
        style={{
          width: `${metrics.shellWidth}px`,
          height: `${metrics.topBarHeight}px`,
        }}
        className={cn(
          "relative flex shrink-0 items-center justify-between gap-1.5 border-b border-slate-200 bg-white/95 px-3 backdrop-blur",
          showPixelInspector && "outline-1 outline-dashed outline-fuchsia-500"
        )}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-xs font-extrabold text-white">
            TIN
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-xs font-bold text-slate-900">
              Tự Học Tin
            </h1>
            <p className="truncate text-[10px] font-medium text-slate-500">
              {formatVNDayLabel(vnNow.dateStr)}
              {isInTelegram ? " • TG" : ""}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <ModeSwitcher compact />
          {isStudent ? (
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2 text-xs"
              onClick={lock}
              title="Đang ở chế độ Học sinh — bấm để khóa"
            >
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
            </Button>
          ) : (
            <Button
              variant="default"
              size="sm"
              className="h-8 px-2.5 text-xs"
              onClick={() => setPinModalOpen(true)}
            >
              <Unlock className="h-3.5 w-3.5" />
              <span>PIN</span>
            </Button>
          )}
        </div>

        <PixelTag
          label="Top"
          width={metrics.shellWidth}
          height={metrics.topBarHeight}
          className="absolute right-1 -bottom-2.5 z-20"
        />
      </header>

      <main
        style={{
          width: `${metrics.shellWidth}px`,
          paddingLeft: `${metrics.contentPaddingX}px`,
          paddingRight: `${metrics.contentPaddingX}px`,
        }}
        className="flex-1 overflow-y-auto py-3"
      >
        <div style={{ width: `${metrics.contentWidth}px` }}>{children}</div>
      </main>

      <nav
        aria-label="Điều hướng chính"
        style={{
          width: `${metrics.shellWidth}px`,
          height: `${metrics.bottomNavHeight}px`,
        }}
        className={cn(
          "pb-safe relative flex shrink-0 items-center justify-around border-t border-slate-200 bg-white/95 px-2 backdrop-blur",
          showPixelInspector && "outline-1 outline-dashed outline-fuchsia-500"
        )}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                width: `${metrics.bottomNavItemWidth}px`,
                height: `${metrics.bottomNavItemHeight}px`,
              }}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors",
                active
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5",
                  active ? "text-blue-600" : "text-slate-400"
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <PixelTag
          label="Nav"
          width={metrics.shellWidth}
          height={metrics.bottomNavHeight}
          className="absolute right-1 -top-2.5 z-20"
        />
      </nav>

      <PinUnlockModal open={pinModalOpen} onOpenChange={setPinModalOpen} />
      <PixelViewportHud />
    </div>
  );

  if (metrics.isSimulatedMobileOnPc) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-slate-200/90 p-2">
        {mobileShell}
      </div>
    );
  }

  return mobileShell;
}
