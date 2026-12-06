"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CalendarPlus, CheckCircle2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/contexts/ToastContext";
import type {
  MakeupSlotSuggestion,
  ScheduleSlotWithRelations,
} from "@/lib/types";

interface MakeupBannerProps {
  sourceSlot: ScheduleSlotWithRelations;
  suggestions: MakeupSlotSuggestion[];
  authHeaders: () => Record<string, string>;
  onScheduled: () => void;
}

export function MakeupBanner({
  sourceSlot,
  suggestions,
  authHeaders,
  onScheduled,
}: MakeupBannerProps) {
  const { toast } = useToast();
  const [creatingIdx, setCreatingIdx] = useState<number | null>(null);
  const [createdSlot, setCreatedSlot] = useState<MakeupSlotSuggestion | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  async function handleCreateMakeup(s: MakeupSlotSuggestion, idx: number) {
    setError(null);
    setCreatingIdx(idx);
    try {
      const contentLabel = sourceSlot.notes || sourceSlot.subject;
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          week_start_date: s.week_start_date,
          day_of_week: s.day_of_week,
          start_time: s.start_time,
          end_time: s.end_time,
          subject: sourceSlot.subject,
          slot_type: "study",
          topic_id: sourceSlot.topic_id ?? null,
          target_count: sourceSlot.target_count ?? 0,
          target_indices: sourceSlot.target_indices ?? [],
          notes: `Học bù: ${contentLabel}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể tạo lịch học bù");

      setCreatedSlot(s);
      toast.success(
        `Đã xếp lịch bù ${sourceSlot.subject} vào ${s.day_label} (${s.start_time}-${s.end_time}).`
      );
      onScheduled();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi xếp lịch bù");
    } finally {
      setCreatingIdx(null);
    }
  }

  if (createdSlot) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <div className="flex items-start gap-2 font-semibold">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            Đã thêm ca học bù <strong>{sourceSlot.subject}</strong> vào{" "}
            <strong>
              {createdSlot.day_label} ({createdSlot.start_time}-
              {createdSlot.end_time})
            </strong>
            .
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4">
      <div className="flex items-start gap-2">
        <CalendarPlus className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div className="space-y-1 text-sm">
          <p className="font-bold text-amber-950">
            📅 Chưa hoàn thành — Xếp lịch học bù
          </p>
          <p className="text-xs text-amber-900">
            {suggestions.length > 0
              ? `Hệ thống tìm thấy ${suggestions.length} khung giờ rảnh phù hợp để em bù ca ${sourceSlot.subject}:`
              : `Em hãy quay lại Lịch tuần để chọn một khung giờ rảnh phù hợp và xếp ca học bù cho ${sourceSlot.subject} nhé.`}
          </p>
        </div>
      </div>

      {suggestions.length > 0 && (
        <div className="space-y-2">
          {suggestions.map((s, idx) => (
            <div
              key={`${s.date}-${s.start_time}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-3 py-2"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <Clock className="h-3.5 w-3.5 text-amber-600" />
                <span>
                  {s.day_label} • {s.start_time} - {s.end_time}
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                className="h-7 px-2.5 text-xs"
                disabled={creatingIdx !== null}
                onClick={() => handleCreateMakeup(s, idx)}
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                {creatingIdx === idx ? "Đang tạo..." : "+ Tạo lịch bù"}
              </Button>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

      <div className="pt-1">
        <Button asChild size="sm" variant="outline" className="bg-white text-xs">
          <Link href="/">
            🗓️ Quay lại Lịch tuần để tự xếp lịch bù
          </Link>
        </Button>
      </div>
    </div>
  );
}
