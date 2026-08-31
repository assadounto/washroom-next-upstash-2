import { NextResponse } from "next/server";
import { getInside } from "@/lib/data";
import { requireAdminApi } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const inside = await getInside();
  return NextResponse.json({ success: true, inside });
}
