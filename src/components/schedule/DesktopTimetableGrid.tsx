"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Clock,
  ExternalLink,
  Pencil,
  PlayCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { PixelTag } from "@/components/layout/PixelOverlayBadge";
import { useTelegram } from "@/components/layout/TelegramProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useViewportLayout } from "@/contexts/ViewportLayoutContext";
import {
  formatStudyWhat,
  isTopicTrackedSlot,
} from "@/lib/study-helpers";
import {
  DAY_LABELS,
  SESSION_STATUS_LABELS,
  getSubjectStyle,
} from "@/lib/constants";
import {
  TIMETABLE_END_MINUTE,
  TIMETABLE_START_MINUTE,
  computeTimetableBlockRect,
} from "@/lib/layout-metrics";
import { formatVNDayMonth, getDateForWeekDay, getVNNow } from "@/lib/time";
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

const HOUR_TICKS = Array.from({ length: 18 }, (_, idx) => {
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
  const { openExternalUrl } = useTelegram();
  const blockWidth = metrics.dayColWidth - 8;

  const [detailSlot, setDetailSlot] =
    useState<ScheduleSlotWithRelations | null>(null);
  const [vnNowMinutes, setVnNowMinutes] = useState<number>(
    () => getVNNow().totalMinutes
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setVnNowMinutes(getVNNow().totalMinutes);
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const showCurrentTimeLine =
    vnNowMinutes >= TIMETABLE_START_MINUTE &&
    vnNowMinutes <= TIMETABLE_END_MINUTE;
  const currentTimeTopPx = Math.round(
    ((vnNowMinutes - TIMETABLE_START_MINUTE) * metrics.hourRowHeight) / 60
  );
  const currentTimeHHMM = `${String(Math.floor(vnNowMinutes / 60)).padStart(
    2,
    "0"
  )}:${String(vnNowMinutes % 60).padStart(2, "0")}`;

  return (
    <div
      style={{ width: `${metrics.contentWidth}px` }}
      className="relative overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500">
          Bảng thời khóa biểu theo tỷ lệ giờ thực (04:30 → 21:30) • Bấm vào ca
          để xem chi tiết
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
                {HOUR_TICKS.slice(0, 17).map((tick) => (
                  <div
                    key={tick.label}
                    style={{
                      top: `${tick.idx * metrics.hourRowHeight}px`,
                      height: `${metrics.hourRowHeight}px`,
                    }}
                    className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-slate-200/70"
                  />
                ))}

                {/* Đường chỉ giờ hiện tại (UTC+7) trên cột hôm nay */}
                {isToday && showCurrentTimeLine && (
                  <div
                    style={{ top: `${currentTimeTopPx}px` }}
                    className="pointer-events-none absolute left-0 right-0 z-30 flex items-center"
                  >
                    <span className="-ml-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                    <div className="h-[2px] flex-1 bg-rose-500" />
                    <span className="mr-1 rounded bg-rose-500 px-1 py-0.2 font-mono text-[9px] font-bold text-white">
                      {currentTimeHHMM}
                    </span>
                  </div>
                )}

                {/* Các khối ca học */}
                {daySlots.map((slot) => {
                  const rect = computeTimetableBlockRect(
                    slot.start_time,
                    slot.end_time,
                    metrics.hourRowHeight
                  );
                  const style = getSubjectStyle(slot.subject);
                  const isStudy = slot.slot_type === "study";
                  const topicTracked = isTopicTrackedSlot(slot);
                  const studyWhat = formatStudyWhat(slot, slot.topic);
                  const primaryContent = studyWhat ?? slot.notes;
                  const secondaryNote = studyWhat && slot.notes ? slot.notes : null;
                  const statusInfo = slot.session_log
                    ? SESSION_STATUS_LABELS[slot.session_log.status]
                    : null;
                  const isVeryCompact = rect.heightPx < 56;
                  const showSecondaryNote = Boolean(secondaryNote) && rect.heightPx >= 76;

                  return (
                    <div
                      key={slot.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setDetailSlot(slot)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setDetailSlot(slot);
                        }
                      }}
                      style={{
                        top: `${rect.topPx}px`,
                        left: "4px",
                        width: `${blockWidth}px`,
                        height: `${rect.heightPx}px`,
                      }}
                      className={cn(
                        "group absolute z-10 flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 border-l-4 p-1.5 shadow-2xs transition-shadow hover:z-20 hover:shadow-md cursor-pointer text-left",
                        style.borderClass,
                        isStudy ? "bg-white" : "bg-slate-100/90"
                      )}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-mono text-[10px] font-bold text-slate-600">
                            {slot.start_time}-{slot.end_time}
                          </span>
                          <div className="flex items-center gap-0.5">
                            {isVeryCompact && isStudy && (
                              <Link
                                href={`/study-now?slotId=${slot.id}&date=${
                                  slot.slot_date ?? ""
                                }`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-0.5 rounded bg-blue-50 px-1 py-0.5 text-[9px] font-bold text-blue-600 hover:bg-blue-100"
                              >
                                <PlayCircle className="h-2.5 w-2.5" />
                                Học
                              </Link>
                            )}
                            {isStudent && (
                              <div className="hidden items-center gap-0.5 group-hover:flex">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onEdit(slot);
                                  }}
                                  className="rounded p-0.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600 cursor-pointer"
                                  aria-label="Sửa ca"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDelete(slot);
                                  }}
                                  className="rounded p-0.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                  aria-label="Xóa ca"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                          </div>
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
                          {isStudy && statusInfo && !isVeryCompact && (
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

                        {isStudy && primaryContent && (
                          <p
                            className={cn(
                              "truncate text-[10.5px] leading-tight",
                              studyWhat
                                ? "font-semibold text-slate-900"
                                : "font-medium text-slate-700"
                            )}
                          >
                            {primaryContent}
                          </p>
                        )}

                        {showSecondaryNote && secondaryNote && (
                          <p className="truncate text-[9.5px] italic leading-tight text-slate-500">
                            {secondaryNote}
                          </p>
                        )}
                      </div>

                      {!isVeryCompact && (
                        <div className="flex items-center justify-between gap-1 pt-0.5">
                          {isStudy ? (
                            <Link
                              href={`/study-now?slotId=${slot.id}&date=${
                                slot.slot_date ?? ""
                              }`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:underline"
                            >
                              <PlayCircle className="h-3 w-3 shrink-0" />
                              <span className="truncate">
                                {slot.session_log?.status === "completed"
                                  ? "Xem nghiệm thu"
                                  : "Học / Nghiệm thu"}
                              </span>
                            </Link>
                          ) : rect.heightPx >= 72 ? (
                            <span className="text-[10px] text-slate-400">
                              Cố định
                            </span>
                          ) : (
                            <span />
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

      {/* Popup xem nhanh chi tiết ca học */}
      <Dialog
        open={Boolean(detailSlot)}
        onOpenChange={(open) => !open && setDetailSlot(null)}
      >
        <DialogContent>
          {detailSlot && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-1.5 pb-1">
                  <Badge className={getSubjectStyle(detailSlot.subject).badgeClass}>
                    {detailSlot.subject}
                  </Badge>
                  <Badge className="border-slate-200 bg-slate-100 text-slate-700">
                    {detailSlot.slot_type === "fixed"
                      ? "Lịch cố định (Đi học)"
                      : isTopicTrackedSlot(detailSlot)
                      ? "Tự học (Theo chuyên đề)"
                      : "Tự học (Theo ghi chú)"}
                  </Badge>
                  {detailSlot.session_log && (
                    <Badge
                      className={
                        SESSION_STATUS_LABELS[detailSlot.session_log.status]
                          ?.className
                      }
                    >
                      {
                        SESSION_STATUS_LABELS[detailSlot.session_log.status]
                          ?.label
                      }
                    </Badge>
                  )}
                </div>
                <DialogTitle>
                  {formatStudyWhat(detailSlot, detailSlot.topic) ??
                    detailSlot.notes ??
                    detailSlot.subject}
                </DialogTitle>
                <DialogDescription className="flex items-center gap-1.5 pt-0.5">
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {DAY_LABELS[detailSlot.day_of_week]} •{" "}
                    {detailSlot.start_time} - {detailSlot.end_time}
                  </span>
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 text-xs text-slate-700">
                {detailSlot.slot_type === "study" &&
                  (isTopicTrackedSlot(detailSlot) ? (
                    <div className="rounded-xl bg-slate-50 p-3">
                      <span className="font-semibold">Mục tiêu: </span>
                      {detailSlot.target_indices?.length > 0 ? (
                        <strong>
                          {detailSlot.target_indices.length} bài (
                          {detailSlot.target_indices
                            .map((i) => `#${i}`)
                            .join(", ")}
                          )
                        </strong>
                      ) : (
                        <strong>{detailSlot.target_count} bài</strong>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-indigo-50/70 p-3 text-indigo-950">
                      <span className="font-semibold">Chế độ: </span>
                      Tự học theo ghi chú (bấm giờ & xác nhận hoàn thành cuối ca)
                    </div>
                  ))}

                {detailSlot.notes && (
                  <p className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 italic text-slate-600">
                    {detailSlot.notes}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {detailSlot.slot_type === "study" && (
                      <Button asChild size="sm">
                        <Link
                          href={`/study-now?slotId=${detailSlot.id}&date=${
                            detailSlot.slot_date ?? ""
                          }`}
                          onClick={() => setDetailSlot(null)}
                        >
                          <PlayCircle className="h-4 w-4" />
                          Vào học / Nghiệm thu
                        </Link>
                      </Button>
                    )}
                    {detailSlot.topic?.problem_url && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          openExternalUrl(detailSlot.topic!.problem_url!)
                        }
                      >
                        <ExternalLink className="h-4 w-4" />
                        Mở đề bài
                      </Button>
                    )}
                  </div>

                  {isStudent && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const target = detailSlot;
                          setDetailSlot(null);
                          onEdit(target);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Sửa
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          const target = detailSlot;
                          setDetailSlot(null);
                          onDelete(target);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
