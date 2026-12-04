'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createServiceClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'
import { verifyAndSaveByocCredentials, deleteByocCredentials } from '@/lib/spotify/byoc'
import { DavetEpostaSemasi, MAX_DAVET, davetleriListele, sahipMi } from './davet'

/**
 * Sahibin arkadaş daveti ve kurulum aksiyonları.
 *
 * Tüm aksiyonlar `requireAuth()` + `sahipMi(user.email)` ile korunur.
 * İstemciye hiçbir zaman Client Secret veya servis anahtarı dönmez.
 */

export type DavetSonuc =
  | { ok: true }
  | { ok: false; kod: 'forbidden' | 'invalid' | 'exists' | 'limit' | 'failed' }

export type ArkadasKurSonuc =
  | { ok: true; hesapOlusturuldu: boolean; byocKaydedildi: boolean }
  | {
      ok: false
      kod:
        | 'forbidden'
        | 'invalid'
        | 'exists'
        | 'limit'
        | 'weak_password'
        | 'account_exists'
        | 'account_missing'
        | 'gecersiz_bicim'
        | 'spotify_reddetti'
        | 'ag_hatasi'
        | 'db_hatasi'
        | 'failed'
    }

const ArkadasKurSemasi = z.object({
  email: DavetEpostaSemasi,
  displayName: z.string().trim().max(80).optional(),
  password: z.string().max(128).optional(),
  spotifyMode: z.enum(['shared', 'byoc']).default('shared'),
  clientId: z.string().trim().max(128).optional(),
  clientSecret: z.string().trim().max(128).optional(),
})

const ArkadasHesapSemasi = z.object({
  email: DavetEpostaSemasi,
  displayName: z.string().trim().max(80).optional(),
  password: z.string().min(8).max(128),
})

const ArkadasSpotifySemasi = z.object({
  email: DavetEpostaSemasi,
  clientId: z.string().trim().min(1).max(128),
  clientSecret: z.string().trim().min(1).max(128),
})

async function findAuthUserIdByEmail(email: string): Promise<string | null> {
  const supabase = await createServiceClient()
  const { data, error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 })
  if (error || !data?.users) return null
  const found = data.users.find((u) => (u.email ?? '').trim().toLowerCase() === email)
  return found?.id ?? null
}

