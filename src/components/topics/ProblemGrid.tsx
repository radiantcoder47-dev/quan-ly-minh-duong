"use client";

import React, { useState } from "react";
import { CalendarClock, CheckCircle2, Circle } from "lucide-react";
import { PixelTag } from "@/components/layout/PixelOverlayBadge";
import { useViewportLayout } from "@/contexts/ViewportLayoutContext";
import type { ScheduledSlotReference } from "@/lib/types";
import { formatVNShortDate } from "@/lib/time";
import { cn } from "@/lib/utils";

interface ProblemGridProps {
  totalProblems: number;
  completedIndices: Record<string, string>;
  scheduledThisWeek?: Record<string, ScheduledSlotReference[]>;
  canEdit: boolean;
  onRequestToggle?: (problemNumber: number, currentlyDone: boolean) => void;
}

export function ProblemGrid({
  totalProblems,
  completedIndices,
  scheduledThisWeek = {},
  canEdit,
  onRequestToggle,
}: ProblemGridProps) {
  const { metrics } = useViewportLayout();
  const [selectedInfo, setSelectedInfo] = useState<{
    index: number;
    text: string;
    isDone: boolean;
  } | null>(null);

  const numbers = Array.from({ length: totalProblems }, (_, i) => i + 1);

  function handleCellClick(num: number) {
    const key = String(num);
    const doneDate = completedIndices[key];
    const scheduled = scheduledThisWeek[key];

    if (doneDate) {
      setSelectedInfo({
        index: num,
        text: `Bài #${num}: Đã hoàn thành ngày ${formatVNShortDate(doneDate)}`,
        isDone: true,
      });
      return;
    }

    if (scheduled && scheduled.length > 0) {
      const slotDesc = scheduled
        .map((s) => `${s.day_label} (${s.start_time}-${s.end_time})`)
        .join(", ");
      setSelectedInfo({
        index: num,
        text: `Bài #${num}: Đang có trong lịch tuần này — ${slotDesc}`,
        isDone: false,
      });
      return;
    }

    setSelectedInfo({
      index: num,
      text: `Bài #${num}: Chưa làm`,
      isDone: false,
    });
  }

  return (
    <div className="space-y-2">
      <div
        style={{
          gridTemplateColumns: `repeat(${metrics.problemCellsPerRow}, ${metrics.problemCellSize}px)`,
          gap: `${metrics.problemCellGap}px`,
        }}
        className="grid"
      >
        {numbers.map((num) => {
          const key = String(num);
          const doneDate = completedIndices[key];
          const scheduled = scheduledThisWeek[key];
          const isDone = Boolean(doneDate);
          const isScheduled =
            !isDone && Boolean(scheduled && scheduled.length > 0);

          const titleText = isDone
            ? `Bài #${num} - Hoàn thành: ${formatVNShortDate(doneDate)}`
            : isScheduled
            ? `Bài #${num} - Đang trong lịch: ${scheduled
                ?.map((s) => `${s.day_label} ${s.start_time}`)
                .join(", ")}`
            : `Bài #${num} - Chưa làm`;

          return (
            <button
              key={num}
              type="button"
              title={titleText}
              onClick={() => handleCellClick(num)}
              style={{
                width: `${metrics.problemCellSize}px`,
                height: `${metrics.problemCellSize}px`,
              }}
              className={cn(
                "flex items-center justify-center rounded-lg text-xs font-bold transition-all cursor-pointer select-none",
                isDone &&
                  "border border-emerald-500 bg-emerald-500 text-white shadow-2xs hover:bg-emerald-600",
                isScheduled &&
                  "border-2 border-dashed border-amber-500 bg-amber-50 text-amber-800 hover:bg-amber-100",
                !isDone &&
                  !isScheduled &&
                  "border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200",
                selectedInfo?.index === num &&
                  "ring-2 ring-blue-500 ring-offset-1"
              )}
            >
              {num}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded bg-emerald-500" /> Đã xong
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded border-2 border-dashed border-amber-500 bg-amber-50" />{" "}
            Lịch tuần này
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded border border-slate-300 bg-slate-100" />{" "}
            Chưa làm
          </span>
        </div>
        <PixelTag
          label="Ô bài"
          width={metrics.problemCellSize}
          height={metrics.problemCellSize}
        />
      </div>

      {selectedInfo && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/80 px-3 py-2 text-xs text-slate-800">
          <div className="flex items-center gap-1.5 font-medium">
            {selectedInfo.isDone ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : scheduledThisWeek[String(selectedInfo.index)]?.length ? (
              <CalendarClock className="h-4 w-4 shrink-0 text-amber-600" />
            ) : (
              <Circle className="h-4 w-4 shrink-0 text-slate-400" />
            )}
            <span>{selectedInfo.text}</span>
          </div>

          {canEdit && onRequestToggle && (
            <button
              type="button"
              onClick={() =>
                onRequestToggle(selectedInfo.index, selectedInfo.isDone)
              }
              className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 shadow-2xs hover:bg-blue-600 hover:text-white cursor-pointer"
            >
              {selectedInfo.isDone ? "Bỏ đánh dấu xong" : "Đánh dấu đã xong"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
