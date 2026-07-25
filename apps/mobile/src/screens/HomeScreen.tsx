import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Card, EmptyState, Loading, Screen, Text } from '@/components/ui'
import { useJourneyYears, useMyProfile } from '@/lib/queries'
import { colors, space } from '@/theme/tokens'

/**
 * Ana Sayfa (M5) — kişisel özet: selamlama + bu yılın öne çıkanı + toplam.
 * Bento grid (design.md §2, %20). Mobilin ilk açılış ekranı — hızlı, cache'li.
 */
export function HomeScreen() {
  const years = useJourneyYears()
  const profile = useMyProfile()
  const nf = new Intl.NumberFormat('tr-TR')

  if (years.isLoading) return <Screen><Loading /></Screen>
  if (years.isError) {
    return <Screen><EmptyState title="Yüklenemedi" body="Bağlantını kontrol et." /></Screen>
  }

  const data = years.data ?? []
  const latest = [...data].sort((a, b) => b.year - a.year)[0]
  const name = profile.data?.display_name ?? profile.data?.username ?? 'Dinleyici'

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="label" color={colors.textTertiary}>MERHABA</Text>
        <Text variant="display" style={{ fontSize: 34, marginTop: space[1] }}>{name}</Text>

        {!latest ? (
          <View style={{ marginTop: space[8] }}>
            <EmptyState
              title="Müzik kimliğin hazırlanıyor"
              body="Dinleme verin işlendikçe özetin burada belirir."
            />
          </View>
        ) : (
          <>
            {/* Bu yılın kimliği — büyük kart (önem = büyük, §bento) */}
            <Card style={styles.heroCard}>
              <Text variant="label" color={colors.textTertiary}>{latest.year} · BU YILKİ SEN</Text>
              <Text variant="title" color={colors.accent} style={{ marginTop: space[2], fontSize: 26 }}>
                {latest.genre_label || 'Tür belirleniyor'}
              </Text>
              <Text variant="body" color={colors.textSecondary} style={{ marginTop: space[3] }}>
                {nf.format(Number(latest.play_count))} çalma · {nf.format(Number(latest.artist_count))} sanatçı ·
                {' '}%{Math.round(Number(latest.discovery_rate) * 100)} keşif
              </Text>
            </Card>

            {/* İkincil metrikler */}
            <View style={styles.row}>
              <Card style={styles.smallCard}>
                <Text variant="title" style={{ fontSize: 24 }}>
                  {nf.format(Math.round(Number(latest.total_minutes) / 60))}
                </Text>
                <Text variant="label" color={colors.textTertiary}>SAAT</Text>
              </Card>
              <Card style={styles.smallCard}>
                <Text variant="title" style={{ fontSize: 24 }}>
                  {nf.format(Number(latest.new_artist_count))}
                </Text>
                <Text variant="label" color={colors.textTertiary}>YENİ SANATÇI</Text>
              </Card>
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { padding: space[5], paddingBottom: space[10] },
  heroCard: { marginTop: space[6] },
  row: { flexDirection: 'row', gap: space[3], marginTop: space[3] },
  smallCard: { flex: 1, gap: space[1] },
})
