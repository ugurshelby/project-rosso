/** Recap story-deck yardımcıları — MR-4 doğrulama matrisi. */

/** Tam viewport sayfa layout'u (FlatList getItemLayout). */
export function storyDeckItemLayout(width: number, index: number) {
  return { length: width, offset: width * index, index }
}

/** Reduced-motion açıkken otomatik ilerleme kapalı. */
export function canStoryAutoAdvance(
  reduced: boolean,
  autoAdvanceMs: number,
  index: number,
  total: number,
): boolean {
  return autoAdvanceMs > 0 && !reduced && index < total - 1 && total > 1
}
