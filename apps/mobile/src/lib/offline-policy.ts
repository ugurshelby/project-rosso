/**
 * Çevrimdışı kararları — SAF mantık, React Native'e bağımlı DEĞİL.
 *
 * 🔴 NEDEN AYRI DOSYA (mobil-design.md §14 test kuralı):
 *    *"saf mantık (biçimlendirme, renk, türetme) RN'e bağımlı modüllerden
 *    AYRI tutulur"* — RN'in Flow sözdizimi Node test ortamında parse
 *    edilemez.
 *
 *    Bu kuralı FAZ 9'da bizzat çiğnedim: kararı `use-online-status.ts`
 *    içine koydum, o dosya `@react-native-community/netinfo` çekiyor ve
 *    test `SyntaxError: Unexpected token 'typeof'` ile çöktü. Karar buraya
 *    taşındı; hook yalnız aboneliği yönetiyor.
 */

/**
 * Cihaz çevrimdışı mı?
 *
 * ⚠ `isInternetReachable` AYRI bir sinyal: cihaz Wi-Fi'ye BAĞLI olabilir ama
 *   internet çıkışı olmayabilir (otel portalı, kotası bitmiş hat). Yalnız
 *   `isConnected`'e bakmak bu durumu "çevrimiçi" sanardı.
 *
 * ⚠ `null` = henüz bilinmiyor → **çevrimiçi varsayılır**. Aksi hâlde
 *   uygulama açılışta bir an "çevrimdışı" gösterip yanıp sönerdi.
 */
export function isOffline(
  isConnected: boolean | null,
  isInternetReachable: boolean | null,
): boolean {
  if (isConnected === false) return true
  if (isConnected === true && isInternetReachable === false) return true
  return false
}

/**
 * Bir yüzey çevrimdışıyken tam panel mi göstermeli, yoksa şerit mi?
 *
 * Efendim'in kararları (2026-08-07):
 *   9.5 — *"sayfada bir tane bile online bağlı özellik varsa direkt
 *          connection lost paneli çıkar"*
 *   9.3 — **İSTİSNA:** *"mesaj geçmişi offline okunur, gönderme pasif
 *          görünür — panel çıkmaz"*
 */
export type OfflineSurface =
  /** Tamamen online: aday havuzu, istekler, yazma akışları. */
  | 'online-only'
  /** Önbellekten gösterilebilir: recap, journey, geçmiş, kütüphane. */
  | 'cached'
  /** Mesajlar — geçmiş okunur, gönderme pasif (9.3 istisnası). */
  | 'messages'

export type OfflineTreatment = 'panel' | 'notice' | 'none'

export function offlineTreatment(
  surface: OfflineSurface,
  offline: boolean,
): OfflineTreatment {
  if (!offline) return 'none'
  if (surface === 'online-only') return 'panel'
  // `cached` ve `messages` → içerik görünür, yalnız uyarı şeridi.
  return 'notice'
}
