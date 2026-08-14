// Profil sabitleri — 'use server' DEĞİL (client component'ler import edebilir).
// İlgi havuzu (müzik-odaklı + hafif genel), müzik prompt'ları, burç etiketleri.
// Rosso kimliği: müzik ağırlıklı; genel ilgiler (kahve, spor) hafif dokunuş.

/**
 * İlgi/hobi havuzu — kategorilere ayrılmış. Her öğe: anahtar + etiket + emoji.
 * Rosso kimliği: "Müzik" kategorisi ilk sırada ve en zengin; diğerleri destek.
 * Arama için `alias` (eş anlamlı/ek terim) alanı opsiyonel.
 */
export interface InterestItem {
  key: string
  label: string
  emoji: string
  alias?: string[]
}

export interface InterestCategory {
  key: string
  label: string
  emoji: string
  items: InterestItem[]
}

export const INTEREST_CATEGORIES: InterestCategory[] = [
  {
    key: 'music', label: 'Müzik', emoji: '🎵',
    items: [
      { key: 'concerts', label: 'Konser', emoji: '🎤' },
      { key: 'festivals', label: 'Festival', emoji: '🎪' },
      { key: 'vinyl', label: 'Plak/Vinil', emoji: '💿', alias: ['plak', 'vinyl'] },
      { key: 'instrument', label: 'Enstrüman', emoji: '🎸' },
      { key: 'guitar', label: 'Gitar', emoji: '🎸' },
      { key: 'piano', label: 'Piyano', emoji: '🎹' },
      { key: 'drums', label: 'Bateri', emoji: '🥁', alias: ['davul'] },
      { key: 'singing', label: 'Şarkı Söylemek', emoji: '🎙️', alias: ['vokal'] },
      { key: 'production', label: 'Prodüksiyon', emoji: '🎛️', alias: ['beat', 'müzik yapımı'] },
      { key: 'djing', label: 'DJ’lik', emoji: '🎧' },
      { key: 'live_venues', label: 'Canlı Mekan', emoji: '🎶' },
      { key: 'record_shops', label: 'Plakçı Gezmek', emoji: '🛍️' },
      { key: 'karaoke', label: 'Karaoke', emoji: '🎤' },
      { key: 'film_scores', label: 'Film Müziği', emoji: '🎬', alias: ['soundtrack'] },
      { key: 'classical', label: 'Klasik Müzik', emoji: '🎻', alias: ['orkestra'] },
      { key: 'opera', label: 'Opera', emoji: '🎭' },
      { key: 'music_photography', label: 'Konser Fotoğrafı', emoji: '📸' },
      { key: 'songwriting', label: 'Söz Yazarlığı', emoji: '✍️', alias: ['beste'] },
    ],
  },
  {
    key: 'sports', label: 'Spor', emoji: '🏅',
    items: [
      { key: 'football', label: 'Futbol', emoji: '⚽' },
      { key: 'basketball', label: 'Basketbol', emoji: '🏀' },
      { key: 'tennis', label: 'Tenis', emoji: '🎾' },
      { key: 'formula1', label: 'Formula 1', emoji: '🏎️', alias: ['f1', 'motorsport'] },
      { key: 'volleyball', label: 'Voleybol', emoji: '🏐' },
      { key: 'running', label: 'Koşu', emoji: '🏃', alias: ['maraton'] },
      { key: 'gym', label: 'Fitness', emoji: '🏋️', alias: ['spor salonu', 'ağırlık'] },
      { key: 'yoga', label: 'Yoga', emoji: '🧘' },
      { key: 'swimming', label: 'Yüzme', emoji: '🏊' },
      { key: 'cycling', label: 'Bisiklet', emoji: '🚴' },
      { key: 'hiking', label: 'Doğa Yürüyüşü', emoji: '🥾', alias: ['trekking'] },
      { key: 'climbing', label: 'Tırmanış', emoji: '🧗' },
      { key: 'skiing', label: 'Kayak', emoji: '⛷️', alias: ['snowboard'] },
      { key: 'surfing', label: 'Sörf', emoji: '🏄' },
      { key: 'martial_arts', label: 'Dövüş Sanatları', emoji: '🥋', alias: ['boks', 'karate'] },
      { key: 'skateboarding', label: 'Kaykay', emoji: '🛹' },
    ],
  },
  {
    key: 'arts', label: 'Sanat & Kültür', emoji: '🎨',
    items: [
      { key: 'painting', label: 'Resim', emoji: '🖌️' },
      { key: 'photography', label: 'Fotoğrafçılık', emoji: '📷' },
      { key: 'cinema', label: 'Sinema', emoji: '🎬', alias: ['film'] },
      { key: 'theatre', label: 'Tiyatro', emoji: '🎭' },
      { key: 'books', label: 'Kitap', emoji: '📚', alias: ['okumak', 'edebiyat'] },
      { key: 'poetry', label: 'Şiir', emoji: '📝' },
      { key: 'museums', label: 'Müze', emoji: '🏛️', alias: ['sergi', 'galeri'] },
      { key: 'design', label: 'Tasarım', emoji: '🖍️' },
      { key: 'dancing', label: 'Dans', emoji: '💃' },
      { key: 'writing', label: 'Yazmak', emoji: '✒️' },
      { key: 'anime', label: 'Anime', emoji: '🌸', alias: ['manga'] },
    ],
  },
  {
    key: 'food', label: 'Yeme & İçme', emoji: '🍽️',
    items: [
      { key: 'coffee', label: 'Kahve', emoji: '☕', alias: ['üçüncü dalga', 'espresso'] },
      { key: 'cooking', label: 'Yemek Yapmak', emoji: '👨‍🍳' },
      { key: 'baking', label: 'Pastacılık', emoji: '🧁', alias: ['tatlı'] },
      { key: 'wine', label: 'Şarap', emoji: '🍷' },
      { key: 'craft_beer', label: 'Craft Bira', emoji: '🍺' },
      { key: 'cocktails', label: 'Kokteyl', emoji: '🍸' },
      { key: 'street_food', label: 'Sokak Lezzetleri', emoji: '🌮' },
      { key: 'tea', label: 'Çay', emoji: '🍵' },
      { key: 'vegan', label: 'Vegan', emoji: '🥗', alias: ['vejetaryen'] },
      { key: 'brunch', label: 'Brunch', emoji: '🥐' },
    ],
  },
  {
    key: 'travel', label: 'Gezi & Doğa', emoji: '🌍',
    items: [
      { key: 'travel', label: 'Seyahat', emoji: '✈️' },
      { key: 'camping', label: 'Kamp', emoji: '⛺' },
      { key: 'road_trip', label: 'Yol Gezisi', emoji: '🚗', alias: ['road trip'] },
      { key: 'beach', label: 'Deniz', emoji: '🏖️', alias: ['plaj'] },
      { key: 'mountains', label: 'Dağ', emoji: '🏔️' },
      { key: 'city_walks', label: 'Şehir Turu', emoji: '🚶', alias: ['yürüyüş'] },
      { key: 'astronomy', label: 'Gökyüzü', emoji: '🔭', alias: ['yıldız', 'astronomi'] },
      { key: 'gardening', label: 'Bahçe', emoji: '🪴', alias: ['bitki'] },
      { key: 'pets', label: 'Hayvanlar', emoji: '🐾', alias: ['kedi', 'köpek'] },
    ],
  },
  {
    key: 'tech', label: 'Teknoloji & Oyun', emoji: '💻',
    items: [
      { key: 'gaming', label: 'Video Oyunları', emoji: '🎮' },
      { key: 'board_games', label: 'Kutu Oyunları', emoji: '🎲', alias: ['masa oyunu'] },
      { key: 'coding', label: 'Kodlama', emoji: '⌨️', alias: ['yazılım', 'programlama'] },
      { key: 'ai', label: 'Yapay Zekâ', emoji: '🤖' },
      { key: 'startups', label: 'Girişimcilik', emoji: '🚀', alias: ['startup'] },
      { key: 'esports', label: 'E-spor', emoji: '🕹️' },
      { key: 'podcasts', label: 'Podcast', emoji: '🎙️' },
      { key: 'chess', label: 'Satranç', emoji: '♟️' },
    ],
  },
  {
    key: 'lifestyle', label: 'Yaşam', emoji: '✨',
    items: [
      { key: 'nightlife', label: 'Gece Hayatı', emoji: '🌃', alias: ['kulüp', 'bar'] },
      { key: 'meditation', label: 'Meditasyon', emoji: '🧘‍♂️', alias: ['farkındalık'] },
      { key: 'volunteering', label: 'Gönüllülük', emoji: '🤝' },
      { key: 'fashion', label: 'Moda', emoji: '👗', alias: ['stil'] },
      { key: 'thrifting', label: 'İkinci El', emoji: '🧥', alias: ['vintage'] },
      { key: 'diy', label: 'Kendin Yap', emoji: '🔨', alias: ['el işi'] },
      { key: 'languages', label: 'Yabancı Dil', emoji: '🗣️' },
      { key: 'activism', label: 'Aktivizm', emoji: '📢' },
    ],
  },
]

