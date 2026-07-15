import type { RitualQuestionKey } from './read'
import type { VibePreset } from './narratives'
import type { JourneyYear } from './read'

/**
 * Journey v2 "Hayat Arşivi" — yıl kapağı için sabit metin tabloları
 * (2026-07-15, spec: docs/vision/journey-v2-hayat-arsivi-spec.md §1.2/§1.3/§1.6).
 * AI/LLM yok — hepsi deterministik eşleme.
 */

/**
 * Mikro başlık — milestones anketinin `vibe` ekseninin İLK seçiminden üretilir
 * (spec §1.2, "kitap bölümü adı" gibi hissetmeli, ne teknik ne aşırı dramatik).
 */
export const MICRO_TITLE_BY_VIBE: Record<VibePreset, string> = {
  discovery: 'Cesur Keşifler',
  transformation: 'Kendine Dönüş',
  momentum: 'Yükseliş Dönemi',
  struggle: 'Mücadele Günleri',
  reckoning: 'İçe Dönüş',
  pause: 'Sessiz Günler',
}

/**
 * Ritüel rozeti — ritüelde bir yıl bir kategoriye seçildiyse kapakta mikro
 * başlığın ÜSTÜNDE görünür (spec §1.3). Bir yıl birden fazla kategoriye
 * seçilmiş olabilir — hepsi eşit önemde, üst üste gösterilir.
 */
export const RITUAL_BADGE_BY_KEY: Record<RitualQuestionKey, string> = {
  career_peak: 'Kariyer Zirven',
  lost_year: 'Kendini Kaybettiğin Yıl',
  found_year: 'Kendini Bulduğun Yıl',
  love_year: 'Aşkı Bulduğun Yıl',
  inward_year: 'İçe Döndüğün Yıl',
}

/**
 * Anı-merkezli mikro milestone'lar (spec §1.6) — büyük kartlardan bağımsız,
 * tek-cümlelik "an" vurguları. Deterministik eşikler, mevcut yıllık
 * sinyallerden (JourneyYear) üretilir. İlk eşiği geçen İLK 2 tanesi gösterilir
 * (spec: "V1 kapsamında 2-3 sabit eşik/şablonla başlanabilir").
 */
export function buildMicroMilestones(year: JourneyYear, prev: JourneyYear | null): string[] {
  const out: string[] = []

  if (year.newArtistCount >= 100) {
    out.push(`İlk kez bu yıl ${year.newArtistCount} farklı sanatçı dinledin.`)
  }
  if (year.isBreakpoint) {
    out.push(`${year.year} tarzının değiştiği yıl oldu.`)
  }
  if (prev && year.playCount >= prev.playCount * 2 && prev.playCount > 0) {
    out.push(`Dinleme hacmin bir önceki yıla göre ikiye katlandı.`)
  }
  if (year.dominantShare >= 0.5) {
    out.push(`${year.genreLabel}, dinlediklerinin yarısından fazlasını oluşturdu.`)
  }
  if (year.genreVariety >= 40) {
    out.push(`Bu yıl ${year.genreVariety} farklı tür dinledin — yolun en çeşitli yılı.`)
  }

  return out.slice(0, 2)
}
