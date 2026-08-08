import React, { useMemo } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { RecapImage } from './recap-image'
import { pickRecapCoverArt, recapCoverArtUri } from '@/lib/recap-cover'
import { getWebBase } from '@/lib/web-base'
import { categoryColors, radius } from '@/theme/tokens'

const CATEGORY_POOL = Object.values(categoryColors)

function hashLabel(label: string): number {
  let hash = 5381
  for (let i = 0; i < label.length; i++) {
    hash = (hash * 33) ^ label.charCodeAt(i)
  }
  return hash >>> 0
}

/**
 * Arşiv satırı kapak önizlemesi — yıllık vibe cover; aylıkta aynı havuz veya
 * genre renk yedeği (web archive-by-year hissi).
 */
export function RecapCoverThumb({
  userId,
  periodLabel,
  periodType,
  size = 56,
  style,
}: {
  userId: string
  periodLabel: string
  periodType: 'month' | 'year'
  size?: number
  style?: StyleProp<ViewStyle>
}) {
  const webBase = getWebBase()
  const coverUri = useMemo(() => {
    if (!webBase) return null
    const id = pickRecapCoverArt(`${userId}:${periodLabel}`)
    return recapCoverArtUri(id, webBase)
  }, [userId, periodLabel, webBase])

  const fallbackColor =
    CATEGORY_POOL[hashLabel(periodLabel) % CATEGORY_POOL.length]!

  const shellStyle = {
    width: size,
    height: size,
    borderRadius: periodType === 'year' ? radius.md : radius.sm,
  }

  if (coverUri) {
    return (
      <View style={[styles.shell, shellStyle, style]}>
        <RecapImage uri={coverUri} style={StyleSheet.absoluteFill} contentFit="cover" />
        <View style={styles.scrim} />
      </View>
    )
  }

  return (
    <View
      style={[
        styles.shell,
        shellStyle,
        { backgroundColor: fallbackColor, opacity: periodType === 'year' ? 0.85 : 0.55 },
        style,
      ]}
    />
  )
}

const styles = StyleSheet.create({
  shell: {
    overflow: 'hidden',
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 9, 16, 0.18)',
  },
})
