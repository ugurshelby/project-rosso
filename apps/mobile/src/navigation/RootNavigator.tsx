import React from 'react'
import { Platform, StyleSheet, Text as RNText, View } from 'react-native'
import { NavigationContainer, DefaultTheme } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Ionicons } from '@expo/vector-icons'
import { colors, fontSize, radius, space } from '@/theme/tokens'
import { HomeNavigator } from '@/navigation/HomeNavigator'
import { TasteNavigator } from '@/navigation/TasteNavigator'
import { RecapNavigator } from '@/navigation/RecapNavigator'
import { LibraryNavigator } from '@/navigation/LibraryNavigator'
import { ProfileNavigator } from '@/navigation/ProfileNavigator'

/**
 * Kök gezinme — Bottom Navigation, TAM 5 sekme (design.md §5 kesin sınır).
 *
 * Sekme seçimi (§5 kriterleri: en sık kullanım · alışkanlık · başparmak
 * erişimi · öğrenme kolaylığı):
 *   Ana Sayfa · Zevkin · Recap · Listeler · Profil
 *
 * Efendim'in 2026-08-04 önceliği: müzik odaklı sayfalar. Keşif/Mesajlar
 * (sosyal) bu turda sekmeden ÇIKTI — kod silinmedi, Profil stack'inden
 * erişilebilir kalıyor. 6. sekme YASAK.
 *
 * Ayarlar · Veri · Otomasyonlar nadir kullanılır → Profil stack'inde
 * (§5: "Drawer yalnız ayarlar/yardım gibi ikincil linkler").
 */

const Tab = createBottomTabNavigator()

/** Sekme kimlikleri: etiket + ikon çifti (dolu = aktif, outline = pasif). */
const TABS: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap; iconActive: keyof typeof Ionicons.glyphMap }
> = {
  Home: { label: 'Ana Sayfa', icon: 'home-outline', iconActive: 'home' },
  Taste: { label: 'Zevkin', icon: 'sparkles-outline', iconActive: 'sparkles' },
  Recap: { label: 'Recap', icon: 'albums-outline', iconActive: 'albums' },
  Library: { label: 'Listeler', icon: 'list-outline', iconActive: 'list' },
  Profile: { label: 'Profil', icon: 'person-outline', iconActive: 'person' },
}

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
 * §3.1: aktif sekme accent alır (bu bir DURUM: "buradasın"). Pasif sekmeler
 * `textTertiary` — mobil §7 gereği bu değer web'in düzeltilmiş kontrastından
 * geliyor (#8B85A6), okunaksız gri değil.
 *
 * §3.4'ün mobil karşılığı: web'de aktif menü "sol kenar çizgisi"dir; alt
 * gezinmede o yön çalışmaz, karşılığı ÜST kenar çizgisidir — dolu kutu değil.
 */
function TabItem({
  routeName,
  focused,
}: {
  routeName: string
  focused: boolean
}) {
  const tab = TABS[routeName]
  if (!tab) return null

  return (
    <View style={styles.tabItem}>
      {/* Aktif göstergesi: üst kenarda ince accent çizgi (dolu kutu DEĞİL) */}
      <View style={[styles.tabIndicator, focused && styles.tabIndicatorActive]} />
      <Ionicons
        name={focused ? tab.iconActive : tab.icon}
        size={22}
        color={focused ? colors.accent : colors.textTertiary}
      />
      {/* Etiket 12px — §4: 12px yalnız etiket/eyebrow'da meşru, gövde değil */}
      <RNText
        numberOfLines={1}
        style={[styles.tabLabel, { color: focused ? colors.accent : colors.textTertiary }]}
      >
        {tab.label}
      </RNText>
    </View>
  )
}

export function RootNavigator() {
  return (
    <NavigationContainer theme={navTheme}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false, // her sekme kendi stack header'ını yönetir
          tabBarStyle: styles.tabBar,
          tabBarShowLabel: false, // özel etiket kullanıyoruz (ikon+metin birlikte)
          tabBarItemStyle: styles.tabBarItem,
          // Dokunma hedefi ≥44pt (§6) — tabBarItem yüksekliği bunu karşılar.
          tabBarAccessibilityLabel: TABS[route.name]?.label,
          tabBarIcon: ({ focused }) => <TabItem routeName={route.name} focused={focused} />,
        })}
      >
        <Tab.Screen name="Home" component={HomeNavigator} />
        <Tab.Screen name="Taste" component={TasteNavigator} />
        <Tab.Screen name="Recap" component={RecapNavigator} />
        <Tab.Screen name="Library" component={LibraryNavigator} />
        <Tab.Screen name="Profile" component={ProfileNavigator} />
      </Tab.Navigator>
    </NavigationContainer>
  )
}

const styles = StyleSheet.create({
  /**
   * §9: blur YALNIZ sabit yüzeylerde meşru — tab bar sabit bir yüzey.
   * Yine de performans önceliği (§1) gereği gerçek blur yerine opak zemin
   * kullanıyoruz: OLED'de fark görünmez, kare hızı garanti.
   */
  tabBar: {
    backgroundColor: colors.navBg,
    borderTopColor: colors.navBorder,
    borderTopWidth: StyleSheet.hairlineWidth,
    height: Platform.OS === 'ios' ? 88 : 68,
    paddingTop: space[1],
    paddingBottom: Platform.OS === 'ios' ? space[6] : space[2],
  },
  tabBarItem: { minHeight: 44 },
  tabItem: { alignItems: 'center', justifyContent: 'flex-start', width: 76, paddingTop: space[2] },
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
})
