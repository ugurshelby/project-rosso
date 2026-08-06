import React from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'

/** Tam viewport kart zemin — chrome overlay ile uyumlu padding. */
export function RecapCardFrame({
  children,
  backgroundColor = '#050506',
  style,
}: {
  children: React.ReactNode
  backgroundColor?: string
  style?: ViewStyle
}) {
  return (
    <View style={[styles.frame, { backgroundColor }, style]}>
      {children}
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
  glow: {
    position: 'absolute',
    top: '-20%',
    left: '-10%',
    right: '-10%',
    height: '70%',
  },
})
