import React from 'react'
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native'
import {
  CinematicCard,
  Divider,
  EmptyState,
  Screen,
  ScreenScroll,
  SectionHeader,
  SkeletonCard,
  StatusPill,
  Text,
} from '@/components/ui'
import { useAutomations, type AutoPlaylistRule } from '@/lib/library'
import { formatNumber, formatRelativeTime } from '@/lib/format'
import { upsertPlaylistRule } from '@/lib/api-client'
import { haptics } from '@/theme/physics'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Otomasyonlar — web `/settings/automations` karşılığı.
 *
 * Mobil içinden doğrudan kuralları açıp kapatabilir ve yönetebilir.
 * "Open on web" zorunluluğu kaldırılmıştır.
 */
export function AutomationsScreen() {
  const automations = useAutomations()

  const handleToggle = async (ruleType: 'top_month' | 'top_year', currentEnabled: boolean) => {
    haptics.selection()
    try {
      await upsertPlaylistRule({
        rule_type: ruleType,
        enabled: !currentEnabled,
        track_count: 50,
      })
      void automations.refetch()
      haptics.success()
    } catch {
      haptics.warning()
    }
  }

  if (automations.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Could not load automations"
          body="Check your connection and try again."
          action="Try again"
          onAction={() => void automations.refetch()}
        />
      </Screen>
    )
  }

  const data = automations.data
  const hasAnything = Boolean(data?.monthly || data?.yearly)

  return (
    <Screen>
      <ScreenScroll
        refreshControl={
          <RefreshControl
            refreshing={automations.isRefetching}
            onRefresh={() => void automations.refetch()}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        {automations.isLoading ? (
          <View style={{ gap: space[3] }}>
            <SkeletonCard lines={3} height={140} />
            <SkeletonCard lines={3} height={140} />
          </View>
        ) : !hasAnything ? (
          <EmptyState
            icon="repeat-outline"
            title="You have not set up automations yet"
            body="Activate automatic playlists to keep your Spotify synced with your latest favorites."
          />
        ) : (
          <>
            {/* ── Otomatik listeler ── */}
            <SectionHeader title="Otomatik listeler" />
            <CinematicCard bezel>
              <RuleRow
                title="This month's most played"
                subtitle="Updates at the start of each month"
                rule={data?.monthly ?? null}
                onToggle={() =>
                  handleToggle('top_month', Boolean(data?.monthly?.enabled))
                }
              />
              <Divider />
              <RuleRow
                title="The year’s most played"
                subtitle="Updates at the end of each year"
                rule={data?.yearly ?? null}
                onToggle={() =>
                  handleToggle('top_year', Boolean(data?.yearly?.enabled))
                }
              />
            </CinematicCard>

            <Text variant="label" color={colors.textTertiary} style={styles.note}>
              Active rules automatically sync to your Spotify account at scheduled intervals.
            </Text>
          </>
        )}
      </ScreenScroll>
    </Screen>
  )
}

function RuleRow({
  title,
  subtitle,
  rule,
  onToggle,
}: {
  title: string
  subtitle: string
  rule: AutoPlaylistRule | null
  onToggle: () => void
}) {
  const enabled = Boolean(rule?.enabled)
  const detail = rule
    ? [
        `${formatNumber(rule.trackCount)} songs`,
        rule.lastRunAt ? `ran ${formatRelativeTime(rule.lastRunAt)}` : 'Scheduled',
      ].join(' · ')
    : 'Tap to activate'

  return (
    <View style={styles.ruleRow}>
      <View style={styles.ruleHead}>
        <View style={{ flex: 1 }}>
          <Text variant="body">{title}</Text>
          <Text variant="label" color={colors.textTertiary} style={{ marginTop: 2 }}>
            {subtitle}
          </Text>
        </View>
        <Pressable
          onPress={onToggle}
          style={[styles.toggleBtn, enabled && styles.toggleBtnOn]}
          accessibilityRole="switch"
          accessibilityState={{ checked: enabled }}
        >
          <StatusPill
            label={rule ? (enabled ? 'On' : 'Off') : 'Activate'}
            tone={rule ? (enabled ? 'active' : 'neutral') : 'neutral'}
          />
        </Pressable>
      </View>
      <Text variant="eyebrow" style={{ marginTop: space[3] }}>
        {detail}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  ruleRow: { paddingVertical: space[3] },
  ruleHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3] },
  toggleBtn: {
    borderRadius: radius.full,
  },
  toggleBtnOn: {
    opacity: 1,
  },
  note: { marginTop: space[6], lineHeight: 20 },
})
