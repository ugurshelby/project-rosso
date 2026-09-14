import React, { useState } from 'react'
import { Alert, FlatList, ScrollView, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import {
  Button,
  CinematicCard,
  EmptyState,
  PressableScale,
  RowPressable,
  Screen,
  SectionHeader,
  SkeletonCard,
  TabBar,
  Text,
  type TabItem,
} from '@/components/ui'
import { UserAvatar } from '@/components/user-avatar'
import { useProfilePhotos } from '@/lib/profile-photos'
import { useSuggestions, useConversations, type Suggestion, type ConversationRow } from '@/lib/queries'
import {
  useMatchSlots,
  useMatchRequests,
  useCommentRequests,
  useRequestMatch,
  usePassCandidate,
  useDismissSuggestion,
  useRespondMatchRequest,
  useRespondComment,
  type MatchSlot,
  type MatchRequest,
  type CommentRequest,
} from '@/lib/social'
import { formatRelativeTime } from '@/lib/format'
import type { SocialStackParams } from '@/navigation/SocialNavigator'
import { colors, radius, space } from '@/theme/tokens'
import { useOnlineStatus } from '@/lib/hooks/use-online-status'
import { ConnectionLost, OfflineNotice } from '@/components/offline'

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
export type SocialTab = 'match' | 'requests' | 'chats'
type Tab = SocialTab

export function SocialScreen({ route }: { route?: { params?: { tab?: SocialTab } } }) {
  // FAZ 10.4: bildirim panelinden gelen derin bağlantı hangi sekmeyi
  // açacağını söyler. Parametre yoksa eski davranış (bekleyen istek varsa
  // "İstekler") aynen korunur.
  const istenenTab = route?.params?.tab
  const slots = useMatchSlots()
  const suggestions = useSuggestions()
  const matchReqs = useMatchRequests()
  const commentReqs = useCommentRequests()
  const conversations = useConversations()

  const bekleyenIstek = (matchReqs.data?.length ?? 0) + (commentReqs.data?.length ?? 0)
  const okunmamis = (conversations.data ?? []).reduce((n, c) => n + (c.unreadCount ?? 0), 0)

  // Bekleyen istek varsa o sekmeyle aç — kullanıcı geleni kaçırmasın.
  const [tab, setTab] = useState<Tab>(
    istenenTab ?? (bekleyenIstek > 0 ? 'requests' : 'match'),
  )

  /*
   * ⚠ Ekran zaten monte iken yeniden gelinirse (bildirim panelinden ikinci
   *   kez "Sohbetler"e dokunmak gibi) `useState` başlatıcısı BİR DAHA
   *   çalışmaz — sekme eski değerinde kalır ve kullanıcı dokunduğu şeyin
   *   hiçbir etkisi olmadığını görür.
   *
   * ⚠ Bunu `useEffect` + `setTab` ile çözmek `react-hooks/set-state-in-effect`
   *   kuralını çiğniyor ve haklı: efekt gövdesinde setState basamaklı render
   *   üretir. Doğru desen React'in *"render sırasında türetilmiş state'i
   *   ayarla"* kalıbı — önceki parametreyi hatırlayıp DEĞİŞTİĞİNDE state'i
   *   günceller, tek render turunda biter.
   */
  const [oncekiTab, setOncekiTab] = useState<SocialTab | undefined>(istenenTab)
  if (istenenTab && istenenTab !== oncekiTab) {
    setOncekiTab(istenenTab)
    setTab(istenenTab)
  }

  const items: TabItem<Tab>[] = [
    { value: 'match', label: 'Match' },
    { value: 'requests', label: 'Requests', badge: bekleyenIstek },
    { value: 'chats', label: 'Sohbetler', badge: okunmamis },
  ]

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="title">Sosyal</Text>
        <View style={styles.tabWrap}>
          <TabBar items={items} value={tab} onChange={setTab} label="Social tabs" />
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

/**
 * Sosyal sekmelerinin yükleniyor hâli — **iskelet, spinner DEĞİL**.
 *
 * 🔴 ÖLÇÜLDÜ (2026-08-08): üç sekme de `<Loading />` (ekran ortasında
 *    `size="large"` spinner) gösteriyordu. Plan kabul kriteri bunu açıkça
 *    yasaklıyor: *"Ortada dönen spinner YOK, içerik iskeleti var."*
 *
 * ⚠ `<Loading />` hâlâ meşru olduğu yerlerde duruyor: `App.tsx` açılış kapısı,
 *   `RecapStoryScreen` ve `JourneyImmersiveScreen` — onlar tam ekran sinematik
 *   geçiş, iskelet göstermek anlatıyı bölerdi. Ayrım "liste mi, sahne mi".
 */
function SosyalIskelet({ adet }: { adet: number }) {
  // `styles.content` zaten `gap: space[3]` veriyor — ayrı aralık stili gereksiz.
  return (
    <View style={styles.content}>
      {Array.from({ length: adet }).map((_, i) => (
        <SkeletonCard key={i} lines={3} />
      ))}
    </View>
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
  const offline = useOnlineStatus()
  const request = useRequestMatch()
  const pass = usePassCandidate()
  const dismiss = useDismissSuggestion()

  /**
   * FAZ EŞLEŞME-V2 · FAZ 7 — öneri reddi (eşleşme "Geç"inden AYRI).
   *
   * 🔴 Kaza koruması: Efendim *"elim çarpınca direkt gitmesin kazayla"*
   *    dedi. Native `Alert` kullanılıyor — `SettingsScreen`'deki çıkış
   *    onayıyla aynı desen (kendi versiyonumu yazmadım).
   * ⚠ `suggestion_passes`'e yazar; eşleşme havuzunu ETKİLEMEZ.
   */
  const oneriReddet = React.useCallback(
    (candidateId: string, ad: string) => {
      Alert.alert(
        'Remove this suggestion?',
        `${ad} will not show in suggestions again. Your matches are unchanged.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Remove',
            style: 'destructive',
            onPress: () => dismiss.mutate(candidateId),
          },
        ],
      )
    },
    [dismiss],
  )

  /*
   * FAZ 16.2 — profil fotoğrafları. Ölçüm: 34 kullanıcının 34'ünde ana foto
   * VAR (`profile_photos`), ama mobil hiç okumuyordu; bu yüzden Social'da
   * hep baş harf çıkıyordu. Tek toplu imzalama, N tur değil.
   */
  const fotolar = useProfilePhotos([
    ...(slots.data ?? []).map((x) => x.candidateId),
    ...(suggestions.data ?? []).map((x) => x.candidateId),
  ])

  /*
   * Efendim'in 9.5 kararı: *"eğer sayfada bir tane bile online bağlı özellik
   * varsa direkt connection lost paneli çıkar."*
   *
   * Eşleşme sekmesi TAMAMEN online: Tanış/Geç sunucuya yazar, aday havuzu
   * günlük üretilir. Önbellekten dünkü listeyi göstermek yanıltıcı olurdu.
   */
  if (offline) {
    return <ConnectionLost what="Matches and suggestions" onRetry={() => void slots.refetch()} />
  }

  if (slots.isLoading) return <SosyalIskelet adet={3} />
  if (slots.isError) return <EmptyState tone="error" title="Could not load matches" body="Try again." />

  const slotList = slots.data ?? []
  const sugList = suggestions.data ?? []

  /*
   * ⚠ `FlatList` — `ScrollView` + `.map()` DEĞİL (mobil-design.md §13):
   *   aday havuzu sınırsız büyüyebilir. Öneriler bölümü `ListFooterComponent`
   *   olarak aynı listede akıyor; iki ayrı kaydırma alanı olsaydı iç içe
   *   scroll (nested scroll) sorunu çıkardı.
   */
  return (
    <FlatList
      data={slotList}
      keyExtractor={(s) => s.candidateId}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={<SectionHeader title="Matches" />}
      ListEmptyComponent={
        <EmptyState
          title="No matches today"
          body="We show the people you fit best with here every day. Come back tomorrow for new faces."
        />
      }
      renderItem={({ item: s }) => (
        <PersonCard
          name={s.displayName ?? s.username ?? 'Rosso listener'}
          avatarUrl={fotolar.data?.[s.candidateId]}
          username={s.username}
          age={s.age}
          bio={s.bio}
          affinityPct={s.affinityPct}
          sharedRare={s.sharedRare}
          meta={`${s.sharedArtistCount} artists in common · ${s.sharedTrackCount} songs in common`}
          requested={s.state === 'requested'}
          busy={request.isPending || pass.isPending}
          onRequest={() => request.mutate(s.candidateId)}
          onPass={() => pass.mutate(s.candidateId)}
        />
      )}
      ListFooterComponent={
        /* Öneriler — Efendim: "aynı sekmede alt alta, section gibi" */
        <View style={styles.section}>
          <SectionHeader title="Suggestions" />
          {/*
           * 🔴 FAZ 11.3 — Efendim'in gördüğü çelişki: ekranda 1 eşleşme kartı
           *    duruyordu, hemen altında "Şimdilik öneri yok" yazıyordu.
           *
           *    Kök neden: `suggestions` AYRI bir sorgu ve `slots`'tan bağımsız
           *    yükleniyor. Eşleşmeler gelmiş, öneriler hâlâ uçuyordu — ama
           *    koşul yalnız `length === 0`'a bakınca "yüklüyor" ile "boş" aynı
           *    yüzeyi paylaşıyordu. Kullanıcı yüklenmekte olan bir şeye "yok"
           *    dendiğini görüyordu. §8: beş durum AYRI yüzeylerdir.
           */}
          {suggestions.isLoading ? (
            <SkeletonCard lines={3} />
          ) : suggestions.isError ? (
            <EmptyState
              tone="error"
              title="Could not load suggestions"
              body="Check your connection and try again."
              action="Try again"
              onAction={() => void suggestions.refetch()}
            />
          ) : sugList.length === 0 ? (
            <EmptyState
              title="No suggestions for now"
              body="More people will show here as your taste profile matures."
            />
          ) : (
            sugList.map((c) => (
              <PersonCard
                key={c.candidateId}
                name={c.displayName ?? c.username ?? 'Rosso listener'}
                avatarUrl={fotolar.data?.[c.candidateId]}
                username={c.username}
                age={c.age}
                bio={c.bio}
                affinityPct={c.affinityPct}
                sharedRare={c.sharedRare}
                meta={c.source === 'contrast' ? 'Opposite-pole suggestion' : 'Discovery suggestion'}
                busy={request.isPending || dismiss.isPending}
                onRequest={() => request.mutate(c.candidateId)}
                onPass={() =>
                  oneriReddet(
                    c.candidateId,
                    c.displayName ?? c.username ?? 'This person',
                  )
                }
              />
            ))
          )}
        </View>
      }
      initialNumToRender={5}
      maxToRenderPerBatch={5}
      windowSize={7}
      removeClippedSubviews
    />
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
  const offline = useOnlineStatus()
  const respondMatch = useRespondMatchRequest()
  const respondComment = useRespondComment()

  // FAZ 16.2 — iki istek listesinin gönderenleri TEK toplu imzalamada.
  const fotolar = useProfilePhotos([
    ...(matchReqs.data ?? []).map((r) => r.senderId),
    ...(commentReqs.data ?? []).map((r) => r.senderId),
  ])

  // Kabul/Reddet sunucuya yazar — çevrimdışı anlamsız (9.5).
  if (offline) {
    return <ConnectionLost what="Requests" onRetry={() => void matchReqs.refetch()} />
  }

  if (matchReqs.isLoading) return <SosyalIskelet adet={2} />

  const mr = matchReqs.data ?? []
  const cr = commentReqs.data ?? []

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <SectionHeader title="Match requests" />
      {mr.length === 0 ? (
        <EmptyState title="No pending match requests" />
      ) : (
        mr.map((r) => (
          <RequestCard
            key={r.requestId}
            name={r.displayName ?? r.username ?? 'Rosso listener'}
            avatarUrl={fotolar.data?.[r.senderId]}
            age={r.age}
            body={r.bio}
            time={r.createdAt}
            affinityPct={r.affinityPct}
            meta={`${r.sharedTrackCount} songs in common · ${r.sharedArtistCount} artists in common`}
            busy={respondMatch.isPending}
            onAccept={() => respondMatch.mutate({ requestId: r.requestId, accept: true })}
            onReject={() => respondMatch.mutate({ requestId: r.requestId, accept: false })}
          />
        ))
      )}

      <View style={styles.section}>
        <SectionHeader title="Hello requests" />
        {cr.length === 0 ? (
          <EmptyState title="No pending hello requests" />
        ) : (
          cr.map((c) => (
            <RequestCard
              key={c.commentId}
              name={c.displayName ?? c.username ?? 'Rosso listener'}
              avatarUrl={fotolar.data?.[c.senderId]}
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
  const offline = useOnlineStatus()
  // FAZ 16.2 — sohbet satırlarındaki karşı taraf fotoğrafları.
  const fotolar = useProfilePhotos((conversations.data ?? []).map((c) => c.otherUserId))

  /*
   * ⚠ MESAJLAR — 9.5 KURALININ İSTİSNASI (Efendim onayı, 2026-08-07):
   *   *"mesaj geçmişi offline okunur, gönderme pasif görünür — panel çıkmaz."*
   *
   *   Bu yüzden `ConnectionLost` DEĞİL, ince `OfflineNotice` şeridi.
   *   Sohbet listesi önbellekten gelir (cache katmanı `messages`, 7 gün).
   */
  if (conversations.isLoading) return <SosyalIskelet adet={4} />
  if (conversations.isError) {
    return <EmptyState tone="error" title="Could not load chats" body="Try again." />
  }

  const rows = conversations.data ?? []
  if (rows.length === 0) {
    return <EmptyState title="No chats yet" body="When you match with someone, the chat starts here." />
  }

  // §13: sohbet listesi sınırsız büyür → FlatList.
  return (
    <FlatList
      data={rows}
      keyExtractor={(c) => c.id}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={offline ? <OfflineNotice /> : null}
      renderItem={({ item: c }) => (
        <ConversationRowView
          row={c}
          avatarUrl={fotolar.data?.[c.otherUserId]}
          onPress={() =>
            navigation.navigate('Chat', { conversationId: c.id, title: c.otherName ?? 'Sohbet' })
          }
        />
      )}
      initialNumToRender={12}
      maxToRenderPerBatch={12}
      windowSize={9}
      removeClippedSubviews
    />
  )
}

// ── Ortak kartlar ──────────────────────────────────────────────────────────

/**
 * Aday kartı — eşleşme ve öneri bölümlerinde ortak.
 *
 * ⚠ Uyum yüzdesi accent ALMAZ (§4: istatistik sayısı accent değil).
 *   Aksiyonlar başparmak bölgesinde, "Tanış" birincil (accent).
 */
/**
 * ⚡ `React.memo` (2026-08-10) — bu bileşen sınırsız büyüyen bir `FlatList`
 *    satırı. Memo'suz hâlde her kaydırma frame'inde görünür tüm kartlar
 *    yeniden çiziliyordu (§13 · M5).
 */
const PersonCard = React.memo(function PersonCard({
  name,
  avatarUrl,
  username,
  age,
  bio,
  affinityPct,
  sharedRare,
  meta,
  requested,
  busy,
  onRequest,
  onPass,
}: {
  name: string
  /** FAZ 16.2 — ana profil fotoğrafı (imzalı URL); yoksa gradyan+baş harf. */
  avatarUrl?: string | null
  username?: string | null
  age?: number | null
  bio?: string | null
  /**
   * 🔴 FAZ EŞLEŞME-V2: `null` = ortak nokta yok → yüzde GÖSTERİLMEZ.
   * Eskiden ortak şarkısı olmayan çiftler bile ~%45 uyum görüyordu.
   */
  affinityPct: number | null
  sharedRare: string[]
  meta: string
  requested?: boolean
  busy: boolean
  onRequest: () => void
  onPass: () => void
}) {
  return (
    <PressableScale weight="card" haptic="selection">
      <CinematicCard style={styles.personCard}>
        <View style={styles.personHead}>
          <UserAvatar url={avatarUrl} name={name} size={50} />
          <View style={styles.personIdentity}>
            <Text variant="body" style={styles.personName} numberOfLines={1}>
              {name}
              {age ? <Text variant="body" color={colors.textTertiary}>{`  ${age}`}</Text> : null}
            </Text>
            {username ? (
              <Text variant="eyebrow" color={colors.textTertiary} numberOfLines={1}>
                @{username}
              </Text>
            ) : null}
          </View>
          {/* Yüzde: istatistik → accent almaz.
              ⚠ null ise blok hiç basılmaz — "0" göstermek yalan olurdu. */}
          {affinityPct != null ? (
            <View style={styles.affinity}>
              <Text variant="num" style={styles.affinityBigValue}>
                {affinityPct}%
              </Text>
              <Text variant="eyebrow" color={colors.textTertiary}>
                match
              </Text>
            </View>
          ) : null}
        </View>

        {bio ? (
          <Text variant="body" color={colors.textSecondary} numberOfLines={2} style={styles.personBio}>
            {bio}
          </Text>
        ) : null}

        <Text variant="eyebrow" color={colors.textTertiary} style={styles.personMeta}>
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
              <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
              <Text variant="label" color={colors.textSecondary}>
                Request sent
              </Text>
            </View>
          ) : (
            <>
              <Button label="Say hello" onPress={onRequest} disabled={busy} style={styles.actionPrimary} />
              <Button label="Pass" variant="ghost" onPress={onPass} disabled={busy} style={styles.passBtn} />
            </>
          )}
        </View>
      </CinematicCard>
    </PressableScale>
  )
})

/** Gelen istek kartı — eşleşme ve tanışma isteklerinde ortak. */
/**
 * ⚡ `React.memo` (2026-08-10) — bu bileşen sınırsız büyüyen bir `FlatList`
 *    satırı. Memo'suz hâlde her kaydırma frame'inde görünür tüm kartlar
 *    yeniden çiziliyordu (§13 · M5).
 */
const RequestCard = React.memo(function RequestCard({
  name,
  avatarUrl,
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
  avatarUrl?: string | null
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
    <PressableScale weight="card" haptic="selection">
      <CinematicCard style={styles.personCard}>
        <View style={styles.personHead}>
          <UserAvatar url={avatarUrl} name={name} size={48} />
          <View style={styles.personIdentity}>
            <Text variant="body" style={styles.personName} numberOfLines={1}>
              {name}
              {age ? <Text variant="body" color={colors.textTertiary}>{`, ${age}`}</Text> : null}
            </Text>
            <Text variant="eyebrow">{formatRelativeTime(time) ?? ''}</Text>
          </View>
          {typeof affinityPct === 'number' ? (
            <View style={styles.affinity}>
              <Text variant="num" style={styles.affinityBigValue}>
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
          <Button label="Accept" onPress={onAccept} disabled={busy} style={styles.actionPrimary} />
          <Button label="Decline" variant="ghost" onPress={onReject} disabled={busy} style={styles.passBtn} />
        </View>
      </CinematicCard>
    </PressableScale>
  )
})

/**
 * ⚡ `React.memo` (2026-08-10) — bu bileşen sınırsız büyüyen bir `FlatList`
 *    satırı. Memo'suz hâlde her kaydırma frame'inde görünür tüm kartlar
 *    yeniden çiziliyordu (§13 · M5).
 */
const ConversationRowView = React.memo(function ConversationRowView({
  row,
  avatarUrl,
  onPress,
}: {
  row: ConversationRow
  avatarUrl?: string | null
  onPress: () => void
}) {
  const name = row.otherName ?? 'Rosso listener'
  return (
    /* K2: satır dokunma dili — zemin aydınlanır (`RowPressable`). */
    <RowPressable onPress={onPress} accessibilityLabel={`${name} ile sohbet`}>
      <View style={styles.convRow}>
        <UserAvatar url={avatarUrl} name={name} size={48} />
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
      </View>
    </RowPressable>
  )
})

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

  /** §4: uyum yüzdesi — Bebas Neue büyük ve tabular (§5) */
  affinity: { alignItems: 'flex-end', justifyContent: 'center' },
  affinityBigValue: { fontSize: 28, lineHeight: 30, fontVariant: ['tabular-nums'] },
  affinityChip: {
    paddingHorizontal: space[2],
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginTop: space[2] },
  chip: {
    paddingHorizontal: space[3],
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },

  actions: { flexDirection: 'row', gap: space[2], marginTop: space[3] },
  actionPrimary: { flex: 1, borderRadius: radius.md },
  passBtn: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    backgroundColor: 'transparent',
  },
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
