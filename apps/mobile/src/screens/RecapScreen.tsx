import React, { useState } from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import {
  EmptyState,
  FadeIn,
  PressableCard,
  Screen,
  ScreenScroll,
  SectionHeader,
  SegmentedControl,
  SkeletonCard,
  Text,
} from '@/components/ui'
import { useRecaps } from '@/lib/queries'
import { formatPeriodLabel } from '@/lib/format'
import type { RecapStackParams } from '@/navigation/RecapNavigator'
import { colors, space } from '@/theme/tokens'

type Props = NativeStackScreenProps<RecapStackParams, 'RecapList'>

/**
 * Recap arşivi — web `/recap` (LİSTE sayfası) karşılığı.
 *
 * ⚠ Katman: `/recap` liste sayfası DASHBOARD katmanıdır (project rules §5.1:
 * "yalnız `/recap/[period]` + `/journey` anlatı katmanıdır"). Bu yüzden burada
 * Dashboard dili kullanılır; anlatı tipografisi (Bodoni/Archivo) girmez.
 * Anlatı dili bir sonraki ekranda (RecapStory) başlar.
 */
export function RecapScreen({ navigation }: Props) {
  const [period, setPeriod] = useState<'month' | 'year'>('year')
  const recaps = useRecaps(period)

  const list = recaps.data ?? []

  return (
    <Screen>
      <ScreenScroll
        refreshControl={
          <RefreshControl
            refreshing={recaps.isRefetching}
            onRefresh={() => void recaps.refetch()}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <FadeIn>
          <Text variant="eyebrow">Recaplerın</Text>
          <Text variant="display" style={styles.title}>
            Dinleme Özeti
          </Text>
          <Text variant="body" color={colors.textSecondary} style={styles.subtitle}>
            Her recap o dönemin müzikal bir fotoğrafı.
          </Text>
        </FadeIn>

        <View style={styles.segmentWrap}>
          <SegmentedControl
            label="Dönem türü"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'year', label: 'Yıllık' },
              { value: 'month', label: 'Aylık' },
            ]}
          />
        </View>

        {recaps.isLoading ? (
          <View style={{ gap: space[3] }}>
            <SkeletonCard lines={2} height={96} />
            <SkeletonCard lines={2} height={96} />
            <SkeletonCard lines={2} height={96} />
          </View>
        ) : recaps.isError ? (
          <EmptyState
            tone="error"
            title="Recap'ler yüklenemedi"
            body="Bağlantını kontrol edip tekrar dene."
            action="Tekrar dene"
            onAction={() => void recaps.refetch()}
          />
        ) : list.length === 0 ? (
          <EmptyState
            icon="albums-outline"
            title={period === 'year' ? 'Henüz yıllık recap yok' : 'Henüz aylık recap yok'}
            body="Bir dönem tamamlandığında recap'in burada belirir."
          />
        ) : (
          <>
            <SectionHeader title={period === 'year' ? 'Yıllık arşiv' : 'Aylık arşiv'} />
            {list.map((r, i) => (
              <FadeIn key={r.id} delay={i * 30}>
                <PressableCard
                  style={styles.item}
                  onPress={() => navigation.navigate('RecapStory', { periodLabel: r.period_label })}
                  accessibilityLabel={`${formatPeriodLabel(r.period_label)} recap'ini aç`}
                >
                  <View style={styles.itemRow}>
                    <View style={{ flex: 1 }}>
                      <Text variant="heading" numberOfLines={1}>
                        {formatPeriodLabel(r.period_label)}
                      </Text>
                      <Text variant="eyebrow" style={{ marginTop: space[1] }}>
                        {period === 'year' ? 'Yıllık özet' : 'Aylık özet'}
                      </Text>
                    </View>
                    {/* Ok accent ALMAZ (§3.1) */}
                    <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
                  </View>
                </PressableCard>
              </FadeIn>
            ))}
          </>
        )}
      </ScreenScroll>
    </Screen>
  )
}

const styles = StyleSheet.create({
  title: { marginTop: space[1] },
  subtitle: { marginTop: space[2] },
  segmentWrap: { marginTop: space[6], marginBottom: space[6] },
  item: { marginBottom: space[3] },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 44 },
})
