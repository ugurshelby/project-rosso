import 'server-only'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import {
  addTracksToTarget,
  createTargetPlaylist,
  createSyncRuleIfRequested,
  getUserTokens,
  resolveTrackOnTarget,
  type MigrationPlatform,
  type PlaylistTrackRow,
} from './engine'

type ServiceClient = Awaited<ReturnType<typeof createServiceClient>>
type QueueTrack = NonNullable<PlaylistTrackRow['tracks']>

/**
 * TAŞIMA KUYRUĞU (FAZ YT-2).
 *
 * SORUN: `migratePlaylist` playlist'in TAMAMINI tek seferde taşımaya çalışıyordu
 * ve 50 şarkıdan uzunsa REDDEDİYORDU. Efendim'in 233 şarkılık playlist'i hiç
 * taşınamıyordu.
 *
 * ÇÖZÜM: reddetme yok — kuyruğa al, günlük kapasite kadar işle, yarın devam et.
 *
 * ⚠ İKİ TAVAN (0074):
 *   1. plan limiti  — kullanıcı başına (pro 65 / free 30) — kullanıcıya GÖRÜNÜR
 *   2. uygulama havuzu — YouTube kotası (~66/gün), TÜM Rosso paylaşır
 *   `user_migration_capacity_today` ikisinin KÜÇÜĞÜNÜ döner.
 *
 * ⚠ Bu motor Next.js'te YAŞAR, worker'da değil. Worker cron'u bunu bir iç uç
 *   üzerinden çağırır. Sebep: taşıma istemcileri (Spotify/Apple/YT token yönetimi,
 *   eşleştirme, önbellek) burada. Python'a kopyalamak İKİ KOD üretirdi — sapma
 *   kaynağı. Tek kaynak, tek doğru.
 */

export interface QueueBatchResult {
  queueId: string
  processed: number
  added: number
  notFound: number
  status: 'completed' | 'running' | 'paused' | 'failed'
  remaining: number
}

/** Kuyruğa yeni bir taşıma işi ekler; şarkı kalemlerini de doldurur. */
export async function enqueueMigration(params: {
  userId: string
  playlistId: string
  playlistName: string
  source: MigrationPlatform
  target: MigrationPlatform
  autoSync?: boolean
}): Promise<{ queueId: string; totalTracks: number }> {
  const { userId, playlistId, playlistName, source, target, autoSync } = params
  const supabase = await createClient()

  // §1.65: PostgREST tek istekte ~1000 satırda kırpar — 1000+ şarkılık bir
  // playlist'te limitsiz select SESSİZCE eksik taşımaya yol açardı (bugünkü
  // en büyük playlist 242 şarkı; bu koruma gelecekteki büyük içe aktarımlar için).
  const PAGE = 1000
  let offset = 0
  const rows: Array<{ track_id: string | null }> = []
  while (true) {
    const { data: page, error: trackErr } = await supabase
      .from('playlist_tracks')
      .select('track_id')
      .eq('playlist_id', playlistId)
      .order('position')
      .range(offset, offset + PAGE - 1)
    if (trackErr) throw new Error(`Playlist şarkıları okunamadı: ${trackErr.message}`)
    rows.push(...(page ?? []))
    if (!page || page.length < PAGE) break
    offset += PAGE
  }
  const trackIds = rows.map((r) => r.track_id).filter(Boolean) as string[]
  if (trackIds.length === 0) throw new Error('Bu playlist boş — taşınacak şarkı yok.')

  // Sıra: kullanıcının mevcut kuyruğunun SONUNA ekle.
  const { data: last } = await supabase
    .from('migration_queue')
    .select('position')
    .eq('user_id', userId)
    .in('status', ['queued', 'running', 'paused'])
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle()

  const nextPosition = (last?.position ?? -1) + 1

  const { data: job, error: jobErr } = await supabase
    .from('migration_queue')
    .insert({
      user_id: userId,
      playlist_id: playlistId,
      playlist_name: playlistName,
      source,
      target,
      position: nextPosition,
      total_tracks: trackIds.length,
      auto_sync: autoSync ?? false,
    })
    .select('id')
    .single()

  // 0074'teki tekil indeks: aynı playlist aynı hedefe İKİ KEZ kuyruğa girmez.
  if (jobErr) {
    if (jobErr.code === '23505') {
      throw new Error('Bu playlist zaten bu platforma taşınmak üzere sırada.')
    }
    throw new Error(`Kuyruğa eklenemedi: ${jobErr.message}`)
  }

  const items = trackIds.map((id) => ({ queue_id: job.id, track_id: id }))
  const { error: itemErr } = await supabase.from('migration_queue_items').insert(items)
  if (itemErr) {
    // Kalemler yazılamadıysa iş yarım kalır — kuyruk kaydını GERİ AL.
    // Yoksa "0 şarkılık" hayalet iş sonsuza kadar sırada bekler.
    await supabase.from('migration_queue').delete().eq('id', job.id)
    throw new Error(`Şarkı kalemleri yazılamadı: ${itemErr.message}`)
  }

  return { queueId: job.id, totalTracks: trackIds.length }
}

/**
 * Sıradaki işten BİR PARTİ işler (worker cron çağırır).
 *
 * Kapasite = min(plan limiti − bugün kullanılan, havuzda kalan).
 * Kapasite 0 ise hiçbir şey yapmaz — bu HATA DEĞİL, "bugünlük doldu" demek.
 */
