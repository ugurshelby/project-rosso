/**
 * Merkezî önbellek politikası — tip bazlı süreler.
 *
 * 🔴 NEDEN VAR (2026-08-07 mühendislik denetimi, **M4**):
 *    `staleTime` 5 farklı yerde elle yazılmıştı (30sn · 60sn · 2dk · 5dk ·
 *    10dk) ve `gcTime` TEK değerdi (24 saat). Efendim'in kararladığı tip
 *    bazlı süreler bu yapıya oturmuyordu: 30 günlük recap önbelleği 24
 *    saatte çöpe giderdi.
 *
 * **Kural:** Sorgularda elle `staleTime` yazımı YASAK — buradan alınır.
 *
 * Efendim'in kararı (mobil-design.md §10.2):
 *   | Tip                        | Süre     | Gerekçe                  |
 *   |----------------------------|----------|--------------------------|
 *   | Recap · Journey · geçmiş   | 30 gün   | donmuş veri, değişmez    |
 *   | Paketler (stats/period/…)  | 24 saat  | cron günlük üretir       |
 *   | Playlist kütüphanesi       | 24 saat  |                          |
 *   | Social (slot/istek)        | 1 saat   | günlük değişir           |
 *   | Mesajlar                   | 7 gün    | 9.3 kararı               |
 */

const DAKIKA = 60 * 1000
const SAAT = 60 * DAKIKA
const GUN = 24 * SAAT

export type CacheTier =
  /** Donmuş veri: geçmiş recap, journey yılı, kapanmış dönem. */
  | 'frozen'
  /** Cron'un günlük ürettiği paketler. */
  | 'daily'
  /** Kullanıcının kendi kütüphanesi — kendi eylemiyle değişir. */
  | 'library'
  /** Günlük yenilenen sosyal veri: slot, istek, öneri. */
  | 'social'
  /** Mesaj geçmişi — offline okunabilmeli (§10.1 istisnası). */
  | 'messages'
  /** Anlık durum: oturum, faz, bağlantı. Önbelleğe güvenilmez. */
  | 'live'

interface TierPolicy {
  /** Ne kadar süre "taze" sayılır — bu süre içinde ağa çıkılmaz. */
  staleTime: number
  /** Bellekten/diskten ne zaman atılır. `staleTime`'dan BÜYÜK olmalı. */
  gcTime: number
}

export const CACHE_POLICY: Record<CacheTier, TierPolicy> = {
  frozen: { staleTime: 30 * GUN, gcTime: 30 * GUN },
  daily: { staleTime: 12 * SAAT, gcTime: 24 * SAAT },
  library: { staleTime: 6 * SAAT, gcTime: 24 * SAAT },
  social: { staleTime: 30 * DAKIKA, gcTime: 1 * SAAT },
  messages: { staleTime: 2 * DAKIKA, gcTime: 7 * GUN },
  live: { staleTime: 0, gcTime: 5 * DAKIKA },
}

/**
 * React Query seçeneklerini üretir.
 *
 * ⚠ `staleTime` < `gcTime` olmalı: veri "bayat" sayıldıktan sonra da bir süre
 *    bellekte kalmalı ki offline'da gösterilebilsin. Aksi hâlde bayatlayan
 *    veri anında silinir ve çevrimdışı kullanıcı boş ekran görür.
 */
export function cacheFor(tier: CacheTier): TierPolicy {
  return CACHE_POLICY[tier]
}

/**
 * Kalıcı (diske yazılan) önbellek için en uzun ömür.
 * `gcTime`'ların en büyüğü — daha kısa olursa 30 günlük recap diske hiç
 * yazılmaz, yazılsa bile erken silinir.
 */
export const PERSIST_MAX_AGE_MS = 30 * GUN
