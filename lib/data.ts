// @ts-nocheck
import { redis } from "@/lib/redis";
import { keys } from "@/lib/keys";
import type { Student, Visit } from "@/lib/types";

export function normalizeStudentNumber(value: string) {
  return value.trim().replace(/\s+/g, " ").toUpperCase();
}

export function parseQrToken(raw: string) {
  const value = raw.trim();
  if (value.toUpperCase().startsWith("WASHROOM:")) {
    return value.slice("WASHROOM:".length).trim();
  }
  return value;
}

export async function getStudent(id: string): Promise<Student | null> {
  return redis.get<Student>(keys.student(id));
}

export async function getVisit(id: string): Promise<Visit | null> {
  return redis.get<Visit>(keys.visit(id));
}

export async function getStudents(limit = 200): Promise<Student[]> {
  const ids = await redis.zrange<string>(
    keys.studentsIndex,
    0,
    Math.max(0, limit - 1),
    {
      rev: true,
    },
  );
  if (!ids.length) return [];
  const rows = await Promise.all(ids.map((id) => getStudent(id)));
  return rows.filter((row): row is Student => Boolean(row));
}

export async function getVisits(limit = 100): Promise<Visit[]> {
  const ids = await redis.zrange<string>(
    keys.visitsIndex,
    0,
    Math.max(0, limit - 1),
    {
      rev: true,
    },
  );
  if (!ids.length) return [];
  const rows = await Promise.all(ids.map((id) => getVisit(id)));
  return rows.filter((row): row is Visit => Boolean(row));
}

export async function getInside(): Promise<
  Array<{ student: Student; visit: Visit }>
> {
  const studentIds = await redis.smembers(keys.insideIndex);
  if (!studentIds.length) return [];

  const rows = await Promise.all(
    studentIds.map(async (studentId) => {
      const [student, visitId] = await Promise.all([
        getStudent(studentId),
        redis.get<string>(keys.insideStudent(studentId)),
      ]);
      if (!student || !visitId) return null;
      const visit = await getVisit(visitId);
      if (!visit) return null;
      return { student, visit };
    }),
  );

  return rows
    .filter((row): row is { student: Student; visit: Visit } => Boolean(row))
    .sort(
      (a, b) => Date.parse(b.visit.entered_at) - Date.parse(a.visit.entered_at),
    );
}
