/**
 * Kart + bölüm başlığı — Card-Based stil (%50, mobil-design.md §3).
 *
 * §4: ışık ÜSTTEN gelir (gradyan + 1px şerit), gölge ALTA düşer.
 * Her yöne yayılan accent glow YASAK.
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07).
 */

import React from 'react'
import { Pressable, StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { colors, shadow, surfaceGradient } from '@/theme/tokens'
import { Text } from './text'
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
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <Card style={style}>{children}</Card>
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
