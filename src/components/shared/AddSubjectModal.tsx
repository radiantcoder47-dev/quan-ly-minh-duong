"use client";

import React, { useEffect, useState } from "react";
import { BookPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/contexts/ToastContext";
import {
  type CustomSubjectItem,
  type CustomSubjectMode,
  useCustomSubjects,
} from "@/lib/custom-subjects";
import { cn } from "@/lib/utils";

interface AddSubjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingSubjects: string[];
  defaultMode?: CustomSubjectMode;
  onAdded?: (item: CustomSubjectItem) => void;
}

export function AddSubjectModal({
  open,
  onOpenChange,
  existingSubjects,
  defaultMode = "note_study",
  onAdded,
}: AddSubjectModalProps) {
  const { toast } = useToast();
  const { addSubject } = useCustomSubjects();
  const [name, setName] = useState("");
  const [mode, setMode] = useState<CustomSubjectMode>(defaultMode);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName("");
    setMode(defaultMode);
    setError(null);
  }, [open, defaultMode]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setError("Vui lòng nhập tên môn học.");
      return;
    }
    if (cleaned.length > 40) {
      setError("Tên môn học tối đa 40 ký tự.");
      return;
    }
    const duplicate = existingSubjects.some(
      (s) => s.trim().toLowerCase() === cleaned.toLowerCase()
    );
    if (duplicate) {
      setError(`Môn học "${cleaned}" đã có trong danh sách.`);
      return;
    }

    const item: CustomSubjectItem = { name: cleaned, mode };
    addSubject(item);
    toast.success(`Đã thêm môn học "${cleaned}".`);
    onAdded?.(item);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookPlus className="h-5 w-5 text-blue-600" />
            <span>Thêm Môn Học Mới</span>
          </DialogTitle>
          <DialogDescription>
            Thêm môn học mới để học sinh chọn nhanh khi xếp Thời khóa biểu và
            Kho chuyên đề.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Tên môn học / Hoạt động *
            </label>
            <Input
              autoFocus
              placeholder="Ví dụ: TOÁN, VẬT LÝ, HÓA, TIẾNG ANH..."
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Chế độ mặc định khi tạo ca
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setMode("note_study")}
                className={cn(
                  "min-h-[44px] rounded-xl border px-2 py-1.5 text-[11px] font-bold leading-tight transition-colors cursor-pointer",
                  mode === "note_study"
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-600"
                )}
              >
                📝 Tự học theo ghi chú
              </button>
              <button
                type="button"
                onClick={() => setMode("topic_study")}
                className={cn(
                  "min-h-[44px] rounded-xl border px-2 py-1.5 text-[11px] font-bold leading-tight transition-colors cursor-pointer",
                  mode === "topic_study"
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-600"
                )}
              >
                💻 Tự học theo chuyên đề
              </button>
              <button
                type="button"
                onClick={() => setMode("fixed")}
                className={cn(
                  "min-h-[44px] rounded-xl border px-2 py-1.5 text-[11px] font-bold leading-tight transition-colors cursor-pointer",
                  mode === "fixed"
                    ? "border-slate-700 bg-slate-100 text-slate-900"
                    : "border-slate-200 bg-white text-slate-600"
                )}
              >
                🏫 Lịch cố định
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit">Thêm môn học</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
