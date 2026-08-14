import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState, SkeletonCard, Text } from '@/components/ui'
import { useMessages, useSendMessage, markMessageRead, type ChatMessage } from '@/lib/queries'
import { colors, fontSize, radius, sizing, space } from '@/theme/tokens'
import { haptics } from '@/theme/physics'
import { useOnlineStatus } from '@/lib/hooks/use-online-status'
import { OfflineNotice } from '@/components/offline'

/**
 * Sohbet ekranı — M6 mesaj GÖNDERME (mobil-design.md §Instagram sohbet).
 * Sohbet listesinden (SocialScreen → SocialNavigator) push ile açılır.
 *
 * Kurallar (design.md): mesaj baloncukları benimki accent / karşı yüzey;
 * min 44pt gönder butonu; min 14px metin; klavye açılınca input yukarı
 * (KeyboardAvoidingView — layout animasyonu değil, native davranış); yatay
 * scroll yok. Gerçek-zaman aboneliği YOK (web'de var) — gönderdikten sonra
 * cache invalidate ile yenilenir; V1 için yeterli, sonraki katman realtime.
 */
export function ChatScreen({ route }: { route: { params: { conversationId: string; title?: string } } }) {
  const { conversationId } = route.params
  const q = useMessages(conversationId)
  const send = useSendMessage(conversationId)
  const [draft, setDraft] = useState('')
  const listRef = useRef<FlatList<ChatMessage>>(null)

  const meId = q.data?.meId ?? ''
  // `?? []` her render'da yeni dizi üretir → aşağıdaki useEffect her render'da
  // yeniden koşar (okundu-işaretleme RPC'sini gereksiz yere tekrar çağırırdı).
  const messages = useMemo(() => q.data?.messages ?? [], [q.data?.messages])

  // Karşı tarafın okunmamış mesajlarını okundu işaretle (sohbet açılışında).
  useEffect(() => {
    if (!meId || messages.length === 0) return
    for (const m of messages) {
      if (m.senderId !== meId && m.readAt === null) markMessageRead(m.id)
    }
  }, [meId, messages])

  /**
   * Yeni mesaj gelince/gönderilince en alta kaydır (native, layout animasyonu değil).
   *
   * ⚠ `requestAnimationFrame` İPTAL EDİLİR (2026-08-04 denetimi): kare
   * zamanlanmışken kullanıcı geri tuşuna basarsa, callback sökülmüş bir
   * FlatList'e erişir. `listRef.current?.` optional chaining çökmeyi önler ama
   * zamanlanmış kare yine de tutulur — iptal, hem sızıntıyı hem gereksiz işi keser.
   */
  const rafRef = useRef<number | null>(null)
  const scrollToEnd = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      listRef.current?.scrollToEnd({ animated: true })
    })
  }, [])

  /**
   * FAZ GÖRÜNMEYEN-KAHRAMANLAR (2026-08-13) — akıllı otomatik kaydırma.
   *
   * 🔴 Eskiden her yeni mesajda KOŞULSUZ dibe atlıyordu. iOS Messages'ta
   * bu böyle DEĞİLDİR: kullanıcı geçmişi okumak için yukarı kaydırmışsa
   * gelen mesaj onu zorla aşağı çekmez. Zorla kaydırma okunan yeri
   * kaybettirir — sohbetin en sinir bozucu hatalarından biri.
   *
   * Web `chat-client.tsx` ile AYNI kural (tek dil):
   *   • Dibe yakınsan (<120px) → kaydır.
   *   • Yukarıdaysan          → kaydırma (sessizce eklenir).
   *   • Mesajı SEN gönderdiysen → her hâlükârda in (`onSend` çağırır).
   */
  const nearBottomRef = useRef(true)
  const firstScrollRef = useRef(true)

  useEffect(() => {
    if (messages.length === 0) return
    if (firstScrollRef.current) {
      firstScrollRef.current = false
      scrollToEnd()
      return
    }
    if (nearBottomRef.current) scrollToEnd()
  }, [messages.length, scrollToEnd])

  // Ekran sökülürken bekleyen kareyi bırak.
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  /*
   * ⚠ MESAJ İSTİSNASI (Efendim onayı, 2026-08-07):
   *   *"mesaj geçmişi offline okunur, gönderme pasif görünür — panel çıkmaz."*
   *
   *   Bu yüzden burada `ConnectionLost` YOK. Geçmiş önbellekten görünür
   *   (cache katmanı `messages`, 7 gün), yalnız composer pasifleşir.
   *   Gizlemek yerine pasifleştirmek: kullanıcı özelliğin VAR olduğunu
   *   görsün (§10.3, Recognition over Recall).
   */
  const offline = useOnlineStatus()

  const onSend = useCallback(() => {
    const body = draft.trim()
    if (body.length === 0 || send.isPending) return
    // Kendi mesajını gönderen kullanıcı sonucunu GÖRMELİ — nerede olursa
    // olsun dibe inilir (akıllı kaydırma kuralının bilinçli istisnası).
    nearBottomRef.current = true
    send.mutate(body, {
      onSuccess: () => {
        /*
         * 🔴 K2 (2026-08-14): mesaj gönderimi, uygulamadaki en net
         *    "iş tamamlandı" anıdır — `physics.ts`'in ② sınıfı. Kullanıcı
         *    genelde ekrandan bakışını kaldırmış olur; dokunsal onay,
         *    görsele bakmadan "gitti" demenin tek yoludur
         *    (`apple-design` §13.3 Utility).
         */
        haptics.success()
        setDraft('')
        scrollToEnd()
      },
      /* ③ Gönderilemedi — sessiz kalmak en kötüsü. */
      onError: () => haptics.error(),
    })
  }, [draft, send, scrollToEnd])

  /* Yükleniyor: iskelet, spinner DEĞİL (plan kabul kriteri).
     Sohbet bir LİSTE — Journey/Recap gibi sinematik sahne değil, dolayısıyla
     `<Loading />` (tam ekran spinner) burada yanlış katmandı. */
  if (q.isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.iskelet}>
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} lines={2} />
          ))}
        </View>
      </SafeAreaView>
    )
  }
  if (q.isError) return <EmptyState title="Sohbet yüklenemedi" body="Tekrar dene." />

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      {/*
        🔴 FAZ 15.7 — Efendim: klavye açılınca **header kayboluyor**.

        Kök neden: `app.json` → `softwareKeyboardLayoutMode: "pan"`. Android
        bu modda klavye açılınca TÜM pencereyi yukarı kaydırır; stack
        header'ı ekranın dışına taşar. `behavior={undefined}` bırakıldığı
        için `KeyboardAvoidingView` de devreye girmiyor, düzeltme şansı yoktu.

        Çözüm: Android'de `behavior="height"` — pencereyi kaydırmak yerine
        İÇERİK alanını kısaltır, header yerinde kalır. iOS'ta `padding`
        doğru davranış (orada pan yok), o korunuyor.

        ⚠ `keyboardVerticalOffset` iOS'ta 88 (header + safe area). Android'de
          `height` modunda offset gerekmez; 0 bırakmak doğru — pozitif değer
          composer ile klavye arasında ölü boşluk üretirdi.
      */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        {messages.length === 0 ? (
          <View style={styles.flex}>
            <EmptyState title="Sohbet başlasın" body="İlk mesajı sen yaz." />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => <Bubble message={item} mine={item.senderId === meId} />}
            /* İçerik boyu değişince yalnız DİBE YAKINSA kaydır — kullanıcı
               yukarıda okurken gelen mesaj onu aşağı çekmesin. */
            onContentSizeChange={() => { if (nearBottomRef.current) scrollToEnd() }}
            /* Dibe olan uzaklığı takip et (web'deki 120px eşiğiyle aynı). */
            onScroll={(e) => {
              const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent
              const distance = contentSize.height - contentOffset.y - layoutMeasurement.height
              nearBottomRef.current = distance < 120
            }}
            scrollEventThrottle={80}
            showsVerticalScrollIndicator={false}
          />
        )}

        {send.isError ? (
          // §3.1: hata accent DEĞİLDİR — mor "buradasın/bunu yapabilirsin" der,
          // bir şeyin bozuk olduğunu söylemez. (2026-08-04 müfettiş turu.)
          <Text
            variant="eyebrow"
            color={colors.error}
            style={styles.errorLine}
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
          >
            {(send.error as Error)?.message ?? 'Mesaj gönderilemedi.'}
          </Text>
        ) : null}

        {offline ? <OfflineNotice style={styles.offlineNotice} /> : null}

        <View style={styles.composer}>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Mesaj yaz…"
            placeholderTextColor={colors.textTertiary}
            multiline
            maxLength={2000}
            editable={!send.isPending && !offline}
            accessibilityLabel="Mesaj metni"
            accessibilityHint={offline ? 'Çevrimdışıyken mesaj gönderilemez' : undefined}
          />
          <Pressable
            onPress={onSend}
            disabled={draft.trim().length === 0 || send.isPending || offline}
            style={[
              styles.sendBtn,
              (draft.trim().length === 0 || send.isPending || offline) && styles.sendBtnDisabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Gönder"
            accessibilityState={{ disabled: offline }}
          >
            {send.isPending ? (
              <ActivityIndicator color={colors.accentFg} size="small" />
            ) : (
              <Text variant="label" color={colors.accentFg}>Gönder</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

/** Baloncuk altındaki saat — `14:32`. Cihazın yerel saatine göre. */
function saat(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
}

function Bubble({ message, mine }: { message: ChatMessage; mine: boolean }) {
  const zaman = saat(message.createdAt)
  return (
    <View style={[styles.bubbleRow, mine ? styles.rowMine : styles.rowOther]}>
      <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
        <Text variant="body" color={mine ? colors.accentFg : colors.textPrimary}>
          {message.body}
        </Text>
        {/* Zaman damgası + okundu (2026-08-05 denetimi): veri (`createdAt`,
            `readAt`) zaten geliyordu ama HİÇ gösterilmiyordu — kullanıcı
            mesajın ne zaman gittiğini ve okunup okunmadığını göremiyordu.
            Okundu yalnız KENDİ mesajımda anlamlı; karşı tarafınkinde
            göstermek bilgi vermez. */}
        <View style={styles.meta}>
          {zaman ? (
            <Text
              style={styles.metaText}
              color={mine ? colors.accentFg : colors.textSecondary}
            >
              {zaman}
            </Text>
          ) : null}
          {mine ? (
            <Text
              style={styles.metaText}
              color={colors.accentFg}
              accessibilityLabel={message.readAt ? 'Okundu' : 'İletildi'}
            >
              {message.readAt ? '✓✓' : '✓'}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  offlineNotice: { marginHorizontal: space[4], marginBottom: space[2] },
  safe: { flex: 1, backgroundColor: colors.bg },
  iskelet: { padding: space[5], gap: space[3] },
  flex: { flex: 1 },
  listContent: { paddingHorizontal: space[4], paddingVertical: space[4], gap: space[2] },
  bubbleRow: { flexDirection: 'row' },
  rowMine: { justifyContent: 'flex-end' },
  rowOther: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '78%',
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    borderRadius: radius.lg,
  },
  // Saat + okundu satırı: baloncuğun İÇİNDE, metnin altında, sağa yaslı.
  // `opacity` ile geri plana atılır — mesajın kendisi baskın kalmalı.
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: space[1],
    marginTop: space[1],
    opacity: 0.7,
  },
  metaText: { fontSize: fontSize.xs },
  bubbleMine: { backgroundColor: colors.accent, borderBottomRightRadius: radius.sm },
  bubbleOther: {
    backgroundColor: colors.navBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: radius.sm,
  },
  errorLine: { paddingHorizontal: space[4], paddingBottom: space[2], fontSize: fontSize.sm },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space[3],
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.navBg,
  },
  input: {
    flex: 1,
    minHeight: sizing.buttonHeight,
    maxHeight: 120,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    color: colors.textPrimary,
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    fontSize: fontSize.base,
  },
  sendBtn: {
    minWidth: 72,
    minHeight: sizing.buttonHeight,
    paddingHorizontal: space[4],
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.45 },
})
