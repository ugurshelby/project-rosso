import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { CoverArt } from '@/components/cover-art'
import type { JourneyCover } from '@/lib/journey-types'
import { radius, space } from '@/theme/tokens'

/**
 * Podyum sonrası kalan kapaklar — yatay şerit (marquee yerine statik, performans).
 */
export function JourneyCoverStrip({ covers }: { covers: JourneyCover[] }) {
  if (covers.length === 0) return null

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.strip}
      contentContainerStyle={styles.stripContent}
      accessibilityLabel="Yılın diğer şarkı kapakları"
    >
      {covers.map((c, i) => (
        <CoverArt
          key={c.trackId ?? `${c.title}-${i}`}
          url={c.imageUrl}
          title={c.title}
          subtitle={c.artist}
          size={64}
          radius={radius.sm}
        />
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  strip: { marginTop: space[4], marginHorizontal: -space[1] },
  stripContent: { gap: space[2], paddingHorizontal: space[1] },
})
