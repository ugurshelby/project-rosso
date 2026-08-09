import React from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import {
  CinematicCard,
  Divider,
  EmptyState,
  ListRow,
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
 * İki kaynak: `auto_playlist_rules` (aylık + yıllık) ve `sync_rules`.
 *
 * ⚠ Web denetim dersi (2026-07-21): eski kod yalnız `top_month` çekiyordu,
 * yıllık motor UI'da hiç görünmüyordu. Mobil İKİSİNİ de gösterir.
 *
 * ⚠ Kural AÇMA/KAPAMA mobilde yok: kural değişikliği bir sonraki cron turunda
 * kullanıcının Spotify hesabına playlist YAZAR — dış etkisi olan bir yazma
 * işlemi. Okuma turunda bunu yarım açmak yerine durumu net gösterip web'e
 * bırakıyoruz.
 */
export function AutomationsScreen() {
  const automations = useAutomations()

  if (automations.isError) {
    return (
      <Screen atmosphere={false}>
        <EmptyState
          tone="error"
          title="Otomasyonlar yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
          onAction={() => void automations.refetch()}
        />
      </Screen>
    )
  }

  const data = automations.data
  const syncRules = data?.syncRules ?? []
  const hasAnything = Boolean(data?.monthly || data?.yearly || syncRules.length > 0)

  return (
    <Screen atmosphere={false}>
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
            title="Henüz otomasyon kurmadın"
            body="Otomatik aylık/yıllık listeler ve eşitleme kuralları Rosso web'den kurulur."
          />
        ) : (
          <>
            {/* ── Otomatik listeler ── */}
            <SectionHeader title="Otomatik listeler" />
            <CinematicCard>
              <RuleRow
                title="Ayın en çok dinlenenleri"
                subtitle="Her ay başında güncellenir"
                rule={data?.monthly ?? null}
              />
              <Divider />
              <RuleRow
                title="Yılın en çok dinlenenleri"
                subtitle="Her yıl sonunda güncellenir"
                rule={data?.yearly ?? null}
              />
            </CinematicCard>

            {/* ── Eşitleme kuralları ── */}
            {syncRules.length > 0 ? (
              <View style={styles.section}>
                <SectionHeader title={`Eşitleme kuralları (${formatNumber(syncRules.length)})`} />
                <CinematicCard>
                  {syncRules.map((r, i) => (
                    <React.Fragment key={r.id}>
                      {i > 0 ? <Divider /> : null}
                      <ListRow
                        title={r.playlistName ?? 'Adsız liste'}
                        subtitle={
                          r.lastSyncedAt
                            ? `${formatRelativeTime(r.lastSyncedAt)} eşitlendi`
                            : 'Henüz eşitlenmedi'
                        }
                        value={undefined}
                      />
                      <View style={styles.pillRow}>
                        <StatusPill
                          label={r.enabled ? 'Açık' : 'Kapalı'}
                          tone={r.enabled ? 'active' : 'neutral'}
                        />
                      </View>
                    </React.Fragment>
                  ))}
                </CinematicCard>
              </View>
            ) : null}

            <Text variant="label" color={colors.textTertiary} style={styles.note}>
              Kuralları açıp kapatmak ve yeni kural kurmak Rosso web üzerinden
              yapılır — bu işlemler Spotify hesabına liste yazar.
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
        `${formatNumber(rule.trackCount)} şarkı`,
        rule.lastRunAt ? `${formatRelativeTime(rule.lastRunAt)} çalıştı` : 'Henüz çalışmadı',
      ].join(' · ')
    : 'Kurulmadı'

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
          label={rule ? (enabled ? 'Açık' : 'Kapalı') : 'Yok'}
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
  section: { marginTop: space[8] },
  ruleRow: { paddingVertical: space[3] },
  ruleHead: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3] },
  pillRow: { paddingBottom: space[3] },
  note: { marginTop: space[6], lineHeight: 20 },
})
