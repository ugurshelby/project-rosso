import { describe, expect, it } from 'vitest'
import { CACHE_POLICY, PERSIST_MAX_AGE_MS, cacheFor, type CacheTier } from './cache-policy'

const TIERS: CacheTier[] = ['frozen', 'daily', 'library', 'social', 'messages', 'live']

describe('CACHE_POLICY', () => {
  it('her katman tanımlı', () => {
    for (const t of TIERS) {
      expect(cacheFor(t)).toBeDefined()
    }
  })

  it('gcTime daima staleTime\'dan büyük veya eşit', () => {
    // ⚠ Kritik: bayatlayan veri bir süre bellekte KALMALI ki offline'da
    // gösterilebilsin. gcTime < staleTime olsaydı veri anında silinir,
    // çevrimdışı kullanıcı boş ekran görürdü.
    for (const t of TIERS) {
      const p = cacheFor(t)
      expect(p.gcTime).toBeGreaterThanOrEqual(p.staleTime)
    }
  })

  it('frozen en uzun ömürlü — donmuş veri boşuna yeniden çekilmez', () => {
    const frozen = cacheFor('frozen')
    for (const t of TIERS) {
      expect(frozen.gcTime).toBeGreaterThanOrEqual(cacheFor(t).gcTime)
    }
  })

  it('live anında bayat — oturum/faz önbellekten okunmaz', () => {
    expect(cacheFor('live').staleTime).toBe(0)
  })

  it('mesajlar 7 gün saklanır (Efendim kararı 9.3)', () => {
    expect(cacheFor('messages').gcTime).toBe(7 * 24 * 60 * 60 * 1000)
  })

  it('social günlük değişir — 1 saatten uzun tutulmaz', () => {
    expect(cacheFor('social').gcTime).toBeLessThanOrEqual(60 * 60 * 1000)
  })

  it('PERSIST_MAX_AGE en büyük gcTime kadar — recap diske yazılabilsin', () => {
    // Kısa olsaydı 30 günlük recap diske hiç yazılmaz ya da erken silinirdi.
    const enBuyuk = Math.max(...TIERS.map((t) => cacheFor(t).gcTime))
    expect(PERSIST_MAX_AGE_MS).toBeGreaterThanOrEqual(enBuyuk)
  })

  it('tüm süreler pozitif (live.staleTime hariç)', () => {
    for (const t of TIERS) {
      const p = cacheFor(t)
      expect(p.gcTime).toBeGreaterThan(0)
      expect(p.staleTime).toBeGreaterThanOrEqual(0)
    }
  })

  it('CACHE_POLICY doğrudan da okunabilir (sabit sözlük)', () => {
    expect(CACHE_POLICY.daily.staleTime).toBeGreaterThan(0)
  })
})
