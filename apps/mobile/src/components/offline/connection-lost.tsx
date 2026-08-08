/**
 * Bağlantı kopuk paneli — Efendim'in 9.4/9.5 kararı.
 *
 * > *"Bir uyarı ikonu ile bağlantı kopuk yazısı olmalı."*
 * > *"Eğer sayfada bir tane bile online bağlı özellik varsa direkt
 * >  connection lost paneli çıkar."*
 *
 * ⚠ **İSTİSNA — mesajlar** (9.3 + Efendim onayı 2026-08-07):
 *    Mesaj geçmişi offline **okunur**, gönderme **pasif** görünür, bu panel
 *    ÇIKMAZ. `ConnectionLost` mesaj ekranında kullanılmaz; orada
 *    `OfflineNotice` (ince şerit) yeterlidir.
 *
 * mobil-design.md §10.3: tasarım *"veri yok"* değil ***"önbellekten"***
 * durumunu anlatır.
 */

import React from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, radius, space } from '@/theme/tokens'
import { Button, Card, Text } from '@/components/ui'

/**
 * Tam panel — sayfa dış kaynağa muhtaçsa içeriğin YERİNE geçer.
 */
export function ConnectionLost({
  what,
  onRetry,
  style,
}: {
  /** Ne gösterilemiyor — "Keşif önerileri" gibi. Boş bırakılabilir. */
  what?: string
  onRetry?: () => void
  style?: ViewStyle
}) {
  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.icon}>
        <Ionicons name="cloud-offline-outline" size={26} color={colors.textSecondary} />
      </View>

      <Text variant="heading" style={styles.title}>
        Bağlantı kopuk
      </Text>

      <Text variant="body" color={colors.textSecondary} style={styles.body}>
        {what
          ? `${what} için internet gerekiyor. Bağlanınca burası kendiliğinden dolacak.`
          : 'Bu bölüm internet gerektiriyor. Bağlanınca kendiliğinden yüklenecek.'}
      </Text>

      {onRetry ? (
        <Button label="Tekrar dene" onPress={onRetry} variant="ghost" style={styles.action} />
      ) : null}
    </View>
  )
}

/**
 * İnce şerit — içerik önbellekten gösterilebiliyorsa panel yerine bu çıkar.
 * Kullanıcı verinin taze olmadığını bilir ama ekranı kaybetmez.
 */
export function OfflineNotice({ style }: { style?: ViewStyle }) {
  return (
    <Card flat style={StyleSheet.flatten([styles.notice, style])}>
      <Ionicons name="cloud-offline-outline" size={15} color={colors.textTertiary} />
      <Text variant="label" color={colors.textTertiary} numberOfLines={1} style={styles.noticeText}>
        Çevrimdışısın — kayıtlı veriler gösteriliyor
      </Text>
    </Card>
  )
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space[10],
    paddingHorizontal: space[6],
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { marginTop: space[4] },
  body: { marginTop: space[2], textAlign: 'center' },
  action: { marginTop: space[5], alignSelf: 'stretch' },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingVertical: space[2],
    paddingHorizontal: space[3],
  },
  noticeText: { flex: 1, minWidth: 0 },
})
