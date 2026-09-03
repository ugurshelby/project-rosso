import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const refreshMock = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: refreshMock }),
}))

import { TrackReorderButtons } from './track-reorder-buttons'

/**
 * Efendim (2026-08-11): playlist detayında şarkı sıralaması yukarı/aşağı
 * ok ile değişmeli, `/api/playlists/[id]/reorder`'a POST atmalı.
 */
describe('TrackReorderButtons', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn()
  })

  it('ilk satırda yukarı ok devre dışı', () => {
    render(
      <TrackReorderButtons
        playlistId="pl1"
        position={0}
        trackTitle="Şarkı A"
        isFirst
        isLast={false}
      />,
    )
    expect(screen.getByRole('button', { name: /yukarı taşı/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /aşağı taşı/i })).toBeEnabled()
  })

  it('son satırda aşağı ok devre dışı', () => {
    render(
      <TrackReorderButtons
        playlistId="pl1"
        position={4}
        trackTitle="Şarkı A"
        isFirst={false}
        isLast
      />,
    )
    expect(screen.getByRole('button', { name: /aşağı taşı/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /yukarı taşı/i })).toBeEnabled()
  })

  it('yukarı tıklayınca doğru position+direction ile POST atar', async () => {
    vi.mocked(global.fetch).mockResolvedValue({ ok: true } as Response)
    const user = userEvent.setup()

    render(
      <TrackReorderButtons
        playlistId="pl1"
        position={2}
        trackTitle="Şarkı B"
        isFirst={false}
        isLast={false}
      />,
    )

    await user.click(screen.getByRole('button', { name: /yukarı taşı/i }))

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/playlists/pl1/reorder',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ position: 2, direction: 'up' }),
      }),
    )
    expect(refreshMock).toHaveBeenCalled()
  })

  it('başarısız istekte router.refresh çağrılmaz', async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Already at the top.' }),
    } as Response)
    const user = userEvent.setup()

    render(
      <TrackReorderButtons
        playlistId="pl1"
        position={2}
        trackTitle="Şarkı B"
        isFirst={false}
        isLast={false}
      />,
    )

    await user.click(screen.getByRole('button', { name: /aşağı taşı/i }))

    expect(refreshMock).not.toHaveBeenCalled()
  })
})
