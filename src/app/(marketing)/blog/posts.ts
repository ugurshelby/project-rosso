import { TARIH_YERELI, type Dil } from '@/lib/marketing/dil'

export interface BlogPost {
  /** İki dilde AYNI — `hreflang` eşleşmesi slug üzerinden kurulur. */
  slug: string
  title: string
  date: string // YYYY-MM-DD
  /** Kısa konu etiketi — editoryal sınıflandırma (Teknik, Ürün, Gizlilik). */
  topic: string
  excerpt: string
  /** Paragraf dizisi — şimdilik basit statik içerik (MDX'e ileride geçilebilir). */
  body: string[]
}

/*
 * ⚠ 2026-09-22: ISRC yazısı yeniden yazıldı. Eski hâli Spotify ↔ Apple Music
 * arasında playlist taşımayı anlatıyordu; Rosso saf Spotify platformu
 * (project rules §4) ve taşıma özelliği yok. Yeni metin ISRC'nin bugün GERÇEKTEN
 * yaptığı işi anlatıyor: `lib/catalog/resolve-track.ts` → önce spotify_id,
 * bulunamazsa isrc, o da yoksa yeni satır. Belirsiz durumda birleştirme yok.
 */
const TR: BlogPost[] = [
  {
    slug: 'isrc-ile-eslestirme',
    title: 'ISRC: bir şarkının değişmeyen kimliği',
    date: '2026-05-12',
    topic: 'Teknik',
    excerpt:
      'Aynı şarkı Spotify’da birden fazla kimlikle durabilir: single’da bir, albümde başka. ISRC ise kaydın kendisine aittir ve değişmez. Rosso dinleme geçmişini bu yüzden ona göre birleştirir.',
    body: [
      'Spotify’da aynı kayıt birden fazla yerde yaşayabilir: önce single olarak çıkar, sonra albüme girer, bazen bir derlemede yeniden görünür. Her birinin ayrı bir Spotify kimliği vardır. Ama hepsinin ISRC’si aynıdır — ISRC, ses kaydına verilen uluslararası standart koddur.',
      'Bu fark dinleme geçmişinde görünür hale gelir. Aynı şarkıyı yıllar içinde hem single’dan hem albümden dinlediysen, yalnızca kimliklere bakan bir sistem onu iki ayrı şarkı sayar: dinleme sayın ikiye bölünür, sıralaman yanlış çıkar.',
      'Rosso bir şarkıyı kataloğa eklerken önce Spotify kimliğine bakar. O kimliği tanımıyorsa ISRC’ye bakar; aynı kayıt zaten kataloktaysa yeni bir şarkı açmak yerine yeni kimliği eskisine bağlar. Böylece o şarkının bütün dinlemeleri tek yerde toplanır.',
      'Emin olamadığımız durumda birleştirmeyiz. İki farklı kaydı tek şarkı sanmak, bir şarkıyı iki kez saymaktan daha kötüdür. Doğruluk, tamlıktan önce gelir.',
    ],
  },
  {
    slug: 'recap-vs-taste',
    title: '“Ne kadar dinledin” ile “kim olduğun” farklı sorular',
    date: '2026-05-28',
    topic: 'Ürün',
    excerpt:
      'Recap niceliği gösterir: saatler, şarkılar, sanatçılar. Taste ise dinleme tarzını: örüntülerin, sadakatin, yıllar içindeki değişimin.',
    body: [
      'Çoğu yıllık özet aynı şeyi yapar: en çok dinlediğin beş şarkı, toplam dakika. Bu Recap’tir — ve değerlidir.',
      'Rosso bir soru daha sorar: nasıl dinliyorsun? Sabah mı akşam mı? Hangi sanatçıya yıllardır sadıksın? 2021’den 2024’e zevkin nasıl kaydı?',
      'Bu iki soru farklı sayfalarda yaşıyor çünkü farklı şeyler anlatıyorlar.',
    ],
  },
  {
    slug: 'verilerin-senin',
    title: 'Dinleme geçmişin senin — IP adresin değil',
    date: '2026-06-10',
    topic: 'Gizlilik',
    excerpt:
      'Spotify dışa aktarımını işlerken neyi sakladığımız kadar neyi saklamadığımız da önemli. IP adresi hiçbir tabloya yazılmaz.',
    body: [
      'Spotify dışa aktarımı her dinleme olayında bağlam bilgisi taşır — bunların bir kısmı kişiseldir. IP adresini işlerken görürüz, ama hiçbir yere yazmayız.',
      'identity.json gibi dosyalar işlenir ve silinir. Gizli oturum (incognito) dinlemeleri saklanır ama istatistiklerden varsayılan olarak çıkarılır; istersen sen açarsın.',
      'Hesabını silersen, tüm verin bağlı kayıtlarıyla birlikte gider. Bu bir ayar değil, mimari.',
    ],
  },
]

