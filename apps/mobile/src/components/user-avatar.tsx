/**
 * Kullanıcı avatarı — profil fotoğrafı tabanlı.
 *
 * Efendim'in kararı (2026-08-07): mobil üst şeritte ikon DEĞİL, **avatar**
 * duracak. Fotoğraf yoksa deterministik gradyan + baş harf.
 *
 * mobil-design.md:
 *   §4    baş harf DEKORATİFtir — accent ALMAZ (2026-08-04 müfettiş turunda
 *         yakalanmış bir hataydı, tekrar etmesin)
 *   §6.2  dokunulabilir kullanımda ≥44pt (kap tarafı sağlar)
 *   §13   `expo-image` disk önbelleği — offline'da avatar kaybolmaz
 */

import React, { useState } from 'react'
import { StyleSheet, View, type ImageStyle, type ViewStyle } from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { coverFallback } from '@/lib/cover-fallback'
import { colors, radius as radiusToken } from '@/theme/tokens'
import { Text } from '@/components/ui'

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
export const UserAvatar = React.memo(function UserAvatar({
  url,
  name,
  size = 40,
  style,
}: {
  /** İmzalı fotoğraf URL'i; yoksa/başarısızsa gradyan çizilir. */
  url?: string | null
  /** Görünen ad — baş harf ve gradyan tohumu buradan. */
  name: string
  size?: number
  /**
   * Kap stili. `Image` ve `View` stil tipleri RN'de ayrıdır (`overflow: scroll`
   * `ImageStyle`'da yok) — ikisinin KESİŞİMİ kabul edilir ki aynı prop hem
   * fallback `View`'ünde hem gerçek `Image`'da güvenle geçsin.
   * (Aynı desen `cover-art.tsx`'te de var.)
   */
  style?: ViewStyle & ImageStyle
}) {
  const [failed, setFailed] = useState(false)
  const goster = Boolean(url) && !failed

  const kutu = { width: size, height: size, borderRadius: radiusToken.full }
  // Baş harf + gradyan `coverFallback`'ten — kapaklarla AYNI mantık, aynı
  // deterministik sonuç (aynı ad hep aynı avatar). Türkçe büyütme orada.
  const fallback = coverFallback(name, '')

  if (goster) {
    return (
      <Image
        source={{ uri: url! }}
        style={[kutu, styles.border, style]}
        contentFit="cover"
        // Aynı kişi listede tekrar ederse yanlış görsel gösterilmesin.
        recyclingKey={url}
        cachePolicy="memory-disk"
        transition={120}
        onError={() => setFailed(true)}
        accessibilityIgnoresInvertColors
      />
    )
  }

  return (
    <View style={[kutu, styles.border, styles.center, style]}>
      <LinearGradient
        colors={fallback.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: radiusToken.full }]}
      />
      {/* §4: baş harf deterministik gradyan üstünde zarif ve okunaklı */}
      <Text
        variant="label"
        color={colors.textPrimary}
        style={{
          fontSize: Math.max(13, size * 0.42),
          fontWeight: '700',
          letterSpacing: 0.5,
        }}
      >
        {fallback.initial}
      </Text>
    </View>
  )
})

const styles = StyleSheet.create({
  border: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    overflow: 'hidden',
  },
  center: { alignItems: 'center', justifyContent: 'center' },
})
