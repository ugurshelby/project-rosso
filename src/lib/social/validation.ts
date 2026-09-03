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
  .regex(USERNAME_RE, 'Username must be 3–30 characters: letters, numbers, underscore.')

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, 'Enter a display name.')
  .max(60, 'Display name can be at most 60 characters.')

export const bioSchema = z
  .string()
  .trim()
  .max(300, 'Bio can be at most 300 characters.')

/**
 * Cinsiyet — SABİT küme (2026-07-13: serbest metin, eşleşme motorunun tam-string
 * karşılaştırmasıyla çelişiyordu — bkz. onboarding-wizard.tsx GENDER_OPTIONS).
 * Eşleşme filtresi yalnız 'male'/'female' üzerinden çalışır; non-binary/unspecified
 * kimlik olarak saklanır ama gender_pref eşleştirmesine dahil edilmez (0044 RPC'de
 * `sp.gender = ANY(v_pref)` — bu iki değer hiçbir zaman bir pref listesinde olmaz).
 */
export const GENDER_VALUES = ['female', 'male', 'non-binary', 'unspecified'] as const
export const genderSchema = z.enum(GENDER_VALUES, {
  message: 'Choose your gender.',
})

/** Cinsiyet tercihi çoklu — ASLA client'a geri serialize edilmez. */
export const genderPrefSchema = z
  .array(z.enum(['female', 'male', 'non-binary']))
  .max(3, 'Too many preferences selected.')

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
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose your date of birth.')
  .refine((v) => !Number.isNaN(new Date(v + 'T00:00:00Z').getTime()), {
    message: 'Enter a valid date of birth.',
  })
  .refine((v) => isAdult(v), {
    message: 'Rosso Social is only for people 18 and over.',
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
