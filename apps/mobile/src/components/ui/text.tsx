/**
 * Tipografi — tek metin bileşeni, rol tabanlı varyantlar.
 *
 * mobil-design.md §5: gövde ≥16px · mutlak taban 14px · en fazla 3 boyut,
 * gerisi ağırlık/renkle. §4: istatistik sayıları accent ALMAZ.
 *
 * 🔴 2026-08-10 — **KİMLİK FONTLARI BAĞLANDI.** Önceki hâl bütün varyantları
 *    sistem fontuyla çiziyordu; web ise `Archivo Black` · `Bebas Neue` ·
 *    `Barlow Semi Condensed` kullanıyordu (`src/app/layout.tsx`). Aynı ürünün
 *    iki yüzü **farklı sesle** konuşuyordu — Efendim'in *"mobilde çok büyük
 *    gecikme"* tespitinin tek başına en büyük sebebi buydu. Gerekçe ve rol
 *    dağılımı: `theme/fonts.ts`.
 *
 * ⚠ **Gövde metni sistem fontunda KALDI** (`body`, `label`). Sebep okunurluk:
 *   condensed bir font 16px'te dar ekranda yorucu olur. Kimlik başlıkta
 *   taşınır, paragrafta değil — web de aynı ayrımı yapıyor.
 */

import React from 'react'
import { Text as RNText, type TextProps } from 'react-native'
import { colors, fontSize } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

export type TextVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'body'
  | 'label'
  | 'eyebrow'
  | 'num'

const textStyles: Record<TextVariant, object> = {
  /**
   * Kimlik anı — Archivo Black. Tek kesim (≈900 ağırlık) olduğu için
   * `fontWeight` VERİLMEZ: RN sahte kalınlaştırma (synthetic bold) uygular
   * ve harfler bulanıklaşır. Web'de de aynı guard var
   * (`font-synthesis-weight`).
   */
  display: {
    fontFamily: fontFamily.display,
    fontSize: fontSize['3xl'],
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  /**
   * Bölüm başlığı — Bebas Neue. Condensed ve doğal uppercase; "veri yoğun
   * müzik platformu" imzası. Harf aralığı hafif açıldı: condensed fontlar
   * sıkışık dizilir, mobilde nefes gerekir.
   */
  title: {
    fontFamily: fontFamily.analytics,
    fontSize: fontSize['2xl'],
    letterSpacing: 0.5,
    color: colors.textPrimary,
  },
  /** Kart başlığı — sosyal sans, kalın kesim. */
  heading: {
    fontFamily: fontFamily.socialBold,
    fontSize: fontSize.lg,
    color: colors.textPrimary,
  },
  /** Gövde — SİSTEM fontu (okunurluk önce). */
  body: { fontSize: fontSize.base, lineHeight: 24, color: colors.textPrimary },
  label: { fontSize: fontSize.sm, fontWeight: '600', color: colors.textSecondary },
  /**
   * Eyebrow — küçük üst etiket. §5: 12px YALNIZ etiket/eyebrow'da (gövde değil).
   * ⚠ `textTransform: 'uppercase'` YASAK (dashboard §4) — metin zaten büyük
   * yazılmış hâlde gelir. Ayrıca RN'de locale'siz çalışıp Türkçe harfleri
   * bozuyor (`lib/tr-case.ts` dersi).
   */
  eyebrow: {
    fontFamily: fontFamily.socialSemibold,
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    letterSpacing: 0.8,
  },
  /**
   * İstatistik/metrik sayısı — Bebas Neue. Accent ALMAZ (§4).
   *
   * ⚠ `fontVariant: ['tabular-nums']` KALDIRILDI: Bebas Neue zaten sabit
   *   genişlikte rakam çiziyor ve RN'de özel fontla `fontVariant` bazı
   *   Android sürümlerinde fontu tamamen düşürüyor. Sayılar yine sıçramaz.
   */
  num: {
    fontFamily: fontFamily.analytics,
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    letterSpacing: 0.5,
  },
}

/**
 * §19.6 — hangi varyantlar kendiliğinden küçülmeli.
 *
 * 🔴 ÖLÇÜLMÜŞ HATA (2026-08-09, K5): Recap kartlarında `fontSize ≥ 28` olan
 *    **22 stil** var, `adjustsFontSizeToFit` kullanımı yalnız **6** yerdeydi.
 *    Sonuç Efendim'in ekranında görüldü: `4.780` sayısının üst yarısı kesildi,
 *    `ŞARKI` ikiye bölündü, `ŞEHRİME` kırpıldı.
 *
 *    Web'de `clamp()` bu işi kendiliğinden yapar. **RN'de `Text` küçülmez.**
 *
 * 🔴 `adjustsFontSizeToFit` TEK BAŞINA ETKİSİZDİR: RN'de ölçekleme yalnız
 *    `numberOfLines` ile birlikte çalışır (sınırsız satırda metin küçülmek
 *    yerine aşağı doğru büyür). Bu yüzden varsayılan olarak `numberOfLines={1}`
 *    de veriliyor — çağıran ikisini de ezebilir.
 *
 * ⚠ Bu **ellipsis üretmez**: metin kesilmeden önce %60'a kadar küçülür.
 *   §5'in ellipsis yasağı korunur çünkü kırpma yerine ölçekleme devrededir.
 */
const OLCEKLENEN: ReadonlySet<TextVariant> = new Set<TextVariant>(['display', 'title', 'num'])

export function Text({
  variant = 'body',
  style,
  color,
  ...rest
}: TextProps & { variant?: TextVariant; color?: string }) {
  const olcekle = OLCEKLENEN.has(variant)

  return (
    <RNText
      // Çağıran açıkça değer verirse o kazanır — `{...rest}` aşağıda yayılıyor
      // ve varsayılanın üzerine yazıyor (örn. iki satırlık başlıklar).
      adjustsFontSizeToFit={olcekle || undefined}
      minimumFontScale={olcekle ? 0.6 : undefined}
      numberOfLines={olcekle ? 1 : undefined}
      style={[textStyles[variant], color ? { color } : null, style]}
      {...rest}
    />
  )
}
