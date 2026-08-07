/**
 * 24 saat dinleme dağılımı — çubuk grafiği.
 *
 * Web karşılığı `src/components/charts/bar-chart.tsx` (recharts). RN'de
 * recharts YOK; saf `View` ile çizilir — bu hem daha hızlı hem bağımlılıksız.
 *
 * mobil-design.md:
 *   §4    `dataRamp` kullanılır; zirve saat **accent** alabilir — o "nerede
 *         olduğun" bilgisidir, istatistik süsü değil
 *   §11   yükseklik animasyonu YOK (layout animasyonu pahalı); statik yükseklik
 *   §6.2  dokunulabilir çubuk ≥44pt dokunma alanı (görsel çubuk ince kalır)
 *   §13   24 sabit öğe — `FlatList` gerekmez, sanallaştırma faydasız
 */

import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { colors, dataRamp, radius, space } from '@/theme/tokens'
import { Text } from '@/components/ui'
// Ölçekleme SAF mantıkta — Node'da test edilebilsin diye (§14 test kuralı).
import {
  barHeight,
  findPeakHour,
  hourLabel,
  rampIndex,
  type HourlyPoint,
} from '@/lib/chart-scale'

export type { HourlyPoint, HourlyPoint as HourlyDatum } from '@/lib/chart-scale'

/** Grafik yüksekliği — kart içinde nefes alacak kadar, ekranı yemeyecek kadar. */
const CHART_HEIGHT = 96
/** Çubuk görünür kalsın diye taban; 0 olan çubuk hiç çizilmez. */
const MIN_BAR_HEIGHT = 3

/**
 * 24 saatlik dağılım.
 *
 * @param data      24 elemanlı dizi beklenir; eksikse olanlar çizilir
 * @param onSelect  bir saate dokunulduğunda (isteğe bağlı — detay göstermek için)
 */
export function HourlyBarChart({
  data,
  selectedHour,
  onSelect,
}: {
  data: HourlyPoint[]
  selectedHour?: number | null
  onSelect?: (hour: number) => void
}) {
  if (data.length === 0) return null

  const max = data.reduce((m, d) => Math.max(m, d.play_count), 0)
  const peakHour = findPeakHour(data)

  return (
    <View>
      <View style={styles.chart} accessibilityRole="image" accessibilityLabel="Saatlik dinleme dağılımı">
        {data.map((d) => {
          const isPeak = d.hour === peakHour
          const isSelected = d.hour === selectedHour

          // Renk: zirve accent (§4 — "nerede olduğun"), gerisi dataRamp'ten
          // yoğunluğa göre. Böylece grafik tek renkten ibaret kalmaz ama
          // kategori renklerine de kaymaz.
          const renk = isPeak || isSelected
            ? colors.accent
            : dataRamp[rampIndex(d.play_count, max, dataRamp.length)]

          const yukseklik = barHeight(d.play_count, max, CHART_HEIGHT, MIN_BAR_HEIGHT)

          const bar = (
            <View
              style={[
                styles.bar,
                { height: yukseklik, backgroundColor: renk },
              ]}
            />
          )

          if (!onSelect) {
            return (
              <View key={d.hour} style={styles.barSlot}>
                {bar}
              </View>
            )
          }

          return (
            <Pressable
              key={d.hour}
              onPress={() => onSelect(d.hour)}
              accessibilityRole="button"
              accessibilityLabel={`${hourLabel(d.hour)} — ${d.play_count} dinleme`}
              accessibilityState={{ selected: isSelected }}
              // Görsel çubuk ince; dokunma alanı dikeyde tüm grafiği kaplar (§6.2)
              hitSlop={{ top: 8, bottom: 8, left: 2, right: 2 }}
              style={styles.barSlot}
            >
              {bar}
            </Pressable>
          )
        })}
      </View>

      {/* Saat ekseni — 4 çapa (00/06/12/18). 24 etiket sığmaz, taşar. */}
      <View style={styles.axis}>
        {[0, 6, 12, 18].map((h) => (
          <Text key={h} variant="eyebrow" style={styles.axisLabel}>
            {hourLabel(h)}
          </Text>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: CHART_HEIGHT,
    gap: 2,
  },
  barSlot: {
    flex: 1,
    justifyContent: 'flex-end',
    height: '100%',
  },
  bar: {
    width: '100%',
    borderRadius: radius.sm,
    minHeight: MIN_BAR_HEIGHT,
  },
  axis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: space[2],
  },
  axisLabel: {
    // Eksen etiketi dekoratif — accent almaz (§4)
    color: colors.textTertiary,
  },
})
