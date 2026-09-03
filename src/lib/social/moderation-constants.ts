// Moderasyon sabitleri — 'use server' DEĞİL (client component'ler import edebilir).
//
// KRİTİK (2026-07-09): Bu sabitler önce moderation-actions.ts ('use server')
// içindeydi. Next.js 'use server' modülünden yalnız async fonksiyon export
// edilmesine izin verir; sabit export'lar client'a geçince runtime'da bozulur
// (REPORT_CATEGORIES client'ta undefined → .map patlar → /messages/[id] çöker).
// Bu yüzden sabitler ayrı, direktifsiz bir modülde durur.

/** Rapor yüzeyleri — DB report_target p_type ile birebir. */
export const REPORT_TARGET_TYPES = ['profile', 'comment', 'message'] as const
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number]

/** Kullanıcıya gösterilen rapor kategorileri (değer + Türkçe etiket). */
export const REPORT_CATEGORIES = [
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Harassment' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'fake_profile', label: 'Fake profile' },
  { value: 'other', label: 'Other' },
] as const
