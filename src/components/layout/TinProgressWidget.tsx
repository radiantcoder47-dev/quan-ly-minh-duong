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
      badgeClass: "bg-amber-400/20 text-amber-200 border-amber-300/40",
      quote: "Tuyệt đỉnh! Sẵn sàng bước vào kỳ thi Quốc gia!",
    };
  }
  if (percent >= 85) {
    return {
      label: "👑 Sắp Chạm Đỉnh",
      badgeClass: "bg-amber-400/20 text-amber-200 border-amber-300/40",
      quote: "Cờ đích ngay trước mắt, bứt tốc chặng cuối!",
    };
  }
  if (percent >= 60) {
    return {
      label: "🚀 Săn Giải QG",
      badgeClass: "bg-emerald-400/20 text-emerald-200 border-emerald-300/40",
      quote: "Đã vượt quá nửa núi, phong độ rất ổn định!",
    };
  }
  if (percent >= 35) {
    return {
      label: "🔥 Chiến Binh OI",
      badgeClass: "bg-cyan-400/20 text-cyan-200 border-cyan-300/40",
      quote: "Mỗi bài AC là một bước tiến tới Giải Nhì!",
    };
  }
  if (percent >= 15) {
    return {
      label: "⚡ Tăng Tốc",
      badgeClass: "bg-sky-400/20 text-sky-200 border-sky-300/40",
      quote: "Đà leo núi đang lên, giữ nhịp đều mỗi ngày!",
    };
  }
  return {
    label: "🌱 Khởi Động",
    badgeClass: "bg-indigo-400/20 text-indigo-200 border-indigo-300/40",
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
    <div className="overflow-hidden rounded-2xl border border-indigo-500/30 bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 p-3 text-white shadow-sm">
      {/* Header Rank */}
      <div className="flex items-center justify-between gap-1">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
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

      {/* Minh họa SVG Hành trình Leo núi Tin học */}
      <div className="mt-2 overflow-hidden rounded-xl border border-white/10 bg-slate-950/55">
        <svg
          viewBox="0 0 216 112"
          className="block h-auto w-full"
          role="img"
          aria-label={`Hành trình Tin học đã đạt ${stats.percent}%`}
        >
          <defs>
            <linearGradient id="voiSkyGlow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="55%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#042f2e" />
            </linearGradient>
            <linearGradient id="voiMountainBack" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#312e81" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="voiMountainFront" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
            <linearGradient id="voiTrailGlow" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="55%" stopColor="#2dd4bf" />
              <stop offset="100%" stopColor="#facc15" />
            </linearGradient>
          </defs>

          <rect width="216" height="112" fill="url(#voiSkyGlow)" />

          {/* Các ngôi sao lấp lánh */}
          <circle cx="26" cy="18" r="1.1" fill="#e0f2fe" opacity="0.8" />
          <circle cx="58" cy="12" r="0.8" fill="#c7d2fe" opacity="0.65" />
          <circle cx="94" cy="22" r="1.2" fill="#fde68a" opacity="0.85" />
          <circle cx="132" cy="14" r="0.9" fill="#bae6fd" opacity="0.7" />
          <circle cx="164" cy="10" r="1" fill="#fef08a" opacity="0.75" />
          <circle cx="200" cy="30" r="0.9" fill="#a5f3fc" opacity="0.7" />

          {/* Ánh cực quang trên đỉnh núi */}
          <ellipse
            cx="176"
            cy="24"
            rx="34"
            ry="12"
            fill="#38bdf8"
            opacity="0.14"
          />

          {/* Dãy núi lớp sau */}
          <path
            d="M0 112 L0 86 L42 64 L82 78 L128 40 L184 22 L216 52 L216 112 Z"
            fill="url(#voiMountainBack)"
          />
          {/* Dãy núi lớp trước */}
          <path
            d="M0 112 L0 98 L48 82 L94 72 L138 52 L184 26 L216 66 L216 112 Z"
            fill="url(#voiMountainFront)"
          />

          {/* Cờ đỉnh VOI 27 */}
          <line
            x1="184"
            y1="22"
            x2="184"
            y2="6"
            stroke="#fde047"
            strokeWidth="1.5"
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
            stroke="#64748b"
            strokeWidth="2"
            strokeDasharray="3 3"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* Đoạn đường đã chinh phục phát sáng */}
          <polyline
            points={progressedLine}
            fill="none"
            stroke="url(#voiTrailGlow)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* 4 Cột mốc % trên đường */}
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
                  r="2.4"
                  fill={reached ? "#facc15" : "#334155"}
                  stroke={reached ? "#fef08a" : "#64748b"}
                  strokeWidth="1"
                />
                <text
                  x={m.pt.x}
                  y={m.pt.y + 9.5}
                  textAnchor="middle"
                  fill={reached ? "#fde68a" : "#94a3b8"}
                  fontSize="6"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {m.label}
                </text>
              </g>
            );
          })}

          {/* Điểm vị trí hiện tại (nhịp đập phát sáng) */}
          <circle
            cx={climber.x}
            cy={climber.y}
            r="7"
            fill="#38bdf8"
            opacity="0.28"
          />
          <circle
            cx={climber.x}
            cy={climber.y}
            r="3.8"
            fill="#22d3ee"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
        </svg>
      </div>

      {/* Chỉ số tiến độ tổng */}
      <div className="mt-2.5 space-y-1.5">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-extrabold tracking-tight text-white">
            {stats.completedProblems}
            <span className="text-xs font-semibold text-slate-300">
              /{stats.totalProblems} bài TIN
            </span>
          </span>
          <span className="font-mono text-xs font-bold text-cyan-300">
            {stats.percent}%
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            style={{ width: `${Math.min(100, Math.max(2, stats.percent))}%` }}
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-300 transition-all duration-500"
          />
        </div>

        <div className="flex items-center justify-between text-[10.5px] text-slate-300">
          <span>
            Xong <strong className="text-white">{stats.completedTopics}</strong>/
            {stats.totalTopics} chuyên đề
          </span>
          <span>
            Còn <strong className="text-amber-300">{stats.remainingProblems}</strong> bài
          </span>
        </div>
      </div>

      {/* Dự đoán thời gian về đích */}
      {prediction && (
        <div className="mt-2.5 space-y-2 rounded-xl border border-white/10 bg-white/5 p-2.5">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-200">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              Tốc độ/tuần:
            </span>
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-1 py-0.5 ring-1 ring-white/15">
              <button
                type="button"
                aria-label="Giảm số bài mỗi tuần"
                onClick={() => {
                  setPaceCustomized(true);
                  setPace((p) => Math.max(1, p - 1));
                }}
                className="rounded p-0.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="min-w-[38px] text-center font-mono text-[11px] font-bold text-cyan-300">
                {pace} bài
              </span>
              <button
                type="button"
                aria-label="Tăng số bài mỗi tuần"
                onClick={() => {
                  setPaceCustomized(true);
                  setPace((p) => Math.min(60, p + 1));
                }}
                className="rounded p-0.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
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
                      ? "border-cyan-400/70 bg-cyan-400/20 text-cyan-200"
                      : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}

          {stats.remainingProblems > 0 ? (
            <div className="space-y-0.5 border-t border-white/10 pt-1.5 text-[11px]">
              <div className="flex items-center justify-between text-slate-300">
                <span>Dự kiến hoàn thành:</span>
                <strong className="font-mono text-amber-300">
                  ~{prediction.weeksLeft} tuần
                </strong>
              </div>
              <div className="flex items-center justify-between text-slate-200">
                <span className="inline-flex items-center gap-1">
                  <CalendarCheck className="h-3 w-3 text-emerald-400" />
                  Về đích ngày:
                </span>
                <strong className="font-mono text-emerald-300">
                  {prediction.finishDateLabel}
                </strong>
              </div>
              {prediction.savedWeeks > 0 ? (
                <p className="pt-0.5 text-[10px] text-emerald-300/90">
                  ⚡ Nhanh hơn <strong>{prediction.savedWeeks} tuần</strong> so với
                  nhịp mặc định!
                </p>
              ) : (
                <p className="pt-0.5 text-[10px] italic text-indigo-200/80">
                  {rank.quote}
                </p>
              )}
            </div>
          ) : (
            <p className="border-t border-white/10 pt-1.5 text-[11px] font-bold text-amber-300">
              🎉 Đã hoàn thành toàn bộ {stats.totalProblems} bài!
            </p>
          )}
        </div>
      )}

      <Link
        href="/topics"
        className="mt-2 flex items-center justify-between rounded-xl bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200 transition-colors hover:bg-white/15 hover:text-white"
      >
        <span>Xem {stats.totalTopics} chuyên đề</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
