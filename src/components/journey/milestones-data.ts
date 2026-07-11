/**
 * MILESTONES anketi — YIL BAZLI + ÇOKLU SEÇİM (2026-07-12).
 *
 * API slug'ları değiştirilemez: anlatı motoru (narratives.ts), narrative-modules.json
 * ve DB CHECK'i (migration 0069) bu değerlere BİREBİR bağlı.
 *
 * ── Neden çoklu seçim (Efendim: "kendime yakın tam cevabı bulamadım") ──
 * Eski hâli 4 seçenekli TEK seçimdi ve seçenekler birbirini dışlıyordu: bir yıl
 * hem "kaotik" hem "arayış içinde" olabilir. Tek cevap zorunluluğu kullanıcıyı
 * kendine yakın olmayan bir kutuya sıkıştırıyordu. Artık 6 seçenek, en fazla 2 seçim.
 */

export type MilestoneField = 'career' | 'love' | 'social' | 'vibe'

export interface MilestoneOption {
  value: string
  label: string
}

export interface MilestoneQuestion {
  field: MilestoneField
  question: string
  hint: string
  options: MilestoneOption[]
}

/** Her eksende en fazla bu kadar seçim (DB CHECK ile aynı: 1-2). */
export const MAX_CHOICES = 2

export const MILESTONE_QUESTIONS: MilestoneQuestion[] = [
  {
    field: 'vibe',
    question: 'O yılın havası neydi?',
    hint: 'En fazla iki tane seçebilirsin.',
    options: [
      { value: 'transformation', label: 'Dönüşüm' },
      { value: 'struggle', label: 'Mücadele' },
      { value: 'pause', label: 'Duraklama' },
      { value: 'discovery', label: 'Keşif' },
      { value: 'momentum', label: 'İvme' },
      { value: 'reckoning', label: 'Yüzleşme' },
    ],
  },
  {
    field: 'career',
    question: 'O yıl işin veya okulun nasıl geçti?',
    hint: 'En fazla iki tane seçebilirsin.',
    options: [
      { value: 'focused', label: 'Odaklı ve net' },
      { value: 'chaotic', label: 'Kaotik ve değişken' },
      { value: 'static', label: 'Sakin ve durağan' },
      { value: 'searching', label: 'Arayış içinde' },
      { value: 'new_start', label: 'Yeni bir başlangıç' },
      { value: 'burnt_out', label: 'Tükenmiş' },
    ],
  },
  {
    field: 'love',
    question: 'O yıl aşk hayatın nasıldı?',
    hint: 'En fazla iki tane seçebilirsin.',
    options: [
      { value: 'stormy', label: 'Fırtınalı' },
      { value: 'peaceful', label: 'Huzurlu' },
      { value: 'lone_wolf', label: 'Kendi halinde' },
      { value: 'complicated', label: 'Karmaşık' },
      { value: 'new_love', label: 'Yeni bir aşk' },
      { value: 'healing', label: 'İyileşme' },
    ],
  },
  {
    field: 'social',
    question: 'O yıl ailen ve arkadaşlıkların nasıldı?',
    hint: 'En fazla iki tane seçebilirsin.',
    options: [
      { value: 'lone_ranger', label: 'Yalnız yolcu' },
      { value: 'crowded', label: 'Kalabalık ve hareketli' },
      { value: 'safe_harbor', label: 'Güvenli liman' },
      { value: 'selective', label: 'Seçici ve derin' },
      { value: 'drifting', label: 'Uzaklaşan bağlar' },
      { value: 'rebuilding', label: 'Yeniden kurulan' },
    ],
  },
]

/** Yıl bazlı cevaplar: her eksende 1-2 seçim. */
export type MilestoneAnswers = Record<MilestoneField, string[]>
