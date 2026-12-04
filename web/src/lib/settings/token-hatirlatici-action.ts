'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { sahipMi } from '@/lib/auth/davet'
import { createServiceClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'

export interface TokenHatirlaticiSatiri {
  anahtar: string
  baslik: string
  yer: string
  son_gecerlilik_tarihi: string | null
  uyari_gun: number
}

const GuncelleSemasi = z.object({
  anahtar: z.string().trim().min(1).max(64).regex(/^[a-z0-9_]+$/),
  sonGecerlilikTarihi: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  uyariGun: z.number().int().min(1).max(90),
})

export type HatirlaticiSonuc =
  | { ok: true }
  | { ok: false; kod: 'forbidden' | 'invalid' | 'failed' }

export async function tokenHatirlaticilariListele(): Promise<TokenHatirlaticiSatiri[]> {
  const supabase = await createServiceClient()
  const { data, error } = await supabase
    .from('token_hatirlaticilar' as never)
    .select('anahtar, baslik, yer, son_gecerlilik_tarihi, uyari_gun')
    .order('anahtar', { ascending: true })

  if (error) {
    void systemLog({
      operation: 'token_hatirlatici_listele',
      severity: 'warn',
      errorMessage: error.message,
    })
    return []
  }
  return (data ?? []) as unknown as TokenHatirlaticiSatiri[]
}

export async function tokenHatirlaticiGuncelle(
  rawInput: z.input<typeof GuncelleSemasi>,
): Promise<HatirlaticiSonuc> {
  const user = await requireAuth()
  if (!(await sahipMi(user.email))) return { ok: false, kod: 'forbidden' }

  const parsed = GuncelleSemasi.safeParse(rawInput)
  if (!parsed.success) return { ok: false, kod: 'invalid' }

  const supabase = await createServiceClient()
  const { error } = await supabase
    .from('token_hatirlaticilar' as never)
    .update({
      son_gecerlilik_tarihi: parsed.data.sonGecerlilikTarihi,
      uyari_gun: parsed.data.uyariGun,
      guncellendi: new Date().toISOString(),
    } as never)
    .eq('anahtar', parsed.data.anahtar)

  if (error) {
    void systemLog({
      operation: 'token_hatirlatici_guncelle',
      userId: user.id,
      severity: 'warn',
      errorMessage: error.message,
    })
    return { ok: false, kod: 'failed' }
  }

  revalidatePath('/settings')
  return { ok: true }
}

export async function testHatirlatmaGonder(): Promise<HatirlaticiSonuc> {
  const user = await requireAuth()
  if (!(await sahipMi(user.email))) return { ok: false, kod: 'forbidden' }

  const supabase = await createServiceClient()
  const { error } = await supabase.rpc('saglik_kontrolu' as never, { p_test: 'token' } as never)
  if (error) {
    void systemLog({
      operation: 'token_hatirlatici_test',
      userId: user.id,
      severity: 'warn',
      errorMessage: error.message,
    })
    return { ok: false, kod: 'failed' }
  }

  return { ok: true }
}
