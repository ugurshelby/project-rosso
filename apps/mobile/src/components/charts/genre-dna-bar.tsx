/**
 * Tür DNA satırı — tür adı + yüzde + renkli çubuk.
 *
 * FAZ FRONTEND-PREMIUM madde 9 (2026-08-12): web karşılığı
 * (`genre-dna.module.css`) her türü blur+çift-radyal-gradyan+neon üst kenar
 * taşıyan bir KART olarak gösteriyor; mobil `TasteScreen`in eski satırı düz
 * 6px bar'dı — glow/gradient/interaktivite sıfır. Bu, projedeki en düz
 * görselleştirme olarak tespit edildi (spec §1.3).
 *
 * ⚠ Kapsam kararı (Efendim, 2026-08-12): web'in tam kart-ızgara + accordion
 * yapısı BİREBİR taşınmadı — mevcut satır-bazlı liste korunuyor, yalnız
 * zenginleştiriliyor: her satır kendi tür rengiyle ince üst ışık çizgisi
 * alır (§19.2 "ışık tek yönlü" — her yöne yayılan glow değil), track zemini
 * hafif iç gölgeli bir kap olur, dokununca (varsa `onPress`) hafif genişler.
 */

import React, { useState } from 'react'
import { LayoutAnimation, Platform, Pressable, StyleSheet, UIManager, View } from 'react-native'
import { colors, radius, space } from '@/theme/tokens'
import { Text } from '@/components/ui'
import { formatPercentValue } from '@/lib/format'
import { useReduceMotion } from '@/components/ui/motion'

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true)
}

export function GenreDnaBar({
  label,
  share,
  color,
  detail,
}: {
  label: string
  /** 0-1 arası oran. */
  share: number
  color: string
  /** Dokununca açılan ikinci satır — verilmezse satır tıklanamaz. */
  detail?: string
}) {
  const [expanded, setExpanded] = useState(false)
  const reduceMotion = useReduceMotion()
  const pct = Math.max(0, Math.min(1, share)) * 100

  const toggle = () => {
    if (!detail) return
    if (!reduceMotion) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
    }
    setExpanded((v) => !v)
  }

  const Wrapper = detail ? Pressable : View
  const wrapperProps = detail
    ? {
        onPress: toggle,
        accessibilityRole: 'button' as const,
        accessibilityLabel: `${label}, yüzde ${formatPercentValue(pct)}`,
        accessibilityState: { expanded },
        hitSlop: { top: space[2], bottom: space[2] },
      }
    : { accessibilityRole: 'text' as const }

  return (
    <Wrapper {...wrapperProps} style={styles.row}>
      <View style={styles.head}>
        <Text variant="body" numberOfLines={1} style={{ flex: 1 }}>
          {label}
        </Text>
        {/* Yüzde: mono + tabular, accent DEĞİL (§3.1) */}
        <Text variant="num" style={[styles.pct, { color }]}>
          {formatPercentValue(pct)}
        </Text>
      </View>

      {/* Track — hafif iç gölgeli kap (Double-Bezel'in sadeleştirilmiş hâli):
          dış zemin bir ton koyu, dolgu üstten ince ışık çizgisiyle ayrışır. */}
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: color }]}>
          {/* Üst ışık çizgisi — web'in neon-kenar mantığının RN karşılığı,
              her yöne yayılan glow değil, tek yönlü ince aydınlatma. */}
          <View style={[styles.fillLight, { backgroundColor: color }]} />
        </View>
      </View>

      {expanded && detail ? (
        <Text variant="label" color={colors.textSecondary} style={styles.detail}>
          {detail}
        </Text>
      ) : null}
    </Wrapper>
  )
}

const styles = StyleSheet.create({
  row: { paddingVertical: space[1] },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: space[3] },
  pct: { fontSize: 14 },
  track: {
    height: 8,
    borderRadius: radius.sm,
    backgroundColor: colors.bgSunken,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
    marginTop: space[2],
  },
  fill: {
    height: '100%',
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  /** Dolgunun üst kenarında ince, daha açık bir çizgi — tek yönlü ışık. */
  fillLight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    opacity: 0.55,
  },
  detail: { marginTop: space[2], lineHeight: 18 },
})
