import {
  MOCK_AVATARS,
  MOCK_COVERS,
  MOCK_DISCOVER,
  MOCK_JOURNEY,
  MOCK_MESSAGES,
  MOCK_PLAYLISTS,
  MOCK_PROFILE,
  MOCK_TASTE,
} from '@/lib/marketing/product-showcase'

let preloaded = false

/** Vitrin görsellerini viewport yaklaşınca bir kez önbelleğe al. */
export function preloadShowcaseImages(): void {
  if (preloaded || typeof window === 'undefined') return
  preloaded = true

  const cdnUrls = [
    MOCK_JOURNEY.origin.cover,
    ...MOCK_JOURNEY.podium.map((t) => t.cover),
    ...MOCK_TASTE.now.map((t) => t.cover),
    ...MOCK_TASTE.evergreen.map((t) => t.cover),
    ...MOCK_DISCOVER.hero.sharedRare.map((a) => a.cover),
    ...MOCK_MESSAGES.active.mutual,
    ...MOCK_MESSAGES.messages.flatMap((m) => {
      const urls: string[] = []
      if ('track' in m && m.track) urls.push(m.track.cover)
      if ('playlist' in m && m.playlist) urls.push(m.playlist.cover)
      return urls
    }),
    MOCK_PROFILE.topArtist.cover,
    MOCK_PROFILE.featured.cover,
    ...MOCK_PROFILE.recent.map((t) => t.cover),
    ...MOCK_PLAYLISTS.library.map((p) => p.cover),
    MOCK_PLAYLISTS.detail.cover,
    ...MOCK_PLAYLISTS.detail.tracks.map((t) => t.cover),
    MOCK_PLAYLISTS.transfer.item.cover,
  ]

  const unique = [...new Set([...Object.values(MOCK_COVERS), ...Object.values(MOCK_AVATARS), ...cdnUrls])]
  for (const src of unique) {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
  }
}
