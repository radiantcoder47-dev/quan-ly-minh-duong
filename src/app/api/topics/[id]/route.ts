import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStudentPin, validateEditReason } from "@/lib/auth";
import { demoDeleteTopic, demoUpdateTopic } from "@/lib/demo-store";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { sendAuditAlert } from "@/lib/telegram";
import { formatVNDayLabel, getVNNow } from "@/lib/time";
import type { Topic } from "@/lib/types";

const patchTopicSchema = z.object({
  subject: z.string().trim().min(1).optional(),
  title: z.string().trim().min(2).optional(),
  problem_url: z.string().trim().nullable().optional(),
  total_problems: z.coerce.number().int().min(1).max(500).optional(),
  completed_indices: z.record(z.string(), z.string()).optional(),
  edit_reason: z.string(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireStudentPin(req);
  if (authError) return authError;

  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = patchTopicSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const editReason = validateEditReason(parsed.data.edit_reason);
    if (!editReason) {
      return NextResponse.json(
        { error: "Lý do chỉnh sửa chuyên đề phải có ít nhất 10 ký tự." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const updated = demoUpdateTopic(id, {
        subject: parsed.data.subject,
        title: parsed.data.title,
        problem_url:
          parsed.data.problem_url !== undefined
            ? parsed.data.problem_url || null
            : undefined,
        total_problems: parsed.data.total_problems,
        completed_indices: parsed.data.completed_indices,
        edit_reason: editReason,
      });
      if (!updated) {
        return NextResponse.json(
          { error: "Không tìm thấy chuyên đề." },
          { status: 404 }
        );
      }
      return NextResponse.json({ topic: updated, demoMode: true });
    }

    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await supabase
      .from("topics")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchErr || !existing) {
      return NextResponse.json(
        { error: "Không tìm thấy chuyên đề." },
        { status: 404 }
      );
    }

    const prev = existing as Topic;
    const nextTotal = parsed.data.total_problems ?? prev.total_problems;
    const rawCompleted =
      parsed.data.completed_indices ?? prev.completed_indices ?? {};

    // Lọc chỉ giữ các bài <= nextTotal
    const filteredCompleted: Record<string, string> = {};
    for (const [k, v] of Object.entries(rawCompleted)) {
      const idx = Number(k);
      if (idx >= 1 && idx <= nextTotal) {
        filteredCompleted[k] = v;
      }
    }

    const completedCount = Object.keys(filteredCompleted).length;
    const nextStatus =
      completedCount >= nextTotal ? "completed" : "in_progress";

    const nextSubject = parsed.data.subject ?? prev.subject;
    const nextTitle = parsed.data.title ?? prev.title;
    const nextUrl =
      parsed.data.problem_url !== undefined
        ? parsed.data.problem_url || null
        : prev.problem_url;

    const { data: updated, error: updateErr } = await supabase
      .from("topics")
      .update({
        subject: nextSubject,
        title: nextTitle,
        problem_url: nextUrl,
        total_problems: nextTotal,
        completed_indices: filteredCompleted,
        status: nextStatus,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateErr || !updated) {
      return NextResponse.json(
        { error: updateErr?.message ?? "Không thể cập nhật chuyên đề" },
        { status: 500 }
      );
    }

    const prevCount = Object.keys(prev.completed_indices ?? {}).length;
    const vnNow = getVNNow();
    const dayLabel = formatVNDayLabel(vnNow.dateStr);
    const changeSummary =
      `Cập nhật chuyên đề [${nextSubject}] "${nextTitle}": ` +
      `tiến độ ${prevCount}/${prev.total_problems} → ${completedCount}/${nextTotal} bài`;

    await supabase.from("schedule_audit_logs").insert({
      action_type: "UPDATE_TOPIC",
      subject: nextSubject,
      day_label: dayLabel,
      change_summary: changeSummary,
      edit_reason: editReason,
    });

    await sendAuditAlert({
      changeSummary,
      editReason,
      dayLabel,
    });

    return NextResponse.json({ topic: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lỗi server" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = requireStudentPin(req);
  if (authError) return authError;

  try {
    const { id } = await params;
    const body = (await req.json().catch(() => ({}))) as {
      edit_reason?: string;
    };
    const editReason = validateEditReason(body?.edit_reason);
    if (!editReason) {
      return NextResponse.json(
        { error: "Lý do xóa chuyên đề phải có ít nhất 10 ký tự." },
        { status: 400 }
      );
    }

    if (!isSupabaseConfigured()) {
      const deleted = demoDeleteTopic(id, editReason);
      if (!deleted) {
        return NextResponse.json(
          { error: "Không tìm thấy chuyên đề." },
          { status: 404 }
        );
      }
      return NextResponse.json({ deleted: true, demoMode: true });
    }

    const supabase = getSupabaseAdmin();
    const { data: existing } = await supabase
      .from("topics")
      .select("*")
      .eq("id", id)
      .single();

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy chuyên đề." },
        { status: 404 }
      );
    }

    const { error } = await supabase.from("topics").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const vnNow = getVNNow();
    const dayLabel = formatVNDayLabel(vnNow.dateStr);
    const changeSummary = `Xóa chuyên đề [${existing.subject}] "${existing.title}"`;

    await supabase.from("schedule_audit_logs").insert({
      action_type: "UPDATE_TOPIC",
      subject: existing.subject,
      day_label: dayLabel,
      change_summary: changeSummary,
      edit_reason: editReason,
    });

    await sendAuditAlert({
      changeSummary,
      editReason,
      dayLabel,
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lỗi server" },
      { status: 500 }
    );
  }
}
