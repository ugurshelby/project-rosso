/**
 * Kapağı olmayan içerik için deterministik gradyan — MOBİL PORT.
 * Otorite: docs/design/katmanlar/dashboard-design.md §3.7
 * Kaynak: `src/lib/cover-fallback.ts` (web) — hash ve hue aralığı BİREBİR aynı.
 *
 * mobil-design.md §3: "Kapaksız içerik deterministik gradyan alır (§3.7) —
 * mantık `src/lib/cover-fallback.ts` ile aynı; mobilde port edilir."
 *
 * Fark yalnız ÇIKTI biçiminde: web CSS `background` string'i üretir, RN'de
 * `expo-linear-gradient` renk DİZİSİ ister. Üretilen renkler aynı formülden
 * gelir, yani aynı şarkı web'de ve mobilde aynı kapağı alır.
 */

/** Basit, hızlı, deterministik string hash (web ile AYNI). */
function hash(input: string): number {
  let h = 0
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0
  }
  return h
}

/**
 * HSL → RGB dönüşümü. RN `hsl()` string'ini `LinearGradient` içinde güvenilir
 * işlemediği için (Android'de bazı sürümlerde yok sayılıyor) hex'e çeviriyoruz.
 */
function hslToHex(h: number, s: number, l: number): string {
  const sN = s / 100
  const lN = l / 100
  const k = (n: number) => (n + h / 30) % 12
  const a = sN * Math.min(lN, 1 - lN)
  const f = (n: number) => {
    const v = lN - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
    return Math.round(255 * v)
  }
  const toHex = (v: number) => v.toString(16).padStart(2, '0')
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`
}

export interface CoverFallback {
  /** LinearGradient renk dizisi (koyudan koyuya, mor çevresinde). */
  colors: [string, string]
  /** Düşük opaklıkta gösterilecek baş harf. */
  initial: string
}

/**
 * @param title    Şarkı/playlist adı (baş harf buradan gelir)
 * @param subtitle Sanatçı adı vb. — hash'e karışır, aynı adlı farklı
 *                 şarkıların aynı kapağı almasını engeller
 */
export function coverFallback(title: string, subtitle = ''): CoverFallback {
  const h = hash(`${title}${subtitle}`)

  // Mor çevresinde dar hue aralığı: 248 ± 25 → ~223-273 (web ile aynı)
  const base = (248 + ((h % 50) - 25) + 360) % 360
  const second = (base + 18 + ((h >> 7) % 22)) % 360

  const c1 = hslToHex(base, 34 + ((h >> 3) % 22), 26 + ((h >> 5) % 14))
  const c2 = hslToHex(second, 26 + ((h >> 9) % 20), 11 + ((h >> 11) % 9))

  return {
    colors: [c1, c2],
    initial: (title.trim().charAt(0) || '·').toLocaleUpperCase('en-US'),
  }
}
