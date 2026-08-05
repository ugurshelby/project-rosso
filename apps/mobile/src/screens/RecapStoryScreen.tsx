import React, { useMemo, useRef, useState } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { EmptyState, Loading, Text } from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import { useRecapDetail } from '@/lib/queries'
import { formatDate, formatNumber, formatPeriodLabel } from '@/lib/format'
import { colors, radius, space } from '@/theme/tokens'
import type { RecapStackParams } from '@/navigation/RecapNavigator'

/**
 * Recap Story-Deck (M3) — kart kart gezilen tam-viewport deneyim.
 *
 * design.md §8 (performans): yatay FlatList + pagingEnabled = native driver swipe
 * (RN'de en akıcı yol, layout animasyonu YOK). Web'in useStoryDeck swipe/klavye
 * mantığının mobil karşılığı — mobilde native paging zaten var.
 *
 * Kartlar: kapak · manifesto · top şarkı · top sanatçı · **ses manzarası** ·
 * **keşif** · **zirve gün** · seri.
 *
 * ⚠ Son üçü 2026-08-06'da eklendi. Veri `recaps.payload`'da ZATEN VARDI
 * (12 alan taşıyor); mobil okuyucusu yalnız 5 alanı alıyordu. Yani eksik olan
 * veri değil, sözleşmeydi — plan "kalan kartlar sonraki katmanda" diyordu ama
 * gereken tek şey `queries.ts`'e üç alan eklemekti.
 */
type Props = NativeStackScreenProps<RecapStackParams, 'RecapStory'>

interface Card {
  key: string
  render: () => React.ReactNode
}

