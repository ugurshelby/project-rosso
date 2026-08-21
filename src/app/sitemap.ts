import type { MetadataRoute } from 'next'
import { POSTS } from './(marketing)/blog/posts'
import { mutlakUrl, indekslenebilir } from '@/lib/seo/site-url'

/**
 * `/sitemap.xml` — arama motorlarına hangi sayfaların var olduğunu ve ne
 * sıklıkta değiştiğini söyler.
 *
 * ─── Neden yalnız marketing sayfaları ───────────────────────────────────
 * Dashboard'un tamamı giriş gerektiriyor. Bot oraya girerse `/login`'e
 * yönlenir; sitemap'e koymak arama motoruna var olmayan içerik vaat etmek
 * olurdu. `robots.ts` de aynı yolları zaten kapatıyor — ikisi tutarlı.
 *
 * ⚠ Preview/localhost'ta BOŞ döner: preview adresi indekslenirse aynı
 * içerik iki yerde görünür (duplicate content) ve kanonik sayfa zayıflar.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!indekslenebilir()) return []

  const bugun = new Date()

  const sabitSayfalar: MetadataRoute.Sitemap = [
    {
      url: mutlakUrl('/'),
      lastModified: bugun,
      changeFrequency: 'weekly',
      // 1.0 yalnız ana sayfada: öncelik SİTE İÇİ sıralamadır, mutlak bir
      // değer değil. Her sayfaya 1.0 vermek sinyali tamamen anlamsızlaştırır.
      priority: 1,
    },
    {
      url: mutlakUrl('/pricing'),
      lastModified: bugun,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: mutlakUrl('/blog'),
      lastModified: enYeniYaziTarihi() ?? bugun,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: mutlakUrl('/help'),
      lastModified: bugun,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      // Gizlilik metni nadiren değişir ama ARAMA SONUCUNDA görünmesi
      // güven sinyalidir — düşük öncelikle dahil.
      url: mutlakUrl('/privacy'),
      lastModified: bugun,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]

  const yazilar: MetadataRoute.Sitemap = POSTS.map((yazi) => ({
    url: mutlakUrl(`/blog/${yazi.slug}`),
    // Yazının KENDİ tarihi — `new Date()` vermek her taramada "değişti"
    // sinyali üretir ve zamanla güvenilmez hale gelir.
    lastModified: new Date(yazi.date),
    changeFrequency: 'yearly',
    priority: 0.5,
  }))

  return [...sabitSayfalar, ...yazilar]
}

/** En yeni blog yazısının tarihi — `/blog` listesinin gerçek güncellenme anı. */
function enYeniYaziTarihi(): Date | null {
  if (POSTS.length === 0) return null
  const enYeni = POSTS.reduce((a, b) => (a.date > b.date ? a : b))
  return new Date(enYeni.date)
}
