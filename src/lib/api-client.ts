export type ApiResult<T> = { ok: true; data: T; meta?: Record<string, unknown> } | { ok: false; error: { code: string; message: string; details?: unknown } };
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  const res = await fetch(path, { credentials: "same-origin", headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) }, ...init });
  const body = (await res.json().catch(() => null)) as ApiResult<T> | null;
  if (!body) return { ok: false, error: { code: "network", message: `Request failed (${res.status})` } };
  return body;
}
export const fmtMoney = (cents: number) => cents === 0 ? "Free" : `$${(cents / 100).toFixed(2)}`;
export const fmtPrice = (cents: number) => `$${(cents / 100).toFixed(2)}`;
