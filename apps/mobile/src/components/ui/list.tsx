/**
 * Liste satırı · ayar satırı · durum rozeti — §6.2: min 56px yükseklik.
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07). Çağıranlar
 * `@/components/ui` barrel'ından çeker — import yolları değişmedi.
 * Kurallar: `docs/design/katmanlar/mobil-design.md`.
 */

import React from 'react'
import { Pressable, View, type ViewStyle } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, radius, space } from '@/theme/tokens'
import { Text } from './text'
import { sharedStyles as styles } from './shared-styles'

/**
 * Liste satırı — Spotify hiyerarşisi: sıra + kapak + ad + değer.
 * §6: min 56px yükseklik. §3.1: sıra numarası accent ALMAZ.
 * §9: liste içinde blur YASAK (performans) — bu yüzden düz yüzey.
 */
/**
 * ⚡ `React.memo` — liste satırı, §13 · M5.
 *
 * 🔴 Ölçüldü (2026-08-10): `FlatList` içinde kullanılıyordu ama memo'suzdu;
 *    her kaydırma frame'inde görünür tüm satırlar yeniden çiziliyordu.
 */
export const ListRow = React.memo(function ListRow({
  index,
  leading,
  title,
  subtitle,
  value,
  valueHint,
  onPress,
  chevron,
}: {
  index?: number
  leading?: React.ReactNode
  title: string
  subtitle?: string | null
  value?: string
  valueHint?: string
  onPress?: () => void
  chevron?: boolean
}) {
  const content = (
    <View style={styles.listRow}>
      {typeof index === 'number' ? (
        // Sıra numarası: mono + tabular, accent DEĞİL (§3.1)
        <Text variant="num" style={styles.rowIndex} color={colors.textTertiary}>
          {index}
        </Text>
      ) : null}
      {leading}
      <View style={styles.rowBody}>
        <Text variant="body" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="label" color={colors.textSecondary} numberOfLines={1} style={{ marginTop: 2 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <View style={styles.rowValue}>
          <Text variant="num" style={styles.rowValueText}>
            {value}
          </Text>
          {valueHint ? (
            <Text variant="eyebrow" style={{ marginTop: 2, textAlign: 'right' }}>
              {valueHint}
            </Text>
          ) : null}
        </View>
      ) : null}
      {chevron ? (
        // Ok accent ALMAZ (§3.1: "ok işaretleri" listesinde açıkça yasak)
        <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
      ) : null}
    </View>
  )

  if (!onPress) return content

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      style={({ pressed }) => pressed && styles.pressed}
    >
      {content}
    </Pressable>
  )
})

/** Liste satırları arası hairline ayraç (dashboard §6). */
export function Divider() {
  return <View style={styles.divider} />
}

// ── Ayar satırı ──

/**
 * Ayar/gezinme satırı — ikon + başlık + açıklama + ok.
 * Ayarlar, Veri, Otomasyonlar ekranlarının omurgası (§5 "Drawer yalnız
 * ayarlar/yardım gibi ikincil linkler" kalıbının liste hâli).
 */
export function SettingRow({
  icon,
  title,
  subtitle,
  onPress,
  right,
  danger,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name']
  title: string
  subtitle?: string | null
  onPress?: () => void
  right?: React.ReactNode
  danger?: boolean
}) {
  const tint = danger ? colors.error : colors.textSecondary
  const body = (
    <View style={styles.settingRow}>
      <View style={styles.settingIcon}>
        <Ionicons name={icon} size={18} color={tint} />
      </View>
      <View style={styles.rowBody}>
        <Text variant="body" color={danger ? colors.error : colors.textPrimary} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="label" color={colors.textTertiary} numberOfLines={2} style={{ marginTop: 2 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} /> : null)}
    </View>
  )

  if (!onPress) return body

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={subtitle ?? undefined}
      style={({ pressed }) => pressed && styles.pressed}
    >
      {body}
    </Pressable>
  )
}

/** Durum rozeti — bağlı/bağlı değil, açık/kapalı. §3.1: rozet bir DURUMdur. */
export function StatusPill({
  label,
  tone = 'neutral',
}: {
  label: string
  tone?: 'active' | 'neutral' | 'warning' | 'error'
}) {
  const tone_ = {
    active: { bg: colors.accentSubtle, fg: colors.accentHover },
    neutral: { bg: colors.surfaceHi, fg: colors.textSecondary },
    warning: { bg: 'rgba(245, 158, 11, 0.16)', fg: colors.warning },
    error: { bg: 'rgba(239, 68, 68, 0.16)', fg: colors.error },
  }[tone]

  return (
    <View style={[styles.pill, { backgroundColor: tone_.bg }]}>
      <Text variant="eyebrow" color={tone_.fg}>
        {label}
      </Text>
    </View>
  )
}
