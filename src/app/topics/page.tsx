"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, BookPlus, Plus, RefreshCw } from "lucide-react";
import { AddSubjectModal } from "@/components/shared/AddSubjectModal";
import { ReasonModal } from "@/components/shared/ReasonModal";
import { TopicCard } from "@/components/topics/TopicCard";
import { TopicFormModal } from "@/components/topics/TopicFormModal";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useViewportLayout } from "@/contexts/ViewportLayoutContext";
import { SUBJECT_OPTIONS, TOPIC_SUBJECT_OPTIONS } from "@/lib/constants";
import { mergeSubjectOptions, useCustomSubjects } from "@/lib/custom-subjects";
import { sortTopicsForDisplay } from "@/lib/study-helpers";
import { getVNNow } from "@/lib/time";
import type { TopicWithSchedule } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function TopicsPage() {
  const { isStudent, authHeaders } = useAuth();
  const { toast } = useToast();
  const { metrics } = useViewportLayout();
  const [topics, setTopics] = useState<TopicWithSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterSubject, setFilterSubject] = useState<string>("ALL");

  const [formOpen, setFormOpen] = useState(false);
  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<TopicWithSchedule | null>(
    null
  );
  const { customSubjects } = useCustomSubjects();

  const filterSubjectOptions = useMemo(
    () =>
      mergeSubjectOptions(
        TOPIC_SUBJECT_OPTIONS,
        customSubjects,
        topics.map((t) => t.subject),
        { excludeFixedCustom: true }
      ),
    [customSubjects, topics]
  );

  const allExistingSubjects = useMemo(
    () =>
      mergeSubjectOptions(
        SUBJECT_OPTIONS,
        customSubjects,
        topics.map((t) => t.subject)
      ),
    [customSubjects, topics]
  );

  const [pendingDelete, setPendingDelete] = useState<TopicWithSchedule | null>(
    null
  );
  const [pendingToggle, setPendingToggle] = useState<{
    topic: TopicWithSchedule;
    problemNumber: number;
    currentlyDone: boolean;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadTopics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/topics", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể tải chuyên đề");
      setTopics(data.topics ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi tải dữ liệu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTopics();
  }, [loadTopics]);

  const filteredTopics = useMemo(() => {
    const list =
      filterSubject === "ALL"
        ? topics
        : topics.filter((t) => t.subject === filterSubject);
    return sortTopicsForDisplay(list);
  }, [topics, filterSubject]);

  const summary = useMemo(() => {
    const totalProblems = topics.reduce((a, t) => a + t.total_problems, 0);
    const completedProblems = topics.reduce(
      (a, t) => a + Object.keys(t.completed_indices ?? {}).length,
      0
    );
    const completedTopics = topics.filter(
      (t) =>
        t.status === "completed" ||
        Object.keys(t.completed_indices ?? {}).length >= t.total_problems
    ).length;
    return { totalProblems, completedProblems, completedTopics };
  }, [topics]);

  async function handleSaveTopic(payload: {
    subject: string;
    title: string;
    problem_url: string | null;
    total_problems: number;
    edit_reason: string;
  }) {
    const url = editingTopic
      ? `/api/topics/${editingTopic.id}`
      : "/api/topics";
    const method = editingTopic ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Lưu chuyên đề thất bại");
    await loadTopics();
    window.dispatchEvent(new Event("md-tin-progress-updated"));
  }

  async function handleConfirmDelete(reason: string) {
    if (!pendingDelete) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/topics/${pendingDelete.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({ edit_reason: reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Xóa chuyên đề thất bại");
      setPendingDelete(null);
      toast.success("Đã xóa chuyên đề và cập nhật Nhật ký.");
      await loadTopics();
      window.dispatchEvent(new Event("md-tin-progress-updated"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi xóa chuyên đề");
    } finally {
      setActionLoading(false);
    }
  }

  async function handleConfirmToggleProblem(reason: string) {
    if (!pendingToggle) return;
    setActionLoading(true);
    try {
      const { topic, problemNumber, currentlyDone } = pendingToggle;
      const nextMap = { ...(topic.completed_indices ?? {}) };
      if (currentlyDone) {
        delete nextMap[String(problemNumber)];
      } else {
        nextMap[String(problemNumber)] = getVNNow().dateStr;
      }

      const res = await fetch(`/api/topics/${topic.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          completed_indices: nextMap,
          edit_reason: reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cập nhật bài tập thất bại");
      setPendingToggle(null);
      toast.success("Đã cập nhật tiến độ bài tập.");
      await loadTopics();
      window.dispatchEvent(new Event("md-tin-progress-updated"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi cập nhật");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div style={{ width: `${metrics.contentWidth}px` }} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Kho Chuyên Đề & Bài Tập
          </h2>
          <p className="text-xs text-slate-500">
            Hoàn thành {summary.completedProblems}/{summary.totalProblems} bài •{" "}
            {summary.completedTopics}/{topics.length} chuyên đề xong
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={loadTopics}
            disabled={loading}
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
          {isStudent && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAddSubjectOpen(true)}
              >
                <BookPlus className="h-4 w-4" />
                Thêm môn học
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setEditingTopic(null);
                  setFormOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Thêm chuyên đề
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {["ALL", ...filterSubjectOptions].map((sub) => (
          <button
            key={sub}
            type="button"
            onClick={() => setFilterSubject(sub)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              filterSubject === sub
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            )}
          >
            {sub === "ALL" ? "Tất cả môn" : sub}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div
          style={{
            gridTemplateColumns: `repeat(${metrics.topicCols}, ${metrics.topicCardWidth}px)`,
            gap: `${metrics.topicGap}px`,
          }}
          className="grid"
        >
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              style={{ width: `${metrics.topicCardWidth}px`, height: "180px" }}
              className="animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : filteredTopics.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center">
          <BookOpen className="mb-2 h-10 w-10 text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">
            Chưa có chuyên đề nào trong mục này
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {isStudent
              ? "Bấm 'Thêm chuyên đề' để tạo danh sách bài tập [1..N]."
              : "Chờ học sinh bổ sung chuyên đề mới."}
          </p>
        </div>
      ) : (
        <div
          style={{
            gridTemplateColumns: `repeat(${metrics.topicCols}, ${metrics.topicCardWidth}px)`,
            gap: `${metrics.topicGap}px`,
          }}
          className="grid items-start"
        >
          {filteredTopics.map((topic) => (
            <TopicCard
              key={topic.id}
              topic={topic}
              isStudent={isStudent}
              onEdit={(t) => {
                setEditingTopic(t);
                setFormOpen(true);
              }}
              onDelete={(t) => setPendingDelete(t)}
              onToggleProblem={(t, num, currentlyDone) =>
                setPendingToggle({
                  topic: t,
                  problemNumber: num,
                  currentlyDone,
                })
              }
            />
          ))}
        </div>
      )}

      <TopicFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        initialTopic={editingTopic}
        extraSubjects={topics.map((t) => t.subject)}
        onSubmit={handleSaveTopic}
      />

      <AddSubjectModal
        open={addSubjectOpen}
        onOpenChange={setAddSubjectOpen}
        existingSubjects={allExistingSubjects}
        defaultMode="topic_study"
      />

      <ReasonModal
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={`Xóa chuyên đề "${pendingDelete?.title ?? ""}"?`}
        description="Các ca học cũ từng gắn chuyên đề này sẽ được giữ nguyên giờ học nhưng bỏ liên kết chuyên đề."
        confirmLabel="Xác nhận xóa"
        confirmVariant="destructive"
        loading={actionLoading}
        onConfirm={handleConfirmDelete}
      />

      <ReasonModal
        open={Boolean(pendingToggle)}
        onOpenChange={(open) => !open && setPendingToggle(null)}
        title={
          pendingToggle?.currentlyDone
            ? `Bỏ đánh dấu xong Bài #${pendingToggle.problemNumber}?`
            : `Đánh dấu hoàn thành Bài #${pendingToggle?.problemNumber}?`
        }
        description={`Chuyên đề: ${pendingToggle?.topic.title ?? ""}. Thay đổi này sẽ ghi vào nhật ký minh bạch.`}
        initialReason={
          pendingToggle?.currentlyDone
            ? "Điều chỉnh lại trạng thái bài tập do cần code lại"
            : "Đã tự làm xong bài tập này ngoài giờ ca học"
        }
        loading={actionLoading}
        onConfirm={handleConfirmToggleProblem}
      />
    </div>
  );
}
