import React, { useEffect, useState } from 'react'
import { Animated, StyleSheet, Text as RNText, View } from 'react-native'
import { NavigationContainer, DefaultTheme } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Ionicons } from '@expo/vector-icons'
import { colors, fontSize, radius, space } from '@/theme/tokens'
import { haptics, springs } from '@/theme/physics'
import { useReduceMotion } from '@/components/ui'
import { LibraryNavigator } from '@/navigation/LibraryNavigator'
import { RecapNavigator } from '@/navigation/RecapNavigator'
import { HomeNavigator } from '@/navigation/HomeNavigator'
import { JourneyNavigator } from '@/navigation/JourneyNavigator'
import { HistoryNavigator } from '@/navigation/HistoryNavigator'
import { tabBarStyles } from '@/navigation/tab-bar-styles'
import { TabBarBackground } from '@/navigation/tab-bar-background'
import { OfflineBanner } from '@/components/offline-banner'

/**
 * Kök gezinme — Bottom Navigation, TAM 5 sekme (mobil-design.md §2.1).
 *
 * ## V3 yapısı (Efendim kararı, 2026-08-07)
 *
 * ```
 * Playlists · Recap · [Dashboard] · Journey · History
 * ```
 *
 * | Değişiklik | Gerekçe |
 * |---|---|
 * | **Dashboard MERKEZDE** ve her zaman vurgulu | Efendim: *"dashboard kısmı vurgulu olmalı"* |
 * | **Date/Music toggle KALDIRILDI** | Social birleşmesi yer açtı; iki mod aynı konumda farklı sayfa demekti — Jakob's Law ve Consistency'yi birden deliyordu |
 * | **Taste sekmesi YOK** | S1 kararı: Dashboard'da CTA kartı olarak açılır |
 * | **Profil sekmesi YOK** | Üst şeritteki **avatar**'dan açılır |
 * | **History sekme OLDU** | Efendim: *"geçmiş sayfası kendine ait bir sayfayı hak ediyor"* |
 * | **Social sekme YOK** | Kişisel Rosso — Journey 4. sırada |
 *
 * 6. sekme YASAK — sınır aşılmaz.
 */

const Tab = createBottomTabNavigator()

/**
 * Sekme kimlikleri: etiket + ikon çifti (dolu = aktif, outline = pasif).
 *
 * ⚠ Sıra ÖNEMLİ: `Home` ortada (3. sırada) — başparmağın en rahat ulaştığı
 *   nokta ve görsel merkez. Aşağıdaki `Tab.Screen` sırası bunu uygular.
 */
const TABS: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap; iconActive: keyof typeof Ionicons.glyphMap }
> = {
  Library: { label: 'Listeler', icon: 'list-outline', iconActive: 'list' },
  Recap: { label: 'Recap', icon: 'albums-outline', iconActive: 'albums' },
  Home: { label: 'Ana Sayfa', icon: 'home-outline', iconActive: 'home' },
  Journey: { label: 'Yolculuk', icon: 'compass-outline', iconActive: 'compass' },
  History: { label: 'Geçmiş', icon: 'time-outline', iconActive: 'time' },
}

/** Dashboard her zaman vurgulu — aktif olmasa bile (Efendim kararı). */
const ALWAYS_HIGHLIGHTED = 'Home'

const navTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.navBg,
    text: colors.textPrimary,
    border: colors.navBorder,
    primary: colors.accent,
  },
}

/**
 * Sekme öğesi — ikon + etiket.
 *
 * §4: aktif sekme accent alır (bu bir DURUM: "buradasın"). Pasif sekmeler
 * `textTertiary` — §7 gereği web'in düzeltilmiş kontrastından (#8B85A6),
 * okunaksız gri değil.
 *
 * Aktif göstergesi ÜST kenar çizgisi (dolu kutu değil) — web'de aktif menü
 * "sol kenar çizgisi"dir; alt gezinmede o yön çalışmaz, karşılığı üsttür.
 *
 * ⚠ Dashboard vurgusu: aktif değilken bile ikon `textSecondary` (diğerleri
 *   `textTertiary`) — "burası merkez" hissi. Accent DEĞİL: accent yalnız
 *   gerçekten bulunulan sekmeye ait, yoksa iki yerde birden "buradasın"
 *   denmiş olurdu.
 */
