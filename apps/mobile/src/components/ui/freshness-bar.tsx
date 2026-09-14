/**
 * Tazelik şeridi — "Son güncelleme: 20dk önce" + Yenile.
 *
 * Web karşılığı: `src/components/dashboard/freshness-bar.tsx`
 * (§0: aynı metin, aynı 5sn cooldown, aynı reduce-motion davranışı).
 *
 * mobil-design.md:
 *   §6.2  "Yenile" ≥44pt dokunma hedefi
 *   §10   çevrimdışıyken **pasif** görünür, gizlenmez (Recognition > Recall)
 *   §11   dönen ikon yalnız native driver; reduce-motion'da statik ikon
 */

import React, { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, motion, radius, sizing, space } from '@/theme/tokens'
import { Text } from './text'
import { useReduceMotion } from './motion'

/** Web ile aynı: art arda basmayı engelleyen soğuma. */
const COOLDOWN_MS = 5000

export function FreshnessBar({
  lastSyncLabel,
  onRefresh,
  offline = false,
}: {
  /** "20dk önce" gibi — hazır biçimlenmiş metin. `null` ise "henüz yok". */
  lastSyncLabel: string | null
  onRefresh: () => void | Promise<void>
  /** Çevrimdışıyken düğme pasifleşir; şerit yine görünür (§10). */
  offline?: boolean
}) {
  const reduceMotion = useReduceMotion()
  const [busy, setBusy] = useState(false)
  const [spin] = useState(() => new Animated.Value(0))
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Zamanlayıcıyı unmount'ta temizle — ekran kapanınca setState çağrılmasın.
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  useEffect(() => {
    if (!busy || reduceMotion) {
      spin.setValue(0)
      return
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    )
    loop.start()
    return () => loop.stop()
  }, [busy, reduceMotion, spin])

  const pasif = busy || offline

  async function basildi() {
    if (pasif) return
    setBusy(true)
    try {
      await onRefresh()
    } finally {
      // Cooldown: sonuç hemen gelse bile 5sn beklet — art arda basma
      // sunucuya gereksiz yük bindirir (web ile aynı karar).
      timer.current = setTimeout(() => setBusy(false), COOLDOWN_MS)
    }
  }

  const donme = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] })

  return (
    <View style={styles.bar} accessibilityRole="summary" accessibilityLiveRegion="polite">
      <Text variant="label" color={colors.textTertiary} numberOfLines={1} style={styles.label}>
        {offline
          ? 'Offline — from cache'
          : lastSyncLabel
            ? `Last update: ${lastSyncLabel}`
            : 'No update yet'}
      </Text>

      <Pressable
        onPress={basildi}
        disabled={pasif}
        accessibilityRole="button"
        accessibilityLabel="Refresh"
        accessibilityState={{ disabled: pasif, busy }}
        accessibilityHint={offline ? 'Cannot refresh while offline' : undefined}
        style={({ pressed }) => [
          styles.button,
          pasif && styles.buttonDisabled,
          pressed && styles.pressed,
        ]}
      >
        <Animated.View style={busy && !reduceMotion ? { transform: [{ rotate: donme }] } : null}>
          <Ionicons name="refresh" size={15} color={colors.textSecondary} />
        </Animated.View>
        <Text variant="label" color={colors.textSecondary}>
          Refresh
        </Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[3],
    paddingLeft: space[4],
    paddingRight: space[2],
    paddingVertical: space[2],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  label: { flex: 1, minWidth: 0 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    minHeight: sizing.touchTarget,
    paddingHorizontal: space[3],
    borderRadius: radius.md,
  },
  /** Pasif: soluk ama GÖRÜNÜR — gizlemek "özellik yok" sanılırdı (§10). */
  buttonDisabled: { opacity: 0.45 },
  pressed: { backgroundColor: 'rgba(255, 255, 255, 0.08)' },
})
