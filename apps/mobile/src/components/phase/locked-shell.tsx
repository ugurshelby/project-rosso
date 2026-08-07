/**
 * Kilit kabuğu — faz kilidinin GÖRSEL dili (mobil-design.md §7).
 *
 * Efendim'in kararı (2026-08-07):
 *   *"Hiçbir kart boş veya placeholder görünmez. Kullanıcı ilk günden son
 *   fazdaki tasarımın tamamını görür — aynı sayfalar, aynı section'lar, aynı
 *   boyutlar. Fark yalnızca kilit."*
 *
 * | Aşama       | Davranış                                          |
 * |-------------|---------------------------------------------------|
 * | Kilitli     | blur + mühür — **düzen bozulmaz**, boyut korunur  |
 * | Faz açıldı  | kilit **titreşir** ("tıkla" der gibi)             |
 * | Dokunuldu   | **congrats** → kilit kırılır, içerik açılır       |
 *
 * 🔴 Eski `phase-locked.tsx` TAM EKRAN ENGEL döndürüyordu — bunun tersi.
 *    O dosya ekran seviyesinde kalır; bu bileşen **bölüm/kart** seviyesidir.
 *
 * ⚠ DÜRÜSTLÜK ŞARTI (§7): mühür arkasındaki içerik **gerçek olmalı**.
 *    Sahte önizleme, uydurma sayı gösterilmez — blur gerçek bir şeyi örter.
 *    Bu yüzden `children` daima render edilir, yalnız üstü kapatılır.
 */

import React, { useEffect, useState } from 'react'
import { Animated, Easing, Pressable, StyleSheet, View, type ViewStyle } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, motion, radius, space } from '@/theme/tokens'
import { Text, useReduceMotion } from '@/components/ui'

export type LockState = 'locked' | 'unlockable' | 'open'

export function LockedShell({
  state,
  title,
  hint,
  onUnlock,
  children,
  style,
}: {
  /**
   * `locked`     — faz yetmiyor, mühür sabit
   * `unlockable` — faz geldi, mühür titreşiyor, dokunulabilir
   * `open`       — kilit yok, içerik doğrudan görünür
   */
  state: LockState
  /** Mühür üstündeki kısa başlık — "Recap kilidi" gibi */
  title: string
  /** Ne zaman açılacağını söyler — kullanıcı hedefini bilsin (§7 gizem+hedef) */
  hint?: string
  /** `unlockable` durumunda dokunma → congrats akışını çağıran tarafta başlatır */
  onUnlock?: () => void
  children: React.ReactNode
  style?: ViewStyle
}) {
  const reduceMotion = useReduceMotion()
  const [pulse] = useState(() => new Animated.Value(0))

  useEffect(() => {
    // Titreşim YALNIZ açılabilir durumda. Kilitli hâlde sabit durur —
    // sürekli oynayan bir mühür, hedef değil gürültü olurdu.
    if (state !== 'unlockable' || reduceMotion) {
      pulse.setValue(0)
      return
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: motion.slow,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true, // §11: yalnız native driver
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: motion.slow,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [state, reduceMotion, pulse])

  if (state === 'open') return <>{children}</>

  const acilabilir = state === 'unlockable'

  const muhur = (
    <Animated.View
      style={[
        styles.seal,
        acilabilir && styles.sealReady,
        {
          transform: [
            { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) },
          ],
        },
      ]}
    >
      <Ionicons
        name={acilabilir ? 'lock-open-outline' : 'lock-closed-outline'}
        size={22}
        color={acilabilir ? colors.accent : colors.textSecondary}
      />
      <Text variant="label" color={acilabilir ? colors.accent : colors.textSecondary} style={styles.sealTitle}>
        {title}
      </Text>
      {hint ? (
        <Text variant="eyebrow" style={styles.sealHint} numberOfLines={2}>
          {hint}
        </Text>
      ) : null}
    </Animated.View>
  )

  return (
    <View style={[styles.wrap, style]}>
      {/*
        İçerik DAİMA render edilir (§7 dürüstlük şartı) — gerçek veri, üstü
        örtülü. `pointerEvents="none"`: kilitliyken içeriğe dokunulamaz.
        ⚠ Gerçek blur (`expo-blur`) liste içinde pahalı (§12); bunun yerine
        düşük opaklık + scrim katmanı kullanıyoruz — aynı "örtülü" hissi,
        kaydırmada frame düşürmeden.
      */}
      <View style={styles.veiled} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {children}
      </View>
      <View style={styles.scrim} pointerEvents="none" />

      {acilabilir && onUnlock ? (
        <Pressable
          onPress={onUnlock}
          style={styles.sealSlot}
          accessibilityRole="button"
          accessibilityLabel={`${title} — kilidi aç`}
          accessibilityHint={hint}
        >
          {muhur}
        </Pressable>
      ) : (
        <View style={styles.sealSlot} accessibilityRole="text" accessibilityLabel={`${title}. ${hint ?? ''}`}>
          {muhur}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { position: 'relative' },
  /** Örtülü içerik — gerçek, ama okunmaz. */
  veiled: { opacity: 0.22 },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.scrim,
    borderRadius: radius.lg,
  },
  sealSlot: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[4],
  },
  seal: {
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[5],
    paddingVertical: space[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  sealReady: { borderColor: colors.accent },
  sealTitle: { marginTop: space[1] },
  sealHint: { textAlign: 'center' },
})
