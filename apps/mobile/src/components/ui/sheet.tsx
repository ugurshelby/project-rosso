/**
 * Bottom Sheet — §2.3'ün **hiç uygulanmamış** kalıbı (K3, 2026-08-14).
 *
 * 🔴 NEDEN VAR: §2.3 menü kalıpları tablosu *"Sheet → bağlam koruyan ikincil
 *    eylem · filtre paneli · bildirim paneli"* diyordu. Ölçtüm: projede
 *    `Modal` kullanımı **0**, sheet **hiç yoktu**. Kalıp kâğıtta duruyordu;
 *    ikincil eylemler ya yeni bir ekrana itiliyor ya native `Alert`'e
 *    sıkıştırılıyordu — ikisi de bağlamı koparır.
 *
 * ## Neden jest zorunlu, neden sadece "kapat" düğmesi yetmez
 *
 * `apple-design` §2 (direct manipulation) + §3 (interruptibility): sheet
 * parmağa **yapışık** hareket etmeli ve kullanıcı fikrini değiştirdiğinde
 * yarı yoldan geri çekebilmeli. Yalnız düğmeyle kapanan bir panel "modal
 * bir engel" gibi okunur; sürüklenebilen panel "elimde tuttuğum bir yüzey"
 * gibi okunur. Fark tamamen histir ve Instagram alışkanlığının merkezidir
 * (§1 Jakob's Law).
 *
 * ## Kapanma kararı: KONUM değil HIZ
 *
 * 🔴 `apple-design` §6 + Quick Reference: *"Decide reverse vs. commit — use
 *    velocity SIGN, not position."* Kullanıcı paneli hızlıca aşağı fırlattıysa
 *    parmağını nerede bıraktığı önemsizdir — niyeti bellidir, kapanmalı.
 *    Yalnız mesafeye bakan bir sheet, hızlı bir savurmadan sonra geri
 *    zıplayarak kullanıcıyla tartışır.
 *
 *    Bu yüzden karar iki kapılı: **ya yeterince hızlı aşağı** (velocity)
 *    **ya da yeterince aşağı** (position).
 */

