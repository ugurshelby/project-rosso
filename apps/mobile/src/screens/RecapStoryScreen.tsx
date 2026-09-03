import React, { useEffect, useMemo, useRef, useState } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useNavigation } from '@react-navigation/native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState, Loading } from '@/components/ui'
import { RecapCoverCard } from '@/components/recap/cards/cover-card'
import { RecapDiscoveryCard } from '@/components/recap/cards/discovery-card'
import { RecapManifestoCard } from '@/components/recap/cards/manifesto-card'
import { RecapObsessionCard } from '@/components/recap/cards/obsession-card'
import { RecapPeakDayCard } from '@/components/recap/cards/peak-day-card'
import { RecapPlacardCard } from '@/components/recap/cards/placard-card'
import { RecapStreakCard } from '@/components/recap/cards/streak-card'
import { RecapNumberOneCard } from '@/components/recap/cards/number-one-card'
import { RecapTopArtistsCard } from '@/components/recap/cards/top-artists-card'
import { RecapTopTracksCard } from '@/components/recap/cards/top-tracks-card'
import {
  RecapStoryChrome,
  RECAP_CHROME_TOP,
  RECAP_CHROME_BOTTOM,
} from '@/components/recap/recap-story-chrome'
import { StageFrame } from '@/components/scene'
import { useStoryDeck } from '@/lib/hooks/use-story-deck'
import { storyDeckItemLayout } from '@/lib/story-deck-policy'
import { useRecapDetail } from '@/lib/queries'
import { formatPeriodLabel } from '@/lib/format'
import { useImmersiveTabBar } from '@/navigation/use-immersive-tab-bar'
import { colors } from '@/theme/tokens'
import { haptics } from '@/theme/physics'
import type { RecapStackParams } from '@/navigation/RecapNavigator'

/**
 * Recap Story-Deck (MR-1) — tam viewport sahne, alt sekme gizli, story-bar,
 * tap-zone gezinme, reduced-motion desteği.
 *
 * Kart seti web `RecapDeck` ile aynı sıra ve sinematik bileşenler (MR-3).
 */
type Props = NativeStackScreenProps<RecapStackParams, 'RecapStory'>

interface Card {
  key: string
  render: () => React.ReactNode
}

