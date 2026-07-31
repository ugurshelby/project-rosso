import { MOCK_COVERS } from '@/lib/marketing/product-showcase'

let preloaded = false

/** Vitrin görsellerini viewport yaklaşınca bir kez önbelleğe al. */
export function preloadShowcaseImages(): void {
  if (preloaded || typeof window === 'undefined') return
  preloaded = true

  const unique = [...new Set(Object.values(MOCK_COVERS))]
  for (const src of unique) {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
  }
}
