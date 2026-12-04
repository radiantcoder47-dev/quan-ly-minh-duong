import { NextResponse } from "next/server";
import { verifyStudentPin } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { pin?: string };
    const valid = verifyStudentPin(body?.pin);
    return NextResponse.json({ valid });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Dữ liệu không hợp lệ." },
      { status: 400 }
    );
  }
}