async function ensureSpotifyAllowlistApproved(userId: string, email: string): Promise<void> {
  const supabase = await createServiceClient()
  const { error } = await supabase
    .from('spotify_allowlist_requests')
    .upsert(
      {
        user_id: userId,
        spotify_email: email,
        status: 'approved',
        approved_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    )
  if (error) {
    void systemLog({
      operation: 'arkadas_allowlist_upsert',
      userId,
      severity: 'warn',
      errorMessage: error.message,
    })
  }
}

export async function davetEkle(eposta: string): Promise<DavetSonuc> {
  const user = await requireAuth()
  if (!(await sahipMi(user.email))) return { ok: false, kod: 'forbidden' }

  const parsed = DavetEpostaSemasi.safeParse(eposta)
  if (!parsed.success) return { ok: false, kod: 'invalid' }

  const liste = await davetleriListele()
  if (liste.some((s) => s.email === parsed.data)) return { ok: false, kod: 'exists' }
  if (liste.filter((s) => !s.sahip).length >= MAX_DAVET) return { ok: false, kod: 'limit' }

  const supabase = await createServiceClient()
  const { error } = await supabase
    .from('izinli_eposta')
    .insert({ email: parsed.data, sahip: false, ekleyen: user.id })
  if (error) {
    void systemLog({ operation: 'davet_ekle', userId: user.id, severity: 'warn', errorMessage: error.message })
    return { ok: false, kod: 'failed' }
  }
  revalidatePath('/settings')
  return { ok: true }
}

/**
 * Tek adımda arkadaş ekler:
 * 1) `izinli_eposta` listesine alır
 * 2) Şifre verildiyse Supabase Auth hesabını e-posta onaylı şekilde anında açar
 * 3) Özel Spotify Client ID & Secret verildiyse doğrular ve şifreli olarak kaydeder
 */
export async function arkadasKur(rawInput: z.input<typeof ArkadasKurSemasi>): Promise<ArkadasKurSonuc> {
  const user = await requireAuth()
  if (!(await sahipMi(user.email))) return { ok: false, kod: 'forbidden' }

  const parsed = ArkadasKurSemasi.safeParse(rawInput)
  if (!parsed.success) return { ok: false, kod: 'invalid' }

  const { email, displayName, password, spotifyMode, clientId, clientSecret } = parsed.data
  const wantsPassword = Boolean(password && password.length > 0)
  if (wantsPassword && (password?.length ?? 0) < 8) {
    return { ok: false, kod: 'weak_password' }
  }

  const wantsByoc = spotifyMode === 'byoc'
  if (wantsByoc && (!clientId || !clientSecret)) {
    return { ok: false, kod: 'gecersiz_bicim' }
  }
  if (wantsByoc && !wantsPassword) {
    // BYOC satırı bir user_id ister — hesap yoksa şifre ile birlikte açılmalı.
    const existingId = await findAuthUserIdByEmail(email)
    if (!existingId) return { ok: false, kod: 'account_missing' }
  }

  const liste = await davetleriListele()
  const alreadyInvited = liste.some((s) => s.email === email)
  if (!alreadyInvited) {
    if (liste.filter((s) => !s.sahip).length >= MAX_DAVET) return { ok: false, kod: 'limit' }
    const supabase = await createServiceClient()
    const { error: invErr } = await supabase
      .from('izinli_eposta')
      .insert({ email, sahip: false, ekleyen: user.id })
    if (invErr) {
      void systemLog({ operation: 'arkadas_kur_davet', userId: user.id, severity: 'warn', errorMessage: invErr.message })
      return { ok: false, kod: 'failed' }
    }
  } else if (!wantsPassword && !wantsByoc) {
    return { ok: false, kod: 'exists' }
  }

  let targetUserId = await findAuthUserIdByEmail(email)
  let hesapOlusturuldu = false

  if (wantsPassword && password) {
    if (!targetUserId) {
      const supabase = await createServiceClient()
      const cleanName = displayName && displayName.length > 0 ? displayName : email.split('@')[0]
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { display_name: cleanName },
      })
      if (createErr || !created?.user) {
        void systemLog({
          operation: 'arkadas_kur_hesap',
          userId: user.id,
          severity: 'warn',
          errorMessage: createErr?.message ?? 'createUser returned empty user',
        })
        return { ok: false, kod: 'failed' }
      }
      targetUserId = created.user.id
      hesapOlusturuldu = true
      await ensureSpotifyAllowlistApproved(targetUserId, email)
    }
  }

  let byocKaydedildi = false
  if (wantsByoc && clientId && clientSecret) {
    if (!targetUserId) return { ok: false, kod: 'account_missing' }
    const byocRes = await verifyAndSaveByocCredentials(targetUserId, clientId, clientSecret)
    if (!byocRes.ok) {
      return { ok: false, kod: byocRes.kod }
    }
    byocKaydedildi = true
    await ensureSpotifyAllowlistApproved(targetUserId, email)
  }

  revalidatePath('/settings')
  return { ok: true, hesapOlusturuldu, byocKaydedildi }
}

