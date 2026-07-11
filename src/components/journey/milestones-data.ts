/** MILESTONES anketi — API slug'ları değiştirilemez (anlatı motoru + DB CHECK). */

export type MilestoneField = 'career' | 'love' | 'social' | 'vibe'

export interface MilestoneOption {
  value: string
  label: string
}

export interface MilestoneQuestion {
  field: MilestoneField
  question: string
  options: MilestoneOption[]
}

export const MILESTONE_QUESTIONS: MilestoneQuestion[] = [
  {
    field: 'career',
    question: 'O yıl kariyerin veya okulun nasıl geçti?',
    options: [
      { value: 'focused', label: 'Odaklı ve net' },
      { value: 'chaotic', label: 'Kaotik ve değişken' },
      { value: 'static', label: 'Sakin ve durağan' },
      { value: 'searching', label: 'Arayış içinde' },
    ],
  },
  {
    field: 'love',
    question: 'Aşk hayatın nasıldı?',
    options: [
      { value: 'stormy', label: 'Fırtınalı' },
      { value: 'peaceful', label: 'Huzurlu' },
      { value: 'lone_wolf', label: 'Kendi halinde' },
      { value: 'complicated', label: 'Karmaşık' },
    ],
  },
  {
    field: 'social',
    question: 'Aile ve arkadaşlıkların nasıldı?',
    options: [
      { value: 'lone_ranger', label: 'Yalnız yolcu' },
      { value: 'crowded', label: 'Kalabalık ve hareketli' },
      { value: 'safe_harbor', label: 'Güvenli liman' },
      { value: 'selective', label: 'Seçici ve derin' },
    ],
  },
  {
    field: 'vibe',
    question: 'Genel olarak o yılın havası neydi?',
    options: [
      { value: 'transformation', label: 'Dönüşüm' },
      { value: 'struggle', label: 'Mücadele' },
      { value: 'pause', label: 'Duraklama' },
      { value: 'discovery', label: 'Keşif' },
    ],
  },
]

export type MilestoneAnswers = Record<MilestoneField, string>
