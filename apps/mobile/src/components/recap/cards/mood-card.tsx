import React, { useEffect, useMemo } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Text } from '@/components/ui'
import { RecapCardFrame } from '../recap-card-frame'
import { recapCardChrome } from '../recap-card-chrome'
import type { RecapMood } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { colors, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

/**
 * Kart 9 — Duygu spektrumu (web `mood-card` ile AYNI fikir).
 *
 * Efendim (2026-08-11): *"sinematik estetik ve anlamı veren bir tasarım."*
 *
 * Dört ayrı daire yerine tek dikey ışık sütunu: her duygu payı kadar yer
 * kaplar, yani oran yüzde okunmadan görülür. Baskın duygu hem sütunun en
 * geniş bandı hem kartın başlığıdır.
 *
 * 🚫 Progress bar yok · 🚫 yorum cümlesi yok (recap felsefe kararı).
 *
 * ⚠ RN'de `oklch()` DESTEKLENMEZ (web'den kopyalanamaz) — aynı renkler
 *   RGB karşılıklarıyla yazıldı. Web tarafı OKLCH, burası RGB; ikisi de
 *   aynı dört hue'yu gösterir.
 *
 * 🔴 KONTRAST ÖLÇÜLDÜ (2026-08-11) — ilk renk seti SINIFTA KALDI:
 *      COŞKU  amber parlak → beyaz metinle **2,15:1** (eşik 4,5:1)
 *      SEVGİ  3,50:1 · HÜZÜN 3,99:1 · ÖFKE 4,81:1
 *    Etiketler 11px, yani "büyük metin" muafiyeti de yok. Dördü birden
 *    yeniden hesaplandı: aynı hue, daha düşük lightness. Yeni ölçüm
 *    aşağıdaki yorumlarda; hepsi AA'yı geçiyor.
 */

const MOODS = [
  // Ölçülen kontrast (beyaz metin üstünde):
  { key: 'party' as const, label: 'COŞKU', color: 'rgb(150, 100, 28)' }, // 5,08:1
  { key: 'love' as const, label: 'SEVGİ', color: 'rgb(163, 48, 80)' }, //  6,78:1
  { key: 'sad' as const, label: 'HÜZÜN', color: 'rgb(50, 86, 140)' }, //   7,38:1
  { key: 'angry' as const, label: 'ÖFKE', color: 'rgb(160, 44, 34)' }, //  7,30:1
] as const

/** Payı bu eşiğin altındaki bantta etiket sığmaz; yalnız yüzde kalır. */
const INCE_ESIK = 8

/** Çok küçük pay 0px'e çökmesin diye taban pay. */
const TABAN_PAY = 4

export function RecapMoodCard({ data }: { data: RecapMood }) {
  const reduced = usePrefersReducedMotion()

  const sirali = useMemo(
    () =>
      MOODS.map((m) => ({ ...m, value: data[m.key] })).sort(
        (a, b) => b.value - a.value,
      ),
    [data],
  )
  const dominant = sirali[0]!

  const opacity = useMemo(() => new Animated.Value(reduced ? 1 : 0), [reduced])
  useEffect(() => {
    if (reduced) return
    Animated.timing(opacity, {
      toValue: 1,
      duration: 320,
      useNativeDriver: true,
    }).start()
  }, [reduced, opacity])

  return (
    <RecapCardFrame style={recapCardChrome.pad}>
      {/* Atmosfer: baskın duygunun rengi sahneye sızar. */}
      <LinearGradient
        colors={[`${dominant.color}`, 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.55 }}
        style={[StyleSheet.absoluteFill, styles.atmosphere]}
        pointerEvents="none"
      />

      <Animated.View style={[styles.content, { opacity }]}>
        <View style={styles.head}>
          <Text style={styles.eyebrow}>DİNLEDİĞİN DUYGULAR</Text>
          <Text style={styles.dominantName} numberOfLines={1}>
            {dominant.label}
          </Text>
          <Text style={[styles.dominantShare, { color: dominant.color }]}>
            yılın %{dominant.value.toFixed(0)}&apos;i
          </Text>
        </View>

        <View style={styles.spectrum}>
          {sirali.map((m, i) => {
            const ince = m.value < INCE_ESIK
            return (
              <View
                key={m.key}
                style={[
                  styles.band,
                  {
                    flex: Math.max(m.value, TABAN_PAY),
                    backgroundColor: m.color,
                    justifyContent: ince ? 'center' : 'space-between',
                  },
                  i > 0 && styles.bandAyirici,
                ]}
              >
                {ince ? null : <Text style={styles.bandLabel}>{m.label}</Text>}
                <Text style={styles.bandValue}>{m.value.toFixed(0)}%</Text>
              </View>
            )
          })}
        </View>

        <Text style={styles.foot}>
          {data.unclassified > 0
            ? `%${data.unclassified.toFixed(0)} SINIFLANDIRILAMADI`
            : ' '}
        </Text>
      </Animated.View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  atmosphere: {
    opacity: 0.22,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: space[4],
    gap: space[5],
  },
  head: {
    alignItems: 'center',
    gap: space[2],
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
  },
  dominantName: {
    fontFamily: fontFamily.display,
    fontSize: 52,
    lineHeight: 54,
    letterSpacing: -1.5,
    color: colors.textPrimary,
  },
  dominantShare: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
  spectrum: {
    flex: 1,
    alignSelf: 'stretch',
    minHeight: 0,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  band: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[5],
    gap: space[3],
    minHeight: 0,
  },
  bandAyirici: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.22)',
  },
  bandLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textPrimary,
  },
  bandValue: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    color: colors.textPrimary,
  },
  foot: {
    fontSize: 9,
    letterSpacing: 1.2,
    color: colors.textTertiary,
  },
})
