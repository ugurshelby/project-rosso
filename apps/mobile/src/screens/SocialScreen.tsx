import React, { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import {
  Button,
  Card,
  EmptyState,
  Loading,
  Screen,
  SectionHeader,
  TabBar,
  Text,
  type TabItem,
} from '@/components/ui'
import { UserAvatar } from '@/components/user-avatar'
import { useSuggestions, useConversations, type Suggestion, type ConversationRow } from '@/lib/queries'
import {
  useMatchSlots,
  useMatchRequests,
  useCommentRequests,
  useRequestMatch,
  usePassCandidate,
  useRespondMatchRequest,
  useRespondComment,
  type MatchSlot,
  type MatchRequest,
  type CommentRequest,
} from '@/lib/social'
import { formatRelativeTime } from '@/lib/format'
import type { SocialStackParams } from '@/navigation/SocialNavigator'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Sosyal — web `/social` karşılığı (FAZ 5).
 *
 * ## Üç sekme (Efendim kararı, 2026-08-07)
 *
 * | Sekme | Üst bölüm | Alt bölüm (kaydırınca) |
 * |---|---|---|
 * | **Eşleşme** | Günlük eşleşmeler | Öneriler |
 * | **İstekler** | Eşleşme istekleri | Tanışma istekleri |
 * | **Sohbetler** | — | — |
 *
 * Her sekme **kendi rozetini** gösterir.
 *
 * ⚠ Adlandırma çözümü: "Eşleşme" (aday havuzu) ile "Eşleşme İstekleri"
 *   (gelen istek) AYRI sekmelerde — aynı yerde durunca karışıyordu.
 *
 * ## Önceki hâl (2026-08-07 ölçümü)
 * 2 sekme (Keşif/Mesajlar) · kartlar **tıklanamıyordu** · **hiçbir aksiyon
 * yoktu** (Tanış/Geç/Kabul/Reddet) · filtre paneli yoktu.
 */
type Tab = 'match' | 'requests' | 'chats'

export function SocialScreen() {
  const slots = useMatchSlots()
  const suggestions = useSuggestions()
  const matchReqs = useMatchRequests()
  const commentReqs = useCommentRequests()
  const conversations = useConversations()

  const bekleyenIstek = (matchReqs.data?.length ?? 0) + (commentReqs.data?.length ?? 0)
  const okunmamis = (conversations.data ?? []).reduce((n, c) => n + (c.unreadCount ?? 0), 0)

  // Bekleyen istek varsa o sekmeyle aç — kullanıcı geleni kaçırmasın.
  const [tab, setTab] = useState<Tab>(bekleyenIstek > 0 ? 'requests' : 'match')

  const items: TabItem<Tab>[] = [
    { value: 'match', label: 'Eşleşme' },
    { value: 'requests', label: 'İstekler', badge: bekleyenIstek },
    { value: 'chats', label: 'Sohbetler', badge: okunmamis },
  ]

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="title">Sosyal</Text>
        <View style={styles.tabWrap}>
          <TabBar items={items} value={tab} onChange={setTab} label="Sosyal sekmeleri" />
        </View>
      </View>

      {tab === 'match' ? (
        <MatchTab slots={slots} suggestions={suggestions} />
      ) : tab === 'requests' ? (
        <RequestsTab matchReqs={matchReqs} commentReqs={commentReqs} />
      ) : (
        <ChatsTab conversations={conversations} />
      )}
    </Screen>
  )
}

// ── Sekme 1: Eşleşme (eşleşmeler → öneriler, alt alta) ─────────────────────

