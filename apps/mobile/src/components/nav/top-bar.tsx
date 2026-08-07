/**
 * Üst şerit — bildirim · ayarlar · avatar (Efendim kararı, 2026-08-07).
 *
 * > *"Mobilde de üst şeritte olacak profil: bildirim + ayarlar + avatar
 * >  üçlüsü. İkon yerine de kullanıcının profil fotoğrafı tabanlı bir
 * >  avatar olacak."*
 *
 * mobil-design.md §2.2: üst köşe = **ikincil/nadir** eylem bölgesi (Fitts).
 * Birincil eylem asla buraya konmaz — başparmak oraya zor ulaşır.
 *
 * §6.2: her üçü de ≥44pt dokunma hedefi.
 */

import React from 'react'
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, fontSize, radius, sizing, space } from '@/theme/tokens'
import { Text } from '@/components/ui'
import { UserAvatar } from '@/components/user-avatar'

/** Rozet üst sınırı — 100+ sayı ikonu taşırır. */
const BADGE_MAX = 99

export function TopBar({
  displayName,
  avatarUrl,
  unreadCount = 0,
  onNotifications,
  onSettings,
  onProfile,
  style,
}: {
  displayName: string
  avatarUrl?: string | null
  /** Okunmamış bildirim sayısı — 0 ise rozet çizilmez. */
  unreadCount?: number
  onNotifications: () => void
  onSettings: () => void
  onProfile: () => void
  style?: ViewStyle
}) {
  const rozet = unreadCount > 0

  return (
    <View style={[styles.bar, style]}>
      {/* Sol boşluk — ekranın kendi başlığı burada akar */}
      <View style={styles.spacer} />

      <Pressable
        onPress={onNotifications}
        accessibilityRole="button"
        accessibilityLabel={
          rozet ? `Bildirimler, ${unreadCount} yeni` : 'Bildirimler'
        }
        style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
      >
        <Ionicons name="notifications-outline" size={21} color={colors.textSecondary} />
        {rozet ? (
          <View style={styles.badge}>
            <Text variant="eyebrow" color={colors.accentFg} style={styles.badgeText}>
              {unreadCount > BADGE_MAX ? `${BADGE_MAX}+` : String(unreadCount)}
            </Text>
          </View>
        ) : null}
      </Pressable>

      <Pressable
        onPress={onSettings}
        accessibilityRole="button"
        accessibilityLabel="Ayarlar"
        style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
      >
        <Ionicons name="settings-outline" size={21} color={colors.textSecondary} />
      </Pressable>

      <Pressable
        onPress={onProfile}
        accessibilityRole="button"
        accessibilityLabel="Profilim"
        style={({ pressed }) => [styles.avatarBtn, pressed && styles.pressed]}
      >
        {/* İkon DEĞİL avatar — Efendim'in açık kararı */}
        <UserAvatar url={avatarUrl} name={displayName} size={30} />
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[2],
    minHeight: sizing.touchTarget,
  },
  spacer: { flex: 1 },
  iconBtn: {
    width: sizing.touchTarget,
    height: sizing.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  avatarBtn: {
    width: sizing.touchTarget,
    height: sizing.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    // Zeminden ayrışsın diye ince kenarlık — ikonun üstüne biniyor.
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
  badgeText: { fontSize: fontSize.xs, fontWeight: '700', letterSpacing: 0 },
  pressed: { opacity: 0.6 },
})
