import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PlaylistRecommendations } from './playlist-recommendations'
import type { PlaylistRecommendation } from '@/lib/playlists/recommendations'

vi.mock('@/lib/playlists/recommendations-action', () => ({
  refreshPlaylistRecommendations: vi.fn(async () => []),
}))

function rec(over: Partial<PlaylistRecommendation> = {}): PlaylistRecommendation {
  return {
    trackId: 't1',
    title: 'Vazgeçtim Senden',
    artists: ['Mavi Gri'],
    album: 'Album',
    spotifyId: 'sp1',
    genres: ['alternatif', 'rock', 'pop'],
    playCount: 271,
    reason: 'loved',
    ...over,
  }
}

describe('PlaylistRecommendations', () => {
  it('öneri yoksa bölümü HİÇ render etmez (uydurma öneri yok ilkesi)', () => {
    const { container } = render(<PlaylistRecommendations playlistId="pl1" recommendations={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('şarkı, sanatçı ve dinleme sayısını gösterir', () => {
    render(<PlaylistRecommendations playlistId="pl1" recommendations={[rec()]} />)
    expect(screen.getByText('Vazgeçtim Senden')).toBeInTheDocument()
    expect(screen.getByText('Mavi Gri')).toBeInTheDocument()
    expect(screen.getByText(/271/)).toBeInTheDocument()
  })

  it('en fazla 2 tür rozeti gösterir (kart taşmasın)', () => {
    render(<PlaylistRecommendations playlistId="pl1" recommendations={[rec()]} />)
    expect(screen.getByText('alternatif')).toBeInTheDocument()
    expect(screen.getByText('rock')).toBeInTheDocument()
    expect(screen.queryByText('pop')).not.toBeInTheDocument()
  })

  it('artist_discovery öneride "keşfet" etiketi gösterir, dinleme sayısı değil', () => {
    render(<PlaylistRecommendations playlistId="pl1" recommendations={[rec({ reason: 'artist_discovery' })]} />)
    expect(screen.getByText('keşfet')).toBeInTheDocument()
    expect(screen.queryByText(/kez dinledin/)).not.toBeInTheDocument()
  })

  /* DAVRANIŞ DEĞİŞTİ (Efendim, 2026-07-11): kart artık Spotify'a değil, şarkı
     DETAY sayfasına götürüyor. Detay sayfası zaten "Spotify'da aç" düğmesi
     taşıyor — kullanıcı önce kendi hikâyesini görüyor, sonra dilerse çıkıyor. */
  it('kart şarkı detay sayfasına götürür', () => {
    render(<PlaylistRecommendations playlistId="pl1" recommendations={[rec()]} />)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/track/t1')
  })

  it('spotify_id olmasa da kart yine detaya götürür (detay Spotify’dan bağımsız)', () => {
    render(<PlaylistRecommendations playlistId="pl1" recommendations={[rec({ spotifyId: null })]} />)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/track/t1')
    expect(screen.getByText('Vazgeçtim Senden')).toBeInTheDocument()
  })

  it('sanatçı bilinmiyorsa çökmez', () => {
    render(<PlaylistRecommendations playlistId="pl1" recommendations={[rec({ artists: [] })]} />)
    expect(screen.getByText('Bilinmeyen sanatçı')).toBeInTheDocument()
  })
})
