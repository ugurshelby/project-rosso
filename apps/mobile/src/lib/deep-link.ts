/**
 * Deep link güvenlik süzgeci — FAZ KİMLİK-V2 (2026-08-13).
 *
 * `mobil-design.md` §14 bağlayıcı kuralı:
 *
 *   > Deep link: `rosso://` manifest'te kayıtlı, kodda **işleyici yok**.
 *   > İşleyici eklendiği gün üçü aynı turda: ① şema/host beyaz liste
 *   > ② parametre tip/uzunluk kontrolü ③ ham parametre asla doğrudan
 *   > `navigate()`'e verilmez.
 *
 * OAuth girişi bir deep-link işleyicisi GEREKTİRİYOR (sağlayıcı
 * `rosso://auth-callback` adresine döner), dolayısıyla üç şart da bu
 * dosyada karşılanıyor.
 *
 * ─── Tehdit modeli ──────────────────────────────────────────────────────
 * Android'de `rosso://` şemasını **başka bir uygulama da** kaydedebilir
 * ve kullanıcıya sahte bir bağlantı gönderebilir (`autoVerify: false`).
 * Yani buraya gelen URL **güvenilmez girdi**dir:
 *
 *   • Sahte `code` ile oturum açtırma denemesi
 *   • Aşırı uzun parametrelerle bellek/parse baskısı
 *   • Beklenmeyen host ile yanlış ekrana yönlendirme
 *
 * Bu yüzden: yalnız beklenen şema+host geçer, parametreler tip ve
 * uzunluk kontrolünden geçer, sonuç **tiplenmiş bir nesne** olarak
 * döner — ham string hiçbir yere iletilmez.
 */

/** Uygulamanın kendi şeması (`app.json` → `expo.scheme`). */
export const APP_SCHEME = 'rosso'

/**
 * Tanınan deep-link host'ları — BEYAZ LİSTE.
 * Listede olmayan her host reddedilir (bilinmeyen güvenli tarafa düşer).
 */
export const ALLOWED_HOSTS = ['auth-callback'] as const

export type DeepLinkHost = (typeof ALLOWED_HOSTS)[number]

/**
 * OAuth kodu için üst sınır.
 *
 * Supabase/Google kodları tipik olarak birkaç yüz karakter. 512 rahat bir
 * tavan; bunun üstü meşru bir akış değil, kaynak tüketme denemesidir.
 */
const MAX_CODE_LENGTH = 512

/** Sağlayıcı hata kodu için üst sınır (`access_denied` vb.). */
const MAX_ERROR_LENGTH = 128

export type ParsedDeepLink =
  | { kind: 'auth-callback'; code: string }
  | { kind: 'auth-error'; code: string }
  | { kind: 'ignored'; reason: string }

/**
 * Gelen deep-link URL'ini güvenli bir şekilde çözümler.
 *
 * ⚠ ASLA `null`/exception ile sessiz geçmez — her yol bir `kind` döner.
 * `ignored` dalı **neden** yok sayıldığını taşır; sessiz boşluk teşhisi
 * imkânsız kılar (mobil denetiminde tekrar eden bir boşluktu).
 */
export function parseDeepLink(rawUrl: string | null | undefined): ParsedDeepLink {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { kind: 'ignored', reason: 'boş URL' }
  }
  if (rawUrl.length > 2048) {
    return { kind: 'ignored', reason: 'URL aşırı uzun' }
  }

  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    return { kind: 'ignored', reason: 'çözümlenemeyen URL' }
  }

  // ① Şema beyaz listesi — `URL.protocol` sondaki ':' ile gelir.
  if (url.protocol !== `${APP_SCHEME}:`) {
    return { kind: 'ignored', reason: `beklenmeyen şema: ${url.protocol}` }
  }

  /*
   * ① Host beyaz listesi.
   *
   * ⚠ `rosso://auth-callback?...` biçiminde host `auth-callback` olur.
   * Bazı platformlarda aynı URL `pathname` üzerinden gelebildiği için
   * ikisi de denenir — ama yalnız beyaz listedekiler kabul edilir.
   */
  const host = url.hostname || url.pathname.replace(/^\/+/, '')
  if (!(ALLOWED_HOSTS as readonly string[]).includes(host)) {
    return { kind: 'ignored', reason: `beklenmeyen host: ${host}` }
  }

  // ② Parametre tip + uzunluk kontrolü
  const error = url.searchParams.get('error')
  if (error) {
    if (error.length > MAX_ERROR_LENGTH) {
      return { kind: 'ignored', reason: 'hata kodu aşırı uzun' }
    }
    // Yalnız güvenli karakterler — ekrana basılacak olsa bile temiz kalsın.
    if (!/^[a-zA-Z0-9_-]+$/.test(error)) {
      return { kind: 'ignored', reason: 'hata kodu beklenmeyen karakter içeriyor' }
    }
    return { kind: 'auth-error', code: error }
  }

  const code = url.searchParams.get('code')
  if (!code) {
    return { kind: 'ignored', reason: 'code parametresi yok' }
  }
  if (code.length > MAX_CODE_LENGTH) {
    return { kind: 'ignored', reason: 'code aşırı uzun' }
  }
  /*
   * OAuth kodları URL-güvenli base64 / rastgele dizedir. Bu süzgeç,
   * enjeksiyon denemelerini (boşluk, tırnak, `<`) daha ilk kapıda eler.
   */
  if (!/^[A-Za-z0-9._~-]+$/.test(code)) {
    return { kind: 'ignored', reason: 'code beklenmeyen karakter içeriyor' }
  }

  // ③ Ham parametre değil, TİPLENMİŞ sonuç dönüyor.
  return { kind: 'auth-callback', code }
}

/** OAuth sağlayıcısının döneceği adres. */
export function authCallbackUrl(): string {
  return `${APP_SCHEME}://auth-callback`
}
