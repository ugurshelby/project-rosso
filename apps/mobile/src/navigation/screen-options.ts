import type { NativeStackNavigationOptions } from '@react-navigation/native-stack'
import { colors, fontSize } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

/**
 * Tüm stack'lerin ortak header stili — TEK kaynak.
 *
 * Beş navigatörde aynı beş satırı kopyalamak, bir gün birinin sapmasıyla
 * biter (bir ekranın header'ı farklı renkte kalır ve kimse fark etmez).
 * design.md §3: tek palet, tek dil.
 *
 * FAZ FRONTEND-PREMIUM madde 1b (2026-08-13): başlık fontu Bebas Neue'ye
 * çevrildi — `Text variant="title"` ile aynı kimlik ailesi
 * (`fontFamily.analytics`). Native header `Text` component'inin kendi
 * `variant` sistemine tabi değil, bu yüzden `headerTitleStyle` düzeyinde
 * ayrıca uygulanması gerekiyordu. Tek kesim font olduğu için `fontWeight`
 * VERİLMEZ — RN sahte kalınlaştırma uygular, harfler bulanıklaşır
 * (`components/ui/text.tsx`'teki aynı guard).
 */
export const stackScreenOptions: NativeStackNavigationOptions = {
  headerStyle: { backgroundColor: colors.navBg },
  headerTitleStyle: {
    color: colors.textPrimary,
    fontFamily: fontFamily.analytics,
    fontSize: fontSize.xl,
  },
  // Geri oku accent: bir AKSİYON (§3.1 — "ne yapabileceğini işaretler").
  headerTintColor: colors.accent,
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
  // §8: geçişler web'den bir tık kısa; native driver'lı platform animasyonu.
  animation: 'slide_from_right',
}
