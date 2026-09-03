import React from 'react'
import { StyleSheet, View } from 'react-native'
import { PressableCard, Text } from '@/components/ui'
import { formatPeriodLabel } from '@/lib/format'
import { colors, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

type FeaturedVariant =
  | 'monthly'
  | 'yearly'
  | 'monthly-empty'
  | 'yearly-empty'
  | 'yearly-pending'

const EYEBROWS: Record<FeaturedVariant, string> = {
  monthly: 'Latest monthly',
  yearly: 'Latest yearly',
  'monthly-empty': 'Latest monthly',
  'yearly-empty': 'Latest yearly',
  'yearly-pending': 'Latest yearly',
}

/**
 * "En Son" öne çıkan recap kartı — web `recapCard` grid karşılığı.
 */
export function RecapFeaturedCard({
  variant,
  periodLabel,
  emptyText,
  onPress,
}: {
  variant: FeaturedVariant
  periodLabel?: string
  emptyText?: string
  onPress?: () => void
}) {
  const interactive = variant === 'monthly' || variant === 'yearly'

  const content = (
    <View style={styles.inner}>
      <Text variant="eyebrow" color={colors.accent} style={styles.eyebrow}>
        {EYEBROWS[variant]}
      </Text>
      {interactive ? (
        <>
          <Text variant="heading" style={styles.title} numberOfLines={2}>
            {formatPeriodLabel(periodLabel ?? '')}
          </Text>
          <Text variant="eyebrow" color={colors.accent} style={styles.cta}>Open →</Text>
        </>
      ) : (
        <Text variant="body" color={colors.textTertiary} style={styles.emptyText}>
          {emptyText}
        </Text>
      )}
    </View>
  )

  if (interactive) {
    return (
      <PressableCard
        style={variant === 'monthly' ? styles.cardMonthly : styles.cardYearly}
        onPress={onPress!}
        accessibilityLabel={`Open ${formatPeriodLabel(periodLabel ?? '')} Recap`}
      >
        {content}
      </PressableCard>
    )
  }

  return (
    <View style={styles.cardEmpty}>
      {content}
    </View>
  )
}

const styles = StyleSheet.create({
  cardMonthly: {
    flex: 1,
    minHeight: 132,
    borderTopWidth: 2,
    borderTopColor: colors.accent,
  },
  cardYearly: {
    flex: 1,
    minHeight: 132,
    borderTopWidth: 2,
    borderTopColor: colors.borderStrong,
  },
  cardEmpty: {
    flex: 1,
    minHeight: 132,
    borderTopWidth: 2,
    borderTopColor: colors.border,
    opacity: 0.65,
  },
  inner: {
    flex: 1,
    gap: space[3],
    justifyContent: 'space-between',
    paddingVertical: space[2],
  },
  eyebrow: { letterSpacing: 2 },
  title: {
    // Kimlik fontu — Recap arşivinin öne çıkan kartı bir "kapak"tır (§20.1).
    fontFamily: fontFamily.display,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: 0.5,
    marginTop: space[2],
  },
  cta: { marginTop: 'auto', letterSpacing: 1 },
  emptyText: {
    marginTop: space[2],
    lineHeight: 20,
  },
})
