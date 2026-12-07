"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  History,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { PixelTag } from "@/components/layout/PixelOverlayBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useViewportLayout } from "@/contexts/ViewportLayoutContext";
import {
  AUDIT_SUBJECT_OPTIONS,
  SESSION_STATUS_LABELS,
  getSubjectStyle,
} from "@/lib/constants";
import { mergeSubjectOptions, useCustomSubjects } from "@/lib/custom-subjects";
import { formatStudyWhat, isTopicTrackedSlot } from "@/lib/study-helpers";
import {
  calculateDelayMinutes,
  formatVNDateTimeFromISO,
  formatVNShortDate,
  formatVNTimeFromISO,
} from "@/lib/time";
import type { ScheduleAuditLog, SessionLogWithSlot } from "@/lib/types";
import { cn } from "@/lib/utils";

const ACTION_BADGES: Record<string, { label: string; className: string }> = {
  CREATE_SLOT: {
    label: "Thêm ca",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  UPDATE_SLOT: {
    label: "Sửa ca",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  DELETE_SLOT: {
    label: "Xóa ca",
    className: "border-rose-200 bg-rose-50 text-rose-700",
  },
  CLONE_WEEK: {
    label: "Sao chép tuần",
    className: "border-blue-200 bg-blue-50 text-blue-700",
  },
  UPDATE_TOPIC: {
    label: "Chuyên đề",
    className: "border-violet-200 bg-violet-50 text-violet-700",
  },
};

export default function AuditPage() {
  const { metrics } = useViewportLayout();
  const [audits, setAudits] = useState<ScheduleAuditLog[]>([]);
  const [sessions, setSessions] = useState<SessionLogWithSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [subjectFilter, setSubjectFilter] = useState<string>("ALL");
  const [onlyIssueSessions, setOnlyIssueSessions] = useState(false);
  const { customSubjects } = useCustomSubjects();

  const filterSubjects = useMemo(
    () =>
      mergeSubjectOptions(AUDIT_SUBJECT_OPTIONS, customSubjects, [
        ...audits.map((a) => a.subject),
        ...sessions.map((s) => s.slot?.subject),
      ]),
    [customSubjects, audits, sessions]
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [auditRes, sessionRes] = await Promise.all([
        fetch("/api/audit?limit=60", { cache: "no-store" }),
        fetch("/api/sessions?limit=60", { cache: "no-store" }),
      ]);
      const auditJson = await auditRes.json();
      const sessionJson = await sessionRes.json();
      setAudits(auditJson.logs ?? []);
      setSessions(sessionJson.logs ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const kpi = useMemo(() => {
    const total = sessions.length;
    const completed = sessions.filter((s) => s.status === "completed").length;
    const morningSlots = sessions.filter(
      (s) => s.slot?.start_time === "04:30"
    );
    const morningOnTime = morningSlots.filter((s) => {
      if (!s.started_at || !s.slot) return false;
      return calculateDelayMinutes(s.date, s.slot.start_time, s.started_at) <= 5;
    }).length;
    const totalSolved = sessions.reduce(
      (acc, s) => acc + (s.actual_completed_count || 0),
      0
    );
    return {
      total,
      completed,
      rate: total > 0 ? Math.round((completed / total) * 100) : null,
      morningTotal: morningSlots.length,
      morningOnTime,
      totalSolved,
    };
  }, [sessions]);

  const filteredAudits = useMemo(() => {
    if (subjectFilter === "ALL") return audits;
    return audits.filter((a) => a.subject === subjectFilter);
  }, [audits, subjectFilter]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (subjectFilter !== "ALL" && s.slot?.subject !== subjectFilter) {
        return false;
      }
      if (
        onlyIssueSessions &&
        s.status !== "incomplete" &&
        s.status !== "missed"
      ) {
        return false;
      }
      return true;
    });
  }, [sessions, subjectFilter, onlyIssueSessions]);

  const isPc = metrics.activeMode === "pc";

  const auditListNode = loading ? (
    <div className="h-40 animate-pulse rounded-2xl bg-white" />
  ) : filteredAudits.length === 0 ? (
    <Card>
      <CardContent className="py-10 text-center text-xs text-slate-500">
        Chưa có nhật ký chỉnh sửa lịch phù hợp bộ lọc.
      </CardContent>
    </Card>
  ) : (
    <div className="space-y-2.5">
      {filteredAudits.map((item) => {
        const badge = ACTION_BADGES[item.action_type] ?? {
          label: item.action_type,
          className: "border-slate-200 bg-slate-100 text-slate-700",
        };
        return (
          <Card key={item.id}>
            <CardContent className="space-y-2 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge className={badge.className}>{badge.label}</Badge>
                  {item.subject && (
                    <Badge className={getSubjectStyle(item.subject).badgeClass}>
                      {item.subject}
                    </Badge>
                  )}
                  {item.day_label && (
                    <span className="text-xs font-semibold text-slate-600">
                      {item.day_label}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-400">
                  {formatVNDateTimeFromISO(item.created_at)}
                </span>
              </div>

              <p className="text-sm font-semibold text-slate-900">
                {item.change_summary}
              </p>

              <div className="rounded-xl border border-amber-100 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
                <span className="font-bold">Lý do của em: </span>
                <span>{item.edit_reason}</span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );

  const sessionListNode = loading ? (
    <div className="h-40 animate-pulse rounded-2xl bg-white" />
  ) : filteredSessions.length === 0 ? (
    <Card>
      <CardContent className="py-10 text-center text-xs text-slate-500">
        Chưa có nhật ký học tập phù hợp bộ lọc.
      </CardContent>
    </Card>
  ) : (
    <div className="space-y-2.5">
      {filteredSessions.map((log) => {
        const statusInfo = SESSION_STATUS_LABELS[log.status] ?? {
          label: log.status,
          className: "border-slate-200 bg-slate-100 text-slate-700",
        };
        const delay =
          log.started_at && log.slot
            ? calculateDelayMinutes(
                log.date,
                log.slot.start_time,
                log.started_at
              )
            : null;

        return (
          <Card key={log.id}>
            <CardContent className="space-y-2 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-700">
                    {formatVNShortDate(log.date)}
                  </span>
                  {log.slot && (
                    <>
                      <Badge
                        className={getSubjectStyle(log.slot.subject).badgeClass}
                      >
                        {log.slot.subject}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3 w-3" />
                        {log.slot.start_time}-{log.slot.end_time}
                      </span>
                    </>
                  )}
                </div>
                <Badge className={statusInfo.className}>
                  {statusInfo.label}
                </Badge>
              </div>

              {(() => {
                const studyWhat = log.slot
                  ? formatStudyWhat(log.slot, log.slot.topic)
                  : null;
                return (
                  <>
                    {studyWhat && (
                      <p className="text-sm font-semibold text-slate-900">
                        {studyWhat}
                      </p>
                    )}
                    {log.slot?.notes && (
                      <p className="text-xs italic text-slate-600">
                        {log.slot.notes}
                      </p>
                    )}
                  </>
                );
              })()}

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span>
                  Vào bàn:{" "}
                  {log.started_at ? (
                    <strong className="text-slate-900">
                      {formatVNTimeFromISO(log.started_at)}{" "}
                      {delay !== null &&
                        (delay <= 5 ? "(Đúng giờ)" : `(Trễ ${delay}p)`)}
                    </strong>
                  ) : (
                    "Chưa bấm"
                  )}
                </span>
                <span>
                  Kết quả:{" "}
                  {log.slot && isTopicTrackedSlot(log.slot) ? (
                    <>
                      <strong className="text-slate-900">
                        {log.actual_completed_count}/{log.slot.target_count} bài
                      </strong>
                      {log.completed_problem_indices?.length > 0 &&
                        ` (${log.completed_problem_indices
                          .map((i) => `#${i}`)
                          .join(", ")})`}
                    </>
                  ) : (
                    <strong className="text-slate-900">
                      {log.status === "completed"
                        ? "Đã hoàn thành"
                        : log.status === "incomplete"
                        ? "Chưa hoàn thành"
                        : log.status === "missed"
                        ? "Bỏ lỡ"
                        : log.status === "in_progress"
                        ? "Đang thực hiện"
                        : "Chờ học"}
                    </strong>
                  )}
                </span>
              </div>

              {(log.excuse_category || log.excuse_note) && (
                <div className="flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <div>
                    <strong>{log.excuse_category}:</strong> {log.excuse_note}
                  </div>
                </div>
              )}

              {log.status === "completed" && (
                <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Nghiệm thu lúc {formatVNTimeFromISO(log.checked_in_at)}
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );

  return (
    <div style={{ width: `${metrics.contentWidth}px` }} className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Nhật Ký
          </h2>
          <p className="text-xs text-slate-500">
            Nhật ký chỉnh sửa lịch trong tuần & Nhật ký học tập — mọi cập nhật
            đều tự động thông báo về nhóm Telegram
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadAll}
          disabled={loading}
        >
          <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
        </Button>
      </div>

      {/* Bộ lọc nhanh theo môn & trạng thái */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {["ALL", ...filterSubjects].map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => setSubjectFilter(sub)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                subjectFilter === sub
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              )}
            >
              {sub === "ALL" ? "Tất cả môn" : sub}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setOnlyIssueSessions((prev) => !prev)}
          className={cn(
            "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
            onlyIssueSessions
              ? "border-amber-600 bg-amber-600 text-white"
              : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
          )}
        >
          {onlyIssueSessions ? "✓ " : ""}Chỉ ca chưa đủ / bỏ lỡ
        </button>
      </div>

      {/* 3 thẻ KPI tính chính xác theo px */}
      <div
        style={{ gap: isPc ? "16px" : "8px" }}
        className="flex items-stretch"
      >
        {[
          {
            label: "Hoàn thành ca",
            value: kpi.rate !== null ? `${kpi.rate}%` : "—",
            sub: `${kpi.completed}/${kpi.total} ca`,
            color: "text-blue-700",
          },
          {
            label: "Ca sáng 04:30",
            value: `${kpi.morningOnTime}/${kpi.morningTotal}`,
            sub: "Đúng giờ",
            color: "text-emerald-700",
          },
          {
            label: "Bài đã xong",
            value: String(kpi.totalSolved),
            sub: "Gần đây",
            color: "text-slate-900",
          },
        ].map((card) => (
          <Card
            key={card.label}
            style={{
              width: `${metrics.kpiCardWidth}px`,
              height: `${metrics.kpiCardHeight}px`,
            }}
            className="relative flex shrink-0 items-center justify-center"
          >
            <CardContent className="p-2 text-center">
              <p className="text-[11px] font-medium text-slate-500">
                {card.label}
              </p>
              <p className={cn("mt-0.5 text-lg font-extrabold", card.color)}>
                {card.value}
              </p>
              <p className="text-[11px] text-slate-500">{card.sub}</p>
            </CardContent>
            <PixelTag
              label="KPI"
              width={metrics.kpiCardWidth}
              height={metrics.kpiCardHeight}
              className="absolute right-1 top-1"
            />
          </Card>
        ))}
      </div>

      {isPc ? (
        /* CHẾ ĐỘ PC: HIỂN THỊ SONG SONG 2 BẢNG ĐỘC LẬP */
        <div style={{ gap: "20px" }} className="flex items-start">
          <section
            style={{
              width: `${metrics.auditColWidth}px`,
              height: `${metrics.auditPanelHeight}px`,
            }}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-100/70 p-3"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                  <ShieldCheck className="h-4 w-4 text-blue-600" />
                  Nhật ký chỉnh sửa ({filteredAudits.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Chỉ lưu khi chỉnh sửa lịch trong tuần (không lưu lúc tạo mới)
                </p>
              </div>
              <PixelTag
                label="Audit"
                width={metrics.auditColWidth}
                height={metrics.auditPanelHeight}
              />
            </div>
            <div className="flex-1 overflow-y-auto pr-1">{auditListNode}</div>
          </section>

          <section
            style={{
              width: `${metrics.auditColWidth}px`,
              height: `${metrics.auditPanelHeight}px`,
            }}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-100/70 p-3"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                  <History className="h-4 w-4 text-emerald-600" />
                  Nhật ký học tập ({filteredSessions.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Báo cáo vào bàn học & nghiệm thu các ca tự học
                </p>
              </div>
              <PixelTag
                label="Logs"
                width={metrics.auditColWidth}
                height={metrics.auditPanelHeight}
              />
            </div>
            <div className="flex-1 overflow-y-auto pr-1">{sessionListNode}</div>
          </section>
        </div>
      ) : (
        /* CHẾ ĐỘ ĐIỆN THOẠI: 2 TABS */
        <Tabs
          defaultValue="audit"
          style={{ width: `${metrics.contentWidth}px` }}
        >
          <TabsList>
            <TabsTrigger value="audit">
              <ShieldCheck className="mr-1.5 h-4 w-4" />
              Nhật ký chỉnh sửa ({filteredAudits.length})
            </TabsTrigger>
            <TabsTrigger value="sessions">
              <History className="mr-1.5 h-4 w-4" />
              Nhật ký học tập ({filteredSessions.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="audit">{auditListNode}</TabsContent>
          <TabsContent value="sessions">{sessionListNode}</TabsContent>
        </Tabs>
      )}
    </div>
  );
}
