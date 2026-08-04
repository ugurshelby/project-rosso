/**
 * Tür → renk eşleştirmesi — MOBİL PORT.
 * Otorite: docs/design/katmanlar/dashboard-design.md §3.6
 * Kaynak: `src/lib/genre-colors.ts` (web) — tablo ve algoritma BİREBİR aynı.
 *
 * "Çok renklilik yalnızca veri görselleştirmede." Arayüz tek renklidir;
 * bu renkler kart zeminine, butona veya navigasyona TAŞINMAZ — yalnız bar,
 * yüzde ve tür etiketinde görünür (mobil-design.md §3 aynı kuralı taşır).
 */

import { categoryColors, dataRamp } from '@/theme/tokens'

/** Basit, hızlı, deterministik string hash (djb2 varyantı — web ile aynı). */
function hashString(input: string): number {
  let hash = 5381
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 33) ^ input.charCodeAt(i)
  }
  return hash >>> 0
}

/** Tür adını normalize eder — büyük/küçük harf ve baştaki/sondaki boşluk fark etmesin. */
function normalizeGenre(genre: string): string {
  return genre.trim().toLowerCase()
}

/**
 * Altı sabit kategori rengi. Anahtarlar TR+EN varyantlarını birlikte tutar —
 * katalogda "elektronik"/"electronic" gibi ikili yazımlar var.
 * Değerler `theme/tokens.ts` → `categoryColors`'tan gelir (hardcoded hex yok).
 */
const GENRE_COLORS: Record<string, string> = {
  // hip-hop ailesi
  'hip-hop': categoryColors.hiphop,
  'hip hop': categoryColors.hiphop,
  hiphop: categoryColors.hiphop,
  rap: categoryColors.hiphop,
  trap: categoryColors.hiphop,
  drill: categoryColors.hiphop,
  // pop
  pop: categoryColors.pop,
  'türkçe pop': categoryColors.pop,
  'turkce pop': categoryColors.pop,
  // alternatif
  alternatif: categoryColors.alternatif,
  alternative: categoryColors.alternatif,
  indie: categoryColors.alternatif,
  // rock
  rock: categoryColors.rock,
  metal: categoryColors.rock,
  punk: categoryColors.rock,
  // elektronik
  elektronik: categoryColors.elektronik,
  electronic: categoryColors.elektronik,
  edm: categoryColors.elektronik,
  house: categoryColors.elektronik,
  techno: categoryColors.elektronik,
  // r&b
  'r&b': categoryColors.rnb,
  rnb: categoryColors.rnb,
  soul: categoryColors.rnb,
  funk: categoryColors.rnb,
}

/**
 * Tür → renk. Aynı girdi her zaman aynı çıktıyı üretir.
 * Ana türler sabit kategori rengini, diğerleri mor rampasından
 * deterministik bir basamağı alır.
 */
export function getGenreColor(genre: string): string {
  const key = normalizeGenre(genre)
  const exact = GENRE_COLORS[key]
  if (exact) return exact

  // "türkçe rap", "alternative rock" gibi bileşik adlar: bilinen bir tür
  // adını içeriyorsa onun rengini alır (en uzun eşleşme kazanır — "rock"
  // ile "alternative rock" çakışmasın).
  let best: { len: number; color: string } | null = null
  for (const [name, color] of Object.entries(GENRE_COLORS)) {
    if (key.includes(name) && (!best || name.length > best.len)) {
      best = { len: name.length, color }
    }
  }
  if (best) return best.color

  return dataRamp[hashString(key) % dataRamp.length]!
}
