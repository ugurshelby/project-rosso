import type { RitualQuestionKey } from '@/lib/journey/read'

/**
 * Journey ritüeli soru kataloğu (2026-07-14, Efendim'in fikri).
 * Otorite: docs/plans/active/recap-journey-buyuk-revizyon-plani.md §1
 *
 * Eski Milestones anketinden farklı: kategori SABİT, kullanıcı bir YIL seçer
 * (ters yön). migration 0085'teki question_key CHECK ile birebir aynı olmalı.
 */
export interface RitualQuestion {
  key: RitualQuestionKey
  prompt: string
  hint: string
}

export const RITUAL_QUESTIONS: RitualQuestion[] = [
  {
    key: 'career_peak',
    prompt: 'Kariyer ya da okul zirve yılın hangisiydi?',
    hint: 'En çok ilerlediğini, en verimli hissettiğin yıl.',
  },
  {
    key: 'lost_year',
    prompt: 'Kendini kaybettiğin yıl hangisiydi?',
    hint: 'Yönünü şaşırdığın, zorlandığın bir dönem.',
  },
  {
    key: 'found_year',
    prompt: 'Kendini bulduğun yıl hangisiydi?',
    hint: 'Netleştiğin, yerine oturduğun bir dönem.',
  },
  {
    key: 'love_year',
    prompt: 'Aşkı bulduğun yıl hangisiydi?',
    hint: 'İsteğe bağlı — geç geçebilirsin.',
  },
  {
    key: 'inward_year',
    prompt: 'Kendi içine kapandığın yıl hangisiydi?',
    hint: 'Daha sessiz, daha içe dönük bir dönem.',
  },
]
