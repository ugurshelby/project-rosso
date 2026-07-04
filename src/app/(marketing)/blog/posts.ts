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
    title: 'ISRC: şarkıların değişmeyen kimliği',
    date: '2026-05-12',
    topic: 'Teknik',
    excerpt:
      'Bir şarkının Spotify ID’si ile Apple Music ID’si farklıdır, ama ISRC’si aynıdır. Cross-platform taşımanın temeli burada.',
    body: [
      'Bohemian Rhapsody’nin Spotify’daki kimliği ile Apple Music’teki kimliği birbirinden farklı. Ama ikisinin de ISRC’si aynı: bu, kaydın uluslararası standart kodu.',
      'Rosso playlist taşırken önce ISRC’ye bakar — bu en güvenilir eşleştirme. ISRC bulunamazsa (yerel dosyalar, bazı bölgesel içerikler) sanatçı ve şarkı adına göre bulanık eşleştirmeye düşer.',
      'Sonuç: taşıyamadığımız şarkıları uydurmak yerine, tek tek listeleriz. Doğruluk, tamlıktan önce gelir.',
    ],
  },
  {
    slug: 'recap-vs-taste',
    title: '“Ne kadar dinledin” ile “kim olduğun” farklı sorular',
    date: '2026-05-28',
    topic: 'Ürün',
    excerpt:
      'Recap niceliği gösterir: saatler, şarkılar, sanatçılar. Taste ise müzikal kimliğini: örüntülerin, sadakatin, yıllar içindeki değişimin.',
    body: [
      'Çoğu “yıllık özet” aynı şeyi yapar: en çok dinlediğin 5 şarkı, toplam dakika. Bu Recap’tir — ve değerlidir.',
      'Ama Rosso bir soru daha sorar: müzikal olarak kimsin? Sabah mı akşam mı dinliyorsun? Hangi sanatçıya yıllardır sadıksın? 2021’den 2024’e zevkin nasıl kaydı?',
      'Bu iki soru farklı sayfalarda yaşıyor çünkü farklı şeyler anlatıyorlar.',
    ],
  },
  {
    slug: 'verilerin-senin',
    title: 'Dinleme geçmişin senin — IP adresin değil',
    date: '2026-06-10',
    topic: 'Gizlilik',
    excerpt:
      'Spotify export’unu işlerken neyi sakladığımız kadar neyi saklamadığımız da önemli. IP adresi hiçbir tabloya yazılmaz.',
    body: [
      'Spotify dışa aktarımı her dinleme olayında bağlam bilgisi taşır — bunların bir kısmı kişiseldir. IP adresini işlerken görür, ama hiçbir yere yazmayız.',
      'identity.json gibi dosyalar işlenir ve silinir. Gizli oturum (incognito) dinlemeleri saklanır ama istatistiklerden varsayılan olarak çıkarılır; istersen sen açarsın.',
      'Hesabını silersen, tüm verin bağlı kayıtlarıyla birlikte gider. Bu bir ayar değil, mimari.',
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
  return new Date(dateStr).toLocaleDateString('tr-TR', {
    year: 'numeric',
    month: variant === 'long' ? 'long' : 'short',
    day: 'numeric',
  })
}
