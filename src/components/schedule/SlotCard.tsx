"use client";

import React from "react";
import Link from "next/link";
import {
  Clock,
  ExternalLink,
  Pencil,
  PlayCircle,
  Trash2,
} from "lucide-react";
import { PixelTag } from "@/components/layout/PixelOverlayBadge";
import { useTelegram } from "@/components/layout/TelegramProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useViewportLayout } from "@/contexts/ViewportLayoutContext";
import { SESSION_STATUS_LABELS, getSubjectStyle } from "@/lib/constants";
import type { ScheduleSlotWithRelations } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SlotCardProps {
  slot: ScheduleSlotWithRelations;
  isStudent: boolean;
  compact?: boolean;
  widthPx?: number;
  onEdit: (slot: ScheduleSlotWithRelations) => void;
  onDelete: (slot: ScheduleSlotWithRelations) => void;
}

export function SlotCard({
  slot,
  isStudent,
  compact = false,
  widthPx,
  onEdit,
  onDelete,
}: SlotCardProps) {
  const { openExternalUrl } = useTelegram();
  const { metrics } = useViewportLayout();
  const style = getSubjectStyle(slot.subject);
  const isStudy = slot.slot_type === "study";
  const statusInfo = slot.session_log
    ? SESSION_STATUS_LABELS[slot.session_log.status]
    : null;

  const cardWidth = widthPx ?? metrics.contentWidth;
  const minHeight = isStudy
    ? metrics.mobileStudyCardMinHeight
    : metrics.mobileFixedCardMinHeight;

  return (
    <div
      style={{
        width: `${cardWidth}px`,
        minHeight: `${minHeight}px`,
      }}
      className={cn(
        "relative rounded-2xl border border-slate-200 border-l-4 bg-white p-3 shadow-2xs transition-shadow hover:shadow-sm",
        style.borderClass,
        !isStudy && "bg-slate-50/75"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              {slot.start_time} - {slot.end_time}
            </span>
            <Badge className={style.badgeClass}>{slot.subject}</Badge>
            {!isStudy ? (
              <Badge className="border-slate-200 bg-slate-100 text-slate-500">
                Lịch cố định
              </Badge>
            ) : statusInfo ? (
              <Badge className={statusInfo.className}>{statusInfo.label}</Badge>
            ) : (
              <Badge className="border-blue-100 bg-blue-50 text-blue-600">
                Ca tự học
              </Badge>
            )}
          </div>

          {isStudy && slot.topic && (
            <p className="text-sm font-semibold text-slate-900">
              Chuyên đề: {slot.topic.title}
            </p>
          )}

          {isStudy && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              {slot.target_indices && slot.target_indices.length > 0 ? (
                <span>
                  Mục tiêu:{" "}
                  <strong className="text-slate-900">
                    {slot.target_indices.length} bài (
                    {slot.target_indices.map((i) => `#${i}`).join(", ")})
                  </strong>
                </span>
              ) : slot.target_count > 0 ? (
                <span>
                  Mục tiêu:{" "}
                  <strong className="text-slate-900">
                    {slot.target_count} bài
                  </strong>
                </span>
              ) : (
                <span className="text-amber-700">
                  Chưa gắn bài cụ thể (0 bài)
                </span>
              )}
            </div>
          )}

          {slot.notes && (
            <p className="text-xs text-slate-500 italic">{slot.notes}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <PixelTag label="Ca" width={cardWidth} height={minHeight} />
          {isStudent && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => onEdit(slot)}
                aria-label="Sửa ca"
              >
                <Pencil className="h-3.5 w-3.5 text-slate-600" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => onDelete(slot)}
                aria-label="Xóa ca"
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-600" />
              </Button>
            </>
          )}
        </div>
      </div>

      {isStudy && !compact && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">
          <Button asChild size="sm" variant="default" className="h-8 text-xs">
            <Link
              href={`/study-now?slotId=${slot.id}&date=${
                slot.slot_date ?? ""
              }`}
            >
              <PlayCircle className="h-3.5 w-3.5" />
              {slot.session_log?.status === "completed"
                ? "Xem nghiệm thu"
                : "Vào học / Nghiệm thu"}
            </Link>
          </Button>
          {slot.topic?.problem_url && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={() => openExternalUrl(slot.topic!.problem_url!)}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Mở đề bài
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
