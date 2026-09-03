import React from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  CinematicCard,
  Divider,
  EmptyState,
  Screen,
  ScreenScroll,
  SectionHeader,
  SettingRow,
  SkeletonCard,
  StatusPill,
  StatTile,
  Text,
} from '@/components/ui'
import { usePlatformConnections, usePlaylists } from '@/lib/library'
import { useStatsPackage } from '@/lib/packages'
import { formatNumber, formatRelativeTime } from '@/lib/format'
import type { HomeStackParams } from '@/navigation/HomeNavigator'
import { colors, space } from '@/theme/tokens'
import { goToCreatePlaylist } from '@/navigation/cross-tab'

/**
 * Veri — web `/data` karşılığı: platform bağlantıları + veri durumu.
 *
 * 🔒 GÜVENLİK: bağlantı verisi `usePlatformConnections` üzerinden gelir ve o
 * hook token kolonlarını SEÇMEZ. Bu ekran token'a hiç dokunmaz, dokunamaz.
 *
 * ⚠ Bağlama/koparma AKSİYONU mobilde yok: OAuth akışı deep-link + token
 * değişimi gerektirir, o kendi turudur. Bağlantı kopmuşsa kullanıcı bunu
 * GÖRÜR ve web'e yönlendirilir — sessiz kalmaz (§10: hata durumu tasarlanır).
 */
export function DataScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParams>>()
  const connections = usePlatformConnections()
  const stats = useStatsPackage()
  const playlists = usePlaylists()

  const onRefresh = () => {
    void connections.refetch()
    void stats.refetch()
    void playlists.refetch()
  }

  if (connections.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Could not load connections"
          body="Check your connection and try again."
          action="Try again"
          onAction={onRefresh}
        />
      </Screen>
    )
  }

  const list = connections.data ?? []
  const s = stats.data
  const anyConnected = list.some((c) => c.connected)

  return (
    <Screen>
      <ScreenScroll
        refreshControl={
          <RefreshControl
            refreshing={connections.isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        {/* ── Bağlantı uyarısı: TEK şerit (§3.1 "aynı sorun bir kez uyarır") ── */}
        {!connections.isLoading && !anyConnected ? (
          <CinematicCard style={styles.warning}>
            <View style={styles.warningRow}>
              {/* Uyarı accent DEĞİL, error rengi (§3.1) */}
              <Ionicons name="alert-circle-outline" size={20} color={colors.error} />
              <View style={{ flex: 1 }}>
                <Text variant="body">No platform connected</Text>
                <Text variant="label" color={colors.textSecondary} style={{ marginTop: space[1] }}>
                  New listens are not being saved. Connect from the Rosso website.
                </Text>
              </View>
            </View>
          </CinematicCard>
        ) : null}

        {/* ── Platform bağlantıları ── */}
        <View style={connections.isLoading ? undefined : styles.firstSection}>
          <SectionHeader title="Platform connections" />
          {connections.isLoading ? (
            <SkeletonCard lines={3} height={120} />
          ) : (
            <CinematicCard bezel>
              {list.map((c, i) => (
                <React.Fragment key={c.platform}>
                  {i > 0 ? <Divider /> : null}
                  <SettingRow
                    icon="musical-note-outline"
                    title={c.displayName}
                    subtitle={
                      c.connected
                        ? c.lastSyncedAt
                          ? `synced ${formatRelativeTime(c.lastSyncedAt)}`
                          : // Zaman bilinmiyor ≠ eşitleme yapılmadı. Eskiden
                            // "ilk eşitleme bekleniyor" yazıyordu ve bu, aynı
                            // ekranda binlerce şarkı sayılırken yanlıştı.
                            'Connected'
                        : 'Not connected'
                    }
                    right={
                      <StatusPill
                        label={c.connected ? 'Connected' : 'Not connected'}
                        tone={c.connected ? 'active' : 'error'}
                      />
                    }
                  />
                </React.Fragment>
              ))}
            </CinematicCard>
          )}
        </View>

        {/* ── Veri durumu ── */}
        {s ? (
          <View style={styles.section}>
            <SectionHeader title="Verinde ne var" />
            <View style={styles.tileRow}>
              <StatTile
                value={formatNumber(s.unique_tracks)}
                label="Unique songs"
                style={styles.tile}
              />
              <StatTile
                value={formatNumber(s.unique_artists)}
                label="Unique artists"
                style={styles.tile}
              />
            </View>
            <View style={styles.tileRow}>
              <StatTile
                value={formatNumber((playlists.data ?? []).length)}
                label="Playlist"
                style={styles.tile}
              />
              <StatTile
                value={formatNumber(s.genres.length)}
                label="Unique genres"
                style={styles.tile}
              />
            </View>
          </View>
        ) : null}

        {/* ── Otomasyonlara geçiş ── */}
        <View style={styles.section}>
          <CinematicCard bezel>
            <SettingRow
              icon="repeat-outline"
              title="Automations"
              subtitle="Automatic lists and sync rules"
              onPress={() => goToCreatePlaylist(navigation)}
            />
          </CinematicCard>
        </View>

        <Text variant="label" color={colors.textTertiary} style={styles.note}>
          Connecting and disconnecting platforms is done on the Rosso website
          for safety.
        </Text>
      </ScreenScroll>
    </Screen>
  )
}

const styles = StyleSheet.create({
  warning: { borderColor: colors.error, marginBottom: space[6] },
  warningRow: { flexDirection: 'row', gap: space[3], alignItems: 'flex-start' },
  firstSection: {},
  section: { marginTop: space[8] },
  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[3] },
  tile: { flex: 1 },
  note: { marginTop: space[6], lineHeight: 20 },
})
