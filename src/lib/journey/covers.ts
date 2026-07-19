import type { JourneyYear } from './read'

/**
 * Journey v2 "Hayat Arşivi" — yıl kapağı yardımcıları.
 *
 * FAZ D (2026-07-19, big-changes.md): mikro başlık (MICRO_TITLE_BY_VIBE) ve
 * ritüel rozeti (RITUAL_BADGE_BY_KEY) tabloları kaldırıldı — ikisi de anket
 * cevabından türüyordu, anket kalkınca kaynaksız kaldılar. Geriye yalnız
 * dinleme verisinden hesaplanan mikro milestone'lar kaldı.
 */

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
