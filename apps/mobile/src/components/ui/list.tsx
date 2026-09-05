/**
 * Liste satırı · ayar satırı · durum rozeti — §6.2: min 56px yükseklik.
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07). Çağıranlar
 * `@/components/ui` barrel'ından çeker — import yolları değişmedi.
 * Kurallar: `docs/design/katmanlar/mobil-design.md`.
 */

import React, { useEffect, useState } from 'react'
import { Animated, Pressable, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '@/theme/tokens'
import { springs } from '@/theme/physics'
import { Text } from './text'
import { useReduceMotion } from './motion'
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
    <RowPressable
      onPress={onPress}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
    >
      {content}
    </RowPressable>
  )
})

/**
 * Liste satırı dokunma yüzeyi — **satırlar kart DEĞİLDİR** (K2, 2026-08-14).
 *
 * 🔴 NEDEN AYRI: Kartta `scale` doğru his verir (elle tutulabilir bir nesne
 *    çöker). Tam genişlikte bir liste satırında aynı ölçek YANLIŞ okunur:
 *    satır ekranın iki kenarına değdiği için küçülünce kenarlarda boşluk
 *    açılır ve satır "kopmuş" görünür — iOS de listelerde ölçek kullanmaz.
 *
 *    iOS'un liste idiomu **zemin aydınlanmasıdır**: dokunulan satırın arkası
 *    anlık olarak bir kademe açılır (`elev1`), bırakınca söner. Bu, §19.2'nin
 *    "ayrışma ışıkla olur, renk koyulaştırarak değil" kuralıyla da aynı yönde.
 *
 * ⚠ Işık `onPressIn`'de ANINDA açılır (`apple-design` §1: *"Respond on
 *   pointer-down"*), sönme yayla olur — basma anı keskin, bırakma yumuşak.
 *   Tersi yapılsaydı satır dokunuşa geç kalmış hissederdi.
 *
 * ⚠ Haptik YOK: liste satırına dokunmak sıradan bir gezinmedir. `physics.ts`
 *   Utility kuralı — her dokunuşa titreşim, titreşimi anlamsızlaştırır.
 */
export function RowPressable({
  children,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  delayPressIn,
}: {
  children: React.ReactNode
  onPress: () => void
  accessibilityLabel?: string
  accessibilityHint?: string
  delayPressIn?: number
}) {
  const reduceMotion = useReduceMotion()
  /* ⚠ `useState` — gerekçe `use-press-physics.ts` (`react-hooks/refs`). */
  const [isik] = useState(() => new Animated.Value(0))

  useEffect(() => () => isik.stopAnimation(), [isik])

  return (
    <Pressable
      onPress={onPress}
      unstable_pressDelay={delayPressIn ?? 70}
      onPressIn={() => isik.setValue(1)}
      onPressOut={() => {
        if (reduceMotion) {
          isik.setValue(0)
          return
        }
        Animated.spring(isik, { ...springs.press, toValue: 0 }).start()
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
    >
      <Animated.View style={[styles.rowPressSurface, { opacity: isik }]} pointerEvents="none" />
      {children}
    </Pressable>
  )
}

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
    <RowPressable onPress={onPress} accessibilityLabel={title} accessibilityHint={subtitle ?? undefined}>
      {body}
    </RowPressable>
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
    warning: { bg: colors.warningSubtle, fg: colors.warning },
    error: { bg: colors.errorSubtle, fg: colors.error },
  }[tone]

  return (
    <View style={[styles.pill, { backgroundColor: tone_.bg }]}>
      <Text variant="eyebrow" color={tone_.fg}>
        {label}
      </Text>
    </View>
  )
}
