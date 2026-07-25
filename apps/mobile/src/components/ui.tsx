import React from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text as RNText,
  TextProps,
  View,
  ViewProps,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors, fontSize, radius, sizing, space } from '@/theme/tokens'

/**
 * Ortak mobil UI primitifleri — design.md token'larına biat eder.
 * Her metin varsayılan olarak textPrimary + min 14px (§4).
 */

type TextVariant = 'display' | 'title' | 'body' | 'label' | 'mono'

const textStyles: Record<TextVariant, object> = {
  display: { fontSize: fontSize.display, fontWeight: '800', letterSpacing: -1, color: colors.textPrimary },
  title: { fontSize: fontSize['2xl'], fontWeight: '700', color: colors.textPrimary },
  body: { fontSize: fontSize.base, color: colors.textPrimary },
  label: { fontSize: fontSize.sm, fontWeight: '600', color: colors.textSecondary, letterSpacing: 0.3 },
  mono: { fontSize: fontSize.sm, color: colors.textTertiary, letterSpacing: 0.5 },
}

export function Text({
  variant = 'body',
  style,
  color,
  ...rest
}: TextProps & { variant?: TextVariant; color?: string }) {
  return <RNText style={[textStyles[variant], color ? { color } : null, style]} {...rest} />
}

/** Ekran kabuğu — safe-area + dark zemin. Her ekranın kökü. */
export function Screen({ children, style, ...rest }: ViewProps) {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={[styles.screenInner, style]} {...rest}>
        {children}
      </View>
    </SafeAreaView>
  )
}

/** Kart — Card-Based stil (%50). design.md §6: radius-lg. */
export function Card({ children, style, ...rest }: ViewProps) {
  return (
    <View style={[styles.card, style]} {...rest}>
      {children}
    </View>
  )
}

/** Birincil buton — min 48px yükseklik, 44pt dokunma (§6). */
export function Button({
  label,
  onPress,
  loading,
  variant = 'primary',
  disabled,
}: {
  label: string
  onPress: () => void
  loading?: boolean
  variant?: 'primary' | 'ghost'
  disabled?: boolean
}) {
  const isPrimary = variant === 'primary'
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        isPrimary ? styles.buttonPrimary : styles.buttonGhost,
        (disabled || loading) && styles.buttonDisabled,
        pressed && styles.buttonPressed,
      ]}
      accessibilityRole="button"
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.accentFg : colors.textPrimary} />
      ) : (
        <RNText style={[styles.buttonLabel, { color: isPrimary ? colors.accentFg : colors.textPrimary }]}>
          {label}
        </RNText>
      )}
    </Pressable>
  )
}

/** Üç durumdan biri (design.md §10): boş/hata mesajı. */
export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <View style={styles.empty}>
      <Text variant="title" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      {body ? (
        <Text variant="body" color={colors.textSecondary} style={{ textAlign: 'center', marginTop: space[2] }}>
          {body}
        </Text>
      ) : null}
    </View>
  )
}

/** Yükleniyor — design.md §10 skeleton tercih edilir ama ilk sürümde nazik spinner. */
export function Loading() {
  return (
    <View style={styles.empty}>
      <ActivityIndicator color={colors.accent} size="large" />
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenInner: { flex: 1 },
  card: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space[4],
  },
  button: {
    minHeight: sizing.buttonHeight,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[5],
    flexDirection: 'row',
  },
  buttonPrimary: { backgroundColor: colors.accent },
  buttonGhost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { opacity: 0.85 },
  buttonLabel: { fontSize: fontSize.base, fontWeight: '700' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[6] },
})