export async function processNextBatch(): Promise<QueueBatchResult | { idle: true; reason: string }> {
  const svc = await createServiceClient()

  // En öncelikli bekleyen iş (kullanıcının sırası + oluşturma zamanı).
  const { data: job } = await svc
    .from('migration_queue')
    .select('*')
    .in('status', ['queued', 'running'])
    .order('status', { ascending: true }) // 'queued' < 'running' alfabetik; ikisi de uygun
    .order('position', { ascending: true })
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (!job) return { idle: true, reason: 'kuyruk boş' }

  const { data: capacity } = await svc.rpc('user_migration_capacity_today', {
    p_user_id: job.user_id,
  })
  const capToday = typeof capacity === 'number' ? capacity : 0

  if (capToday <= 0) {
    // Kapasite dolu — HATA DEĞİL. İş sırada bekler, yarın devam eder.
    return { idle: true, reason: 'günlük kapasite doldu' }
  }

  // Bu partide işlenecek şarkılar.
  const { data: pending } = await svc
    .from('migration_queue_items')
    .select('track_id, tracks(id, isrc, title, artists, duration_ms, spotify_id, yt_video_id)')
    .eq('queue_id', job.id)
    .eq('status', 'pending')
    .limit(capToday)

  const batch = pending ?? []
  if (batch.length === 0) {
    // Bekleyen kalmadı → iş bitti.
    await finalizeJob(svc, job)
    return { queueId: job.id, processed: 0, added: 0, notFound: 0, status: 'completed', remaining: 0 }
  }

  await svc
    .from('migration_queue')
    .update({
      status: 'running',
      started_at: job.started_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', job.id)

  // Hedef playlist: ilk partide OLUŞTUR, sonrakilerde AYNISINA ekle.
  let targetPlaylistId = job.target_playlist_id as string | null
  if (!targetPlaylistId) {
    targetPlaylistId = await createTargetPlaylist(
      job.user_id,
      job.target as MigrationPlatform,
      job.playlist_name,
    )
    await svc
      .from('migration_queue')
      .update({ target_playlist_id: targetPlaylistId })
      .eq('id', job.id)
  }

  const tokens = await getUserTokens(job.user_id, job.target as MigrationPlatform).catch(() => null)

  // trackId + platform ID birlikte tutulur — ekleme sonrası hangi track_id'nin
  // gerçekten eklendiğini işaretleyebilmek için (bkz. addTracksToTarget yorumu:
  // eşleşme ≠ ekleme, matched'ı ekleme sonucuna göre hesapla).
  const resolvedPairs: Array<{ trackId: string; platformId: string }> = []
  let notFound = 0

  for (const item of batch) {
    const track = item.tracks as unknown as QueueTrack | null

    if (!track) {
      await markItem(svc, job.id, item.track_id, 'failed', null, 'track_missing')
      notFound += 1
      continue
    }

    const resolved = await resolveTrackOnTarget(
      track,
      job.target as MigrationPlatform,
      job.user_id,
      tokens,
    )

    if (resolved) {
      resolvedPairs.push({ trackId: item.track_id, platformId: resolved })
    } else {
      await markItem(svc, job.id, item.track_id, 'not_found', null, 'not_found')
      notFound += 1
    }
  }

  let addedCount = 0
  if (resolvedPairs.length > 0) {
    const addResult = await addTracksToTarget(
      job.user_id,
      job.target as MigrationPlatform,
      targetPlaylistId,
      resolvedPairs.map((p) => p.platformId),
    )
    addedCount = addResult.addedCount
    // Sıralı eklendiği için ilk addedCount kadarı gerçekten eklendi, kalanı değil
    // (YT Music dalı ilk hatada break eder — bkz. addTracksToTarget).
    for (let i = 0; i < resolvedPairs.length; i++) {
      const pair = resolvedPairs[i]
      if (i < addedCount) {
        await markItem(svc, job.id, pair.trackId, 'added', pair.platformId, null)
      } else {
        await markItem(svc, job.id, pair.trackId, 'failed', pair.platformId, 'not_added_to_target')
      }
    }
  }

  // Kotayı ARANAN + EKLENEN şarkı sayısı kadar artır (bulunamayan da kota yedi).
  await svc.rpc('user_migration_quota_increment', {
    p_user_id: job.user_id,
    p_count: batch.length,
  })

  const notAddedCount = resolvedPairs.length - addedCount
  const doneNow = (job.done_tracks ?? 0) + addedCount
  const failedNow = (job.failed_tracks ?? 0) + notFound + notAddedCount
  const remaining = (job.total_tracks ?? 0) - doneNow - failedNow

  await svc
    .from('migration_queue')
    .update({
      done_tracks: doneNow,
      failed_tracks: failedNow,
      last_batch_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', job.id)

  if (remaining <= 0) {
    await finalizeJob(svc, { ...job, done_tracks: doneNow })
    return {
      queueId: job.id,
      processed: batch.length,
      added: addedCount,
      notFound,
      status: 'completed',
      remaining: 0,
    }
  }

  return {
    queueId: job.id,
    processed: batch.length,
    added: addedCount,
    notFound,
    status: 'running',
    remaining,
  }
}

async function markItem(
  svc: ServiceClient,
  queueId: string,
  trackId: string,
  status: 'added' | 'not_found' | 'failed',
  targetId: string | null,
  reason: string | null,
): Promise<void> {
  await svc
    .from('migration_queue_items')
    .update({ status, target_id: targetId, reason, updated_at: new Date().toISOString() })
    .eq('queue_id', queueId)
    .eq('track_id', trackId)
}

async function finalizeJob(
  svc: ServiceClient,
  job: { id: string; user_id: string; playlist_id: string; target: string; auto_sync: boolean; done_tracks?: number },
): Promise<void> {
  await svc
    .from('migration_queue')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', job.id)

  await createSyncRuleIfRequested({
    userId: job.user_id,
    playlistId: job.playlist_id,
    target: job.target as MigrationPlatform,
    autoSync: job.auto_sync,
    migrationStatus: 'completed',
  })
}
