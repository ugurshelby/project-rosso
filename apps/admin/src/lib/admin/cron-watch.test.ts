import { describe, it, expect } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  getCronWatch,
  staleThresholdHours,
  CRON_EXPECTATIONS,
  MIN_GRACE_HOURS,
  MAX_GRACE_HOURS,
  STALE_MULTIPLIER,
} from './cron-watch'

/**
 * Cron nöbetçisi testleri (2026-08-13, FAZ ADMIN-GÖRÜNÜRLÜK v3).
 *
 * Senaryolar uydurulmadı — 2026-08-13'te canlıda ölçülen iki gerçek
 * arızadan türetildi:
 *   • `playlist_reco_pkg` 52 saattir koşmuyor (sessiz ölüm)
 *   • `taste_refresh` 7 gündür her gece `partial`
 */

const NOW = new Date('2026-08-13T10:00:00Z').getTime()
const hoursAgo = (h: number) => new Date(NOW - h * 3600_000).toISOString()

interface FakeRow {
  run_type: string
  outcome: string
  created_at: string
}

/** `.from().select().gte().order().limit()` zincirini taklit eder. */
function fakeClient(rows: FakeRow[] | null, error: unknown = null): SupabaseClient {
  const result = { data: rows, error }
  const chain = {
    select: () => chain,
    gte: () => chain,
    order: () => chain,
    limit: () => Promise.resolve(result),
  }
  return { from: () => chain } as unknown as SupabaseClient
}

/** Her beklenen cron için "az önce koştu, sorunsuz" satırı üretir. */
function healthyRows(): FakeRow[] {
  return CRON_EXPECTATIONS.map((e) => ({
    run_type: e.runType,
    outcome: 'success',
    created_at: hoursAgo(e.periodHours * 0.5),
  }))
}

describe('staleThresholdHours', () => {
  it('orta periyotlarda katı kadar tolerans tanır', () => {
    expect(staleThresholdHours(12)).toBe(12 * STALE_MULTIPLIER)
    expect(staleThresholdHours(1)).toBe(1 * STALE_MULTIPLIER)
  })

  it('kısa periyotlu işlere en az 1 saat taban tanır', () => {
    /*
     * 5 dakikalık bir cron için 2× = 10 dk olurdu — tek bir deploy
     * gecikmesi bile alarm üretirdi. Uyarı yorgunluğu nöbetçiyi
     * işe yaramaz hâle getirir; taban bunu engelliyor.
     */
    expect(staleThresholdHours(0.08)).toBe(MIN_GRACE_HOURS)
  })

  it('günlük işlerde 36 saat tavanını aşmaz', () => {
    /*
     * ⚠ Bu test doğrudan bir kusuru koruyor: tavan yokken 24 saatlik
     * cron'un eşiği 60 saat çıkıyordu ve canlıdaki 52 saatlik gerçek
     * arıza (`playlist_reco_pkg`) `ok` görünüyordu.
     */
    expect(staleThresholdHours(24)).toBe(MAX_GRACE_HOURS)
    expect(staleThresholdHours(24)).toBeLessThan(52)
  })
})

describe('getCronWatch — sağlıklı sistem', () => {
  it('her şey düzenliyse hiç alarm üretmez', async () => {
    const res = await getCronWatch(fakeClient(healthyRows()), { nowMs: NOW })
    expect(res.failed).toBe(false)
    expect(res.staleCount).toBe(0)
    expect(res.degradedCount).toBe(0)
    expect(res.statuses.every((s) => s.state === 'ok')).toBe(true)
  })

  it('beklenen her cron için bir satır döndürür', async () => {
    const res = await getCronWatch(fakeClient(healthyRows()), { nowMs: NOW })
    expect(res.statuses).toHaveLength(CRON_EXPECTATIONS.length)
  })
})

describe('getCronWatch — sessiz ölüm (asıl kör nokta)', () => {
  it('52 saattir koşmayan günlük cron\'u STALE gösterir', async () => {
    /*
     * Canlı senaryo: `playlist_reco_pkg` 2026-08-11 06:04'te koştu,
     * 2026-08-13'te hâlâ koşmamıştı. Hiçbir hata kaydı YOKTU —
     * panel bunu göremiyordu. Nöbetçinin var olma sebebi bu.
     */
    const rows = healthyRows().map((r) =>
      r.run_type === 'playlist_reco_pkg' ? { ...r, created_at: hoursAgo(52) } : r
    )
    const res = await getCronWatch(fakeClient(rows), { nowMs: NOW })
    const target = res.statuses.find((s) => s.runType === 'playlist_reco_pkg')

    expect(target?.state).toBe('stale')
    expect(target?.reason).toContain('Has not run for 52.0h')
    expect(res.staleCount).toBe(1)
  })

  it('hiç koşmamış cron\'u STALE gösterir (kayıt yokluğu = sinyal)', async () => {
    const rows = healthyRows().filter((r) => r.run_type !== 'mood_pkg')
    const res = await getCronWatch(fakeClient(rows), { nowMs: NOW })
    const target = res.statuses.find((s) => s.runType === 'mood_pkg')

    expect(target?.state).toBe('stale')
    expect(target?.reason).toContain('Has NOT run')
    expect(target?.lastRunAt).toBeNull()
  })

  it('eşiğin ALTINDAKİ gecikmeyi alarma çevirmez', async () => {
    // 24 saatlik cron, 30 saat önce koştu → eşik 60 sa, henüz normal.
    const rows = healthyRows().map((r) =>
      r.run_type === 'stats_pkg' ? { ...r, created_at: hoursAgo(30) } : r
    )
    const res = await getCronWatch(fakeClient(rows), { nowMs: NOW })
    expect(res.statuses.find((s) => s.runType === 'stats_pkg')?.state).toBe('ok')
  })
})

