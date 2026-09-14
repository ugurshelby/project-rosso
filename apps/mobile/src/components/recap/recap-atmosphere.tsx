import React from 'react'
import {
  Image as RNImage,
  StyleSheet,
  View,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { colors, radius } from '@/theme/tokens'

// eslint-disable-next-line @typescript-eslint/no-require-imports
const GRAIN_SOURCE = require('../../../assets/grain.png')

interface RecapAtmosphereProps {
  glowColor?: string
  glowSecondary?: string
  intensity?: number
  withVignette?: boolean
  withGrain?: boolean
}

/**
 * RecapStory dinamik atmosfer katmanı (Apple Design + ImageGen Mobile Art Direction).
 *
 * - Düz siyah zemin kesinlikle yasaktır.
 * - Çalan parçanın/yılın renginden türeyen yumuşak radyal ışımalar.
 * - %3.5 film grain dokusu (düz dijital yüzeyi kırar, lüks/sinematik his verir).
 * - Kenar vinyeti (vignette, sahneyi merkeze toplar).
 */
export function RecapAtmosphere({
  glowColor = colors.accent,
  glowSecondary = 'rgba(59, 130, 246, 0.18)',
  intensity = 1,
  withVignette = true,
  withGrain = true,
}: RecapAtmosphereProps) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* 1. Birincil yumuşak radyal ışıma (sağ üstten merkeze) */}
      <View style={[StyleSheet.absoluteFill, styles.glowPrimary]}>
        <LinearGradient
          colors={[
            glowColor,
            'rgba(124, 92, 255, 0.08)',
            'transparent',
          ]}
          locations={[0, 0.45, 1]}
          start={{ x: 0.8, y: 0.1 }}
          end={{ x: 0.2, y: 0.85 }}
          style={[StyleSheet.absoluteFill, { opacity: 0.22 * intensity }]}
        />
      </View>

      {/* 2. İkincil derin denge ışıması (sol alttan) */}
      <View style={[StyleSheet.absoluteFill, styles.glowSecondary]}>
        <LinearGradient
          colors={[
            glowSecondary,
            'transparent',
          ]}
          locations={[0, 0.7]}
          start={{ x: 0.1, y: 0.9 }}
          end={{ x: 0.8, y: 0.3 }}
          style={[StyleSheet.absoluteFill, { opacity: 0.16 * intensity }]}
        />
      </View>

      {/* 3. Vignette — sahneyi merkeze toplar, kenarları karartır */}
      {withVignette ? (
        <LinearGradient
          colors={[
            'rgba(6, 5, 12, 0.45)',
            'transparent',
            'rgba(6, 5, 12, 0.68)',
          ]}
          locations={[0, 0.45, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}

      {/* 4. Film Grain dokusu — %3.5 opaklık */}
      {withGrain ? (
        <RNImage
          source={GRAIN_SOURCE}
          style={[StyleSheet.absoluteFill, styles.grain]}
          resizeMode="repeat"
          accessible={false}
        />
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  glowPrimary: {
    ...StyleSheet.absoluteFillObject,
  },
  glowSecondary: {
    ...StyleSheet.absoluteFillObject,
  },
  grain: {
    opacity: 0.035,
  },
})
