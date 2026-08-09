/**
 * Buton · segmentli kontrol — §6.2: her dokunma hedefi ≥44pt.
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07). Çağıranlar
 * `@/components/ui` barrel'ından çeker — import yolları değişmedi.
 * Kurallar: `docs/design/katmanlar/mobil-design.md`.
 */

import React from 'react'
import { ActivityIndicator, Pressable, Text as RNText, View, type ViewStyle } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, space } from '@/theme/tokens'
import { Text } from './text'
import { sharedStyles as styles } from './shared-styles'

/** Birincil buton — min 48px yükseklik, 44pt dokunma (§6). */
export function Button({
  label,
  onPress,
  loading,
  variant = 'primary',
  disabled,
  icon,
  style,
}: {
  label: string
  onPress: () => void
  loading?: boolean
  variant?: 'primary' | 'ghost' | 'danger'
  disabled?: boolean
  icon?: React.ComponentProps<typeof Ionicons>['name']
  style?: ViewStyle
}) {
  const isPrimary = variant === 'primary'
  const isDanger = variant === 'danger'
  const fg = isPrimary ? colors.accentFg : isDanger ? colors.error : colors.textPrimary

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled || loading), busy: Boolean(loading) }}
      style={({ pressed }) => [
        styles.button,
        isPrimary ? styles.buttonPrimary : isDanger ? styles.buttonDanger : styles.buttonGhost,
        (disabled || loading) && styles.buttonDisabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={fg} style={{ marginRight: space[2] }} /> : null}
          <RNText style={[styles.buttonLabel, { color: fg }]}>{label}</RNText>
        </>
      )}
    </Pressable>
  )
}

// ── Segmentli kontrol ──

/**
 * Segment toggle (Aylık/Yıllık, Şarkı/Sanatçı/Albüm…) — **tek kaynak**.
 *
 * §19.5 ortak bileşen sözleşmesi: Dönem · Şarkı/Sanatçı · Sıralama · Social
 * sekmeleri · History süzgeçleri **hepsi** buradan gelir. İkinci bir
 * implementasyon yazmak, zamanla birbirinden kopan iki dil üretir.
 *
 * §19.8 uygulaması:
 *  · Zeminden ayrışan kap (hafif glass + kenarlık) — düz dikdörtgen DEĞİL
 *  · Seçili öğede **yumuşak** vurgu + ince accent kenarlık — sert dolu blok değil
 *  · Etiketler `adjustsFontSizeToFit` (§19.6) — taşan/kesilen etiket yok
 *  · ≥44pt dokunma yüksekliği (§6.2)
 *
 * ⚠ Etiket ölçeklemesi neden şart: 3+ segmentte ("Tüm Zamanlar" gibi uzun
 *   etiketlerle) 360px genişlikte metin kesiliyordu. RN'de `Text`
 *   kendiliğinden küçülmez; `numberOfLines` tek başına kırpmayı ellipsis'e
 *   çevirir, o da §5'te yasak. **Önce küçült, sonra satır sınırla.**
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label?: string
}) {
  return (
    <View style={styles.segment} accessibilityRole="tablist" accessibilityLabel={label}>
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={opt.label}
            style={({ pressed }) => [
              styles.segmentBtn,
              active && styles.segmentBtnActive,
              pressed && styles.pressed,
            ]}
          >
            <Text
              variant="label"
              color={active ? colors.textPrimary : colors.textSecondary}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {opt.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
