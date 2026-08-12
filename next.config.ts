import type { NextConfig } from "next";
import createBundleAnalyzer from "@next/bundle-analyzer";

const isProd = process.env.NODE_ENV === "production";

// 2026-08-12 — ölçüm aracı, davranış değiştirmez: `ANALYZE=true npm run build`
// bundle boyut raporunu tarayıcıda açar. `ANALYZE` set değilse no-op sarmalayıcı.
const withBundleAnalyzer = createBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

/**
 * Content-Security-Policy.
 * Supabase'e (REST/Realtime/Storage) bağlantıya izin verir. Next/dev için
 * 'unsafe-eval' yalnızca development'ta; production'da kaldırılır.
 * Tailwind inline stil ürettiği için style-src 'unsafe-inline'.
 * (2026-08-10: styled-components projeden tamamen kalktı; gerekçe artık
 * yalnız Tailwind. CSP bu yüzden SIKILAMADI — Tailwind tek başına yeterli
 * sebep.)
 *
 * NOT (Fable 5 #2): script-src 'unsafe-inline' bilinçli. Nonce-tabanlı CSP denendi
 * (2026-07-08) ama Next.js 16'nın kendi hydration inline-script'lerine nonce
 * uygulanamadı → tüm client component'ler (Motion/hero animasyonları) donuyordu.
 * Nonce'lu CSP ayrı bir kapsamlı iş olarak ertelendi (bkz. güvenlik bulguları md).
 */
const csp = [
  "default-src 'self'",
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
  // 127.0.0.1 üzerinden dev'e erişim (YT Music OAuth redirect_uri testi
  // için Google Console'a kayıtlı origin) — HMR'ın cross-origin engeline
  // takılmaması için (2026-07-03).
  ...(isProd ? {} : { allowedDevOrigins: ["127.0.0.1", "localhost"] }),
  // Bundle küçültme (2026-07-28 performans turu): barrel import edilen
  // paketleri parça-parça çeker → yalnız kullanılan ikon/fonksiyon bundle'a
  // girer. lucide-react 82 dosyada import ediliyordu; tüm ikon paketi yerine
  // yalnız kullanılanlar taşınır (ölçülen kök neden — client bundle şişkinliği).
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts"],
    /*
     * 2026-08-12 — Client Router Cache (Efendim: "ana sayfaya geri
     * döndüğümde sanki hiç açmamışım gibi baştan yükleniyor").
     *
     * ÖLÇÜLEN KÖK NEDEN: Next.js 15+'ta dinamik sayfalar için varsayılan
     * `staleTime` **0** — router cache'in kendisi var ama süresi sıfır
     * olduğu için pratikte devre dışı, her geri navigasyon sunucudan
     * yeniden çekiyor. Bu YALNIZCA istemci tarafı gezinme hafızası;
     * cron'un ürettiği paket verisi (mood_pkg/stats_pkg vb.) zaten
     * kendi tazelik sınıfına göre günde bir kez değişiyor, birkaç
     * saniyelik router-cache bayatlığı veri doğruluğunu etkilemez.
     *
     * `dynamic: 30` = normal sayfalar arası geri/ileri gezinme 30sn
     * boyunca sunucuya gitmeden önbellekten gösterilir (App Router
     * dokümantasyonundaki önerilen başlangıç değeri). `static: 180` =
     * statik/prefetch edilen segmentler 3 dakika taze sayılır.
     */
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
  compiler: {
    /*
     * 2026-08-10 — `styledComponents: true` KALDIRILDI. Efendim'in kararıyla
     * 20 ölü tasarım bileşeni ve `styled-components` bağımlılığı silindi;
     * ölçüldü: barrel (`components/design/index.ts`) hiçbir yerden import
     * edilmiyordu, dışarıdan yalnız `AcceptCookies` ve `ErrorCard` doğrudan
     * çağrılıyordu ve ikisi de styled kullanmıyor.
     */
    // Production build'de console.* temizlenir; hata/uyarı korunur.
    removeConsole: isProd ? { exclude: ["error", "warn"] } : false,
  },
  // Source map'ler client'a sızmasın (reverse-engineering caydırıcısı).
  productionBrowserSourceMaps: false,
  /*
   * 2026-08-12 — `next/image` için dış görsel domain izin listesi.
   * Şu ana dek Supabase Storage/Spotify CDN görselleri BİLİNÇLİ olarak
   * ham `<img>` ile kullanılıyordu (ör. playlist-card.tsx yorumu:
   * "next/image 204 kapak hepsini birden yüklüyordu, düz img'de lazy
   * yoktu") — bu mevcut kullanımlara DOKUNULMUYOR. Bu config yalnız
   * YENİ/gelecek `next/image` kullanımlarını (otomatik AVIF/WebP +
   * doğru boyutlandırma) mümkün kılıyor. CSP `img-src https:` zaten
   * herhangi bir https kaynağına izin veriyor, çakışma yok.
   */
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
      { protocol: "https", hostname: "i.scdn.co" },
      { protocol: "https", hostname: "image-cdn-ak.spotifycdn.com" },
      { protocol: "https", hostname: "image-cdn-fa.spotifycdn.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      /*
       * 2026-08-12 — `public/` altındaki statik görseller (vibe-cards
       * SVG/webp kapakları, marketing fixture'ları) dosya adı değişmedikçe
       * ASLA değişmiyor — tarayıcı bunları bir daha hiç indirmemeli.
       * `/_next/static/*` zaten Next.js'in kendi immutable cache'inde,
       * bu yalnız elle eklediğimiz `public/` dosyalarını kapsıyor.
       */
      {
        source: "/(vibe-cards|marketing)/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
};

export default withBundleAnalyzer(nextConfig);