/** Düz liste (geri uyumluluk + doğrulama). */
export const INTERESTS: InterestItem[] = INTEREST_CATEGORIES.flatMap((c) => c.items)

export const INTEREST_KEYS: string[] = INTERESTS.map((i) => i.key)
export type InterestKey = string

const INTEREST_MAP = new Map(INTERESTS.map((i) => [i.key, i]))
export function interestLabel(key: string): { label: string; emoji: string } {
  const found = INTEREST_MAP.get(key)
  return found ? { label: found.label, emoji: found.emoji } : { label: key, emoji: '•' }
}

/** Aksansız/küçük harfe indir — Türkçe arama için (İ/ı/ş/ğ…). */
function fold(s: string): string {
  return s
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i')
}

/** Havuzda ara — etiket veya eş anlamlılarda geçen öğeleri döner. */
export function searchInterests(query: string): InterestItem[] {
  const q = fold(query.trim())
  if (!q) return []
  return INTERESTS.filter((i) =>
    fold(i.label).includes(q) || (i.alias ?? []).some((a) => fold(a).includes(q))
  )
}

/**
 * Müzik-odaklı profil prompt'ları.
 * `kind: 'track'` → cevap serbest metin değil, kullanıcının dinleme geçmişinden
 * seçilen bir şarkıdır (kapak görseliyle gösterilir). `kind: 'text'` → serbest.
 */
