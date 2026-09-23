import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SpotifyZipGuide, SPOTIFY_PRIVACY_URL } from './spotify-zip-guide'

describe('SpotifyZipGuide', () => {
  it('Spotify hesap gizliliği mockup başlığını ve linkini render eder', () => {
    render(<SpotifyZipGuide />)

    expect(screen.getByText('Spotify Hesap Gizliliği')).toBeInTheDocument()
    expect(screen.getByText('Tüm Geçmiş Dinleme Verilerini İndirme')).toBeInTheDocument()

    const links = screen.getAllByRole('link', { name: /Spotify Gizlilik/i })
    expect(links.length).toBeGreaterThan(0)
    expect(links[0]).toHaveAttribute('href', SPOTIFY_PRIVACY_URL)
    expect(links[0]).toHaveAttribute('target', '_blank')
  })

  it('Rosso için gerekli olan "Ayrıntılı Çevrimiçi Dinleme Geçmişi" paketini vurgulu render eder', () => {
    render(<SpotifyZipGuide />)

    expect(screen.getByText('Ayrıntılı Çevrimiçi Dinleme Geçmişi')).toBeInTheDocument()
    expect(screen.getByText('★ Zorunlu')).toBeInTheDocument()
    expect(screen.getAllByText('Önerilir')).toHaveLength(2)
    expect(screen.getByText('Hesap Verileri')).toBeInTheDocument()
    expect(screen.getByText('Teknik Günlük Verileri')).toBeInTheDocument()
  })

  it('dürüst süre ve API takip beklentilerini içeren 4 kartlık kılavuzu gösterir', () => {
    render(<SpotifyZipGuide />)

    expect(screen.getByText('Hazırlık Süresi')).toBeInTheDocument()
    expect(screen.getByText('API Takibi Yoktur')).toBeInTheDocument()
    expect(screen.getByText('E-posta Bildirimi')).toBeInTheDocument()
    expect(screen.getByText('Rosso’ya Yükleme')).toBeInTheDocument()
  })
})
