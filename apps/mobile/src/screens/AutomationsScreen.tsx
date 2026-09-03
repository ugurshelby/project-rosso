import React from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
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
import { colors, space } from '@/theme/tokens'

/**
 * Otomasyonlar — web `/settings/automations` karşılığı (okuma).
 *
 * Kaynak: `auto_playlist_rules` (aylık + yıllık).
 *
 * ⚠ Web denetim dersi (2026-07-21): eski kod yalnız `top_month` çekiyordu,
 * yıllık motor UI'da hiç görünmüyordu. Mobil İKİSİNİ de gösterir.
 *
 * ⚠ Kural AÇMA/KAPAMA mobilde yok: kural değişikliği bir sonraki cron turunda
 * kullanıcının Spotify hesabına playlist YAZAR — dış etkisi olan bir yazma
 * işlemi. Okuma turunda bunu yarım açmak yerine durumu net gösterip web'e
 * bırakıyoruz.
 *
 * 🗑 "Eşitleme kuralları" (sync_rules) bölümü 2026-08-26'da kaldırıldı —
 * web tarafında da kaldırıldı (bkz. `worker/RAILWAY.md` §6).
 */
export function AutomationsScreen() {
  const automations = useAutomations()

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
            body="Automatic monthly/yearly lists are set up on the Rosso website."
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
              />
              <Divider />
              <RuleRow
                title="The year’s most played"
                subtitle="Updates at the end of each year"
                rule={data?.yearly ?? null}
              />
            </CinematicCard>

            <Text variant="label" color={colors.textTertiary} style={styles.note}>
              Turning rules on and off and creating new ones is done on the Rosso website
              — those actions write playlists to your Spotify account.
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
}: {
  title: string
  subtitle: string
  rule: AutoPlaylistRule | null
}) {
  const enabled = Boolean(rule?.enabled)
  const detail = rule
    ? [
        `${formatNumber(rule.trackCount)} songs`,
        rule.lastRunAt ? `ran ${formatRelativeTime(rule.lastRunAt)}` : 'Has not run yet',
      ].join(' · ')
    : 'Not set up'

  return (
    <View style={styles.ruleRow}>
      <View style={styles.ruleHead}>
        <View style={{ flex: 1 }}>
          <Text variant="body">{title}</Text>
          <Text variant="label" color={colors.textTertiary} style={{ marginTop: 2 }}>
            {subtitle}
          </Text>
        </View>
        <StatusPill
          label={rule ? (enabled ? 'On' : 'Off') : 'Yok'}
          tone={rule ? (enabled ? 'active' : 'neutral') : 'neutral'}
        />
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
  note: { marginTop: space[6], lineHeight: 20 },
})
