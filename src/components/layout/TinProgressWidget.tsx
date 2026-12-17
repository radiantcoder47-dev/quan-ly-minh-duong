"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  CalendarCheck,
  Flame,
  Minus,
  Plus,
  Rocket,
} from "lucide-react";
import { addDays, formatVNShortDate } from "@/lib/time";
import type { TinProgressStats } from "@/lib/tin-progress";
import { cn } from "@/lib/utils";

const PATH_POINTS: Array<{ x: number; y: number }> = [
  { x: 20, y: 95 },
  { x: 60, y: 80 },
  { x: 96, y: 66 },
  { x: 136, y: 48 },
  { x: 184, y: 22 },
];

function getPointOnTrail(percent: number): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(100, percent));
  const scaled = (clamped / 100) * (PATH_POINTS.length - 1);
  const idx = Math.min(PATH_POINTS.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const p1 = PATH_POINTS[idx];
  const p2 = PATH_POINTS[idx + 1];
  return {
    x: Math.round((p1.x + (p2.x - p1.x) * frac) * 10) / 10,
    y: Math.round((p1.y + (p2.y - p1.y) * frac) * 10) / 10,
  };
}

function getProgressedPolyline(percent: number): string {
  const clamped = Math.max(0, Math.min(100, percent));
  const scaled = (clamped / 100) * (PATH_POINTS.length - 1);
  const idx = Math.min(PATH_POINTS.length - 2, Math.floor(scaled));
  const head = getPointOnTrail(clamped);
  const pts = PATH_POINTS.slice(0, idx + 1).map((p) => `${p.x},${p.y}`);
  pts.push(`${head.x},${head.y}`);
  return pts.join(" ");
}

function getRankInfo(percent: number): {
  label: string;
  badgeClass: string;
  quote: string;
} {
  if (percent >= 100) {
    return {
      label: "🏆 Chinh Phục VOI 2027",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
      quote: "Tuyệt đỉnh! Sẵn sàng bước vào kỳ thi Quốc gia!",
    };
  }
  if (percent >= 85) {
    return {
      label: "👑 Sắp Chạm Đỉnh",
      badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
      quote: "Cờ đích ngay trước mắt, bứt tốc chặng cuối!",
    };
  }
  if (percent >= 60) {
    return {
      label: "🚀 Săn Giải QG",
      badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
      quote: "Đã vượt quá nửa núi, phong độ rất ổn định!",
    };
  }
  if (percent >= 35) {
    return {
      label: "🔥 Chiến Binh OI",
      badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
      quote: "Mỗi bài AC là một bước tiến tới Giải Nhì!",
    };
  }
  if (percent >= 15) {
    return {
      label: "⚡ Tăng Tốc",
      badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
      quote: "Đà leo núi đang lên, giữ nhịp đều mỗi ngày!",
    };
  }
  return {
    label: "🌱 Khởi Động",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    quote: "Hành trình 384 bài bắt đầu từ từng bước vững chắc!",
  };
}

