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
        {
          width: size,
          height: size,
          aspectRatio: 1,
          borderRadius: variant === 'hero' ? radius.xl : radius.md,
          borderWidth: variant === 'hero' ? 1 : 0,
          borderColor: variant === 'hero' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
        },
      ]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit={variant === 'hero' ? 'cover' : 'cover'}
          cachePolicy="memory-disk"
          alt=""
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.fallback]} />
      )}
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
})
