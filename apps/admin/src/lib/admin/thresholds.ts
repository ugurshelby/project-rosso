import 'server-only'
import type { AdminStats } from './stats'

/**
 * D5 — Eşik / alarm durum sistemi (2026-07-20).
 *
 * Sorun (plan `04-admin-esik-alarm-ve-railway-veri.md`): panelde sayılar
 * vardı ama "iyi mi kötü mü" belli değildi. %53 tür tamamlanma iyi mi?
 * 580 başarısız normal mi? Efendim her seferinde kafadan yorumluyordu.
 *
 * ⚠ D1-D4 turundan kalıcı ders: **panelin söylediği ≠ gerçek.** İki ayrı yerde
 * panel yalan söyledi (olmayan bir 403 uyduruldu; biten ceza aktif gösterildi).
 * Bu yüzden buradaki her eşik:
 *   1. Canlı ölçümle referanslandı (2026-07-20 değerleri yorumlarda),
 *   2. Veri yoksa "iyi" değil **`unknown`** döner — yokluk başarı sayılmaz,
 *   3. Neden'i (`reason`) taşır — ışık tek başına yeni bir yalan olmasın.
 */

export type StatusLevel = 'ok' | 'warn' | 'critical' | 'unknown'

export interface StatusResult {
  level: StatusLevel
  /** Işığın NEDEN o renkte olduğu — panelde gösterilir, tahmin bırakmaz. */
  reason: string
}

/** Yüzde-tabanlı eşik: yüksek iyi (tamamlanma oranları). */
function pctStatus(
  pct: number | null,
  { ok, warn, label }: { ok: number; warn: number; label: string },
): StatusResult {
  if (pct === null || Number.isNaN(pct)) {
    return { level: 'unknown', reason: `${label}: veri yok` }
  }
  if (pct >= ok) return { level: 'ok', reason: `${label} %${pct} — hedefin (≥%${ok}) üstünde` }
  if (pct >= warn) return { level: 'warn', reason: `${label} %${pct} — ilerliyor (hedef ≥%${ok})` }
  return { level: 'critical', reason: `${label} %${pct} — eşiğin (%${warn}) altında` }
}

/**
 * Tür (genre) zenginleştirme tamamlanma oranı.
 * Canlı referans 2026-07-16: %53,87 · 2026-07-20 ölçümünde artış sürüyor.
 * Bu bir ARKA PLAN süreci — düşük oran "bozuk" demek değil, "devam ediyor"
 * demek. Kritik eşik, sürecin DURDUĞUNU düşündürecek kadar düşük olmalı.
 */
export function genreCompletionStatus(pct: number | null): StatusResult {
  return pctStatus(pct, { ok: 85, warn: 40, label: 'Tür tamamlanma' })
}

/**
 * Başarısız tür aramaları. Mutlak sayı yanıltıcıdır (katalog büyüdükçe artar)
 * → **oran** bakılır. 2026-07-16 ölçümü: 580 başarısız / 28.725 track = %2.
 */
export function genreFailureStatus(
  failed: number,
  total: number,
): StatusResult {
  if (!total) return { level: 'unknown', reason: 'Katalog boş' }
  const pct = Math.round((failed / total) * 1000) / 10
  if (pct <= 5) return { level: 'ok', reason: `Başarısız %${pct} (${failed}) — normal aralık` }
  if (pct <= 15) return { level: 'warn', reason: `Başarısız %${pct} (${failed}) — izlenmeli` }
  return { level: 'critical', reason: `Başarısız %${pct} (${failed}) — kaynak/eşleşme sorunu olabilir` }
}

/**
 * Export işleri. `failed` mutlak sayısı değil, **son durum** önemli:
 * kuyrukta takılı iş var mı, başarısız oranı ne?
 */
