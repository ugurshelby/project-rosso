import React from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { useStageChrome } from '@/components/scene'
import { colors } from '@/theme/tokens'

/**
 * Recap kart zemini — chrome payını UYGULAYAN çerçeve.
 *
 * 🔴 B1'İN YAPISAL ÇÖZÜMÜ (2026-08-07, Efendim'in bildirdiği arıza):
 *
 *    *"Progress bar gibi değişmeyen öğeler her ekranda içeriğin üstüne
 *    binmiş, içerikte bazı metinler üstten alttan kırpık duruyor."*
 *
 *    **Eski hâli:** bu bileşenin yorumunda *"chrome overlay ile uyumlu
 *    padding"* yazıyordu ama **kodda hiç padding yoktu** — yalnızca
 *    `flex: 1` + `overflow: hidden`. 13 kartın hiçbirinde
 *    `useSafeAreaInsets` de yoktu (ölçüldü: 0 dosya). Chrome
 *    `absoluteFillObject` ile üstte yüzüyordu; sonuç: story-bar ve sayaç
 *    metinleri eziyor, içerik kırpılıyordu.
 *
 *    **Kural (mobil-design.md §9.1):**
 *      1. Chrome kendi yüksekliğini **hesaplar ve yayınlar** (`StageFrame`)
 *      2. Kart çerçevesi bu değerleri **padding olarak alır** — sabit tahmin
 *         DEĞİL, gerçek ölçüm
 *      3. Hiçbir kart kendi başına safe-area hesaplamaz — çerçeveden gelir
 *      4. **Yorum bir şey iddia ediyorsa kod onu yapmalı**
 *
 * ⚠ `StageFrame` dışında kullanılırsa chrome payı **0** olur ve kart tam
 *   ekranı kaplar. Bu bilinçli: sahne dışında (örneğin önizleme kartı)
 *   chrome yoktur, pay da olmamalı.
 */
import { RecapAtmosphere } from './recap-atmosphere'

export function RecapCardFrame({
  children,
  backgroundColor = colors.bg,
  style,
  applyChromeInset = true,
  withAtmosphere = true,
  glowColor,
}: {
  children: React.ReactNode
  backgroundColor?: string
  style?: ViewStyle
  applyChromeInset?: boolean
  withAtmosphere?: boolean
  glowColor?: string
}) {
  const chrome = useStageChrome()

  return (
    <View style={[styles.frame, { backgroundColor }, style]}>
      {withAtmosphere ? <RecapAtmosphere glowColor={glowColor} /> : null}
      {applyChromeInset ? (
        <View style={[styles.inner, { paddingTop: chrome.top, paddingBottom: chrome.bottom }]}>
          {children}
        </View>
      ) : (
        children
      )}
    </View>
  )
}

/** Hafif radial parıltı — manifesto / liste kartları. */
export function RecapCardGlow() {
  return (
    <LinearGradient
      colors={['rgba(255,255,255,0.09)', 'rgba(255,255,255,0.02)', 'transparent']}
      locations={[0, 0.38, 0.7]}
      start={{ x: 0.3, y: 0 }}
      end={{ x: 0.7, y: 1 }}
      style={styles.glow}
      pointerEvents="none"
    />
  )
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    overflow: 'hidden',
  },
  /** Chrome payı BURADA uygulanır — yorumun iddia ettiği şey artık kodda. */
  inner: {
    flex: 1,
  },
  glow: {
    position: 'absolute',
    top: '-20%',
    left: '-10%',
    right: '-10%',
    height: '70%',
  },
})
