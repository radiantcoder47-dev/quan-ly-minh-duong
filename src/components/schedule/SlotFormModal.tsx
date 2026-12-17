"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, BookPlus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import {
  DAY_LABELS,
  EDIT_REASON_SUGGESTIONS,
  SUBJECT_OPTIONS,
  getSubjectStyle,
} from "@/lib/constants";
import {
  type CustomSubjectMode,
  getCustomSubjectConfig,
  mergeSubjectOptions,
  useCustomSubjects,
} from "@/lib/custom-subjects";
import {
  compareTopicsForDisplay,
  isTopicTrackedSlot,
  isTopicTrackedSubject,
} from "@/lib/study-helpers";
import { isFutureWeek, timeToMinutes } from "@/lib/time";
import type { ScheduleSlotWithRelations, Topic } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SlotFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weekStartDate: string;
  defaultDayOfWeek: number;
  initialSlot: ScheduleSlotWithRelations | null;
  existingSlots?: ScheduleSlotWithRelations[];
  topics: Topic[];
  onSaved: (meta?: { notified?: boolean; isEdit?: boolean }) => Promise<void>;
  authHeaders: () => Record<string, string>;
}

export function SlotFormModal({
  open,
  onOpenChange,
  weekStartDate,
  defaultDayOfWeek,
  initialSlot,
  existingSlots = [],
  topics,
  onSaved,
  authHeaders,
}: SlotFormModalProps) {
  const [slotType, setSlotType] = useState<"study" | "fixed">("study");
  const [trackByTopic, setTrackByTopic] = useState<boolean>(true);
  const [dayOfWeek, setDayOfWeek] = useState<number>(defaultDayOfWeek);
  const [startTime, setStartTime] = useState("04:30");
  const [endTime, setEndTime] = useState("06:00");
  const [subject, setSubject] = useState("TIN");
  const [topicId, setTopicId] = useState<string>("");
  const [targetIndices, setTargetIndices] = useState<number[]>([]);
  const [targetCount, setTargetCount] = useState<string>("2");
  const [notes, setNotes] = useState("");
  const [editReason, setEditReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { customSubjects, addSubject } = useCustomSubjects();
  const [addingSubject, setAddingSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectMode, setNewSubjectMode] =
    useState<CustomSubjectMode>("note_study");
  const [newSubjectError, setNewSubjectError] = useState<string | null>(null);

  const subjectOptions = useMemo(
    () =>
      mergeSubjectOptions(SUBJECT_OPTIONS, customSubjects, [
        ...existingSlots.map((s) => s.subject),
        ...topics.map((t) => t.subject),
        initialSlot?.subject,
      ]),
    [customSubjects, existingSlots, topics, initialSlot]
  );

  const futureWeek = isFutureWeek(weekStartDate);
  const requiresReason = Boolean(initialSlot) && !futureWeek;

  useEffect(() => {
    if (!open) return;
    setAddingSubject(false);
    setNewSubjectName("");
    setNewSubjectMode("note_study");
    setNewSubjectError(null);
    if (initialSlot) {
      setSlotType(initialSlot.slot_type);
      setTrackByTopic(
        initialSlot.slot_type === "study" &&
          (isTopicTrackedSlot(initialSlot) ||
            isTopicTrackedSubject(initialSlot.subject))
      );
      setDayOfWeek(initialSlot.day_of_week);
      setStartTime(initialSlot.start_time.slice(0, 5));
      setEndTime(initialSlot.end_time.slice(0, 5));
      setSubject(initialSlot.subject);
      setTopicId(initialSlot.topic_id ?? "");
      setTargetIndices(initialSlot.target_indices ?? []);
      setTargetCount(String(initialSlot.target_count ?? 0));
      setNotes(initialSlot.notes ?? "");
    } else {
      setSlotType("study");
      setTrackByTopic(true);
      setDayOfWeek(defaultDayOfWeek);
      setStartTime("19:00");
      setEndTime("21:30");
      setSubject("TIN");
      setTopicId("");
      setTargetIndices([]);
      setTargetCount("2");
      setNotes("");
    }
    setEditReason("");
    setError(null);
  }, [open, initialSlot, defaultDayOfWeek]);

  const selectedTopic = useMemo(
    () => topics.find((t) => t.id === topicId) ?? null,
    [topics, topicId]
  );

  // Cảnh báo nếu khung giờ bị trùng với ca đã có trong cùng ngày
  const overlappingSlots = useMemo(() => {
    const sMin = timeToMinutes(startTime);
    const eMin = timeToMinutes(endTime);
    if (eMin <= sMin) return [];
    return existingSlots.filter((other) => {
      if (initialSlot && other.id === initialSlot.id) return false;
      if (other.day_of_week !== dayOfWeek) return false;
      const oStart = timeToMinutes(other.start_time);
      const oEnd = timeToMinutes(other.end_time);
      return sMin < oEnd && eMin > oStart;
    });
  }, [existingSlots, dayOfWeek, startTime, endTime, initialSlot]);

  // Sắp xếp chuyên đề cùng môn lên đầu, sau đó theo thứ tự: đang học -> chưa học -> hoàn thành (giữ thứ tự Excel)
  const sortedTopics = useMemo(() => {
    return [...topics].sort((a, b) => {
      const aMatch =
        a.subject === subject || subject.includes(a.subject) ? 0 : 1;
      const bMatch =
        b.subject === subject || subject.includes(b.subject) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return compareTopicsForDisplay(a, b);
    });
  }, [topics, subject]);

  function applyMode(nextType: "study" | "fixed", nextTrackByTopic: boolean) {
    setSlotType(nextType);
    setTrackByTopic(nextType === "study" && nextTrackByTopic);
    if (nextType === "fixed" || !nextTrackByTopic) {
      setTopicId("");
      setTargetIndices([]);
      setTargetCount("0");
    } else if (targetCount === "0" && targetIndices.length === 0) {
      setTargetCount("2");
    }
  }

  function handleSubjectChange(nextSubject: string) {
    setSubject(nextSubject);
    if (!initialSlot) {
      const custom = getCustomSubjectConfig(nextSubject, customSubjects);
      if (custom) {
        applyMode(
          custom.mode === "fixed" ? "fixed" : "study",
          custom.mode === "topic_study"
        );
        return;
      }
      const style = getSubjectStyle(nextSubject);
      const nextTrack = Boolean(
        style.defaultTrackByTopic ?? isTopicTrackedSubject(nextSubject)
      );
      applyMode(style.defaultSlotType, nextTrack);
    }
  }

  function handleSaveNewSubject() {
    const cleaned = newSubjectName.trim();
    if (!cleaned) {
      setNewSubjectError("Nhập tên môn học.");
      return;
    }
    if (cleaned.length > 40) {
      setNewSubjectError("Tên môn học tối đa 40 ký tự.");
      return;
    }
    const existingMatch = subjectOptions.find(
      (s) => s.toLowerCase() === cleaned.toLowerCase()
    );
    if (existingMatch) {
      setSubject(existingMatch);
      setAddingSubject(false);
      setNewSubjectError(null);
      return;
    }

    addSubject({ name: cleaned, mode: newSubjectMode });
    setSubject(cleaned);
    applyMode(
      newSubjectMode === "fixed" ? "fixed" : "study",
      newSubjectMode === "topic_study"
    );
    setAddingSubject(false);
    setNewSubjectName("");
    setNewSubjectError(null);
  }

  function handleTopicChange(nextTopicId: string) {
    setTopicId(nextTopicId);
    setTargetIndices([]);
    if (!nextTopicId) {
      setTargetCount("2");
    } else {
      setTargetCount("0");
    }
  }

  function toggleProblemIndex(num: number) {
    setTargetIndices((prev) => {
      const exists = prev.includes(num);
      const next = exists
        ? prev.filter((i) => i !== num)
        : [...prev, num].sort((a, b) => a - b);
      setTargetCount(String(next.length));
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const isEditing = Boolean(initialSlot);
    const trimmedReason = editReason.trim();
    const isFreeNoteStudy = slotType === "study" && !trackByTopic;

    if (isFreeNoteStudy && !notes.trim()) {
      setError("Vui lòng nhập nội dung học / hoạt động vào phần ghi chú.");
      return;
    }

    if (requiresReason && trimmedReason.length < 10) {
      setError("Vui lòng nhập lý do chỉnh sửa lịch tuần này (tối thiểu 10 ký tự).");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const isStudy = slotType === "study";
      const isTracked = isStudy && trackByTopic;
      const payload = {
        week_start_date: weekStartDate,
        day_of_week: dayOfWeek,
        start_time: startTime,
        end_time: endTime,
        subject,
        slot_type: slotType,
        topic_id: isTracked && topicId ? topicId : null,
        target_indices: isTracked ? targetIndices : [],
        target_count: isTracked
          ? targetIndices.length > 0
            ? targetIndices.length
            : Number(targetCount || 0)
          : 0,
        notes: notes.trim() || null,
        ...(requiresReason ? { edit_reason: trimmedReason } : {}),
      };

      const url = initialSlot
        ? `/api/schedule/${initialSlot.id}`
        : "/api/schedule";
      const method = initialSlot ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể lưu ca học.");
      }
      await onSaved({ notified: Boolean(data.notified), isEdit: isEditing });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi lưu dữ liệu.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {initialSlot ? "Chỉnh sửa Ca học" : "Thêm Ca học mới"}
          </DialogTitle>
          <DialogDescription>
            Hỗ trợ khung giờ từ 04:30 sáng đến 22:30 tối.{" "}
            {requiresReason
              ? "Sau khi lưu chỉnh sửa tuần hiện tại sẽ gửi thông báo minh bạch vào nhóm Telegram."
              : futureWeek
              ? "Đang lập/sửa lịch cho tuần sau nên không ghi Nhật ký và không gửi thông báo Telegram."
              : "Tạo ca mới đầu tuần không ghi Nhật ký chỉnh sửa."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Loại ca */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => applyMode("study", true)}
              className={cn(
                "min-h-[44px] rounded-xl border px-2 py-1.5 text-[11px] font-bold leading-tight transition-colors cursor-pointer",
                slotType === "study" && trackByTopic
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-600"
              )}
            >
              💻 Tự học theo chuyên đề (TIN)
            </button>
            <button
              type="button"
              onClick={() => applyMode("study", false)}
              className={cn(
                "min-h-[44px] rounded-xl border px-2 py-1.5 text-[11px] font-bold leading-tight transition-colors cursor-pointer",
                slotType === "study" && !trackByTopic
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white text-slate-600"
              )}
            >
              📝 Tự học theo ghi chú (BT / Thể dục)
            </button>
            <button
              type="button"
              onClick={() => applyMode("fixed", false)}
              className={cn(
                "min-h-[44px] rounded-xl border px-2 py-1.5 text-[11px] font-bold leading-tight transition-colors cursor-pointer",
                slotType === "fixed"
                  ? "border-slate-700 bg-slate-100 text-slate-900"
                  : "border-slate-200 bg-white text-slate-600"
              )}
            >
              🏫 Lịch cố định (Đi học)
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Thứ trong tuần
              </label>
              <Select
                value={String(dayOfWeek)}
                onChange={(e) => setDayOfWeek(Number(e.target.value))}
              >
                {[2, 3, 4, 5, 6, 7, 8].map((d) => (
                  <option key={d} value={d}>
                    {DAY_LABELS[d]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1">
                <label className="text-xs font-semibold text-slate-700">
                  Môn học / Hoạt động
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAddingSubject((prev) => !prev);
                    setNewSubjectError(null);
                  }}
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  <BookPlus className="h-3 w-3" />
                  {addingSubject ? "Đóng" : "+ Thêm môn"}
                </button>
              </div>
              <Select
                value={subject}
                onChange={(e) => handleSubjectChange(e.target.value)}
              >
                {subjectOptions.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {addingSubject && (
            <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/50 p-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  placeholder="Tên môn mới (VD: TOÁN, LÝ, TIẾNG ANH...)"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  className="h-9 flex-1 bg-white text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  className="h-9 text-xs"
                  onClick={handleSaveNewSubject}
                >
                  Lưu môn
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {[
                  { id: "note_study" as const, label: "📝 Tự học (Ghi chú)" },
                  { id: "topic_study" as const, label: "💻 Theo chuyên đề" },
                  { id: "fixed" as const, label: "🏫 Lịch cố định" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setNewSubjectMode(opt.id)}
                    className={cn(
                      "rounded-lg border px-2 py-1 font-semibold cursor-pointer",
                      newSubjectMode === opt.id
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-white text-slate-600"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {newSubjectError && (
                <p className="text-[11px] font-medium text-rose-600">
                  {newSubjectError}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Giờ bắt đầu
              </label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Giờ kết thúc
              </label>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>

          {overlappingSlots.length > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <strong>Lưu ý trùng giờ:</strong> Khung giờ này bị đè lên{" "}
                {overlappingSlots
                  .map((s) => `${s.subject} (${s.start_time}-${s.end_time})`)
                  .join(", ")}
                .
              </div>
            </div>
          )}

          {slotType === "study" && trackByTopic && (
            <div className="space-y-3 rounded-xl border border-blue-100 bg-blue-50/40 p-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Chọn Chuyên đề từ Kho bài tập
                </label>
                <Select
                  value={topicId}
                  onChange={(e) => handleTopicChange(e.target.value)}
                >
                  <option value="">-- Không chọn chuyên đề cụ thể --</option>
                  {sortedTopics.map((t) => {
                    const done = Object.keys(t.completed_indices ?? {}).length;
                    return (
                      <option key={t.id} value={t.id}>
                        [{t.subject}] {t.title} ({done}/{t.total_problems})
                      </option>
                    );
                  })}
                </Select>
              </div>

              {selectedTopic ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      Chọn các bài dự kiến làm trong ca:
                    </span>
                    <span className="font-bold text-blue-700">
                      Đã chọn {targetIndices.length} bài
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-1 sm:grid-cols-10">
                    {Array.from(
                      { length: selectedTopic.total_problems },
                      (_, i) => i + 1
                    ).map((num) => {
                      const alreadyDone = Boolean(
                        selectedTopic.completed_indices?.[String(num)]
                      );
                      const isPicked = targetIndices.includes(num);
                      return (
                        <button
                          key={num}
                          type="button"
                          onClick={() => toggleProblemIndex(num)}
                          className={cn(
                            "flex h-8 items-center justify-center rounded-lg text-xs font-bold transition-all cursor-pointer",
                            isPicked
                              ? "bg-blue-600 text-white ring-2 ring-blue-300"
                              : alreadyDone
                              ? "border border-emerald-200 bg-emerald-50 text-emerald-600 opacity-70"
                              : "border border-slate-200 bg-white text-slate-700 hover:border-blue-400"
                          )}
                          title={
                            alreadyDone
                              ? `Bài #${num} đã xong trước đó`
                              : `Chọn bài #${num}`
                          }
                        >
                          {isPicked ? (
                            <span className="inline-flex items-center gap-0.5">
                              <Check className="h-3 w-3" />
                              {num}
                            </span>
                          ) : (
                            num
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Số bài mục tiêu
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    value={targetCount}
                    onChange={(e) => setTargetCount(e.target.value)}
                  />
                </div>
              )}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">
              {slotType === "study" && !trackByTopic
                ? "Nội dung học / Hoạt động *"
                : "Ghi chú (tùy chọn)"}
            </label>
            <Input
              placeholder={
                slotType === "study" && !trackByTopic
                  ? "Ví dụ: Chạy bộ 30 phút / Làm Reading Test 5 / Giải đề cô Hạnh..."
                  : "Ví dụ: Làm bài mức vừa, ôn lại lý thuyết trước khi code..."
              }
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {requiresReason ? (
            <div className="space-y-1.5 border-t border-slate-100 pt-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Lý do chỉnh sửa ca học *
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
                {EDIT_REASON_SUGGESTIONS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setEditReason(chip)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
              <Textarea
                placeholder="Nhập lý do rõ ràng (tối thiểu 10 ký tự)..."
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
              />
            </div>
          ) : (
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
              {futureWeek
                ? "Đang lập/chỉnh sửa lịch cho tuần sau (từ Thứ 2 tuần kế tiếp trở đi): hệ thống không ghi Nhật ký chỉnh sửa và không gửi thông báo Telegram."
                : "Tạo ca mới không ghi vào Nhật ký chỉnh sửa; chỉ khi chỉnh sửa hoặc xóa ca trong tuần hiện tại mới ghi nhật ký & báo nhóm."}
            </p>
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
              {loading ? "Đang lưu..." : initialSlot ? "Lưu thay đổi" : "Thêm ca học"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