import React, { useCallback, useEffect, useState } from 'react'
import {
  Animated,
  BackHandler,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native'
import { BlurView } from './blur-view'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { colors, radius, sizing, space } from '@/theme/tokens'
import { haptics, springs } from '@/theme/physics'
import { sheetKapanmali } from '@/lib/sheet-policy'
import { Text } from './text'
import { useReduceMotion } from './motion'

export function Sheet({
  visible,
  onClose,
  title,
  glass = true,
  children,
}: {
  visible: boolean
  onClose: () => void
  title?: string
  /** Glassmorphic blur katmanı (varsayılan: true) */
  glass?: boolean
  children: React.ReactNode
}) {
  const { height: ekranYuksekligi } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const reduceMotion = useReduceMotion()

  /* ⚠ `useState` — gerekçe `use-press-physics.ts` (`react-hooks/refs`). */
  const [y] = useState(() => new Animated.Value(ekranYuksekligi))
  const [perde] = useState(() => new Animated.Value(0))
  /*
   * Panelin gerçek yüksekliği — `onLayout`'tan ÖLÇÜLÜR, varsayılmaz.
   * Kapanma eşiği buna göre hesaplanır; sabit bir piksel eşiği kısa
   * panelde çok geç, uzun panelde çok erken kapatırdı.
   */
  const [panelYuksekligi, setPanelYuksekligi] = useState(0)

  const ac = useCallback(() => {
    Animated.parallel([
      Animated.spring(y, { ...springs.sheet, toValue: 0 }),
      Animated.timing(perde, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start()
  }, [y, perde])

  /**
   * Kapanış — panel aşağı iner, perde söner, SONRA `onClose` çağrılır.
   * ⚠ `onClose`'u hemen çağırmak paneli anında yok ederdi (unmount);
   *   kullanıcı kapanış hareketini hiç görmezdi.
   */
  const kapat = useCallback(
    (hiz = 0) => {
      /*
       * 🔴 K6 (2026-08-14) — denetimde yakalandı: açılış reduce-motion'ı
       *    onurlandırıyordu ama KAPANIŞ her hâlükârda yay ile iniyordu.
       *    Yarım uygulanmış erişilebilirlik, uygulanmamış sayılır: panelin
       *    ekranın yarısını kat eden hareketi tam da §14'ün önlemek
       *    istediği vestibüler harekettir.
       */
      if (reduceMotion) {
        y.setValue(ekranYuksekligi)
        perde.setValue(0)
        onClose()
        return
      }
      Animated.parallel([
        Animated.spring(y, {
          ...springs.sheet,
          toValue: ekranYuksekligi,
          velocity: hiz,
        }),
        Animated.timing(perde, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start(({ finished }) => {
        if (finished) onClose()
      })
    },
    [y, perde, ekranYuksekligi, onClose, reduceMotion],
  )

  useEffect(() => {
    if (!visible) return
    if (reduceMotion) {
      /* §14: hareket yerine anında yerleşme + çapraz sönüm. */
      y.setValue(0)
      perde.setValue(1)
      return
    }
    y.setValue(ekranYuksekligi)
    ac()
  }, [visible, reduceMotion, y, perde, ekranYuksekligi, ac])

  /*
   * ⚠ Android donanım geri tuşu sheet'i kapatır (§2.4: *"her stack
   *   ekranında çalışır — pazarlık yok"*). `Modal`ın kendi
   *   `onRequestClose`'u da bağlanıyor; ikisi birden olmalı çünkü
   *   `onRequestClose` yalnız Android'de tetiklenir.
   */
  useEffect(() => {
    if (!visible) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      kapat()
      return true
    })
    return () => sub.remove()
  }, [visible, kapat])

  /*
   * 🔴 SÜRÜKLEME — 1:1 takip (`apple-design` §2).
   *
   * ⚠ Yalnız AŞAĞI hareket panele uygulanır (`Math.max(0, …)`): yukarı
   *   sürükleme paneli tavana yapıştırmaz. Bu, §9'un rubber-banding
   *   kuralının en sade hâli — sınırda direnç, sert duvar değil.
   */
  const surukle = Gesture.Pan()
    .onChange((e) => {
      const yeni = Math.max(0, e.translationY)
      y.setValue(yeni)
    })
    .onEnd((e) => {
      /*
       * Karar `lib/sheet-policy.ts`'ten gelir — burada TEKRAR yazılmaz.
       * §14: saf mantık RN'e bağımlı dosyalardan ayrı tutulur ve orada
       * test edilir (bu dosya `react-native` import ettiği için Node
       * test ortamında parse edilemez).
       */
      if (sheetKapanmali(e.translationY, e.velocityY, panelYuksekligi || ekranYuksekligi)) {
        haptics.snap()
        kapat(e.velocityY)
      } else if (reduceMotion) {
        /*
         * K6: reduce-motion'da geri oturma da anında olur. ⚠ Sürüklemenin
         * KENDİSİ engellenmez — o kullanıcının doğrudan kontrolüdür,
         * kendiliğinden oynayan bir animasyon değil (§14 ayrımı).
         */
        y.setValue(0)
      } else {
        /* Geri otur — kullanıcının hızını devral (§5 velocity handoff). */
        Animated.spring(y, { ...springs.sheet, toValue: 0, velocity: e.velocityY }).start()
      }
    })
    /* ⚠ `runOnJS` gerekmiyor: `Animated.Value.setValue` ve spring JS
       thread'inde çalışıyor. Reanimated worklet'ine geçilirse bu değişir. */
    .runOnJS(true)

  if (!visible) return null

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={() => kapat()}
      statusBarTranslucent
    >
      {/*
        Perde — §12 "dim to focus": modal bir görev, arkasını karartır.
        Perdeye dokunmak kapatır (iOS/Instagram alışkanlığı).
      */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.perde, { opacity: perde }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => kapat()}
          accessibilityRole="button"
          accessibilityLabel="Kapat"
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.panel,
          { paddingBottom: insets.bottom + space[4], transform: [{ translateY: y }] },
        ]}
        onLayout={(e) => setPanelYuksekligi(e.nativeEvent.layout.height)}
        /*
         * 🔴 K6 (2026-08-14) — denetimde yakalandı: sheet ekran okuyucuya
         *    modal olduğunu SÖYLEMİYORDU. `accessibilityViewIsModal`
         *    olmadan TalkBack/VoiceOver, panelin ARKASINDAKİ içeriğe
         *    gezinebilir — görme engelli kullanıcı, görsel olarak
         *    perdelenmiş ve dokunulamaz bir listede kaybolur.
         *
         * ⚠ Bu, "renk kontrastı" gibi ölçülen bir şey değil; yalnız
         *   ekran okuyucuyla fark edilir. Yeni bir modal yüzey açan
         *   herkes bunu eklemek zorunda.
         */
        accessibilityViewIsModal
        accessibilityRole="none"
      >
        {glass ? (
          <BlurView
            intensity={45}
            tint="dark"
            style={[StyleSheet.absoluteFill, styles.blurFill]}
          />
        ) : null}
        <View pointerEvents="none" style={styles.topHighlight} />

        {/*
          Sürükleme yalnız BAŞLIK bölgesinden — gövde kaydırılabilir içerik
          taşıyabilir ve iki jest birbiriyle kavga etmemeli.
        */}
        <GestureDetector gesture={surukle}>
          <View style={styles.tutamakAlani}>
            {/* Tutamak: "bu yüzey sürüklenebilir" diyen görsel ipucu. */}
            <View style={styles.tutamak} />
            {title ? (
              <Text variant="title" style={styles.baslik}>
                {title}
              </Text>
            ) : null}
          </View>
        </GestureDetector>

        <View style={styles.govde}>{children}</View>
      </Animated.View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  perde: { backgroundColor: 'rgba(6, 5, 12, 0.72)' },
  panel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    /* §11.1 yüzey rampası: sheet en üst katman → `elev3`. */
    backgroundColor: colors.elev3,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.edge3,
    /* §12: yükseltilmiş yüzey gerçek gölge alır. */
    shadowColor: '#000000',
    shadowOpacity: 0.7,
    shadowRadius: 34,
    shadowOffset: { width: 0, height: -8 },
    elevation: 24,
    maxHeight: '88%',
  },
  /*
   * 🔴 K6 (2026-08-14) — denetimde ölçüldü: başlıksız bir sheet'te bu alan
   *    yalnız 8+4+12 = **24pt** yüksekliğindeydi (§6.2 minimum 44pt).
   *    Sürükleme jestinin tek tutamağı budur; küçük olması jestin
   *    "tutmuyor" hissetmesine yol açar — kullanıcı hatayı kendinde arar.
   */
  tutamakAlani: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: sizing.touchTarget,
    paddingTop: space[2],
    paddingBottom: space[3],
    paddingHorizontal: space[5],
  },
  tutamak: {
    width: 40,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: colors.edge3,
    marginBottom: space[3],
  },
  baslik: { alignSelf: 'flex-start' },
  govde: { paddingHorizontal: space[5] },
  blurFill: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    overflow: 'hidden',
  },
  topHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
})
