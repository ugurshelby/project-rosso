/**
 * Journey'e ÖZEL palet (Efendim kararı 2026-07-12).
 *
 * ── Neden tür paleti (genre-geometry) kullanmıyoruz ──
 * O palet rengi TÜRE bağlar: hip-hop kırmızı, pop pembe, rock mor. Journey'de bu
 * yanlış olurdu — çünkü Efendim 7 yıl boyunca hep aynı iki türü dinlemiş. Renk
 * türe bağlanırsa zaman çizgisi iki renk arasında gidip gelir; yolculuk hissi olmaz.
 *
 * Burada renk YOLCULUĞUN EVRESİNE bağlanır — ama bu yalnız RENK içindir, İSİM
 * değil. Renk hikâyeyi soğuk→ateş→dingin akışıyla anlatır; görünür etiket ise
 * o yılın kendi verisinden türer (bkz. eraLabelFromYear).
 *
 *   soğuk, karanlık, neredeyse renksiz  (yolun başı)
 *   ısınan, doygunlaşan, yükselen       (yolun ortası)
 *   sakin, doymuş, dingin               (yolun sonu)
 *
 * Bir yılın rengi, o yılın yolculuktaki KONUMUNDAN türer — dinlediği türden değil.
 * Böylece kaydırdıkça gerçek bir geçiş yaşanır: karanlıktan ateşe, ateşten dinginliğe.
 *
 * ── 2026-07-25 (Plan 02 soft-touch §7, felsefe düzeltmesi) ──
 * Eski `era` alanı "Sessizlik/Açlık/Yerleşme/İçe Dönüş" gibi HAYAT YORUMU
 * üretiyordu. recap-journey-design.md §1 bunu açıkça yasaklıyor ("Kişilik/hayat
 * yorumu ❌ GİRMEZ"). Kullanıcı "Sana ne benim yerleşmemden?" diyebilir. Etiket
 * artık VERİNİN ADINI koyar: MAKSİMUM HACİM / SADAKAT DÖNEMİ / KEŞİF PATLAMASI /
 * <TÜR> DÖNEMİ. Renk gradyanı KONUMA bağlı kaldı (yolculuk hissi korunur).
 */

import type { JourneyYear } from './read'

export interface JourneyYearColors {
  /** Arka plan gradyanının üst rengi */
  from: string
  /** Arka plan gradyanının alt rengi */
  to: string
  /** Vurgu (yıl rakamı, barlar, çizgiler) */
  accent: string
  /** Vurgu üstündeki metin */
  accentFg: string
  /**
   * Evre adı — kullanıcıya gösterilir.
   * ⚠ 2026-07-25: bu artık KONUMDAN değil, yıl VERİSİNDEN türer (soft-touch §7,
   * felsefe düzeltmesi). Renkle birlikte gelen `era` yalnız geriye-uyumluluk
   * için nötr bir yer tutucudur; görünür etiketi eraLabelFromYear üretir.
   */
  era: string
}

/** Yolculuğun üç perdesi. Duraklar arasında renk İNTERPOLE edilir → sürekli geçiş. */
interface Stop {
  /** Yolculuktaki konum: 0 = ilk yıl, 1 = son yıl */
  t: number
  from: string
  to: string
  accent: string
}

/**
 * Vurgu renkleri BEYAZ metin taşır → hepsi WCAG AA (>=4.5:1) geçmek ZORUNDA.
 * İlk taslakta parlak tonlar (#F43F5E, #2DD4BF, #FB923C) seçmiştim; ölçünce
 * 1.9–2.9:1 çıktı — okunmuyordu. Göz kararı yeterli değil, hesaplandı.
 * Şu anki en kötü değer: 5.5:1.
 */
const STOPS: Stop[] = [
  // Yolun başı — mürekkep mavisi, neredeyse siyah. Boşluğun rengi.
  { t: 0.0, from: '#0B1020', to: '#05060D', accent: '#3F4A6B' },
  // İlk kıvılcım — mor.
  { t: 0.28, from: '#2A1246', to: '#0A0616', accent: '#6D3FD4' },
  // Zirve — ateş. En doygun nokta (Efendim'de 2023: 30.537 dinleme).
  { t: 0.55, from: '#7A1030', to: '#1A0208', accent: '#C21E4B' },
  // Dinginleşme — turuncu-toprak, akşam ışığı. Ateş sönmüyor, sakinleşiyor.
  { t: 0.78, from: '#6B2E12', to: '#150803', accent: '#B4531A' },
  // Bugün — derin yeşil-mavi, dingin. Yolun sonu değil, şimdiki hâli.
  { t: 1.0, from: '#123A38', to: '#04100F', accent: '#0F766E' },
]

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ]
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.round(Math.max(0, Math.min(255, n)))
    .toString(16)
    .padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

function mix(a: string, b: string, k: number): string {
  const [r1, g1, b1] = hexToRgb(a)
  const [r2, g2, b2] = hexToRgb(b)
  return rgbToHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k)
}

