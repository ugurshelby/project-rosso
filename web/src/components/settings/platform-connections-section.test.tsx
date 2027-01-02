import type { ReactElement } from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { I18nProvider } from '@/lib/i18n/provider'
import { settings as settingsEn } from '@/lib/i18n/messages/en/settings'
import { PlatformConnectionsSection } from './platform-connections-section'

function renderWithI18n(ui: ReactElement) {
  return render(
    <I18nProvider locale="en" messages={{ settings: settingsEn }}>
      {ui}
    </I18nProvider>,
  )
}

const disconnectedSpotify = [
  {
    platform: 'spotify' as const,
    displayName: 'Spotify',
    connected: false,
    lastSyncedAt: null,
  },
]

const connectedSpotify = [
  {
    platform: 'spotify' as const,
    displayName: 'Spotify',
    connected: true,
    lastSyncedAt: '2026-12-01T10:00:00Z',
  },
]

describe('PlatformConnectionsSection', () => {
  const originalLocation = window.location

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    })
  })

  it('spotifyAccess=approved iken Spotify bağlı değilse onay notunu gizler', () => {
    renderWithI18n(
      <PlatformConnectionsSection
        platforms={disconnectedSpotify}
        spotifyAccess="approved"
      />,
    )

    expect(
      screen.queryByText(settingsEn.platformConnections.accessNotes.approved),
    ).not.toBeInTheDocument()
  })

  it('spotifyAccess=approved iken Spotify bağlıysa onay notunu gösterir', () => {
    renderWithI18n(
      <PlatformConnectionsSection
        platforms={connectedSpotify}
        spotifyAccess="approved"
      />,
    )

    expect(
      screen.getByText(settingsEn.platformConnections.accessNotes.approved),
    ).toBeInTheDocument()
  })

  it('Spotify hesabı kayıtlı değil derken "onaylandı" notunu göstermez', async () => {
    renderWithI18n(
      <PlatformConnectionsSection
        platforms={connectedSpotify}
        spotifyAccess="approved"
        errorCode="spotify_pending_access"
      />,
    )

    expect(
      await screen.findByText(settingsEn.platformConnections.infoMessages.spotifyPendingAccess),
    ).toBeInTheDocument()
    expect(
      screen.queryByText(settingsEn.platformConnections.accessNotes.approved),
    ).not.toBeInTheDocument()
  })

  it('pending ve rejected notları bağlı değilken de görünmeye devam eder', () => {
    const { rerender } = renderWithI18n(
      <PlatformConnectionsSection
        platforms={disconnectedSpotify}
        spotifyAccess="pending"
        spotifyEmailBiliniyor={true}
      />,
    )

    expect(
      screen.getByText(settingsEn.platformConnections.accessNotes.pending),
    ).toBeInTheDocument()

    rerender(
      <I18nProvider locale="en" messages={{ settings: settingsEn }}>
        <PlatformConnectionsSection
          platforms={disconnectedSpotify}
          spotifyAccess="rejected"
        />
      </I18nProvider>,
    )

    expect(
      screen.getByText(settingsEn.platformConnections.accessNotes.rejected),
    ).toBeInTheDocument()
  })

  it('spotify_byoc_redirect_uri ve spotify_invalid hata kodlarını doğru mesajla gösterir', async () => {
    const { rerender } = renderWithI18n(
      <PlatformConnectionsSection
        platforms={disconnectedSpotify}
        errorCode="spotify_byoc_redirect_uri"
      />,
    )

    await waitFor(() => {
      expect(
        screen.getByText(settingsEn.platformConnections.errors.spotifyByocRedirectUri),
      ).toBeInTheDocument()
    })
    expect(settingsEn.platformConnections.errors.spotifyByocRedirectUri.toLowerCase()).not.toContain(
      'below',
    )

    rerender(
      <I18nProvider locale="en" messages={{ settings: settingsEn }}>
        <PlatformConnectionsSection
          platforms={disconnectedSpotify}
          errorCode="spotify_invalid"
        />
      </I18nProvider>,
    )

    await waitFor(() => {
      expect(
        screen.getByText(settingsEn.platformConnections.errors.generic),
      ).toBeInTheDocument()
    })
  })

  it('bağlan butonuna basınca yönlendirme süresince meşgul kalır ve bfcache pageshow ile sıfırlanır', () => {
    const assignMock = vi.fn()
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        origin: 'https://www.project-rosso.site',
        href: 'https://www.project-rosso.site/data',
        assign: assignMock,
        reload: vi.fn(),
      },
    })

    renderWithI18n(<PlatformConnectionsSection platforms={disconnectedSpotify} />)

    const connectBtn = screen.getByRole('button', { name: 'Connect Spotify' })
    fireEvent.click(connectBtn)

    expect(assignMock).toHaveBeenCalledWith('https://www.project-rosso.site/api/spotify/connect')
    expect(connectBtn).toBeDisabled()
    expect(connectBtn).toHaveTextContent(settingsEn.platformConnections.connecting)

    // Normal pageshow (persisted=false) sıfırlamaz
    act(() => {
      const normalEvent = Object.assign(new Event('pageshow'), { persisted: false })
      window.dispatchEvent(normalEvent)
    })
    expect(connectBtn).toBeDisabled()

    // bfcache dönüşünde (persisted=true) sıfırlanır
    act(() => {
      const bfcacheEvent = Object.assign(new Event('pageshow'), { persisted: true })
      window.dispatchEvent(bfcacheEvent)
    })
    expect(connectBtn).toBeEnabled()
    expect(connectBtn).toHaveTextContent(settingsEn.platformConnections.connect)
  })

  it('onay bekleyen bağlı kartta Bağlantıyı kes yerine Yeniden bağlan butonunu gösterir', () => {
    const assignMock = vi.fn()
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        origin: 'https://www.project-rosso.site',
        href: 'https://www.project-rosso.site/data',
        assign: assignMock,
        reload: vi.fn(),
      },
    })

    renderWithI18n(
      <PlatformConnectionsSection
        platforms={connectedSpotify}
        spotifyAccess="pending"
        spotifyEmailBiliniyor={true}
      />,
    )

    const reconnectBtn = screen.getByRole('button', { name: 'Refresh Spotify access' })
    expect(reconnectBtn).toHaveTextContent(settingsEn.platformConnections.reconnect)
    expect(screen.queryByRole('button', { name: 'Disconnect Spotify' })).not.toBeInTheDocument()

    fireEvent.click(reconnectBtn)
    expect(assignMock).toHaveBeenCalledWith('https://www.project-rosso.site/api/spotify/connect')
  })
})
