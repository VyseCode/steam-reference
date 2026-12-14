import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import mongoose from "mongoose";
export async function GET() {
  try {
    await connectDB();
    const ping = await mongoose.connection.db?.admin().ping();
    return NextResponse.json({ ok: true, data: { status: "ok", db: ping?.ok === 1 ? "up" : "unknown", ts: new Date().toISOString() } });
  } catch {
    return NextResponse.json({ ok: false, error: { code: "unavailable", message: "Database unavailable" } }, { status: 503 });
  }
}
