export interface BlogPost {
  slug: string
  title: string
  date: string // YYYY-MM-DD
  /** Kısa konu etiketi — editoryal sınıflandırma (Teknik, Ürün, Gizlilik). */
  topic: string
  excerpt: string
  /** Paragraf dizisi — şimdilik basit statik içerik (MDX'e ileride geçilebilir). */
  body: string[]
}

export const POSTS: BlogPost[] = [
  {
    slug: 'isrc-ile-eslestirme',
    title: 'ISRC: the unchanging identity of songs',
    date: '2026-05-12',
    topic: 'Technical',
    excerpt:
      'A song’s Spotify ID and Apple Music ID differ, but its ISRC is the same. That’s the foundation of cross-platform matching.',
    body: [
      'Bohemian Rhapsody’s identity on Spotify is not the same as on Apple Music. Both share an ISRC: the international standard code for the recording.',
      'When Rosso moves a playlist, it looks at ISRC first — the most reliable match. If ISRC is missing (local files, some regional catalog), it falls back to fuzzy matching on artist and title.',
      'The result: we list tracks we couldn’t move instead of inventing them. Accuracy comes before completeness.',
    ],
  },
  {
    slug: 'recap-vs-taste',
    title: '“How much you listened” and “who you are” are different questions',
    date: '2026-05-28',
    topic: 'Product',
    excerpt:
      'Recap shows quantity: hours, songs, artists. Taste shows how you listen: patterns, loyalty, how you shifted over the years.',
    body: [
      'Most yearly wrap-ups do the same thing: your five most-played songs, total minutes. That’s Recap — and it matters.',
      'Rosso asks one more question: how do you listen? Morning or night? Which artist have you stayed loyal to for years? How did your taste shift from 2021 to 2024?',
      'These two questions live on different pages because they tell different stories.',
    ],
  },
  {
    slug: 'verilerin-senin',
    title: 'Your listening history is yours — your IP address is not',
    date: '2026-06-10',
    topic: 'Privacy',
    excerpt:
      'When we process a Spotify export, what we don’t keep matters as much as what we keep. IP addresses are never written to a table.',
    body: [
      'A Spotify export carries context on every listen — some of it is personal. We see the IP while processing, but we never write it anywhere.',
      'Files like identity.json are processed and deleted. Incognito listens are stored but left out of stats by default; you can turn them on.',
      'If you delete your account, all of your data goes with it, including related records. That’s architecture, not a setting.',
    ],
  },
]

export function getPost(slug: string): BlogPost | undefined {
  return POSTS.find((p) => p.slug === slug)
}

/** Dakika cinsinden tahmini okuma süresi (~200 kelime/dk). */
export function readingMinutes(post: BlogPost): number {
  const words = post.body.join(' ').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 200))
}

/** Tarih formatı — 'short' liste satırları, 'long' detay başlığı için. */
export function formatPostDate(dateStr: string, variant: 'short' | 'long' = 'short'): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: variant === 'long' ? 'long' : 'short',
    day: 'numeric',
  })
}
