import 'server-only'
import { timingSafeEqual } from 'crypto'

const MAX_ATTEMPTS = 5
const LOCK_MS = 15 * 60 * 1000 // 15 dakika

// In-memory rate limit (modül seviyesi — serverless'te instance başına sıfırlanır)
const _attempts = new Map<string, { count: number; until?: number }>()

export function verifyPin(pin: string): boolean {
  const expected = process.env.ADMIN_PIN?.trim()
  if (!expected) return false
  const cleanPin = pin.trim()
  // timingSafeEqual uzunluk farklıysa fırlatır — önce pad'le
  const a = Buffer.from(cleanPin.padEnd(8, '\0'))
  const b = Buffer.from(expected.padEnd(8, '\0'))
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b) && cleanPin === expected
}

export function checkRateLimit(ip: string): { allowed: boolean; retryAfterMs?: number } {
  const entry = _attempts.get(ip)
  if (!entry) return { allowed: true }
  if (entry.until) {
    if (Date.now() < entry.until) {
      return { allowed: false, retryAfterMs: entry.until - Date.now() }
    }
    // Kilit süresi doldu — sayaç sıfırlanır, aksi halde kilit kalıcılaşır
    _attempts.delete(ip)
    return { allowed: true }
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterMs: LOCK_MS }
  }
  return { allowed: true }
}

export function recordFailedAttempt(ip: string): void {
  const now = Date.now()
  const entry = _attempts.get(ip) ?? { count: 0 }
  // Kilit süresi geçmişse sıfırla
  if (entry.until && now >= entry.until) {
    _attempts.set(ip, { count: 1 })
    return
  }
  const newCount = entry.count + 1
  if (newCount >= MAX_ATTEMPTS) {
    _attempts.set(ip, { count: newCount, until: now + LOCK_MS })
  } else {
    _attempts.set(ip, { count: newCount })
  }
}

export function clearAttempts(ip: string): void {
  _attempts.delete(ip)
}
