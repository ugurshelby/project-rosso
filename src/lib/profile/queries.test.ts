// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { deriveArchetype } from './queries'
import { getPlaylistExternalUrl } from '@/lib/platforms'

describe('deriveArchetype', () => {
  it('maps jazz to Midnight Jazz mood', () => {
    const out = deriveArchetype({ hour: 23, playCount: 10 }, 'Jazz')
    expect(out.mood).toBe('Midnight Jazz')
  })

  it('maps pop/dance to Neon Pop mood', () => {
    expect(deriveArchetype({ hour: 14, playCount: 5 }, 'Pop').mood).toBe('Neon Pop')
  })

  it('maps indie/evening to Electric Indie', () => {
    expect(deriveArchetype({ hour: 19, playCount: 5 }, 'Indie Rock').mood).toBe('Electric Indie')
  })

  it('maps late-night ambient to Lo-fi Dawn', () => {
    expect(deriveArchetype({ hour: 2, playCount: 5 }, 'Ambient').mood).toBe('Lo-fi Dawn')
  })

  it('falls back to a valid archetype when data is missing', () => {
    const out = deriveArchetype(null, null)
    expect(out.archetype.length).toBeGreaterThan(0)
  })
})

/**
 * Sabitlenen playlist'in platform bağlantısı (Efendim, 2026-07-21):
 * "başka kullanıcılar benim profilime bakarken playlistimi açmak isteyebilir,
 * direkt yönlendirme yapmalı."
 *
 * getFeaturedPlaylist Supabase'e bağlı olduğu için burada URL kuralını
 * doğruluyoruz — kartın gösterdiği adres bu fonksiyondan geliyor.
 */
describe('sabitlenen playlist — platform bağlantısı', () => {
  it('Spotify playlist adresi üretir', () => {
    expect(getPlaylistExternalUrl('spotify', 'pl123')).toBe(
      'https://open.spotify.com/playlist/pl123',
    )
  })

  it('YouTube Music playlist adresi üretir', () => {
    expect(getPlaylistExternalUrl('yt_music', 'PL9')).toBe(
      'https://music.youtube.com/playlist?list=PL9',
    )
  })

  it('platform_id yoksa null döner — kart bağlantısız gösterilir', () => {
    expect(getPlaylistExternalUrl('spotify', null)).toBeNull()
    expect(getPlaylistExternalUrl('spotify', undefined)).toBeNull()
  })
})
