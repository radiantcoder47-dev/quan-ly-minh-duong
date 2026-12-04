import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStudentPin } from "@/lib/auth";
import { demoCreateSlot, demoGetSchedule } from "@/lib/demo-store";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import {
  addDays,
  formatTimeHHMM,
  getDateForWeekDay,
  getVNNow,
  getWeekStartDate,
  timeToMinutes,
} from "@/lib/time";
import type { ScheduleSlot, SessionLog, Topic } from "@/lib/types";

const createSlotSchema = z.object({
  week_start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  day_of_week: z.coerce.number().int().min(2).max(8),
  start_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  end_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  subject: z.string().trim().min(1, "Vui lòng chọn môn học"),
  slot_type: z.enum(["fixed", "study"]),
  topic_id: z.string().uuid().nullable().optional(),
  target_count: z.coerce.number().int().min(0).max(200).optional(),
  target_indices: z.array(z.coerce.number().int().min(1)).optional(),
  notes: z.string().trim().nullable().optional(),
  edit_reason: z.string().optional(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const vnNow = getVNNow();
    const rawWeekStart = searchParams.get("weekStart") || vnNow.weekStartDate;
    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        ...demoGetSchedule(rawWeekStart),
        demoMode: true,
      });
    }
    const weekStartDate = getWeekStartDate(rawWeekStart);
    const weekEndDate = addDays(weekStartDate, 6);

    const supabase = getSupabaseAdmin();
    const { data: slotsData, error: slotsErr } = await supabase
      .from("schedule_slots")
      .select("*, topic:topics(*)")
      .eq("week_start_date", weekStartDate)
      .order("day_of_week", { ascending: true })
      .order("start_time", { ascending: true });

    if (slotsErr) {
      return NextResponse.json({ error: slotsErr.message }, { status: 500 });
    }

    const slots = (slotsData ?? []) as Array<
      ScheduleSlot & { topic: Topic | null }
    >;
    const slotIds = slots.map((s) => s.id);

    const sessionMap = new Map<string, SessionLog>();
    if (slotIds.length > 0) {
      const { data: logsData } = await supabase
        .from("session_logs")
        .select("*")
        .in("slot_id", slotIds)
        .gte("date", weekStartDate)
        .lte("date", weekEndDate);

      for (const log of (logsData ?? []) as SessionLog[]) {
        sessionMap.set(`${log.slot_id}:${log.date}`, log);
      }
    }

    const enrichedSlots = slots.map((slot) => {
      const slotDate = getDateForWeekDay(
        slot.week_start_date,
        slot.day_of_week
      );
      return {
        ...slot,
        start_time: formatTimeHHMM(slot.start_time),
        end_time: formatTimeHHMM(slot.end_time),
        slot_date: slotDate,
        session_log: sessionMap.get(`${slot.id}:${slotDate}`) ?? null,
      };
    });

    return NextResponse.json({
      weekStartDate,
      weekEndDate,
      todayDate: vnNow.dateStr,
      slots: enrichedSlots,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Lỗi tải thời khóa biểu",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const authError = requireStudentPin(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const parsed = createSlotSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu ca học không hợp lệ" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (timeToMinutes(data.end_time) <= timeToMinutes(data.start_time)) {
      return NextResponse.json(
        { error: "Giờ kết thúc phải lớn hơn giờ bắt đầu." },
        { status: 400 }
      );
    }

    const weekStartDate = getWeekStartDate(data.week_start_date);
    const isStudy = data.slot_type === "study";
    const uniqueIndices = isStudy
      ? Array.from(new Set(data.target_indices ?? [])).sort((a, b) => a - b)
      : [];
    const targetCount = isStudy
      ? uniqueIndices.length > 0
        ? uniqueIndices.length
        : data.target_count ?? 0
      : 0;

    if (!isSupabaseConfigured()) {
      const slot = demoCreateSlot({
        week_start_date: weekStartDate,
        day_of_week: data.day_of_week,
        start_time: data.start_time,
        end_time: data.end_time,
        subject: data.subject,
        slot_type: data.slot_type,
        topic_id: isStudy ? data.topic_id ?? null : null,
        target_count: targetCount,
        target_indices: uniqueIndices,
        notes: data.notes || null,
      });
      return NextResponse.json({ slot, demoMode: true }, { status: 201 });
    }

    const supabase = getSupabaseAdmin();
    const { data: created, error } = await supabase
      .from("schedule_slots")
      .insert({
        week_start_date: weekStartDate,
        day_of_week: data.day_of_week,
        start_time: formatTimeHHMM(data.start_time),
        end_time: formatTimeHHMM(data.end_time),
        subject: data.subject,
        slot_type: data.slot_type,
        topic_id: isStudy ? data.topic_id ?? null : null,
        target_count: targetCount,
        target_indices: uniqueIndices,
        notes: data.notes || null,
      })
      .select("*, topic:topics(*)")
      .single();

    if (error || !created) {
      return NextResponse.json(
        { error: error?.message ?? "Không thể thêm ca học" },
        { status: 500 }
      );
    }

    // Tạo ca mới không ghi vào Nhật ký chỉnh sửa (chỉ ghi khi chỉnh sửa lịch trong tuần)
    return NextResponse.json({ slot: created }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lỗi server" },
      { status: 500 }
    );
  }
}
