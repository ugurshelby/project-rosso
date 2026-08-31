import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/seo/site-url'

/** Kişisel Rosso — arama motoru yok. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', disallow: '/' }],
    host: siteUrl(),
  }
}
