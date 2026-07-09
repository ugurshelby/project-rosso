// Profil sabitleri — 'use server' DEĞİL (client component'ler import edebilir).
// İlgi havuzu (müzik-odaklı + hafif genel), müzik prompt'ları, burç etiketleri.
// Rosso kimliği: müzik ağırlıklı; genel ilgiler (kahve, spor) hafif dokunuş.

/** İlgi/hobi havuzu — anahtar + Türkçe etiket + emoji. Müzik ağırlıklı. */
export const INTERESTS = [
  { key: 'concerts', label: 'Konser', emoji: '🎤' },
  { key: 'festivals', label: 'Festival', emoji: '🎪' },
  { key: 'vinyl', label: 'Plak/Vinil', emoji: '💿' },
  { key: 'instrument', label: 'Enstrüman', emoji: '🎸' },
  { key: 'production', label: 'Prodüksiyon', emoji: '🎛️' },
  { key: 'djing', label: 'DJ’lik', emoji: '🎧' },
  { key: 'live_venues', label: 'Canlı Mekan', emoji: '🎶' },
  { key: 'record_shops', label: 'Plakçı Gezmek', emoji: '🛍️' },
  { key: 'music_photography', label: 'Konser Fotoğrafı', emoji: '📸' },
  { key: 'film_scores', label: 'Film Müziği', emoji: '🎬' },
  { key: 'coffee', label: 'Kahve', emoji: '☕' },
  { key: 'travel', label: 'Seyahat', emoji: '✈️' },
  { key: 'gaming', label: 'Oyun', emoji: '🎮' },
  { key: 'sports', label: 'Spor', emoji: '⚽' },
  { key: 'art', label: 'Sanat', emoji: '🎨' },
  { key: 'books', label: 'Kitap', emoji: '📚' },
] as const

export const INTEREST_KEYS = INTERESTS.map((i) => i.key)
export type InterestKey = (typeof INTERESTS)[number]['key']

const INTEREST_MAP = new Map(INTERESTS.map((i) => [i.key, i]))
export function interestLabel(key: string): { label: string; emoji: string } {
  const found = INTEREST_MAP.get(key as InterestKey)
  return found ? { label: found.label, emoji: found.emoji } : { label: key, emoji: '•' }
}

/** Müzik-odaklı profil prompt'ları — anahtar + soru metni. */
export const PROMPTS = [
  { key: 'guilty_pleasure', question: 'Utanarak sevdiğim şarkı…' },
  { key: 'cried_live', question: 'Konserinde ağladığım/ağlayacağım sanatçı…' },
  { key: 'three_am', question: 'Sabah 3’te dinlediğim…' },
  { key: 'first_album', question: 'İlk aldığım albüm…' },
  { key: 'on_repeat', question: 'Bu aralar durmadan çaldığım…' },
  { key: 'desert_island', question: 'Issız adaya götüreceğim tek albüm…' },
] as const

export const PROMPT_KEYS = PROMPTS.map((p) => p.key)
export type PromptKey = (typeof PROMPTS)[number]['key']

const PROMPT_MAP = new Map(PROMPTS.map((p) => [p.key, p]))
export function promptQuestion(key: string): string {
  return PROMPT_MAP.get(key as PromptKey)?.question ?? key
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
