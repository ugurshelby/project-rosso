import React, { useEffect, useState } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import { recapCardChrome } from '../recap-card-chrome'
import type { RecapAlbum } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { colors, fontSize, space } from '@/theme/tokens'

export function RecapTopAlbumsCard({ albums }: { albums: RecapAlbum[] }) {
  const reduced = usePrefersReducedMotion()
  const rows = albums.slice(0, 5)

  return (
    <RecapCardFrame style={recapCardChrome.pad}>
      <RecapCardGlow />
      <Text style={styles.eyebrow}>BAŞTAN SONA DİNLEDİKLERİN</Text>
      <View style={styles.list}>
        {rows.map((a, i) => (
          <AlbumRow
            key={`${a.album}-${a.artist}`}
            album={a}
            rank={i + 1}
            showDivider={i > 0}
            delay={50 * (i + 1)}
            reduced={reduced}
          />
        ))}
      </View>
    </RecapCardFrame>
  )
}

function AlbumRow({
  album,
  rank,
  showDivider,
  delay,
  reduced,
}: {
  album: RecapAlbum
  rank: number
  showDivider: boolean
  delay: number
  reduced: boolean
}) {
  /**
   * `useState` başlatıcısı — `useRef(new Animated.Value(…)).current` her
   * render'da yeni bir nesne kurar (ref onu atsa da kurulum maliyeti ödenir)
   * ve React 19'da render sırasında ref okumak kural ihlali sayılır.
   * Aynı desen `ui/marquee.tsx` ve `ui/states.tsx`'te de kullanılıyor.
   *
   * Davranış eşdeğer: başlatıcı yalnız ilk render'da koşar, `reduced`
   * sonradan değişirse aşağıdaki effect zaten erken dönüyor — yani iki
   * kalıpta da değer ilk kurulduğu gibi kalır.
   */
  const [opacity] = useState(() => new Animated.Value(reduced ? 1 : 0))
  const [translateX] = useState(() => new Animated.Value(reduced ? 0 : -14))

  useEffect(() => {
    if (reduced) return
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 260, delay, useNativeDriver: true }),
      Animated.spring(translateX, { toValue: 0, stiffness: 380, damping: 34, delay, useNativeDriver: true }),
    ]).start()
  }, [reduced, delay, opacity, translateX])

  return (
    <Animated.View
      style={[
        styles.row,
        showDivider && styles.rowDivider,
        { opacity, transform: [{ translateX }] },
      ]}
    >
      <Text style={styles.rank}>{String(rank).padStart(2, '0')}</Text>
      <View style={styles.info}>
        <Text style={styles.album}>{album.album}</Text>
        <Text style={styles.artist}>{album.artist}</Text>
      </View>
      <Text style={styles.hours}>
        {album.hours.toFixed(1)}
        <Text style={styles.hoursUnit}> SA</Text>
      </Text>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
    marginBottom: space[6],
  },
  list: { flex: 1, gap: space[4] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingVertical: space[2],
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  rank: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textTertiary,
    width: 24,
  },
  info: { flex: 1, minWidth: 0 },
  album: {
    fontSize: fontSize.base,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  artist: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  hours: {
    fontSize: fontSize.lg,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  hoursUnit: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
  },
})
