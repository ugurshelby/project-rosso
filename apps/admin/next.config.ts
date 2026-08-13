import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/**
 * Güvenlik başlıkları.
 *
 * ⚠ `Content-Security-Policy` BURADA DEĞİL — 2026-08-13'te middleware'e
 * taşındı (`src/lib/admin/csp.ts` + `middleware.ts`). Sebep: CSP artık
 * istek başına üretilen bir **nonce** içeriyor; `next.config.ts` yalnız
 * statik değer yazabilir.
 *
 * Daha kritiği: Next nonce'u **gelen isteğin** başlığından okur, buradaki
 * `headers()` ise yalnız **yanıta** yazar. Eski yorumdaki *"nonce
 * 2026-07-08'de denendi, Next 16 hydration'a uygulanamadı"* teşhisi
 * YANLIŞTI — nonce yanlış yere yazıldığı için Next onu hiç görmemişti.
 * Ölçüm ve tam gerekçe: `src/lib/security/csp.ts` (web).
 *
 * ⚠ Buraya bir daha statik CSP EKLENMEMELİ: iki CSP başlığı birlikte
 * gönderilirse tarayıcı ikisini de uygular (kesişim) ve nonce'lu politika
 * statik olanın `'unsafe-inline'`ine takılıp etkisiz kalır.
 */
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ...(isProd
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
    : []),
];

const nextConfig: NextConfig = {
  productionBrowserSourceMaps: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
