import React from 'react'
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { Text } from '@/components/ui'
import { colors, radius, space } from '@/theme/tokens'

/** Dokunma hedefi ≥44pt (design.md §6). */
const MIN_TOUCH = 44

/**
 * Chrome'un KAPLADIĞI yükseklikler — safe-area HARİÇ (§9.1 sözleşmesi).
 *
 * 🔴 Bu iki sabit B1'in çözümünün kalbi: chrome kendi ölçüsünü **yayınlar**,
 *    `StageFrame` safe-area'yı ekleyip `RecapCardFrame`'e padding olarak
 *    geçirir. Kartlar artık kendi başına hesap yapmaz.
 *
 * ⚠ Chrome'un düzeni değişirse BU DEĞERLER de değişmeli. Aksi hâlde yorum
 *   yine gerçeği anlatmaz — B1'in tekrarı olur.
 *
 * Üst  = kapatma düğmesi (space[2] + 44) + story-bar (3px çubuk + space[2]
 *        alt boşluk + space[1] iç boşluk ≈ 22)
 * Alt  = sayaç (space[3] üst boşluk + ~16 metin + space[3] alt) ≈ 40
 */
export const RECAP_CHROME_TOP = 8 + MIN_TOUCH + 22
export const RECAP_CHROME_BOTTOM = 40
const HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 }

interface StoryBarProps {
  keys: string[]
  index: number
  onGo: (i: number) => void
  style?: StyleProp<ViewStyle>
}

/**
 * Üst story-bar — tıklanabilir segmentler (web recap-deck §5).
 * İnce çubuk görünür; dokunma alanı dikeyde genişletilir.
 */
export function RecapStoryBar({ keys, index, onGo, style }: StoryBarProps) {
  if (keys.length <= 1) return null

  return (
    <View style={[styles.storyBar, style]} accessibilityRole="tablist">
      {keys.map((key, i) => {
        const seen = i <= index
        const active = i === index
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityLabel={`${i + 1}. karta git`}
            accessibilityState={{ selected: active }}
            onPress={() => onGo(i)}
            hitSlop={HIT_SLOP}
            style={styles.segmentPressable}
          >
            <View
              style={[
                styles.segment,
                seen && styles.segmentSeen,
                active && styles.segmentActive,
              ]}
            />
          </Pressable>
        )
      })}
    </View>
  )
}

interface CloseButtonProps {
  onPress: () => void
  topInset: number
}

export function RecapStoryClose({ onPress, topInset }: CloseButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Recap arşivine dön"
      hitSlop={HIT_SLOP}
      style={[styles.closeBtn, { top: topInset + space[2] }]}
    >
      <Ionicons name="close" size={24} color={colors.textPrimary} />
    </Pressable>
  )
}

interface NavZonesProps {
  index: number
  total: number
  onPrev: () => void
  onNext: () => void
  isLastCard: boolean
  /** Basılı tutma durumu — otomatik ilerlemeyi duraklatır (K4). */
  onHoldChange?: (held: boolean) => void
}

/**
 * Sol/sağ tap-zone — yan ok butonu yok (web ile aynı).
 * Geniş alan: başparmakla rahat gezinme.
 */
