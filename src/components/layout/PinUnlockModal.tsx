"use client";

import React, { useState } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";

interface PinUnlockModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PinUnlockModal({ open, onOpenChange }: PinUnlockModalProps) {
  const { unlockWithPin } = useAuth();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await unlockWithPin(pin);
    setLoading(false);

    if (result.ok) {
      setPin("");
      onOpenChange(false);
    } else {
      setError(result.message ?? "Mã PIN không chính xác.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-blue-600" />
            Mở khóa Chế độ Học sinh
          </DialogTitle>
          <DialogDescription>
            Chỉ học sinh mới có mã PIN để lập lịch, thêm/sửa chuyên đề và xác
            nhận kết quả học tập. Bố mẹ & người thân vui lòng giữ nguyên chế độ
            Chỉ xem.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="student-pin-input"
              className="text-xs font-semibold text-slate-700"
            >
              Nhập mã STUDENT_PIN
            </label>
            <Input
              id="student-pin-input"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Ví dụ: 2468"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              autoFocus
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={loading || !pin.trim()}>
              <ShieldCheck className="h-4 w-4" />
              {loading ? "Đang kiểm tra..." : "Mở khóa"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