export function TinProgressWidget() {
  const pathname = usePathname();
  const [stats, setStats] = useState<TinProgressStats | null>(null);
  const [pace, setPace] = useState<number>(14);
  const [paceCustomized, setPaceCustomized] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats/tin-progress", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as TinProgressStats;
      setStats(data);
      setPace((prev) =>
        paceCustomized ? prev : Math.max(1, data.recommendedWeeklyPace || 14)
      );
    } catch {
      // Bỏ qua lỗi mạng tạm thời trong sidebar
    }
  }, [paceCustomized]);

  useEffect(() => {
    loadStats();
  }, [loadStats, pathname]);

  useEffect(() => {
    const onRefresh = () => {
      loadStats();
    };
    window.addEventListener("md-tin-progress-updated", onRefresh);
    return () => window.removeEventListener("md-tin-progress-updated", onRefresh);
  }, [loadStats]);

  const prediction = useMemo(() => {
    if (!stats) return null;
    if (stats.remainingProblems <= 0) {
      return {
        weeksLeft: 0,
        daysLeft: 0,
        finishDateLabel: formatVNShortDate(stats.todayDate),
        savedWeeks: 0,
      };
    }
    const safePace = Math.max(1, pace);
    const weeksLeftExact = stats.remainingProblems / safePace;
    const weeksLeft = Math.round(weeksLeftExact * 10) / 10;
    const daysLeft = Math.ceil(weeksLeftExact * 7);
    const finishDateLabel = formatVNShortDate(addDays(stats.todayDate, daysLeft));

    const baselinePace = Math.max(1, stats.recommendedWeeklyPace || safePace);
    const baselineWeeks = stats.remainingProblems / baselinePace;
    const savedWeeks = Math.round((baselineWeeks - weeksLeftExact) * 10) / 10;

    return { weeksLeft, daysLeft, finishDateLabel, savedWeeks };
  }, [stats, pace]);

  if (!stats) {
    return (
      <div className="h-[250px] animate-pulse rounded-2xl border border-slate-200 bg-slate-100" />
    );
  }

  const rank = getRankInfo(stats.percent);
  const climber = getPointOnTrail(stats.percent);
  const progressedLine = getProgressedPolyline(stats.percent);
  const fullTrailLine = PATH_POINTS.map((p) => `${p.x},${p.y}`).join(" ");

  const pacePresets: Array<{ label: string; value: number }> = [];
  if (stats.plannedThisWeek > 0) {
    pacePresets.push({
      label: `Tuần (${stats.plannedThisWeek})`,
      value: stats.plannedThisWeek,
    });
  }
  const roundedActual = Math.round(stats.actualWeeklyRate);
  if (
    roundedActual >= 1 &&
    !pacePresets.some((p) => p.value === roundedActual)
  ) {
    pacePresets.push({
      label: `Thực (${roundedActual})`,
      value: roundedActual,
    });
  }
  if (!pacePresets.some((p) => p.value === 14)) {
    pacePresets.push({ label: "Mục tiêu (14)", value: 14 });
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-blue-200/80 bg-gradient-to-b from-sky-50/90 via-white to-blue-50/70 p-3 text-slate-900 shadow-2xs">
      {/* Header Rank */}
      <div className="flex items-center justify-between gap-1">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-blue-700">
          <Rocket className="h-3 w-3" />
          Chinh Phục VOI 27
        </span>
        <span
          className={cn(
            "rounded-full border px-1.5 py-0.5 text-[10px] font-bold",
            rank.badgeClass
          )}
        >
          {rank.label}
        </span>
      </div>

      {/* Minh họa SVG Leo núi Ban ngày Tươi sáng */}
      <div className="mt-2 overflow-hidden rounded-xl border border-blue-100 bg-sky-50">
        <svg
          viewBox="0 0 216 112"
          className="block h-auto w-full"
          role="img"
          aria-label={`Hành trình Tin học đã đạt ${stats.percent}%`}
        >
          <defs>
            <linearGradient id="voiDaySky" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="100%" stopColor="#f8fafc" />
            </linearGradient>
            <linearGradient id="voiDayMountainBack" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#dbeafe" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id="voiDayMountainFront" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#eff6ff" />
            </linearGradient>
            <linearGradient id="voiDayTrail" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2563eb" />
              <stop offset="55%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>

          <rect width="216" height="112" fill="url(#voiDaySky)" />

          {/* Mặt trời & mây trắng dịu */}
          <circle cx="34" cy="22" r="13" fill="#fde047" opacity="0.35" />
          <circle cx="34" cy="22" r="8" fill="#facc15" opacity="0.85" />
          <ellipse cx="90" cy="20" rx="14" ry="5" fill="#ffffff" opacity="0.85" />
          <ellipse cx="144" cy="17" rx="16" ry="5.5" fill="#ffffff" opacity="0.8" />

          {/* Dãy núi lớp sau */}
          <path
            d="M0 112 L0 86 L42 64 L82 78 L128 40 L184 22 L216 52 L216 112 Z"
            fill="url(#voiDayMountainBack)"
          />
          {/* Dãy núi lớp trước */}
          <path
            d="M0 112 L0 98 L48 82 L94 72 L138 52 L184 26 L216 66 L216 112 Z"
            fill="url(#voiDayMountainFront)"
          />

          {/* Cờ đỉnh VOI 27 */}
          <line
            x1="184"
            y1="22"
            x2="184"
            y2="6"
            stroke="#d97706"
            strokeWidth="1.6"
          />
          <path d="M184 6 L207 10.5 L184 15 Z" fill="#f59e0b" />
          <text
            x="186"
            y="12.2"
            fill="#ffffff"
            fontSize="5.2"
            fontWeight="bold"
            fontFamily="sans-serif"
          >
            VOI 27
          </text>

          {/* Đường mòn mờ toàn chặng */}
          <polyline
            points={fullTrailLine}
            fill="none"
            stroke="#94a3b8"
            strokeWidth="2"
            strokeDasharray="3 3"
            strokeLinecap="round"
            opacity="0.6"
          />

          {/* Đoạn đường đã chinh phục */}
          <polyline
            points={progressedLine}
            fill="none"
            stroke="url(#voiDayTrail)"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* 3 Cột mốc % trên đường */}
          {[
            { pct: 25, pt: PATH_POINTS[1], label: "25%" },
            { pct: 50, pt: PATH_POINTS[2], label: "50%" },
            { pct: 75, pt: PATH_POINTS[3], label: "75%" },
          ].map((m) => {
            const reached = stats.percent >= m.pct;
            return (
              <g key={m.pct}>
                <circle
                  cx={m.pt.x}
                  cy={m.pt.y}
                  r="2.5"
                  fill={reached ? "#10b981" : "#ffffff"}
                  stroke={reached ? "#059669" : "#64748b"}
                  strokeWidth="1.2"
                />
                <text
                  x={m.pt.x}
                  y={m.pt.y + 9.5}
                  textAnchor="middle"
                  fill={reached ? "#047857" : "#475569"}
                  fontSize="6"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {m.label}
                </text>
              </g>
            );
          })}

          {/* Điểm vị trí hiện tại */}
          <circle
            cx={climber.x}
            cy={climber.y}
            r="7"
            fill="#3b82f6"
            opacity="0.22"
          />
          <circle
            cx={climber.x}
            cy={climber.y}
            r="4"
            fill="#2563eb"
            stroke="#ffffff"
            strokeWidth="1.6"
          />
        </svg>
      </div>

      {/* Chỉ số tiến độ tổng */}
      <div className="mt-2.5 space-y-1.5">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-extrabold tracking-tight text-slate-900">
            {stats.completedProblems}
            <span className="text-xs font-semibold text-slate-500">
              /{stats.totalProblems} bài TIN
            </span>
          </span>
          <span className="font-mono text-xs font-bold text-blue-700">
            {stats.percent}%
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            style={{ width: `${Math.min(100, Math.max(2, stats.percent))}%` }}
            className="h-full rounded-full bg-gradient-to-r from-blue-600 via-sky-500 to-emerald-500 transition-all duration-500"
          />
        </div>

        <div className="flex items-center justify-between text-[10.5px] text-slate-600">
          <span>
            Xong <strong className="text-slate-900">{stats.completedTopics}</strong>/
            {stats.totalTopics} chuyên đề
          </span>
          <span>
            Còn <strong className="text-amber-700">{stats.remainingProblems}</strong>{" "}
            bài
          </span>
        </div>
      </div>

      {/* Dự đoán thời gian về đích */}
      {prediction && (
        <div className="mt-2.5 space-y-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-700">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              Tốc độ/tuần:
            </span>
            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-1 py-0.5">
              <button
                type="button"
                aria-label="Giảm số bài mỗi tuần"
                onClick={() => {
                  setPaceCustomized(true);
                  setPace((p) => Math.max(1, p - 1));
                }}
                className="rounded p-0.5 text-slate-600 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="min-w-[38px] text-center font-mono text-[11px] font-bold text-blue-700">
                {pace} bài
              </span>
              <button
                type="button"
                aria-label="Tăng số bài mỗi tuần"
                onClick={() => {
                  setPaceCustomized(true);
                  setPace((p) => Math.min(60, p + 1));
                }}
                className="rounded p-0.5 text-slate-600 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>

          {pacePresets.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {pacePresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setPaceCustomized(true);
                    setPace(preset.value);
                  }}
                  className={cn(
                    "rounded-md border px-1.5 py-0.5 text-[9.5px] font-semibold transition-colors cursor-pointer",
                    pace === preset.value
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}

          {stats.remainingProblems > 0 ? (
            <div className="space-y-0.5 border-t border-slate-100 pt-1.5 text-[11px]">
              <div className="flex items-center justify-between text-slate-600">
                <span>Dự kiến hoàn thành:</span>
                <strong className="font-mono text-amber-700">
                  ~{prediction.weeksLeft} tuần
                </strong>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="inline-flex items-center gap-1">
                  <CalendarCheck className="h-3 w-3 text-emerald-600" />
                  Về đích ngày:
                </span>
                <strong className="font-mono text-emerald-700">
                  {prediction.finishDateLabel}
                </strong>
              </div>
              {prediction.savedWeeks > 0 ? (
                <p className="pt-0.5 text-[10px] text-emerald-700">
                  ⚡ Nhanh hơn <strong>{prediction.savedWeeks} tuần</strong> so với
                  nhịp mặc định!
                </p>
              ) : (
                <p className="pt-0.5 text-[10px] italic text-slate-500">
                  {rank.quote}
                </p>
              )}
            </div>
          ) : (
            <p className="border-t border-slate-100 pt-1.5 text-[11px] font-bold text-emerald-700">
              🎉 Đã hoàn thành toàn bộ {stats.totalProblems} bài!
            </p>
          )}
        </div>
      )}

      <Link
        href="/topics"
        className="mt-2 flex items-center justify-between rounded-xl border border-blue-200/80 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 transition-colors hover:bg-blue-50"
      >
        <span>Xem {stats.totalTopics} chuyên đề</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
