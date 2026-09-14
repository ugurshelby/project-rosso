import React from 'react'
import { StyleSheet, View } from 'react-native'
import { RecapCardFrame } from '../recap-card-frame'
import { RecapRankRow } from '../recap-rank-row'
import type { RecapTrack } from '@/lib/recap-types'
import { cleanTrackTitle } from '@/lib/recap-clean-title'

/**
 * Kart 4 — Top 5 şarkı (recap-rank-row kardeş deseni).
 */
export function RecapTopTracksCard({ tracks }: { tracks: RecapTrack[] }) {
  const rows = tracks.slice(0, 5)

  return (
    <RecapCardFrame>
      <View style={styles.list}>
        {rows.map((track, i) => (
          <RecapRankRow
            key={`${track.title}-${i}`}
            rank={i + 1}
            imageUrl={track.image_url}
            title={cleanTrackTitle(track.title)}
            subtitle={track.artist}
            plays={track.plays}
            shape="square"
            animateDelay={i * 45}
            animateFrom="down"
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
