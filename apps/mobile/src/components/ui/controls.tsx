/**
 * Buton · segmentli kontrol — §6.2: her dokunma hedefi ≥44pt.
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07). Çağıranlar
 * `@/components/ui` barrel'ından çeker — import yolları değişmedi.
 * Kurallar: `docs/design/katmanlar/mobil-design.md`.
 *
 * 🔴 K2 (2026-08-14) — FİZİK. Efendim: *"toggle'lar, butonlar… biraz dandik
 *    geliyor."* İkisi de statik stil takası yapıyordu: `pressed && styles.
 *    pressed`. Artık ikisi de `usePressPhysics` yayını ve `haptics`i
 *    kullanıyor — dokunulan yüzey iner, hızını taşıyarak geri gelir ve
 *    hareket her an kesilebilir (`apple-design` §1 · §3 · §13).
 */

import React from 'react'
import {
  ActivityIndicator,
  Animated,
  Pressable,
  Text as RNText,
  View,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, space } from '@/theme/tokens'
import { haptics, springs } from '@/theme/physics'
import { Text } from './text'
import { usePressPhysics } from './use-press-physics'
import { sharedStyles as styles } from './shared-styles'

/** Birincil buton — min 48px yükseklik, 44pt dokunma (§6). */
export function Button({
  label,
  onPress,
  loading,
  variant = 'primary',
  disabled,
  icon,
  style,
}: {
  label: string
  onPress: () => void
  loading?: boolean
  variant?: 'primary' | 'ghost' | 'danger'
  disabled?: boolean
  icon?: React.ComponentProps<typeof Ionicons>['name']
  style?: ViewStyle
}) {
  const isPrimary = variant === 'primary'
  const isDanger = variant === 'danger'
  const fg = isPrimary ? colors.accentFg : isDanger ? colors.error : colors.textPrimary
  const bas = usePressPhysics('control')
  const pasif = Boolean(disabled || loading)

  return (
    <Pressable
      onPress={onPress}
      /*
       * 🔴 HARMONY (`apple-design` §13.2): haptik BASMA anında tetiklenir,
       *    `onPress`te değil. `onPress` parmak kalkınca koşar; titreşim
       *    görsel geri bildirimin gerisinde kalır ve ikisi "aynı olay" gibi
       *    okunmaz.
       *
       * ⚠ Yıkıcı varyant daha ağır bir uyarı verir — dokunuşun kendisi
       *   "dikkat" demeli (§13.1 Causality: geri bildirimin karakteri
       *   eylemin karakterine uymalı).
       */
      onPressIn={() => {
        if (pasif) return
        if (isDanger) haptics.warning()
        else haptics.tap()
        bas.handlers.onPressIn()
      }}
      onPressOut={bas.handlers.onPressOut}
      disabled={pasif}
      accessibilityRole="button"
      accessibilityState={{ disabled: pasif, busy: Boolean(loading) }}
      style={({ pressed }) => [
        // Reduce-motion'da ölçek yok — opaklık geri bildirimi devralır (§14).
        bas.reduceMotion && pressed && styles.pressed,
      ]}
    >
      <Animated.View
        style={[
          styles.button,
          isPrimary ? styles.buttonPrimary : isDanger ? styles.buttonDanger : styles.buttonGhost,
          pasif && styles.buttonDisabled,
          bas.style,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={fg} />
        ) : (
          <>
            {icon ? <Ionicons name={icon} size={18} color={fg} style={{ marginRight: space[2] }} /> : null}
            <RNText style={[styles.buttonLabel, { color: fg }]}>{label}</RNText>
          </>
        )}
      </Animated.View>
    </Pressable>
  )
}

// ── Segmentli kontrol ──

