import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { VolumeCard } from './volume-card'
import { GenreIdentityCard } from './genre-identity-card'
import { CoverCard } from './cover-card'
import type { RecapGenre } from '@/lib/recap/read'

/**
 * Recap kartları — yeniden tasarım (recap-redesign-spec).
 *
 * Buradaki testler "güzel görünüyor mu"yu değil, kartların GERÇEK veriyle
 * doğru şey söylediğini kilitler. Yeniden tasarım sırasında iki gerçek risk
 * vardı ve ikisi de burada tutuluyor:
 *   1. Sıfır/eksik veride sayı uydurmak (0'a bölme, NaN, "1/Infinity")
 *   2. artist_count'un 0067 öncesi hatalı değerini (hep 5) kutlamak
 */

const HOURLY_FLAT = Array<number>(24).fill(0)

describe('VolumeCard', () => {
  it('gerçek sanatçı sayısını gösterir (0067 sonrası 809, eski hatalı 5 değil)', () => {
    render(
      <VolumeCard
        periodLabel="2025"
        totalMinutes={29367}
        trackCount={2220}
        artistCount={809}
        dominantGenre="pop"
        hourly={HOURLY_FLAT}
        index={1}
        total={6}
      />
    )
    expect(screen.getByText('809')).toBeInTheDocument()
    expect(screen.getByText('2.220')).toBeInTheDocument()
    expect(screen.getByText('29.367')).toBeInTheDocument()
  })

  it('hourly tamamen boşken ritim grafiğini ÇİZMEZ (boş kutu göstermeyiz)', () => {
    render(
      <VolumeCard
        periodLabel="2025"
        totalMinutes={0}
        trackCount={0}
        artistCount={0}
        dominantGenre={null}
        hourly={HOURLY_FLAT}
        index={1}
        total={6}
      />
    )
    expect(screen.queryByText('Gün ritmi')).not.toBeInTheDocument()
    expect(screen.getByText('Bu dönem sessiz geçti.')).toBeInTheDocument()
  })

  it('zirve saati doğru adlandırır (09:00 → sabah)', () => {
    const hourly = [...HOURLY_FLAT]
    hourly[9] = 3260
    render(
      <VolumeCard
        periodLabel="2025"
        totalMinutes={29367}
        trackCount={2220}
        artistCount={809}
        dominantGenre="pop"
        hourly={hourly}
        peakHour={9}
        index={1}
        total={6}
      />
    )
    expect(screen.getByText(/09:00 — sabah dinleyicisi/)).toBeInTheDocument()
  })

  it('hourly hiç gelmezse (eski payload) çökmez', () => {
    render(
      <VolumeCard
        periodLabel="2025"
        totalMinutes={1200}
        trackCount={300}
        artistCount={90}
        dominantGenre="pop"
        index={1}
        total={6}
      />
    )
    expect(screen.queryByText('Gün ritmi')).not.toBeInTheDocument()
    expect(screen.getByText('1.200')).toBeInTheDocument()
  })
})

describe('GenreIdentityCard', () => {
  const genres: RecapGenre[] = [
    { genre: 'pop', weight: 14045 },
    { genre: 'hip-hop', weight: 8097 },
    { genre: 'rock', weight: 7143 },
  ]

  it('baskın türün oranını "1/N" olarak gösterir (canlı: %32 → 1/3)', () => {
    render(
      <GenreIdentityCard periodLabel="2025" genreDistribution={genres} dominantShare={0.3224} index={3} total={6} />
    )
    expect(screen.getByText('1/3')).toBeInTheDocument()
    expect(screen.getByText(/her 3 şarkıdan biri/i)).toBeInTheDocument()
  })

  it('tür dağılımı BOŞKEN 0a bölmez, uydurma oran üretmez', () => {
    render(<GenreIdentityCard periodLabel="2025" genreDistribution={[]} index={3} total={6} />)
    expect(screen.getByText('henüz belirsiz')).toBeInTheDocument()
    // NaN / Infinity / "1/0" ekrana SIZMAMALI
    expect(screen.queryByText(/NaN|Infinity|1\/0/)).not.toBeInTheDocument()
  })

  it('baskın tür çok zayıfsa (%4) "1/25 şarkıdan biri" demez, yüzdeye düşer', () => {
    const flat: RecapGenre[] = Array.from({ length: 8 }, (_, i) => ({
      genre: `t${i}`,
      weight: i === 0 ? 4 : 12,
    }))
    render(<GenreIdentityCard periodLabel="2025" genreDistribution={flat} index={3} total={6} />)
    expect(screen.queryByText(/1\/25/)).not.toBeInTheDocument()
  })

  it('dominantShare payload’dan gelmezse dağılımdan hesaplar', () => {
    render(<GenreIdentityCard periodLabel="2025" genreDistribution={genres} index={3} total={6} />)
    // 14045 / 29285 = %48 → 1/2
    expect(screen.getByText('1/2')).toBeInTheDocument()
  })
})

describe('CoverCard', () => {
  it('persona kimlik kelimelerini gösterir (eskiden üretilip HİÇ gösterilmiyordu)', () => {
    render(
      <CoverCard
        periodLabel="2025"
        fusionTitle="Eklektik Yılı"
        frameSentence="29.367 dakika — yaklaşık 20 tam gün müzik."
        dominantGenre="pop"
        identityWords={['Erken Keşifçi', 'Gece Kuşu']}
        index={0}
        total={6}
      />
    )
    expect(screen.getByText('Eklektik Yılı')).toBeInTheDocument()
    expect(screen.getByText('Erken Keşifçi')).toBeInTheDocument()
    expect(screen.getByText('Gece Kuşu')).toBeInTheDocument()
  })

  it('kimlik kelimesi yoksa boş şerit çizmez', () => {
    const { container } = render(
      <CoverCard
        periodLabel="2025"
        fusionTitle="Sessiz Yılı"
        frameSentence="Bu dönem sessiz geçti."
        dominantGenre={null}
        index={0}
        total={6}
      />
    )
    expect(container.querySelector('[class*="identityRow"]')).toBeNull()
  })
})
