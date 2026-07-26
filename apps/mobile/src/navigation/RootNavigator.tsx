import React from 'react'
import { Platform, StyleSheet, Text as RNText, View } from 'react-native'
import { NavigationContainer, DefaultTheme } from '@react-navigation/native'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { colors, fontSize, space } from '@/theme/tokens'
import { HomeNavigator } from '@/navigation/HomeNavigator'
import { TasteScreen } from '@/screens/TasteScreen'
import { RecapNavigator } from '@/navigation/RecapNavigator'
import { SocialNavigator } from '@/navigation/SocialNavigator'
import { ProfileScreen } from '@/screens/ProfileScreen'

/**
 * Kök gezinme — Bottom Navigation, TAM 5 sekme (design.md §5 kesin sınır).
 * Keşif + Mesajlar tek sekmede birleşti (§5 örneği). 6. sekme YASAK.
 */

const Tab = createBottomTabNavigator()

// design.md: ikon yerine sade metin etiketi (V1) — dış bağımlılık yok, hızlı.
const TABS: Record<string, string> = {
  Home: 'Ana Sayfa',
  Taste: 'Zevkin',
  Recap: 'Recap',
  Social: 'Keşif',
  Profile: 'Profil',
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

function TabLabel({ label, focused }: { label: string; focused: boolean }) {
  return (
    <RNText
      style={[
        styles.tabLabel,
        { color: focused ? colors.accent : colors.textTertiary },
      ]}
      numberOfLines={1}
    >
      {label}
    </RNText>
  )
}

export function RootNavigator() {
  return (
    <NavigationContainer theme={navTheme}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: colors.navBg },
          headerTitleStyle: { color: colors.textPrimary, fontSize: fontSize.lg, fontWeight: '700' },
          headerShadowVisible: false,
          tabBarStyle: styles.tabBar,
          tabBarShowLabel: false, // özel etiket kullanıyoruz
          // Dokunma hedefi ≥44pt (§6) — tabBarItem yüksekliği yeterli.
          tabBarIcon: ({ focused }) => <TabLabel label={TABS[route.name] ?? route.name} focused={focused} />,
        })}
      >
        {/* Ana Sayfa bir stack (özet → Dinleme Geçmişi) — kendi header'ı, tab header gizli. */}
        <Tab.Screen name="Home" component={HomeNavigator} options={{ headerShown: false }} />
        <Tab.Screen name="Taste" component={TasteScreen} options={{ title: 'Zevkin' }} />
        {/* Recap sekmesi bir stack (liste→story) — kendi header'ını yönetir,
            tab header'ı gizlenir (çift header olmasın). */}
        <Tab.Screen name="Recap" component={RecapNavigator} options={{ headerShown: false }} />
        {/* Keşif+Mesajlar bir stack (liste→sohbet, M6 mesaj gönderme) —
            kendi header'ını yönetir, tab header gizli (çift header olmasın). */}
        <Tab.Screen name="Social" component={SocialNavigator} options={{ headerShown: false }} />
        <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profil' }} />
      </Tab.Navigator>
    </NavigationContainer>
  )
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.navBg,
    borderTopColor: colors.navBorder,
    borderTopWidth: 1,
    height: Platform.OS === 'ios' ? 88 : 64,
    paddingTop: space[2],
  },
  tabLabel: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    letterSpacing: 0.3,
    textAlign: 'center',
    width: 80,
  },
})
