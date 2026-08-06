import React, { useState } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { Image, type ImageStyle } from 'expo-image'
import { colors } from '@/theme/tokens'

/**
 * Recap kart görseli — 1:1 contain, kırpma yok (web RecapImage + contain kuralı).
 */
export function RecapImage({
  uri,
  style,
  contentFit = 'contain',
}: {
  uri: string | null | undefined
  style?: StyleProp<ImageStyle>
  contentFit?: 'contain' | 'cover'
}) {
  const [failed, setFailed] = useState(false)

  if (!uri || failed) {
    return <View style={[styles.fallback, style]} />
  }

  return (
    <Image
      source={{ uri }}
      style={style}
      contentFit={contentFit}
      transition={120}
      cachePolicy="memory-disk"
      onError={() => setFailed(true)}
      alt=""
      accessible={false}
    />
  )
}

const styles = StyleSheet.create({
  fallback: {
    backgroundColor: colors.surfaceHi,
  },
})
