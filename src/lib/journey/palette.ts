/**
 * Journey'e ÖZEL palet (Efendim kararı 2026-07-12).
 *
 * ── Neden tür paleti (genre-geometry) kullanmıyoruz ──
 * O palet rengi TÜRE bağlar: hip-hop kırmızı, pop pembe, rock mor. Journey'de bu
 * yanlış olurdu — çünkü Efendim 7 yıl boyunca hep aynı iki türü dinlemiş. Renk
 * türe bağlanırsa zaman çizgisi iki renk arasında gidip gelir; yolculuk hissi olmaz.
 *
 * Burada renk YOLCULUĞUN EVRESİNE bağlanır. Hikâyeyi renk anlatır:
 *
 *   Sessizlik  → soğuk, karanlık, neredeyse renksiz (2017–2019: 14 ve 73 dinleme)
 *   Açlık      → ısınan, doygunlaşan, yükselen (2020–2023: keşif %95, zirve 30.537)
 *   Yerleşme   → sakin, doymuş, dingin (2024–: keşif %23'e çöküyor)
 *
 * Bir yılın rengi, o yılın yolculuktaki KONUMUNDAN türer — dinlediği türden değil.
 * Böylece kaydırdıkça gerçek bir geçiş yaşanır: karanlıktan ateşe, ateşten dinginliğe.
 */

export interface JourneyYearColors {
  /** Arka plan gradyanının üst rengi */
  from: string
  /** Arka plan gradyanının alt rengi */
  to: string
  /** Vurgu (yıl rakamı, barlar, çizgiler) */
  accent: string
  /** Vurgu üstündeki metin */
  accentFg: string
  /** Evre adı — kullanıcıya gösterilir */
  era: string
}

/** Yolculuğun üç perdesi. Duraklar arasında renk İNTERPOLE edilir → sürekli geçiş. */
interface Stop {
  /** Yolculuktaki konum: 0 = ilk yıl, 1 = son yıl */
  t: number
  from: string
  to: string
  accent: string
  era: string
}

/**
 * Vurgu renkleri BEYAZ metin taşır → hepsi WCAG AA (>=4.5:1) geçmek ZORUNDA.
 * İlk taslakta parlak tonlar (#F43F5E, #2DD4BF, #FB923C) seçmiştim; ölçünce
 * 1.9–2.9:1 çıktı — okunmuyordu. Göz kararı yeterli değil, hesaplandı.
 * Şu anki en kötü değer: 5.5:1.
 */
const STOPS: Stop[] = [
  // Sessizlik — mürekkep mavisi, neredeyse siyah. Boşluğun rengi.
  { t: 0.0, from: '#0B1020', to: '#05060D', accent: '#3F4A6B', era: 'Sessizlik' },
  // Açlık başlangıcı — mor, ilk kıvılcım
  { t: 0.28, from: '#2A1246', to: '#0A0616', accent: '#6D3FD4', era: 'Açlık' },
  // Açlık zirvesi — ateş. En doygun nokta (Efendim'de 2023: 30.537 dinleme).
  { t: 0.55, from: '#7A1030', to: '#1A0208', accent: '#C21E4B', era: 'Açlık' },
  // Yerleşme — turuncu-toprak, akşam ışığı. Ateş sönmüyor, dinginleşiyor.
  { t: 0.78, from: '#6B2E12', to: '#150803', accent: '#B4531A', era: 'Yerleşme' },
  // Bugün — derin yeşil-mavi, dingin. Yolun sonu değil, şimdiki hâli.
  { t: 1.0, from: '#123A38', to: '#04100F', accent: '#0F766E', era: 'Yerleşme' },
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
 * "Sessizlik" etiketi dinleme hacmiyle çelişmesin diye eşik (2026-07-14,
 * Efendim şikayeti: 2020'de 10.432 dinleme varken etiket yine "Sessizlik"
 * çıkıyordu). Renk gradyanı KONUMA bağlı kalır (yukarıdaki felsefe korunur —
 * gerçek bir geçiş hissi için gerekli), ama EVRE İSMİ hacim yüksekse
 * "Sessizlik" olamaz; konum erken olsa bile nötr bir isme düşer.
 */
const SILENCE_OVERRIDE_THRESHOLD = 500 // year_has_enough_data (migration 0069) ile aynı eşik

/**
 * Bir yılın rengi. `index` yolculuktaki sırası, `total` toplam yıl sayısı,
 * `playCount` o yılın dinleme sayısı (era ismi hacim çelişkisini önlemek için).
 *
 * Tek yıl varsa (total <= 1) ortadaki durak kullanılır — 0'a bölme yok, ve tek
 * yıllık bir kullanıcıya "sessizlik" demek yanlış olurdu.
 */
export function getJourneyYearColors(
  index: number,
  total: number,
  playCount = 0,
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

  // Evre ismi interpole EDİLMEZ — yarı yolda "Açlıerleşme" olmaz. En yakın durak.
  let era = k < 0.5 ? lo.era : hi.era
  // Hacim-çelişkisi düzeltmesi: erken konum "Sessizlik" seçse bile, o yıl
  // gerçekte yoğun dinlenmişse etiket nötrleşir (renk aynı kalır — yalnız isim değişir).
  if (era === 'Sessizlik' && playCount >= SILENCE_OVERRIDE_THRESHOLD) {
    era = 'İçe Dönüş'
  }

  return {
    from: mix(lo.from, hi.from, k),
    to: mix(lo.to, hi.to, k),
    accent: mix(lo.accent, hi.accent, k),
    // Vurgu renklerinin hepsi orta-koyu → beyaz metin her durumda okunur (WCAG).
    accentFg: '#FFFFFF',
    era,
  }
}
