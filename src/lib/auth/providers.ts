/**
 * Çok kanallı giriş — sağlayıcı envanteri (FAZ KİMLİK-V2, 2026-08-13).
 *
 * Tek kaynak: web login/register ekranları, mobil giriş ekranı ve
 * doğrulama testleri hep buradan okur. Sağlayıcı eklemek/çıkarmak tek
 * dosyada yapılır.
 *
 * ─── Neden Spotify BU LİSTEDE YOK ───────────────────────────────────────
 * Efendim'in kararında (2026-08-06) *"Google · Apple · Spotify"* geçiyordu.
 * Uygulama sırasında ölçüldü ve Spotify **bilinçli olarak dışarıda
 * bırakıldı**; gerekçe üç maddede:
 *
 * 1. **İzin uyumsuzluğu.** Rosso'nun Spotify bağlantısı 9 scope istiyor
 *    (`playlist-modify-*`, `user-library-modify`, `ugc-image-upload` …).
 *    Bunu GİRİŞ ekranında istemek, kullanıcıdan daha hesap açmadan
 *    "playlist'lerini değiştirebilirim" onayı almak demek — kayıt
 *    hunisindeki en ağır sürtünme.
 *
 * 2. **Çift token yönetimi.** Supabase'in Spotify provider'ı kendi
 *    token'ını `auth.identities`'te tutar. Bizim veri akışımız aynı
 *    hesabın token'ını `platform_connections`'ta yönetiyor (yenileme,
 *    cooldown, scope takibi, AES şifreleme). İki ayrı yerde iki ayrı
 *    Spotify token'ı = *"hangisi taze?"* belirsizliği ve senkron hatası.
 *
 * 3. **Karmaşıklık kaynağı ortadan kalkıyor.** Plan *"Spotify kenar
 *    durumu: e-posta gelmeyebilir → `spotify_user_id` ile birleştirme"*
 *    diyordu. Bu sorun yalnız Spotify **giriş** olursa doğar; **bağlantı**
 *    olarak kalırsa hiç doğmaz.
 *
 * Akış: kullanıcı Google/Apple/e-posta ile GİRER, sonra Spotify'ını
 * BAĞLAR. Mevcut `/api/spotify/connect` akışı olduğu gibi korunur.
 */

export type AuthProviderId = 'google' | 'apple'

export interface AuthProviderMeta {
  id: AuthProviderId
  /** Düğmede görünen ad. */
  label: string
  /**
   * Supabase panelinde bu sağlayıcı açık mı?
   * ⚠ Kod tarafı hazır olsa da sağlayıcı panelde etkinleştirilmeden
   * çalışmaz (Efendim'in manuel işi — `docs/reference/kimlik-v2-kurulum.md`).
   */
  requiresDashboardSetup: true
}

export const AUTH_PROVIDERS: readonly AuthProviderMeta[] = [
  { id: 'google', label: 'Google', requiresDashboardSetup: true },
  { id: 'apple', label: 'Apple', requiresDashboardSetup: true },
] as const

/** Geçerli bir sağlayıcı kimliği mi? (URL parametresi doğrulaması) */
export function isAuthProvider(value: unknown): value is AuthProviderId {
  return (
    typeof value === 'string' &&
    AUTH_PROVIDERS.some((p) => p.id === value)
  )
}

/**
 * Sağlayıcı düğmeleri gösterilsin mi?
 *
 * `NEXT_PUBLIC_AUTH_PROVIDERS_ENABLED` env'i ile kontrol edilir.
 *
 * ⚠ Neden bir bayrak: Supabase panelinde sağlayıcı açılmadan düğmeyi
 * göstermek, kullanıcıyı **hata sayfasına** götürür ("Unsupported provider").
 * Kod önce çıkar, sağlayıcı sonra açılır — bu bayrak o aralıkta kullanıcıyı
 * kırık bir akıştan korur.
 *
 * Efendim panelde Google/Apple'ı açtıktan sonra bu değeri `true` yapar;
 * kod değişikliği veya yeniden deploy gerekmez.
 */
export function authProvidersEnabled(rawEnv: string | undefined): boolean {
  return rawEnv?.trim().toLowerCase() === 'true'
}
