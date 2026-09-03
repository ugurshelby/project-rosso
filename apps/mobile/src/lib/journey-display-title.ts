import { cleanTrackTitle } from './recap-clean-title'

/**
 * Journey podyumu / marquee / "Bugün" bölümü için kısa şarkı adı.
 * Web `src/lib/journey/display-title.ts` portu.
 */

const SERIES_PREFIX = /^.+\s+(?:[IVXLC]{1,5}|\d{1,2})\s*:\s*(.+)$/
const MIN_TITLE_LENGTH = 3

export function displayTrackTitle(raw: string): string {
  if (!raw) return raw

  const cleaned = cleanTrackTitle(raw)
  const match = SERIES_PREFIX.exec(cleaned)
  if (!match) return cleaned

  const tail = match[1]?.trim() ?? ''
  return tail.length >= MIN_TITLE_LENGTH ? tail : cleaned
}

/** Son dinleme tarihi — web `journey-view` `formatPlayedAt`. */
export function formatPlayedAt(iso: string): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}
