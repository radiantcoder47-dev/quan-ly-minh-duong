"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Check, CheckCircle2 } from "lucide-react";
import { PixelTag } from "@/components/layout/PixelOverlayBadge";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useViewportLayout } from "@/contexts/ViewportLayoutContext";
import { EXCUSE_CATEGORIES } from "@/lib/constants";
import type {
  RolloverSuggestion,
  ScheduleSlotWithRelations,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface CheckinFormProps {
  slot: ScheduleSlotWithRelations;
  dateStr: string;
  isStudent: boolean;
  authHeaders: () => Record<string, string>;
  onCheckedIn: (suggestion: RolloverSuggestion | null) => Promise<void>;
}

export function CheckinForm({
  slot,
  dateStr,
  isStudent,
  authHeaders,
  onCheckedIn,
}: CheckinFormProps) {
  const { metrics } = useViewportLayout();
  const hasExplicitIndices = (slot.target_indices ?? []).length > 0;
  const initialChecked = slot.session_log?.completed_problem_indices ?? [];

  const [selectedIndices, setSelectedIndices] =
    useState<number[]>(initialChecked);
  const [manualCount, setManualCount] = useState<string>(
    String(slot.session_log?.actual_completed_count ?? slot.target_count ?? 0)
  );
  const [excuseCategory, setExcuseCategory] = useState<string>(
    slot.session_log?.excuse_category ?? EXCUSE_CATEGORIES[0]
  );
  const [excuseNote, setExcuseNote] = useState<string>(
    slot.session_log?.excuse_note ?? ""
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedIndices(slot.session_log?.completed_problem_indices ?? []);
    setManualCount(
      String(
        slot.session_log?.actual_completed_count ??
          (hasExplicitIndices ? 0 : slot.target_count)
      )
    );
    setExcuseCategory(
      slot.session_log?.excuse_category ?? EXCUSE_CATEGORIES[0]
    );
    setExcuseNote(slot.session_log?.excuse_note ?? "");
    setError(null);
    setSuccessMsg(null);
  }, [slot, hasExplicitIndices]);

  const effectiveCompletedCount = hasExplicitIndices
    ? selectedIndices.length
    : Number(manualCount || 0);
  const needsExcuse =
    slot.target_count > 0 && effectiveCompletedCount < slot.target_count;

  function toggleIndex(num: number) {
    setSelectedIndices((prev) =>
      prev.includes(num)
        ? prev.filter((i) => i !== num)
        : [...prev, num].sort((a, b) => a - b)
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isStudent) return;

    if (needsExcuse && !excuseNote.trim()) {
      setError(
        "Số bài hoàn thành nhỏ hơn mục tiêu, em hãy nhập ghi chú giải trình ngắn nhé."
      );
      return;
    }

    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/sessions/checkin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          slot_id: slot.id,
          date: dateStr,
          completed_problem_indices: hasExplicitIndices ? selectedIndices : [],
          actual_completed_count: effectiveCompletedCount,
          excuse_category: needsExcuse ? excuseCategory : null,
          excuse_note: needsExcuse ? excuseNote.trim() : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể nghiệm thu ca học");

      setSuccessMsg(
        needsExcuse
          ? "Đã lưu nghiệm thu (chưa đủ mục tiêu) kèm lý do giải trình."
          : "Tuyệt vời! Đã nghiệm thu hoàn thành mục tiêu ca học."
      );
      await onCheckedIn(data.rolloverSuggestion ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi nghiệm thu");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-bold text-slate-900">
          Nghiệm thu cuối ca
        </h3>
        <div className="flex items-center gap-1.5">
          <PixelTag
            label="Nút bài"
            width={metrics.checkinButtonWidth}
            height={metrics.checkinButtonHeight}
          />
          <span className="text-xs font-semibold text-slate-500">
            Mục tiêu: {slot.target_count} bài
          </span>
        </div>
      </div>

      {hasExplicitIndices ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">
              Tick chọn các bài đã làm xong trong ca:
            </span>
            {isStudent && (
              <button
                type="button"
                onClick={() => setSelectedIndices([...slot.target_indices])}
                className="font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Chọn tất cả ({slot.target_indices.length})
              </button>
            )}
          </div>

          <div
            style={{
              gridTemplateColumns: `repeat(${metrics.checkinButtonCols}, ${metrics.checkinButtonWidth}px)`,
              gap: "8px",
            }}
            className="grid"
          >
            {slot.target_indices.map((num) => {
              const checked = selectedIndices.includes(num);
              return (
                <button
                  key={num}
                  type="button"
                  disabled={!isStudent}
                  onClick={() => toggleIndex(num)}
                  style={{
                    width: `${metrics.checkinButtonWidth}px`,
                    height: `${metrics.checkinButtonHeight}px`,
                  }}
                  className={cn(
                    "flex items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition-all cursor-pointer disabled:cursor-default",
                    checked
                      ? "border-emerald-500 bg-emerald-500 text-white shadow-2xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-400"
                  )}
                >
                  {checked && <Check className="h-4 w-4" />}
                  <span>Bài #{num}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700">
            Số lượng bài đã hoàn thành thực tế:
          </label>
          <Input
            type="number"
            min={0}
            max={100}
            disabled={!isStudent}
            value={manualCount}
            onChange={(e) => setManualCount(e.target.value)}
          />
        </div>
      )}

      {needsExcuse && (
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span>
              Chưa đủ mục tiêu ({effectiveCompletedCount}/{slot.target_count}{" "}
              bài) — Bắt buộc giải trình:
            </span>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Nhóm nguyên nhân *
            </label>
            <Select
              disabled={!isStudent}
              value={excuseCategory}
              onChange={(e) => setExcuseCategory(e.target.value)}
            >
              {EXCUSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Ghi chú cụ thể *
            </label>
            <Textarea
              disabled={!isStudent}
              placeholder="Ví dụ: Kẹt bài #6 ở phần xử lý trường hợp đồ thị không liên thông..."
              value={excuseNote}
              onChange={(e) => setExcuseNote(e.target.value)}
            />
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </p>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {isStudent ? (
        <Button
          type="submit"
          variant={needsExcuse ? "default" : "success"}
          style={{ height: "50px" }}
          className="w-full text-base"
          disabled={loading}
        >
          <CheckCircle2 className="h-5 w-5" />
          {loading
            ? "Đang lưu nghiệm thu..."
            : needsExcuse
            ? "Xác nhận kết quả & Gửi giải trình"
            : "Xác nhận hoàn thành ca học"}
        </Button>
      ) : (
        <p className="rounded-xl bg-slate-100 px-3 py-2.5 text-center text-xs font-medium text-slate-600">
          Chế độ Gia đình (Chỉ xem): Chỉ học sinh có mã PIN mới xác nhận được
          kết quả ca học.
        </p>
      )}
    </form>
  );
}