function TabItem({ routeName, focused }: { routeName: string; focused: boolean }) {
  const tab = TABS[routeName]
  const reduceMotion = useReduceMotion()
  /*
   * 🔴 K2 (2026-08-14) — SEKME FİZİĞİ. Efendim: *"navbar bana iOS gibi
   *    gelmiyor."* Ölçtüm: sekme değişiminde HİÇBİR hareket yoktu — ikon ve
   *    gösterge anında takas ediliyordu. iOS'ta seçilen sekme ikonu kısa bir
   *    yayla "yerine oturur"; bu, dokunuşun karşılık bulduğunu söyleyen
   *    en küçük ve en önemli sinyaldir (`apple-design` §1).
   *
   * ⚠ Hook'lar erken `return`'den ÖNCE çağrılmak zorunda (React kuralı) —
   *   bu yüzden `tab` kontrolü aşağıda.
   */
  /* ⚠ `useState` — `useRef` değil: değer render sırasında `interpolate` ile
     okunuyor (`react-hooks/refs`). Gerekçe `use-press-physics.ts`'te. */
  const [secim] = useState(() => new Animated.Value(focused ? 1 : 0))

  useEffect(() => {
    if (reduceMotion) {
      secim.setValue(focused ? 1 : 0)
      return
    }
    Animated.spring(secim, { ...springs.press, toValue: focused ? 1 : 0 }).start()
  }, [focused, secim, reduceMotion])

  useEffect(() => () => secim.stopAnimation(), [secim])

  if (!tab) return null

  const vurgulu = routeName === ALWAYS_HIGHLIGHTED
  const renk = focused
    ? colors.accent
    : vurgulu
      ? colors.textSecondary
      : colors.textTertiary

  return (
    <View style={styles.tabItem}>
      {/*
        Aktif göstergesi artık genişleyerek gelir — anlık belirmek yerine.
        `scaleX` kullanılıyor çünkü native driver `width`i animate edemez
        (§11: yalnız transform/opacity).
      */}
      <Animated.View
        style={[
          styles.tabIndicator,
          focused && styles.tabIndicatorActive,
          { transform: [{ scaleX: secim }] },
        ]}
      />
      <Animated.View
        style={{
          transform: [
            {
              scale: secim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }),
            },
          ],
        }}
      >
        <Ionicons name={focused ? tab.iconActive : tab.icon} size={22} color={renk} />
      </Animated.View>
      {/* Etiket 12px — §5: 12px yalnız etiket/eyebrow'da meşru, gövde değil */}
      <RNText
        numberOfLines={1}
        style={[styles.tabLabel, { color: renk }, vurgulu && styles.tabLabelStrong]}
      >
        {tab.label}
      </RNText>
    </View>
  )
}