/**
 * Bir yılın rengi. `index` yolculuktaki sırası, `total` toplam yıl sayısı.
 *
 * Tek yıl varsa (total <= 1) ortadaki durak kullanılır — 0'a bölme yok.
 *
 * ⚠ `era` alanı artık boş döner (bkz. tip yorumu). Görünür etiketi
 * eraLabelFromYear üretir — o yılın kendi verisinden, konumdan değil.
 * (Eski `playCount` parametresi 2026-07-25'te söküldü — era artık konumdan
 * hesaplanmadığı için gereksizdi.)
 */
/**
 * Kesirli yıl indeksi (0 … palettes.length-1) arasında renkleri sürekli karıştırır.
 * Scroll-linked gradyan için — yıl sınırlarında snap yok.
 */
export function blendJourneyYearColors(
  continuousIndex: number,
  palettes: readonly JourneyYearColors[],
): JourneyYearColors {
  if (palettes.length === 0) {
    return getJourneyYearColors(0, 1)
  }
  if (palettes.length === 1) {
    return palettes[0]!
  }

  const clamped = Math.max(0, Math.min(palettes.length - 1, continuousIndex))
  const lo = Math.floor(clamped)
  const hi = Math.ceil(clamped)
  const k = clamped - lo
  const a = palettes[lo]!
  const b = palettes[hi]!

  if (lo === hi || k === 0) return a

  return {
    from: mix(a.from, b.from, k),
    to: mix(a.to, b.to, k),
    accent: mix(a.accent, b.accent, k),
    accentFg: '#FFFFFF',
    era: '',
  }
}

export function getJourneyYearColors(
  index: number,
  total: number,
): JourneyYearColors {
  const t = total <= 1 ? 0.55 : Math.max(0, Math.min(1, index / (total - 1)))

  // t'yi saran iki durağı bul, aralarında interpole et.
  let lo = STOPS[0]!
  let hi = STOPS[STOPS.length - 1]!
  for (let i = 0; i < STOPS.length - 1; i++) {
    const a = STOPS[i]!
    const b = STOPS[i + 1]!
    if (t >= a.t && t <= b.t) {
      lo = a
      hi = b
      break
    }
  }

  const span = hi.t - lo.t
  const k = span === 0 ? 0 : (t - lo.t) / span

  return {
    from: mix(lo.from, hi.from, k),
    to: mix(lo.to, hi.to, k),
    accent: mix(lo.accent, hi.accent, k),
    // Vurgu renklerinin hepsi orta-koyu → beyaz metin her durumda okunur (WCAG).
    accentFg: '#FFFFFF',
    era: '',
  }
}

/**
 * Yılın müzikal KARAKTER etiketi — VERİDEN türer, hayat yorumundan DEĞİL
 * (Plan 02 soft-touch §7 + recap-journey-design.md §1 felsefe kuralı).
 *
 * Öncelik sırası (en ayırt edici sinyal kazanır):
 *   1. En yüksek hacim yılı        → "MAKSİMUM HACİM"
 *   2. Keşif patlaması (≥%60)       → "KEŞİF PATLAMASI"
 *   3. Sadakat (keşif ≤%25 + hacim) → "SADAKAT DÖNEMİ"
 *   4. Baskın tür ≥%50              → "<TÜR> DÖNEMİ"
 *   5. Aksi hâlde                   → baskın tür adı (varsa), yoksa boş
 *
 * `peakPlayCount` = tüm yılların en yüksek playCount'u (MAKSİMUM HACİM için).
 * Boş string dönebilir — o zaman etiket HİÇ basılmaz (boşluk konuşur, §6).
 */
export function eraLabelFromYear(year: JourneyYear, peakPlayCount: number): string {
  // 1. Yolun en yoğun yılı — tek ve ayırt edici.
  if (year.playCount > 0 && year.playCount === peakPlayCount) {
    return 'MAKSİMUM HACİM'
  }
  // 2. Keşif patlaması — o yıl gerçekten yeniye açıldıysa.
  if (year.discoveryRate >= 0.6) {
    return 'KEŞİF PATLAMASI'
  }
  // 3. Sadakat — az keşif ama gerçek hacim (boş yıl "sadakat" olmaz).
  if (year.discoveryRate <= 0.25 && year.playCount >= 500) {
    return 'SADAKAT DÖNEMİ'
  }
  // 4. Tek türün baskın olduğu yıl — türün adıyla.
  if (year.dominantShare >= 0.5 && year.genreLabel) {
    return `${year.genreLabel.toLocaleUpperCase('tr-TR')} DÖNEMİ`
  }
  // 5. Zayıf sinyal: baskın türün adı, yoksa etiket yok (boşluk konuşur).
  return year.genreLabel ? year.genreLabel.toLocaleUpperCase('tr-TR') : ''
}
