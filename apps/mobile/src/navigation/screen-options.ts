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

  /*
   * ══════════════════════════════════════════════════════════════════
   * 🔴 K3 (2026-08-14) — KAYDIRARAK GERİ
   * ══════════════════════════════════════════════════════════════════
   *
   * §2.4 *"Kaydırma jesti desteklenir"* diyordu; ölçtüm — **açık değildi**.
   * `native-stack`'te `gestureEnabled` iOS'ta varsayılan açık, **Android'de
   * varsayılan KAPALI**. Hedefimiz Android APK olduğu için kural kâğıtta
   * kalmıştı: kullanıcının detay sayfasından çıkmasının tek yolu üstteki
   * geri okuydu — yani ekranın **en uzak köşesi** (§6.2 Fitts ihlali).
   *
   * ⚠ `apple-design` §7 (spatial consistency): ekran sağdan giriyorsa
   *   (`slide_from_right`) sağa kaydırılarak çıkabilmeli. Giriş ve çıkış
   *   aynı yolu izler.
   */
  gestureEnabled: true,
  gestureDirection: 'horizontal',

  /*
   * 🔴 K5 (2026-08-14) — GEZİNME SÜREKLİLİĞİ.
   *
   * `animation: 'slide_from_right'` tek başına yeni ekranı içeri kaydırır
   * ama ALTTAKİ ekran donuk durur — iki ayrı slayt gibi okunur.
   * `slide_from_right` + `animationDuration` ile geçiş süresi §11'in
   * 200-250ms bandına çekiliyor (platform varsayılanı daha uzun ve
   * "ağır" hissettiriyordu).
   *
   * ⚠ Süre 250'nin ÜSTÜNE çıkarılmaz: gezinme gecikmesi, uygulamanın
   *   yavaş olduğu hissini üretir — §1'deki öncelik sırası
   *   (*Performans > Hız > … > Tasarım*) burada bağlayıcıdır.
   */
  animationDuration: 240,
}
