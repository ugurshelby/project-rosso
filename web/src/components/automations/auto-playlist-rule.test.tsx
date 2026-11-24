import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AutoPlaylistRule } from './auto-playlist-rule'

vi.mock('@/lib/i18n/provider', () => ({ useT: () => ({ t: (key: string) => key }) }))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('automatic Spotify playlist rules', () => {
  it.each([['monthly', 'top_month'], ['yearly', 'top_year']] as const)('persists a new %s rule in both directions', async (variant, ruleType) => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response('{}'))
    vi.stubGlobal('fetch', fetch)
    render(<AutoPlaylistRule variant={variant} initialRule={null} />)
    const toggle = screen.getByRole('checkbox')

    for (const enabled of [true, false]) {
      fireEvent.click(toggle)
      await waitFor(() => expect(toggle).toBeEnabled())
      expect(fetch).toHaveBeenLastCalledWith('/api/automations/playlist-rule', expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ rule_type: ruleType, track_count: 50, target_platforms: ['spotify'], enabled, sort_by: 'plays' }),
      }))
    }
  })

  it('restores the saved state when the request fails', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockRejectedValue(new Error('offline'))
    vi.stubGlobal('fetch', fetch)
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(<AutoPlaylistRule variant="monthly" initialRule={{
      rule_type: 'top_month', enabled: true, target_platforms: [], track_count: 20,
    }} />)
    const toggle = screen.getByRole('checkbox')

    fireEvent.click(toggle)
    expect(await screen.findByText('automations.autoPlaylistRule.feedback.failed')).toBeVisible()
    expect(toggle).toBeChecked()
    expect(fetch).toHaveBeenCalledOnce()
    expect(log).toHaveBeenCalledOnce()
  })
})
