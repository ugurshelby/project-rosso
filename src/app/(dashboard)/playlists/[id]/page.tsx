import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { isUuid } from '@/lib/security/route-params'
import { PlaylistDetailHero } from '@/components/playlists/playlist-detail-hero'
import { PlaylistGrowthChart } from '@/components/playlists/playlist-growth-chart'
import { TrackTable } from '@/components/playlists/track-table'
import { getPlaylistGrowth } from '@/lib/library/playlist-growth'
import { SyncToggle } from '@/components/playlists/sync-toggle'
import { RecommendationsSection } from './recommendations-section'
import {
  SyncPanelRoot,
  SyncPanelAccordion,
} from '@/components/playlists/sync-panel-accordion'
import type { Platform } from '@rosso/shared-types'
import styles from '@/components/playlists/playlist-detail.module.css'

export const metadata: Metadata = {
  title: 'Çalma listesi — Rosso',
}

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function PlaylistDetailPage({ params }: PageProps) {
  const { id } = await params
  if (!isUuid(id)) notFound()  // P4: geçersiz id DB'ye gitmeden 404
  const user = await requireAuth()
  const supabase = await createClient()

  // ── Üç sorgu PARALEL (2026-07-30 performans turu, Aşama 1 — Bulgu 6.2-B) ──
  // Eskiden üç aşama SERİ bekliyordu: playlist → sync_rules → mode → bağlantılar.
  // Oysa üçü de yalnız URL'deki `id` ve `user.id`'ye bağlı; birbirlerinin
  // sonucuna ihtiyaçları yok → aynı anda gidebilirler (bir ağ turu kazancı).
  //
  // Öneri motoru bu listeden ÇIKARILDI: ölçülen en pahalı sayfa sorgusuydu
  // (4400 ms ort., 7933 ms en kötü) ve hero + şarkı tablosunu bekletiyordu.
  // Artık <Suspense> ile ayrıca akıyor → `recommendations-section.tsx`.
  const [{ data: playlist }, { data: syncRuleRaw }, { data: connections }] =
    await Promise.all([
      supabase
        .from('playlists')
        .select(`
          id, name, platform, platform_id, track_count, cover_url, description, synced_at,
          playlist_tracks (
            position,
            tracks (
              id, title, artists, isrc, duration_ms, album, spotify_id
            )
          )
        `)
        .eq('id', id)
        .eq('user_id', user.id)
        .order('position', { referencedTable: 'playlist_tracks' })
        .single(),
      supabase
        .from('sync_rules')
        .select('id, target_platforms, conflict_policy, enabled, last_synced_at')
        .eq('user_id', user.id)
        .eq('playlist_id', id)
        .single(),
      supabase
        .from('platform_connections')
        .select('platform')
        .eq('user_id', user.id)
        .eq('is_active', true),
    ])

  if (!playlist) notFound()

  // A1 + A8 — ikisi de `playlist_track_events`'ten okur ve birbirine bağlı
  // değil → paralel. (A8 = migration 0182: eşleştirme A1 ile birebir aynı,
  // ad VEYA URI. Tek parametreli eski imza 21 listede çalışıyordu, bu 30'da.)
  //
  // ⚠ Eşleşme KISMİ: Spotify export'unda playlist URI'si yok, ad üzerinden
  // eşleşiyoruz (112 listenin 30'u — ölçüldü). Eşleşmeyen listede harita boş
  // döner ve sütun hiç görünmez; grafik de hiç render edilmez.
  const [{ data: addedRows }, growthSeries] = await Promise.all([
    supabase.rpc('playlist_track_added_dates', {
      p_user_id: user.id,
      p_playlist_id: id,
    }),
    getPlaylistGrowth(user.id, id),
  ])
  const addedAtByTrack = new Map<string, string>(
    (addedRows ?? [])
      .filter((r): r is { track_id: string; added_at: string } => Boolean(r.added_at))
      .map((r) => [r.track_id, r.added_at]),
  )

  const connectedPlatforms = connections?.map((c) => c.platform) ?? []

  const trackRows = (playlist.playlist_tracks ?? []).map((pt) => ({
    position: pt.position,
    tracks: pt.tracks
      ? {
          id: (pt.tracks as { id: string }).id,
          title: (pt.tracks as { title: string }).title,
          artist_name: (pt.tracks as { artists: string[] }).artists,
          isrc: (pt.tracks as { isrc: string | null }).isrc,
          duration_ms: (pt.tracks as { duration_ms: number | null }).duration_ms,
          album: (pt.tracks as { album: string | null }).album,
          album_image_url: null,
          spotify_id: (pt.tracks as { spotify_id: string | null }).spotify_id,
        }
      : null,
    addedAt: pt.tracks
      ? addedAtByTrack.get((pt.tracks as { id: string }).id) ?? null
      : null,
  }))

  // Hero metadata satırı (§ playlist hero redesign, 2026-07-30) — bilinmeyen
  // (null) duration_ms'ler toplama katılmaz; hiç bilinen yoksa null (satırda
  // gösterilmez, uydurma "0 dk" yazılmaz).
  const totalDurationMs = trackRows.reduce(
    (sum, row) => sum + (row.tracks?.duration_ms ?? 0),
    0,
  )

  const syncRule = syncRuleRaw
    ? {
        id: syncRuleRaw.id,
        target_platforms: syncRuleRaw.target_platforms as string[],
        conflict_policy: syncRuleRaw.conflict_policy as 'source_wins' | 'union' | 'manual',
        enabled: syncRuleRaw.enabled,
        last_synced_at: syncRuleRaw.last_synced_at,
      }
    : null

  return (
    <SyncPanelRoot>
      <PlaylistDetailHero
        id={playlist.id}
        name={playlist.name}
        description={playlist.description}
        coverUrl={playlist.cover_url}
        platform={playlist.platform as Platform}
        trackCount={playlist.track_count}
        totalDurationMs={totalDurationMs > 0 ? totalDurationMs : null}
        syncedAt={playlist.synced_at}
        platformId={playlist.platform_id}
        syncEnabled={syncRule?.enabled ?? false}
        connectedPlatforms={connectedPlatforms as Platform[]}
      />

      <section className={styles.trackSection} aria-label="Şarkılar">
        <TrackTable rows={trackRows} />
      </section>

      {/* A8 — büyüme grafiği. Şarkı tablosundan SONRA: önce "bu listede ne var"
          sorusu cevaplanır, sonra "nasıl bu hâle geldi". Seri 3 aydan kısaysa
          bileşen kendisi null döner (eşleşen 30 listenin 16'sı geçiyor). */}
      <PlaylistGrowthChart series={growthSeries} title={`${playlist.name} nasıl büyüdü`} />

      {/* FAZ 7 (B21): öneri yoksa bileşen kendisi null döner — boş kutu göstermeyiz.
          2026-07-30 (Aşama 1, Bulgu 6.2-A): en ağır sorgu (4400 ms ort.) buradan
          ayrıldı; sayfa artık onu beklemiyor, bölüm <Suspense> ile akıyor.
          fallback boş — bileşenin kendisi de öneri yoksa null döndürüyor, sayfa
          sonunda iskelet titremesi yaratmaya değmez (taste'teki aynı gerekçe). */}
      <Suspense fallback={null}>
        <RecommendationsSection userId={user.id} playlistId={id} />
      </Suspense>

      <SyncPanelAccordion>
        <SyncToggle
          playlistId={id}
          playlistPlatform={playlist.platform}
          initialRule={syncRule}
          connectedPlatforms={connectedPlatforms}
        />
        {connectedPlatforms.length > 0 && (
          <p className={styles.syncHint}>
            Sıra korunmaz — şarkılar ekleme sırasıyla görünür.
          </p>
        )}
      </SyncPanelAccordion>
    </SyncPanelRoot>
  )
}
