/**
 * Kronotip türetimi — SAF mantık, React Native'e bağımlı DEĞİL.
 *
 * ⚠ Neden ayrı dosya: bu mantık eskiden `packages.ts` içindeydi; o dosya
 * `supabase.ts` üzerinden `react-native`i çekiyor ve RN'in `index.js`'i Flow
 * sözdizimi kullandığı için Node test ortamında parse EDİLEMİYOR. Yani en
 * kolay test edilebilir mantık, en zor test edilebilir zincire bağlıydı.
 *
 * Saf kural: veri şeklini bilen ama veri KAYNAĞINI bilmeyen mantık kendi
 * modülünde durur. Böylece hem test edilir hem yeniden kullanılır.
 */

export interface HourlyCount {
  hour: number
  play_count: number
}

export type Chronotype = 'night' | 'morning' | 'noon' | 'evening'

export const CHRONOTYPE_LABEL: Record<Chronotype, string> = {
  night: 'Night listener',
  morning: 'Morning listener',
  noon: 'Afternoon listener',
  evening: 'Evening listener',
}

export const CHRONOTYPE_DESCRIPTION: Record<Chronotype, string> = {
  night: 'You listen in the small hours; you find rhythm in the quiet.',
  morning: 'You start the day with music.',
  noon: 'Music treats you well in the middle of the day.',
  evening: 'Music is with you as you close the day.',
}

/**
 * Saatlik dağılımdan baskın zaman dilimini bulur.
 *
 * Bu AĞIR bir hesap değil — 24 elemanlı dizide toplama. Paket saatlik kırılımı
 * hazır veriyor; buradaki tek iş etiketleme.
 *
 * ⚠ Dilim sınırları web `taste/page.tsx` ile AYNI olmalı:
 * gece 0-5 · sabah 6-11 · öğle 12-17 · akşam 18-23.
 * Sapma olursa kullanıcı web'de "Gece", mobilde "Akşam" görür.
 *
 * Veri yoksa `null` döner — uydurma kimlik ATANMAZ (varsayılan "Gece"ye
 * düşmek, verisi olmayan kullanıcıya yanlış bir kimlik vermek olurdu).
 */
export function deriveChronotype(hourly: HourlyCount[] | undefined | null): Chronotype | null {
  if (!hourly || hourly.length === 0) return null

  const buckets: Record<Chronotype, number> = { night: 0, morning: 0, noon: 0, evening: 0 }
  for (const h of hourly) {
    const hour = Number(h.hour)
    const count = Number(h.play_count) || 0
    if (!Number.isFinite(hour)) continue
    if (hour < 6) buckets.night += count
    else if (hour < 12) buckets.morning += count
    else if (hour < 18) buckets.noon += count
    else buckets.evening += count
  }

  const total = Object.values(buckets).reduce((a, b) => a + b, 0)
  if (total === 0) return null

  return (Object.keys(buckets) as Chronotype[]).reduce((best, key) =>
    buckets[key] > buckets[best] ? key : best,
  )
}
