import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    success: true,
    service: "washroom-access",
    time: new Date().toISOString(),
  });
}
