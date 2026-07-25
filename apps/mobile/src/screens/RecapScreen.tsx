import React, { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Card, EmptyState, Loading, Screen, Text } from '@/components/ui'
import { useRecaps } from '@/lib/queries'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Recap (M3 — liste) — aylık/yıllık arşiv, segment toggle ile geçiş.
 * Story-deck ekranları (tam animasyon) sonraki fazda; V1 önce liste + giriş.
 */
export function RecapScreen() {
  const [period, setPeriod] = useState<'month' | 'year'>('year')
  const recaps = useRecaps(period)

  return (
    <Screen>
      {/* Segment toggle — Aylık / Yıllık */}
      <View style={styles.segment}>
        <SegmentButton label="Yıllık" active={period === 'year'} onPress={() => setPeriod('year')} />
        <SegmentButton label="Aylık" active={period === 'month'} onPress={() => setPeriod('month')} />
      </View>

      {recaps.isLoading ? (
        <Loading />
      ) : recaps.isError ? (
        <EmptyState title="Recap'ler yüklenemedi" body="Tekrar dene." />
      ) : (recaps.data ?? []).length === 0 ? (
        <EmptyState
          title={period === 'year' ? 'Henüz yıllık recap yok' : 'Henüz aylık recap yok'}
          body="Dinleme verin işlendikçe recap'lerin burada belirir."
        />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {(recaps.data ?? []).map((r) => (
            <Card key={r.id} style={styles.item}>
              <Text variant="title" style={{ fontSize: 22 }}>{r.period_label}</Text>
              <Text variant="mono" color={colors.textTertiary} style={{ marginTop: space[1] }}>
                {period === 'year' ? 'ANNUAL ARCHIVE' : 'MONTHLY ISSUE'}
              </Text>
            </Card>
          ))}
        </ScrollView>
      )}
    </Screen>
  )
}

function SegmentButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.segmentBtn, active && styles.segmentBtnActive]}
      accessibilityRole="button"
    >
      <Text variant="label" color={active ? colors.accentFg : colors.textSecondary}>
        {label}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  segment: {
    flexDirection: 'row',
    gap: space[2],
    padding: space[4],
  },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  content: { paddingHorizontal: space[5], paddingBottom: space[10], gap: space[3] },
  item: { gap: space[1] },
})