export function RecapStoryScreen({ route }: Props) {
  const { periodLabel } = route.params
  const recap = useRecapDetail(periodLabel)
  const [index, setIndex] = useState(0)
  // 🔴 Denetim düzeltmesi: sayfa genişliği window'dan DEĞİL, gerçek ölçülen
  // container'dan alınır. Story ekranı bir Stack içinde (header var) + safe-area
  // olabilir → window.width ≠ kullanılabilir genişlik olurdu; FlatList paging
  // yanlış hizalanır (web'deki story-deck kayma bug'ının mobil hâli). onLayout
  // ile ölçüp her sayfayı tam o genişliğe kilitliyoruz.
  const [width, setWidth] = useState(0)
  const listRef = useRef<FlatList>(null)

  const cards = useMemo<Card[]>(() => {
    const d = recap.data
    if (!d) return []
    const out: Card[] = []
    const title = d.year !== null ? String(d.year) : formatPeriodLabel(d.periodLabel)

    // Kart 1 — Kapak
    out.push({
      key: 'cover',
      render: () => (
        <CardShell>
          <Text variant="label" color={colors.textTertiary}>
            {d.cover?.issue_label ?? 'ROSSO'}
          </Text>
          <Text style={styles.coverTitle}>{title}</Text>
        </CardShell>
      ),
    })

    // Kart 2 — Manifesto (dakika/şarkı/sanatçı/tür)
    if (d.manifesto) {
      const m = d.manifesto // closure'da null-daralması korunsun diye yerel
      out.push({
        key: 'manifesto',
        render: () => (
          <CardShell>
            <ManifestoRow big={formatNumber(m.minutes)} label="DAKİKA" />
            <ManifestoRow big={formatNumber(m.tracks)} label="ŞARKI" />
            <ManifestoRow big={formatNumber(m.artists)} label="SANATÇI" />
            {m.dominant_genre ? (
              <Text variant="body" color={colors.accent} style={{ marginTop: space[4], fontWeight: '700' }}>
                {m.dominant_genre}
              </Text>
            ) : null}
          </CardShell>
        ),
      })
    }

    // Kart 3 — Top şarkılar
    if (d.topTracks.length > 0) {
      out.push({
        key: 'tracks',
        render: () => (
          <CardShell>
            <Text variant="label" color={colors.textTertiary} style={styles.listHead}>
              EN ÇOK ÇALDIKLARIN
            </Text>
            {d.topTracks.slice(0, 5).map((t, i) => (
              <MediaRow key={i} rank={i + 1} title={t.title} sub={t.artist} image={t.image_url} plays={t.plays} />
            ))}
          </CardShell>
        ),
      })
    }

    // Kart 4 — Top sanatçılar
    if (d.topArtists.length > 0) {
      out.push({
        key: 'artists',
        render: () => (
          <CardShell>
            <Text variant="label" color={colors.textTertiary} style={styles.listHead}>
              EN ÇOK DİNLEDİĞİN SANATÇILAR
            </Text>
            {d.topArtists.slice(0, 5).map((a, i) => (
              <MediaRow key={i} rank={i + 1} title={a.name} sub={null} image={a.image_url} plays={a.plays} />
            ))}
          </CardShell>
        ),
      })
    }

    // Kart 5 — Ses manzarası (24 saatlik dağılım + zirve saat)
    // Payload'da zaten vardı, mobil okumuyordu (2026-08-06).
    if (d.soundscape && d.soundscape.hourly?.length === 24) {
      const s = d.soundscape
      const enYuksek = Math.max(...s.hourly, 1)
      out.push({
        key: 'soundscape',
        render: () => (
          <CardShell>
            <Text variant="label" color={colors.textTertiary} style={styles.listHead}>
              GÜNÜN HANGİ SAATİ
            </Text>
            {/* Basit sütun grafiği — kütüphane yok, yükseklik oranıyla çizilir.
                Yatay scroll YOK: 24 sütun flex ile sığar. */}
            <View style={styles.hourRow}>
              {s.hourly.map((v, h) => (
                <View
                  key={h}
                  style={[
                    styles.hourBar,
                    { height: Math.max(2, (v / enYuksek) * 120) },
                    h === s.peak_hour ? styles.hourBarPeak : null,
                  ]}
                />
              ))}
            </View>
            <Text style={styles.bigStat}>{String(s.peak_hour).padStart(2, '0')}:00</Text>
            <Text variant="label" color={colors.textSecondary}>
              EN ÇOK BU SAATTE
            </Text>
          </CardShell>
        ),
      })
    }

    // Kart 6 — Keşif (o dönem ilk kez dinlenenler)
    if (d.discovery && (d.discovery.new_tracks > 0 || d.discovery.new_artists > 0)) {
      const k = d.discovery
      out.push({
        key: 'discovery',
        render: () => (
          <CardShell>
            <Text variant="label" color={colors.textTertiary} style={styles.listHead}>
              İLK KEZ TANIŞTIKLARIN
            </Text>
            <ManifestoRow big={formatNumber(k.new_tracks)} label="YENİ ŞARKI" />
            <ManifestoRow big={formatNumber(k.new_artists)} label="YENİ SANATÇI" />
            {k.top_track ? (
              <View style={{ marginTop: space[5] }}>
                <MediaRow
                  title={k.top_track.title}
                  sub={k.top_track.artist}
                  image={k.top_track.image_url}
                  plays={null}
                />
              </View>
            ) : null}
          </CardShell>
        ),
      })
    }

    // Kart 7 — Zirve gün
    if (d.peakDay && d.peakDay.plays > 0) {
      const z = d.peakDay
      out.push({
        key: 'peak-day',
        render: () => (
          <CardShell>
            <Text variant="label" color={colors.textTertiary} style={styles.listHead}>
              EN YOĞUN GÜNÜN
            </Text>
            <Text style={styles.bigStat}>{formatDate(z.day) ?? z.day}</Text>
            <Text variant="label" color={colors.textSecondary} style={{ marginBottom: space[5] }}>
              {formatNumber(z.plays)} ÇALMA · {formatNumber(z.minutes)} DAKİKA
            </Text>
            {(z.tracks ?? []).slice(0, 3).map((t, i) => (
              <MediaRow
                key={i}
                rank={i + 1}
                title={t.title}
                sub={t.artist}
                image={t.image_url}
                plays={t.plays}
              />
            ))}
          </CardShell>
        ),
      })
    }

    // Kart 8 — Seri (varsa)
    if (d.streak) {
      const s = d.streak
      out.push({
        key: 'streak',
        render: () => (
          <CardShell center>
            <Text style={styles.streakNum}>{s.days}</Text>
            <Text variant="label" color={colors.textSecondary} style={{ marginTop: space[2] }}>
              GÜN ARA VERMEDEN
            </Text>
          </CardShell>
        ),
      })
    }

    return out
  }, [recap.data])

  if (recap.isLoading) return <View style={styles.stage}><Loading /></View>
  if (recap.isError) {
    return <View style={styles.stage}><EmptyState title="Recap yüklenemedi" body="Tekrar dene." /></View>
  }
  if (cards.length === 0) {
    return (
      <View style={styles.stage}>
        <EmptyState title="Bu recap henüz hazır değil" body="Verilerin işleniyor." />
      </View>
    )
  }

  return (
    // Story sahnesi TAM viewport (design.md recap §1) — Screen'in safe-area
    // padding'i yok; genişlik onLayout ile ölçülür (paging hizalaması için).
    <View style={styles.stage} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {/* Story-bar: segment ilerleme (design.md recap §5) */}
      <View style={styles.storyBar}>
        {cards.map((c, i) => (
          <View
            key={c.key}
            style={[styles.segment, i <= index ? styles.segmentSeen : null]}
          />
        ))}
      </View>

      {/* Genişlik ölçülene dek FlatList render etme — 0 width paging'i bozar. */}
      {width > 0 ? (
        <FlatList
          ref={listRef}
          data={cards}
          keyExtractor={(c) => c.key}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / width)
            setIndex(Math.min(Math.max(i, 0), cards.length - 1))
          }}
          renderItem={({ item }) => <View style={{ width }}>{item.render()}</View>}
          initialNumToRender={2}
          windowSize={3}
        />
      ) : (
        <View style={{ flex: 1 }} />
      )}

      {/* Alt sayaç */}
      <View style={styles.footer}>
        <Text variant="eyebrow" color={colors.textTertiary}>
          {index + 1} / {cards.length}
        </Text>
      </View>
    </View>
  )
}

