import 'server-only'

import sharp from 'sharp'
import { moodCoverSvg } from '@/lib/analytics/mood-cover-svg'
import type { MoodKey } from '@/lib/analytics/mood'
import { getUserTokens } from '@/lib/migration/engine'
import { fetchWithRetry } from '@/lib/migration/fetch-retry'

/**
 * FAZ MOOD Katman 4 (Efendim 2026-07-26): "Spotify'a ekle"nce ürettiğimiz SVG
 * kapak Spotify playlist'ine de gelsin.
 *
 * Spotify KISITI (§1.5 — dokümandan doğrulandı): PUT /v1/playlists/{id}/images
 *   - Body: base64-encoded JPEG (SVG/PNG KABUL ETMEZ), Content-Type: image/jpeg
 *   - Max ~256 KB (base64'ten SONRA). 640×640 mood JPEG'i ~30-60 KB → güvenli.
 *   - Scope: ugc-image-upload (zaten OAuth'ta, bkz. spotify/connect/route.ts).
 *
 * İKİNCİL iş: kapak yüklenemese bile playlist oluştu + şarkılar eklendi. Bu
 * yüzden hata FIRLATILMAZ, yalnız loglanır — playlist'i düşürmez (createTargetPlaylist
 * içindeki follow ile aynı felsefe).
 */

/** SVG mood kapağını Spotify'ın istediği base64 JPEG'e çevirir. */
async function renderMoodCoverJpegBase64(moodKey: MoodKey): Promise<string> {
  const svg = moodCoverSvg(moodKey, 640)
  const jpeg = await sharp(Buffer.from(svg))
    .jpeg({ quality: 82, progressive: false })
    .toBuffer()
  return jpeg.toString('base64')
}

/**
 * Mood SVG kapağını verilen Spotify playlist'ine yükler.
 * Başarısızlık taşımayı DÜŞÜRMEZ — {ok} döner, hata loglanır.
 */
export async function uploadMoodCoverToSpotify(
  userId: string,
  playlistId: string,
  moodKey: MoodKey,
): Promise<{ ok: boolean }> {
  try {
    const tokens = await getUserTokens(userId, 'spotify')
    if (!tokens.access_token) return { ok: false }

    const base64 = await renderMoodCoverJpegBase64(moodKey)

    // Spotify: base64 JPEG string DOĞRUDAN body (JSON değil).
    const res = await fetchWithRetry(
      `https://api.spotify.com/v1/playlists/${playlistId}/images`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
          'Content-Type': 'image/jpeg',
        },
        body: base64,
      },
    )
    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      console.warn(
        `Mood kapak yükleme başarısız: ${res.status} ${detail.slice(0, 160)} — ` +
          `playlist ${playlistId} oluştu ama kapak boş kalabilir`,
      )
      return { ok: false }
    }
    return { ok: true }
  } catch (err) {
    console.warn(
      `Mood kapak yükleme exception (playlist ${playlistId}): ` +
        `${err instanceof Error ? err.message : String(err)}`,
    )
    return { ok: false }
  }
}
