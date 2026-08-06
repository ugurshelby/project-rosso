/**
 * Şarkı adı temizliği — web `src/lib/recap/clean-title.ts` portu.
 */

const SUFFIX_KEYWORDS =
  /\b(remix|mix|edit|version|versiyon|remaster(ed)?|live|acoustic|akustik|instrumental|enstrümantal|cover|karaoke|radio|extended|bonus|demo|sped\s*up|speed\s*up|slowed|session[s]?)\b/i

export function cleanTrackTitle(raw: string): string {
  if (!raw) return raw

  let out = raw.replace(/[([{][^)\]}]*[)\]}]/g, ' ')

  const dash = out.search(/\s+[-–—]\s+/)
  if (dash !== -1) {
    const tail = out.slice(dash)
    if (SUFFIX_KEYWORDS.test(tail)) {
      out = out.slice(0, dash)
    }
  }

  out = out.replace(/\s{2,}/g, ' ').trim()
  return out || raw.trim()
}
