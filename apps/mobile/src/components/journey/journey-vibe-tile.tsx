import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { getWebBase } from '@/lib/web-base'
import {
  journeyVibeArtUri,
  type JourneyVibeArtSlug,
} from '@/lib/vibe-cards/journey-hero-picks'
import { colors, radius } from '@/theme/tokens'

export function JourneyVibeTile({
  slug,
  variant,
  size,
}: {
  slug: JourneyVibeArtSlug
  variant: 'hero' | 'companion'
  size: number
}) {
  const webBase = getWebBase()
  const uri = webBase ? journeyVibeArtUri(slug, webBase) : null

  return (
    <View
      style={[
        styles.frame,
        { width: size, height: size, borderRadius: variant === 'hero' ? radius.lg : radius.md },
      ]}
    >
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" alt="" />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.fallback]} />
      )}
      {variant === 'hero' ? <View style={styles.heroScrim} /> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    backgroundColor: colors.surfaceHi,
  },
  fallback: {
    backgroundColor: colors.surfaceHi,
  },
  heroScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 9, 16, 0.35)',
  },
})
