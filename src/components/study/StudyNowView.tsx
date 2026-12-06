"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  BookOpen,
  Clock,
  ExternalLink,
  Play,
  Timer,
} from "lucide-react";
import { PixelTag } from "@/components/layout/PixelOverlayBadge";
import { useTelegram } from "@/components/layout/TelegramProvider";
import { CheckinForm } from "@/components/study/CheckinForm";
import { MakeupBanner } from "@/components/study/MakeupBanner";
import { RolloverBanner } from "@/components/study/RolloverBanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useViewportLayout } from "@/contexts/ViewportLayoutContext";
import { SESSION_STATUS_LABELS, getSubjectStyle } from "@/lib/constants";
import { formatStudyWhat, isTopicTrackedSlot } from "@/lib/study-helpers";
import {
  calculateDelayMinutes,
  formatVNDayLabel,
  formatVNTimeFromISO,
  getVNNow,
  getWeekStartDate,
  timeToMinutes,
} from "@/lib/time";
import type {
  MakeupSlotSuggestion,
  RolloverSuggestion,
  ScheduleSlotWithRelations,
} from "@/lib/types";
import { cn } from "@/lib/utils";

function formatCountdown(seconds: number): string {
  const abs = Math.max(0, Math.floor(seconds));
  const h = Math.floor(abs / 3600);
  const m = Math.floor((abs % 3600) / 60);
  const s = abs % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

export function StudyNowView() {
  const searchParams = useSearchParams();
  const paramSlotId = searchParams.get("slotId");
  const paramDate = searchParams.get("date");

  const { isStudent, authHeaders } = useAuth();
  const { toast } = useToast();
  const { openExternalUrl } = useTelegram();
  const { metrics } = useViewportLayout();

  const vnInitial = getVNNow();
  const targetDate = paramDate || vnInitial.dateStr;
  const targetWeekStart = getWeekStartDate(targetDate);

  const [slots, setSlots] = useState<ScheduleSlotWithRelations[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(
    paramSlotId
  );
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [rolloverSuggestion, setRolloverSuggestion] =
    useState<RolloverSuggestion | null>(null);
  const [makeupSuggestions, setMakeupSuggestions] = useState<
    MakeupSlotSuggestion[]
  >([]);
  const [showMakeupPrompt, setShowMakeupPrompt] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const loadSlots = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/schedule?weekStart=${targetWeekStart}`, {
        cache: "no-store",
      });
      const data = await res.json();
      const allSlots = (data.slots ?? []) as ScheduleSlotWithRelations[];
      const dayStudySlots = allSlots.filter(
        (s) => s.slot_type === "study" && s.slot_date === targetDate
      );
      setSlots(dayStudySlots);

      setSelectedSlotId((prev) => {
        if (paramSlotId && dayStudySlots.some((s) => s.id === paramSlotId)) {
          return paramSlotId;
        }
        if (prev && dayStudySlots.some((s) => s.id === prev)) {
          return prev;
        }
        if (dayStudySlots.length === 0) return null;

        const nowMinutes = getVNNow().totalMinutes;
        const activeOrNext =
          dayStudySlots.find(
            (s) => timeToMinutes(s.end_time) >= nowMinutes
          ) ?? dayStudySlots[dayStudySlots.length - 1];
        return activeOrNext.id;
      });
    } finally {
      setLoading(false);
    }
  }, [targetWeekStart, targetDate, paramSlotId]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  const activeSlot = useMemo(
    () => slots.find((s) => s.id === selectedSlotId) ?? null,
    [slots, selectedSlotId]
  );

  const countdownInfo = useMemo(() => {
    if (!activeSlot) return null;
    const startTs = new Date(
      `${targetDate}T${activeSlot.start_time}:00+07:00`
    ).getTime();
    const endTs = new Date(
      `${targetDate}T${activeSlot.end_time}:00+07:00`
    ).getTime();

    if (nowMs < startTs) {
      return {
        label: "Sắp bắt đầu sau",
        value: formatCountdown((startTs - nowMs) / 1000),
        phase: "upcoming" as const,
      };
    }
    if (nowMs <= endTs) {
      return {
        label: "Thời gian còn lại của ca",
        value: formatCountdown((endTs - nowMs) / 1000),
        phase: "ongoing" as const,
      };
    }
    return {
      label: "Ca học đã kết thúc",
      value: "00:00:00",
      phase: "ended" as const,
    };
  }, [activeSlot, targetDate, nowMs]);

  async function handleStartDesk() {
    if (!activeSlot || !isStudent) return;
    setStarting(true);
    try {
      const res = await fetch("/api/sessions/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({ slot_id: activeSlot.id, date: targetDate }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi ghi nhận giờ vào bàn");
      toast.success("Đã ghi nhận bắt đầu ngồi vào bàn học & báo về nhóm.");
      await loadSlots();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Không thể bấm vào bàn"
      );
    } finally {
      setStarting(false);
    }
  }

  const isPc = metrics.activeMode === "pc";

  return (
    <div style={{ width: `${metrics.contentWidth}px` }} className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
          Học Tập & Nghiệm Thu
        </h2>
        <p className="text-xs text-slate-500">
          {formatVNDayLabel(targetDate)} • Bấm vào bàn đúng giờ & tick bài hoàn
          thành cuối ca
        </p>
      </div>

      {/* Chọn nhanh các ca tự học trong ngày */}
      {slots.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {slots.map((s) => {
            const isActive = s.id === activeSlot?.id;
            const status = s.session_log?.status;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSelectedSlotId(s.id);
                  setRolloverSuggestion(null);
                  setMakeupSuggestions([]);
                  setShowMakeupPrompt(false);
                }}
                className={cn(
                  "shrink-0 rounded-2xl border px-3 py-2 text-left transition-all cursor-pointer",
                  isActive
                    ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                )}
              >
                <div className="text-xs font-bold">
                  {s.start_time} - {s.end_time}
                </div>
                <div
                  className={cn(
                    "max-w-[160px] truncate text-[11px]",
                    isActive ? "text-blue-100" : "text-slate-500"
                  )}
                >
                  {s.subject}
                  {formatStudyWhat(s, s.topic)
                    ? ` • ${formatStudyWhat(s, s.topic)}`
                    : s.notes
                    ? ` • ${s.notes}`
                    : ""}
                  {status === "completed" ? " ✓" : ""}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div
          style={{ width: `${metrics.contentWidth}px`, height: "220px" }}
          className="animate-pulse rounded-2xl border border-slate-200 bg-white"
        />
      ) : !activeSlot ? (
        <Card style={{ width: `${metrics.contentWidth}px` }}>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <BookOpen className="mb-2 h-10 w-10 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">
              Hôm nay không có ca tự học nào được lên lịch
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Hãy qua tab Lịch tuần để thêm ca tự học nếu em muốn ôn bài thêm.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div
          style={isPc ? { gap: `${metrics.studyGap}px` } : undefined}
          className={cn(isPc ? "flex items-start" : "space-y-4")}
        >
          {/* CỘT TRÁI (PC) / TRÊN (MOBILE): THÔNG TIN CA & ĐỒNG HỒ */}
          <div style={{ width: `${metrics.studyLeftPaneWidth}px` }}>
            <Card
              className={`border-l-4 ${
                getSubjectStyle(activeSlot.subject).borderClass
              }`}
            >
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      className={
                        getSubjectStyle(activeSlot.subject).badgeClass
                      }
                    >
                      {activeSlot.subject}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {activeSlot.start_time} - {activeSlot.end_time}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <PixelTag
                      label="PaneL"
                      width={metrics.studyLeftPaneWidth}
                    />
                    {activeSlot.session_log && (
                      <Badge
                        className={
                          SESSION_STATUS_LABELS[activeSlot.session_log.status]
                            ?.className
                        }
                      >
                        {
                          SESSION_STATUS_LABELS[activeSlot.session_log.status]
                            ?.label
                        }
                      </Badge>
                    )}
                  </div>
                </div>

                <CardTitle className="pt-1 text-lg text-slate-900">
                  {formatStudyWhat(activeSlot, activeSlot.topic) ??
                    activeSlot.notes ??
                    activeSlot.subject}
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-4">
                {isTopicTrackedSlot(activeSlot) ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                    <div className="text-xs text-slate-700">
                      <span className="font-semibold">Mục tiêu ca này: </span>
                      {activeSlot.target_indices?.length > 0 ? (
                        <strong className="text-blue-700">
                          {activeSlot.target_indices.length} bài (
                          {activeSlot.target_indices
                            .map((i) => `#${i}`)
                            .join(", ")}
                          )
                        </strong>
                      ) : (
                        <strong className="text-blue-700">
                          {activeSlot.target_count} bài
                        </strong>
                      )}
                    </div>

                    {activeSlot.topic?.problem_url && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          openExternalUrl(activeSlot.topic!.problem_url!)
                        }
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Mở đề bài
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs text-indigo-950">
                    <span className="font-semibold">Nội dung tự học: </span>
                    <span>
                      {activeSlot.notes || "Tự học / luyện tập theo kế hoạch"}
                    </span>
                  </div>
                )}

                {isTopicTrackedSlot(activeSlot) && activeSlot.notes && (
                  <p className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs italic text-slate-600">
                    Ghi chú: {activeSlot.notes}
                  </p>
                )}

                {countdownInfo && (
                  <div
                    style={{ height: `${metrics.countdownHeight}px` }}
                    className={cn(
                      "flex items-center justify-between rounded-2xl border px-4",
                      countdownInfo.phase === "ongoing"
                        ? "border-blue-200 bg-blue-50 text-blue-900"
                        : countdownInfo.phase === "upcoming"
                        ? "border-amber-200 bg-amber-50 text-amber-900"
                        : "border-slate-200 bg-slate-50 text-slate-700"
                    )}
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Timer className="h-4 w-4" />
                      <span>{countdownInfo.label}</span>
                    </div>
                    <span className="font-mono text-2xl font-extrabold tracking-wider">
                      {countdownInfo.value}
                    </span>
                  </div>
                )}

                {activeSlot.session_log?.started_at ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-800">
                    ✅ Đã ngồi vào bàn lúc{" "}
                    {formatVNTimeFromISO(activeSlot.session_log.started_at)} (
                    {(() => {
                      const delay = calculateDelayMinutes(
                        targetDate,
                        activeSlot.start_time,
                        activeSlot.session_log.started_at!
                      );
                      return delay <= 5 ? "Đúng giờ" : `Trễ ${delay} phút`;
                    })()}
                    )
                  </div>
                ) : isStudent ? (
                  <Button
                    type="button"
                    style={{ height: "50px" }}
                    className="w-full text-base"
                    disabled={starting}
                    onClick={handleStartDesk}
                  >
                    <Play className="h-5 w-5" />
                    {starting
                      ? "Đang ghi nhận..."
                      : "▶️ Bắt đầu ngồi vào bàn"}
                  </Button>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center text-xs text-slate-500">
                    Học sinh chưa bấm nút bắt đầu vào bàn cho ca này.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* CỘT PHẢI (PC) / DƯỚI (MOBILE): NGHIỆM THU & AUTO-ROLLOVER */}
          <div
            style={{ width: `${metrics.studyRightPaneWidth}px` }}
            className="space-y-4"
          >
            <div className="flex justify-end">
              <PixelTag label="PaneR" width={metrics.studyRightPaneWidth} />
            </div>

            <CheckinForm
              slot={activeSlot}
              dateStr={targetDate}
              isStudent={isStudent}
              authHeaders={authHeaders}
              onCheckedIn={async ({
                rolloverSuggestion: nextRollover,
                makeupSuggestions: nextMakeup,
                status,
              }) => {
                setRolloverSuggestion(nextRollover);
                setMakeupSuggestions(nextMakeup);
                setShowMakeupPrompt(
                  status === "incomplete" && !nextRollover
                );
                await loadSlots();
              }}
            />

            {isStudent && rolloverSuggestion && (
              <RolloverBanner
                sourceSlotId={activeSlot.id}
                suggestion={rolloverSuggestion}
                authHeaders={authHeaders}
                onDone={() => {
                  setRolloverSuggestion(null);
                  loadSlots();
                }}
              />
            )}

            {isStudent && showMakeupPrompt && !rolloverSuggestion && (
              <MakeupBanner
                sourceSlot={activeSlot}
                suggestions={makeupSuggestions}
                authHeaders={authHeaders}
                onScheduled={() => {
                  loadSlots();
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