/** Davetli olup henüz kayıt olmamış arkadaş için hesap oluşturur. */
export async function arkadasHesapOlustur(
  rawInput: z.input<typeof ArkadasHesapSemasi>,
): Promise<ArkadasKurSonuc> {
  const user = await requireAuth()
  if (!(await sahipMi(user.email))) return { ok: false, kod: 'forbidden' }

  const parsed = ArkadasHesapSemasi.safeParse(rawInput)
  if (!parsed.success) {
    const passIssue = parsed.error.issues.some((i) => i.path.includes('password'))
    return { ok: false, kod: passIssue ? 'weak_password' : 'invalid' }
  }

  const { email, displayName, password } = parsed.data
  const liste = await davetleriListele()
  const allowed = liste.some((s) => !s.sahip && s.email === email)
  if (!allowed) return { ok: false, kod: 'forbidden' }

  const existingId = await findAuthUserIdByEmail(email)
  if (existingId) return { ok: false, kod: 'account_exists' }

  const supabase = await createServiceClient()
  const cleanName = displayName && displayName.length > 0 ? displayName : email.split('@')[0]
  const { data: created, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: cleanName },
  })
  if (error || !created?.user) {
    void systemLog({
      operation: 'arkadas_hesap_olustur',
      userId: user.id,
      severity: 'warn',
      errorMessage: error?.message ?? 'createUser failed',
    })
    return { ok: false, kod: 'failed' }
  }

  await ensureSpotifyAllowlistApproved(created.user.id, email)
  revalidatePath('/settings')
  return { ok: true, hesapOlusturuldu: true, byocKaydedildi: false }
}

/** Davetli arkadaşın hesabına özel Spotify Client ID & Secret doğrular ve şifreli kaydeder. */
export async function arkadasSpotifyAyarla(
  rawInput: z.input<typeof ArkadasSpotifySemasi>,
): Promise<ArkadasKurSonuc> {
  const user = await requireAuth()
  if (!(await sahipMi(user.email))) return { ok: false, kod: 'forbidden' }

  const parsed = ArkadasSpotifySemasi.safeParse(rawInput)
  if (!parsed.success) return { ok: false, kod: 'gecersiz_bicim' }

  const { email, clientId, clientSecret } = parsed.data
  const liste = await davetleriListele()
  const allowed = liste.some((s) => !s.sahip && s.email === email)
  if (!allowed) return { ok: false, kod: 'forbidden' }

  const targetUserId = await findAuthUserIdByEmail(email)
  if (!targetUserId) return { ok: false, kod: 'account_missing' }

  const sonuc = await verifyAndSaveByocCredentials(targetUserId, clientId, clientSecret)
  if (!sonuc.ok) return { ok: false, kod: sonuc.kod }

  await ensureSpotifyAllowlistApproved(targetUserId, email)
  revalidatePath('/settings')
  return { ok: true, hesapOlusturuldu: false, byocKaydedildi: true }
}

/** Davetli arkadaşın özel Spotify BYOC kaydını temizler (ortak dev app'e döner). */
export async function arkadasSpotifySil(eposta: string): Promise<DavetSonuc> {
  const user = await requireAuth()
  if (!(await sahipMi(user.email))) return { ok: false, kod: 'forbidden' }

  const parsed = DavetEpostaSemasi.safeParse(eposta)
  if (!parsed.success) return { ok: false, kod: 'invalid' }

  const liste = await davetleriListele()
  const allowed = liste.some((s) => !s.sahip && s.email === parsed.data)
  if (!allowed) return { ok: false, kod: 'forbidden' }

  const targetUserId = await findAuthUserIdByEmail(parsed.data)
  if (!targetUserId) return { ok: false, kod: 'failed' }

  await deleteByocCredentials(targetUserId)
  revalidatePath('/settings')
  return { ok: true }
}

export async function davetKaldir(eposta: string): Promise<DavetSonuc> {
  const user = await requireAuth()
  if (!(await sahipMi(user.email))) return { ok: false, kod: 'forbidden' }

  const parsed = DavetEpostaSemasi.safeParse(eposta)
  if (!parsed.success) return { ok: false, kod: 'invalid' }

  const supabase = await createServiceClient()
  // Sahip satırı asla silinmez (sahip=false süzgeci).
  const { error } = await supabase
    .from('izinli_eposta')
    .delete()
    .eq('email', parsed.data)
    .eq('sahip', false)
  if (error) {
    void systemLog({ operation: 'davet_kaldir', userId: user.id, severity: 'warn', errorMessage: error.message })
    return { ok: false, kod: 'failed' }
  }
  revalidatePath('/settings')
  return { ok: true }
}
