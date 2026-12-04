"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { EDIT_REASON_SUGGESTIONS, TOPIC_SUBJECT_OPTIONS } from "@/lib/constants";
import type { Topic } from "@/lib/types";

interface TopicFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTopic: Topic | null;
  onSubmit: (payload: {
    subject: string;
    title: string;
    problem_url: string | null;
    total_problems: number;
    edit_reason: string;
  }) => Promise<void>;
}

export function TopicFormModal({
  open,
  onOpenChange,
  initialTopic,
  onSubmit,
}: TopicFormModalProps) {
  const [subject, setSubject] = useState("TIN");
  const [title, setTitle] = useState("");
  const [problemUrl, setProblemUrl] = useState("");
  const [totalProblems, setTotalProblems] = useState("10");
  const [editReason, setEditReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      if (initialTopic) {
        setSubject(initialTopic.subject);
        setTitle(initialTopic.title);
        setProblemUrl(initialTopic.problem_url ?? "");
        setTotalProblems(String(initialTopic.total_problems));
      } else {
        setSubject("TIN");
        setTitle("");
        setProblemUrl("");
        setTotalProblems("10");
      }
      setEditReason("");
      setError(null);
    }
  }, [open, initialTopic]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const isEditing = Boolean(initialTopic);
    const trimmedReason = editReason.trim();
    if (title.trim().length < 2) {
      setError("Tên chuyên đề tối thiểu 2 ký tự.");
      return;
    }
    const total = Number(totalProblems);
    if (!Number.isInteger(total) || total < 1 || total > 500) {
      setError("Số lượng bài tập phải từ 1 đến 500.");
      return;
    }
    if (isEditing && trimmedReason.length < 10) {
      setError("Vui lòng nhập lý do chỉnh sửa (tối thiểu 10 ký tự).");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await onSubmit({
        subject,
        title: title.trim(),
        problem_url: problemUrl.trim() || null,
        total_problems: total,
        edit_reason: trimmedReason,
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu chuyên đề.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {initialTopic ? "Chỉnh sửa Chuyên đề" : "Thêm Chuyên đề mới"}
          </DialogTitle>
          <DialogDescription>
            Tạo kho bài tập [1..N] để gán trực tiếp vào các ca tự học trong
            tuần.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Môn học *
              </label>
              <Select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {TOPIC_SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Tổng số bài (N) *
              </label>
              <Input
                type="number"
                min={1}
                max={500}
                value={totalProblems}
                onChange={(e) => setTotalProblems(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Tên chuyên đề *
            </label>
            <Input
              placeholder="Ví dụ: Khớp cầu, Segment tree + Fenwick tree..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              Link đề bài (VNOJ, Codeforces, Google Drive...)
            </label>
            <Input
              type="url"
              placeholder="https://oj.vnoi.info/..."
              value={problemUrl}
              onChange={(e) => setProblemUrl(e.target.value)}
            />
          </div>

          {initialTopic && (
            <div className="space-y-1.5 border-t border-slate-100 pt-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Lý do cập nhật kho chuyên đề *
                </label>
                <span
                  className={`text-[11px] font-medium ${
                    editReason.trim().length >= 10
                      ? "text-emerald-600"
                      : "text-amber-600"
                  }`}
                >
                  {editReason.trim().length}/10 ký tự
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {EDIT_REASON_SUGGESTIONS.slice(0, 3).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setEditReason(chip)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setEditReason(
                      "Bổ sung chuyên đề mới theo lộ trình đội tuyển"
                    )
                  }
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                >
                  Theo lộ trình đội tuyển
                </button>
              </div>
              <Textarea
                placeholder="Nhập lý do (ít nhất 10 ký tự)..."
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
              />
            </div>
          )}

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
              disabled={loading}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Đang lưu..." : initialTopic ? "Lưu thay đổi" : "Thêm mới"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
