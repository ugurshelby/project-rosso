import React, { useState } from 'react'
import { FlatList, Image, Pressable, StyleSheet, View } from 'react-native'
import { EmptyState, Loading, Screen, Text } from '@/components/ui'
import {
  useHistoryTop,
  type HistoryItem,
  type HistoryTab,
  type HistoryPeriod,
  type HistorySort,
} from '@/lib/queries'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Dinleme Geçmişi (mobil) — Ana Sayfa'dan push. Web /gecmis'in mobil karşılığı:
 * 3 sekme (Şarkı/Sanatçı/Albüm) × zaman aralığı × süre/çalma sıralaması.
 * design.md: 2 sütun ızgara (mobilde okunurluk), 1:1 kapak, native driver, 44pt.
 */

const TABS: { key: HistoryTab; label: string }[] = [
  { key: 'tracks', label: 'Şarkılar' },
  { key: 'artists', label: 'Sanatçılar' },
  { key: 'albums', label: 'Albümler' },
]
const PERIODS: { key: HistoryPeriod; label: string }[] = [
  { key: 'month', label: 'Aylık' },
  { key: 'year', label: 'Yıllık' },
  { key: 'alltime', label: 'Tümü' },
]

const nf = new Intl.NumberFormat('tr-TR')
function statLabel(item: HistoryItem, sort: HistorySort): string {
  return sort === 'count'
    ? `${nf.format(item.playCount)} çalma`
    : `${nf.format(Math.round(item.totalMs / 60000))} dk`
}
function initialOf(name: string): string {
  const t = name.trim()
  return t ? t[0].toLocaleUpperCase('tr') : '•'
}

export function HistoryScreen() {
  const [tab, setTab] = useState<HistoryTab>('tracks')
  const [period, setPeriod] = useState<HistoryPeriod>('month')
  const [sort, setSort] = useState<HistorySort>('time')

  const { data, isLoading, isError } = useHistoryTop(tab, period, sort)
  const items = data ?? []

  return (
    <Screen>
      {/* Sekmeler */}
      <View style={styles.tabs}>
        {TABS.map((t) => (
          <Pressable
            key={t.key}
            style={[styles.tab, tab === t.key && styles.tabActive]}
            onPress={() => setTab(t.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: tab === t.key }}
          >
            <Text variant="body" color={tab === t.key ? colors.textPrimary : colors.textTertiary}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Zaman aralığı + sıralama */}
      <View style={styles.controls}>
        <View style={styles.pillRow}>
          {PERIODS.map((p) => (
            <Pressable
              key={p.key}
              style={[styles.pill, period === p.key && styles.pillActive]}
              onPress={() => setPeriod(p.key)}
            >
              <Text variant="label" color={period === p.key ? colors.accentFg : colors.textSecondary}>
                {p.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          style={styles.sortBtn}
          onPress={() => setSort((s) => (s === 'time' ? 'count' : 'time'))}
          accessibilityRole="button"
          accessibilityLabel={sort === 'time' ? 'Süreye göre sıralı, çalma sayısına geç' : 'Çalma sayısına göre sıralı, süreye geç'}
        >
          <Text variant="label" color={colors.textSecondary}>
            {sort === 'time' ? 'Süre' : 'Çalma'}
          </Text>
        </Pressable>
      </View>

      {/* İçerik */}
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <EmptyState title="Yüklenemedi" body="Bağlantını kontrol et." />
      ) : items.length === 0 ? (
        <EmptyState title="Kayıt yok" body="Bu aralıkta dinleme bulunamadı." />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.key}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
          renderItem={({ item, index }) => (
            <View style={styles.cell}>
              <View style={[styles.cover, tab === 'artists' && styles.coverCircle]}>
                {item.imageUrl ? (
                  <Image source={{ uri: item.imageUrl }} style={styles.coverImg} />
                ) : (
                  <Text variant="title" color={colors.textTertiary} style={{ fontSize: 28 }}>
                    {initialOf(item.title)}
                  </Text>
                )}
                <View style={styles.rank}>
                  <Text variant="label" color={colors.textPrimary}>{index + 1}</Text>
                </View>
              </View>
              <Text variant="body" color={colors.textPrimary} numberOfLines={1} style={{ marginTop: space[2] }}>
                {item.title}
              </Text>
              {item.subtitle ? (
                <Text variant="label" color={colors.textSecondary} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              ) : null}
              <Text variant="label" color={colors.textTertiary}>{statLabel(item, sort)}</Text>
            </View>
          )}
        />
      )}
    </Screen>
  )
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    gap: space[5],
    paddingHorizontal: space[5],
    paddingBottom: space[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: { paddingVertical: space[2], minHeight: 44, justifyContent: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.accent, marginBottom: -1 },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[5],
    paddingVertical: space[3],
  },
  pillRow: { flexDirection: 'row', gap: space[2] },
  pill: {
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  sortBtn: {
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gridContent: { padding: space[5], paddingBottom: space[12] },
  gridRow: { gap: space[3] },
  cell: { flex: 1, marginBottom: space[5], minWidth: 0 },
  cover: {
    aspectRatio: 1,
    borderRadius: radius.md,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  coverCircle: { borderRadius: radius.full },
  coverImg: { width: '100%', height: '100%' },
  rank: {
    position: 'absolute',
    top: space[2],
    left: space[2],
    minWidth: 24,
    height: 24,
    paddingHorizontal: space[1],
    borderRadius: radius.full,
    backgroundColor: 'rgba(8,8,8,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
