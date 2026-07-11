import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PlaylistRecommendations } from './playlist-recommendations'
import type { PlaylistRecommendation } from '@/lib/playlists/recommendations'

function rec(over: Partial<PlaylistRecommendation> = {}): PlaylistRecommendation {
  return {
    trackId: 't1',
    title: 'Vazgeçtim Senden',
    artists: ['Mavi Gri'],
    album: 'Album',
    spotifyId: 'sp1',
    genres: ['alternatif', 'rock', 'pop'],
    playCount: 271,
    ...over,
  }
}

describe('PlaylistRecommendations', () => {
  it('öneri yoksa bölümü HİÇ render etmez (uydurma öneri yok ilkesi)', () => {
    const { container } = render(<PlaylistRecommendations recommendations={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('şarkı, sanatçı ve dinleme sayısını gösterir', () => {
    render(<PlaylistRecommendations recommendations={[rec()]} />)
    expect(screen.getByText('Vazgeçtim Senden')).toBeInTheDocument()
    expect(screen.getByText('Mavi Gri')).toBeInTheDocument()
    expect(screen.getByText(/271/)).toBeInTheDocument()
  })

  it('en fazla 2 tür rozeti gösterir (kart taşmasın)', () => {
    render(<PlaylistRecommendations recommendations={[rec()]} />)
    expect(screen.getByText('alternatif')).toBeInTheDocument()
    expect(screen.getByText('rock')).toBeInTheDocument()
    expect(screen.queryByText('pop')).not.toBeInTheDocument()
  })

  it('spotify_id varsa kart Spotify bağlantısı olur', () => {
    render(<PlaylistRecommendations recommendations={[rec()]} />)
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', 'https://open.spotify.com/track/sp1')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('spotify_id yoksa bağlantı DEĞİL (kırık link üretmeyiz)', () => {
    render(<PlaylistRecommendations recommendations={[rec({ spotifyId: null })]} />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('Vazgeçtim Senden')).toBeInTheDocument()
  })

  it('sanatçı bilinmiyorsa çökmez', () => {
    render(<PlaylistRecommendations recommendations={[rec({ artists: [] })]} />)
    expect(screen.getByText('Bilinmeyen sanatçı')).toBeInTheDocument()
  })
})
