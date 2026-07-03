import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PlaylistCard, type PlaylistCardData } from './playlist-card'

const basePlaylist: PlaylistCardData = {
  id: 'pl-1',
  name: 'My Playlist',
  platform: 'spotify',
  track_count: 12,
  cover_url: null,
  synced_at: null,
}

describe('PlaylistCard — son senkron göstergesi', () => {
  it('synced_at doluysa "Son güncelleme" metnini gösterir', () => {
    render(
      <PlaylistCard
        playlist={{ ...basePlaylist, synced_at: '2026-07-03T10:00:00Z' }}
      />,
    )
    expect(screen.getByText(/Son güncelleme/)).toBeInTheDocument()
  })

  it('synced_at null ise "Son güncelleme" metni gösterilmez', () => {
    render(<PlaylistCard playlist={basePlaylist} />)
    expect(screen.queryByText(/Son güncelleme/)).not.toBeInTheDocument()
  })
})
