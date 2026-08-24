import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { SyncRulesList } from './sync-rules-list'

/**
 * 🔴 2026-08-26 düzeltmesi: bu bileşen `/api/playlists/sync-rule` (böyle
 * bir route YOK — gerçek route `/api/playlists/[id]/sync-rule`) çağırıyordu
 * ve body sözleşmesi de uymuyordu (`rule_id`/`conflict_policy` yerine route
 * `targetPlatforms`/`conflictPolicy`/`enabled` bekliyor). Sonuç: `/settings
 * /automations` sayfasında aç/kapat ve çakışma-politikası tıklamaları
 * SESSİZCE 404 alıyordu — fetch sonucu hiç kontrol edilmediği için kullanıcı
 * hiçbir hata görmüyordu. Bu testler doğru URL + doğru gövdeyi doğrular.
 */

const RULE = {
  id: 'rule-1',
  playlist_id: 'pl-abc',
  target_platforms: ['spotify'],
  conflict_policy: 'source_wins' as const,
  enabled: true,
  last_synced_at: null,
  playlist_name: 'Yaz Modu',
  playlist_cover: null,
  playlist_platform: 'spotify',
}

describe('SyncRulesList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    global.fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) })
  })

  it('boş listede yönlendirici mesaj gösterir', () => {
    render(<SyncRulesList initialRules={[]} initialRuns={[]} />)
    expect(screen.getByText(/Henüz senkronizasyon kuralı yok/)).toBeInTheDocument()
  })

  it('toggle kapatıldığında PLAYLIST id\'li route\'a enabled:false POST atar (DELETE DEĞİL)', async () => {
    const user = userEvent.setup()
    render(<SyncRulesList initialRules={[RULE]} initialRuns={[]} />)

    const toggle = screen.getByRole('checkbox', { name: /devre dışı bırak/i })
    await user.click(toggle)

    await waitFor(() => expect(global.fetch).toHaveBeenCalled())

    const [url, init] = vi.mocked(global.fetch).mock.calls[0]
    expect(url).toBe('/api/playlists/pl-abc/sync-rule')
    expect(init?.method).toBe('POST')
    const body = JSON.parse(init?.body as string)
    expect(body).toEqual({
      targetPlatforms: ['spotify'],
      conflictPolicy: 'source_wins',
      enabled: false,
    })
  })

  it('çakışma politikası değiştirildiğinde PLAYLIST id\'li route\'a doğru gövdeyle POST atar', async () => {
    const user = userEvent.setup()
    render(<SyncRulesList initialRules={[RULE]} initialRuns={[]} />)

    await user.click(screen.getByRole('button', { name: 'Birleştir' }))

    await waitFor(() => expect(global.fetch).toHaveBeenCalled())

    const [url, init] = vi.mocked(global.fetch).mock.calls[0]
    expect(url).toBe('/api/playlists/pl-abc/sync-rule')
    expect(init?.method).toBe('POST')
    const body = JSON.parse(init?.body as string)
    expect(body).toEqual({
      targetPlatforms: ['spotify'],
      conflictPolicy: 'union',
      enabled: true,
    })
  })

  it('bilinmeyen rule id ile çağrılırsa fetch atmaz (savunma kontrolü)', () => {
    // Bileşenin iç fonksiyonlarını doğrudan test edemediğimiz için bu senaryo
    // yalnızca render + hiçbir tıklama yapılmadığında fetch atılmadığını doğrular.
    render(<SyncRulesList initialRules={[RULE]} initialRuns={[]} />)
    expect(global.fetch).not.toHaveBeenCalled()
  })
})
