import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";
import { keys } from "@/lib/keys";
import { getVisits } from "@/lib/data";
import { requireAdminApi } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;
  const [students, inside, visits, completed, recent] = await Promise.all([
    redis.zcard(keys.studentsIndex),
    redis.scard(keys.insideIndex),
    redis.zcard(keys.visitsIndex),
    redis.get<number>(keys.completedCount),
    getVisits(6),
  ]);

  return NextResponse.json({
    success: true,
    stats: {
      students,
      inside,
      visits,
      completed: completed ?? 0,
    },
    recent,
  });
}
