import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { colors, space } from '@/theme/tokens'
import { MOBILE_AUTH_PROVIDERS } from '@/lib/auth-providers'
import type { AuthProviderId } from '@/lib/auth'
import { ProviderButton } from './provider-button'

/**
 * Sağlayıcı düğmeleri öbeği (mobil) — KİMLİK-V2.1, 2026-08-14.
 *
 * Web'deki `ProviderButtons` bileşeninin aynısı: "Veya" ayracı + üç düğme.
 * Giriş VE kayıt ekranı ikisi de bunu kullanır.
 *
 * ⚠ 2026-08-14 denetiminde ölçüldü: kayıt ekranında (`RegisterScreen`)
 * sağlayıcı düğmeleri **hiç yoktu** — yalnız girişte vardı. Web'de her iki
 * sayfada da var. Mobil anayasa §0: *"Mobilde bir section eksikse bu bir
 * tasarım kararı değil, EKSİK İŞTİR."* Ortak bileşen aynı hatanın tekrar
 * oluşmasını engelliyor.
 */

/** "Veya" ayracı — iki yanında ince çizgi. */
export function ProviderDivider() {
  if (MOBILE_AUTH_PROVIDERS.length === 0) return null

  return (
    <View style={styles.divider}>
      <View style={styles.line} />
      <Text variant="label" color={colors.textTertiary} style={styles.dividerLabel}>
        VEYA
      </Text>
      <View style={styles.line} />
    </View>
  )
}

export function ProviderList({
  loadingId,
  onPress,
}: {
  /** Hangi düğme bekliyor — yalnız o spinner gösterir. */
  loadingId: AuthProviderId | null
  onPress: (id: AuthProviderId) => void
}) {
  if (MOBILE_AUTH_PROVIDERS.length === 0) return null

  return (
    <View style={styles.list}>
      {MOBILE_AUTH_PROVIDERS.map((p) => (
        <ProviderButton
          key={p.id}
          id={p.id}
          label={p.label}
          ready={p.ready}
          loading={loadingId === p.id}
          onPress={() => onPress(p.id)}
        />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    marginVertical: space[4],
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerLabel: {
    letterSpacing: 1.5,
  },
  list: { gap: space[3] },
})
