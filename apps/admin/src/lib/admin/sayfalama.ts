/**
 * Sayfalama ve arama — saf mantık (FAZ ADMIN-V2, 2026-08-13).
 *
 * Sayfa bileşenlerinden AYRI tutuluyor: `page.tsx` bir server component
 * ve `async`; içindeki hesapları test etmek için Supabase'i, Next'i ve
 * React'i taklit etmek gerekirdi. Sınır koşulları (sayfa 0, aralık dışı,
 * boş sonuç) burada doğrudan sınanıyor.
 */

export interface SayfaPenceresi {
  /** 1 tabanlı, aralığa sabitlenmiş sayfa numarası. */
  page: number
  totalPages: number
  /** Dilimleme başlangıcı (0 tabanlı). */
  from: number
  /** Dilimleme bitişi (hariç). */
  to: number
}

/**
 * Ham `?page=` değerinden güvenli bir pencere üretir.
 *
 * ⚠ Aralık dışı sayfa BOŞ EKRAN göstermez, son sayfaya sabitlenir:
 * kullanıcı `?page=999` yazdığında ya da kayıt silindikten sonra eski
 * bir bağlantıya döndüğünde "hiçbir şey yok" demek yanıltıcıdır.
 */
export function sayfaPenceresi(
  rawPage: string | undefined,
  totalItems: number,
  pageSize: number,
): SayfaPenceresi {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const parsed = Number.parseInt(rawPage ?? '1', 10)
  // NaN, 0, negatif → 1
  const requested = Number.isFinite(parsed) && parsed > 0 ? parsed : 1
  const page = Math.min(requested, totalPages)
  const from = (page - 1) * pageSize

  return { page, totalPages, from, to: from + pageSize }
}

/**
 * Arama terimini normalleştirir.
 *
 * Kırpma + küçültme + uzunluk sınırı. Sınır bilinçli: aşırı uzun bir
 * terim hem sorguyu kirletir hem de başlıkta gösterildiğinde düzeni
 * bozar.
 */
export function aramaTerimi(raw: string | undefined, maxLength = 120): string {
  return (raw ?? '').trim().toLowerCase().slice(0, maxLength)
}

/**
 * Kullanıcıyı arama terimiyle eşleştirir (e-posta veya ID).
 *
 * ⚠ Terim zaten küçültülmüş varsayılır (`aramaTerimi`'nden geçmiş).
 * Boş terim HER kaydı eşleştirir — "arama yok" demektir, "sonuç yok" değil.
 */
export function kullaniciEslesiyorMu(
  user: { email?: string | null; id: string },
  term: string,
): boolean {
  if (!term) return true
  return (
    (user.email ?? '').toLowerCase().includes(term) ||
    user.id.toLowerCase().includes(term)
  )
}
