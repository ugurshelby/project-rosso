/**
 * Bildirimler paneli — FAZ 10.4.
 *
 * 🔴 KÖK NEDEN (K2): `HomeScreen.tsx:135` → `navigate('Settings')`. Zile
 *    dokunan kullanıcı Ayarlar'a düşüyordu. Artık gerçek bir panel var.
 *
 * Veri `lib/notifications.ts`'ten gelir; oradaki not önemli: kalıcı
 * `notifications` tablosu **yok** (ölçüldü), liste mevcut sinyallerden
 * türetiliyor. Bu ekran o sözleşmeye (`NotificationItem[]`) bakar — tablo
 * geldiğinde burası değişmez.
 *
 * ## Tasarım
 * §8 beş durum · §6.2 satır ≥56px · §19.1 atmosfer `Screen`'den ·
 * §19.7 boş durum dürüst: "hazırlanıyor" DEMEZ, gerçekten boş olduğunu söyler.
 */

import React from 'react'
import { Animated, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import {
  CinematicCard,
  EmptyState,
  Screen,
  SkeletonList,
  Text,
  usePressPhysics,
} from '@/components/ui'
import { useNotifications, type NotificationItem } from '@/lib/notifications'
import { formatRelativeTime } from '@/lib/format'
import { useOnlineStatus } from '@/lib/hooks/use-online-status'
import { ConnectionLost } from '@/components/offline'
import type { HomeStackParams } from '@/navigation/HomeNavigator'
import { goToChat, goToSocial } from '@/navigation/cross-tab'
import { colors, radius, space } from '@/theme/tokens'

/** Tür → ikon. Renk accent DEĞİL (§4: durum göstergesi accent almaz). */
const IKON: Record<NotificationItem['kind'], React.ComponentProps<typeof Ionicons>['name']> = {
  message: 'chatbubble-ellipses-outline',
  'match-request': 'people-outline',
  'comment-request': 'mail-open-outline',
}

export function NotificationsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParams>>()
  const feed = useNotifications()
  const offline = useOnlineStatus()

  /*
   * Bildirimler tamamen online bir yüzey: bekleyen istek ve okunmamış mesaj
   * "şu an" bilgisidir. Önbellekten dünkü listeyi göstermek, kullanıcıya
   * yanıtladığı isteği tekrar bekliyormuş gibi gösterirdi (9.5 kararı).
   */
  if (offline) {
    return (
      <Screen>
        <ConnectionLost what="Notifications" onRetry={feed.refetch} />
      </Screen>
    )
  }

  function ac(item: NotificationItem) {
    if (item.kind === 'message' && item.conversationId) {
      goToChat(navigation, item.conversationId, item.title)
      return
    }
    goToSocial(navigation, item.target === 'messages' ? 'chats' : 'requests')
  }

  if (feed.isLoading) {
    return (
      <Screen>
        <View style={styles.content}>
          <SkeletonList rows={5} />
        </View>
      </Screen>
    )
  }

  if (feed.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Could not load notifications"
          body="Check your connection and try again."
          action="Try again"
          onAction={feed.refetch}
        />
      </Screen>
    )
  }

  return (
    <Screen>
      <FlatList
        data={feed.items}
        keyExtractor={(n) => n.id}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={feed.refetch}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
        ListEmptyComponent={
          /* §19.7: "hazırlanıyor" değil. Veri beklenmiyor — gerçekten boş. */
          <EmptyState
            icon="notifications-off-outline"
            title="Nothing new"
            body="When a message or match request arrives, you will see it here."
          />
        }
        renderItem={({ item }) => <NotificationRow item={item} onPress={() => ac(item)} />}
      />
    </Screen>
  )
}

function NotificationRow({ item, onPress }: { item: NotificationItem; onPress: () => void }) {
  const bas = usePressPhysics('card')

  return (
    /*
     * K2: bildirim satırı bir KART (CinematicCard) — kart dokunma dili
     * (ölçek) uygulanır, satır dili (zemin ışığı) değil.
     */
    <Pressable
      onPress={onPress}
      {...bas.handlers}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}. ${item.body}. ${formatRelativeTime(item.at)}`}
      style={({ pressed }) => [bas.reduceMotion && pressed && styles.pressed]}
    >
      <Animated.View style={bas.style}>
      <CinematicCard style={styles.row}>
        <View style={styles.icon}>
          <Ionicons name={IKON[item.kind]} size={18} color={colors.textSecondary} />
        </View>
        <View style={styles.body}>
          <Text variant="body" numberOfLines={1}>
            {item.title}
          </Text>
          {/* İki satır kasıtlı: mesaj gövdesi uzun olabilir, üçüncü satır
              satır ritmini bozar. §5 ellipsis yasağı burada geçerli değil —
              bu bir ÖNİZLEME, tam metin sohbette. */}
          <Text
            variant="label"
            color={colors.textTertiary}
            numberOfLines={2}
            style={{ marginTop: 2 }}
          >
            {item.body}
          </Text>
        </View>
        <Text variant="eyebrow">{formatRelativeTime(item.at)}</Text>
      </CinematicCard>
      </Animated.View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space[5], paddingTop: space[4], gap: space[3], paddingBottom: space[16] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: 56,
  },
  /* FAZ GÖRÜNMEYEN-KAHRAMANLAR (2026-08-13): ikon kabı iOS bildirim
     dilinde tam yuvarlak ve bir basamak yukarı (`elev3`) — kartın
     (`elev2`) üstünde durduğu okunsun. */
  icon: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.elev3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, minWidth: 0 },
  /* Dokunma: sönme + hafif küçülme (§1 "respond on pointer-down"). */
  pressed: { opacity: 0.72, transform: [{ scale: 0.985 }] },
})
