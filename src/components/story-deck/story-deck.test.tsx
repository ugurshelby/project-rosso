import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StoryDeck } from './story-deck'
import type { Recap } from '@/lib/recap/read'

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

// Not: navZones div'i aria-hidden → içindeki butonlar erişilebilirlik ağacında
// görünmez. getAllByRole yalnız alt kontrolleri döndürür (tek "Sonraki kart").
function nextBtn() {
  return screen.getByRole('button', { name: 'Sonraki kart' })
}
function prevBtn() {
  return screen.getByRole('button', { name: 'Önceki kart' })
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
    render(<StoryDeck recap={recap} />)

    await user.click(nextBtn()) // yalnız 1 kart ilerle

    expect(fetch).not.toHaveBeenCalled()
  })

  it('son karta gelince /api/recap/viewed çağırır', async () => {
    const user = userEvent.setup()
    render(<StoryDeck recap={recap} />)
    await goToClosingCard(user)

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))
    const [url, init] = vi.mocked(fetch).mock.calls[0]!
    expect(url).toBe('/api/recap/viewed')
    expect(JSON.parse((init as RequestInit).body as string)).toEqual({ recapId: recap.id })
  })

  it('ileri-geri gezinse de YALNIZ BİR KEZ gönderir', async () => {
    const user = userEvent.setup()
    render(<StoryDeck recap={recap} />)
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
    render(<StoryDeck recap={recap} />)
    await goToClosingCard(user)

    // Çökmeden kapanış kartında duruyoruz.
    await waitFor(() => expect(screen.getByText('5 / 6')).toBeInTheDocument())
  })
})
