import Constants from 'expo-constants'
import { Alert, Linking } from 'react-native'

/**
 * Web uygulama kökü — dış bağlantılar, vibe-cards ve marketing statik dosyaları.
 *
 * 🔴 FAZ 10 KÖK NEDENİ (K1, ölçüldü 2026-08-09): `eas.json`'da **hiçbir
 *    profilde `env` bloğu yoktu** ve `app.json extra`'da `webBase` yoktu.
 *    Sonuç: APK'da `EXPO_PUBLIC_WEB_BASE` **boş string**. Ayarlar'daki 5
 *    girişin 5'i de ölüydü — kullanıcı KVKK verisine, yardıma ve gizlilik
 *    politikasına **ulaşamıyordu**. Recap/Journey kapak görselleri de aynı
 *    sebeple gelmiyordu.
 *
 *    Çözüm iki kanallı:
 *      1. `app.json extra.webBase` → derlemede pakete gömülür (varsayılan)
 *      2. `EXPO_PUBLIC_WEB_BASE` → EAS env store ile üzerine yazılabilir
 *    İkincisi birinciyi ezer; ikisi de yoksa `''` döner ve `openWeb()`
 *    kullanıcıya **yapılandırma** sorunu olduğunu dürüstçe söyler.
 */
export function getWebBase(): string {
  const extra = Constants.expoConfig?.extra ?? {}
  const ham =
    process.env.EXPO_PUBLIC_WEB_BASE ?? (extra.webBase as string | undefined) ?? ''
  // Sondaki `/` her çağıranda ayrı ayrı temizleniyordu (5 yerde tekrar).
  // Tek yerde normalize et — `${base}${path}` her zaman doğru birleşsin.
  return ham.replace(/\/$/, '')
}

/** Web adresi bu derlemede tanımlı mı? */
export function hasWebBase(): boolean {
  return getWebBase().length > 0
}

/**
 * Web'deki karşılık sayfayı tarayıcıda açar — **tek uygulama**.
 *
 * 🔴 FAZ 10.3: Eski hata mesajı *"Cihazında bu adresi açabilecek bir tarayıcı
 *    bulunamadı"* diyordu. Bu **yanlış suçlama**: sebep tarayıcı yokluğu değil,
 *    `WEB_BASE`'in tanımsız olmasıydı. Kullanıcı telefonunu suçlar, sorunu
 *    bildirmez, biz de kırığı hiç öğrenmeyiz. Mesaj artık sebebi doğru söyler.
 *
 * ⚠ `canOpenURL` kasten çağrılmıyor: Android 11+ paket görünürlüğü kuralları
 *   yüzünden `https` için bile `false` dönebiliyor ve o zaman çalışan bir
 *   bağlantıyı kendi elimizle engelliyorduk. Doğrudan `openURL` denenir,
 *   gerçekten açılamazsa `catch` yakalar — gerçek sonuca göre karar.
 *
 * @returns Bağlantı açıldıysa `true`.
 */
export async function openWeb(path: string): Promise<boolean> {
  const base = getWebBase()

  if (!base) {
    Alert.alert(
      'Bu sürümde web bağlantısı kapalı',
      'Uygulamanın web adresi bu derlemede tanımlanmamış. İşlemi rosso web sitesinden yapabilirsin.',
    )
    return false
  }

  try {
    await Linking.openURL(`${base}${path}`)
    return true
  } catch {
    Alert.alert(
      'Bağlantı açılamadı',
      'Adres açılırken bir sorun oluştu. Daha sonra tekrar dene.',
    )
    return false
  }
}
