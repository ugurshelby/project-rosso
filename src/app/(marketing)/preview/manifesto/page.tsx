'use client'

import { ManifestoCard } from '@/components/recap/cards/manifesto-card'

const MOCK_MANIFESTO = {
  minutes: 1980,
  tracks: 342,
  artists: 34,
  dominant_genre: 'Indie',
  car_hours: 12,
  genre_count: 8,
  new_artists: 15,
}

/**
 * Görsel denetim / ekran görüntüsü önizlemesi — auth gerektirmez.
 * Canlı ürün: `/recap/[period]` story kart 2.
 */
export default function ManifestoPreviewPage() {
  return (
    <main
      style={{
        minHeight: '100svh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(1rem, 4vw, 2rem)',
        background: '#050508',
      }}
    >
      <div style={{ width: '100%', maxWidth: 'min(100%, 26rem)' }}>
        <ManifestoCard data={MOCK_MANIFESTO} periodLabel="Nisan 2026" />
      </div>
    </main>
  )
}
