/**
 * Sayfa içi sekme şeridi — rozet destekli, TAŞMAYAN.
 *
 * Social'ın 3 sekmesi (Eşleşme · İstekler · Sohbetler) burayı kullanır;
 * her sekme kendi bildirim sayısını gösterir.
 *
 * 🔴 NEDEN AYRI BİLEŞEN: `SegmentedControl` metin uzunluğuna göre taşabiliyor
 *    ve rozet taşımıyor. "Taşan sekme şeridi" projede daha önce yakalanmış
 *    bir kırıktır ([[feedback_yeni_yuzey_denetim_bosluklari]]) — bu bileşen
 *    onu yapısal olarak engeller:
 *      · segmentler `flex: 1` ile bölüşür (sabit genişlik YOK)
 *      · metin `adjustsFontSizeToFit` + `numberOfLines={1}`
 *      · yatay scroll YASAK (§18) — sığmıyorsa metin küçülür, şerit kaymaz
 *
 * mobil-design.md §6.2: her sekme ≥44pt · §4: aktif sekme accent (durum).
 */

import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { colors, fontSize, radius, sizing, space } from '@/theme/tokens'
import { haptics } from '@/theme/physics'
import { Text } from './text'

export interface TabItem<T extends string> {
  value: T
  label: string
  /** Okunmamış/bekleyen sayısı — 0 veya undefined ise rozet çizilmez. */
  badge?: number
}

/** Rozet üst sınırı — 100+ sayı şeridi taşırır. */
const BADGE_MAX = 99

export function TabBar<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: TabItem<T>[]
  value: T
  onChange: (v: T) => void
  /** Ekran okuyucu için şeridin adı — "Sosyal sekmeleri" gibi */
  label?: string
}) {
  return (
    <View style={styles.bar} accessibilityRole="tablist" accessibilityLabel={label}>
      {items.map((item) => {
        const aktif = item.value === value
        const rozet = item.badge && item.badge > 0 ? item.badge : null

        return (
          <Pressable
            key={item.value}
            onPress={() => onChange(item.value)}
            /*
             * 🔴 K2 (2026-08-14): seçim değişimi haptiği. Yalnız GERÇEKTEN
             *    değiştiğinde — zaten aktif sekmeye basmak bir değişim
             *    değildir (`apple-design` §13.1 Causality).
             */
            onPressIn={() => {
              if (!aktif) haptics.selection()
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: aktif }}
            accessibilityLabel={
              rozet ? `${item.label}, ${rozet} yeni` : item.label
            }
            style={({ pressed }) => [
              styles.tab,
              aktif && styles.tabActive,
              pressed && styles.pressed,
            ]}
          >
            <Text
              variant="label"
              color={aktif ? colors.accentFg : colors.textSecondary}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={styles.tabLabel}
            >
              {item.label}
            </Text>

            {rozet ? (
              <View style={[styles.badge, aktif && styles.badgeOnActive]}>
                <Text
                  variant="eyebrow"
                  color={aktif ? colors.accent : colors.accentFg}
                  style={styles.badgeText}
                >
                  {rozet > BADGE_MAX ? `${BADGE_MAX}+` : String(rozet)}
                </Text>
              </View>
            ) : null}
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: space[1],
    padding: space[1],
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tab: {
    // `flex: 1` → sabit genişlik yok, şerit taşmaz.
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1],
    minHeight: sizing.touchTarget,
    borderRadius: radius.sm,
    paddingHorizontal: space[2],
  },
  tabActive: { backgroundColor: colors.accent },
  tabLabel: { flexShrink: 1 },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  /** Aktif sekmede zemin zaten accent — rozet ters kontrastla okunur kalır. */
  badgeOnActive: { backgroundColor: colors.accentFg },
  badgeText: { fontSize: fontSize.xs, fontWeight: '700', letterSpacing: 0 },
  pressed: { opacity: 0.72 },
})
