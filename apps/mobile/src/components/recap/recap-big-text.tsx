/**
 * Recap kartlarının BÜYÜK metni — §19.6 metin ölçekleme.
 *
 * 🔴 ÖLÇÜLMÜŞ HATA (2026-08-09, K5): Recap kartlarında `fontSize ≥ 28` olan
 *    **22 stil** var, `adjustsFontSizeToFit` kullanımı yalnız 6 yerdeydi.
 *    Efendim'in cihazında sonuç:
 *
 *    | Kart | Kare | Belirti |
 *    | --- | --- | --- |
 *    | 1/12 kapak | `23:16:41` | `JULY 2026` kırpık |
 *    | 2/12 | `23:16:43` | `4.780` **üst yarısı yok** · `ŞARKI` ikiye bölünmüş |
 *    | 10/12 | `23:16:56` | `SEHRIME BOMBALAR` kırpılma |
 *    | 12/12 | `23:16:59` | plaket sıkışık |
 *
 * Web'de `clamp()` bu işi kendiliğinden yapar. **RN'de `Text` küçülmez** —
 * taşan metin kesilir, aşağı akmaz.
 *
 * ## Neden ayrı bileşen
 *
 * Kartlar `ui/text.tsx`'teki `Text`'i **varyantsız** kullanıyor
 * (`<Text style={styles.number}>`), bu yüzden oradaki otomatik ölçekleme
 * devreye girmiyor; bazıları da `Animated.Text`. 22 çağrı yerine tek tek prop
 * eklemek, 23.'sü yazıldığında yine unutulur — kural bileşene gömülür.
 *
 * ⚠ `numberOfLines` OLMADAN `adjustsFontSizeToFit` RN'de **etkisizdir**:
 *   sınırsız satırda metin küçülmek yerine aşağı doğru büyür. İkisi birlikte
 *   verilir.
 *
 * ⚠ Bu **ellipsis üretmez** (§5 yasağı korunur): metin kesilmeden önce
 *   `minimumFontScale` kadar küçülür. Kırpma değil ölçekleme.
 */

import React from 'react'
import { Animated, Text as RNText, type TextProps, type TextStyle } from 'react-native'

interface BigTextProps extends TextProps {
  /**
   * Kaç satıra kadar sığdırılsın. Tek satırlık sayılar için `1`, iki satıra
   * yayılabilen başlıklar için `2`.
   */
  lines?: number
  /**
   * En fazla ne kadar küçülebilir. `0.5` = yarı boyuta kadar.
   * Türkçe karakterli uzun başlıklarda (`ŞEHRİME BOMBALAR`) daha cömert
   * bir taban gerekiyor.
   */
  minScale?: number
  style?: TextStyle | TextStyle[]
}

/** Sabit büyük metin — kart başlıkları, sayılar. */
export function RecapBigText({ lines = 1, minScale = 0.6, style, ...rest }: BigTextProps) {
  return (
    <RNText
      numberOfLines={lines}
      adjustsFontSizeToFit
      minimumFontScale={minScale}
      style={style}
      {...rest}
    />
  )
}

/**
 * Animasyonlu büyük metin — `Animated.Value` ile ölçeklenen/soluklaşan sayılar.
 *
 * ⚠ `Animated.Text` ayrı bir bileşendir; `RecapBigText`'i `Animated`
 *   içine sarmak `useNativeDriver` ile çalışmaz (§11: yalnız native driver).
 */
export function RecapBigAnimatedText({
  lines = 1,
  minScale = 0.6,
  style,
  ...rest
}: React.ComponentProps<typeof Animated.Text> & { lines?: number; minScale?: number }) {
  return (
    <Animated.Text
      numberOfLines={lines}
      adjustsFontSizeToFit
      minimumFontScale={minScale}
      style={style}
      {...rest}
    />
  )
}
