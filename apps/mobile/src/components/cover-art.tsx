import React, { useState } from 'react'
import { ImageStyle, StyleSheet, View, ViewStyle } from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Text } from '@/components/ui'
import { coverFallback } from '@/lib/cover-fallback'
import { useImageResolver } from '@/lib/image-resolver'
import { colors, radius as radiusToken } from '@/theme/tokens'

/**
 * Kapak görseli — dashboard-design.md §3.7 karşılığı.
 *
 * "Kapağı olmayan içerik boş gri kutu bırakılmaz." URL yoksa (ya da yükleme
 * başarısızsa) şarkı adı + sanatçıdan türetilen deterministik gradyan çizilir:
 * aynı şarkı her zaman aynı kapağı alır.
 *
 * ⚠ Yükleme HATASI da fallback'e düşer. Kapak URL'i olup da 404 dönen kayıtlar
 * var (katalog görselleri zamanla ölüyor); yalnız `url == null` kontrolü bunu
 * kaçırır ve kullanıcı boş kutu görür.
 *
 * expo-image seçildi: disk/bellek önbelleği yerleşik (mobil §10 "görüntülenmiş
 * içerik offline erişilebilir olmalı") ve `recyclingKey` ile liste geri
 * dönüşümünde yanlış görsel gösterme sorununu çözer.
 */
/**
 * ⚡ `React.memo` — liste satırlarında ZORUNLU (mobil-design.md §13 · M5).
 *
 * 🔴 Ölçüldü (2026-08-10): bu bileşen `FlatList` satırlarının içinde
 *    kullanılıyordu ama memo'suzdu. Sonuç: liste her kaydırma frame'inde
 *    görünür TÜM satırları yeniden çiziyordu — 142 listelik ya da 2.686
 *    beğenilik ekranlarda kaydırma takılır.
 *
 * ⚠ Memo'nun işe yaraması prop'ların **stabil** olmasına bağlı; çağıran
 *   taraf inline nesne/fonksiyon veriyorsa memo hiç tutmaz.
 */
export const CoverArt = React.memo(function CoverArt({
  url,
  title,
  subtitle,
  trackId,
  isArtistCard,
  size = 48,
  radius = radiusToken.sm,
  showInitial = false,
  style,
}: {
  url?: string | null
  title: string
  subtitle?: string | null
  trackId?: string
  isArtistCard?: boolean
  showInitial?: boolean
  size?: number
  radius?: number
  /**
   * Kap stili. `Image` ve `View` stil tipleri RN'de ayrıdır (`overflow: scroll`
   * `ImageStyle`'da yok) — ikisinin KESİŞİMİNİ kabul ediyoruz ki hem fallback
   * `View`'ünde hem gerçek `Image`'da aynı prop güvenle geçsin.
   */
  style?: ViewStyle & ImageStyle
}) {
  const [failed, setFailed] = useState(false)
  const artistNameToResolve = isArtistCard ? title : subtitle
  const { resolvedUrl } = useImageResolver(
    !url ? trackId : undefined,
    !url ? (artistNameToResolve ?? undefined) : undefined,
    isArtistCard
  )

  const finalUrl = url || resolvedUrl
  const fallback = coverFallback(title, subtitle ?? '')
  const showFallback = !finalUrl || failed

  const box = { width: size, height: size, borderRadius: radius }

  if (showFallback) {
    return (
      <View
        style={[styles.base, box, style]}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        <LinearGradient
          colors={fallback.colors}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {/* Sol üstten gelen zayıf parlaklık (§3.7 reçetesi) */}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.sheen]} />
        {showInitial ? (
          <Text
            variant="title"
            style={[styles.initial, { fontSize: Math.max(12, size * 0.38) }]}
            numberOfLines={1}
          >
            {fallback.initial}
          </Text>
        ) : null}
      </View>
    )
  }

  return (
    <Image
      source={{ uri: finalUrl }}
      style={[styles.base, box, style]}
      contentFit="cover"
      transition={140}
      // Liste geri dönüşümünde yanlış kapak gösterilmesini engeller.
      recyclingKey={finalUrl}
      cachePolicy="memory-disk"
      onError={() => setFailed(true)}
      /**
       * Kapak DEKORATİFtir: yanındaki metin (şarkı adı + sanatçı) zaten aynı
       * bilgiyi taşır. Ekran okuyucuya iki kez okutmak gürültü olur — bu
       * yüzden boş `alt` + `accessible={false}`.
       */
      alt=""
      accessible={false}
    />
  )
})

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surfaceHi,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheen: { backgroundColor: 'rgba(255,255,255,0.06)', opacity: 0.5 },
  /** Baş harf düşük opaklıkta — kapak yerine geçer, dikkat çalmaz (§3.7). */
  initial: { color: 'rgba(255,255,255,0.62)', fontWeight: '800' },
})
