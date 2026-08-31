import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";
import { keys } from "@/lib/keys";
import { errorJson } from "@/lib/http";
import type { DoorCommand } from "@/lib/types";

export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function GET(request: Request) {
  const expected = process.env.DEVICE_API_KEY ?? "";
  const supplied = request.headers.get("x-device-key") ?? "";
  if (!expected || !safeEqual(expected, supplied)) {
    return errorJson("Unauthorized device.", 401);
  }

  const { searchParams } = new URL(request.url);
  const deviceId = String(searchParams.get("device_id") ?? "").trim();
  if (!deviceId) return errorJson("device_id is required.", 422);

  const command = await redis.lpop<DoorCommand>(keys.commandQueue(deviceId));
  return NextResponse.json({ success: true, command: command ?? null });
}
