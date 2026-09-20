import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { LastPlayedWidget } from './LastPlayedWidget'
import { PinnedPlaylists } from './PinnedPlaylists'
import { HighlightsWidget } from './HighlightsWidget'
import { TopFiveOverview } from './TopFiveOverview'
import type { LastPlayedTrack, FeaturedPlaylist, Favorite } from '@/lib/profile/queries'

// Mock useToast
vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({ toast: vi.fn() }),
}))

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}))

// Mock next/image
vi.mock('next/image', () => ({
  __esModule: true,
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}))

// Mock CoverArt
vi.mock('@/components/media/cover-art', () => ({
  CoverArt: ({ id, fallback }: { id?: string | null; fallback?: React.ReactNode }) => (
    <div data-testid={`cover-art-${id ?? 'none'}`}>{fallback}</div>
  ),
}))

describe('Universal Music Components', () => {
  describe('LastPlayedWidget', () => {
    it('renders track name and artist when track is provided', () => {
      const mockTrack: LastPlayedTrack = {
        trackId: 'track-123',
        trackName: 'Midnight City',
        artistName: 'M83',
        playedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      }

      render(<LastPlayedWidget track={mockTrack} />)
      expect(screen.getByText('Midnight City')).toBeDefined()
      expect(screen.getByText('M83')).toBeDefined()
      expect(screen.getByText('Last played')).toBeDefined()
    })

    it('renders clean fallback when track is null', () => {
      render(<LastPlayedWidget track={null} />)
      expect(screen.getByText('Nothing played recently.')).toBeDefined()
    })
  })

  describe('PinnedPlaylists', () => {
    const mockPlaylist: FeaturedPlaylist = {
      id: 'pl-1',
      name: 'Vibes 2026',
      platform: 'spotify',
      coverUrl: null,
      trackCount: 12,
      tracks: [
        {
          id: 't-1',
          title: 'Starboy',
          artistName: 'The Weeknd',
        },
      ],
      externalUrl: 'https://open.spotify.com/playlist/pl-1',
    }

    it('renders playlist details and track info', () => {
      render(<PinnedPlaylists playlist={mockPlaylist} isSelf={false} />)
      expect(screen.getByText('Vibes 2026')).toBeDefined()
      expect(screen.getByText('Starboy')).toBeDefined()
      expect(screen.getByText('The Weeknd')).toBeDefined()
      // Visitor should NOT see the Change button
      expect(screen.queryByText('Change')).toBeNull()
    })

    it('shows Change button when isSelf is true', () => {
      render(<PinnedPlaylists playlist={mockPlaylist} isSelf={true} />)
      expect(screen.getByText('Change')).toBeDefined()
    })

    it('renders public fallback message when empty and not isSelf', () => {
      render(<PinnedPlaylists playlist={null} isSelf={false} />)
      expect(screen.getByText("User hasn't pinned any playlists yet.")).toBeDefined()
      expect(screen.queryByText('Choose playlist')).toBeNull()
    })

    it('renders owner prompt and Choose playlist button when empty and isSelf', () => {
      render(<PinnedPlaylists playlist={null} isSelf={true} />)
      expect(screen.getByText('Profilinde göstermek istediğin bir playlist seç.')).toBeDefined()
      expect(screen.getByText('Choose playlist')).toBeDefined()
    })
  })

  describe('HighlightsWidget', () => {
    it('renders top artist and top song when provided', () => {
      const mockArtist: Favorite = {
        label: 'Daft Punk',
        sublabel: 'Electronic',
        minutesPlayed: 140,
      }
      const mockSong: Favorite = {
        label: 'Get Lucky',
        sublabel: 'Daft Punk',
        trackId: 'track-456',
        minutesPlayed: 75,
      }

      render(<HighlightsWidget topArtist={mockArtist} topSong={mockSong} />)
      expect(screen.getAllByText('Daft Punk').length).toBeGreaterThan(0)
      expect(screen.getByText('Get Lucky')).toBeDefined()
    })

    it('renders clean fallback when no highlights exist', () => {
      render(<HighlightsWidget topArtist={null} topSong={null} />)
      expect(screen.getByText('No highlights recorded yet.')).toBeDefined()
    })
  })

  describe('TopFiveOverview', () => {
    const mockTracks = [
      { rank: 1, trackId: 't-1', title: 'Song One', artist: 'Artist A' },
      { rank: 2, trackId: 't-2', title: 'Song Two', artist: 'Artist B' },
    ]
    const mockArtists = ['Artist Alpha', 'Artist Beta']
    const mockAlbums = [
      { name: 'Random Access Memories', artist: 'Daft Punk', playCount: 42 },
    ]

    it('renders tabs and displays tracks by default', () => {
      render(
        <TopFiveOverview
          tracks={mockTracks}
          artists={mockArtists}
          albums={mockAlbums}
        />,
      )

      expect(screen.getByText('Top 5 Overview')).toBeDefined()
      expect(screen.getByText('Tracks')).toBeDefined()
      expect(screen.getByText('Artists')).toBeDefined()
      expect(screen.getByText('Albums')).toBeDefined()

      expect(screen.getByText('Song One')).toBeDefined()
      expect(screen.getByText('Artist A')).toBeDefined()
      expect(screen.getByText('01')).toBeDefined()
      expect(screen.getByText('02')).toBeDefined()
    })

    it('switches to Artists tab on click', () => {
      render(
        <TopFiveOverview
          tracks={mockTracks}
          artists={mockArtists}
          albums={mockAlbums}
        />,
      )

      fireEvent.click(screen.getByRole('tab', { name: /artists/i }))
      expect(screen.getByText('Artist Alpha')).toBeDefined()
      expect(screen.getByText('Artist Beta')).toBeDefined()
    })

    it('switches to Albums tab on click', () => {
      render(
        <TopFiveOverview
          tracks={mockTracks}
          artists={mockArtists}
          albums={mockAlbums}
        />,
      )

      fireEvent.click(screen.getByRole('tab', { name: /albums/i }))
      expect(screen.getByText('Random Access Memories')).toBeDefined()
      expect(screen.getByText(/42 plays/)).toBeDefined()
    })

    it('renders empty fallback states when lists are empty', () => {
      render(<TopFiveOverview tracks={[]} artists={[]} albums={[]} />)

      expect(screen.getByText('No top tracks recorded yet.')).toBeDefined()

      fireEvent.click(screen.getByRole('tab', { name: /artists/i }))
      expect(screen.getByText('No top artists recorded yet.')).toBeDefined()

      fireEvent.click(screen.getByRole('tab', { name: /albums/i }))
      expect(screen.getByText('No top albums recorded yet.')).toBeDefined()
    })
  })
})
