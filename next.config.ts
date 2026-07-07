import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/**
 * Güvenlik header'ları. NOT: Content-Security-Policy burada DEĞİL — per-request
 * nonce gerektirdiği için middleware'de (src/lib/supabase/middleware.ts) dinamik
 * set edilir. Buradaki header'lar middleware matcher'ının kapsamadığı statik
 * varlıklarda da geçerli olsun diye next.config'te kalır.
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
  // 127.0.0.1 üzerinden dev'e erişim (YT Music OAuth redirect_uri testi
  // için Google Console'a kayıtlı origin) — HMR'ın cross-origin engeline
  // takılmaması için (2026-07-03).
  ...(isProd ? {} : { allowedDevOrigins: ["127.0.0.1", "localhost"] }),
  compiler: {
    styledComponents: true,
    // Production build'de console.* temizlenir; hata/uyarı korunur.
    removeConsole: isProd ? { exclude: ["error", "warn"] } : false,
  },
  // Source map'ler client'a sızmasın (reverse-engineering caydırıcısı).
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
