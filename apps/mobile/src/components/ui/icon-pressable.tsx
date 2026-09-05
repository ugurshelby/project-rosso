/**
 * İkon düğmesi dokunma yüzeyi — üst şerit, kart içi eylem, kapatma (✕) (K2).
 *
 * 🔴 NEDEN VAR (2026-08-14): Üst şeritteki üç düğme (bildirim · ayarlar ·
 *    avatar) ve ekranlardaki ikon düğmeler `pressed && { opacity: 0.72 }`
 *    kullanıyordu. Küçük hedeflerde opaklık düşüşü **en zayıf** geri
 *    bildirimdir: 21px'lik bir ikonun solması parmağın altında zaten
 *    görünmez (parmak onu örtüyor).
 *
 *    iOS küçük kontrollerde bunun yerine belirgin bir **ölçek** kullanır —
 *    parmağın kenarından görülen hareket, dokunuşun kaydedildiğini söyler.
 *    Bu yüzden `pressScale.compact` (%6) — kart için kullanılan %2'nin üç
 *    katı (`physics.ts`: küçük yüzey çok küçülür, büyük yüzey az).
 *
 * ⚠ Haptik varsayılan olarak KAPALI. Üst şerit düğmeleri gezinmedir;
 *   `physics.ts` Utility kuralı gereği sıradan gezinme titreşim almaz.
 *   Anlamlı bir eşik varsa (ör. bir şeyi kapatmak/silmek) çağıran taraf
 *   `haptic` prop'uyla açıkça ister.
 */

import React from 'react'
import { Animated, Pressable, type Insets, type ViewStyle } from 'react-native'
import { haptics } from '@/theme/physics'
import { usePressPhysics } from './use-press-physics'
import { sharedStyles } from './shared-styles'

export function IconPressable({
  children,
  onPress,
  style,
  accessibilityLabel,
  accessibilityHint,
  /** Anlamlı bir eşik varsa açılır (kapat/sil/onayla) — varsayılan: sessiz. */
  haptic = false,
  disabled,
  /** §6.2 Fitts's Law: Küçük ikonlar için görünmez 44pt dokunma alanı garantisi. */
  hitSlop = { top: 10, bottom: 10, left: 10, right: 10 },
}: {
  children: React.ReactNode
  onPress: () => void
  style?: ViewStyle
  accessibilityLabel?: string
  accessibilityHint?: string
  haptic?: boolean
  disabled?: boolean
  hitSlop?: Insets | number
}) {
  const bas = usePressPhysics('compact')

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        if (disabled) return
        if (haptic) haptics.tap()
        bas.handlers.onPressIn()
      }}
      onPressOut={bas.handlers.onPressOut}
      disabled={disabled}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: Boolean(disabled) }}
      // Reduce-motion'da ölçek yok — opaklık devralır (§14).
      style={({ pressed }) => [bas.reduceMotion && pressed && sharedStyles.pressed]}
    >
      <Animated.View style={[style, bas.style]}>{children}</Animated.View>
    </Pressable>
  )
}
