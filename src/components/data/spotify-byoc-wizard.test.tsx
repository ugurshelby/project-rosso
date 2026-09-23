import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  SpotifyByocWizard,
  SPOTIFY_REDIRECT_URI,
} from './spotify-byoc-wizard'

describe('SpotifyByocWizard', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('bağlı değilken Adım 1 ve Adım 2 panellerini render eder', () => {
    render(
      <SpotifyByocWizard
        initialStatus={{
          configured: false,
          verified: false,
          clientId: null,
          verifiedAt: null,
        }}
        isSpotifyConnected={false}
      />,
    )

    expect(screen.getByText('1. Spotify’da Uygulama Oluştur')).toBeInTheDocument()
    expect(screen.getByText('2. Kimlik Bilgilerini Yapıştır')).toBeInTheDocument()
    expect(screen.getAllByText(SPOTIFY_REDIRECT_URI).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /Doğrula ve Spotify’a Bağlan/i })).toBeInTheDocument()
  })

  it('bağlı ve doğrulanmış durumdayken kilitli bağlı kartını gösterir', () => {
    render(
      <SpotifyByocWizard
        initialStatus={{
          configured: true,
          verified: true,
          clientId: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4',
          verifiedAt: '2026-09-23T12:00:00Z',
        }}
        isSpotifyConnected={true}
      />,
    )

    expect(screen.getByText('Kendi Spotify Geliştirici Uygulamanız Bağlı')).toBeInTheDocument()
    expect(screen.getByText('Limitsiz Kişisel Kota')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Bağlantıyı Kes/i })).toBeInTheDocument()
    // Yapıştırma formu kilitli ve gizli olmalı
    expect(screen.queryByText('2. Kimlik Bilgilerini Yapıştır')).not.toBeInTheDocument()
  })

  it('redirect URI hatası geldiğinde uyarı banner’ını görüntüler', () => {
    render(
      <SpotifyByocWizard
        initialStatus={{
          configured: true,
          verified: true,
          clientId: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4',
          verifiedAt: '2026-09-23T12:00:00Z',
        }}
        isSpotifyConnected={false}
        errorCode="spotify_byoc_redirect_uri"
      />,
    )

    expect(
      screen.getByText(/Spotify bağlantıyı reddetti \(Redirect URI Uyuşmazlığı\)/i),
    ).toBeInTheDocument()
    // Redirect URI hatası varken bağlı ekranına geçilmez, form alanı açık tutulur
    expect(screen.getByText('2. Kimlik Bilgilerini Yapıştır')).toBeInTheDocument()
  })

  it('geçersiz hex formatında Client ID girildiğinde hata gösterir', async () => {
    const user = userEvent.setup()
    render(
      <SpotifyByocWizard
        initialStatus={{
          configured: false,
          verified: false,
          clientId: null,
          verifiedAt: null,
        }}
        isSpotifyConnected={false}
      />,
    )

    const clientIdInput = screen.getByLabelText('Client ID')
    const secretInput = screen.getByLabelText('Client Secret')

    await user.type(clientIdInput, 'gecersiz-id')
    await user.type(secretInput, 'gecersiz-secret')

    const submitBtn = screen.getByRole('button', { name: /Doğrula ve Spotify’a Bağlan/i })
    await user.click(submitBtn)

    expect(
      await screen.findByText(/Spotify kimlik bilgileri 32 karakterlik hex dizeleri olmalıdır/i),
    ).toBeInTheDocument()
  })

  it('başarılı doğrulamada API çağrısı yapar ve yönlendirme durumuna geçer', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true }),
    })
    global.fetch = fetchMock

    render(
      <SpotifyByocWizard
        initialStatus={{
          configured: false,
          verified: false,
          clientId: null,
          verifiedAt: null,
        }}
        isSpotifyConnected={false}
      />,
    )

    const validHex32_1 = '0123456789abcdef0123456789abcdef'
    const validHex32_2 = 'abcdef0123456789abcdef0123456789'

    await user.type(screen.getByLabelText('Client ID'), validHex32_1)
    await user.type(screen.getByLabelText('Client Secret'), validHex32_2)

    await user.click(screen.getByRole('button', { name: /Doğrula ve Spotify’a Bağlan/i }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/spotify/byoc',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: validHex32_1,
            clientSecret: validHex32_2,
          }),
        }),
      )
    })

    expect(
      await screen.findByText(/Kimlik bilgileri doğrulandı! Spotify yetkilendirmesi başlatılıyor/i),
    ).toBeInTheDocument()
  })
})
