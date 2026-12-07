"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookPlus,
  Calendar,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Copy,
  LayoutGrid,
  List,
  Plus,
} from "lucide-react";
import { PixelTag } from "@/components/layout/PixelOverlayBadge";
import { DesktopTimetableGrid } from "@/components/schedule/DesktopTimetableGrid";
import { SlotCard } from "@/components/schedule/SlotCard";
import { SlotFormModal } from "@/components/schedule/SlotFormModal";
import { AddSubjectModal } from "@/components/shared/AddSubjectModal";
import { ReasonModal } from "@/components/shared/ReasonModal";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useViewportLayout } from "@/contexts/ViewportLayoutContext";
import { DAY_LABELS, DAY_SHORT_LABELS, SUBJECT_OPTIONS } from "@/lib/constants";
import {
  mergeSubjectOptions,
  useCustomSubjects,
} from "@/lib/custom-subjects";
import {
  addDays,
  formatVNDayMonth,
  getDateForWeekDay,
  getVNNow,
  isFutureWeek,
} from "@/lib/time";
import type { ScheduleSlotWithRelations, Topic } from "@/lib/types";
import { cn } from "@/lib/utils";

export function WeeklyPlanner() {
  const { isStudent, authHeaders } = useAuth();
  const { toast } = useToast();
  const { metrics } = useViewportLayout();
  const vnNow = getVNNow();

  const [weekStartDate, setWeekStartDate] = useState<string>(
    vnNow.weekStartDate
  );
  const [selectedDay, setSelectedDay] = useState<number>(vnNow.dayOfWeek);
  const [pcViewMode, setPcViewMode] = useState<"timetable" | "cards">(
    "timetable"
  );

  const [slots, setSlots] = useState<ScheduleSlotWithRelations[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingSlot, setEditingSlot] =
    useState<ScheduleSlotWithRelations | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<ScheduleSlotWithRelations | null>(null);
  const [cloneModalOpen, setCloneModalOpen] = useState(false);
  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const { customSubjects } = useCustomSubjects();

  const existingSubjectNames = useMemo(
    () =>
      mergeSubjectOptions(
        SUBJECT_OPTIONS,
        customSubjects,
        [...slots.map((s) => s.subject), ...topics.map((t) => t.subject)]
      ),
    [customSubjects, slots, topics]
  );

  const loadData = useCallback(async (targetWeek: string) => {
    setLoading(true);
    setError(null);
    try {
      const [schedRes, topicsRes] = await Promise.all([
        fetch(`/api/schedule?weekStart=${targetWeek}`, { cache: "no-store" }),
        fetch("/api/topics", { cache: "no-store" }),
      ]);
      const schedJson = await schedRes.json();
      const topicsJson = await topicsRes.json();

      if (!schedRes.ok) {
        throw new Error(schedJson.error || "Không thể tải thời khóa biểu");
      }
      setSlots(schedJson.slots ?? []);
      setTopics(topicsJson.topics ?? []);
      setDemoMode(Boolean(schedJson.demoMode));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi tải lịch tuần");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(weekStartDate);
  }, [weekStartDate, loadData]);

  const weekEndDate = addDays(weekStartDate, 6);

  const slotsByDay = useMemo(() => {
    const map: Record<number, ScheduleSlotWithRelations[]> = {
      2: [],
      3: [],
      4: [],
      5: [],
      6: [],
      7: [],
      8: [],
    };
    for (const s of slots) {
      if (map[s.day_of_week]) map[s.day_of_week].push(s);
    }
    return map;
  }, [slots]);

  const weeklyStats = useMemo(() => {
    const studySlots = slots.filter((s) => s.slot_type === "study");
    const completed = studySlots.filter(
      (s) => s.session_log?.status === "completed"
    ).length;
    return { totalStudy: studySlots.length, completed };
  }, [slots]);

  async function handleConfirmDelete(reason?: string) {
    if (!pendingDelete) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/schedule/${pendingDelete.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify(reason ? { edit_reason: reason } : {}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể xóa ca học");
      setPendingDelete(null);
      toast.success(
        data.notified
          ? "Đã xóa ca học và gửi thông báo về nhóm Telegram."
          : "Đã xóa ca học trong lịch tuần sau (không gửi thông báo nhóm)."
      );
      await loadData(weekStartDate);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi xóa ca học");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleConfirmCloneWeek() {
    setActionLoading(true);
    try {
      const sourceWeek = addDays(weekStartDate, -7);
      const res = await fetch("/api/schedule/clone-week", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          source_week_start: sourceWeek,
          target_week_start: weekStartDate,
          replace_existing: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể sao chép tuần");
      setCloneModalOpen(false);
      await loadData(weekStartDate);
      if (data.needNewTopicCount > 0) {
        toast.info(
          `Đã sao chép ${data.clonedCount} ca. Lưu ý: Có ${data.needNewTopicCount} ca có chuyên đề cũ đã hoàn thành, em hãy chọn chuyên đề mới nhé.`
        );
      } else {
        toast.success(`Đã sao chép ${data.clonedCount} ca học sang tuần mới.`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi sao chép tuần");
    } finally {
      setActionLoading(false);
    }
  }

  const daySlots = slotsByDay[selectedDay] ?? [];
  const selectedDayDate = getDateForWeekDay(weekStartDate, selectedDay);
  const isPc = metrics.activeMode === "pc";

  return (
    <div style={{ width: `${metrics.contentWidth}px` }} className="space-y-4">
      {/* Header điều hướng tuần & KPI nhanh */}
      <div
        style={{ width: `${metrics.contentWidth}px` }}
        className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Thời Khóa Biểu Tuần
            </h2>
            <p className="text-xs text-slate-500">
              Tuần {formatVNDayMonth(weekStartDate)} –{" "}
              {formatVNDayMonth(weekEndDate)} • Đã xong{" "}
              <strong className="text-emerald-700">
                {weeklyStats.completed}/{weeklyStats.totalStudy}
              </strong>{" "}
              ca tự học
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setWeekStartDate((w) => addDays(w, -7))}
              aria-label="Tuần trước"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant={
                weekStartDate === vnNow.weekStartDate ? "default" : "outline"
              }
              size="sm"
              onClick={() => {
                setWeekStartDate(vnNow.weekStartDate);
                setSelectedDay(vnNow.dayOfWeek);
              }}
            >
              Tuần này
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setWeekStartDate((w) => addDays(w, 7))}
              aria-label="Tuần sau"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Thanh công cụ chế độ xem & nút Học sinh */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          {isPc ? (
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setPcViewMode("timetable")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  pcViewMode === "timetable"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600"
                )}
              >
                <CalendarRange className="h-3.5 w-3.5" /> Bảng giờ 7 cột
              </button>
              <button
                type="button"
                onClick={() => setPcViewMode("cards")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  pcViewMode === "cards"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600"
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Thẻ 7 ngày
              </button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
              <List className="h-3.5 w-3.5 text-blue-600" />
              <span>Chế độ Điện thoại (Theo ngày)</span>
            </div>
          )}

          {isStudent && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddSubjectOpen(true)}
              >
                <BookPlus className="h-3.5 w-3.5" />
                Thêm môn học
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCloneModalOpen(true)}
              >
                <Copy className="h-3.5 w-3.5" />
                Sao chép tuần trước
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setEditingSlot(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Thêm ca
              </Button>
            </div>
          )}
        </div>
      </div>

      {demoMode && (
        <div
          style={{ width: `${metrics.contentWidth}px` }}
          className="rounded-2xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-950"
        >
          <strong>Chế độ xem thử Local (chưa kết nối Supabase):</strong> Bạn có
          thể bấm thử mọi thao tác ngay trên máy. Mã PIN mở khóa Học sinh mặc
          định:{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-bold">
            2468
          </code>
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* CHẾ ĐỘ PC */}
      {isPc ? (
        loading ? (
          <div
            style={{ width: `${metrics.contentWidth}px`, height: "420px" }}
            className="animate-pulse rounded-2xl border border-slate-200 bg-white"
          />
        ) : pcViewMode === "timetable" ? (
          <DesktopTimetableGrid
            weekStartDate={weekStartDate}
            todayDate={vnNow.dateStr}
            slotsByDay={slotsByDay}
            isStudent={isStudent}
            onAddForDay={(day) => {
              setSelectedDay(day);
              setEditingSlot(null);
              setFormOpen(true);
            }}
            onEdit={(s) => {
              setEditingSlot(s);
              setFormOpen(true);
            }}
            onDelete={(s) => setPendingDelete(s)}
          />
        ) : (
          <div className="flex flex-wrap gap-3">
            {[2, 3, 4, 5, 6, 7, 8].map((day) => {
              const dateStr = getDateForWeekDay(weekStartDate, day);
              const items = slotsByDay[day] ?? [];
              const isToday = dateStr === vnNow.dateStr;
              const colW = Math.max(
                260,
                Math.floor((metrics.contentWidth - 24) / 3)
              );

              return (
                <div
                  key={day}
                  style={{ width: `${colW}px` }}
                  className={cn(
                    "rounded-2xl border bg-white p-3",
                    isToday
                      ? "border-blue-400 ring-1 ring-blue-200"
                      : "border-slate-200"
                  )}
                >
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-sm font-bold text-slate-900">
                      {DAY_LABELS[day]} ({formatVNDayMonth(dateStr)})
                    </span>
                    <div className="flex items-center gap-1">
                      <PixelTag label="Col" width={colW} />
                      {isStudent && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDay(day);
                            setEditingSlot(null);
                            setFormOpen(true);
                          }}
                          className="rounded-lg p-1 text-blue-600 hover:bg-blue-50 cursor-pointer"
                          aria-label={`Thêm ca ${DAY_LABELS[day]}`}
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {items.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">
                      Trống lịch
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {items.map((slot) => (
                        <SlotCard
                          key={slot.id}
                          slot={slot}
                          isStudent={isStudent}
                          compact
                          widthPx={colW - 26}
                          onEdit={(s) => {
                            setEditingSlot(s);
                            setFormOpen(true);
                          }}
                          onDelete={(s) => setPendingDelete(s)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* CHẾ ĐỘ ĐIỆN THOẠI */
        <>
          <div className="flex items-center justify-between">
            <div className="flex gap-[5px]">
              {[2, 3, 4, 5, 6, 7, 8].map((day) => {
                const dateStr = getDateForWeekDay(weekStartDate, day);
                const isToday = dateStr === vnNow.dateStr;
                const isSelected = selectedDay === day;
                const studyCount = (slotsByDay[day] ?? []).filter(
                  (s) => s.slot_type === "study"
                ).length;

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    style={{
                      width: `${metrics.dayPillWidth}px`,
                      height: `${metrics.dayPillHeight}px`,
                    }}
                    className={cn(
                      "flex shrink-0 flex-col items-center justify-center rounded-2xl border transition-all cursor-pointer",
                      isSelected
                        ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                        : isToday
                        ? "border-blue-300 bg-blue-50/70 text-blue-900"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <span className="text-[11px] font-semibold">
                      {DAY_SHORT_LABELS[day]}
                    </span>
                    <span className="text-sm font-bold">
                      {dateStr.slice(8, 10)}
                    </span>
                    <div className="mt-0.5 flex h-1.5 items-center">
                      {studyCount > 0 && (
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            isSelected ? "bg-amber-300" : "bg-blue-500"
                          )}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-bold text-slate-800">
              {DAY_LABELS[selectedDay]} ({formatVNDayMonth(selectedDayDate)})
              {selectedDayDate === vnNow.dateStr && (
                <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                  Hôm nay
                </span>
              )}
            </h3>
            <div className="flex items-center gap-1.5">
              <PixelTag
                label="Nút ngày"
                width={metrics.dayPillWidth}
                height={metrics.dayPillHeight}
              />
              <span className="text-xs text-slate-500">
                {daySlots.length} khung giờ
              </span>
            </div>
          </div>

          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  style={{ width: `${metrics.contentWidth}px`, height: "96px" }}
                  className="animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : daySlots.length === 0 ? (
            <div
              style={{ width: `${metrics.contentWidth}px` }}
              className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-10 text-center"
            >
              <Calendar className="mb-2 h-9 w-9 text-slate-300" />
              <p className="text-sm font-semibold text-slate-700">
                Chưa có lịch cho {DAY_LABELS[selectedDay]}
              </p>
              {isStudent && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={() => {
                    setEditingSlot(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" /> Thêm ca cho ngày này
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {daySlots.map((slot) => (
                <SlotCard
                  key={slot.id}
                  slot={slot}
                  isStudent={isStudent}
                  widthPx={metrics.contentWidth}
                  onEdit={(s) => {
                    setEditingSlot(s);
                    setFormOpen(true);
                  }}
                  onDelete={(s) => setPendingDelete(s)}
                />
              ))}
            </div>
          )}
        </>
      )}

      <SlotFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        weekStartDate={weekStartDate}
        defaultDayOfWeek={selectedDay}
        initialSlot={editingSlot}
        existingSlots={slots}
        topics={topics}
        onSaved={async (meta) => {
          await loadData(weekStartDate);
          if (meta?.isEdit) {
            toast.success(
              meta.notified
                ? "Đã lưu chỉnh sửa và gửi thông báo về nhóm Telegram."
                : "Đã lưu thay đổi lịch tuần sau (không gửi thông báo nhóm)."
            );
          } else {
            toast.success("Đã thêm ca học mới vào thời khóa biểu.");
          }
        }}
        authHeaders={authHeaders}
      />

      <ReasonModal
        open={Boolean(pendingDelete && !isFutureWeek(pendingDelete.week_start_date))}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={`Xóa ca ${pendingDelete?.subject ?? ""} (${
          pendingDelete?.start_time ?? ""
        }-${pendingDelete?.end_time ?? ""})?`}
        confirmLabel="Xác nhận xóa"
        confirmVariant="destructive"
        loading={actionLoading}
        onConfirm={(reason) => handleConfirmDelete(reason)}
      />

      <Dialog
        open={Boolean(pendingDelete && isFutureWeek(pendingDelete.week_start_date))}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Xóa ca {pendingDelete?.subject ?? ""} (
              {pendingDelete?.start_time ?? ""}-{pendingDelete?.end_time ?? ""})?
            </DialogTitle>
            <DialogDescription>
              Ca này nằm ở lịch tuần sau nên thao tác xóa không ghi Nhật ký chỉnh
              sửa và không gửi thông báo về nhóm Telegram.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingDelete(null)}
              disabled={actionLoading}
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => handleConfirmDelete()}
              disabled={actionLoading}
            >
              {actionLoading ? "Đang xóa..." : "Xác nhận xóa"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AddSubjectModal
        open={addSubjectOpen}
        onOpenChange={setAddSubjectOpen}
        existingSubjects={existingSubjectNames}
        defaultMode="note_study"
      />

      <Dialog open={cloneModalOpen} onOpenChange={setCloneModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Sao chép lịch từ tuần trước sang tuần{" "}
              {formatVNDayMonth(weekStartDate)}?
            </DialogTitle>
            <DialogDescription>
              Hệ thống sẽ giữ nguyên các khung giờ, tự động lọc bỏ những bài
              tập đã hoàn thành, và giữ chỗ nhắc chọn chuyên đề mới nếu chuyên
              đề cũ đã làm xong 100%. (Thao tác lập lịch tuần mới không ghi vào
              Nhật ký chỉnh sửa).
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCloneModalOpen(false)}
              disabled={actionLoading}
            >
              Hủy
            </Button>
            <Button
              type="button"
              onClick={handleConfirmCloneWeek}
              disabled={actionLoading}
            >
              {actionLoading ? "Đang sao chép..." : "Sao chép lịch"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
