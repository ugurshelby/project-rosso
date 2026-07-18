import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StoryDeck } from './story-deck'
import { ToastProvider } from '@/components/ui/toast'
import type { Recap } from '@/lib/recap/read'

// StoryDeck artık paylaş butonu için useToast kullanıyor (2026-07-13, desktop
// ambient/kontrol revizyonu) — gerçek uygulamada dashboard layout ToastProvider
// ile sarıyor, testte de aynı ortam kurulmalı.
function renderDeck(recap: Recap) {
  return render(<ToastProvider><StoryDeck recap={recap} /></ToastProvider>)
}

/**
 * FAZ R6 — story-deck'in izleme işareti.
 *
 * Bu davranış Musical Journey kilidinin (§5.2) TEK tetikleyicisi. Kaybolursa
 * kullanıcı 10 recap'i de izlese kilit asla açılmaz — bu yüzden test var.
 */

const recap: Recap = {
  id: '11111111-1111-1111-1111-111111111111',
  period_type: 'year',
  period_label: '2025',
  period_start: '2025-01-01',
  period_end: '2025-12-31',
  status: 'frozen',
  generated_at: '2026-01-01T00:00:00Z',
  payload: {
    total_minutes: 1200,
    track_count: 300,
    artist_count: 90,
    top_tracks: [],
    top_artists: [],
    genre_distribution: [{ genre: 'pop', weight: 1 }],
    hourly: Array(24).fill(1),
  },
}

// 2026-07-19: sideNavBtn (yan oklar) kaldırıldı (Efendim: "sağ sol geçiş
// butonları olmasın tıklanınca geçiyor zaten") — tek navigasyon kaynağı artık
// .navZones tap-zone'ları. O div aria-hidden olduğu için erişilebilirlik
// ağacında görünmez, `hidden: true` ile sorgulanması gerekiyor.
function nextBtn() {
  return screen.getByRole('button', { name: 'Sonraki kart', hidden: true })
}
function prevBtn() {
  return screen.getByRole('button', { name: 'Önceki kart', hidden: true })
}

async function goToClosingCard(user: ReturnType<typeof userEvent.setup>) {
  for (let i = 0; i < 4; i++) await user.click(nextBtn()) // kapanış = index 4 (5. kart)
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 200 })))
})

describe('StoryDeck — izleme işareti (Journey kilidinin tetikleyicisi)', () => {
  it('son karta gelmeden İŞARETLEMEZ (yarım izleme sayılmaz)', async () => {
    const user = userEvent.setup()
    renderDeck(recap)

    await user.click(nextBtn()) // yalnız 1 kart ilerle

    expect(fetch).not.toHaveBeenCalled()
  })

  it('son karta gelince /api/recap/viewed çağırır', async () => {
    const user = userEvent.setup()
    renderDeck(recap)
    await goToClosingCard(user)

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))
    const [url, init] = vi.mocked(fetch).mock.calls[0]!
    expect(url).toBe('/api/recap/viewed')
    expect(JSON.parse((init as RequestInit).body as string)).toEqual({ recapId: recap.id })
  })

  it('ileri-geri gezinse de YALNIZ BİR KEZ gönderir', async () => {
    const user = userEvent.setup()
    renderDeck(recap)
    await goToClosingCard(user)
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))

    // Geri git, tekrar kapanış kartına gel — ikinci POST olmamalı.
    await user.click(prevBtn())
    await user.click(nextBtn())

    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('işaretleme başarısız olursa deneyimi BOZMAZ (kart yine görünür)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    const user = userEvent.setup()
    renderDeck(recap)
    await goToClosingCard(user)

    // Çökmeden kapanış kartında duruyoruz. Alt kontrol çubuğu kalktığı için
    // (Instagram Stories navigasyonu) sayaç yerine storyBar segment sayısını
    // kontrol ediyoruz: 5 kart, 5. (son) segment dolu.
    await waitFor(() => {
      const segments = document.querySelectorAll('[class*="storyBarSegment"]')
      expect(segments).toHaveLength(5)
    })
  })
})