const EN: BlogPost[] = [
  {
    slug: 'isrc-ile-eslestirme',
    title: 'ISRC: the identity a song never loses',
    date: '2026-05-12',
    topic: 'Engineering',
    excerpt:
      'The same song can live on Spotify under more than one ID: one for the single, another for the album. The ISRC belongs to the recording itself and never changes — so that’s what Rosso merges your history on.',
    body: [
      'On Spotify, one recording can live in several places: it comes out as a single, then lands on the album, sometimes reappears on a compilation. Each has its own Spotify ID. But they all share the same ISRC — the international standard code assigned to a sound recording.',
      'That difference shows up in your listening history. If you have played the same song from both the single and the album over the years, a system that only looks at IDs counts it as two songs: your play count gets split and your rankings come out wrong.',
      'When Rosso adds a song to the catalog, it first looks at the Spotify ID. If it doesn’t recognise that ID, it checks the ISRC; if the same recording is already in the catalog, it links the new ID to the existing song instead of creating a new one. That way every play of the song ends up in one place.',
      'When we can’t be sure, we don’t merge. Treating two different recordings as one song is worse than counting a song twice. Accuracy comes before completeness.',
    ],
  },
  {
    slug: 'recap-vs-taste',
    title: '“How much you listened” and “who you are” are different questions',
    date: '2026-05-28',
    topic: 'Product',
    excerpt:
      'Recap shows quantity: hours, songs, artists. Taste shows how you listen: your patterns, your loyalty, how you change over the years.',
    body: [
      'Most year-end summaries do the same thing: your top five songs, your total minutes. That’s Recap — and it’s valuable.',
      'Rosso asks one more question: how do you listen? Mornings or nights? Which artist have you stayed loyal to for years? How did your taste drift from 2021 to 2024?',
      'These two questions live on different pages because they tell different stories.',
    ],
  },
  {
    slug: 'verilerin-senin',
    title: 'Your listening history is yours — your IP address isn’t ours',
    date: '2026-06-10',
    topic: 'Privacy',
    excerpt:
      'When we process your Spotify export, what we don’t keep matters as much as what we do. IP addresses are never written to any table.',
    body: [
      'A Spotify export carries context with every listening event — some of it personal. We see the IP address while processing, but we never store it anywhere.',
      'Files like identity.json are processed and then deleted. Private session (incognito) listens are kept but excluded from your stats by default; you can switch them on if you want.',
      'If you delete your account, all your data goes with it, along with everything linked to it. That isn’t a setting — it’s the architecture.',
    ],
  },
]

const YAZILAR: Record<Dil, BlogPost[]> = { tr: TR, en: EN }

/** Dilin yazıları, en yeniden eskiye. */
export function yazilar(dil: Dil): BlogPost[] {
  return [...YAZILAR[dil]].sort((a, b) => b.date.localeCompare(a.date))
}

/** Slug listesi — iki dilde aynı (sitemap ve `generateStaticParams`). */
export const YAZI_SLUGLARI: readonly string[] = TR.map((p) => p.slug)

export function getPost(slug: string, dil: Dil = 'tr'): BlogPost | undefined {
  return YAZILAR[dil].find((p) => p.slug === slug)
}

/** Dakika cinsinden tahmini okuma süresi (~200 kelime/dk). */
export function readingMinutes(post: BlogPost): number {
  const words = post.body.join(' ').split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 200))
}

/** Tarih formatı — 'short' liste satırları, 'long' detay başlığı için. */
export function formatPostDate(
  dateStr: string,
  variant: 'short' | 'long' = 'short',
  dil: Dil = 'tr',
): string {
  return new Date(dateStr).toLocaleDateString(TARIH_YERELI[dil], {
    year: 'numeric',
    month: variant === 'long' ? 'long' : 'short',
    day: 'numeric',
  })
}
