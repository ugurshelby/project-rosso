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

  // FAZ R2.1 (2026-07-20): bu test TERSİNE çevrildi. Eskiden mono lejantın
  // VARLIĞINI şart koşuyordu ("// dominant_genre: pop · ratio: 0.32") —
  // yani canlıda kullanıcıya sızan bir geliştirici notunu koruyordu.
  // project rules §1.5'in tam örneği: geçen test, yanlış davranışı savunuyordu.
  // Artık ham değişken adının ekranda GÖRÜNMEDİĞİNİ garanti eder.
  it('ham değişken adı / debug satırı göstermez', () => {
    render(
      <GenreIdentityCard periodLabel="2025" genreDistribution={genres} dominantShare={0.3224} index={3} total={6} />
    )
    expect(screen.queryByText(/dominant_genre/)).not.toBeInTheDocument()
    expect(screen.queryByText(/ratio:/)).not.toBeInTheDocument()
  })

  it('baskın oranı insan diliyle sunar', () => {
    render(
      <GenreIdentityCard periodLabel="2025" genreDistribution={genres} dominantShare={0.3224} index={3} total={6} />
    )
    // "dinledin" iki yerde geçiyor (pill + tür çeşitliliği satırı) ve pill
    // metni iç <span> ile bölünüyor → pill'i "· pop dinledin" bağlamıyla
    // tekilleştirip birleşik metnini doğrularız.
    expect(screen.getByText(/· pop dinledin/).parentElement?.textContent).toMatch(/%32/)
  })

  it('tür çeşitliliğini (sayı) gösterir', () => {
    render(<GenreIdentityCard periodLabel="2025" genreDistribution={genres} index={3} total={6} />)
    expect(screen.getByText(`${genres.length} farklı tür dinledin`)).toBeInTheDocument()
  })

  it('tür dağılımı BOŞKEN 0a bölmez, uydurma oran üretmez', () => {
    render(<GenreIdentityCard periodLabel="2025" genreDistribution={[]} index={3} total={6} />)
    expect(screen.getByText('henüz belirsiz')).toBeInTheDocument()
    // NaN / Infinity ekrana SIZMAMALI
    expect(screen.queryByText(/NaN|Infinity/)).not.toBeInTheDocument()
  })

  // FAZ R2.1: testin AMACI korundu (payload'da oran yoksa dağılımdan
  // hesaplanmalı), yalnız ölçüm noktası kaldırılan debug satırından
  // kullanıcıya görünen pill'e taşındı.
  it('dominantShare payload’dan gelmezse dağılımdan hesaplar', () => {
    render(<GenreIdentityCard periodLabel="2025" genreDistribution={genres} index={3} total={6} />)
    // 14045 / 29285 = %48
    expect(screen.getByText(/· pop dinledin/).parentElement?.textContent).toMatch(/%48/)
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
