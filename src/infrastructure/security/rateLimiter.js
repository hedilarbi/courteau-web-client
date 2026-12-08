// @ts-check

/**
 * @typedef {{ windowMs: number; max: number; keyPrefix: string }} RateLimitConfig
 * @typedef {{ allowed: boolean; remaining: number; retryAfterSeconds: number }} RateLimitResult
 */

/** @type {Map<string, { count: number; resetAt: number }>} */
const buckets = new Map();

/**
 * @param {{ headers: { get(name: string): string | null } }} request
 * @returns {string}
 */
export function extractClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

/**
 * @param {RateLimitConfig} config
 * @returns {(identifier: string, nowMs?: number) => RateLimitResult}
 */
export function createRateLimiter(config) {
  return function checkRateLimit(identifier, nowMs = Date.now()) {
    const key = `${config.keyPrefix}:${identifier || "unknown"}`;
    const current = buckets.get(key);
    if (!current || nowMs >= current.resetAt) {
      buckets.set(key, { count: 1, resetAt: nowMs + config.windowMs });
      return {
        allowed: true,
        remaining: Math.max(0, config.max - 1),
        retryAfterSeconds: Math.ceil(config.windowMs / 1000),
      };
    }

    current.count += 1;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((current.resetAt - nowMs) / 1000),
    );
    return {
      allowed: current.count <= config.max,
      remaining: Math.max(0, config.max - current.count),
      retryAfterSeconds,
    };
  };
}

export function resetRateLimiterBuckets() {
  buckets.clear();
}
