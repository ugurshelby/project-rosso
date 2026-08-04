import React, { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Card, EmptyState, Loading, Screen, Text } from '@/components/ui'
import { useConversations, useSuggestions, type Suggestion, type ConversationRow } from '@/lib/queries'
import type { SocialStackParams } from '@/navigation/SocialNavigator'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Keşif + Mesajlar (design.md §5: iki yakın akış TEK sekmede, segment ile).
 * M6: Keşif = get_suggestions gerçek kartlar · Mesajlar = sohbet listesi.
 * Sohbet satırına dokununca ChatScreen'e push (mesaj gönderme — SocialNavigator).
 */
type SocialNav = NativeStackNavigationProp<SocialStackParams, 'SocialMain'>
export function SocialScreen() {
  const [tab, setTab] = useState<'discover' | 'messages'>('discover')

  return (
    <Screen>
      <View style={styles.segment}>
        <Seg label="Keşif" active={tab === 'discover'} onPress={() => setTab('discover')} />
        <Seg label="Mesajlar" active={tab === 'messages'} onPress={() => setTab('messages')} />
      </View>
      {tab === 'discover' ? <DiscoverTab /> : <MessagesTab />}
    </Screen>
  )
}

function DiscoverTab() {
  const q = useSuggestions()
  if (q.isLoading) return <Loading />
  if (q.isError) return <EmptyState title="Keşif yüklenemedi" body="Tekrar dene." />
  const data = q.data ?? []
  if (data.length === 0) {
    return (
      <EmptyState
        title="Şimdilik öneri yok"
        body="Zevkine uygun kişiler belirdiğinde burada görünecek."
      />
    )
  }
  return (
    <ScrollView contentContainerStyle={styles.content}>
      {data.map((s) => (
        <SuggestionCard key={s.candidateId} s={s} />
      ))}
    </ScrollView>
  )
}

function SuggestionCard({ s }: { s: Suggestion }) {
  const name = s.displayName ?? s.username ?? 'Rosso Dinleyicisi'
  return (
    <Card style={styles.suggestion}>
      <View style={styles.suggestionHead}>
        <View style={styles.avatar}>
          {/* §3.1: avatar baş harfi dekoratif — accent almaz (2026-08-04 müfettiş turu). */}
          <Text variant="title" color={colors.textSecondary}>{name.slice(0, 1).toLocaleUpperCase("tr-TR")}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="body" style={{ fontWeight: '700' }} numberOfLines={1}>
            {name}
            {s.age ? <Text variant="body" color={colors.textTertiary}>{`  ${s.age}`}</Text> : null}
          </Text>
          {/* Karar #7 UI dili — "Keşif önerisi" */}
          <Text variant="eyebrow" color={colors.textTertiary}>Keşif önerisi · %{s.affinityPct} uyum</Text>
        </View>
      </View>
      {s.bio ? (
        <Text variant="body" color={colors.textSecondary} numberOfLines={2} style={{ marginTop: space[3] }}>
          {s.bio}
        </Text>
      ) : null}
      {s.sharedRare.length > 0 ? (
        <View style={styles.chips}>
          {s.sharedRare.slice(0, 3).map((r) => (
            <View key={r} style={styles.chip}>
              <Text variant="eyebrow" color={colors.textSecondary} style={{ fontSize: 12 }}>{r}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  )
}

function MessagesTab() {
  const navigation = useNavigation<SocialNav>()
  const q = useConversations()
  if (q.isLoading) return <Loading />
  if (q.isError) return <EmptyState title="Mesajlar yüklenemedi" body="Tekrar dene." />
  const data = q.data ?? []
  if (data.length === 0) {
    return (
      <EmptyState
        title="Henüz sohbet yok"
        body="Biriyle eşleştiğinde sohbetin burada başlar."
      />
    )
  }
  return (
    <ScrollView contentContainerStyle={styles.content}>
      {data.map((c) => (
        <ConversationRowView
          key={c.id}
          c={c}
          onPress={() =>
            navigation.navigate('Chat', {
              conversationId: c.id,
              title: c.otherName ?? 'Sohbet',
            })
          }
        />
      ))}
    </ScrollView>
  )
}

function ConversationRowView({ c, onPress }: { c: ConversationRow; onPress: () => void }) {
  const name = c.otherName ?? 'Rosso Kullanıcısı'
  return (
    <Pressable
      style={({ pressed }) => [styles.convRow, pressed && styles.convRowPressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${name} ile sohbet`}
    >
      <View style={styles.avatar}>
        {/* §3.1: avatar baş harfi dekoratif — accent almaz (2026-08-04 müfettiş turu). */}
          <Text variant="title" color={colors.textSecondary}>{name.slice(0, 1).toLocaleUpperCase("tr-TR")}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="body" style={{ fontWeight: '700' }} numberOfLines={1}>{name}</Text>
        <Text variant="eyebrow" color={colors.textTertiary} numberOfLines={1}>
          {c.lastMessageBody ?? 'Yeni sohbet'}
        </Text>
      </View>
      {c.unreadCount > 0 ? (
        <View style={styles.badge}>
          <Text variant="eyebrow" color={colors.accentFg} style={{ fontSize: 12, fontWeight: '700' }}>
            {c.unreadCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  )
}

function Seg({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.segBtn, active && styles.segBtnActive]} accessibilityRole="button">
      <Text variant="label" color={active ? colors.accentFg : colors.textSecondary}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', gap: space[2], padding: space[4] },
  segBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  content: { paddingHorizontal: space[5], paddingBottom: space[10], gap: space[3] },
  suggestion: { gap: space[1] },
  suggestionHead: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginTop: space[3] },
  chip: {
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: 56,
    paddingVertical: space[2],
    paddingHorizontal: space[2],
    borderRadius: radius.md,
  },
  convRowPressed: { backgroundColor: colors.navBg },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
})
