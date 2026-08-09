/**
 * Tipografi — tek metin bileşeni, rol tabanlı varyantlar.
 *
 * mobil-design.md §5: gövde ≥16px · mutlak taban 14px · en fazla 3 boyut,
 * gerisi ağırlık/renkle. §4: istatistik sayıları accent ALMAZ.
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07). Çağıranlar
 * `@/components/ui` barrel'ından çeker — import yolları değişmedi.
 */

import React from 'react'
import { Text as RNText, type TextProps } from 'react-native'
import { colors, fontRole, fontSize } from '@/theme/tokens'

export type TextVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'body'
  | 'label'
  | 'eyebrow'
  | 'num'

const textStyles: Record<TextVariant, object> = {
  display: {
    fontSize: fontSize['3xl'],
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.textPrimary,
  },
  title: {
    fontSize: fontSize['2xl'],
    fontWeight: '700',
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  heading: { fontSize: fontSize.lg, fontWeight: '700', color: colors.textPrimary },
  body: { fontSize: fontSize.base, lineHeight: 24, color: colors.textPrimary },
  label: { fontSize: fontSize.sm, fontWeight: '600', color: colors.textSecondary },
  /**
   * Eyebrow — küçük üst etiket. §5: 12px YALNIZ etiket/eyebrow'da (gövde değil).
   * ⚠ `textTransform: 'uppercase'` YASAK (dashboard §4) — metin zaten büyük
   * yazılmış hâlde gelir, dönüştürme yapılmaz.
   */
  eyebrow: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    ...fontRole.eyebrow,
  },
  /** İstatistik/metrik sayısı — mono + tabular (§4). Accent ALMAZ. */
  num: {
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    ...fontRole.numeric,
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
 * ⚠ Neden bileşende, çağrı yerinde değil: 22 çağrı yerine tek tek prop
 *   eklemek, 23.'sü yazıldığında yine unutulur. Kural bileşene gömülünce
 *   varsayılan **doğru** olur; istisna açıkça yazılır.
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
