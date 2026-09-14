/**
 * Playlist Oluştur & Senkronize Et — web `/playlists/create` paritesi.
 *
 * Standartlar:
 * - "Open on web" YASAKTIR. Mobil içinde doğrudan çalışır.
 * - Parametreli üretim: Kural / Dönem seçimi (Bu ay, Bu yıl, Tüm zamanlar).
 * - Şarkı sayısı (25 / 50 / 100) ve Sıralama tercihi (Çalma sayısı / Süre).
 * - "Oluştur & Spotify'a Senkronize Et" butonu ile doğrudan Spotify'a yazar.
 * - Apple-style 0ms tepki ve `haptics.success()` dokunsal geri bildirimi.
 */

import React, { useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import {
  Button,
  Card,
  CinematicCard,
  Divider,
  EmptyState,
  FadeIn,
  PressableCard,
  Screen,
  ScreenScroll,
  SectionHeader,
  SegmentedControl,
  SkeletonCard,
  Text,
  usePressPhysics,
} from '@/components/ui'
import { useAutomations } from '@/lib/library'
import { formatNumber, formatRelativeTime } from '@/lib/format'
import { generateManualPlaylist, upsertPlaylistRule } from '@/lib/api-client'
import { haptics } from '@/theme/physics'
import type { LibraryStackParams } from '@/navigation/LibraryNavigator'
import { colors, radius, shadow, space } from '@/theme/tokens'

type RulePreset = 'month' | 'year' | 'alltime'

export function CreatePlaylistScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LibraryStackParams>>()
  const automations = useAutomations()

  const [preset, setPreset] = useState<RulePreset>('month')
  const [trackCount, setTrackCount] = useState<number>(50)
  const [sortBy, setSortBy] = useState<'plays' | 'duration'>('plays')
  const [customName, setCustomName] = useState('')

  const [isGenerating, setIsGenerating] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const createPhysics = usePressPhysics('control')

  const defaultTitle = useMemo(() => {
    switch (preset) {
      case 'month':
        return "Rosso · This Month's Top"
      case 'year':
        return "Rosso · Best of the Year"
      case 'alltime':
        return 'Rosso · All-Time Heavy Rotation'
    }
  }, [preset])

  const handleGenerate = async () => {
    if (isGenerating) return
    setIsGenerating(true)
    setSuccessMessage(null)
    setErrorMessage(null)
    haptics.selection()

    const today = new Date().toISOString().slice(0, 10)
    const startDate = new Date()
    if (preset === 'month') {
      startDate.setDate(startDate.getDate() - 30)
    } else if (preset === 'year') {
      startDate.setFullYear(startDate.getFullYear() - 1)
    } else {
      startDate.setFullYear(startDate.getFullYear() - 5)
    }
    const fromStr = startDate.toISOString().slice(0, 10)

    try {
      const res = await generateManualPlaylist({
        from: fromStr,
        to: today,
        count: trackCount,
        name: customName.trim() || defaultTitle,
        sortBy,
      })

      if (res.error) {
        setErrorMessage(res.error)
        haptics.warning()
      } else {
        const addedCount = res.result?.trackCount ?? trackCount
        setSuccessMessage(`${addedCount} songs synced to Spotify playlist!`)
        haptics.success()
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Playlist creation failed.')
      haptics.warning()
    } finally {
      setIsGenerating(false)
    }
  }

  const a = automations.data
  const kurallar = [
    { ad: "This month's most played", ruleType: 'top_month' as const, kural: a?.monthly ?? null },
    { ad: "The year’s most played", ruleType: 'top_year' as const, kural: a?.yearly ?? null },
  ]

  const handleToggleRule = async (ruleType: 'top_month' | 'top_year', currentEnabled: boolean) => {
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

  return (
    <Screen>
      <ScreenScroll>
        <FadeIn>
          <Text variant="eyebrow">CUSTOM & AUTOMATION</Text>
          <Text variant="display" style={styles.title} numberOfLines={2}>
            Create Playlist
          </Text>
          <Text variant="body" color={colors.textSecondary} style={styles.lead}>
            Build your personalized Spotify playlist from your real listening history,
            or automate monthly and yearly favorites.
          </Text>
        </FadeIn>

        {/* ── Playlist Oluşturucu Kartı (In-App Generator) ── */}
        <FadeIn delay={40}>
          <View style={styles.section}>
            <SectionHeader title="Generate & Sync to Spotify" />
            <CinematicCard style={styles.generatorCard}>
              {/* Dönem Seçimi */}
              <Text variant="label" color={colors.textSecondary} style={styles.inputLabel}>
                Select listening period
              </Text>
              <SegmentedControl
                label="Period"
                value={preset}
                onChange={(val) => setPreset(val as RulePreset)}
                options={[
                  { value: 'month', label: 'Last 30 Days' },
                  { value: 'year', label: 'Past Year' },
                  { value: 'alltime', label: 'All-Time' },
                ]}
              />

              {/* Şarkı Sayısı Seçici */}
              <Text variant="label" color={colors.textSecondary} style={[styles.inputLabel, { marginTop: space[4] }]}>
                Track count
              </Text>
              <View style={styles.countRow}>
                {[25, 50, 100].map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => {
                      haptics.tap()
                      setTrackCount(c)
                    }}
                    style={[
                      styles.countChip,
                      trackCount === c && styles.countChipActive,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`${c} tracks`}
                  >
                    <Text
                      variant="label"
                      style={[
                        styles.countChipText,
                        trackCount === c && styles.countChipTextActive,
                      ]}
                    >
                      {c} Songs
                    </Text>
                  </Pressable>
                ))}
              </View>

              {/* Sıralama Ölçütü */}
              <Text variant="label" color={colors.textSecondary} style={[styles.inputLabel, { marginTop: space[4] }]}>
                Rank by
              </Text>
              <SegmentedControl
                label="Sort By"
                value={sortBy}
                onChange={(val) => setSortBy(val as 'plays' | 'duration')}
                options={[
                  { value: 'plays', label: 'Play count' },
                  { value: 'duration', label: 'Total duration' },
                ]}
              />

              {/* Playlist İsmi (İsteğe bağlı) */}
              <Text variant="label" color={colors.textSecondary} style={[styles.inputLabel, { marginTop: space[4] }]}>
                Playlist Name
              </Text>
              <TextInput
                value={customName}
                onChangeText={setCustomName}
                placeholder={defaultTitle}
                placeholderTextColor={colors.textTertiary}
                style={styles.textInput}
              />

              {/* Bildirim Mesajları */}
              {successMessage ? (
                <View style={styles.successBanner}>
                  <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                  <Text variant="label" style={styles.successText}>
                    {successMessage}
                  </Text>
                </View>
              ) : null}

              {errorMessage ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={18} color="#EF4444" />
                  <Text variant="label" style={styles.errorText}>
                    {errorMessage}
                  </Text>
                </View>
              ) : null}

              {/* Oluştur & Senkronize Et Butonu */}
              <Pressable
                onPress={handleGenerate}
                disabled={isGenerating}
                {...createPhysics.handlers}
                style={({ pressed }) => [
                  styles.createBtn,
                  isGenerating && styles.createBtnDisabled,
                  createPhysics.style,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Create and Sync to Spotify"
              >
                {isGenerating ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Ionicons name="sparkles" size={17} color="#FFFFFF" />
                    <Text variant="body" style={styles.createBtnText}>
                      Oluştur & Spotify'a Senkronize Et
                    </Text>
                  </>
                )}
              </Pressable>
            </CinematicCard>
          </View>
        </FadeIn>

        {/* ── Hızlı Keşif Yolları ── */}
        <FadeIn delay={60}>
          <View style={styles.section}>
            <SectionHeader title="Ready-made collections" />
            <View style={{ gap: space[3] }}>
              <YolKarti
                icon="color-palette-outline"
                title="Rosso's Picks (Moments)"
                desc="3am, Night Drive, Focus… curated from your day"
                onPress={() => navigation.navigate('Mood')}
              />
              <YolKarti
                icon="heart-outline"
                title="Start from liked songs"
                desc="Look back through songs you have saved"
                onPress={() => navigation.navigate('LikedSongs')}
              />
            </View>
          </View>
        </FadeIn>

        {/* ── Otomasyonlar (Uygulama İçi Yönetim) ── */}
        <FadeIn delay={80}>
          <View style={styles.section}>
            <SectionHeader title="Your automatic lists" />
            {automations.isLoading ? (
              <SkeletonCard lines={2} height={120} />
            ) : automations.isError ? (
              <EmptyState
                tone="error"
                title="Could not load automations"
                body="Check your connection and try again."
                action="Try again"
                onAction={() => void automations.refetch()}
              />
            ) : (
              <CinematicCard>
                {kurallar.map((k, i) => {
                  const isEnabled = Boolean(k.kural?.enabled)
                  return (
                    <View key={k.ad} style={[styles.ruleRow, i > 0 && styles.ruleRowSpaced]}>
                      <View style={{ flex: 1 }}>
                        <Text variant="body">{k.ad}</Text>
                        <Text
                          variant="label"
                          color={colors.textTertiary}
                          style={{ marginTop: 2 }}
                        >
                          {k.kural
                            ? [
                                isEnabled ? 'Active' : 'Paused',
                                `${formatNumber(k.kural.trackCount)} songs`,
                                k.kural.lastRunAt
                                  ? `ran ${formatRelativeTime(k.kural.lastRunAt)}`
                                  : 'Scheduled',
                              ].join(' · ')
                            : 'Tap to activate'}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => handleToggleRule(k.ruleType, isEnabled)}
                        style={[
                          styles.ruleToggleBtn,
                          isEnabled && styles.ruleToggleBtnActive,
                        ]}
                        accessibilityRole="switch"
                        accessibilityState={{ checked: isEnabled }}
                      >
                        <Text
                          variant="label"
                          style={[
                            styles.ruleToggleText,
                            isEnabled && styles.ruleToggleTextActive,
                          ]}
                        >
                          {isEnabled ? 'Turn Off' : 'Turn On'}
                        </Text>
                      </Pressable>
                    </View>
                  )
                })}
              </CinematicCard>
            )}
          </View>
        </FadeIn>
      </ScreenScroll>
    </Screen>
  )
}