export function RecapStoryNavZones({
  index,
  total,
  onPrev,
  onNext,
  isLastCard,
  onHoldChange,
}: NavZonesProps) {
  if (total <= 1) return null

  /*
   * 🔴 K4 (2026-08-14) — BASILI TUTUNCA DURAKLA (§1 Jakob's Law).
   *
   * ⚠ Neden `onLongPress` + `onPressOut`, neden Pan jesti değil: kartlar
   *   yatay `FlatList` içinde yaşıyor. Buraya bir Pan jesti koymak
   *   liste kaydırmasıyla kavga ederdi (`apple-design` §10: aynı işi
   *   yapan iki tanıyıcı yarıştırılmaz). `onLongPress` kaydırmayı
   *   engellemez — parmak hareket ederse RN zaten uzun-basmayı iptal eder.
   *
   * ⚠ `delayLongPress={220}`: varsayılan 500ms, bir story kartı için çok
   *   geç — kullanıcı okumak isteyip beklerken kart kayıp gidiyordu.
   *   220ms, kasıtlı basma ile sıradan dokunuşu ayırmaya yeter.
   *
   * ⚠ `onPressOut` HER durumda duraklamayı kaldırır (uzun basma olmasa
   *   bile) — aksi hâlde tek bir kaçırılan olay deck'i kalıcı dondururdu.
   */
  const tut = {
    onLongPress: () => onHoldChange?.(true),
    onPressOut: () => onHoldChange?.(false),
    delayLongPress: 220,
  }

  return (
    <View style={styles.navZones} pointerEvents="box-none">
      <Pressable
        style={styles.navZoneLeft}
        accessibilityRole="button"
        accessibilityLabel="Önceki kart"
        accessibilityHint="Basılı tutarak duraklat"
        accessibilityState={{ disabled: index === 0 }}
        disabled={index === 0}
        onPress={onPrev}
        {...tut}
      />
      <Pressable
        style={styles.navZoneRight}
        accessibilityRole="button"
        accessibilityLabel={isLastCard ? 'Recap arşivine dön' : 'Sonraki kart'}
        accessibilityHint="Basılı tutarak duraklat"
        onPress={onNext}
        {...tut}
      />
    </View>
  )
}

interface FooterProps {
  index: number
  total: number
  bottomInset: number
}

export function RecapStoryFooter({ index, total, bottomInset }: FooterProps) {
  return (
    <View
      style={[styles.footer, { paddingBottom: Math.max(bottomInset, space[3]) }]}
      accessibilityLabel={`Kart ${index + 1} / ${total}`}
    >
      <Text variant="eyebrow" color={colors.textTertiary}>
        {index + 1} / {total}
      </Text>
    </View>
  )
}

/** Chrome katmanı — safe-area + overlay düzeni. */
export function RecapStoryChrome({
  cardKeys,
  index,
  total,
  onGo,
  onPrev,
  onNext,
  onClose,
  isLastCard,
  onHoldChange,
}: {
  cardKeys: string[]
  index: number
  total: number
  onGo: (i: number) => void
  onPrev: () => void
  onNext: () => void
  onClose: () => void
  isLastCard: boolean
  /** Basılı tutma → otomatik ilerleme duraklar (K4). */
  onHoldChange?: (held: boolean) => void
}) {
  const insets = useSafeAreaInsets()

  return (
    <View style={styles.chromeRoot} pointerEvents="box-none">
      <RecapStoryClose onPress={onClose} topInset={insets.top} />
      <RecapStoryBar
        keys={cardKeys}
        index={index}
        onGo={onGo}
        style={{ paddingTop: insets.top + space[2] + MIN_TOUCH }}
      />
      <RecapStoryNavZones
        index={index}
        total={total}
        onPrev={onPrev}
        onNext={onNext}
        isLastCard={isLastCard}
        onHoldChange={onHoldChange}
      />
      <RecapStoryFooter index={index} total={total} bottomInset={insets.bottom} />
    </View>
  )
}

const styles = StyleSheet.create({
  chromeRoot: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
  },
  storyBar: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: space[4],
    paddingBottom: space[2],
  },
  segmentPressable: {
    flex: 1,
    minHeight: MIN_TOUCH,
    alignItems: 'stretch',
    justifyContent: 'flex-end',
    paddingBottom: space[1],
  },
  segment: {
    height: 3,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
  },
  segmentSeen: {
    backgroundColor: colors.accentSubtle,
  },
  segmentActive: {
    backgroundColor: colors.accent,
    height: 4,
  },
  closeBtn: {
    position: 'absolute',
    left: space[3],
    zIndex: 3,
    minWidth: MIN_TOUCH,
    minHeight: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: 'rgba(10, 9, 16, 0.55)',
  },
  navZones: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    zIndex: 1,
  },
  navZoneLeft: {
    width: '38%',
    minHeight: MIN_TOUCH,
  },
  navZoneRight: {
    flex: 1,
    minHeight: MIN_TOUCH,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingTop: space[3],
    zIndex: 2,
  },
})
