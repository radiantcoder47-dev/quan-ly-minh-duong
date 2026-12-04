"use client";

import React from "react";
import Link from "next/link";
import { Pencil, PlayCircle, Plus, Trash2 } from "lucide-react";
import { PixelTag } from "@/components/layout/PixelOverlayBadge";
import { Badge } from "@/components/ui/badge";
import { useViewportLayout } from "@/contexts/ViewportLayoutContext";
import {
  DAY_LABELS,
  SESSION_STATUS_LABELS,
  getSubjectStyle,
} from "@/lib/constants";
import { computeTimetableBlockRect } from "@/lib/layout-metrics";
import { formatVNDayMonth, getDateForWeekDay } from "@/lib/time";
import type { ScheduleSlotWithRelations } from "@/lib/types";
import { cn } from "@/lib/utils";

interface DesktopTimetableGridProps {
  weekStartDate: string;
  todayDate: string;
  slotsByDay: Record<number, ScheduleSlotWithRelations[]>;
  isStudent: boolean;
  onAddForDay: (dayOfWeek: number) => void;
  onEdit: (slot: ScheduleSlotWithRelations) => void;
  onDelete: (slot: ScheduleSlotWithRelations) => void;
}

const HOUR_TICKS = Array.from({ length: 19 }, (_, idx) => {
  // 04:30 .. 22:30 mỗi 1 giờ
  const totalMin = 4 * 60 + 30 + idx * 60;
  const h = String(Math.floor(totalMin / 60)).padStart(2, "0");
  const m = String(totalMin % 60).padStart(2, "0");
  return { idx, label: `${h}:${m}` };
});

