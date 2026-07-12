/**
 * Arama normalleştirmesi — taşımada eşleştirme kalitesi (NotebookLM raporu §1).
 *
 * ── Neden gerekli ──
 * ISRC dolgusu (0072) kataloğun ~%99'unu çözecek. Ama:
 *   - ISRC'siz kalan artıklar,
 *   - **YouTube** (ISRC alanı YOK — rapor doğruladı, metin araması ZORUNLU),
 * hâlâ bulanık aramaya muhtaç. Orada başlık kirliliği doğrudan eşleşmeyi öldürür.
 *
 * Canlı ölçüm (2026-07-12, 11.692 şarkı):
 *   Türkçe karakter : 2.974  (%25)  ← en büyük grup
 *   feat./ft.       :   331
 *   " - Remix/Mix"  :   176
 *   Remastered      :    32
 *   (Live/Acoustic) :    44
 *
 * ── ⚠ RAPORU KÖRÜ KÖRÜNE UYGULAMADIM ──
 * Rapor "Türkçe karakterleri transliterate et (ç→c, ğ→g, ş→s)" diyor. Ama Spotify
 * Türkçe karakterleri DESTEKLİYOR — "Vazgeçtim" → "Vazgectim" yapmak eşleşmeyi
 * BOZABİLİR. Bu yüzden transliterasyon **son çare**dir, ilk hamle değil.
 *
 * Strateji: **kademeli arama**. En sadık sorgudan en toleranslıya:
 *   1. Ham başlık (Türkçe karakterler DAHİL) — çoğu zaman en doğrusu
 *   2. Temizlenmiş (feat./remaster/parantez atılmış)
 *   3. Transliterasyonlu (yalnız 1-2 başarısızsa)
 *
 * Böylece doğru olanı bozmadan, kirli olanı kurtarıyoruz.
 */

/** Sondaki feat./ft. eki (parantezli veya çıplak). */
const FEAT_RE = /\s*[([]?\s*(?:feat|ft|featuring)\.?\s.*$/i

/** Parantez/köşeli ayraç içindeki sürüm etiketleri. */
const VERSION_PAREN_RE =
  /\s*[([][^)\]]*\b(?:remaster(?:ed)?|remix|radio edit|edit|version|mix|live|acoustic|deluxe|bonus|mono|stereo|explicit|clean|instrumental)\b[^)\]]*[)\]]/gi

/** " - Remastered 2011" gibi tire sonrası etiketler. */
const VERSION_DASH_RE =
  /\s+-\s+.*\b(?:remaster(?:ed)?|remix|radio edit|edit|version|mix|live|acoustic|deluxe|bonus|mono|stereo)\b.*$/i

/** Yalnız yıl içeren parantez: "(2011)". */
const YEAR_PAREN_RE = /\s*[([]\s*(?:19|20)\d{2}\s*[)\]]/g

const TR_MAP: Record<string, string> = {
  ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G', ı: 'i', İ: 'I',
  ö: 'o', Ö: 'O', ş: 's', Ş: 'S', ü: 'u', Ü: 'U',
}

/**
 * Türkçe karakterleri ASCII'ye indir.
 *
 * ⚠ SON ÇARE. Spotify/Apple Türkçe destekliyor; bunu ilk hamlede kullanmak
 * doğru eşleşmeyi bozar. Yalnız ham ve temiz sorgular BOŞ dönerse denenir.
 */
export function transliterateTr(s: string): string {
  return s.replace(/[çÇğĞıİöÖşŞüÜ]/g, (c) => TR_MAP[c] ?? c)
}

/**
 * Başlıktan arama gürültüsünü at: feat., sürüm etiketleri, yıl parantezleri.
 *
 * Temizlik SONUCU BOŞSA girdi aynen döner — "(Live)" adlı bir şarkıyı boş
 * sorguya çevirmek, onu kaybetmek demektir.
 */
export function cleanTitle(title: string): string {
  if (!title) return title
  let t = title
    .replace(FEAT_RE, '')
    .replace(VERSION_PAREN_RE, '')
    .replace(VERSION_DASH_RE, '')
    .replace(YEAR_PAREN_RE, '')
  // Artık ayraçları ve çoklu boşlukları temizle
  t = t.replace(/\s{2,}/g, ' ').replace(/[\s\-–—]+$/, '').trim()
  return t || title
}

/**
 * Sanatçı adından ikincil sanatçıları at: "A feat. B", "A & B", "A, B" → "A".
 *
 * Arama tek birincil sanatçıyla daha isabetli. "Elyas & Taha" gibi GERÇEK ikili
 * adlar da bölünür — ama Spotify birincil adla zaten bulur; ikincil adı tutmak
 * daha büyük risk (arama motoru iki sanatçının kesişimini arar, boş döner).
 */
export function primaryArtist(artist: string): string {
  if (!artist) return artist
  const cut = artist
    .replace(FEAT_RE, '')
    .split(/\s*[,&×x]\s+|\s+(?:vs\.?|with)\s+/i)[0]
  return (cut ?? artist).trim() || artist
}

/** Spotify arama sorgusu (alan operatörleriyle — rapor §1 protokolü). */
export function spotifyQuery(title: string, artist: string): string {
  const parts = [`track:${title}`]
  if (artist) parts.push(`artist:${artist}`)
  return parts.join(' ')
}

/**
 * Kademeli sorgu listesi — sadıktan toleranslıya.
 *
 * Sıra ÖNEMLİ: ilk eşleşen kazanır. Ham başlık önce denenir çünkü genelde en
 * doğrusudur; transliterasyon en sona bırakılır çünkü doğru eşleşmeyi bozabilir.
 *
 * Yinelenen sorgular elenir → gereksiz API isteği (ve kota) yakılmaz.
 */
export function searchVariants(title: string, artist: string): string[] {
  const a0 = artist ?? ''
  const aPrim = primaryArtist(a0)
  const tClean = cleanTitle(title)

  const raw: Array<[string, string]> = [
    [title, a0], // 1. ham — Türkçe karakterler DAHİL
    [tClean, aPrim], // 2. temiz (feat./sürüm atılmış)
    [transliterateTr(tClean), transliterateTr(aPrim)], // 3. son çare
  ]

  const seen = new Set<string>()
  const out: string[] = []
  for (const [t, a] of raw) {
    if (!t) continue
    const q = spotifyQuery(t, a)
    if (seen.has(q)) continue
    seen.add(q)
    out.push(q)
  }
  return out
}

/**
 * YouTube arama metni — alan operatörü YOK (rapor: YT'de `track:` çalışmaz,
 * düz metin araması yapılır).
 */
export function ytSearchVariants(title: string, artist: string): string[] {
  const aPrim = primaryArtist(artist ?? '')
  const tClean = cleanTitle(title)

  const raw = [
    `${artist ?? ''} ${title}`.trim(),
    `${aPrim} ${tClean}`.trim(),
    transliterateTr(`${aPrim} ${tClean}`).trim(),
  ]

  const seen = new Set<string>()
  const out: string[] = []
  for (const q of raw) {
    if (!q || seen.has(q)) continue
    seen.add(q)
    out.push(q)
  }
  return out
}
