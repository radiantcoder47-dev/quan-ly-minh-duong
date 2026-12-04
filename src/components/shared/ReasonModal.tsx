"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { EDIT_REASON_SUGGESTIONS } from "@/lib/constants";

interface ReasonModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  confirmVariant?: "default" | "destructive" | "success";
  initialReason?: string;
  loading?: boolean;
  onConfirm: (reason: string) => Promise<void> | void;
}

export function ReasonModal({
  open,
  onOpenChange,
  title,
  description = "Mọi thay đổi kế hoạch đều được ghi lại và gửi thông báo minh bạch vào nhóm Telegram gia đình.",
  confirmLabel = "Xác nhận & Lưu",
  confirmVariant = "default",
  initialReason = "",
  loading = false,
  onConfirm,
}: ReasonModalProps) {
  const [reason, setReason] = useState(initialReason);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason(initialReason);
      setError(null);
    }
  }, [open, initialReason]);

  const trimmedLen = reason.trim().length;
  const isValid = trimmedLen >= 10;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) {
      setError("Vui lòng nhập lý do rõ ràng (tối thiểu 10 ký tự).");
      return;
    }
    setError(null);
    await onConfirm(reason.trim());
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-600">
              Gợi ý nhanh (bấm để chọn):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {EDIT_REASON_SUGGESTIONS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setReason(chip)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Lý do giải trình *
              </label>
              <span
                className={`text-[11px] font-medium ${
                  isValid ? "text-emerald-600" : "text-amber-600"
                }`}
              >
                {trimmedLen}/10 ký tự tối thiểu
              </span>
            </div>
            <Textarea
              placeholder="Nhập lý do cụ thể (ít nhất 10 ký tự)..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          {error && (
            <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant={confirmVariant}
              disabled={loading || !isValid}
            >
              {loading ? "Đang lưu..." : confirmLabel}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
