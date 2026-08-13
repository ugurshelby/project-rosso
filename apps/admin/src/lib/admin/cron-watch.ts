import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * FAZ ADMIN-GÖRÜNÜRLÜK v3 — Cron nöbetçisi (2026-08-13).
 *
 * ─── Neden var: panelin kör noktası ─────────────────────────────────────
 * v1 `system_logs`'a bakıyor (olan hatalar), v2 cron envanterini listeliyor
 * (statik liste). İkisi de aynı soruyu soruyor: **"hata var mı?"**
 *
 * Sormadıkları soru: **"beklenen iş gerçekten koştu mu?"**
 *
 * Bu boşluk canlıda iki gerçek arıza üretti (2026-08-13 ölçümü,
 * `pipeline_runs` 33.793 satır):
 *
 *   1. `playlist_reco_pkg` — günlük bir cron, **52 saattir koşmamış**.
 *      Hiçbir hata kaydı YOK, çünkü koşmayan iş hata da üretmez.
 *      Panel bunu göremezdi; bir arıza ancak *iz bıraktığında* görünür,
 *      bu arıza ise **iz bırakmayarak** ortaya çıkıyor.
 *
 *   2. `taste_refresh` — 7 gündür her gece `outcome='partial'`
 *      (`{"errors":1,"users_processed":32}`). Ne `success` ne `error`;
 *      hata akışına düşmüyor, "başarılı" sayılıyor. Her gece 1-3
 *      kullanıcının taste yenilemesi sessizce başarısız.
 *
 * ⚠ `cron-empty-skipped-kanit-degildir` dersinin devamı:
 *   *bir koşunun YOKLUĞU da bir sinyaldir.*
 *
 * ─── Neden Railway API değil, `pipeline_runs` ───────────────────────────
 * Plan v3 için Railway API'sini öngörüyordu. 2026-08-13'te ölçüldü:
 * `.env.local`'deki iki token da (`RAILWAY_TOKEN`, `RAILWAY_ADMIN_TOKEN`)
 * Railway GraphQL'e karşı `Not Authorized` dönüyor; Railway MCP de
 * `Unauthorized` diyor. Token yenilemesi Efendim'in panel işi.
 *
 * Ama bu bir kayıp değil — **daha iyi bir kaynağa** zorladı:
 * Railway "servis ayakta" der; ayakta olan bir servis içindeki cron
 * çökmüş olabilir (nitekim `playlist_reco_pkg`'da tam bu oldu).
 * `pipeline_runs` işin *gerçekten koştuğunu* söyler. Railway katmanı
 * token gelince ek bir sinyal olarak takılabilir; omurga bu.
 *
 * ─── Eşikler ölçüldü, uydurulmadı ───────────────────────────────────────
 * Beklenen periyotlar 14 günlük ardışık koşu aralıklarının **medyanından**
 * çıkarıldı (SQL: `percentile_cont(0.5)` over `lag()` farkları). Medyan
 * seçildi çünkü ortalama tek bir uzun kesintiden bozulur.
 */

/** Bir cron'un sağlık durumu. */
export type CronState = 'ok' | 'degraded' | 'stale' | 'unknown'

export interface CronExpectation {
  runType: string
  /** İnsan okunur ad — panelde `run_type` yerine bu görünür. */
  label: string
  /** Ölçülen medyan periyot (saat). */
  periodHours: number
}

export interface CronStatus {
  runType: string
  label: string
  state: CronState
  /** Neden bu durumda — panelde doğrudan gösterilir, teşhis için. */
  reason: string
  lastRunAt: string | null
  hoursSinceLastRun: number | null
  periodHours: number
  /** Son 7 günde `partial`/hatalı biten koşu sayısı. */
  degradedCount: number
}

export interface CronWatchSummary {
  statuses: CronStatus[]
  staleCount: number
  degradedCount: number
  /** Sorgu patlarsa panel "her şey yolunda" SANMASIN. */
  failed: boolean
}

/**
 * Beklenen cron envanteri.
 *
 * ⚠ Bu liste bilinçli olarak **canlıda düzenli koşan** işleri kapsar.
 * Tetikle çalışan / emekliye ayrılmış run_type'lar (`ytmusic_*`,
 * `catalog_backfill`, `auto_playlist`, `cover_backfill`,
 * `artist_image_backfill`) DIŞARIDA — onların "koşmaması" normaldir ve
 * listeye alınırsa nöbetçi kalıcı yanlış alarm üretir, o da nöbetçiyi
 * işe yaramaz hâle getirir (uyarı yorgunluğu).
 *
 * Periyotlar 2026-08-13'te 14 günlük veriden ölçüldü (medyan saat).
 */
export const CRON_EXPECTATIONS: readonly CronExpectation[] = [
  // 5 dakikalık işçi döngüleri (medyan 0.08 sa)
  { runType: 'enrichment', label: 'Zenginleştirme', periodHours: 0.08 },
  { runType: 'export', label: 'Export kuyruğu', periodHours: 0.08 },
  { runType: 'isrc_backfill', label: 'ISRC tamamlama', periodHours: 0.08 },
  // Saatlik
  { runType: 'spotify_recently_played', label: 'Spotify dinleme akışı', periodHours: 1 },
  // 12 saatlik
  { runType: 'playlist_refresh', label: 'Playlist yenileme', periodHours: 12 },
  // Gecelik paket üretimi
  { runType: 'nightly_sync', label: 'Gece senkronu', periodHours: 24 },
  { runType: 'recap_refresh', label: 'Recap yenileme', periodHours: 24 },
  { runType: 'taste_refresh', label: 'Taste yenileme', periodHours: 24 },
  { runType: 'match_batch', label: 'Eşleşme paketi', periodHours: 24 },
  { runType: 'stats_pkg', label: 'İstatistik paketi', periodHours: 24 },
  { runType: 'period_pkg', label: 'Dönem paketi', periodHours: 24 },
  { runType: 'pattern_pkg', label: 'Desen paketi', periodHours: 24 },
  { runType: 'taste_pkg', label: 'Taste paketi', periodHours: 24 },
  { runType: 'journey_pkg', label: 'Journey paketi', periodHours: 24 },
  { runType: 'mood_pkg', label: 'Mood paketi', periodHours: 24 },
  { runType: 'playlist_reco_pkg', label: 'Playlist önerisi', periodHours: 24 },
  { runType: 'account_purge', label: 'Hesap temizliği', periodHours: 24 },
] as const

/**
 * Gecikme toleransı.
 *
 * Bir cron periyodunun tam katında koşmaz; kuyruk, deploy, saat kayması
 * birkaç dakika oynatır. Ölçülen p90 değerleri medyanın ~%5 üstündeydi.
 *
 * `2.5×` seçildi: bir koşunun tamamen atlanması (2×) hâlâ tolere edilir
 * ama iki ardışık atlama (3×) alarm üretir. Böylece tek seferlik bir
 * gecikme paneli kirletmez, gerçek bir durma ise saklanmaz.
 *
 * Kısa periyotlu (5 dk) işlerde 2.5× = 12 dk — çok hassas olurdu; onlara
 * ayrıca **en az 1 saat** taban tanınır (aşağıda `MIN_GRACE_HOURS`).
 */
export const STALE_MULTIPLIER = 2

/** Kısa periyotlu işler için en düşük tolerans (saat). */
export const MIN_GRACE_HOURS = 1

/**
 * Uzun periyotlu işler için en yüksek tolerans (saat).
 *
 * ⚠ Bu tavan, testlerin yakaladığı gerçek bir kusurdan doğdu.
 *
 * İlk kurulumda yalnız `periodHours × çarpan` vardı. 24 saatlik bir cron
 * için 2.5× = **60 saat** eşiği çıkıyordu — ve canlıdaki asıl arıza
 * (`playlist_reco_pkg`, **52 saattir ölü**) bu eşiğin ALTINDA kalıp
 * `ok` görünüyordu. Yani nöbetçi, var olma sebebi olan olayı kaçırıyordu.
 *
 * Düzeltme iki parçalı:
 *   • çarpan 2.5 → **2** (bir koşunun atlanması tolere edilir, ikisi hayır)
 *   • günlük işler için **36 saat** tavanı — 24 saatlik bir iş 36 saati
 *     geçtiyse bir koşuyu tamamen kaçırmış ve ikincisi de gecikmiş
 *     demektir; bu her durumda bakılmaya değer.
 *
 * Ders: eşik "makul görünen" bir sayı değil, **yakalaması gereken gerçek
 * olayla** sınanarak seçilir.
 */
export const MAX_GRACE_HOURS = 36

/** `outcome` değerlerinden hangileri "sorunsuz" sayılır. */
const HEALTHY_OUTCOMES = new Set(['success', 'empty', 'skipped'])

export function staleThresholdHours(periodHours: number): number {
  const scaled = periodHours * STALE_MULTIPLIER
  return Math.min(Math.max(scaled, MIN_GRACE_HOURS), MAX_GRACE_HOURS)
}

interface RunRow {
  run_type: string | null
  outcome: string | null
  created_at: string
}

/**
 * Beklenen cron'ların sağlık durumunu çıkarır.
 *
 * @param nowMs Test edilebilirlik için enjekte edilir (varsayılan: şimdi).
 */
export async function getCronWatch(
  client: SupabaseClient,
  { windowDays = 7, nowMs = Date.now() }: { windowDays?: number; nowMs?: number } = {}
): Promise<CronWatchSummary> {
  const since = new Date(nowMs - windowDays * 24 * 3600 * 1000).toISOString()

  const { data, error } = await client
    .from('pipeline_runs')
    .select('run_type, outcome, created_at')
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(5000)

  if (error || !data) {
    /*
     * ⚠ D1-D4 dersi (worker-health.ts): ulaşılamamak "bilinmiyor" demektir,
     * "çalışıyor" değil. Boş bir liste dönersek panel her cron'u `stale`
     * gösterir ve 17 sahte alarm üretir; `ok` dönersek gerçek arızayı
     * gizleriz. İkisi de yanlış — durum `unknown`, `failed: true`.
     */
    return {
      statuses: CRON_EXPECTATIONS.map((e) => ({
        runType: e.runType,
        label: e.label,
        state: 'unknown' as const,
        reason: 'pipeline_runs okunamadı — nöbetçi şu an kör',
        lastRunAt: null,
        hoursSinceLastRun: null,
        periodHours: e.periodHours,
        degradedCount: 0,
      })),
      staleCount: 0,
      degradedCount: 0,
      failed: true,
    }
  }

  const rows = data as RunRow[]

  // run_type → o türün koşuları (zaten created_at DESC sıralı)
  const byType = new Map<string, RunRow[]>()
  for (const row of rows) {
    if (!row.run_type) continue
    const list = byType.get(row.run_type)
    if (list) list.push(row)
    else byType.set(row.run_type, [row])
  }

  const statuses: CronStatus[] = CRON_EXPECTATIONS.map((exp) => {
    const runs = byType.get(exp.runType) ?? []
    const threshold = staleThresholdHours(exp.periodHours)
    const degradedCount = runs.filter(
      (r) => !HEALTHY_OUTCOMES.has((r.outcome ?? '').toLowerCase())
    ).length

    if (runs.length === 0) {
      return {
        runType: exp.runType,
        label: exp.label,
        state: 'stale' as const,
        reason: `Son ${windowDays} günde HİÇ koşmamış (${exp.periodHours} saatte bir beklenirdi)`,
        lastRunAt: null,
        hoursSinceLastRun: null,
        periodHours: exp.periodHours,
        degradedCount: 0,
      }
    }

    const lastRunAt = runs[0].created_at
    const hoursSince = (nowMs - new Date(lastRunAt).getTime()) / 3600_000

    // Sessiz ölüm — koşmamak, hata vermemekten daha tehlikeli.
    if (hoursSince > threshold) {
      return {
        runType: exp.runType,
        label: exp.label,
        state: 'stale' as const,
        reason: `${hoursSince.toFixed(1)} saattir koşmuyor (${exp.periodHours} saatte bir beklenir, eşik ${threshold.toFixed(1)} sa)`,
        lastRunAt,
        hoursSinceLastRun: hoursSince,
        periodHours: exp.periodHours,
        degradedCount,
      }
    }

    // Koşuyor ama sağlıksız bitiyor — `partial` burada yakalanır.
    if (degradedCount > 0) {
      return {
        runType: exp.runType,
        label: exp.label,
        state: 'degraded' as const,
        reason: `Koşuyor ama son ${windowDays} günde ${degradedCount} koşu sorunlu bitti (partial/hata)`,
        lastRunAt,
        hoursSinceLastRun: hoursSince,
        periodHours: exp.periodHours,
        degradedCount,
      }
    }

    return {
      runType: exp.runType,
      label: exp.label,
      state: 'ok' as const,
      reason: `Düzenli koşuyor (son koşu ${hoursSince.toFixed(1)} sa önce)`,
      lastRunAt,
      hoursSinceLastRun: hoursSince,
      periodHours: exp.periodHours,
      degradedCount: 0,
    }
  })

  /*
   * Sıralama: arıza önce. Panelin ilk gösterdiği şey sorun olmalı —
   * v1'in `system_logs` bölümünde de aynı ilke uygulandı.
   */
  const order: Record<CronState, number> = { stale: 0, degraded: 1, unknown: 2, ok: 3 }
  statuses.sort((a, b) => order[a.state] - order[b.state] || a.label.localeCompare(b.label, 'tr'))

  return {
    statuses,
    staleCount: statuses.filter((s) => s.state === 'stale').length,
    degradedCount: statuses.filter((s) => s.state === 'degraded').length,
    failed: false,
  }
}

export const CRON_STATE_LABEL: Record<CronState, string> = {
  ok: 'DÜZENLİ',
  degraded: 'SORUNLU',
  stale: 'DURMUŞ',
  unknown: 'BİLİNMİYOR',
}

export const CRON_STATE_COLOR: Record<CronState, string> = {
  ok: 'var(--admin-success, #22C55E)',
  degraded: 'var(--admin-warn, #F5A524)',
  stale: 'var(--admin-err, #FF6B57)',
  unknown: 'var(--admin-text-dim, #71717A)',
}
