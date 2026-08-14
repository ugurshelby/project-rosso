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

export type AuthProviderId = 'google' | 'apple' | 'spotify'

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

/**
 * Sıra ekranda göründüğü sıradır ve **rastgele değil**: Google en yaygın
 * hesap, Spotify Rosso'nun kendi alanı, Apple en dar kitle. Sık kullanılan
 * üstte (Hick yasası — ilk seçenek en olası seçenek olmalı).
 */
export const AUTH_PROVIDERS: readonly AuthProviderMeta[] = [
  { id: 'google', label: 'Google', requiresDashboardSetup: true },
  { id: 'spotify', label: 'Spotify', requiresDashboardSetup: true },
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
 * Sağlayıcı düğmeleri gösterilsin mi? (ana şalter)
 *
 * `NEXT_PUBLIC_AUTH_PROVIDERS_ENABLED` env'i ile kontrol edilir.
 *
 * ⚠ Neden bir bayrak: Supabase panelinde sağlayıcı açılmadan düğmeyi
 * göstermek, kullanıcıyı **hata sayfasına** götürür ("Unsupported provider").
 * Kod önce çıkar, sağlayıcı sonra açılır — bu bayrak o aralıkta kullanıcıyı
 * kırık bir akıştan korur.
 *
 * Efendim panelde Google'ı açtıktan sonra bu değeri `true` yapar;
 * kod değişikliği veya yeniden deploy gerekmez.
 */
export function authProvidersEnabled(rawEnv: string | undefined): boolean {
  return rawEnv?.trim().toLowerCase() === 'true'
}

/**
 * Bir sağlayıcı ÇALIŞIR durumda mı? (sağlayıcı başına BAĞIMSIZ şalter)
 *
 * ─── Neden sağlayıcı başına ayrı bayrak ─────────────────────────────────
 * 2026-08-14: Efendim'in **Apple Developer üyeliği yok** (yıllık ücretli) ve
 * almayacak; Google + Spotify çalışacak. Tek bayrak olsaydı Google'ı açmak
 * Apple'ı da açardı — Supabase'de tanımlı olmayan bir sağlayıcı, yani
 * kullanıcı için doğrudan "Unsupported provider" hatası. Bayrağın varlık
 * sebebi tam olarak bu senaryoyu önlemekti; üç sağlayıcıyı aynı şaltere
 * bağlamak o korumayı deliyordu.
 *
 * Env adları: `NEXT_PUBLIC_AUTH_<SAĞLAYICI>_ENABLED` (web),
 * `EXPO_PUBLIC_AUTH_<SAĞLAYICI>_ENABLED` (mobil).
 */
export function providerEnabled(rawEnv: string | undefined): boolean {
  return rawEnv?.trim().toLowerCase() === 'true'
}

/** Bir sağlayıcının ekrandaki hâli — görünür ama tıklanamaz olabilir. */
export interface ResolvedAuthProvider extends AuthProviderMeta {
  /**
   * Arkasında çalışan bir Supabase sağlayıcısı var mı?
   *
   * ⚠ `false` iken düğme **görünür ama pasif** olur. Bu bilinçli bir
   * seçim: Efendim Apple'ı tasarımda istiyor (2026-08-14) ama hesabı yok.
   * Gizlemek yerine pasif göstermek, kullanıcıya "bu yol var, henüz
   * açılmadı" der — tıklayıp hata sayfasına düşmesindense dürüst.
   */
  ready: boolean
}

/**
 * Bu ortamda gösterilecek sağlayıcılar — **tek karar noktası**.
 *
 * Web `ProviderButtons`, mobil giriş/kayıt ekranı ve OAuth ucu hep buradan
 * okur. Bayrakları üç ayrı yerde tekrar yorumlamak, zamanla birbirinden
 * kopan üç kural üretirdi.
 *
 * `visible` bayrağı ana şalterdir: hiçbiri hazır değilken "Veya" ayracını
 * ve boş bir düğme öbeğini göstermenin anlamı yok.
 */
export function resolveAuthProviders(env: {
  master: string | undefined
  google: string | undefined
  spotify: string | undefined
  apple: string | undefined
}): readonly ResolvedAuthProvider[] {
  if (!authProvidersEnabled(env.master)) return []

  const ready: Record<AuthProviderId, boolean> = {
    google: providerEnabled(env.google),
    spotify: providerEnabled(env.spotify),
    apple: providerEnabled(env.apple),
  }

  return AUTH_PROVIDERS.map((p) => ({ ...p, ready: ready[p.id] }))
}