function MatchTab({
  slots,
  suggestions,
}: {
  slots: ReturnType<typeof useMatchSlots>
  suggestions: ReturnType<typeof useSuggestions>
}) {
  const request = useRequestMatch()
  const pass = usePassCandidate()

  if (slots.isLoading) return <Loading />
  if (slots.isError) return <EmptyState tone="error" title="Eşleşmeler yüklenemedi" body="Tekrar dene." />

  const slotList = slots.data ?? []
  const sugList = suggestions.data ?? []

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {/* ── Üst bölüm: günün eşleşmeleri ── */}
      <SectionHeader title="Eşleşmeler" />
      {slotList.length === 0 ? (
        <EmptyState
          title="Bugünlük eşleşme yok"
          body="Her gün en uyumlu kişileri burada gösteriyoruz. Yarın yeni yüzler için tekrar uğra."
        />
      ) : (
        slotList.map((s) => (
          <PersonCard
            key={s.candidateId}
            name={s.displayName ?? s.username ?? 'Rosso Dinleyicisi'}
            username={s.username}
            age={s.age}
            bio={s.bio}
            affinityPct={s.affinityPct}
            sharedRare={s.sharedRare}
            meta={`${s.sharedArtistCount} ortak sanatçı · ${s.sharedTrackCount} ortak şarkı`}
            requested={s.state === 'requested'}
            busy={request.isPending || pass.isPending}
            onRequest={() => request.mutate(s.candidateId)}
            onPass={() => pass.mutate(s.candidateId)}
          />
        ))
      )}

      {/* ── Alt bölüm: öneriler (Efendim: "aynı sekmede alt alta") ── */}
      <View style={styles.section}>
        <SectionHeader title="Öneriler" />
        {sugList.length === 0 ? (
          <EmptyState
            title="Şimdilik öneri yok"
            body="Zevk profilin olgunlaştıkça daha fazla kişi burada görünecek."
          />
        ) : (
          sugList.map((c) => (
            <PersonCard
              key={c.candidateId}
              name={c.displayName ?? c.username ?? 'Rosso Dinleyicisi'}
              username={c.username}
              age={c.age}
              bio={c.bio}
              affinityPct={c.affinityPct}
              sharedRare={c.sharedRare}
              meta={c.source === 'contrast' ? 'Zıt kutup önerisi' : 'Keşif önerisi'}
              busy={request.isPending || pass.isPending}
              onRequest={() => request.mutate(c.candidateId)}
              onPass={() => pass.mutate(c.candidateId)}
            />
          ))
        )}
      </View>
    </ScrollView>
  )
}

// ── Sekme 2: İstekler (eşleşme → tanışma, alt alta) ────────────────────────

function RequestsTab({
  matchReqs,
  commentReqs,
}: {
  matchReqs: ReturnType<typeof useMatchRequests>
  commentReqs: ReturnType<typeof useCommentRequests>
}) {
  const respondMatch = useRespondMatchRequest()
  const respondComment = useRespondComment()

  if (matchReqs.isLoading) return <Loading />

  const mr = matchReqs.data ?? []
  const cr = commentReqs.data ?? []

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <SectionHeader title="Eşleşme İstekleri" />
      {mr.length === 0 ? (
        <EmptyState title="Bekleyen eşleşme isteği yok" />
      ) : (
        mr.map((r) => (
          <RequestCard
            key={r.requestId}
            name={r.displayName ?? r.username ?? 'Rosso Dinleyicisi'}
            age={r.age}
            body={r.bio}
            time={r.createdAt}
            affinityPct={r.affinityPct}
            meta={`${r.sharedTrackCount} ortak şarkı · ${r.sharedArtistCount} ortak sanatçı`}
            busy={respondMatch.isPending}
            onAccept={() => respondMatch.mutate({ requestId: r.requestId, accept: true })}
            onReject={() => respondMatch.mutate({ requestId: r.requestId, accept: false })}
          />
        ))
      )}

      <View style={styles.section}>
        <SectionHeader title="Tanışma İstekleri" />
        {cr.length === 0 ? (
          <EmptyState title="Bekleyen tanışma isteği yok" />
        ) : (
          cr.map((c) => (
            <RequestCard
              key={c.commentId}
              name={c.displayName ?? c.username ?? 'Rosso Dinleyicisi'}
              body={c.body}
              time={c.createdAt}
              busy={respondComment.isPending}
              onAccept={() => respondComment.mutate({ commentId: c.commentId, accept: true })}
              onReject={() => respondComment.mutate({ commentId: c.commentId, accept: false })}
            />
          ))
        )}
      </View>
    </ScrollView>
  )
}

