import React, { useState } from 'react'
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import {
  EmptyState,
  FadeIn,
  PressableCard,
  Screen,
  SectionHeader,
  SegmentedControl,
  SkeletonCard,
  Text,
} from '@/components/ui'
import { useRecaps, type RecapRow } from '@/lib/queries'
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
 *
 * ⚠ FlatList kullanılır, `ScrollView` + `.map()` DEĞİL: aylık recap'ler her ay
 * bir satır ekler ve hiç silinmez — bugün 12 satır olan liste beş yıl sonra
 * 60'tır. Sınırsız büyüyen listeyi sanallaştırmadan çizmek, ekranın açılışını
 * yavaşlatır (mobil §1: Performans > … > Tasarım).
 */
export function RecapScreen({ navigation }: Props) {
  const [period, setPeriod] = useState<'month' | 'year'>('year')
  const recaps = useRecaps(period)
  const insets = useSafeAreaInsets()

  const list = recaps.data ?? []

  const header = (
    <View>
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

      {list.length > 0 && !recaps.isLoading ? (
        <SectionHeader title={period === 'year' ? 'Yıllık arşiv' : 'Aylık arşiv'} />
      ) : null}
    </View>
  )

  if (recaps.isLoading) {
    return (
      <Screen>
        <View style={styles.staticWrap}>
          {header}
          <View style={{ gap: space[3] }}>
            <SkeletonCard lines={2} height={96} />
            <SkeletonCard lines={2} height={96} />
            <SkeletonCard lines={2} height={96} />
          </View>
        </View>
      </Screen>
    )
  }

  if (recaps.isError) {
    return (
      <Screen>
        <View style={styles.staticWrap}>{header}</View>
        <EmptyState
          tone="error"
          title="Recap'ler yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
          onAction={() => void recaps.refetch()}
        />
      </Screen>
    )
  }

  return (
    <Screen>
      <FlatList
        data={list}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        contentContainerStyle={[styles.listContent, { paddingBottom: space[16] + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="albums-outline"
            title={period === 'year' ? 'Henüz yıllık recap yok' : 'Henüz aylık recap yok'}
            body="Bir dönem tamamlandığında recap'in burada belirir."
          />
        }
        renderItem={({ item, index }) => (
          <RecapItem
            recap={item}
            index={index}
            period={period}
            onPress={() => navigation.navigate('RecapStory', { periodLabel: item.period_label })}
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={recaps.isRefetching}
            onRefresh={() => void recaps.refetch()}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
      />
    </Screen>
  )
}

/**
 * `React.memo`: FlatList satırı, üst bileşen her yeniden çizildiğinde
 * (segment değişimi, refetch) gereksiz yere yeniden render olmasın.
 */
const RecapItem = React.memo(function RecapItem({
  recap,
  index,
  period,
  onPress,
}: {
  recap: RecapRow
  index: number
  period: 'month' | 'year'
  onPress: () => void
}) {
  return (
    // Kademeli giriş yalnız ilk ekranda görünen satırlarda anlamlı; aşağıdaki
    // satırlarda gecikme, kaydırırken "geç beliren kart" hissi yaratır.
    <FadeIn delay={index < 6 ? index * 30 : 0}>
      <PressableCard
        style={styles.item}
        onPress={onPress}
        accessibilityLabel={`${formatPeriodLabel(recap.period_label)} recap'ini aç`}
      >
        <View style={styles.itemRow}>
          <View style={{ flex: 1 }}>
            <Text variant="heading" numberOfLines={1}>
              {formatPeriodLabel(recap.period_label)}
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
  )
})

const styles = StyleSheet.create({
  title: { marginTop: space[1] },
  subtitle: { marginTop: space[2] },
  segmentWrap: { marginTop: space[6], marginBottom: space[6] },
  staticWrap: { paddingHorizontal: space[5], paddingTop: space[4] },
  listContent: { paddingHorizontal: space[5], paddingTop: space[4] },
  item: { marginBottom: space[3] },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 44 },
})
