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
    key: 'music', label: 'Music', emoji: '🎵',
    items: [
      { key: 'concerts', label: 'Concerts', emoji: '🎤' },
      { key: 'festivals', label: 'Festivals', emoji: '🎪' },
      { key: 'vinyl', label: 'Vinyl', emoji: '💿', alias: ['plak', 'vinyl'] },
      { key: 'instrument', label: 'Instrument', emoji: '🎸' },
      { key: 'guitar', label: 'Guitar', emoji: '🎸' },
      { key: 'piano', label: 'Piano', emoji: '🎹' },
      { key: 'drums', label: 'Drums', emoji: '🥁', alias: ['davul'] },
      { key: 'singing', label: 'Singing', emoji: '🎙️', alias: ['vokal'] },
      { key: 'production', label: 'Production', emoji: '🎛️', alias: ['beat'] },
      { key: 'djing', label: 'DJing', emoji: '🎧' },
      { key: 'live_venues', label: 'Live venues', emoji: '🎶' },
      { key: 'record_shops', label: 'Record shops', emoji: '🛍️' },
      { key: 'karaoke', label: 'Karaoke', emoji: '🎤' },
      { key: 'film_scores', label: 'Film scores', emoji: '🎬', alias: ['soundtrack'] },
      { key: 'classical', label: 'Classical', emoji: '🎻', alias: ['orchestra'] },
      { key: 'opera', label: 'Opera', emoji: '🎭' },
      { key: 'music_photography', label: 'Concert photography', emoji: '📸' },
      { key: 'songwriting', label: 'Songwriting', emoji: '✍️' },
    ],
  },
  {
    key: 'sports', label: 'Sports', emoji: '🏅',
    items: [
      { key: 'football', label: 'Football', emoji: '⚽' },
      { key: 'basketball', label: 'Basketball', emoji: '🏀' },
      { key: 'tennis', label: 'Tennis', emoji: '🎾' },
      { key: 'formula1', label: 'Formula 1', emoji: '🏎️', alias: ['f1', 'motorsport'] },
      { key: 'volleyball', label: 'Volleyball', emoji: '🏐' },
      { key: 'running', label: 'Running', emoji: '🏃', alias: ['marathon'] },
      { key: 'gym', label: 'Fitness', emoji: '🏋️', alias: ['gym', 'weights'] },
      { key: 'yoga', label: 'Yoga', emoji: '🧘' },
      { key: 'swimming', label: 'Swimming', emoji: '🏊' },
      { key: 'cycling', label: 'Cycling', emoji: '🚴' },
      { key: 'hiking', label: 'Hiking', emoji: '🥾', alias: ['trekking'] },
      { key: 'climbing', label: 'Climbing', emoji: '🧗' },
      { key: 'skiing', label: 'Skiing', emoji: '⛷️', alias: ['snowboard'] },
      { key: 'surfing', label: 'Surfing', emoji: '🏄' },
      { key: 'martial_arts', label: 'Martial arts', emoji: '🥋', alias: ['boxing', 'karate'] },
      { key: 'skateboarding', label: 'Skateboarding', emoji: '🛹' },
    ],
  },
  {
    key: 'arts', label: 'Arts & culture', emoji: '🎨',
    items: [
      { key: 'painting', label: 'Painting', emoji: '🖌️' },
      { key: 'photography', label: 'Photography', emoji: '📷' },
      { key: 'cinema', label: 'Cinema', emoji: '🎬', alias: ['film'] },
      { key: 'theatre', label: 'Theatre', emoji: '🎭' },
      { key: 'books', label: 'Books', emoji: '📚', alias: ['reading', 'literature'] },
      { key: 'poetry', label: 'Poetry', emoji: '📝' },
      { key: 'museums', label: 'Museums', emoji: '🏛️', alias: ['exhibitions', 'gallery'] },
      { key: 'design', label: 'Design', emoji: '🖍️' },
      { key: 'dancing', label: 'Dance', emoji: '💃' },
      { key: 'writing', label: 'Writing', emoji: '✒️' },
      { key: 'anime', label: 'Anime', emoji: '🌸', alias: ['manga'] },
    ],
  },
  {
    key: 'food', label: 'Food & drink', emoji: '🍽️',
    items: [
      { key: 'coffee', label: 'Coffee', emoji: '☕', alias: ['third wave', 'espresso'] },
      { key: 'cooking', label: 'Cooking', emoji: '👨‍🍳' },
      { key: 'baking', label: 'Baking', emoji: '🧁', alias: ['dessert'] },
      { key: 'wine', label: 'Wine', emoji: '🍷' },
      { key: 'craft_beer', label: 'Craft beer', emoji: '🍺' },
      { key: 'cocktails', label: 'Cocktails', emoji: '🍸' },
      { key: 'street_food', label: 'Street food', emoji: '🌮' },
      { key: 'tea', label: 'Tea', emoji: '🍵' },
      { key: 'vegan', label: 'Vegan', emoji: '🥗', alias: ['vegetarian'] },
      { key: 'brunch', label: 'Brunch', emoji: '🥐' },
    ],
  },
  {
    key: 'travel', label: 'Travel & outdoors', emoji: '🌍',
    items: [
      { key: 'travel', label: 'Travel', emoji: '✈️' },
      { key: 'camping', label: 'Camping', emoji: '⛺' },
      { key: 'road_trip', label: 'Road trips', emoji: '🚗', alias: ['road trip'] },
      { key: 'beach', label: 'The sea', emoji: '🏖️', alias: ['beach'] },
      { key: 'mountains', label: 'Mountains', emoji: '🏔️' },
      { key: 'city_walks', label: 'City walks', emoji: '🚶', alias: ['walking'] },
      { key: 'astronomy', label: 'The night sky', emoji: '🔭', alias: ['stars', 'astronomy'] },
      { key: 'gardening', label: 'Gardening', emoji: '🪴', alias: ['plants'] },
      { key: 'pets', label: 'Animals', emoji: '🐾', alias: ['cats', 'dogs'] },
    ],
  },
  {
    key: 'tech', label: 'Tech & games', emoji: '💻',
    items: [
      { key: 'gaming', label: 'Video games', emoji: '🎮' },
      { key: 'board_games', label: 'Board games', emoji: '🎲' },
      { key: 'coding', label: 'Coding', emoji: '⌨️', alias: ['software', 'programming'] },
      { key: 'ai', label: 'AI', emoji: '🤖' },
      { key: 'startups', label: 'Startups', emoji: '🚀', alias: ['startup'] },
      { key: 'esports', label: 'Esports', emoji: '🕹️' },
      { key: 'podcasts', label: 'Podcasts', emoji: '🎙️' },
      { key: 'chess', label: 'Chess', emoji: '♟️' },
    ],
  },
  {
    key: 'lifestyle', label: 'Life', emoji: '✨',
    items: [
      { key: 'nightlife', label: 'Nightlife', emoji: '🌃', alias: ['club', 'bar'] },
      { key: 'meditation', label: 'Meditation', emoji: '🧘‍♂️', alias: ['mindfulness'] },
      { key: 'volunteering', label: 'Volunteering', emoji: '🤝' },
      { key: 'fashion', label: 'Fashion', emoji: '👗', alias: ['style'] },
      { key: 'thrifting', label: 'Thrift', emoji: '🧥', alias: ['vintage'] },
      { key: 'diy', label: 'DIY', emoji: '🔨', alias: ['crafts'] },
      { key: 'languages', label: 'Languages', emoji: '🗣️' },
      { key: 'activism', label: 'Activism', emoji: '📢' },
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
  { key: 'guilty_pleasure', question: 'The song I love a little too much…', kind: 'track' },
  { key: 'three_am', question: 'What I play at 3am…', kind: 'track' },
  { key: 'on_repeat', question: 'On repeat lately…', kind: 'track' },
  { key: 'first_song', question: 'The song that tied me to music…', kind: 'track' },
  { key: 'cried_live', question: 'The artist I cried / will cry for live…', kind: 'text' },
  { key: 'first_album', question: 'The first album I ever bought…', kind: 'text' },
  { key: 'desert_island', question: 'The one album I would take to a desert island…', kind: 'text' },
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
  aries: { label: 'Aries', emoji: '♈' },
  taurus: { label: 'Taurus', emoji: '♉' },
  gemini: { label: 'Gemini', emoji: '♊' },
  cancer: { label: 'Cancer', emoji: '♋' },
  leo: { label: 'Leo', emoji: '♌' },
  virgo: { label: 'Virgo', emoji: '♍' },
  libra: { label: 'Libra', emoji: '♎' },
  scorpio: { label: 'Scorpio', emoji: '♏' },
  sagittarius: { label: 'Sagittarius', emoji: '♐' },
  capricorn: { label: 'Capricorn', emoji: '♑' },
  aquarius: { label: 'Aquarius', emoji: '♒' },
  pisces: { label: 'Pisces', emoji: '♓' },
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
  female: 'Woman',
  male: 'Man',
  'non-binary': 'Non-binary',
  unspecified: 'Prefer not to say',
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
