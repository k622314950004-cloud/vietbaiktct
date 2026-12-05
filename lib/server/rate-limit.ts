import { NextResponse } from "next/server";

type RateEntry = { count: number; resetAt: number };
type RateStoreGlobal = typeof globalThis & { __editorialRateLimits?: Map<string, RateEntry> };

const storeGlobal = globalThis as RateStoreGlobal;
const store = storeGlobal.__editorialRateLimits ?? new Map<string, RateEntry>();
storeGlobal.__editorialRateLimits = store;

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "local";
}

export function enforceRateLimit(request: Request, bucket: string, max: number, windowMs = 60 * 60 * 1000) {
  const now = Date.now();
  const key = `${bucket}:${clientIp(request)}`;
  const current = store.get(key);
  const entry = !current || current.resetAt <= now
    ? { count: 0, resetAt: now + windowMs }
    : current;
  entry.count += 1;
  store.set(key, entry);

  if (store.size > 2_000) {
    for (const [storedKey, value] of store) if (value.resetAt <= now) store.delete(storedKey);
    if (store.size > 2_000) {
      const overflow = [...store.entries()].sort((left, right) => left[1].resetAt - right[1].resetAt).slice(0, store.size - 2_000);
      for (const [storedKey] of overflow) store.delete(storedKey);
    }
  }

  if (entry.count <= max) return null;
  const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
  return NextResponse.json(
    { error: "Bạn đã gửi quá nhiều yêu cầu AI. Hãy thử lại sau.", code: "RATE_LIMITED", retryable: true },
    { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } },
  );
}