function YolKarti({
  icon,
  title,
  desc,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  desc: string
  onPress: () => void
}) {
  return (
    <PressableCard style={styles.yol} onPress={onPress} accessibilityLabel={`${title} — ${desc}`}>
      <View style={styles.yolIcon}>
        <Ionicons name={icon} size={20} color={colors.accent} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="heading" numberOfLines={1}>
          {title}
        </Text>
        <Text
          variant="label"
          color={colors.textTertiary}
          numberOfLines={2}
          style={{ marginTop: 2 }}
        >
          {desc}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
    </PressableCard>
  )
}

const styles = StyleSheet.create({
  title: { marginTop: space[1] },
  lead: { marginTop: space[3], lineHeight: 22 },
  section: { marginTop: space[6] },
  generatorCard: {
    padding: space[4],
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  inputLabel: {
    marginBottom: space[2],
    fontWeight: '600',
  },
  countRow: {
    flexDirection: 'row',
    gap: space[2],
  },
  countChip: {
    flex: 1,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countChipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  countChipText: {
    color: colors.textSecondary,
    fontWeight: '600',
  },
  countChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  textInput: {
    height: 42,
    backgroundColor: colors.bgSunken,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    paddingHorizontal: space[3],
    color: colors.textPrimary,
    fontSize: 15,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    marginTop: space[5],
    ...shadow.card,
  },
  createBtnDisabled: {
    opacity: 0.6,
  },
  createBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    borderRadius: radius.md,
    padding: space[3],
    marginTop: space[4],
  },
  successText: {
    color: '#10B981',
    fontWeight: '600',
    flex: 1,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: radius.md,
    padding: space[3],
    marginTop: space[4],
  },
  errorText: {
    color: '#EF4444',
    fontWeight: '600',
    flex: 1,
  },
  yol: { flexDirection: 'row', alignItems: 'center', gap: space[4], minHeight: 80 },
  yolIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceHi,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  ruleRowSpaced: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  ruleToggleBtn: {
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  ruleToggleBtnActive: {
    backgroundColor: colors.accentSubtle,
    borderColor: colors.accent,
  },
  ruleToggleText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  ruleToggleTextActive: {
    color: colors.accent,
    fontWeight: '700',
  },
  pressed: { opacity: 0.72 },
})
