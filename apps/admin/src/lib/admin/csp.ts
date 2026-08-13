/**
 * Admin Content-Security-Policy — istek başına nonce (2026-08-13).
 *
 * Web tarafındaki `src/lib/security/csp.ts` ile aynı mimari; gerekçenin
 * tamamı orada. Özet: Next nonce'u **gelen isteğin** başlığından okur
 * (`app-render.js` → `parseRequestHeaders`), `next.config.ts` ise yalnız
 * **yanıta** yazabilir — bu yüzden nonce middleware'e aittir.
 *
 * ─── Admin'de neden ayrı bir dosya ──────────────────────────────────────
 * `apps/admin` bağımsız bir Next uygulaması; `@/lib/security/csp`
 * (web app'in `src/`'si) ona import edilemez. Ortak bir pakete
 * (`packages/`) taşımak mümkündü ama iki politika **bilinçli olarak
 * farklı**: admin'in `connect-src`'ı worker'a da açık olmalı, web'inki
 * değil. Paylaşılan bir dosyada bu fark "geçici bir özelleştirme" gibi
 * durur ve zamanla biri onu web'e de sızdırır.
 *
 * ─── Admin'de nonce neden DAHA uygulanabilir ────────────────────────────
 * `next build` çıktısı ölçüldü (2026-08-13): tüm `/admin/*` sayfaları
 * `ƒ (Dynamic)`. Statik prerender edilen yalnız iki yüzey var:
 * `/login` ve `/admin/verify`. Web'deki 10 statik rotaya kıyasla çok
 * dar bir istisna — asıl panel yüzeyinin tamamı tam nonce koruması
 * altına girer.
 */

/** Admin nonce başlığı (web'inkiyle çakışmasın diye ayrı ad). */
export const ADMIN_CSP_NONCE_HEADER = 'x-rosso-admin-csp-nonce'

/**
 * Build sırasında statik prerender edilen admin rotaları.
 *
 * Bu sayfaların HTML'i build anında yazılır; içindeki RSC hydration
 * script'leri nonce alamaz. Nonce'lu + `'strict-dynamic'` politika
 * gönderilirse **giriş sayfası tamamen ölür** — yani kimse panele
 * giremez. Bu, web'deki beyaz-ekran riskinin admin karşılığı ve
 * sonucu daha ağır: kilitli kapının anahtarını içeride bırakmak.
 *
 * ⚠ BAKIM: `npm run build:admin` çıktısında `○ (Static)` işaretli yeni
 * bir rota çıkarsa buraya eklenmeli.
 */
export const ADMIN_STATIC_PATHS = ['/login', '/admin/verify'] as const

export function isAdminStaticPath(pathname: string): boolean {
  return ADMIN_STATIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  )
}

/**
 * Nonce uygulanabilen **dinamik** admin rotaları (beyaz liste).
 *
 * ⚠ Web tarafında ölçülen kırığın admin karşılığı: tanımsız yollar
 * (`/xyz`) Next'in statik `/_not-found` sayfasına düşer ama pathname
 * hiçbir statik yolla eşleşmez → nonce'lu politika alıp script'lerini
 * kaybederdi. Kara liste bunu yakalayamaz (404 olacak yol kümesi
 * sonsuz); beyaz liste **bilmediğimiz yolu güvenli tarafa** düşürür.
 *
 * `/admin/verify` statik olduğu için burada YOK — `isAdminStaticPath`
 * ile ayrıca eleniyor (çift kontrol bilinçli: verify sayfası ölürse
 * PIN girilemez, panele erişim tamamen kapanır).
 */
export const ADMIN_NONCE_ELIGIBLE_PREFIXES = ['/admin'] as const

export function isAdminNonceEligible(pathname: string): boolean {
  if (isAdminStaticPath(pathname)) return false
  return ADMIN_NONCE_ELIGIBLE_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  )
}

/** Geri dönüş kapısı — `CSP_NONCE_MODE=off` eski davranışa döner. */
export function resolveAdminCspMode(rawEnv: string | undefined): 'on' | 'off' {
  return rawEnv?.trim().toLowerCase() === 'off' ? 'off' : 'on'
}

/** Kriptografik nonce (128 bit, base64) — `Math.random()` ASLA kullanılmaz. */
export function generateAdminNonce(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary)
}

/**
 * Admin CSP direktifleri.
 *
 * @param nonce  `null` ise nonce'suz (statik rota / kapalı mod)
 * @param isProd production'da `'unsafe-eval'` düşer
 */
export function buildAdminCsp(nonce: string | null, isProd: boolean): string {
  const scriptSrc = nonce
    ? [
        "script-src 'self'",
        `'nonce-${nonce}'`,
        "'strict-dynamic'",
        ...(isProd ? [] : ["'unsafe-eval'"]),
      ].join(' ')
    : `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"}`

  return [
    "default-src 'self'",
    scriptSrc,
    // Admin panelinde inline `style={{...}}` yoğun kullanılıyor.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ')
}
