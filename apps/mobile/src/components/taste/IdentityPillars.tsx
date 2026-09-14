import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CinematicCard, Text } from '@/components/ui'
import { colors, radius, shadow, space } from '@/theme/tokens'

interface PillarItem {
  axis: string
  axisLabel: string
  word: string
  meaning: string
  icon: keyof typeof Ionicons.glyphMap
}

interface IdentityPillarsProps {
  words?: string[]
}

const DEFAULT_PILLARS: PillarItem[] = [
  {
    axis: 'Behavior',
    axisLabel: 'DAVRANIŞ · BEHAVIOR',
    word: 'Deep',
    meaning: 'Genişlik değil derinlik; sevilen çekirdeğe sadakat.',
    icon: 'compass-outline',
  },
  {
    axis: 'Bond',
    axisLabel: 'İLİŞKİ · BOND',
    word: 'Come and Go',
    meaning: 'Kökler sağlam, kapı açık; yeniyle eski bir arada.',
    icon: 'infinite-outline',
  },
  {
    axis: 'Ritual',
    axisLabel: 'RİTÜEL · RITUAL',
    word: 'Constant',
    meaning: 'Belirli bir saate bağlı değil; gün boyu kesintisiz eşlik.',
    icon: 'sparkles-outline',
  },
]

const MEANING_MAP: Record<string, { axis: string; axisLabel: string; meaning: string; icon: keyof typeof Ionicons.glyphMap }> = {
  Deep: {
    axis: 'Behavior',
    axisLabel: 'DAVRANIŞ · BEHAVIOR',
    meaning: 'Genişlik değil derinlik; sevilen çekirdeğe sadakat.',
    icon: 'compass-outline',
  },
  Explorer: {
    axis: 'Behavior',
    axisLabel: 'DAVRANIŞ · BEHAVIOR',
    meaning: 'Sürekli yeni arayışı; kütüphane durmaksızın büyür.',
    icon: 'compass-outline',
  },
  Patient: {
    axis: 'Behavior',
    axisLabel: 'DAVRANIŞ · BEHAVIOR',
    meaning: 'Şarkıyı atlamadan sonuna kadar dinleme sabrı.',
    icon: 'time-outline',
  },
  Skipper: {
    axis: 'Behavior',
    axisLabel: 'DAVRANIŞ · BEHAVIOR',
    meaning: 'Zaman kıymetli; sarmayan parçayı anında geçme.',
    icon: 'play-forward-outline',
  },
  Loyal: {
    axis: 'Bond',
    axisLabel: 'İLİŞKİ · BOND',
    meaning: 'Yıllardır aynı omurgaya dönme; şarkılarla yaşlanma.',
    icon: 'heart-outline',
  },
  'Come and Go': {
    axis: 'Bond',
    axisLabel: 'İLİŞKİ · BOND',
    meaning: 'Kökler sağlam, kapı açık; yeniyle eski bir arada.',
    icon: 'infinite-outline',
  },
  'Always Forward': {
    axis: 'Bond',
    axisLabel: 'İLİŞKİ · BOND',
    meaning: 'Nadir geri bakış; müzik daima ileri dönük.',
    icon: 'trending-up-outline',
  },
  Constant: {
    axis: 'Ritual',
    axisLabel: 'RİTÜEL · RITUAL',
    meaning: 'Belirli bir saate bağlı değil; gün boyu kesintisiz eşlik.',
    icon: 'sparkles-outline',
  },
  'Night Owl': {
    axis: 'Ritual',
    axisLabel: 'RİTÜEL · RITUAL',
    meaning: 'Şehir uyurken gecenin karanlığında beliren zevk.',
    icon: 'moon-outline',
  },
  Dawn: {
    axis: 'Ritual',
    axisLabel: 'RİTÜEL · RITUAL',
    meaning: 'Güne müzikle başlama; ilk kahvenin eşliği.',
    icon: 'sunny-outline',
  },
}

/**
 * Karakterinin 3 Taşı (The Three Pillars) — Web Paritesi.
 *
 * Müzikal kimliğin 3 temel felsefi ekseni:
 * 1. Davranış (Behavior)
 * 2. İlişki (Bond)
 * 3. Ritüel (Ritual)
 */
export function IdentityPillars({ words }: IdentityPillarsProps) {
  const pillars: PillarItem[] = React.useMemo(() => {
    if (!words || words.length === 0) return DEFAULT_PILLARS

    const mapped = words.map((w) => {
      const found = MEANING_MAP[w]
      if (found) {
        return {
          word: w,
          axis: found.axis,
          axisLabel: found.axisLabel,
          meaning: found.meaning,
          icon: found.icon,
        }
      }
      return {
        word: w,
        axis: 'Dimension',
        axisLabel: 'KİMLİK BOYUTU',
        meaning: 'Bu boyut kütüphaneni nasıl dinlediğini tanımlar.',
        icon: 'layers-outline' as const,
      }
    })

    // 3 öğeye tamamla
    return mapped.slice(0, 3)
  }, [words])

  return (
    <View style={styles.container}>
      <View style={styles.eyebrowRow}>
        <Text variant="eyebrow" color={colors.accent}>
          MÜZİKAL KİMLİK SİSTEMİ
        </Text>
        <Text variant="eyebrow" color={colors.textTertiary}>
          3 Temel Eksen
        </Text>
      </View>

      <Text variant="heading" style={styles.title}>
        Karakterinin 3 Taşı
      </Text>
      <Text variant="body" color={colors.textSecondary} style={styles.subtitle}>
        Rosso dinleme alışkanlıklarını 3 felsefi eksende çözümler.
      </Text>

      <View style={styles.pillarList}>
        {pillars.map((item, idx) => (
          <CinematicCard key={`${item.word}-${idx}`} style={styles.pillarCard}>
            <View style={styles.cardHeader}>
              <View style={styles.axisPill}>
                <Ionicons name={item.icon} size={13} color={colors.accent} />
                <Text style={styles.axisLabel}>{item.axisLabel}</Text>
              </View>
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>0{idx + 1}</Text>
              </View>
            </View>

            <Text variant="heading" style={styles.wordTitle}>
              {item.word}
            </Text>

            <Text variant="body" color={colors.textSecondary} style={styles.meaningText}>
              {item.meaning}
            </Text>
          </CinematicCard>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginTop: space[8],
  },
  eyebrowRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    marginTop: space[1],
    fontSize: 22,
  },
  subtitle: {
    marginTop: space[1],
    lineHeight: 20,
  },
  pillarList: {
    marginTop: space[4],
    gap: space[3],
  },
  pillarCard: {
    padding: space[4],
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: colors.litHighlightStrong,
    ...shadow.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  axisPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[2],
    paddingVertical: 3,
    borderRadius: radius.full,
    backgroundColor: 'rgba(124, 92, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(124, 92, 255, 0.25)',
  },
  axisLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accent,
    letterSpacing: 0.5,
  },
  stepNum: {
    paddingHorizontal: space[2],
  },
  stepNumText: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: colors.textTertiary,
  },
  wordTitle: {
    marginTop: space[2],
    fontSize: 20,
    color: colors.textPrimary,
  },
  meaningText: {
    marginTop: space[1],
    lineHeight: 20,
    fontSize: 14,
  },
})