// ── Sekme 3: Sohbetler ─────────────────────────────────────────────────────

function ChatsTab({ conversations }: { conversations: ReturnType<typeof useConversations> }) {
  const navigation = useNavigation<NativeStackNavigationProp<SocialStackParams>>()

  if (conversations.isLoading) return <Loading />
  if (conversations.isError) {
    return <EmptyState tone="error" title="Sohbetler yüklenemedi" body="Tekrar dene." />
  }

  const rows = conversations.data ?? []
  if (rows.length === 0) {
    return <EmptyState title="Henüz sohbet yok" body="Biriyle eşleştiğinde sohbetin burada başlar." />
  }

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {rows.map((c) => (
        <ConversationRowView
          key={c.id}
          row={c}
          onPress={() =>
            navigation.navigate('Chat', { conversationId: c.id, title: c.otherName ?? 'Sohbet' })
          }
        />
      ))}
    </ScrollView>
  )
}

// ── Ortak kartlar ──────────────────────────────────────────────────────────

/**
 * Aday kartı — eşleşme ve öneri bölümlerinde ortak.
 *
 * ⚠ Uyum yüzdesi accent ALMAZ (§4: istatistik sayısı accent değil).
 *   Aksiyonlar başparmak bölgesinde, "Tanış" birincil (accent).
 */
