/* Simple per-IP limiter (per server instance). Good enough against casual abuse; use a shared
   store (e.g. Upstash) if the site ever sees real attack traffic. */
const hits = new Map<string, number[]>();

export function rateLimited(key: string, max = 10, windowMs = 10 * 60_000) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > max;
}

export const clientIp = (h: Headers) => h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
