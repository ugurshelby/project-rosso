/**
 * Katalog satırı — şarkı · sanatçı · albüm için TIKLANABİLİR liste öğesi.
 *
 * 🔴 NEDEN VAR: 2026-08-07 derin okumasında ölçüldü —
 *    `HistoryScreen` **0 onPress**, `PlaylistDetailScreen` **0 onPress**.
 *    Yani mobilde hiçbir şarkıya/sanatçıya dokunulamıyordu; web'de detay
 *    sayfaları var. Efendim: *"app'te hiçbir şekilde açılmıyor."*
 *
 *    Bu bileşen o boşluğu **yapısal** kapatır: `onPress` opsiyonel DEĞİL —
 *    satır bir şeye gitmiyorsa `CatalogRowStatic` kullanılır ve bu bilinçli
 *    bir karar olur, unutulmuş bir eksik değil.
 *
 * mobil-design.md:
 *   §6.2  min 56px yükseklik · ≥44pt dokunma
 *   §4    sıra numarası ve istatistik accent ALMAZ
 *   §12   liste içinde blur YASAK — düz yüzey
 *   §13   `React.memo` ile sarılı; FlatList satırı olarak kullanılır
 */

import React from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, radius, sizing, space } from '@/theme/tokens'
import { CoverArt } from '@/components/cover-art'
import { RowPressable, Text } from '@/components/ui'

export interface CatalogRowProps {
  /** Sıra numarası (1'den) — verilmezse çizilmez. */
  index?: number
  title: string
  subtitle?: string | null
  trackId?: string
  /** Kapak URL'i; yoksa deterministik gradyan (CoverArt halleder). */
  imageUrl?: string | null
  /** Sağdaki değer — "249" gibi. */
  value?: string
  /** Değerin altındaki birim — "çalma" gibi. */
  valueHint?: string
  /** Sanatçı satırlarında yuvarlak kapak. */
  round?: boolean
  style?: ViewStyle
}

function Govde({
  index,
  title,
  subtitle,
  trackId,
  imageUrl,
  value,
  valueHint,
  round,
  tiklanabilir,
}: CatalogRowProps & { tiklanabilir: boolean }) {
  return (
    <View style={styles.row}>
      {typeof index === 'number' ? (
        // §4: sıra numarası accent ALMAZ — o bir istatistik, durum değil.
        <Text variant="num" color={colors.textTertiary} style={styles.index}>
          {index}
        </Text>
      ) : null}

      <CoverArt
        url={imageUrl}
        title={title}
        subtitle={subtitle}
        trackId={trackId}
        size={44}
        radius={round ? radius.full : radius.sm}
      />

      <View style={styles.body}>
        <Text variant="body" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="label" color={colors.textTertiary} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {value ? (
        <View style={styles.value}>
          <Text variant="num" style={styles.valueText}>
            {value}
          </Text>
          {valueHint ? (
            <Text variant="eyebrow" numberOfLines={1}>
              {valueHint}
            </Text>
          ) : null}
        </View>
      ) : null}

      {tiklanabilir ? (
        <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
      ) : null}
    </View>
  )
}

/**
 * Detaya giden satır. `onPress` ZORUNLU — B2'nin tekrar etmemesi için.
 */
export const CatalogRow = React.memo(function CatalogRow({
  onPress,
  style,
  ...rest
}: CatalogRowProps & { onPress: () => void }) {
  /*
   * 🔴 K2 (2026-08-14): eskiden `pressed && { opacity: 0.72 }` — satır
   *    dokunulunca SOLUYORDU ("pasifleşti" mesajı). Artık `RowPressable`
   *    ile zemin aydınlanıyor; gerekçe orada belgeli. Dördüncü bir dokunma
   *    dili yazmamak için ortak bileşen kullanılıyor (§19.5).
   */
  return (
    <View style={style}>
      <RowPressable
        onPress={onPress}
        accessibilityLabel={rest.subtitle ? `${rest.title}, ${rest.subtitle}` : rest.title}
        accessibilityHint="Open details"
      >
        <Govde {...rest} tiklanabilir />
      </RowPressable>
    </View>
  )
})

/**
 * Tıklanamayan satır — detay sayfası olmayan içerik için.
 *
 * ⚠ Bunu kullanmak BİLİNÇLİ bir karardır: "bu satırın gideceği yer yok."
 *    Şarkı/sanatçı/albüm satırlarında `CatalogRow` kullanılır.
 */
export const CatalogRowStatic = React.memo(function CatalogRowStatic({
  style,
  ...rest
}: CatalogRowProps) {
  return (
    <View style={style}>
      <Govde {...rest} tiklanabilir={false} />
    </View>
  )
})

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: sizing.listRow,
    paddingVertical: space[2],
  },
  index: { fontSize: 14, width: 22, textAlign: 'right' },
  body: { flex: 1, minWidth: 0 },
  value: { alignItems: 'flex-end' },
  valueText: { fontSize: 14 },
})
