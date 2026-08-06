import type { JourneyYear } from './journey-types'

export interface JourneyPeaks {
  newArtists: number
  plays: number
  variety: number
}

export function computeJourneyPeaks(years: JourneyYear[]): JourneyPeaks {
  return {
    newArtists: Math.max(0, ...years.map((y) => y.newArtistCount)),
    plays: Math.max(0, ...years.map((y) => y.playCount)),
    variety: Math.max(0, ...years.map((y) => y.genreVariety)),
  }
}

export function buildMicroMilestones(year: JourneyYear, peaks: JourneyPeaks): string[] {
  const out: string[] = []

  if (year.newArtistCount > 0 && year.newArtistCount === peaks.newArtists) {
    out.push(`TÜM ZAMANLARIN KEŞİF REKORU · ${year.newArtistCount} YENİ SANATÇI`)
  }
  if (year.playCount > 0 && year.playCount === peaks.plays) {
    out.push('EN YOĞUN YILIN')
  }
  if (year.genreVariety > 0 && year.genreVariety === peaks.variety && year.genreVariety >= 20) {
    out.push(`EN ÇEŞİTLİ YILIN · ${year.genreVariety} TÜR`)
  }

  return out.slice(0, 2)
}

/** Küçük tür payları bar'da kaybolmasın — web `barVisualWidth`. */
export function barVisualWidth(share: number, maxShare: number): number {
  const MIN = 16
  const MAX = 100
  if (maxShare <= 0 || share <= 0) return MIN
  const ratio = Math.min(1, share / maxShare)
  const eased = ratio * 0.45 + Math.sqrt(ratio) * 0.55
  return Math.round(MIN + eased * (MAX - MIN))
}

export function formatEraChapter(label: string): string {
  return label
    .toLocaleLowerCase('tr-TR')
    .split(' ')
    .map((word) => word.charAt(0).toLocaleUpperCase('tr-TR') + word.slice(1))
    .join(' ')
}
