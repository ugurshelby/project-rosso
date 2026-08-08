import type { NativeStackNavigationOptions } from '@react-navigation/native-stack'
import { colors, fontSize } from '@/theme/tokens'

/**
 * Tüm stack'lerin ortak header stili — TEK kaynak.
 *
 * Beş navigatörde aynı beş satırı kopyalamak, bir gün birinin sapmasıyla
 * biter (bir ekranın header'ı farklı renkte kalır ve kimse fark etmez).
 * design.md §3: tek palet, tek dil.
 */
export const stackScreenOptions: NativeStackNavigationOptions = {
  headerStyle: { backgroundColor: colors.navBg },
  headerTitleStyle: {
    color: colors.textPrimary,
    fontSize: fontSize.lg,
    fontWeight: '700',
  },
  // Geri oku accent: bir AKSİYON (§3.1 — "ne yapabileceğini işaretler").
  headerTintColor: colors.accent,
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
  // §8: geçişler web'den bir tık kısa; native driver'lı platform animasyonu.
  animation: 'slide_from_right',
}
