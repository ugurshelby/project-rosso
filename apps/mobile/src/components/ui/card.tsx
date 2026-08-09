/**
 * Kart + bölüm başlığı — Card-Based stil (%50, mobil-design.md §3).
 *
 * §4: ışık ÜSTTEN gelir (gradyan + 1px şerit), gölge ALTA düşer.
 * Her yöne yayılan accent glow YASAK.
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07).
 */

import React, { useState } from 'react'
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { colors, shadow, surfaceGradient } from '@/theme/tokens'
import { Text } from './text'
import { useReduceMotion } from './motion'
import { sharedStyles as styles } from './shared-styles'

/**
 * Kart. `flat` küçük kontroller içindir (chip, input, tooltip) —
 * dashboard §3.2: *"Küçük kontroller düz yüzey kalır; onlarda ışık gradyanı
 * gürültüdür."*
 */
export function Card({
  children,
  style,
  flat = false,
  ...rest
}: ViewProps & { flat?: boolean }) {
  if (flat) {
    return (
      <View style={[styles.card, styles.cardFlat, style]} {...rest}>
        {children}
      </View>
    )
  }

  return (
    <View style={[styles.card, shadow.card, style]} {...rest}>
      <LinearGradient
        colors={[...surfaceGradient.colors]}
        start={surfaceGradient.start}
        end={surfaceGradient.end}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {/* Üstten gelen 1px ışık şeridi — web'in `inset 0 1px 0 rgba(255,255,255,.05)` karşılığı */}
      <View pointerEvents="none" style={styles.cardTopLight} />
      {children}
    </View>
  )
}

/**
 * Dokunulabilir kart — kartın kendisi bir aksiyonsa.
 * §6.2: dokunma hedefi ≥44pt (kart zaten büyük); basılı hâlde yalnız opacity
 * değişir (§11: yalnız `transform`/`opacity` animate edilir).
 */
export function PressableCard({
  children,
  onPress,
  style,
  accessibilityLabel,
  accessibilityHint,
}: {
  children: React.ReactNode
  onPress: () => void
  style?: ViewStyle
  accessibilityLabel?: string
  accessibilityHint?: string
}) {
  const reduceMotion = useReduceMotion()
  const [bas] = useState(() => new Animated.Value(0))

  /*
   * 🔴 2026-08-10 — BASILMA HİSSİ.
   *
   * Eski hâl yalnız `opacity: 0.72` idi: kart basılınca **soluyordu**.
   * Bu, "kart pasifleşti" mesajı verir — oysa kullanıcı ona basıyor, yani
   * onu ÖNE getiriyor. Doğru geri bildirim küçülüp geri gelmektir: parmağın
   * altında biraz "çöken" bir yüzey, fiziksel bir düğme gibi okunur.
   *
   * ⚠ §11: yalnız `transform` + native driver. Ölçek %2 — fark edilir ama
   *   gösteriş yapmaz; layout'a hiç dokunmaz.
   *
   * ⚠ Reduce-motion açıkken eski davranışa (opacity) düşer: hareket
   *   istemeyen kullanıcı da geri bildirimsiz kalmamalı.
   */
  const basla = () => {
    if (reduceMotion) return
    Animated.spring(bas, {
      toValue: 1,
      stiffness: 420,
      damping: 28,
      mass: 0.6,
      useNativeDriver: true,
    }).start()
  }
  const birak = () => {
    if (reduceMotion) return
    Animated.spring(bas, {
      toValue: 0,
      stiffness: 420,
      damping: 28,
      mass: 0.6,
      useNativeDriver: true,
    }).start()
  }

  return (
    <Pressable
      onPress={onPress}
      onPressIn={basla}
      onPressOut={birak}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [reduceMotion && pressed && styles.pressed]}
    >
      <Animated.View
        style={{
          transform: [
            { scale: bas.interpolate({ inputRange: [0, 1], outputRange: [1, 0.98] }) },
          ],
        }}
      >
        <Card style={style}>{children}</Card>
      </Animated.View>
    </Pressable>
  )
}

/**
 * Bölüm başlığı — eyebrow + isteğe bağlı "tümü" eylemi.
 * Hiyerarşi BOŞLUKLA kurulur (dashboard §6), kutu içine kutu ile değil.
 */
export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string
  action?: string
  onAction?: () => void
}) {
  return (
    <View style={styles.sectionHeader}>
      <Text variant="eyebrow">{title}</Text>
      {action && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={`${title}: ${action}`}
          hitSlop={12}
          style={({ pressed }) => pressed && styles.pressed}
        >
          {/* Aksiyon = accent (§4: "ne yapabileceğini" işaretler) */}
          <Text variant="label" color={colors.accent}>
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}

/** Liste satırları arası hairline ayraç (dashboard §6). */
export function Divider() {
  return <View style={styles.divider} />
}
