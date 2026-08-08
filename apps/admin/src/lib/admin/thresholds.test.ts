import { describe, it, expect } from 'vitest'
import {
  cooldownStatus,
  cronStatus,
  exportJobsStatus,
  genreCompletionStatus,
  genreFailureStatus,
} from './thresholds'

/**
 * D5 eşik testleri. En kritik davranış: **yokluk başarı sayılmaz.**
 * Bu projede sessizce duran cron'lar defalarca veri kaybına yol açtı
 * (2026-07-17 recap+taste); panel "sorun yok" derse aynı tuzağa düşeriz.
 */

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()

describe('genreCompletionStatus', () => {
  it('veri yoksa unknown döner — "iyi" DEĞİL', () => {
    expect(genreCompletionStatus(null).level).toBe('unknown')
  })

  it('canlı referans (%54, 2026-07-16) warn — süreç devam ediyor', () => {
    expect(genreCompletionStatus(54).level).toBe('warn')
  })

  it('%85 üstü ok', () => {
    expect(genreCompletionStatus(90).level).toBe('ok')
  })

  it('%40 altı critical — süreç durmuş olabilir', () => {
    expect(genreCompletionStatus(12).level).toBe('critical')
  })
})

describe('genreFailureStatus', () => {
  it('mutlak sayıya değil ORANA bakar', () => {
    // 580/28.725 = %2 — canlı referans (2026-07-16), normal
    expect(genreFailureStatus(580, 28_725).level).toBe('ok')
    // aynı 580, küçük katalogda = %29 — kritik
    expect(genreFailureStatus(580, 2_000).level).toBe('critical')
  })

  it('boş katalogda unknown', () => {
    expect(genreFailureStatus(0, 0).level).toBe('unknown')
  })
})

describe('exportJobsStatus', () => {
  const base = { total: 0, queued: 0, processing: 0, completed: 0, failed: 0 }

  it('hiç iş yoksa unknown', () => {
    expect(exportJobsStatus(base).level).toBe('unknown')
  })

  it('yüksek başarısızlık oranı critical', () => {
    expect(exportJobsStatus({ ...base, total: 10, failed: 4, completed: 6 }).level).toBe('critical')
  })

  it('kuyrukta birikme warn', () => {
    expect(exportJobsStatus({ ...base, total: 20, completed: 20, queued: 8 }).level).toBe('warn')
  })

  it('sağlıklı durum ok', () => {
    expect(exportJobsStatus({ ...base, total: 20, completed: 19, failed: 1 }).level).toBe('ok')
  })
})

describe('cronStatus — yokluk başarı sayılmaz', () => {
  it('hiç çalışma kaydı yoksa CRITICAL (sessiz ölüm tuzağı)', () => {
    const r = cronStatus(null, { maxAgeHours: 2, label: 'Test' })
    expect(r.level).toBe('critical')
    expect(r.reason).toContain('hiç çalışma kaydı yok')
  })

  it('outcome=error critical', () => {
    expect(
      cronStatus({ outcome: 'error', created_at: hoursAgo(0.5) }, { maxAgeHours: 2, label: 'T' }).level,
    ).toBe('critical')
  })

  it('beklenen turdan uzun süre geçtiyse critical', () => {
    expect(
      cronStatus({ outcome: 'success', created_at: hoursAgo(5) }, { maxAgeHours: 2, label: 'T' }).level,
    ).toBe('critical')
  })

  it('partial warn', () => {
    expect(
      cronStatus({ outcome: 'partial', created_at: hoursAgo(0.2) }, { maxAgeHours: 2, label: 'T' }).level,
    ).toBe('warn')
  })

  it('tur yaklaşıyorsa warn (erken uyarı)', () => {
    // maxAge 2s, %75'i = 1.5s → 1.8 saat önce = warn
    expect(
      cronStatus({ outcome: 'success', created_at: hoursAgo(1.8) }, { maxAgeHours: 2, label: 'T' }).level,
    ).toBe('warn')
  })

  it('taze başarılı çalışma ok', () => {
    expect(
      cronStatus({ outcome: 'success', created_at: hoursAgo(0.3) }, { maxAgeHours: 2, label: 'T' }).level,
    ).toBe('ok')
  })
})

describe('cooldownStatus — D4 dersi: biten ceza alarm değildir', () => {
  it('aktif olmayan cooldown ok döner (2026-07-16 yanlış teşhisi)', () => {
    const r = cooldownStatus([
      { provider: 'deezer', blocked_until: hoursAgo(5), reason: 'genre_429', hit_count: 12, active: false },
    ])
    expect(r.level).toBe('ok')
    expect(r.reason).toContain('12')
  })

  it('aktif ceza critical ve sağlayıcıyı adıyla söyler', () => {
    const r = cooldownStatus([
      { provider: 'spotify', blocked_until: new Date(Date.now() + 3_600_000).toISOString(), reason: 'catalog_429', hit_count: 3, active: true },
    ])
    expect(r.level).toBe('critical')
    expect(r.reason).toContain('spotify')
  })

  it('hiç cooldown yoksa ok', () => {
    expect(cooldownStatus([]).level).toBe('ok')
  })
})
