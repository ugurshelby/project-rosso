import 'server-only'

/**
 * Sunucu-taraflı rate limiting.
 *
 * - `checkRateLimit` — sabit pencereli (fixed-window) sayaç. Login brute-force
 *   gibi düşük-hacimli, kullanıcı/IP bazlı senaryolar için tasarlandı. Tek
 *   instance'ta hafıza-içi; serverless'te best-effort caydırıcı katmandır
 *   (gerçek koruma server-side mantık + Supabase Auth'tadır). Kalıcı/dağıtık
 *   sayaç gerekiyorsa aynı arayüz Postgres sayacıyla beslenebilir.
 * - `backoffDelayMs` — upstream 429 yanıtları (Spotify/Apple) için exponential
 *   backoff süresi. `Retry-After` header'ı varsa ona saygı duyar.
 */

export interface RateLimitResult {
  /** İsteğe izin veriliyor mu? */
  allowed: boolean
  /** Pencere içinde kalan deneme hakkı. */
  remaining: number
  /** Pencerenin sıfırlanacağı epoch (ms). */
  resetAt: number
}

interface WindowState {
  count: number
  resetAt: number
}

const buckets = new Map<string, WindowState>()

// Fırsatçı temizlik: süresi dolan kayıtlar hiç silinmezse (her denemede farklı
// e-posta kullanan bot trafiğinde) Map sınırsız büyür. Her N çağrıda bir tarama
// yaparak dolmuş pencereleri ayıkla — ucuz, amortize edilmiş.
let _callsSinceSweep = 0
const _SWEEP_EVERY = 500

function _sweepExpired(now: number): void {
  for (const [key, state] of buckets) {
    if (now >= state.resetAt) buckets.delete(key)
  }
}

/**
 * Sabit pencereli rate limit kontrolü.
 *
 * @param key     Sayaç anahtarı — login için `login:{email}` + ayrıca `login:ip:{ip}`.
 * @param limit   Pencere başına izin verilen maksimum deneme.
 * @param windowMs Pencere süresi (ms).
 * @param now     Test edilebilirlik için enjekte edilebilir saat.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): RateLimitResult {
  if (++_callsSinceSweep >= _SWEEP_EVERY) {
    _callsSinceSweep = 0
    _sweepExpired(now)
  }

  const existing = buckets.get(key)

  if (!existing || now >= existing.resetAt) {
    const resetAt = now + windowMs
    buckets.set(key, { count: 1, resetAt })
    return { allowed: true, remaining: limit - 1, resetAt }
  }

  existing.count += 1
  const allowed = existing.count <= limit
  return {
    allowed,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  }
}

/**
 * Bir anahtarın sayacını sıfırlar — başarılı login sonrası başarısız-deneme
 * penceresini temizlemek için kullanılır.
 */
export function resetRateLimit(key: string): void {
  buckets.delete(key)
}

/** Test izolasyonu için tüm sayaçları temizler. */
export function _clearAllRateLimits(): void {
  buckets.clear()
  _callsSinceSweep = 0
}

/**
 * Upstream 429 için backoff süresi (ms).
 * `retryAfterSeconds` (header) verilmişse ona saygı duyar; yoksa
 * exponential backoff: base * 2^attempt, `maxMs` ile sınırlı.
 *
 * @param attempt           0-tabanlı deneme sayısı.
 * @param retryAfterSeconds Sunucudan gelen Retry-After (saniye), opsiyonel.
 */
export function backoffDelayMs(
  attempt: number,
  retryAfterSeconds?: number | null,
  baseMs = 1000,
  maxMs = 60_000,
): number {
  if (retryAfterSeconds != null && Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0) {
    return Math.min(retryAfterSeconds * 1000, maxMs)
  }
  const safeAttempt = Math.max(0, attempt)
  const delay = baseMs * 2 ** safeAttempt
  return Math.min(delay, maxMs)
}

/** Login brute-force varsayılanları: 5 başarısız deneme / 15 dk. */
export const LOGIN_RATE_LIMIT = { limit: 5, windowMs: 15 * 60 * 1000 } as const