export function DesktopTimetableGrid({
  weekStartDate,
  todayDate,
  slotsByDay,
  isStudent,
  onAddForDay,
  onEdit,
  onDelete,
}: DesktopTimetableGridProps) {
  const { metrics, showPixelInspector } = useViewportLayout();
  const blockWidth = metrics.dayColWidth - 8;

  return (
    <div
      style={{ width: `${metrics.contentWidth}px` }}
      className="relative overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500">
          Bảng thời khóa biểu theo tỷ lệ giờ thực (04:30 → 22:30)
        </span>
        <PixelTag
          label="Timetable"
          width={metrics.timetableInnerWidth}
          height={metrics.timetableTotalHeight}
        />
      </div>

      <div style={{ width: `${metrics.timetableInnerWidth}px` }}>
        {/* Header 7 ngày */}
        <div
          style={{ gap: `${metrics.timetableGap}px` }}
          className="mb-2 flex items-center"
        >
          <div
            style={{ width: `${metrics.timeAxisWidth}px` }}
            className="shrink-0 text-center text-[11px] font-bold text-slate-400"
          >
            Giờ
          </div>
          {[2, 3, 4, 5, 6, 7, 8].map((day) => {
            const dateStr = getDateForWeekDay(weekStartDate, day);
            const isToday = dateStr === todayDate;
            return (
              <div
                key={day}
                style={{ width: `${metrics.dayColWidth}px`, height: "42px" }}
                className={cn(
                  "flex shrink-0 items-center justify-between rounded-xl border px-2.5",
                  isToday
                    ? "border-blue-500 bg-blue-50 text-blue-900"
                    : "border-slate-200 bg-slate-50 text-slate-800"
                )}
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold">
                    {DAY_LABELS[day]}
                  </div>
                  <div className="text-[10px] font-medium text-slate-500">
                    {formatVNDayMonth(dateStr)}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <PixelTag label={`C${day}`} width={metrics.dayColWidth} />
                  {isStudent && (
                    <button
                      type="button"
                      onClick={() => onAddForDay(day)}
                      title={`Thêm ca ${DAY_LABELS[day]}`}
                      className="rounded-lg p-1 text-blue-600 hover:bg-blue-100 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Lưới giờ + 7 cột */}
        <div
          style={{
            gap: `${metrics.timetableGap}px`,
            height: `${metrics.timetableTotalHeight}px`,
          }}
          className="relative flex"
        >
          {/* Cột trục giờ bên trái */}
          <div
            style={{
              width: `${metrics.timeAxisWidth}px`,
              height: `${metrics.timetableTotalHeight}px`,
            }}
            className="relative shrink-0 border-r border-slate-100"
          >
            {HOUR_TICKS.map((tick) => (
              <div
                key={tick.label}
                style={{ top: `${tick.idx * metrics.hourRowHeight}px` }}
                className="absolute left-0 right-2 -translate-y-2 text-right font-mono text-[10px] font-semibold text-slate-400"
              >
                {tick.label}
              </div>
            ))}
          </div>

          {/* 7 cột ngày */}
          {[2, 3, 4, 5, 6, 7, 8].map((day) => {
            const dateStr = getDateForWeekDay(weekStartDate, day);
            const isToday = dateStr === todayDate;
            const daySlots = slotsByDay[day] ?? [];

            return (
              <div
                key={day}
                style={{
                  width: `${metrics.dayColWidth}px`,
                  height: `${metrics.timetableTotalHeight}px`,
                }}
                className={cn(
                  "relative shrink-0 rounded-xl border border-slate-100",
                  isToday ? "bg-blue-50/30" : "bg-slate-50/40",
                  showPixelInspector &&
                    "outline-1 outline-dashed outline-fuchsia-300"
                )}
              >
                {/* Đường kẻ ngang mỗi giờ */}
                {HOUR_TICKS.slice(0, 18).map((tick) => (
                  <div
                    key={tick.label}
                    style={{
                      top: `${tick.idx * metrics.hourRowHeight}px`,
                      height: `${metrics.hourRowHeight}px`,
                    }}
                    className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-slate-200/70"
                  />
                ))}

                {/* Các khối ca học */}
                {daySlots.map((slot) => {
                  const rect = computeTimetableBlockRect(
                    slot.start_time,
                    slot.end_time,
                    metrics.hourRowHeight
                  );
                  const style = getSubjectStyle(slot.subject);
                  const isStudy = slot.slot_type === "study";
                  const statusInfo = slot.session_log
                    ? SESSION_STATUS_LABELS[slot.session_log.status]
                    : null;
                  const isCompactHeight = rect.heightPx < 78;

                  return (
                    <div
                      key={slot.id}
                      style={{
                        top: `${rect.topPx}px`,
                        left: "4px",
                        width: `${blockWidth}px`,
                        height: `${rect.heightPx}px`,
                      }}
                      className={cn(
                        "group absolute z-10 flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 border-l-4 p-1.5 shadow-2xs transition-shadow hover:z-20 hover:shadow-md",
                        style.borderClass,
                        isStudy ? "bg-white" : "bg-slate-100/90"
                      )}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-mono text-[10px] font-bold text-slate-600">
                            {slot.start_time}-{slot.end_time}
                          </span>
                          {isStudent && (
                            <div className="hidden items-center gap-0.5 group-hover:flex">
                              <button
                                type="button"
                                onClick={() => onEdit(slot)}
                                className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600 cursor-pointer"
                                aria-label="Sửa ca"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDelete(slot)}
                                className="rounded p-0.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                aria-label="Xóa ca"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          <Badge
                            className={cn(
                              style.badgeClass,
                              "px-1.5 py-0 text-[10px]"
                            )}
                          >
                            {slot.subject}
                          </Badge>
                          {isStudy && statusInfo && !isCompactHeight && (
                            <Badge
                              className={cn(
                                statusInfo.className,
                                "px-1.5 py-0 text-[9px]"
                              )}
                            >
                              {statusInfo.label}
                            </Badge>
                          )}
                        </div>

                        {!isCompactHeight && isStudy && slot.topic && (
                          <p className="line-clamp-2 text-[11px] font-semibold leading-tight text-slate-800">
                            {slot.topic.title}
                          </p>
                        )}
                      </div>

                      {!isCompactHeight && (
                        <div className="flex items-center justify-between gap-1 pt-0.5">
                          {isStudy ? (
                            <Link
                              href={`/study-now?slotId=${slot.id}&date=${
                                slot.slot_date ?? ""
                              }`}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:underline"
                            >
                              <PlayCircle className="h-3 w-3" />
                              <span>Học / Nghiệm thu</span>
                            </Link>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              Cố định
                            </span>
                          )}

                          {showPixelInspector && (
                            <span className="font-mono text-[9px] font-bold text-fuchsia-600">
                              {blockWidth}×{rect.heightPx}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
