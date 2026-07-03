import type { Platform } from '@/types/database'

/** Platform görsel konfigürasyonu — tek kaynak (design.md §5). */
export const platformConfig: Record<Platform, { color: string; label: string }> = {
  spotify: { color: 'var(--color-spotify)', label: 'Spotify' },
  apple_music: { color: 'var(--color-apple)', label: 'Apple Music' },
  yt_music: { color: 'var(--color-yt-music)', label: 'YouTube Music' },
}

/** Platformdaki playlist URL'si — platform_id yoksa null. */
export function getPlaylistExternalUrl(
  platform: Platform,
  platformId: string | null | undefined,
): string | null {
  if (!platformId) return null

  switch (platform) {
    case 'spotify':
      return `https://open.spotify.com/playlist/${platformId}`
    case 'apple_music':
      return `https://music.apple.com/playlist/${platformId}`
    case 'yt_music':
      return `https://music.youtube.com/playlist?list=${platformId}`
    default: {
      const _exhaustive: never = platform
      return _exhaustive
    }
  }
}
