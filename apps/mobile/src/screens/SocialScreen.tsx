import React, { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { EmptyState, Screen, Text } from '@/components/ui'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Keşif + Mesajlar (design.md §5: iki yakın akış TEK sekmede, segment ile).
 * V1: iskelet + dürüst boş durum (§10 — sahte içerik YOK). Gerçek keşif/mesaj
 * akışı M6'da web'in get_suggestions/mesaj RPC'lerine bağlanır.
 */
export function SocialScreen() {
  const [tab, setTab] = useState<'discover' | 'messages'>('discover')

  return (
    <Screen>
      <View style={styles.segment}>
        <Seg label="Keşif" active={tab === 'discover'} onPress={() => setTab('discover')} />
        <Seg label="Mesajlar" active={tab === 'messages'} onPress={() => setTab('messages')} />
      </View>

      {tab === 'discover' ? (
        <EmptyState
          title="Keşif yakında"
          body="Müzik zevkine göre insanlarla eşleşme mobilde çok yakında."
        />
      ) : (
        <EmptyState
          title="Mesajlar yakında"
          body="Eşleştiğin kişilerle sohbet burada olacak."
        />
      )}
    </Screen>
  )
}

function Seg({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.segBtn, active && styles.segBtnActive]}
      accessibilityRole="button"
    >
      <Text variant="label" color={active ? colors.accentFg : colors.textSecondary}>
        {label}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', gap: space[2], padding: space[4] },
  segBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: { backgroundColor: colors.accent, borderColor: colors.accent },
})
