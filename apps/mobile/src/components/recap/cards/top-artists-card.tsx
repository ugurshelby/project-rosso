import React from 'react'
import { StyleSheet, View } from 'react-native'
import { RecapCardFrame } from '../recap-card-frame'
import { RecapRankRow } from '../recap-rank-row'
import { colors } from '@/theme/tokens'
import type { RecapArtist } from '@/lib/recap-types'

/**
 * Kart 3 — Top 5 sanatçı (recap-rank-row kardeş deseni).
 */
export function RecapTopArtistsCard({ artists }: { artists: RecapArtist[] }) {
  const rows = artists.slice(0, 5)

  return (
    <RecapCardFrame backgroundColor={colors.bg}>
      <View style={styles.list}>
        {rows.map((artist, i) => (
          <RecapRankRow
            key={`${artist.name}-${i}`}
            rank={i + 1}
            imageUrl={artist.image_url}
            title={artist.name}
            plays={artist.plays}
            shape="circle"
            animateDelay={i * 50}
            animateFrom="up"
          />
        ))}
      </View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
})
