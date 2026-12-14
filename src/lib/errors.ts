import { NextResponse } from "next/server";
import { ZodError } from "zod";
export class ApiError extends Error {
  status: number; code: string; details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message); this.status = status; this.code = code; this.details = details;
  }
}
export const badRequest = (m = "Bad request", d?: unknown) => new ApiError(400, "bad_request", m, d);
export const unauthorized = (m = "Authentication required") => new ApiError(401, "unauthorized", m);
export const forbidden = (m = "Forbidden") => new ApiError(403, "forbidden", m);
export const notFound = (m = "Not found") => new ApiError(404, "not_found", m);
export const conflict = (m = "Conflict") => new ApiError(409, "conflict", m);
export const gone = (m = "Gone") => new ApiError(410, "gone", m);
export function ok<T>(data: T, meta?: Record<string, unknown>, status = 200) {
  return NextResponse.json({ ok: true, data, ...(meta ? { meta } : {}) }, { status });
}
export function handleError(e: unknown): NextResponse {
  if (e instanceof ApiError) {
    return NextResponse.json({ ok: false, error: { code: e.code, message: e.message, ...(e.details !== undefined ? { details: e.details } : {}) } }, { status: e.status });
  }
  if (e instanceof ZodError) {
    return NextResponse.json({ ok: false, error: { code: "validation", message: "Validation failed", details: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) } }, { status: 400 });
  }
  const err = e as { code?: number; name?: string };
  if (err?.code === 11000) return NextResponse.json({ ok: false, error: { code: "conflict", message: "Resource already exists" } }, { status: 409 });
  if (err?.name === "CastError") return NextResponse.json({ ok: false, error: { code: "bad_request", message: "Invalid identifier" } }, { status: 400 });
  console.error("[api]", e);
  return NextResponse.json({ ok: false, error: { code: "internal", message: "Internal server error" } }, { status: 500 });
}
export async function withErrors(fn: () => Promise<NextResponse>): Promise<NextResponse> {
  try { return await fn(); } catch (e) { return handleError(e); }
}
