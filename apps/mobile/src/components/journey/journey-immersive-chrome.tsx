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
  topInset,
  onClose,
  onRecapArchive,
}: {
  topInset: number
  onClose: () => void
  onRecapArchive: () => void
}) {
  return (
    <View style={[styles.bar, { paddingTop: topInset + space[2] }]} pointerEvents="box-none">
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Geri"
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
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[4],
    paddingBottom: space[2],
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
