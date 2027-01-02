import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { I18nProvider } from '@/lib/i18n/provider'
import { createTranslator } from '@/lib/i18n/full'
import { data as dataEn } from '@/lib/i18n/messages/en/data'
import { settings as settingsEn } from '@/lib/i18n/messages/en/settings'

let sharedAppReady = true
let isSharedMember = true
let byocStatus = {
  configured: false,
  verified: false,
  active: false,
  clientId: null as string | null,
  verifiedAt: null as string | null,
}
let connectionRows: Array<{
  platform: string
  is_active: boolean
  last_synced_at: string | null
  apple_reauth_required: boolean | null
  subscription_active: boolean | null
}> = []
let spotifyAccess: 'pending' | 'approved' | 'active' | 'rejected' | null = null
let spotifyEmailKnown = false
let hasLikeWriteScope = true

vi.mock('@/lib/auth', () => ({
  requireAuth: vi.fn(async () => ({ id: 'user-1', email: 'friend@example.com' })),
}))

vi.mock('@/lib/auth/davet', () => ({
  paylasilanAppUyesiMi: vi.fn(async () => isSharedMember),
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(async () => ({
    from: () => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        in: async () => ({ data: connectionRows, error: null }),
        then: (resolve: (value: { data: typeof connectionRows; error: null }) => void) =>
          resolve({ data: connectionRows, error: null }),
      }
      return chain
    },
  })),
}))

vi.mock('@/lib/spotify/byoc', () => ({
  getByocStatus: vi.fn(async () => byocStatus),
  paylasilanSpotifyAppHazirMi: vi.fn(() => sharedAppReady),
}))

vi.mock('@/lib/spotify/allowlist', () => ({
  getSpotifyAccessStatus: vi.fn(async () => spotifyAccess),
  spotifyEpostasiBiliniyorMu: vi.fn(async () => spotifyEmailKnown),
}))

vi.mock('@/lib/spotify/scope-durumu', () => ({
  begeniYazmaIzniVarMi: vi.fn(async () => hasLikeWriteScope),
}))

vi.mock('@/lib/platform-auth', () => ({
  getAppOrigin: () => 'https://www.project-rosso.site',
}))

vi.mock('@/lib/i18n/server', () => ({
  getT: vi.fn(async () => createTranslator('en')),
}))

vi.mock('../settings/spotify-export', () => ({
  SpotifyExport: () => <div data-testid="spotify-export">ZIP Upload</div>,
}))

import DataPage from './page'

async function renderDataPage(params: { connected?: string; error?: string } = {}) {
  const ui = await DataPage({ searchParams: Promise.resolve(params) })
  return render(
    <I18nProvider locale="en" messages={{ data: dataEn, settings: settingsEn }}>
      {ui}
    </I18nProvider>,
  )
}

describe('DataPage', () => {
  beforeEach(() => {
    sharedAppReady = true
    isSharedMember = true
    byocStatus = {
      configured: false,
      verified: false,
      active: false,
      clientId: null,
      verifiedAt: null,
    }
    connectionRows = []
    spotifyAccess = null
    spotifyEmailKnown = false
    hasLikeWriteScope = true
  })

  it('paylaşılan Spotify uygulaması hazırken sihirbazı gizler, bağlan butonunu etkinleştirir ve ZIP rehberini kapalı gösterir', async () => {
    const { container } = await renderDataPage()

    expect(screen.queryByLabelText('Client ID')).not.toBeInTheDocument()
    expect(screen.queryByText(/Paste your credentials/i)).not.toBeInTheDocument()

    const connectBtn = screen.getByRole('button', { name: 'Connect Spotify' })
    expect(connectBtn).toBeEnabled()

    const sections = container.querySelectorAll('section')
    expect(sections).toHaveLength(2)

    const details = container.querySelector('details')
    expect(details).toBeInTheDocument()
    expect(details?.open).toBe(false)
    expect(screen.getByText('How do I get my ZIP file?')).toBeInTheDocument()
    expect(screen.getByTestId('spotify-export')).toBeInTheDocument()
  })

  it('paylaşılan uygulama yok ve BYOC aktif değilken sihirbazı gösterir, bağlantı bölümünü gizler', async () => {
    sharedAppReady = false

    const { container } = await renderDataPage()

    expect(screen.getByLabelText('Client ID')).toBeInTheDocument()
    expect(screen.getByText(/Paste your credentials/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Connect Spotify' })).not.toBeInTheDocument()

    const details = container.querySelector('details')
    expect(details).toBeInTheDocument()
    expect(details?.open).toBe(false)
  })

  it('paylaşılan uygulama yok ama BYOC doğrulanmışsa sihirbazın altında bağlantı bölümünü de gösterir', async () => {
    sharedAppReady = false
    byocStatus = {
      configured: true,
      verified: true,
      active: false,
      clientId: 'a'.repeat(32),
      verifiedAt: '2026-12-01T00:00:00Z',
    }

    const { container } = await renderDataPage()

    expect(screen.getByLabelText('Client ID')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Connect Spotify' })).toBeEnabled()
    // Tek bağlan kontrolü: sihirbaz ikinci bir OAuth linki göstermez.
    expect(container.querySelector('a[href="/api/spotify/connect"]')).toBeNull()
  })

  it('üyenin kişisel uygulaması kayıtlı ama bağlı değilse sihirbazla düzeltebilir', async () => {
    byocStatus = {
      configured: true,
      verified: true,
      active: false,
      clientId: 'a'.repeat(32),
      verifiedAt: '2026-12-01T00:00:00Z',
    }

    await renderDataPage()

    expect(screen.getByLabelText('Client ID')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Connect Spotify' })).toBeEnabled()
  })

  it('paylaşılan uygulama yok ama BYOC aktifse sihirbazı gizler ve bağlantı kartını gösterir', async () => {
    sharedAppReady = false
    byocStatus = {
      configured: true,
      verified: true,
      active: true,
      clientId: 'a'.repeat(32),
      verifiedAt: '2026-12-01T00:00:00Z',
    }
    connectionRows = [
      {
        platform: 'spotify',
        is_active: true,
        last_synced_at: '2026-12-01T00:00:00Z',
        apple_reauth_required: false,
        subscription_active: true,
      },
    ]

    await renderDataPage()

    expect(screen.queryByLabelText('Client ID')).not.toBeInTheDocument()
    expect(screen.queryByText(/Your own Spotify developer app is connected/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Disconnect Spotify' })).toBeInTheDocument()
  })

  it('paylaşılan uygulama hazır olsa bile dış hesap sihirbazı görür ve etkin bağlan butonu görmez', async () => {
    sharedAppReady = true
    isSharedMember = false

    await renderDataPage()

    expect(screen.getByLabelText('Client ID')).toBeInTheDocument()
    expect(screen.getByText(/Paste your credentials/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Connect Spotify' })).not.toBeInTheDocument()
  })

  it('halihazırda bağlı dış hesap için bağlantıyı kes butonlu bağlantı kartı görünmeye devam eder', async () => {
    sharedAppReady = true
    isSharedMember = false
    connectionRows = [
      {
        platform: 'spotify',
        is_active: true,
        last_synced_at: '2026-12-01T00:00:00Z',
        apple_reauth_required: false,
        subscription_active: true,
      },
    ]

    await renderDataPage()

    expect(screen.getByRole('button', { name: 'Disconnect Spotify' })).toBeInTheDocument()
  })
})
