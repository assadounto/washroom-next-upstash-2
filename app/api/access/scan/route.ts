import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { redis } from "@/lib/redis";
import { keys } from "@/lib/keys";
import { getStudent, getVisit, parseQrToken } from "@/lib/data";
import { errorJson } from "@/lib/http";
import type { DoorCommand, Visit } from "@/lib/types";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const rawToken = String(body.qr ?? body.token ?? "");
  const token = parseQrToken(rawToken);
  const deviceId = String(body.device_id ?? process.env.NEXT_PUBLIC_DOOR_DEVICE_ID ?? "washroom-1").trim();

  if (!token) return errorJson("QR code is empty.", 422);
  if (!deviceId) return errorJson("Door device is missing.", 422);

  const studentId = await redis.get<string>(keys.studentToken(token));
  if (!studentId) {
    return errorJson("This QR code is not registered.", 404, { access: "denied" });
  }

  const student = await getStudent(studentId);
  if (!student) {
    return errorJson("Student record is missing.", 404, { access: "denied" });
  }
  if (!student.active) {
    return errorJson("This student's access is disabled.", 403, {
      access: "denied",
      student,
    });
  }

  // Prevent a camera from reading one QR repeatedly and creating ENTRY + EXIT instantly.
  const acquired = await redis.set(keys.scanCooldown(student.id), randomUUID(), {
    nx: true,
    ex: 4,
  });
  if (!acquired) {
    return errorJson("QR was just scanned. Try again in a moment.", 429, {
      access: "ignored",
      student,
    });
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const requestId = randomUUID();
  const command: DoorCommand = {
    id: `cmd_${randomUUID()}`,
    action: "unlock",
    request_id: requestId,
    device_id: deviceId,
    requested_at: nowIso,
  };
  const queueKey = keys.commandQueue(deviceId);
  const currentVisitId = await redis.get<string>(keys.insideStudent(student.id));

  if (!currentVisitId) {
    const visit: Visit = {
      id: `visit_${randomUUID()}`,
      student_id: student.id,
      student_name: student.name,
      student_number: student.student_number,
      department: student.department,
      device_id: deviceId,
      entered_at: nowIso,
      exited_at: null,
      status: "inside",
      created_at: nowIso,
      updated_at: nowIso,
    };

    const tx = redis.multi();
    tx.set(keys.visit(visit.id), visit);
    tx.zadd(keys.visitsIndex, { score: now.getTime(), member: visit.id });
    tx.zadd(keys.studentVisits(student.id), { score: now.getTime(), member: visit.id });
    tx.set(keys.insideStudent(student.id), visit.id);
    tx.sadd(keys.insideIndex, student.id);
    tx.rpush(queueKey, command);
    tx.expire(queueKey, 60);
    await tx.exec();

    return NextResponse.json({
      success: true,
      access: "granted",
      action: "entry",
      message: "Entry recorded. Door unlock queued.",
      student,
      visit,
      request_id: requestId,
    });
  }

  const existingVisit = await getVisit(currentVisitId);
  if (!existingVisit) {
    // Repair stale inside state instead of trapping the student forever.
    await redis.del(keys.insideStudent(student.id));
    await redis.srem(keys.insideIndex, student.id);
    return errorJson("Inside-state was repaired. Please scan again.", 409, {
      access: "retry",
      student,
    });
  }

  const visit: Visit = {
    ...existingVisit,
    exited_at: nowIso,
    status: "completed",
    updated_at: nowIso,
  };

  const tx = redis.multi();
  tx.set(keys.visit(visit.id), visit);
  tx.del(keys.insideStudent(student.id));
  tx.srem(keys.insideIndex, student.id);
  tx.incr(keys.completedCount);
  tx.rpush(queueKey, command);
  tx.expire(queueKey, 60);
  await tx.exec();

  return NextResponse.json({
    success: true,
    access: "granted",
    action: "exit",
    message: "Exit recorded. Door unlock queued.",
    student,
    visit,
    request_id: requestId,
    duration_seconds: Math.max(0, Math.round((now.getTime() - Date.parse(visit.entered_at)) / 1000)),
  });
}
