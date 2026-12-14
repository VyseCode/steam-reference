import { z } from "zod";
export const clampLimit = (v: number | undefined, def = 20, max = 100) => Math.min(max, Math.max(1, v ?? def));
export const clampPage = (v: number | undefined) => Math.min(10000, Math.max(1, v ?? 1));
export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export function pageMeta(total: number, page: number, limit: number) {
  return { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}
export function encodeCursor(createdAt: Date | string, id: string): string {
  return Buffer.from(JSON.stringify({ c: new Date(createdAt).toISOString(), i: id })).toString("base64url");
}
export function decodeCursor(raw: string): { createdAt: Date; id: string } | null {
  try {
    const obj = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as { c?: string; i?: string };
    if (!obj.c || !obj.i || Number.isNaN(Date.parse(obj.c))) return null;
    return { createdAt: new Date(obj.c), id: obj.i };
  } catch { return null; }
}
export function escapeRegex(s: string): string { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