function PersonCard({
  name,
  username,
  age,
  bio,
  affinityPct,
  sharedRare,
  meta,
  requested = false,
  busy,
  onRequest,
  onPass,
}: {
  name: string
  username?: string | null
  age?: number | null
  bio?: string | null
  affinityPct: number
  sharedRare: string[]
  meta: string
  requested?: boolean
  busy: boolean
  onRequest: () => void
  onPass: () => void
}) {
  return (
    <Card style={styles.personCard}>
      <View style={styles.personHead}>
        <UserAvatar name={name} size={48} />
        <View style={styles.personIdentity}>
          <Text variant="body" style={styles.personName} numberOfLines={1}>
            {name}
            {age ? <Text variant="body" color={colors.textTertiary}>{`  ${age}`}</Text> : null}
          </Text>
          {username ? (
            <Text variant="eyebrow" numberOfLines={1}>
              @{username}
            </Text>
          ) : null}
        </View>
        {/* Yüzde: istatistik → accent ALMAZ */}
        <View style={styles.affinity}>
          <Text variant="num" style={styles.affinityValue}>
            {affinityPct}
          </Text>
          <Text variant="eyebrow">% uyum</Text>
        </View>
      </View>

      {bio ? (
        <Text variant="body" color={colors.textSecondary} numberOfLines={2} style={styles.personBio}>
          {bio}
        </Text>
      ) : null}

      <Text variant="eyebrow" style={styles.personMeta}>
        {meta}
      </Text>

      {sharedRare.length > 0 ? (
        <View style={styles.chips}>
          {sharedRare.slice(0, 3).map((r) => (
            <View key={r} style={styles.chip}>
              <Text variant="eyebrow" color={colors.textSecondary}>
                {r}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Aksiyonlar — başparmak bölgesi (§6.2) */}
      <View style={styles.actions}>
        {requested ? (
          <View style={styles.requestedBadge}>
            <Ionicons name="checkmark" size={15} color={colors.textSecondary} />
            <Text variant="label" color={colors.textSecondary}>
              İstek gönderildi
            </Text>
          </View>
        ) : (
          <>
            <Button label="Tanış" onPress={onRequest} disabled={busy} style={styles.actionPrimary} />
            <Button label="Geç" variant="ghost" onPress={onPass} disabled={busy} />
          </>
        )}
      </View>
    </Card>
  )
}

/** Gelen istek kartı — eşleşme ve tanışma isteklerinde ortak. */
function RequestCard({
  name,
  age,
  body,
  time,
  affinityPct,
  meta,
  busy,
  onAccept,
  onReject,
}: {
  name: string
  age?: number | null
  body?: string | null
  time: string
  affinityPct?: number | null
  meta?: string
  busy: boolean
  onAccept: () => void
  onReject: () => void
}) {
  return (
    <Card style={styles.personCard}>
      <View style={styles.personHead}>
        <UserAvatar name={name} size={44} />
        <View style={styles.personIdentity}>
          <Text variant="body" style={styles.personName} numberOfLines={1}>
            {name}
            {age ? <Text variant="body" color={colors.textTertiary}>{`, ${age}`}</Text> : null}
          </Text>
          <Text variant="eyebrow">{formatRelativeTime(time) ?? ''}</Text>
        </View>
        {typeof affinityPct === 'number' ? (
          <View style={styles.affinityChip}>
            <Text variant="eyebrow" color={colors.accent}>
              %{affinityPct}
            </Text>
          </View>
        ) : null}
      </View>

      {meta ? (
        <Text variant="eyebrow" style={styles.personMeta}>
          {meta}
        </Text>
      ) : null}

      {body ? (
        <Text variant="body" color={colors.textSecondary} numberOfLines={3} style={styles.personBio}>
          {body}
        </Text>
      ) : null}

      <View style={styles.actions}>
        <Button label="Kabul Et" onPress={onAccept} disabled={busy} style={styles.actionPrimary} />
        <Button label="Reddet" variant="ghost" onPress={onReject} disabled={busy} />
      </View>
    </Card>
  )
}

function ConversationRowView({ row, onPress }: { row: ConversationRow; onPress: () => void }) {
  const name = row.otherName ?? 'Rosso Kullanıcısı'
  return (
    <Pressable
      style={({ pressed }) => [styles.convRow, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${name} ile sohbet`}
    >
      <UserAvatar name={name} size={48} />
      <View style={styles.convBody}>
        <Text variant="body" style={styles.personName} numberOfLines={1}>
          {name}
        </Text>
        <Text variant="label" color={colors.textTertiary} numberOfLines={1}>
          {row.lastMessageBody ?? 'Yeni sohbet'}
        </Text>
      </View>
      {row.unreadCount > 0 ? (
        <View style={styles.badge}>
          <Text variant="eyebrow" color={colors.accentFg} style={styles.badgeText}>
            {row.unreadCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: space[5], paddingTop: space[2], paddingBottom: space[4] },
  tabWrap: { marginTop: space[3] },
  content: { paddingHorizontal: space[5], paddingBottom: space[16], gap: space[3] },
  section: { marginTop: space[8], gap: space[3] },

  personCard: { gap: space[2] },
  personHead: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  personIdentity: { flex: 1, minWidth: 0 },
  personName: { fontWeight: '700' },
  personBio: { marginTop: space[1] },
  personMeta: { marginTop: space[1] },

  /** §4: uyum yüzdesi bir İSTATİSTİK — accent almaz. */
  affinity: { alignItems: 'flex-end' },
  affinityValue: { fontSize: 22 },
  affinityChip: {
    paddingHorizontal: space[2],
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginTop: space[2] },
  chip: {
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },

  actions: { flexDirection: 'row', gap: space[2], marginTop: space[3] },
  actionPrimary: { flex: 1 },
  requestedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    minHeight: 44,
  },

  convRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: 56,
    paddingVertical: space[2],
    borderRadius: radius.md,
  },
  convBody: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.72 },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: { fontWeight: '700' },
})
