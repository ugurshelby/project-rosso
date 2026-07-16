import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/**
 * Content-Security-Policy — ana app'in CSP'sinin admin'e uygun sadeleşmiş hali.
 * Admin panelinde styled-components/Motion yok, bu yüzden style-src/script-src
 * daha sıkı tutulabilir.
 */
const csp = [
  "default-src 'self'",
  // Next.js 16 hydration inline-script'leri için 'unsafe-inline' zorunlu (ana app ile tutarlı;
  // nonce 2026-07-08'de denendi, Next 16 hydration'a uygulanamadı). Yoksa sayfa hydrate olmaz,
  // form ölü kalır → "Giriş yap" hiçbir şey yapmaz.
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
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
