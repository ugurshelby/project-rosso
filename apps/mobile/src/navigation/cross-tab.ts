/**
 * Sekmeler arası gezinme yardımcıları.
 *
 * FAZ 1'de bazı ekranlar başka SEKMEYE taşındı:
 *   `History`     Ana Sayfa stack'i → **kendi sekmesi**
 *   `Journey*`    Zevkin sekmesi    → **Recap** sekmesi
 *   `Automations` Profil stack'i    → **Library/CreatePlaylist**
 *
 * Aynı stack içindeki `navigate('X')` çağrıları artık çalışmıyor; hedef
 * başka sekmede. React Navigation'da bu **iç içe** gezinmedir:
 * `navigate(SEKME, { screen: EKRAN })`.
 *
 * ⚠ NEDEN YARDIMCI FONKSİYON: Çağrı yerlerine `as never` serpiştirmek
 *   tip güvenliğini öldürürdü. Burada tip daraltma **tek yerde** yapılır,
 *   hedefler sabit — yanlış rota adı yazılırsa burada yakalanır.
 */

import type { NavigationProp } from '@react-navigation/native'

/** Kök sekme adları — `RootNavigator`'daki `Tab.Screen` isimleriyle aynı. */
export type RootTab = 'Library' | 'Recap' | 'Home' | 'Social' | 'History'

/**
 * Başka bir sekmeye, o sekmenin belirli bir ekranına gider.
 *
 * @example
 * goToTab(navigation, 'Library', 'CreatePlaylist')
 */
export function goToTab(
  navigation: NavigationProp<Record<string, object | undefined>>,
  tab: RootTab,
  screen?: string,
  params?: object,
): void {
  const parent = navigation.getParent()
  // Sekme navigatörü yoksa (test/izole render) sessizce çık — çökmesin.
  if (!parent) return

  // ⚠ Tip daraltma TEK yerde: `getParent()` gevşek tip döndürür, iç içe
  //   gezinmenin (`{ screen, params }`) imzası jenerik olarak çözülemiyor.
  //   Çağrı yerlerine `as never` serpiştirmek yerine burada kapatıyoruz.
  const git = parent.navigate as (name: string, params?: object) => void
  git(tab, screen ? { screen, params } : undefined)
}

/** Dinleme Geçmişi sekmesi. */
export function goToHistory(navigation: NavigationProp<Record<string, object | undefined>>): void {
  goToTab(navigation, 'History')
}

/** Playlist oluştur + otomasyonlar (eski `Automations`). */
export function goToCreatePlaylist(
  navigation: NavigationProp<Record<string, object | undefined>>,
): void {
  goToTab(navigation, 'Library', 'CreatePlaylist')
}

/** Sosyal sekmesi. */
export function goToSocial(navigation: NavigationProp<Record<string, object | undefined>>): void {
  goToTab(navigation, 'Social')
}

/**
 * Müzikal Yolculuk — yıl listesi.
 *
 * ⚠ Journey **Recap sekmesine taşındı** (Efendim, 2026-08-07):
 *   *"Journey her iki yerde de en üstte hero section olarak olacak —
 *   journey bizim imzamız, onu parlatacağız."*
 *   Eskiden Zevkin sekmesindeydi; o sekme kalktı.
 */
export function goToJourneyYears(
  navigation: NavigationProp<Record<string, object | undefined>>,
): void {
  goToTab(navigation, 'Recap', 'JourneyYears')
}

/** Müzikal Yolculuk — tam ekran sinematik anlatı. */
export function goToJourneyImmersive(
  navigation: NavigationProp<Record<string, object | undefined>>,
  year?: number,
): void {
  goToTab(navigation, 'Recap', 'JourneyImmersive', year ? { year } : undefined)
}

/**
 * Recap sekmesi — isteğe bağlı olarak doğrudan bir story'ye.
 *
 * Dashboard'daki "Recaplerin" kartları bunu kullanır: kullanıcı Ana Sayfa'dan
 * bir recap'e dokunduğunda Recap sekmesine geçip story'yi açar.
 */
export function goToRecap(
  navigation: NavigationProp<Record<string, object | undefined>>,
  periodLabel?: string,
): void {
  if (periodLabel) {
    goToTab(navigation, 'Recap', 'RecapStory', { periodLabel })
  } else {
    goToTab(navigation, 'Recap')
  }
}
