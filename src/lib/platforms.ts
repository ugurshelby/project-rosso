import type { Platform } from '@/types/database'

/** Platform görsel konfigürasyonu — tek kaynak (design.md §5). */
export const platformConfig: Record<Platform, { color: string; label: string }> = {
  spotify: { color: 'var(--color-spotify)', label: 'Spotify' },
  apple_music: { color: 'var(--color-apple)', label: 'Apple Music' },
  yt_music: { color: 'var(--color-yt-music)', label: 'YouTube Music' },
}
