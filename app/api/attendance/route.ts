import { NextResponse } from "next/server";
import { getVisits } from "@/lib/data";
import { requireAdminApi } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const { searchParams } = new URL(request.url);
  const limit = Math.min(300, Math.max(1, Number(searchParams.get("limit") || 100)));
  const visits = await getVisits(limit);
  return NextResponse.json({ success: true, visits });
}
