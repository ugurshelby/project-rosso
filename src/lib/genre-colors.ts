/**
 * Tür → renk eşleştirmesi — deterministik HSL hash.
 *
 * Efendim 2026-07-17: "Tür DNA'sında sadece pop/hip-hop kendi rengini alıyor,
 * diğer dördü (alternative, trap, drill, electronic) hep aynı amber'e düşüyor."
 * Kök neden: eski GENRE_COLORS sabit ~18 girişlik bir sözlüktü ve eşleşmeyen
 * her tür `var(--color-accent)` (amber) fallback'ine düşüyordu. Katalogda
 * gerçekte 60+ farklı tür string'i var (bkz. tracks.genres, TR+EN karışık,
 * "elektronik"/"electronic" gibi varyantlar) — sabit tablo hiçbir zaman
 * yetişemezdi.
 *
 * Çözüm: sonlu bir tabloya bağlı kalmadan, HER tür string'i kendi sabit
 * (deterministik) rengini alır — aynı tür her zaman aynı rengi üretir, yeni
 * bir tür eklenince kod değişikliği gerekmez. Hue tam çemberden (0-360)
 * seçilir, sabit yüksek saturation + orta lightness ile dark UI üzerinde
 * okunaklı ve "tasarlanmış" hisseden bir palet garanti edilir.
 */

// Basit, hızlı, deterministik string hash (djb2 varyantı).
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
 * Tür → HSL renk string'i. Aynı girdi her zaman aynı çıktıyı üretir.
 * Saturation/lightness sabit tutulur (dark tema kontrastı garanti); yalnız
 * hue türe göre değişir — bu yüzden komşu türler bile görsel olarak ayrışır.
 */
export function getGenreColor(genre: string): string {
  const hue = hashString(normalizeGenre(genre)) % 360
  return `hsl(${hue}, 68%, 58%)`
}
