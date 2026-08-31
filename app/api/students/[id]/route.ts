import { NextResponse } from "next/server";
import { getStudent } from "@/lib/data";
import { errorJson } from "@/lib/http";
import { requireAdminApi } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const { id } = await context.params;
  const student = await getStudent(id);
  if (!student) return errorJson("Student not found.", 404);

  return NextResponse.json({
    success: true,
    student,
    qr_value: `WASHROOM:${student.qr_token}`,
  });
}