/**
 * Segment toggle (Aylık/Yıllık, Şarkı/Sanatçı/Albüm…) — **tek kaynak**.
 *
 * §19.5 ortak bileşen sözleşmesi: Dönem · Şarkı/Sanatçı · Sıralama · Social
 * sekmeleri · History süzgeçleri **hepsi** buradan gelir. İkinci bir
 * implementasyon yazmak, zamanla birbirinden kopan iki dil üretir.
 *
 * §19.8 uygulaması:
 *  · Zeminden ayrışan kap (hafif glass + kenarlık) — düz dikdörtgen DEĞİL
 *  · Seçili öğede **yumuşak** vurgu + ince accent kenarlık — sert dolu blok değil
 *  · Etiketler `adjustsFontSizeToFit` (§19.6) — taşan/kesilen etiket yok
 *  · ≥44pt dokunma yüksekliği (§6.2)
 *
 * ⚠ Etiket ölçeklemesi neden şart: 3+ segmentte ("Tüm Zamanlar" gibi uzun
 *   etiketlerle) 360px genişlikte metin kesiliyordu. RN'de `Text`
 *   kendiliğinden küçülmez; `numberOfLines` tek başına kırpmayı ellipsis'e
 *   çevirir, o da §5'te yasak. **Önce küçült, sonra satır sınırla.**
 *
 * 🔴 K2 (2026-08-14) — **KAYAN PILL**. Eskiden seçili segmentin zemini
 *    anında takas ediliyordu: pill A'da söner, B'de belirirdi. iOS'ta o pill
 *    **kayar** — ve bu, seçimin nereden nereye gittiğini gösteren mekânsal
 *    bir ipucudur (`apple-design` §7 spatial consistency · §8 "hint in the
 *    direction"). Web tarafı bunu zaten `layoutId` ile yapıyor
 *    (`rosso-design-system.md` §6.3b); mobil geride kalmıştı.
 *
 *    Uygulama: tek bir `Animated.View` pill, segment genişliğine göre
 *    `translateX` ile taşınır. Genişlik `onLayout`'tan **ölçülür** —
 *    varsayılmaz, çünkü segment sayısı ve kap genişliği ekrana göre değişir.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label?: string
}) {
  const aktifIndex = Math.max(0, options.findIndex((o) => o.value === value))
  /* ⚠ `useState` — gerekçe `use-press-physics.ts` (`react-hooks/refs`). */
  const [kayma] = React.useState(() => new Animated.Value(aktifIndex))
  const [segmentGenislik, setSegmentGenislik] = React.useState(0)
  const reduceMotion = usePressPhysics('control').reduceMotion

  /*
   * Kap genişliğinden segment genişliği türetilir. `padding: 3` (raydaki
   * boşluk) düşülür — pill rayın İÇİNDE durmalı, kenarına taşmamalı.
   */
  const olc = (e: LayoutChangeEvent) => {
    const ic = e.nativeEvent.layout.width - RAY_PADDING * 2
    if (ic > 0 && options.length > 0) setSegmentGenislik(ic / options.length)
  }

  React.useEffect(() => {
    if (reduceMotion) {
      kayma.setValue(aktifIndex)
      return
    }
    /*
     * ⚠ `springs.move` (damping 1.0) — taşma YOK. Zıplayan bir segment
     *   göstergesi oyuncak gibi okunur; `apple-design` §4: bounce yalnız
     *   kullanıcının kendi momentumunu taşıyan hareketlerde meşru. Burada
     *   momentum yok, bir dokunuş var.
     */
    Animated.spring(kayma, { ...springs.move, toValue: aktifIndex }).start()
  }, [aktifIndex, kayma, reduceMotion])

  return (
    <View
      style={styles.segment}
      onLayout={olc}
      accessibilityRole="tablist"
      accessibilityLabel={label}
    >
      {/*
        Kayan pill — seçili segmentin zemini. Segmentlerin ALTINDA çizilir
        (RN'de önceki kardeş altta kalır) ki etiketler üstünde okunsun.
        ⚠ Genişlik ölçülene kadar çizilmez: 0 genişlikli bir pill, ilk
          karede rayın solunda ince bir çizgi olarak görünürdü.
      */}
      {segmentGenislik > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.segmentPill,
            {
              width: segmentGenislik,
              transform: [
                {
                  translateX: kayma.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, segmentGenislik],
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}

      {options.map((opt) => {
        const active = opt.value === value
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            /*
             * ① SEÇİM DEĞİŞTİ haptiği (`physics.ts` Utility kuralı) — ama
             *   yalnız GERÇEKTEN değiştiyse. Zaten seçili segmente basmak
             *   bir değişim değildir; titreşim vermek "bir şey oldu" yalanı
             *   söyler (§13.1 Causality).
             */
            onPressIn={() => {
              if (!active) haptics.selection()
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={opt.label}
            style={styles.segmentBtn}
          >
            <Text
              variant="label"
              color={active ? colors.textPrimary : colors.textSecondary}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
            >
              {opt.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

/** Ray iç boşluğu — `sharedStyles.segment.padding` ile AYNI olmalı. */
const RAY_PADDING = 3
