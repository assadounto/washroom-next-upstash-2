import { NextResponse } from "next/server";
import {
  adminSessionCookie,
  createAdminSessionToken,
  validateAdminCredentials,
} from "@/lib/admin-auth";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const username = String(body.username ?? "");
  const password = String(body.password ?? "");

  if (!validateAdminCredentials(username, password)) {
    return NextResponse.json(
      { success: false, message: "Invalid admin username or password." },
      { status: 401 },
    );
  }

  const response = NextResponse.json({ success: true, message: "Signed in." });
  response.cookies.set(adminSessionCookie(createAdminSessionToken()));
  return response;
}
