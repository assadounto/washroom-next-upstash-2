import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const COOKIE_NAME = "washroom_admin_session";
const SESSION_SECONDS = 8 * 60 * 60;

function adminUsername() {
  return process.env.ADMIN_USERNAME || "admin";
}

function adminPassword() {
  return process.env.ADMIN_PASSWORD || "washroom2026";
}

function sessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || "change-this-demo-session-secret";
}

function sign(payload: string) {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string) {
  const aBuffer = Buffer.from(a);
  const bBuffer = Buffer.from(b);
  return aBuffer.length === bBuffer.length && timingSafeEqual(aBuffer, bBuffer);
}

export function validateAdminCredentials(username: string, password: string) {
  return safeEqual(username, adminUsername()) && safeEqual(password, adminPassword());
}

export function createAdminSessionToken() {
  const payload = Buffer.from(
    JSON.stringify({ username: adminUsername(), exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS }),
  ).toString("base64url");

  return `${payload}.${sign(payload)}`;
}

export function verifyAdminSessionToken(token?: string | null) {
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return false;

  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      username?: string;
      exp?: number;
    };
    return decoded.username === adminUsername() && Number(decoded.exp) > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export async function isAdminAuthenticated() {
  const store = await cookies();
  return verifyAdminSessionToken(store.get(COOKIE_NAME)?.value);
}

export async function requireAdminApi() {
  if (await isAdminAuthenticated()) return null;
  return NextResponse.json({ success: false, message: "Admin authentication required." }, { status: 401 });
}

export function adminSessionCookie(token: string) {
  return {
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  };
}

export function clearAdminSessionCookie() {
  return {
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}
