import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";
import { keys } from "@/lib/keys";
import { getStudents, normalizeStudentNumber } from "@/lib/data";
import { errorJson } from "@/lib/http";
import type { Student } from "@/lib/types";
import { requireAdminApi } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const students = await getStudents();
  return NextResponse.json({ success: true, students });
}

export async function POST(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const body = await request.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  const studentNumber = normalizeStudentNumber(String(body.student_number ?? ""));
  const department = String(body.department ?? "").trim();

  if (!name || !studentNumber) {
    return errorJson("Name and student number are required.", 422);
  }

  const duplicate = await redis.get<string>(keys.studentNumber(studentNumber));
  if (duplicate) {
    return errorJson("That student number is already registered.", 409);
  }

  const id = `stu_${randomUUID()}`;
  const qrToken = randomUUID();
  const now = new Date().toISOString();

  const student: Student = {
    id,
    name,
    student_number: studentNumber,
    department,
    qr_token: qrToken,
    active: true,
    created_at: now,
  };

  const tx = redis.multi();
  tx.set(keys.student(id), student);
  tx.set(keys.studentToken(qrToken), id);
  tx.set(keys.studentNumber(studentNumber), id);
  tx.zadd(keys.studentsIndex, { score: Date.now(), member: id });
  await tx.exec();

  return NextResponse.json(
    {
      success: true,
      message: "Student registered successfully.",
      student,
      qr_value: `WASHROOM:${qrToken}`,
    },
    { status: 201 },
  );
}
