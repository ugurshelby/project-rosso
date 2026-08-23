import React from 'react'
import { Animated, Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native'
import { CoverArt } from '@/components/cover-art'
import { Text } from './text'
import { usePressPhysics } from './use-press-physics'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Yatay carousel — web `public-profile-view`in mobil deseninin RN karşılığı.
 *
 * ## Neden taşınmadı, UYARLANDI
 * FAZ PROFİL-REDESIGN'ın mobil deseni webde CSS ile çözülmüş:
 * `overflow-x: auto` + `scroll-snap-type: x mandatory` + 104px sabit kart.
 * React Native'de `overflow-x` yok; karşılığı `ScrollView horizontal` +
 * `snapToInterval`. Ölçüler webden BİREBİR alındı ki iki platformda aynı
 * şeye bakıldığı hissedilsin (kart 104, kapak 88, boşluk 12).
 *
 * ## Neden carousel — dikey liste dururken
 * Profilde "en çok dinledikleri" dikey listeydi; 5 satır ekranın yarısını
 * yiyordu ve altındaki her şeyi aşağı itiyordu (web'in "Endless Stack
 * Problemi" diye adlandırdığı şey). Yatayda aynı 5 öğe tek satırda durur,
 * sayfa nefes alır.
 *
 * ⚠ Yatay scroll YASAĞI (`feedback_no_horizontal_scroll`) SAYFA için
 * geçerlidir — sayfanın kendisi yana kaymamalı. Kendi ekseninde kayan bir
 * şerit farklı bir şeydir: kullanıcı onu bilerek sürükler ve web tarafında
 * da aynı istisna açıkça yazılı ("yatay scroll YOK — tab içi carousel'ler
 * hariç, kendi eksenlerinde kayarlar").
 *
 * `snapToInterval` şart: serbest kaydırma kartı yarım bırakır, kullanıcı
 * kesilmiş bir kapağa bakar. Snap her durakta tam kart gösterir.
 */

/** Web ile aynı ölçüler — iki platform aynı şeye baksın. */
const KART_GENISLIK = 104
const KAPAK = 88
const ARALIK = space[3] // 12

export interface CarouselItem {
  /** Kararlı anahtar — id yoksa çağıran taraf başlık+index verir. */
  key: string
  title: string
  subtitle?: string | null
  imageUrl?: string | null
  /** 1'den başlayan sıra; verilirse "01, 02…" rozeti basılır. */
  rank?: number
  onPress?: () => void
}

export function Carousel({
  items,
  /** Ekranın yatay iç boşluğu — şerit kenardan taşsın diye negatife çevrilir. */
  edgePadding = space[4],
  style,
  accessibilityLabel,
}: {
  items: CarouselItem[]
  edgePadding?: number
  style?: ViewStyle
  accessibilityLabel?: string
}) {
  if (items.length === 0) return null

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      /*
       * Kart + aralık kadar duraklar. Web'deki `scroll-snap-align: start`
       * karşılığı; `decelerationRate="fast"` iOS'un uzun savrulmasını
       * keser, parmak kalkınca liste hemen yerine oturur.
       */
      snapToInterval={KART_GENISLIK + ARALIK}
      snapToAlignment="start"
      decelerationRate="fast"
      style={[{ marginHorizontal: -edgePadding }, style]}
      contentContainerStyle={{
        paddingHorizontal: edgePadding,
        gap: ARALIK,
      }}
      accessibilityLabel={accessibilityLabel}
    >
      {items.map((it) => (
        <CarouselCard key={it.key} item={it} />
      ))}
    </ScrollView>
  )
}

function CarouselCard({ item }: { item: CarouselItem }) {
  /* Basma fiziği tek kaynaktan (mobil-design.md §K2) — kendi versiyonu yazılmaz. */
  const { style: basmaStili, handlers } = usePressPhysics('card')

  const govde = (
    <>
      <CoverArt url={item.imageUrl} size={KAPAK} radius={radius.lg} title={item.title} />
      {item.rank != null ? (
        <Text variant="label" color={colors.textTertiary} style={styles.rank}>
          {String(item.rank).padStart(2, '0')}
        </Text>
      ) : null}
      <Text variant="body" numberOfLines={1} style={styles.name}>
        {item.title}
      </Text>
      {item.subtitle ? (
        <Text variant="label" color={colors.textTertiary} numberOfLines={1}>
          {item.subtitle}
        </Text>
      ) : null}
    </>
  )

  if (!item.onPress) {
    return (
      <View style={styles.card}>
        <View style={styles.kartIc}>{govde}</View>
      </View>
    )
  }

  return (
    <Pressable
      onPress={item.onPress}
      {...handlers}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel={item.subtitle ? `${item.title} — ${item.subtitle}` : item.title}
    >
      <Animated.View style={[styles.kartIc, basmaStili]}>{govde}</Animated.View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    width: KART_GENISLIK,
  },
  kartIc: {
    gap: space[2],
  },
  rank: {
    // Mono his — sıra bir VERİ, gezinme etiketi değil (mobil-design.md §4).
    fontVariant: ['tabular-nums'],
  },
  name: {
    // Kart dar; iki satıra taşarsa altındaki kartlarla hizası bozulur.
    marginTop: space[1] * -1,
  },
})
