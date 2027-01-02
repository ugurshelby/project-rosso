// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'

const { triggerSmartSyncIfNeededMock, systemLogMock } = vi.hoisted(() => ({
  triggerSmartSyncIfNeededMock: vi.fn(),
  systemLogMock: vi.fn(async () => {}),
}))

vi.mock('@/lib/services/spotify-sync-recently-played', () => ({
  triggerSmartSyncIfNeeded: triggerSmartSyncIfNeededMock,
}))

vi.mock('@/lib/observability/logger', () => ({
  systemLog: systemLogMock,
}))

import { triggerUserRefresh } from './trigger-refresh'

describe('triggerUserRefresh', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    triggerSmartSyncIfNeededMock.mockResolvedValue(null)
  })

  it('senkron bitene kadar gerçekten bekler (after() uyumlu)', async () => {
    let resolveSync!: () => void
    triggerSmartSyncIfNeededMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSync = () => resolve(null)
        }),
    )

    let finished = false
    const promise = triggerUserRefresh('u-1', 'both').then(() => {
      finished = true
    })

    await Promise.resolve()
    await Promise.resolve()
    expect(triggerSmartSyncIfNeededMock).toHaveBeenCalledWith('u-1')
    expect(finished).toBe(false)

    resolveSync()
    await promise
    expect(finished).toBe(true)
  })

  it('hata fırlatmaz ve başarısızlığı systemLog ile kaydeder', async () => {
    triggerSmartSyncIfNeededMock.mockRejectedValueOnce(new Error('spotify down'))

    await expect(triggerUserRefresh('u-2', 'recently_played')).resolves.toBeUndefined()
    expect(systemLogMock).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: 'spotify_trigger_refresh',
        userId: 'u-2',
        platform: 'spotify',
        severity: 'warn',
        errorMessage: 'spotify down',
      }),
    )
  })

  it('yalnız playlists istenirse recently-played senkronunu çağırmaz', async () => {
    await triggerUserRefresh('u-3', 'playlists')
    expect(triggerSmartSyncIfNeededMock).not.toHaveBeenCalled()
  })
})