export function exportJobsStatus(exports: AdminStats['exports']): StatusResult {
  const { total, failed, queued, processing } = exports
  if (!total) return { level: 'unknown', reason: 'Henüz export işi yok' }
  const failPct = Math.round((failed / total) * 1000) / 10
  if (failPct > 25) {
    return { level: 'critical', reason: `Başarısız %${failPct} (${failed}/${total}) — pipeline sorunlu` }
  }
  if (queued + processing > 5) {
    return { level: 'warn', reason: `${queued + processing} iş kuyrukta/işleniyor — birikme olabilir` }
  }
  if (failPct > 10) {
    return { level: 'warn', reason: `Başarısız %${failPct} (${failed}/${total})` }
  }
  return { level: 'ok', reason: `${total} işten ${failed} başarısız (%${failPct})` }
}

/**
 * Cron sağlığı — **en kritik ölçüt.** Bir cron'un sessizce durması, bu projede
 * defalarca sessiz veri kaybına yol açtı (2026-07-17 recap+taste vakası).
 *
 * `null` run = "hiç çalışmamış" → **kritik**, "sorun yok" DEĞİL.
 * Bu ayrım bilinçli: yokluk, başarı sayılmaz.
 */
export function cronStatus(
  run: { outcome: string; created_at: string } | null,
  { maxAgeHours, label }: { maxAgeHours: number; label: string },
): StatusResult {
  if (!run) {
    return { level: 'critical', reason: `${label}: hiç çalışma kaydı yok` }
  }
  const ageMs = Date.now() - new Date(run.created_at).getTime()
  const ageH = Math.round((ageMs / 3_600_000) * 10) / 10

  if (run.outcome === 'error') {
    return { level: 'critical', reason: `${label}: son çalışma HATA (${ageH} saat önce)` }
  }
  if (ageMs > maxAgeHours * 3_600_000) {
    return {
      level: 'critical',
      reason: `${label}: ${ageH} saattir çalışmadı (beklenen ≤${maxAgeHours}s)`,
    }
  }
  if (run.outcome === 'partial') {
    return { level: 'warn', reason: `${label}: kısmi başarı (${ageH} saat önce)` }
  }
  if (ageMs > maxAgeHours * 0.75 * 3_600_000) {
    return { level: 'warn', reason: `${label}: ${ageH} saat oldu, tur yaklaşıyor` }
  }
  return { level: 'ok', reason: `${label}: ${ageH} saat önce başarılı` }
}

/**
 * API cooldown (rate-limit cezası). D4 dersi: **aktif olmayan cooldown alarm
 * değildir** — panel 2026-07-16'da biten cezayı aktif gösterip yanlış teşhise
 * yol açmıştı. Yalnız `active` olanlar sayılır.
 */
export function cooldownStatus(cooldowns: AdminStats['cooldowns']): StatusResult {
  const active = cooldowns.filter((c) => c.active)
  if (active.length === 0) {
    const totalHits = cooldowns.reduce((s, c) => s + (c.hit_count ?? 0), 0)
    return {
      level: 'ok',
      reason: totalHits
        ? `Aktif ceza yok (geçmişte ${totalHits} kez 429 yendi)`
        : 'Aktif ceza yok',
    }
  }
  const names = active.map((c) => c.provider).join(', ')
  return {
    level: 'critical',
    reason: `AKTİF CEZA: ${names} — istekler bloklu`,
  }
}

/** Panelde renk çevirisi — admin-theme token'larıyla. */
export const STATUS_COLOR: Record<StatusLevel, string> = {
  ok: 'var(--admin-success, #22C55E)',
  warn: 'var(--admin-warning, #F5A524)',
  critical: 'var(--admin-error, #FF6B57)',
  unknown: 'var(--admin-text-dim, #71717A)',
}

export const STATUS_LABEL: Record<StatusLevel, string> = {
  ok: 'İYİ',
  warn: 'İZLE',
  critical: 'MÜDAHALE',
  unknown: 'VERİ YOK',
}
