/**
 * Rosso's Picks (Anlar / Mood Listeleri) — web `/playlists/mood` karşılığı.
 *
 * Standartlar:
 * - 1:1 KARE kapaklar (`radius.md`)
 * - Kullanıcının anlık ruh haline ve günün saatine göre derlenmiş listeler (3am, Night Drive, Focus vb.)
 * - Parça sayısı ve altında doğrudan "Add to Spotify" butonu
 * - Apple-style 0ms tepki ve `haptics.success()` dokunsal geri bildirimi
 */

import React, { useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  CinematicCard,
  EmptyState,
  FadeIn,
  PressableCard,
  Screen,
  ScreenScroll,
  SkeletonCard,
  Text,
  usePressPhysics,
} from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import { MOODS, useMoodReadiness, type MoodDef } from '@/lib/mood'
import { moodCoverUri } from '@/lib/mood-cover-art'
import { getWebBase } from '@/lib/web-base'
import { createMoodPlaylist } from '@/lib/api-client'
import type { LibraryStackParams } from '@/navigation/LibraryNavigator'
import { colors, radius, shadow, space } from '@/theme/tokens'
import { haptics } from '@/theme/physics'

export function MoodScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LibraryStackParams>>()
  const hazir = useMoodReadiness()
  const webBase = getWebBase() || 'https://project-rosso.vercel.app'

  if (hazir.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Could not load Rosso's Picks"
          body="Check your connection and try again."
          action="Try again"
          onAction={() => void hazir.refetch()}
        />
      </Screen>
    )
  }

  const hazirSet = new Set(hazir.data ?? [])

  return (
    <Screen>
      <ScreenScroll
        refreshControl={
          <RefreshControl
            refreshing={hazir.isRefetching}
            onRefresh={() => void hazir.refetch()}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <FadeIn>
          <Text variant="eyebrow">CURATED FOR YOU</Text>
          <Text variant="display" style={styles.title} numberOfLines={2}>
            Rosso's Picks
          </Text>
          <Text variant="body" color={colors.textSecondary} style={styles.subtitle}>
            Moments of your day curated from your personal listening patterns.
            Ready-made lists for 3am, night drives, focus sessions, and morning coffee.
          </Text>
        </FadeIn>

        {hazir.isLoading ? (
          <View style={styles.list}>
            {MOODS.map((m) => (
              <SkeletonCard key={m.key} lines={3} height={140} />
            ))}
          </View>
        ) : (
          <View style={styles.list}>
            {MOODS.map((m, i) => (
              <FadeIn key={m.key} delay={40 + i * 25}>
                <RossoPickCard
                  mood={m}
                  hazir={hazirSet.has(m.key)}
                  coverUrl={moodCoverUri(m.key, webBase)}
                  onPress={() =>
                    navigation.navigate('MoodDetail', { moodKey: m.key, label: m.title })
                  }
                />
              </FadeIn>
            ))}
          </View>
        )}
      </ScreenScroll>
    </Screen>
  )
}

function RossoPickCard({
  mood,
  hazir,
  coverUrl,
  onPress,
}: {
  mood: MoodDef
  hazir: boolean
  coverUrl: string
  onPress: () => void
}) {
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)
  const addPhysics = usePressPhysics('control')

  const handleAddToSpotify = async (e: unknown) => {
    if (added || adding) return
    setAdding(true)
    haptics.selection()
    try {
      const res = await createMoodPlaylist(mood.key)
      if (res.ok || res.result?.outcomes?.length) {
        setAdded(true)
        haptics.success()
      } else {
        haptics.warning()
      }
    } catch {
      haptics.warning()
    } finally {
      setAdding(false)
    }
  }

  const content = (
    <View style={styles.cardInner}>
      {/* 1:1 Kare Kapak (radius.md) */}
      <View style={styles.coverWrapper}>
        <CoverArt
          url={coverUrl}
          title={mood.title}
          size={76}
          radius={radius.md}
        />
        <View style={[styles.moodBadge, { backgroundColor: mood.tint }]} />
      </View>

      <View style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <Text variant="heading" numberOfLines={1} style={styles.cardTitle}>
            {mood.emoji} {mood.title}
          </Text>
          <Text variant="label" color={colors.textTertiary}>
            {hazir ? '50 songs' : 'Preparing'}
          </Text>
        </View>

        <Text
          variant="label"
          color={colors.textSecondary}
          numberOfLines={2}
          style={styles.cardTagline}
        >
          {hazir ? mood.tagline : 'Will be curated as your listening history grows.'}
        </Text>

        {/* Add to Spotify Butonu */}
        {hazir ? (
          <View style={styles.actionWrap}>
            <Pressable
              onPress={handleAddToSpotify}
              disabled={adding || added}
              {...addPhysics.handlers}
              style={({ pressed }) => [
                styles.addBtn,
                added && styles.addBtnDone,
                addPhysics.style,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Add ${mood.title} to Spotify`}
            >
              {adding ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : added ? (
                <>
                  <Ionicons name="checkmark-circle" size={15} color="#10B981" />
                  <Text variant="label" style={styles.addBtnTextDone}>
                    Added to Spotify
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons name="add" size={15} color="#FFFFFF" />
                  <Text variant="label" style={styles.addBtnText}>
                    Add to Spotify
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  )

  if (!hazir) {
    return <CinematicCard style={styles.card}>{content}</CinematicCard>
  }

  return (
    <PressableCard
      style={styles.card}
      onPress={onPress}
      accessibilityLabel={`${mood.title} — ${mood.tagline}`}
    >
      {content}
    </PressableCard>
  )
}

const styles = StyleSheet.create({
  title: { marginTop: space[1] },
  subtitle: { marginTop: space[3], lineHeight: 22 },
  list: { marginTop: space[6], gap: space[4] },
  card: {
    padding: space[3],
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: colors.litHighlightStrong,
    ...shadow.card,
  },
  cardInner: {
    flexDirection: 'row',
    gap: space[3],
  },
  coverWrapper: {
    position: 'relative',
    width: 76,
    height: 76,
  },
  moodBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
  cardContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  cardTitle: {
    fontSize: 17,
  },
  cardTagline: {
    marginTop: space[1],
    lineHeight: 17,
  },
  actionWrap: {
    marginTop: space[2],
    flexDirection: 'row',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  addBtnDone: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  addBtnText: {
    fontWeight: '700',
    color: '#FFFFFF',
    fontSize: 12,
  },
  addBtnTextDone: {
    fontWeight: '600',
    color: '#10B981',
    fontSize: 12,
  },
  pressed: {
    opacity: 0.72,
  },
})
