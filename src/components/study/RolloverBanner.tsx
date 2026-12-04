"use client";

import React, { useState } from "react";
import { ArrowRightCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import type { RolloverSuggestion } from "@/lib/types";

interface RolloverBannerProps {
  sourceSlotId: string;
  suggestion: RolloverSuggestion;
  authHeaders: () => Record<string, string>;
  onDone: () => void;
}

export function RolloverBanner({
  sourceSlotId,
  suggestion,
  authHeaders,
  onDone,
}: RolloverBannerProps) {
  const remainingText =
    suggestion.remaining_indices.length > 0
      ? suggestion.remaining_indices.map((i) => `#${i}`).join(", ")
      : `${suggestion.remaining_count} bài`;

  const [reason, setReason] = useState(
    `Dời ${remainingText} chưa xong sang ca ${suggestion.subject} ${suggestion.day_label} để làm bù`
  );
  const [loading, setLoading] = useState(false);
  const [rolledOver, setRolledOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRollover() {
    if (reason.trim().length < 10) {
      setError("Lý do dời bài tối thiểu 10 ký tự.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/schedule/rollover", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          source_slot_id: sourceSlotId,
          target_slot_id: suggestion.target_slot_id,
          problem_indices: suggestion.remaining_indices,
          remaining_count: suggestion.remaining_count,
          edit_reason: reason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể dời bài nợ");
      setRolledOver(true);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi dời bài");
    } finally {
      setLoading(false);
    }
  }

  if (rolledOver) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
        <div className="flex items-center gap-2 font-bold">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          Đã dời bài nợ ({remainingText}) sang {suggestion.day_label} (
          {suggestion.start_time}-{suggestion.end_time}) và báo cáo vào nhóm
          Telegram!
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4">
      <div className="flex items-start gap-2">
        <ArrowRightCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div className="space-y-1 text-sm">
          <p className="font-bold text-amber-950">
            Gợi ý Auto-Rollover: Dời bài nợ sang ca kế tiếp
          </p>
          <p className="text-xs text-amber-900">
            Còn thiếu <strong>{remainingText}</strong>. Hệ thống tìm thấy ca{" "}
            <strong>{suggestion.subject}</strong> gần nhất vào{" "}
            <strong>
              {suggestion.day_label} ({suggestion.start_time}-
              {suggestion.end_time})
            </strong>
            .
          </p>
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-amber-900">
          Lý do dời lịch (ghi vào Nhật ký minh bạch):
        </label>
        <Textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="min-h-[64px] bg-white text-xs"
        />
      </div>

      {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

      <Button
        type="button"
        variant="default"
        size="sm"
        disabled={loading}
        onClick={handleRollover}
      >
        <ArrowRightCircle className="h-4 w-4" />
        {loading
          ? "Đang dời lịch..."
          : `Đẩy ${remainingText} sang ${suggestion.day_label}`}
      </Button>
    </div>
  );
}
