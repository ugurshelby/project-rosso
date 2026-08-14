/** Recap story-deck yardımcıları — MR-4 doğrulama matrisi. */

/** Tam viewport sayfa layout'u (FlatList getItemLayout). */
export function storyDeckItemLayout(width: number, index: number) {
  return { length: width, offset: width * index, index }
}

/**
 * Reduced-motion açıkken otomatik ilerleme kapalı.
 *
 * 🔴 K4 (2026-08-14): `paused` parametresi eklendi — basılı tutunca duraklama
 *    (§1 Jakob's Law: Instagram Stories alışkanlığı). Parametre **sonda ve
 *    varsayılanlı**, böylece mevcut 3 çağrı ve testleri kırılmadı.
 */
export function canStoryAutoAdvance(
  reduced: boolean,
  autoAdvanceMs: number,
  index: number,
  total: number,
  paused = false,
): boolean {
  return autoAdvanceMs > 0 && !reduced && index < total - 1 && total > 1 && !paused
}
