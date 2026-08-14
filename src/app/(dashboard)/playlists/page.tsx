import type { Metadata } from 'next'
import { Music, FolderOpen, Plus } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { triggerUserRefresh } from '@/lib/sync/trigger-refresh'
import { createClient } from '@/lib/supabase/server'
import { PlaylistHero } from '@/components/playlists/playlist-hero'
import { PlaylistWorkspace } from '@/components/playlists/playlist-workspace'
import { LikedSongsEntry } from '@/components/playlists/liked-songs-entry'
import { getPhaseState } from '@/lib/phase/read'
import { getLikedSongsPage } from '@/lib/library/liked-songs'
import type { Platform } from '@rosso/shared-types'
import Link from 'next/link'
import styles from '@/components/playlists/playlists.module.css'

export const metadata: Metadata = {
  title: 'Çalma listeleri — Rosso',
}

export default async function PlaylistsPage() {
  const user = await requireAuth()

  // FAZ 2: playlist'leri arka planda tazele (fire-and-forget).
  void triggerUserRefresh(user.id, 'playlists')

  const supabase = await createClient()

  const [{ data: playlists }, { data: connections }, { data: autoRules }, phase] =
    await Promise.all([
      supabase
        .from('playlists')
        .select('id, name, platform, track_count, cover_url, synced_at, platform_id')
        .eq('user_id', user.id)
        .order('name'),
      supabase
        .from('platform_connections')
        .select('platform')
        .eq('user_id', user.id)
        .eq('is_active', true),
      // Hero aksiyon butonundaki "açık" noktası (G-FAZ 0).
      supabase
        .from('auto_playlist_rules')
        .select('enabled')
        .eq('user_id', user.id)
        .eq('rule_type', 'top_month')
        .limit(1),
      getPhaseState(user.id),
    ])

  // "Beğenilen Şarkılar" girişindeki sayı. Faz 4 kilitliyse hiç sorulmaz —
  // kilitli kullanıcıda RPC boş döner, boşuna tur atmaya gerek yok.
  // `limit: 1` yeter: RPC toplamı her satırda taşıyor (ayrı COUNT turu yok).
  const likedCount = phase.capabilities.canSeeLikedSongs
    ? (await getLikedSongsPage(user.id, { limit: 1, offset: 0 })).total
    : null

  const list = playlists ?? []
  const connectedPlatforms = new Set((connections ?? []).map((c) => c.platform))
  const totalTracks = list.reduce((sum, p) => sum + (p.track_count ?? 0), 0)
  const platformCount = new Set(list.map((p) => p.platform)).size
  const hasConnections = connectedPlatforms.size > 0

  return (
    <>
      {/* FAZ UI-4: ortak PageHeader + ayrı istatistik çubuğu yerine tek hero.
          Sayılar artık başlığın SAĞINDA (masaüstü) / ALTINDA (mobil). */}
      <PlaylistHero
        playlistCount={list.length}
        platformCount={platformCount}
        trackCount={totalTracks}
        showActions={hasConnections && list.length > 0}
        autoPlaylistEnabled={autoRules?.[0]?.enabled ?? false}
        /*
         * Hero dokusu kütüphanenin kendi kapaklarından doğar
         * (2026-08-13). En ÇOK ŞARKILI listelerin kapağı seçiliyor —
         * ilk sıradakiler değil: liste `name`'e göre sıralı geldiği
         * için ilk 5 alfabetik olurdu ve kullanıcının kütüphanesini
         * temsil etmezdi. En kalabalık listeler onun asıl kimliği.
         */
        coverUrls={[...list]
          .filter((p) => p.cover_url)
          .sort((a, b) => (b.track_count ?? 0) - (a.track_count ?? 0))
          .slice(0, 5)
          .map((p) => p.cover_url as string)}
      />

      {/* Beğenilen Şarkılar — kütüphaneden BAĞIMSIZ giriş. Playlist hiç yokken
          bile gösterilir: beğeniler ZIP'ten gelir, playlist senkronuna bağlı
          değil (Faz 4 kilitliyse sayfa kendi açıklamasını gösterir). */}
      <LikedSongsEntry trackCount={likedCount} />

      {list.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>
            {hasConnections ? (
              <FolderOpen size={40} strokeWidth={1} />
            ) : (
              <Music size={40} strokeWidth={1} />
            )}
          </div>
          <h2 className={styles.emptyTitle}>
            {hasConnections ? 'Henüz playlist yok' : 'Platform bağlantısı gerekli'}
          </h2>
          <p className={styles.emptyDesc}>
            {hasConnections
              ? 'Platform\'larından playlist senkronizasyonu başlatmak için veri bölümüne git.'
              : 'Playlist\'lerini burada yönetmek için en az bir platformu bağlamalısın.'}
          </p>
          <div className={styles.emptyActions}>
            {hasConnections ? (
              <Link href="/data" className={styles.emptyActionPrimary}>
                <Plus size={14} />
                Senkronizasyon başlat
              </Link>
            ) : (
              <Link href="/data" className={styles.emptyActionPrimary}>
                Platform bağla
              </Link>
            )}
          </div>
          <div className={styles.dropZone} aria-label="Playlist sürükle bırak alanı">
            <span className={styles.dropZoneText}>Playlist dosyası sürükle & bırak</span>
            <span className={styles.dropZoneSubtext}>yakında</span>
          </div>
        </div>
      ) : (
        <PlaylistWorkspace
          playlists={list}
          connectedPlatforms={Array.from(connectedPlatforms) as Platform[]}
        />
      )}
    </>
  )
}
