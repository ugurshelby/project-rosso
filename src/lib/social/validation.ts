import { z } from 'zod'

/**
 * Onboarding (kayıt sonrası profil kurulumu) doğrulama şemaları.
 * DB CHECK'leriyle birebir tutarlı:
 *   - username: ^[a-zA-Z0-9_]{3,30}$  (0042 username_format)
 *   - bio: <= 300  (0042 CHECK)
 *   - birth_date: 18+  (0042 adult_only)
 */

export const USERNAME_RE = /^[a-zA-Z0-9_]{3,30}$/

export const usernameSchema = z
  .string()
  .trim()
  .regex(USERNAME_RE, 'Kullanıcı adı 3-30 karakter olmalı: harf, rakam, alt çizgi.')

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, 'Görünen bir ad gir.')
  .max(60, 'Görünen ad en fazla 60 karakter olabilir.')

export const bioSchema = z
  .string()
  .trim()
  .max(300, 'Bio en fazla 300 karakter olabilir.')

/**
 * Cinsiyet — SABİT küme (2026-07-13: serbest metin, eşleşme motorunun tam-string
 * karşılaştırmasıyla çelişiyordu — bkz. onboarding-wizard.tsx GENDER_OPTIONS).
 * Eşleşme filtresi yalnız 'male'/'female' üzerinden çalışır; non-binary/unspecified
 * kimlik olarak saklanır ama gender_pref eşleştirmesine dahil edilmez (0044 RPC'de
 * `sp.gender = ANY(v_pref)` — bu iki değer hiçbir zaman bir pref listesinde olmaz).
 */
export const GENDER_VALUES = ['female', 'male', 'non-binary', 'unspecified'] as const
export const genderSchema = z.enum(GENDER_VALUES, {
  message: 'Cinsiyetini seç.',
})

/** Cinsiyet tercihi çoklu — ASLA client'a geri serialize edilmez. */
export const genderPrefSchema = z
  .array(z.enum(['female', 'male', 'non-binary']))
  .max(3, 'Çok fazla tercih seçildi.')

/**
 * Doğum tarihini kontrol eder: geçerli tarih + 18+.
 * DB adult_only CHECK ile birebir (CURRENT_DATE - 18 yıl).
 */
export function isAdult(birthDate: string, now: Date = new Date()): boolean {
  const d = new Date(birthDate + 'T00:00:00Z')
  if (Number.isNaN(d.getTime())) return false
  // 18. yaş gününü doldurmuş mu?
  const eighteenth = new Date(
    Date.UTC(d.getUTCFullYear() + 18, d.getUTCMonth(), d.getUTCDate()),
  )
  const today = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  )
  return eighteenth.getTime() <= today.getTime()
}

export const birthDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Doğum tarihini gün/ay/yıl olarak seç.')
  .refine((v) => !Number.isNaN(new Date(v + 'T00:00:00Z').getTime()), {
    message: 'Geçerli bir doğum tarihi gir.',
  })
  .refine((v) => isAdult(v), {
    message: 'Rosso Social yalnızca 18 yaş ve üzeri içindir.',
  })

/** Granular rıza — üç ayrı alan (Modül 4.3). Zorunlu olanlar işaretlenmeli. */
export const consentSchema = z.object({
  music_processing: z.boolean(),
  taste_profile: z.boolean(),
  gender_pref_matching: z.boolean(),
})

export type ConsentInput = z.infer<typeof consentSchema>

export const onboardingSchema = z.object({
  username: usernameSchema,
  displayName: displayNameSchema,
  bio: bioSchema.optional().default(''),
  gender: genderSchema,
  genderPref: genderPrefSchema.default([]),
  birthDate: birthDateSchema,
  isDiscoverable: z.boolean().default(true),
  consents: consentSchema,
})

export type OnboardingInput = z.infer<typeof onboardingSchema>

export const CONSENT_TYPES = [
  'music_processing',
  'taste_profile',
  'gender_pref_matching',
] as const

export type ConsentType = (typeof CONSENT_TYPES)[number]
