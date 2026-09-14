import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Text } from '@/components/ui'
import { colors, space } from '@/theme/tokens'

const HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 }

/**
 * Journey immersive üst chrome — web `journey-hero` çıkış bandı karşılığı.
 */
export function JourneyImmersiveChrome({
  topInset = 0,
  onClose,
  onRecapArchive,
}: {
  topInset?: number
  onClose: () => void
  onRecapArchive: () => void
}) {
  return (
    <View style={[styles.bar, topInset > 0 ? { paddingTop: topInset } : null]} pointerEvents="box-none">
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={HIT_SLOP}
        style={styles.iconBtn}
      >
        <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
      </Pressable>
      <Pressable
        onPress={onRecapArchive}
        accessibilityRole="button"
        accessibilityLabel="Back to Recap archive"
        hitSlop={HIT_SLOP}
        style={styles.recapLink}
      >
        <Text variant="eyebrow" color={colors.accent}>← Recap archive</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[4],
  },
  iconBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recapLink: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[2],
  },
})

