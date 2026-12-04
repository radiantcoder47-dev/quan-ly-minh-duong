"use client";

import React from "react";
import { CheckCircle2, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { PixelTag } from "@/components/layout/PixelOverlayBadge";
import { useTelegram } from "@/components/layout/TelegramProvider";
import { ProblemGrid } from "@/components/topics/ProblemGrid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useViewportLayout } from "@/contexts/ViewportLayoutContext";
import { getSubjectStyle } from "@/lib/constants";
import type { TopicWithSchedule } from "@/lib/types";

interface TopicCardProps {
  topic: TopicWithSchedule;
  isStudent: boolean;
  onEdit: (topic: TopicWithSchedule) => void;
  onDelete: (topic: TopicWithSchedule) => void;
  onToggleProblem: (
    topic: TopicWithSchedule,
    problemNumber: number,
    currentlyDone: boolean
  ) => void;
}

export function TopicCard({
  topic,
  isStudent,
  onEdit,
  onDelete,
  onToggleProblem,
}: TopicCardProps) {
  const { openExternalUrl } = useTelegram();
  const { metrics } = useViewportLayout();
  const style = getSubjectStyle(topic.subject);
  const completedCount = Object.keys(topic.completed_indices ?? {}).length;
  const pct =
    topic.total_problems > 0
      ? Math.round((completedCount / topic.total_problems) * 100)
      : 0;
  const isCompleted =
    topic.status === "completed" || completedCount >= topic.total_problems;

  return (
    <Card
      style={{ width: `${metrics.topicCardWidth}px` }}
      className={`border-l-4 ${style.borderClass}`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge className={style.badgeClass}>{topic.subject}</Badge>
              {isCompleted ? (
                <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" /> Hoàn thành
                </Badge>
              ) : (
                <Badge className="border-blue-200 bg-blue-50 text-blue-700">
                  Đang học
                </Badge>
              )}
              <PixelTag label="Card" width={metrics.topicCardWidth} />
            </div>
            <CardTitle className="text-base text-slate-900">
              {topic.title}
            </CardTitle>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {topic.problem_url && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => openExternalUrl(topic.problem_url!)}
                title="Mở đề bài"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Đề bài</span>
              </Button>
            )}
            {isStudent && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit(topic)}
                  aria-label="Sửa chuyên đề"
                >
                  <Pencil className="h-4 w-4 text-slate-600" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(topic)}
                  aria-label="Xóa chuyên đề"
                >
                  <Trash2 className="h-4 w-4 text-rose-600" />
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="space-y-1.5 pt-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-600">
              Tiến độ: {completedCount}/{topic.total_problems} bài
            </span>
            <span
              className={isCompleted ? "text-emerald-600" : "text-blue-600"}
            >
              {pct}%
            </span>
          </div>
          <Progress
            value={pct}
            indicatorClassName={isCompleted ? "bg-emerald-500" : "bg-blue-600"}
          />
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <ProblemGrid
          totalProblems={topic.total_problems}
          completedIndices={topic.completed_indices ?? {}}
          scheduledThisWeek={topic.scheduled_indices_this_week ?? {}}
          canEdit={isStudent}
          onRequestToggle={(num, currentlyDone) =>
            onToggleProblem(topic, num, currentlyDone)
          }
        />
      </CardContent>
    </Card>
  );
}