export function RootNavigator() {
  return (
    <NavigationContainer theme={navTheme}>
      <View style={styles.root}>
        <OfflineBanner />
        <View style={styles.tabs}>
          <Tab.Navigator
            screenOptions={({ route }) => ({
              headerShown: false, // her sekme kendi stack header'ını yönetir
              tabBarStyle: tabBarStyles.tabBar,
              // §12 — cam yüzey; gerekçe `tab-bar-background.tsx`.
              tabBarBackground: () => <TabBarBackground />,
              tabBarShowLabel: false, // özel etiket (ikon+metin birlikte)
              tabBarItemStyle: styles.tabBarItem,
              // Dokunma hedefi ≥44pt (§6.2) — tabBarItem yüksekliği karşılar.
              tabBarAccessibilityLabel: TABS[route.name]?.label,
              tabBarIcon: ({ focused }) => <TabItem routeName={route.name} focused={focused} />,

              /*
               * 🔴 K5 (2026-08-14) — SEKME GEÇİŞ SÜREKLİLİĞİ.
               *
               * Ölçtüm: sekme değişiminde **hiçbir geçiş yoktu** — ekran
               * anında takas oluyordu. `apple-design` §1: ani takas,
               * arayüzün "bir şey olduğunu" söylemesinin en zayıf hâli;
               * kullanıcı nereden nereye gittiğini kaçırır.
               *
               * ⚠ `shift` DEĞİL `fade` seçildi: `shift` sekmeleri yatay
               *   kaydırır ve bu, stack'in `slide_from_right` diliyle
               *   çakışırdı — aynı yönde iki farklı anlam (biri "derine
               *   in", diğeri "yan sekmeye geç"). Çapraz sönüm ikisini
               *   ayırır: derinlik kayar, sekme söner.
               *
               * ⚠ Süre §11 bandının ALT ucunda (200ms): sekme geçişi en
               *   sık yapılan hareket; buradaki her fazladan milisaniye
               *   uygulamayı ağır hissettirir (§1 öncelik sırası).
               */
              animation: 'fade',
              transitionSpec: {
                animation: 'timing',
                config: { duration: 200 },
              },
            })}
            /*
             * 🔴 K2 (2026-08-14): sekmeye dokunuşta seçim haptiği.
             *
             * ⚠ `screenListeners` (navigatör düzeyi) kullanılıyor — beş
             *   `Tab.Screen`'e ayrı ayrı `listeners` yazmak aynı satırı beş
             *   kez kopyalamak olurdu ve biri unutulduğunda tek sekme
             *   sessiz kalırdı (`screen-options.ts`'teki "tek kaynak"
             *   gerekçesinin aynısı).
             *
             * ⚠ Zaten aktif sekmeye basmak haptik ALMAZ: bir seçim
             *   değişimi olmadı (§13.1 Causality). `tabPress` olayının
             *   hedefi, o an odaklı rotayla karşılaştırılıyor.
             */
            screenListeners={({ navigation, route }) => ({
              tabPress: () => {
                const state = navigation.getState()
                const aktifRota = state.routes[state.index]?.name
                if (aktifRota !== route.name) haptics.selection()
              },
            })}
            // Uygulama HER ZAMAN Dashboard'da açılır — merkez sekme.
            initialRouteName="Home"
          >
            {/* Sıra = ekrandaki sıra. Home 3. sırada: görsel merkez. */}
            <Tab.Screen name="Library" component={LibraryNavigator} />
            <Tab.Screen name="Recap" component={RecapNavigator} />
            <Tab.Screen name="Home" component={HomeNavigator} />
            <Tab.Screen name="Journey" component={JourneyNavigator} />
            <Tab.Screen name="History" component={HistoryNavigator} />
          </Tab.Navigator>
        </View>
      </View>
    </NavigationContainer>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  tabs: { flex: 1 },
  /**
   * §12: blur YALNIZ sabit yüzeylerde meşru — tab bar sabit bir yüzey.
   * Stil: `navigation/tab-bar-styles.ts` (immersive ekranlar aynı kaynaktan
   * geri alır).
   */
  tabBarItem: { minHeight: 44 },
  tabItem: { alignItems: 'center', justifyContent: 'flex-start', width: 72, paddingTop: space[2] },
  tabIndicator: {
    position: 'absolute',
    top: 0,
    width: 22,
    height: 2,
    borderRadius: radius.full,
    backgroundColor: 'transparent',
  },
  tabIndicatorActive: { backgroundColor: colors.accent },
  tabLabel: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    letterSpacing: 0.2,
    textAlign: 'center',
    marginTop: 3,
  },
  /** Dashboard etiketi bir tık kalın — merkez sekme işareti. */
  tabLabelStrong: { fontWeight: '700' },
})
