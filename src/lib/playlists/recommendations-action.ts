'use server'

import { requireAuth } from '@/lib/auth'
import {
  getPlaylistRecommendations,
  getRecommendationMode,
  type PlaylistRecommendation,
} from './recommendations'

/**
 * Refresh butonu server action'ı (2026-07-18, Efendim: "mevcut öneriler
 * yerine yeni alternatif öneriler getirilsin"). RPC zaten `stable` (aynı
 * girdi + aynı veri = aynı sonuç) — "yeni" öneri almanın gerçek yolu skor
 * sıralamasında bir sonraki dilime inmek değil, playlist/dinleme verisi
 * değiştiğinde farklı sonuç dönmesidir. v1: aynı RPC'yi limit'i genişletip
 * ÖNCEKİ gösterilenleri client'ta çıkararak "alternatif" sağlar.
 */
export async function refreshPlaylistRecommendations(
  playlistId: string,
  excludeTrackIds: string[],
): Promise<PlaylistRecommendation[]> {
  const user = await requireAuth()
  // P0.6: mod faza bağlı — Faz 2'de global katalog, Faz 3+'ta kendi geçmişi.
  const mode = await getRecommendationMode(user.id)
  // Önceki + yeni tur için yeterli havuz — dışlananları çıkarıp ilk 5'i döneriz.
  const pool = await getPlaylistRecommendations(user.id, playlistId, 20, mode)
  const filtered = pool.filter((r) => !excludeTrackIds.includes(r.trackId))
  return (filtered.length > 0 ? filtered : pool).slice(0, 5)
}
