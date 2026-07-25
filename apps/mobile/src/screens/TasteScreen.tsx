import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Card, EmptyState, Loading, Screen, Text } from '@/components/ui'
import { useJourneyYears } from '@/lib/queries'
import { colors, space } from '@/theme/tokens'

/**
 * Zevkin (M4) — yıl yıl müzik kimliği: baskın tür, keşif, hacim.
 * Spotify liste hiyerarşisi (design.md §1). Her yıl bir kart (Card-Based %50).
 */
export function TasteScreen() {
  const years = useJourneyYears()
  const nf = new Intl.NumberFormat('tr-TR')

  if (years.isLoading) return <Screen><Loading /></Screen>
  if (years.isError) {
    return <Screen><EmptyState title="Zevkin yüklenemedi" body="Tekrar dene." /></Screen>
  }

  const data = years.data ?? []
  if (data.length === 0) {
    return (
      <Screen>
        <EmptyState
          title="Henüz zevk verisi yok"
          body="Dinleme geçmişin işlendiğinde burada yıl yıl belirir."
        />
      </Screen>
    )
  }

  // Yeni → eski
  const sorted = [...data].sort((a, b) => b.year - a.year)

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        {sorted.map((y) => (
          <Card key={y.year} style={styles.card}>
            <View style={styles.cardHead}>
              <Text variant="title">{y.year}</Text>
              <Text variant="mono" color={colors.textTertiary}>
                {nf.format(Number(y.play_count))} çalma
              </Text>
            </View>
            <Text variant="body" color={colors.accent} style={{ marginTop: space[2], fontWeight: '700' }}>
              {y.genre_label || 'Tür belirleniyor'}
            </Text>
            <View style={styles.metrics}>
              <Metric label="KEŞİF" value={`%${Math.round(Number(y.discovery_rate) * 100)}`} />
              <Metric label="TÜR ÇEŞİDİ" value={nf.format(Number(y.genre_variety))} />
              <Metric label="SANATÇI" value={nf.format(Number(y.artist_count))} />
            </View>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text variant="body" style={{ fontWeight: '700' }}>{value}</Text>
      <Text variant="label" color={colors.textTertiary} style={{ fontSize: 12 }}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  content: { padding: space[5], paddingBottom: space[10], gap: space[3] },
  card: { gap: space[1] },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  metrics: { flexDirection: 'row', gap: space[6], marginTop: space[4] },
  metric: { gap: space[1] },
})