// ── Kart iskeleti (tam viewport, dikey ortalı içerik) ──
function CardShell({ children, center }: { children: React.ReactNode; center?: boolean }) {
  return (
    <View style={[styles.card, center && { alignItems: 'center', justifyContent: 'center' }]}>
      {children}
    </View>
  )
}

function ManifestoRow({ big, label }: { big: string; label: string }) {
  return (
    <View style={styles.manifestoRow}>
      <Text style={styles.manifestoBig}>{big}</Text>
      <Text variant="label" color={colors.textTertiary}>{label}</Text>
    </View>
  )
}

function MediaRow({
  rank,
  title,
  sub,
  image,
  plays,
}: {
  /** Sıra numarası. Keşif kartında tek öğe var — sıra anlamsız, verilmez. */
  rank?: number
  title: string
  sub: string | null
  image: string | null
  /** Çalma sayısı. Bilinmiyorsa `null` — "0" yazmak yanlış bilgi olurdu. */
  plays: number | null
}) {
  return (
    <View style={styles.mediaRow}>
      {rank !== undefined ? (
        <Text variant="eyebrow" color={colors.textTertiary} style={styles.mediaRank}>
          {String(rank).padStart(2, '0')}
        </Text>
      ) : null}
      {/* 1:1 görsel kuralı (recap kart prensipleri) — kapak yoksa §3.7 gradyan. */}
      <CoverArt url={image} title={title} subtitle={sub} size={44} radius={radius.sm} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="body" numberOfLines={2} style={{ fontWeight: '700' }}>{title}</Text>
        {sub ? (
          <Text variant="eyebrow" color={colors.textTertiary} numberOfLines={1}>{sub}</Text>
        ) : null}
      </View>
      {plays !== null ? (
        <Text variant="eyebrow" color={colors.textSecondary}>{formatNumber(plays)}</Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  stage: { flex: 1, backgroundColor: colors.bg },
  storyBar: { flexDirection: 'row', gap: 4, paddingHorizontal: space[4], paddingTop: space[2] },
  segment: { flex: 1, height: 3, borderRadius: 2, backgroundColor: colors.border },
  segmentSeen: { backgroundColor: colors.accent },
  card: { flex: 1, padding: space[6], justifyContent: 'center' },
  coverTitle: { fontSize: 72, fontWeight: '800', color: colors.textPrimary, letterSpacing: -2, marginTop: space[2] },
  manifestoRow: { marginBottom: space[5] },
  manifestoBig: { fontSize: 44, fontWeight: '800', color: colors.textPrimary, letterSpacing: -1 },
  listHead: { marginBottom: space[5] },
  mediaRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginBottom: space[4] },
  mediaRank: { width: 24 },
  /**
   * §3.1: istatistik SAYILARI accent almaz — accent yalnız "nerede olduğunu"
   * ve "ne yapabileceğini" işaretler. Seri sayısı bir veri, bir aksiyon değil.
   * (2026-08-04 müfettiş turu: mor yazılmıştı, `textPrimary`'ye çevrildi.)
   */
  streakNum: { fontSize: 96, fontWeight: '800', color: colors.textPrimary, letterSpacing: -3 },

  // Ses manzarası — 24 sütunluk saat grafiği (kütüphane yok).
  // `alignItems: flex-end` sütunlar TABANDAN yükselsin diye; sabit yükseklik
  // olmadan `height` oranı bir şeye dayanmaz.
  hourRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 120,
    gap: 2,
    marginBottom: space[6],
  },
  hourBar: {
    flex: 1,
    // ⚠ `minWidth` YOK bilerek: 24 × minWidth + 23 × gap dar ekranda kart
    // genişliğini aşarsa yatay taşma olur (mobil kırmızı çizgi). `flex: 1`
    // her genişlikte böler; 320px'te bile sütun ~11px kalır — görünür.
    backgroundColor: colors.border,
    borderRadius: radius.sm,
    minHeight: 2,
  },
  hourBarPeak: { backgroundColor: colors.accent },

  bigStat: {
    fontSize: 56,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -2,
    marginBottom: space[2],
  },
  footer: { alignItems: 'center', paddingVertical: space[3] },
})
