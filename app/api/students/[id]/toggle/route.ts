import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";
import { keys } from "@/lib/keys";
import { getStudent } from "@/lib/data";
import { errorJson } from "@/lib/http";
import { requireAdminApi } from "@/lib/admin-auth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const { id } = await context.params;
  const student = await getStudent(id);
  if (!student) return errorJson("Student not found.", 404);

  const updated = { ...student, active: !student.active };
  await redis.set(keys.student(id), updated);

  return NextResponse.json({
    success: true,
    message: updated.active ? "Student enabled." : "Student disabled.",
    student: updated,
  });
}
