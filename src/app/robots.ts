import type { MetadataRoute } from 'next'
import { siteUrl, indekslenebilir } from '@/lib/seo/site-url'

/**
 * `/robots.txt` — arama motoru tarayıcılarına ne okuyabileceklerini söyler.
 *
 * ─── Neden dosya değil, kod ─────────────────────────────────────────────
 * `public/robots.txt` statiktir; preview ile production aynı metni alır.
 * Oysa **preview deploy'ları indekslenmemeli** — aynı içerik iki adreste
 * görünürse kanonik sayfa zayıflar. Kod üretimi ortamı okuyup karar verir.
 */
export default function robots(): MetadataRoute.Robots {
  // Preview/localhost: hiçbir şey indekslenmesin.
  if (!indekslenebilir()) {
    return { rules: [{ userAgent: '*', disallow: '/' }] }
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        /*
         * Neden bunlar kapalı:
         * - `/api/`      → JSON uçları, sayfa değil; taranması boşuna yük.
         * - `/dashboard` ve altı, `/settings`, `/profile`, `/messages`…
         *   → giriş gerektirir. Bot buraya girerse `/login`'e yönlenir,
         *     yani her biri aynı sayfanın kopyası gibi görünür.
         * - `/onboarding` → tek kullanımlık akış, arama sonucunda anlamsız.
         * - `/auth` ekranları → indekslenmesi kullanıcıya fayda sağlamaz;
         *     "Rosso giriş" araması zaten ana sayfaya düşmeli.
         */
        disallow: [
          '/api/',
          '/dashboard',
          '/onboarding',
          '/settings',
          '/profile',
          '/messages',
          '/social',
          '/recap',
          '/journey',
          '/playlists',
          '/discover',
          '/mood',
          '/gecmis',
          '/data',
          '/login',
          '/register',
          '/forgot-password',
          '/update-password',
        ],
      },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  }
}
