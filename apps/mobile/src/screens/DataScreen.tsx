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
      <Screen atmosphere={false}>
        <EmptyState
          tone="error"
          title="Bağlantılar yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
          onAction={onRefresh}
        />
      </Screen>
    )
  }

  const list = connections.data ?? []
  const s = stats.data
  const anyConnected = list.some((c) => c.connected)

  return (
    <Screen atmosphere={false}>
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
                <Text variant="body">Hiçbir platform bağlı değil</Text>
                <Text variant="label" color={colors.textSecondary} style={{ marginTop: space[1] }}>
                  Yeni dinlemelerin kaydedilmiyor. Bağlantıyı Rosso web&apos;den
                  kurabilirsin.
                </Text>
              </View>
            </View>
          </CinematicCard>
        ) : null}

        {/* ── Platform bağlantıları ── */}
        <View style={connections.isLoading ? undefined : styles.firstSection}>
          <SectionHeader title="Platform bağlantıları" />
          {connections.isLoading ? (
            <SkeletonCard lines={3} height={120} />
          ) : (
            <CinematicCard>
              {list.map((c, i) => (
                <React.Fragment key={c.platform}>
                  {i > 0 ? <Divider /> : null}
                  <SettingRow
                    icon="musical-note-outline"
                    title={c.displayName}
                    subtitle={
                      c.connected
                        ? c.lastSyncedAt
                          ? `${formatRelativeTime(c.lastSyncedAt)} eşitlendi`
                          : // Zaman bilinmiyor ≠ eşitleme yapılmadı. Eskiden
                            // "ilk eşitleme bekleniyor" yazıyordu ve bu, aynı
                            // ekranda binlerce şarkı sayılırken yanlıştı.
                            'Bağlı'
                        : 'Bağlı değil'
                    }
                    right={
                      <StatusPill
                        label={c.connected ? 'Bağlı' : 'Bağlı değil'}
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
                label="Farklı şarkı"
                style={styles.tile}
              />
              <StatTile
                value={formatNumber(s.unique_artists)}
                label="Farklı sanatçı"
                style={styles.tile}
              />
            </View>
            <View style={styles.tileRow}>
              <StatTile
                value={formatNumber((playlists.data ?? []).length)}
                label="Çalma listesi"
                style={styles.tile}
              />
              <StatTile
                value={formatNumber(s.genres.length)}
                label="Farklı tür"
                style={styles.tile}
              />
            </View>
          </View>
        ) : null}

        {/* ── Otomasyonlara geçiş ── */}
        <View style={styles.section}>
          <CinematicCard>
            <SettingRow
              icon="repeat-outline"
              title="Otomasyonlar"
              subtitle="Otomatik listeler ve eşitleme kuralları"
              onPress={() => goToCreatePlaylist(navigation)}
            />
          </CinematicCard>
        </View>

        <Text variant="label" color={colors.textTertiary} style={styles.note}>
          Platform bağlama ve koparma işlemleri güvenlik için Rosso web
          üzerinden yapılır.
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
