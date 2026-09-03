import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text as RNText, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { FontAwesome, Ionicons } from '@expo/vector-icons'
import { usePressPhysics } from '@/components/ui/use-press-physics'
import { haptics } from '@/theme/physics'
import { fontSize, radius, sizing, space } from '@/theme/tokens'
import type { AuthProviderId } from '@/lib/auth'

/**
 * Sağlayıcı giriş düğmesi (mobil) — FAZ KİMLİK-V2.1, 2026-08-14.
 *
 * ─── Neden ayrı bir bileşen, ortak `Button` değil ───────────────────────
 * Ortak `Button` yalnız `Ionicons` adı alıyor ve rengi temadan çekiyor.
 * Marka düğmesinin iki şartı onunla karşılanamıyor:
 *  1. Zemin markanın kendi rengi (beyaz/yeşil/siyah) — tema rengi değil.
 *  2. Logo markanın kendi biçimi — tek bir ikon setinde üçü birden yok.
 * `Button`'a marka varyantı eklemek onu üründeki her düğme için
 * kirletirdi; ayrı bileşen sınırı temiz tutuyor.
 *
 * ─── Web ile aynı sözleşme ──────────────────────────────────────────────
 * Efendim'in şartı (2026-08-14): üç düğme **birebir aynı** boyutta, aynı
 * hover/basma davranışında, aynı logo ölçüsünde — hem web hem mobilde.
 * Bu yüzden ölçüler tek yerde (`styles.button` + `ICON_SIZE`), markaya
 * özel olan YALNIZ renktir (`BRAND`).
 *
 * ⚠ `apple-design` §13.2 (Harmony): haptik `onPressIn`'de tetiklenir,
 * `onPress`te değil — görsel geri bildirimle aynı anda olmalı.
 */

/** Üç düğmede de AYNI — Efendim'in şartı. */
const ICON_SIZE = 20

/*
 * ⚠ `pressedBg` YOK — bilinçli. Basma geri bildirimi `usePressPhysics`
 * ölçeğinden geliyor (projedeki tek dokunma dili, mobil-design.md §11.2).
 * Ayrıca bir zemin rengi değiştirmek aynı olayı iki farklı dille anlatır
 * ve markaya göre farklı hissettirirdi.
 */
interface Brand {
  bg: string
  fg: string
  border: string
}

/**
 * Marka renkleri — hardcoded hex, bilinçli.
 *
 * ⚠ Token kullanılmıyor çünkü bunlar Rosso'nun renkleri DEĞİL, üçüncü
 * tarafın marka renkleri. Palet değişse bile Google'ın beyazı beyaz,
 * Spotify'ın yeşili `#1DB954` kalmalı. `tokens.ts`'e taşımak onları
 * "bizim palet" gibi gösterip ileride yanlışlıkla değiştirilmelerine
 * yol açardı.
 */
const BRAND: Record<AuthProviderId, Brand> = {
  google: { bg: '#FFFFFF', fg: '#1F1F1F', border: '#DADCE0' },
  /*
   * 🔴 Spotify metni BEYAZ DEĞİL — ölçüldü (2026-08-14, WCAG): beyaz
   * metin `#1DB954` üstünde yalnız **2,59:1**, AA eşiği 4,5. Marka
   * siyahı `#191414` ise **7,05:1**. Web tarafıyla aynı düzeltme.
   */
  spotify: { bg: '#1DB954', fg: '#191414', border: '#1DB954' },
  apple: { bg: '#000000', fg: '#FFFFFF', border: 'rgba(255,255,255,0.22)' },
}

/**
 * Marka logosu.
 *
 * ⚠ Google logosu mobilde **tek renk** (siyah), webde ise dört renkli.
 * Sebep: dört renkli logo bir SVG gerektiriyor, `react-native-svg` ise
 * projede kurulu DEĞİL. Bağımlılık eklemek Efendim'in onayına tabi
 * olduğu için (project rules §1.6) şimdilik `@expo/vector-icons` içindeki
 * tek renkli glif kullanıldı. Beyaz zeminde siyah Google logosu Google'ın
 * kılavuzunda da geçerli bir kullanımdır — eksik değil, sade varyant.
 */
function ProviderLogo({ id, color }: { id: AuthProviderId; color: string }) {
  // Spotify Ionicons'ta YOK (ölçüldü) — FontAwesome'da var.
  if (id === 'spotify') {
    return <FontAwesome name="spotify" size={ICON_SIZE} color={color} />
  }
  return (
    <Ionicons
      name={id === 'google' ? 'logo-google' : 'logo-apple'}
      size={ICON_SIZE}
      color={color}
    />
  )
}

export function ProviderButton({
  id,
  label,
  onPress,
  loading,
  ready = true,
}: {
  id: AuthProviderId
  label: string
  onPress: () => void
  loading?: boolean
  /**
   * Arkasında çalışan bir sağlayıcı var mı? `false` iken düğme görünür
   * ama pasif — Apple hesabı yokken Apple düğmesinin durumu (2026-08-14).
   */
  ready?: boolean
}) {
  const brand = BRAND[id]
  const bas = usePressPhysics('control')
  const pasif = Boolean(loading || !ready)

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        if (pasif) return
        haptics.tap()
        bas.handlers.onPressIn()
      }}
      onPressOut={bas.handlers.onPressOut}
      disabled={pasif}
      accessibilityRole="button"
      accessibilityLabel={ready ? `${label} ile devam et` : `${label} sign-in coming soon`}
      accessibilityState={{ disabled: pasif, busy: Boolean(loading) }}
    >
      <Animated.View
        style={[
          styles.button,
          { backgroundColor: brand.bg, borderColor: brand.border },
          !ready && styles.disabled,
          bas.style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={brand.fg} />
        ) : (
          <>
            <ProviderLogo id={id} color={brand.fg} />
            <RNText style={[styles.label, { color: brand.fg }]} numberOfLines={1}>
              {label} ile devam et
            </RNText>
            {!ready ? (
              <View style={styles.soonWrap}>
                <RNText style={[styles.soon, { color: brand.fg }]}>YAKINDA</RNText>
              </View>
            ) : null}
          </>
        )}
      </Animated.View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  /* Ölçüler üç markada da AYNI — marka sınıfı yalnız renk verir. */
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
    // §6.2: dokunma hedefi ≥44pt; `Button` ile aynı yükseklik.
    minHeight: sizing.buttonHeight,
    paddingHorizontal: space[4],
    borderRadius: radius.md,
    borderWidth: 1,
  },
  label: {
    fontSize: fontSize.base,
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.55,
  },
  soonWrap: {
    position: 'absolute',
    right: space[3],
  },
  soon: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
    opacity: 0.75,
  },
})