export function RecapStoryScreen({ route }: Props) {
  const navigation = useNavigation()
  const { periodLabel } = route.params
  useImmersiveTabBar(true)

  const recap = useRecapDetail(periodLabel)
  const [width, setWidth] = useState(0)
  const listRef = useRef<FlatList<Card>>(null)

  const exitToArchive = () => navigation.goBack()

  const cards = useMemo<Card[]>(() => {
    const d = recap.data
    if (!d) return []
    const out: Card[] = []
    const title = d.year !== null ? String(d.year) : formatPeriodLabel(d.periodLabel)

    // Kart 1 — Kapak (vibe sanat + scrim)
    out.push({
      key: 'cover',
      render: () => (
        <RecapCoverCard
          title={title}
          coverArtId={d.coverArtId}
          issueLabel={d.cover?.issue_label ?? 'ROSSO'}
        />
      ),
    })

    // Kart 2 — Manifesto poster
    if (d.manifesto) {
      out.push({
        key: 'manifesto',
        render: () => (
          <RecapManifestoCard data={d.manifesto!} periodLabel={title} />
        ),
      })
    }

    // Kart 3 — Sanatçılar (web sırası: önce sanatçı, sonra şarkı)
    if (d.topArtists.length > 0) {
      out.push({
        key: 'artists',
        render: () => <RecapTopArtistsCard artists={d.topArtists} />,
      })
    }

    // Kart 4 — Şarkılar
    if (d.topTracks.length > 0) {
      out.push({
        key: 'tracks',
        render: () => <RecapTopTracksCard tracks={d.topTracks} />,
      })
    }

    // Kart 5 — Keşif
    if (d.discovery) {
      out.push({
        key: 'discovery',
        render: () => <RecapDiscoveryCard data={d.discovery!} />,
      })
    }

    // Kart 6 — Seri
    if (d.streak) {
      out.push({
        key: 'streak',
        render: () => <RecapStreakCard data={d.streak!} />,
      })
    }

    // Kart 7 — Zirve gün
    if (d.peakDay) {
      out.push({
        key: 'peak-day',
        render: () => <RecapPeakDayCard data={d.peakDay!} />,
      })
    }

    // Kart 8 (soundscape) ve Kart 9 (mood) 2026-08-11'de kaldırıldı —
    // Efendim: "bu ekranları görmek bile istemiyorum, hem web hem app
    // heryerden silinsin."

    // Kart 10 — Takıntı (yıllık)
    if (d.obsession) {
      out.push({
        key: 'obsession',
        render: () => <RecapObsessionCard data={d.obsession!} />,
      })
    }

    // Kart 11 — #1'e ayrılan saat (yıllık)
    if (d.numberOne) {
      out.push({
        key: 'number-one',
        render: () => <RecapNumberOneCard data={d.numberOne!} />,
      })
    }

    // Kart 12 (yıl posteri) 2026-08-11'de kaldırıldı — Efendim: Manifesto
    // (Kart 2) ile aynı rakamı ikinci kez gösteriyordu, mantıksız.

    // Kart 13 — Plaket (kapanış)
    if (d.placard) {
      out.push({
        key: 'placard',
        render: () => <RecapPlacardCard data={d.placard!} onClose={exitToArchive} />,
      })
    }

    return out
  }, [recap.data, exitToArchive])

  const deck = useStoryDeck({
    total: cards.length,
    autoAdvanceMs: cards.length > 1 ? 6500 : 0,
    onExitForward: exitToArchive,
  })

  const cardKeys = useMemo(() => cards.map((c) => c.key), [cards])
  const isLastCard = cards.length > 0 && deck.index >= cards.length - 1

  // Tap-zone / story-bar / otomatik ilerleme → FlatList kaydırması
  useEffect(() => {
    if (width <= 0 || cards.length === 0) return
    listRef.current?.scrollToOffset({
      offset: deck.index * width,
      animated: !deck.reduced,
    })
  }, [deck.index, deck.reduced, width, cards.length])

  /*
   * 🔴 K4 (2026-08-14) — kart geçişinde dokunsal işaret.
   *
   * Story deck sessizce ilerliyordu. Kart değişimi bir **eşik**tir
   * (`physics.ts` ② sınıfı): kullanıcı ekrana bakarken bile "yeni bir
   * sahne başladı" sinyali, anlatının ritmini duyulur kılar.
   *
   * ⚠ İlk kartta tetiklenmez (`index === 0` açılış hâlidir, bir geçiş
   *   değil) — açılışta titreyen bir ekran "bir şey ters gitti" der.
   */
  useEffect(() => {
    if (deck.index > 0) haptics.selection()
  }, [deck.index])

  if (recap.isLoading) {
    return (
      <SafeAreaView style={styles.stage} edges={['top', 'bottom']}>
        <Loading />
      </SafeAreaView>
    )
  }
  if (recap.isError) {
    return (
      <SafeAreaView style={styles.stage} edges={['top', 'bottom']}>
        <EmptyState title="Could not load Recap" body="Try again." />
      </SafeAreaView>
    )
  }
  if (cards.length === 0) {
    return (
      <SafeAreaView style={styles.stage} edges={['top', 'bottom']}>
        <EmptyState title="This Recap is not ready yet" body="Your data is being processed." />
      </SafeAreaView>
    )
  }

  return (
    /*
     * 🔴 B1 ÇÖZÜMÜ: `StageFrame` chrome yüksekliğini safe-area ile birleştirip
     *    yayınlar; `RecapCardFrame` onu padding olarak alır. Önceden kartlar
     *    `flex: 1` ile tam ekranı kaplıyordu ve chrome üstlerine biniyordu.
     */
    <StageFrame chromeTop={RECAP_CHROME_TOP} chromeBottom={RECAP_CHROME_BOTTOM}>
      <SafeAreaView style={styles.stage} edges={['left', 'right']}>
        <View
          style={styles.stageInner}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        >
        {width > 0 ? (
          <FlatList
            ref={listRef}
            data={cards}
            keyExtractor={(c) => c.key}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            getItemLayout={(_, i) => storyDeckItemLayout(width, i)}
            onMomentumScrollEnd={(e) => {
              const i = Math.round(e.nativeEvent.contentOffset.x / width)
              deck.go(i)
            }}
            renderItem={({ item }) => (
              <View style={{ width, flex: 1 }}>{item.render()}</View>
            )}
            initialNumToRender={2}
            windowSize={3}
          />
        ) : (
          <View style={{ flex: 1 }} />
        )}

          <RecapStoryChrome
            cardKeys={cardKeys}
            index={deck.index}
            total={cards.length}
            onGo={deck.go}
            onPrev={deck.prev}
            onNext={deck.next}
            onClose={exitToArchive}
            isLastCard={isLastCard}
            /* K4: basılı tutunca otomatik ilerleme durur (§1 Jakob's Law). */
            onHoldChange={deck.setPaused}
          />
        </View>
      </SafeAreaView>
    </StageFrame>
  )
}

const styles = StyleSheet.create({
  stage: { flex: 1, backgroundColor: colors.bg },
  stageInner: { flex: 1 },
})
