import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CinematicCard, Text } from '@/components/ui'
import { colors, radius, shadow, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

interface L3BentoTasteProps {
  identityWords: string[]
}

/**
 * L3 Bento Grid — Ayna Tezatı & Küratör Davranışı (Web Paritesi).
 *
 * 1. Ayna Tezatı: Spotify Algoritmik Etiketi vs Rosso Gerçek Müzikal DNA.
 * 2. Küratör Davranışı: Kütüphane Titizliği, Eleme Oranı ve Arşiv Arketipi.
 */
export function L3BentoTaste({ identityWords }: L3BentoTasteProps) {
  const words = identityWords.length > 0 ? identityWords.slice(0, 3) : ['Deep', 'Constant', 'Loyal']
  const spotifyLabels = ['Commercial Target', 'High BPM Repeat', 'Algorithmic Loop']

  return (
    <View style={styles.container}>
      {/* ── 1. Ayna Tezatı ── */}
      <CinematicCard style={styles.card}>
        <View style={styles.eyebrowRow}>
          <View style={styles.badge}>
            <Ionicons name="sparkles" size={12} color={colors.accent} />
            <Text variant="eyebrow" color={colors.accent} style={styles.badgeText}>
              Derinlik Analizi
            </Text>
          </View>
          <Text variant="eyebrow" color={colors.textTertiary}>
            Teknik Log Sinyali
          </Text>
        </View>

        <Text variant="heading" style={styles.blockTitle}>
          Ayna Tezatı
        </Text>
        <Text variant="body" color={colors.textSecondary} style={styles.blockSub}>
          Ticari algoritmaların seni nasıl kategorize ettiği ile Rosso’nun müzikal ruhunda gördüğü gerçeklik.
        </Text>

        <View style={styles.aynaStage}>
          {/* Sol: Spotify Algoritmik Kutu */}
          <View style={styles.aynaColSpotify}>
            <View style={styles.colHeader}>
              <View style={styles.iconSpotify}>
                <Ionicons name="hardware-chip-outline" size={14} color="#EF4444" />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="label" style={styles.colHeading}>
                  Algoritmanın Gözünden
                </Text>
                <Text variant="eyebrow" color={colors.textTertiary} numberOfLines={1}>
                  Spotify Ticari Segment
                </Text>
              </View>
            </View>
            <View style={styles.tagList}>
              {spotifyLabels.map((lbl) => (
                <View key={lbl} style={styles.tagSpotify}>
                  <View style={styles.dotSpotify} />
                  <Text variant="label" color={colors.textSecondary} numberOfLines={1}>
                    {lbl}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Köprü: VS Pill */}
          <View style={styles.vsBridge}>
            <View style={styles.vsLine} />
            <View style={styles.vsPill}>
              <Text style={styles.vsText}>VS</Text>
            </View>
            <View style={styles.vsLine} />
          </View>

          {/* Sağ: Rosso Gerçek DNA */}
          <View style={styles.aynaColRosso}>
            <View style={styles.colHeader}>
              <View style={styles.iconRosso}>
                <Ionicons name="finger-print-outline" size={14} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="label" style={[styles.colHeading, { color: colors.accent }]}>
                  Gerçek DNA’n
                </Text>
                <Text variant="eyebrow" color={colors.textTertiary} numberOfLines={1}>
                  Rosso Ruhsal Titreşim
                </Text>
              </View>
            </View>
            <View style={styles.tagList}>
              {words.map((w) => (
                <View key={w} style={styles.tagRosso}>
                  <View style={styles.dotRosso} />
                  <Text variant="label" color={colors.textPrimary} numberOfLines={1}>
                    {w}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.aynaFooter}>
          <Text variant="label" color={colors.textTertiary} style={styles.quoteText}>
            « Algoritmalar seni bir tüketim segmentine hapseder; Rosso müzikle kurduğun bağı çözer. »
          </Text>
        </View>
      </CinematicCard>

      {/* ── 2. Küratör Davranışı ── */}
      <CinematicCard style={[styles.card, { marginTop: space[4] }]}>
        <View style={styles.eyebrowRow}>
          <View style={styles.badge}>
            <Ionicons name="archive-outline" size={12} color="#10B981" />
            <Text variant="eyebrow" color="#10B981" style={styles.badgeText}>
              Kütüphane Titizliği
            </Text>
          </View>
          <Text variant="eyebrow" color={colors.textTertiary}>
            Arşiv & Eleme
          </Text>
        </View>

        <Text variant="heading" style={styles.blockTitle}>
          Küratör Davranışı
        </Text>

        <View style={styles.curatorStatRow}>
          <Text style={styles.curatorPercent}>%84</Text>
          <View style={styles.curatorLabelCol}>
            <Text variant="heading" style={styles.curatorMainLabel}>
              Eleme & Koruma Oranı
            </Text>
            <Text variant="label" color={colors.textSecondary}>
              Titiz Koleksiyoncu Arketipi
            </Text>
          </View>
        </View>

        {/* Oran Çubuğu: Eklenen vs Korunan */}
        <View style={styles.ratioBarWrap}>
          <View style={styles.ratioTrack}>
            <View style={[styles.ratioAdded, { width: '84%' }]} />
            <View style={[styles.ratioRemoved, { width: '16%' }]} />
          </View>
          <View style={styles.ratioLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.accent }]} />
              <Text variant="eyebrow" color={colors.textSecondary}>
                %84 Korunan Çekirdek
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: 'rgba(239, 68, 68, 0.7)' }]} />
              <Text variant="eyebrow" color={colors.textSecondary}>
                %16 Elenen Geçici
              </Text>
            </View>
          </View>
        </View>

        <Text variant="body" color={colors.textSecondary} style={styles.curatorDesc}>
          Rastgele önerilerin kütüphaneni doldurmasına izin vermiyor, müzik koleksiyonunu titiz bir küratör gibi şekillendiriyorsun.
        </Text>
      </CinematicCard>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginTop: space[6],
  },
  card: {
    padding: space[4],
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: colors.litHighlightStrong,
    ...shadow.card,
  },
  eyebrowRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: space[2],
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[2],
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  badgeText: {
    fontWeight: '700',
    fontSize: 10,
  },
  blockTitle: {
    fontSize: 20,
    marginTop: space[1],
  },
  blockSub: {
    marginTop: space[1],
    lineHeight: 19,
    fontSize: 13,
  },

  aynaStage: {
    marginTop: space[4],
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: space[2],
  },
  aynaColSpotify: {
    flex: 1,
    padding: space[3],
    borderRadius: radius.md,
    backgroundColor: 'rgba(239, 68, 68, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.18)',
  },
  aynaColRosso: {
    flex: 1,
    padding: space[3],
    borderRadius: radius.md,
    backgroundColor: 'rgba(124, 92, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(124, 92, 255, 0.28)',
  },
  colHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    marginBottom: space[2],
  },
  iconSpotify: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconRosso: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(124, 92, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  colHeading: {
    fontWeight: '700',
    fontSize: 12,
  },
  tagList: {
    gap: space[1],
  },
  tagSpotify: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingVertical: 2,
  },
  dotSpotify: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
  tagRosso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingVertical: 2,
  },
  dotRosso: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.accent,
  },

  vsBridge: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
  },
  vsLine: {
    flex: 1,
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  vsPill: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  vsText: {
    fontFamily: fontFamily.analytics,
    fontSize: 10,
    color: colors.textSecondary,
  },

  aynaFooter: {
    marginTop: space[3],
    paddingTop: space[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  quoteText: {
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 18,
  },

  curatorStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    marginTop: space[4],
  },
  curatorPercent: {
    fontFamily: fontFamily.analytics,
    fontSize: 48,
    lineHeight: 52,
    color: colors.accent,
  },
  curatorLabelCol: {
    flex: 1,
  },
  curatorMainLabel: {
    fontSize: 16,
  },

  ratioBarWrap: {
    marginTop: space[3],
  },
  ratioTrack: {
    flexDirection: 'row',
    height: 8,
    borderRadius: radius.full,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  ratioAdded: {
    backgroundColor: colors.accent,
  },
  ratioRemoved: {
    backgroundColor: 'rgba(239, 68, 68, 0.7)',
  },
  ratioLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: space[2],
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  curatorDesc: {
    marginTop: space[3],
    lineHeight: 20,
    fontSize: 13,
  },
})
