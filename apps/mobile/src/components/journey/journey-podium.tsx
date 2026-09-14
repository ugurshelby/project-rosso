import React from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { CoverArt } from '@/components/cover-art'
import { Text } from '@/components/ui'
import { podiumTitleLineClamp } from '@/lib/journey-immersive-scroll'
import { displayTrackTitle } from '@/lib/journey-display-title'
import type { JourneyCover } from '@/lib/journey-types'
import { colors, radius, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

/**
 * Hiyerarşik Kapak Konstelasyonu (That Year's Faces) — recap-journey-design.md §10.2.
 * 1. Parça (Apex) önde ve büyük (1:1 squircle, 1px ışık kenarı, ortam ışıması).
 * 2. ve 3. parçalar arkada asimetrik basamaklanır.
 */
export function JourneyPodium({
  covers,
  accentColor,
}: {
  covers: [JourneyCover, JourneyCover, JourneyCover]
  accentColor: string
}) {
  const { width: windowWidth } = useWindowDimensions()
  const [first, second, third] = covers

  const availableWidth = Math.max(260, windowWidth - 72)
  const sideSize = Math.max(72, Math.min(84, Math.floor(availableWidth * 0.25)))
  const apexSize = Math.max(118, Math.min(134, Math.floor(availableWidth * 0.40)))

  return (
    <View style={styles.constellation} accessibilityLabel="That year's top tracks constellation">
      {/* 2. Parça — Sol basamak */}
      <PodiumSlot
        rank={2}
        cover={second}
        size={sideSize}
        side="left"
        accentColor={accentColor}
      />

      {/* 1. Parça (Apex) — Merkez Kahraman */}
      <PodiumSlot
        rank={1}
        cover={first}
        size={apexSize}
        isApex
        accentColor={accentColor}
      />

      {/* 3. Parça — Sağ basamak (Asimetrik) */}
      <PodiumSlot
        rank={3}
        cover={third}
        size={sideSize}
        side="right"
        accentColor={accentColor}
      />
    </View>
  )
}

function PodiumSlot({
  rank,
  cover,
  size,
  isApex,
  side,
  accentColor,
}: {
  rank: number
  cover: JourneyCover
  size: number
  isApex?: boolean
  side?: 'left' | 'right'
  accentColor: string
}) {
  const titleClamp = podiumTitleLineClamp()
  const title = displayTrackTitle(cover.title)

  return (
    <View
      style={[
        styles.slot,
        side === 'left' && styles.slotLeft,
        side === 'right' && styles.slotRight,
        isApex && styles.slotApex,
        { minWidth: titleClamp.minWidth },
      ]}
    >
      <View
        style={[
          styles.artFrame,
          { width: size, height: size },
          isApex
            ? [
                styles.artApexFrame,
                {
                  shadowColor: accentColor,
                  borderColor: 'rgba(255, 255, 255, 0.25)',
                },
              ]
            : styles.artSideFrame,
        ]}
      >
        <CoverArt
          url={cover.imageUrl}
          trackId={cover.trackId}
          title={cover.title}
          subtitle={cover.artist}
          size={size}
          radius={isApex ? radius.lg : radius.md}
        />

        {/* 1px Üst Işık Kenarı (Apex için) */}
        {isApex ? <View style={styles.apexLightRim} /> : null}

        {/* Sıralama Rozeti */}
        <View
          style={[
            styles.rankBadge,
            isApex
              ? [styles.rankBadgeApex, { backgroundColor: accentColor }]
              : styles.rankBadgeSide,
          ]}
        >
          <Text
            variant="eyebrow"
            color={isApex ? '#FFFFFF' : colors.textPrimary}
            style={isApex ? styles.rankTextApex : styles.rankTextSide}
          >
            #{rank}
          </Text>
        </View>
      </View>

      <Text
        variant={isApex ? 'heading' : 'label'}
        numberOfLines={titleClamp.numberOfLines}
        style={[styles.trackTitle, isApex && styles.titleApex]}
      >
        {title}
      </Text>

      <Text
        variant="eyebrow"
        color={colors.textTertiary}
        numberOfLines={1}
        style={styles.artistName}
      >
        {cover.artist}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  constellation: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: space[2],
    marginTop: space[4],
    paddingBottom: space[3],
  },
  slot: {
    flex: 1,
    alignItems: 'center',
    minWidth: 0,
    gap: space[2],
  },
  slotLeft: {
    transform: [{ translateY: 14 }],
    zIndex: 1,
    opacity: 0.9,
  },
  slotRight: {
    transform: [{ translateY: 22 }], // Asimetrik basamaklama
    zIndex: 2,
    opacity: 0.88,
  },
  slotApex: {
    flex: 1.25,
    zIndex: 5,
  },
  artFrame: {
    position: 'relative',
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  artApexFrame: {
    borderRadius: radius.lg,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  artSideFrame: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  apexLightRim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    zIndex: 3,
  },
  rankBadge: {
    position: 'absolute',
    top: space[1],
    left: space[1],
    paddingHorizontal: space[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
    zIndex: 4,
  },
  rankBadgeApex: {
    paddingHorizontal: space[2] + 2,
    paddingVertical: 3,
    borderRadius: radius.md,
  },
  rankBadgeSide: {
    backgroundColor: 'rgba(10, 9, 16, 0.75)',
  },
  rankTextApex: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  rankTextSide: {
    fontSize: 10,
    fontWeight: '600',
  },
  trackTitle: {
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 2,
  },
  titleApex: {
    fontSize: 15,
    lineHeight: 20,
    fontFamily: fontFamily.socialBold,
  },
  artistName: {
    textAlign: 'center',
    fontSize: 11,
  },
})

