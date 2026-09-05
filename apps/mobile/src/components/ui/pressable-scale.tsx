/**
 * PressableScale — Apple HIG dokunma fiziği ve haptik geri bildirimini
 * birleştiren evrensel basılabilir primitif (mobil-design.md §11.2, K2).
 *
 * `apple-design` §1 · §3 · §13:
 * - Basma ANINDA (onPressIn) haptik tetiklenir (parmak kalkınca değil).
 * - Yüzey bir yay gibi iner ve bırakınca hızını koruyarak geri gelir.
 * - Reduce-motion açıkken ölçek yerine yumuşak opaklık geçişi yapılır (§14).
 * - Dokunma hedefi en az 44x44pt (§6.2 Fitts yasası).
 */

import React from 'react'
import {
  Animated,
  Pressable,
  StyleProp,
  StyleSheet,
  ViewStyle,
  type Insets,
} from 'react-native'
import { haptics } from '@/theme/physics'
import { sizing } from '@/theme/tokens'
import { usePressPhysics, type PressWeight } from './use-press-physics'
import { sharedStyles as styles } from './shared-styles'

export type HapticTone = 'tap' | 'snap' | 'selection' | 'warning' | 'none'

export interface PressableScaleProps {
  children: React.ReactNode
  onPress?: () => void
  onLongPress?: () => void
  disabled?: boolean
  weight?: PressWeight
  haptic?: HapticTone
  style?: StyleProp<ViewStyle>
  contentStyle?: StyleProp<ViewStyle>
  hitSlop?: Insets | number
  /** Min 44x44pt Fitts dokunma alanı garantisi (varsayılan: false) */
  enforceMinTouchTarget?: boolean
  /**
   * Scrollable listeler (FlatList / FlashList) içinde kaydırma jestiyle
   * çakışmayı ve istenmeyen haptikleri önlemek için press-in gecikmesi (ms).
   * Varsayılan: 70ms.
   */
  delayPressIn?: number
  unstable_pressDelay?: number
  accessibilityRole?: React.ComponentProps<typeof Pressable>['accessibilityRole']
  accessibilityLabel?: string
  accessibilityHint?: string
  accessibilityState?: React.ComponentProps<typeof Pressable>['accessibilityState']
  testID?: string
}

export function PressableScale({
  children,
  onPress,
  onLongPress,
  disabled = false,
  weight = 'control',
  haptic = 'tap',
  style,
  contentStyle,
  hitSlop,
  enforceMinTouchTarget = false,
  delayPressIn,
  unstable_pressDelay,
  accessibilityRole = 'button',
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  testID,
}: PressableScaleProps) {
  const bas = usePressPhysics(weight)
  const resolvedPressDelay = delayPressIn ?? unstable_pressDelay ?? 70

  const triggerHaptic = () => {
    switch (haptic) {
      case 'tap':
        haptics.tap()
        break
      case 'snap':
        haptics.snap()
        break
      case 'selection':
        haptics.selection()
        break
      case 'warning':
        haptics.warning()
        break
      case 'none':
      default:
        break
    }
  }

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={disabled}
      unstable_pressDelay={resolvedPressDelay}
      hitSlop={hitSlop}
      onPressIn={() => {
        if (disabled) return
        triggerHaptic()
        bas.handlers.onPressIn()
      }}
      onPressOut={() => {
        if (disabled) return
        bas.handlers.onPressOut()
      }}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, ...accessibilityState }}
      style={({ pressed }) => [
        enforceMinTouchTarget && localStyles.minTarget,
        bas.reduceMotion && pressed && styles.pressed,
        style,
      ]}
    >
      <Animated.View style={[bas.style, contentStyle]}>
        {children}
      </Animated.View>
    </Pressable>
  )
}

const localStyles = StyleSheet.create({
  minTarget: {
    minHeight: sizing.touchTarget,
    minWidth: sizing.touchTarget,
    justifyContent: 'center',
  },
})