export type PromptKind = 'track' | 'text'

export const PROMPTS: Array<{ key: string; question: string; kind: PromptKind }> = [
  { key: 'guilty_pleasure', question: 'Utanarak sevdiğim şarkı…', kind: 'track' },
  { key: 'three_am', question: 'Sabah 3’te dinlediğim…', kind: 'track' },
  { key: 'on_repeat', question: 'Bu aralar durmadan çaldığım…', kind: 'track' },
  { key: 'first_song', question: 'Beni müziğe bağlayan şarkı…', kind: 'track' },
  { key: 'cried_live', question: 'Konserinde ağladığım/ağlayacağım sanatçı…', kind: 'text' },
  { key: 'first_album', question: 'İlk aldığım albüm…', kind: 'text' },
  { key: 'desert_island', question: 'Issız adaya götüreceğim tek albüm…', kind: 'text' },
]

export const PROMPT_KEYS: string[] = PROMPTS.map((p) => p.key)
export type PromptKey = string

const PROMPT_MAP = new Map(PROMPTS.map((p) => [p.key, p]))
export function promptQuestion(key: string): string {
  return PROMPT_MAP.get(key)?.question ?? key
}
export function promptKind(key: string): PromptKind {
  return PROMPT_MAP.get(key)?.kind ?? 'text'
}

/** Burç anahtarı → Türkçe etiket + emoji. */
export const ZODIAC: Record<string, { label: string; emoji: string }> = {
  aries: { label: 'Koç', emoji: '♈' },
  taurus: { label: 'Boğa', emoji: '♉' },
  gemini: { label: 'İkizler', emoji: '♊' },
  cancer: { label: 'Yengeç', emoji: '♋' },
  leo: { label: 'Aslan', emoji: '♌' },
  virgo: { label: 'Başak', emoji: '♍' },
  libra: { label: 'Terazi', emoji: '♎' },
  scorpio: { label: 'Akrep', emoji: '♏' },
  sagittarius: { label: 'Yay', emoji: '♐' },
  capricorn: { label: 'Oğlak', emoji: '♑' },
  aquarius: { label: 'Kova', emoji: '♒' },
  pisces: { label: 'Balık', emoji: '♓' },
}

export function zodiacLabel(key: string | null): { label: string; emoji: string } | null {
  if (!key) return null
  return ZODIAC[key] ?? null
}

/**
 * Cinsiyetin EKRAN karşılığı.
 *
 * Sözleşme (onboarding-wizard.tsx, 2026-07-13): DB'ye İNGİLİZCE değer yazılır
 * — eşleşme motorunun tam-string karşılaştırması ona bakıyor —, ekranda Türkçe
 * etiket görünür. Profil görünümü bu ayrımı atlayıp ham değeri basıyordu:
 * Türkçe arayüzde "21 · male · Ankara" (2026-08-14 kullanıcı testi, Ş-23).
 *
 * ⚠ DB değerleri DEĞİŞTİRİLMEZ. Tanınmayan değer olduğu gibi döner — eski
 * kayıtlarda Türkçe ("Erkek") saklanmış olabilir.
 */
const GENDER_TR: Record<string, string> = {
  female: 'Kadın',
  male: 'Erkek',
  'non-binary': 'İkili olmayan',
  unspecified: 'Belirtmek istemiyorum',
}

export function cinsiyetEtiketi(gender: string | null | undefined): string | null {
  if (!gender) return null
  return GENDER_TR[gender.trim().toLowerCase()] ?? gender
}

/** Yaygın TR şehirleri (koordinatlı) — elle seçim + mesafe için. Kısa liste;
 *  gerekirse genişletilir. lat/lon şehir merkezi (ev adresi değil). */
export const TR_CITIES: Array<{ city: string; country: string; lat: number; lon: number }> = [
  { city: 'İstanbul', country: 'TR', lat: 41.0082, lon: 28.9784 },
  { city: 'Ankara', country: 'TR', lat: 39.9334, lon: 32.8597 },
  { city: 'İzmir', country: 'TR', lat: 38.4237, lon: 27.1428 },
  { city: 'Bursa', country: 'TR', lat: 40.1826, lon: 29.0665 },
  { city: 'Antalya', country: 'TR', lat: 36.8969, lon: 30.7133 },
  { city: 'Adana', country: 'TR', lat: 37.0000, lon: 35.3213 },
  { city: 'Konya', country: 'TR', lat: 37.8746, lon: 32.4932 },
  { city: 'Gaziantep', country: 'TR', lat: 37.0662, lon: 37.3833 },
  { city: 'Eskişehir', country: 'TR', lat: 39.7767, lon: 30.5206 },
  { city: 'Trabzon', country: 'TR', lat: 41.0027, lon: 39.7168 },
]
