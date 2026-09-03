import React from 'react'
import { StyleSheet, View } from 'react-native'
import { CoverArt } from '@/components/cover-art'
import { Marquee } from '@/components/ui'
import type { JourneyCover } from '@/lib/journey-types'
import { radius, space } from '@/theme/tokens'

/** Kapak boyutu + aradaki boşluk — kayma mesafesi bundan hesaplanır. */
const COVER = 64
const GAP = space[2]

/**
 * Podyum sonrası kalan kapaklar — **endless-loop şerit (FAZ 13.4)**.
 *
 * 🔴 ÖNCEKİ HÂL: statik `ScrollView`; yorumu *"marquee yerine statik,
 *    performans"* diyordu. Ama web'de bu şerit **akıyor**
 *    (`journey-view.tsx:352` → *"kalan şarkılar endless-loop şeritte akar"*)
 *    ve plan 13.4 bunu açıkça istiyor: *"Endless loop — web'de var, mobilde
 *    yok."* §0 gereği iki platform aynı şeyi göstermeli.
 *
 * ⚠ Performans endişesi haklıydı, bu yüzden `Marquee` **yalnız `transform`**
 *   animasyonu kullanıyor ve `useNativeDriver: true` ile JS köprüsünü hiç
 *   meşgul etmiyor (§11). Reduce-motion açıksa animasyon hiç başlamıyor.
 *
 * ⚠ Kayma mesafesi ÖLÇÜLMÜYOR, **hesaplanıyor**: `onLayout` ile ölçmek ilk
 *   turda sıfır genişlik verip animasyonu bozardı. Kapak boyutu ve boşluk
 *   sabit olduğu için çarpım kesin sonuç veriyor.
 */
export function JourneyCoverStrip({ covers }: { covers: JourneyCover[] }) {
  if (covers.length === 0) return null

  // Bir kopyanın genişliği: n kapak + aralarındaki n boşluk (son boşluk dahil,
  // çünkü ikinci kopya ona bitişik başlıyor).
  const kopyaGenisligi = covers.length * (COVER + GAP)

  return (
    <Marquee
      style={styles.strip}
      contentWidth={kopyaGenisligi}
      accessibilityLabel="Other song covers from the year"
    >
      {covers.map((c, i) => (
        <View key={c.trackId ?? `${c.title}-${i}`} style={styles.slot}>
          <CoverArt
            url={c.imageUrl}
            title={c.title}
            subtitle={c.artist}
            size={COVER}
            radius={radius.sm}
          />
        </View>
      ))}
    </Marquee>
  )
}

const styles = StyleSheet.create({
  strip: { marginTop: space[4], marginHorizontal: -space[1] },
  /** Boşluk `gap` yerine `marginRight` ile — kayma hesabıyla birebir tutsun. */
  slot: { marginRight: GAP },
})
