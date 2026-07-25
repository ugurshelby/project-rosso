import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Button, Card, EmptyState, Loading, Screen, Text } from '@/components/ui'
import { useAuth } from '@/lib/auth'
import { useMyProfile, useJourneyYears } from '@/lib/queries'
import { colors, space } from '@/theme/tokens'

/**
 * Profil (M2) — kimlik başlığı + toplam istatistikler + çıkış.
 * Instagram profil mantığı (design.md §1): ad/kullanıcı adı üstte, altında sayılar.
 */
export function ProfileScreen() {
  const { signOut } = useAuth()
  const profile = useMyProfile()
  const years = useJourneyYears()

  if (profile.isLoading) return <Screen><Loading /></Screen>
  if (profile.isError) {
    return (
      <Screen>
        <EmptyState title="Profil yüklenemedi" body="Bağlantını kontrol edip tekrar dene." />
      </Screen>
    )
  }

  const p = profile.data
  const yearsData = years.data ?? []
  const totalPlays = yearsData.reduce((s, y) => s + Number(y.play_count), 0)
  const totalMinutes = yearsData.reduce((s, y) => s + Number(y.total_minutes), 0)
  const nf = new Intl.NumberFormat('tr-TR')

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Kimlik başlığı */}
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Text variant="title" color={colors.accent}>
              {(p?.display_name ?? p?.username ?? 'R').slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <Text variant="title">{p?.display_name ?? p?.username ?? 'Rosso Dinleyicisi'}</Text>
          {p?.username ? (
            <Text variant="mono" color={colors.textTertiary} style={{ marginTop: space[1] }}>
              @{p.username}
            </Text>
          ) : null}
          {p?.bio ? (
            <Text variant="body" color={colors.textSecondary} style={styles.bio}>
              {p.bio}
            </Text>
          ) : null}
        </View>

        {/* İstatistik kartları (Bento %20) */}
        <View style={styles.statRow}>
          <Card style={styles.statCard}>
            <Text variant="display" style={{ fontSize: 30 }}>{nf.format(totalPlays)}</Text>
            <Text variant="label">TOPLAM ÇALMA</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text variant="display" style={{ fontSize: 30 }}>{nf.format(Math.round(totalMinutes / 60))}</Text>
            <Text variant="label">SAAT DİNLEME</Text>
          </Card>
        </View>

        <View style={{ marginTop: space[6] }}>
          <Button label="Çıkış yap" variant="ghost" onPress={signOut} />
        </View>
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { padding: space[5], paddingBottom: space[10] },
  header: { alignItems: 'center', marginTop: space[4], marginBottom: space[8] },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[4],
  },
  bio: { textAlign: 'center', marginTop: space[3], paddingHorizontal: space[4] },
  statRow: { flexDirection: 'row', gap: space[3] },
  statCard: { flex: 1, alignItems: 'flex-start', gap: space[1] },
})