describe('getCronWatch — partial (ikinci kör nokta)', () => {
  it('koşan ama partial biten cron\'u DEGRADED gösterir', async () => {
    /*
     * Canlı senaryo: `taste_refresh` 7 gündür her gece
     * `{"errors":1,"users_processed":32}` ile bitiyordu. `outcome`
     * ne 'success' ne 'error' olduğu için hata akışına DÜŞMÜYORDU.
     */
    const rows = [
      ...healthyRows().filter((r) => r.run_type !== 'taste_refresh'),
      { run_type: 'taste_refresh', outcome: 'partial', created_at: hoursAgo(6) },
      { run_type: 'taste_refresh', outcome: 'partial', created_at: hoursAgo(30) },
    ]
    const res = await getCronWatch(fakeClient(rows), { nowMs: NOW })
    const target = res.statuses.find((s) => s.runType === 'taste_refresh')

    expect(target?.state).toBe('degraded')
    expect(target?.degradedCount).toBe(2)
    expect(res.degradedCount).toBe(1)
  })

  it("'empty' ve 'skipped' sağlıklı sayılır (üretim yolu koşmadı, arıza yok)", async () => {
    // `enrichment` sürekli 'empty' döner — işlenecek iş yoksa normal.
    const rows = healthyRows().map((r) =>
      r.run_type === 'enrichment' ? { ...r, outcome: 'empty' } : r
    )
    const res = await getCronWatch(fakeClient(rows), { nowMs: NOW })
    expect(res.statuses.find((s) => s.runType === 'enrichment')?.state).toBe('ok')
  })

  it('stale, degraded\'ı EZER (koşmamak daha ciddi)', async () => {
    const rows = [
      ...healthyRows().filter((r) => r.run_type !== 'match_batch'),
      { run_type: 'match_batch', outcome: 'partial', created_at: hoursAgo(200) },
    ]
    const res = await getCronWatch(fakeClient(rows), { nowMs: NOW })
    expect(res.statuses.find((s) => s.runType === 'match_batch')?.state).toBe('stale')
  })
})

describe('getCronWatch — sorgu patlarsa', () => {
  it('UNKNOWN döner, sessizce "her şey yolunda" DEMEZ', async () => {
    /*
     * ⚠ D1-D4 dersi (worker-health.ts): ulaşılamamak "bilinmiyor"
     * demektir, "çalışıyor" değil. Burada `ok` dönmek, panelin kör
     * olduğu bir anda Efendim'e yanlış güven verirdi.
     */
    const res = await getCronWatch(fakeClient(null, { message: 'boom' }), {
      nowMs: NOW,
    })
    expect(res.failed).toBe(true)
    expect(res.statuses.every((s) => s.state === 'unknown')).toBe(true)
    expect(res.statuses[0].reason).toContain('Could not read')
  })

  it('sorgu patladığında sahte alarm SAYMAZ', async () => {
    // 17 cron'u birden "durmuş" göstermek de yanlış olurdu.
    const res = await getCronWatch(fakeClient(null, { message: 'boom' }), {
      nowMs: NOW,
    })
    expect(res.staleCount).toBe(0)
    expect(res.degradedCount).toBe(0)
  })
})

describe('getCronWatch — sıralama', () => {
  it('arızayı en üste koyar (panelin ilk gösterdiği şey sorun olmalı)', async () => {
    const rows = [
      ...healthyRows().filter(
        (r) => !['playlist_reco_pkg', 'taste_refresh'].includes(r.run_type)
      ),
      { run_type: 'playlist_reco_pkg', outcome: 'success', created_at: hoursAgo(52) },
      { run_type: 'taste_refresh', outcome: 'partial', created_at: hoursAgo(6) },
    ]
    const res = await getCronWatch(fakeClient(rows), { nowMs: NOW })

    expect(res.statuses[0].state).toBe('stale')
    expect(res.statuses[1].state).toBe('degraded')
    expect(res.statuses[res.statuses.length - 1].state).toBe('ok')
  })
})

describe('CRON_EXPECTATIONS — envanter bütünlüğü', () => {
  it('run_type\'lar benzersiz', () => {
    const set = new Set(CRON_EXPECTATIONS.map((e) => e.runType))
    expect(set.size).toBe(CRON_EXPECTATIONS.length)
  })

  it('her kaydın pozitif periyodu ve etiketi var', () => {
    for (const e of CRON_EXPECTATIONS) {
      expect(e.periodHours).toBeGreaterThan(0)
      expect(e.label.length).toBeGreaterThan(0)
    }
  })

  it('emekli/tetikle çalışan işleri İÇERMEZ (kalıcı yanlış alarm olurdu)', () => {
    /*
     * Bunlar canlıda 200-768 saattir koşmuyor ve bu NORMAL — tetikle
     * çalışıyorlar veya emekliye ayrıldılar. Listeye girerlerse nöbetçi
     * sürekli kırmızı yanar, gerçek arıza gürültüde kaybolur.
     */
    const retired = [
      'catalog_backfill',
      'ytmusic_liked',
      'ytmusic_history',
      'auto_playlist',
      'cover_backfill',
      'artist_image_backfill',
    ]
    const watched = CRON_EXPECTATIONS.map((e) => e.runType)
    for (const r of retired) expect(watched).not.toContain(r)
  })
})
