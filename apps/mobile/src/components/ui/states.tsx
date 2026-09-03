/**
 * Durum bileşenleri: skeleton · boş · hata · hazırlanıyor · yükleniyor (§8).
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07). Çağıranlar
 * `@/components/ui` barrel'ından çeker — import yolları değişmedi.
 * Kurallar: `docs/design/katmanlar/mobil-design.md`.
 */

import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Animated, Easing, StyleSheet, View, type ViewStyle } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, motion, radius, space } from '@/theme/tokens'
import { Button } from './controls'
import { Card } from './card'
import { Text } from './text'
import { useReduceMotion } from './motion'
import { sharedStyles as styles } from './shared-styles'

/**
 * Skeleton — §10: "Skeleton, gerçek içeriğin iskeletini taklit etmeli
 * (spinner değil)."
 *
 * Nabız animasyonu YALNIZ `opacity` üzerinden ve `useNativeDriver: true` ile
 * çalışır (§8). Reduce-motion açıksa animasyon hiç başlamaz — sabit yüzey kalır.
 */
export function Skeleton({
  width,
  height = 16,
  radius: r = radius.sm,
  style,
}: {
  width?: number | `${number}%`
  height?: number
  radius?: number
  style?: ViewStyle
}) {
  const reduceMotion = useReduceMotion()
  /**
   * `useState` başlatıcısı — `useRef(new Animated.Value(…)).current` kalıbı
   * her render'da yeni bir `Animated.Value` NESNESİ kurar (ref onu atsa da
   * kurulum maliyeti ödenir) ve ref'e render sırasında erişmek React'in
   * kurallarını çiğner. `useState` başlatıcısı yalnız ilk render'da çalışır.
   */
  const [pulse] = useState(() => new Animated.Value(0.4))

  useEffect(() => {
    if (reduceMotion) {
      pulse.setValue(0.5)
      return
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.75,
          duration: 700,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.4,
          duration: 700,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [pulse, reduceMotion])

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        /* FAZ GÖRÜNMEYEN-KAHRAMANLAR (2026-08-13): iskelet `--elev-1`
           basamağında — kart (`elev2`) bir üstte. Yükleniyor olan şey
           henüz "gelmemiş" bir yüzeydir, gelince bir basamak yükselir.
           Web `skeleton.module.css` ile aynı karar. */
        { width: width ?? '100%', height, borderRadius: r, backgroundColor: colors.elev1, opacity: pulse },
        style,
      ]}
    />
  )
}

/** Kart iskeleti — yükleme hâlinde gerçek kartın yerini tutar. */
export function SkeletonCard({ lines = 3, height }: { lines?: number; height?: number }) {
  return (
    <Card style={StyleSheet.flatten([styles.skeletonCard, height ? { height } : null])}>
      <Skeleton width="40%" height={12} />
      <Skeleton width="72%" height={24} style={{ marginTop: space[3] }} />
      {Array.from({ length: Math.max(0, lines - 2) }).map((_, i) => (
        <Skeleton key={i} width={i % 2 === 0 ? '90%' : '64%'} height={12} style={{ marginTop: space[2] }} />
      ))}
    </Card>
  )
}

/** Liste iskeleti — satır ritmini taklit eder. */
export function SkeletonList({ rows = 6 }: { rows?: number }) {
  return (
    <View>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={styles.skeletonRow}>
          <Skeleton width={44} height={44} radius={radius.sm} />
          <View style={{ flex: 1, marginLeft: space[3] }}>
            <Skeleton width="62%" height={14} />
            <Skeleton width="38%" height={11} style={{ marginTop: space[2] }} />
          </View>
        </View>
      ))}
    </View>
  )
}

/**
 * Boş/hata durumu (§10). `tone` hata ise ikon `error` rengini alır —
 * §3.1: "Hata/uyarı accent DEĞİLDİR."
 */
export function EmptyState({
  title,
  body,
  icon = 'musical-notes-outline',
  tone = 'empty',
  action,
  onAction,
}: {
  title: string
  body?: string
  icon?: React.ComponentProps<typeof Ionicons>['name']
  tone?: 'empty' | 'error'
  action?: string
  onAction?: () => void
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons
          name={tone === 'error' ? 'alert-circle-outline' : icon}
          size={30}
          color={tone === 'error' ? colors.error : colors.textTertiary}
        />
      </View>
      <Text variant="heading" style={{ textAlign: 'center', marginTop: space[4] }}>
        {title}
      </Text>
      {body ? (
        <Text
          variant="body"
          color={colors.textSecondary}
          style={{ textAlign: 'center', marginTop: space[2], maxWidth: 320 }}
        >
          {body}
        </Text>
      ) : null}
      {action && onAction ? (
        <Button label={action} onPress={onAction} variant="ghost" style={{ marginTop: space[5] }} />
      ) : null}
    </View>
  )
}

/**
 * "Paket hazırlanıyor" durumu — §12.4-A: paket yoksa canlı hesaba DÜŞÜLMEZ,
 * ekran bunu söyler. (Ders: 3,6 saniyelik sorguyu yedek yol diye tutmak,
 * düzeltilen yavaşlığı en kötü anda geri getirir.)
 */
export function PreparingState({ what }: { what: string }) {
  return (
    <EmptyState
      icon="hourglass-outline"
      title={`${what} is being prepared`}
      body="This will appear as your listening data is processed. It can take a few hours."
    />
  )
}

/** Yükleniyor — yalnız tam ekran geçişlerde; liste/kartta Skeleton tercih edilir. */
export function Loading() {
  return (
    <View style={styles.empty} accessibilityRole="progressbar" accessibilityLabel="Loading">
      <ActivityIndicator color={colors.accent} size="large" />
    </View>
  )
}
