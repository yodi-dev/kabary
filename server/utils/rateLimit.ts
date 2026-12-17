const buckets = new Map<string, number[]>()

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfterSeconds: number
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now()
  const cutoff = now - windowMs
  const existing = (buckets.get(key) || []).filter((ts) => ts > cutoff)

  if (existing.length >= maxRequests) {
    const oldest = existing[0] ?? now
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
    buckets.set(key, existing)
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds
    }
  }

  existing.push(now)
  buckets.set(key, existing)

  // Prevent unbounded growth in long-running workers
  if (buckets.size > 2000) {
    const firstKey = buckets.keys().next().value
    if (firstKey) buckets.delete(firstKey)
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.length),
    retryAfterSeconds: 0
  }
}
