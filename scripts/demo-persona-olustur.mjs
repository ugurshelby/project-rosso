#!/usr/bin/env node
/**
 * Demo persona hesabını oluşturur/doğrular (idempotent) — "hayali önizleme".
 *
 * Plan: docs/plans/yeni-kullanici-deneyimi-quick-start.md §12.
 *
 *   node scripts/demo-persona-olustur.mjs
 *
 * Yapar:
 *   1. `demo@rosso-demo.local` kullanıcısını service-role ile oluşturur
 *      (`is_test` + `is_demo` işaretli; e-posta onaylı; giriş YAPILAMAZ — şifre rastgele
 *      ve atılır). Varsa yenisini açmaz.
 *   2. `demo_personalar`'a 'varsayilan' koduyla kaydeder.
 *
 * Sonra veriyi üret:  select public.demo_dinleme_uret(public.demo_kullanici_id());
 *
 * ⚠ SERVICE_ROLE anahtarı yalnız yerel ortamdan (`.env.local`) okunur ve ASLA
 *   yazdırılmaz. Kullanıcı sosyal profile SAHİP OLMAZ → keşif/eşleşme/aramada görünmez.
 */
import { readFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const KOD = 'varsayilan'
const EPOSTA = 'demo@rosso-demo.local'

function envOku() {
  const yol = new URL('../.env.local', import.meta.url)
  const cikti = {}
  for (const satir of readFileSync(yol, 'utf8').split(/\r?\n/)) {
    const m = satir.match(/^([A-Z0-9_]+)=(.*)$/)
    if (m) cikti[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return cikti
}

const env = envOku()
const url = env.NEXT_PUBLIC_SUPABASE_URL
const anahtar = env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !anahtar) {
  console.error('NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY .env.local içinde bulunamadı.')
  process.exit(1)
}

const supabase = createClient(url, anahtar, { auth: { persistSession: false, autoRefreshToken: false } })

async function kullaniciBul() {
  // listUsers sayfalı; küçük projede ilk sayfalar yeter, e-posta ile süz.
  for (let sayfa = 1; sayfa <= 20; sayfa++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page: sayfa, perPage: 200 })
    if (error) throw error
    const bulunan = data.users.find((u) => u.email?.toLowerCase() === EPOSTA)
    if (bulunan) return bulunan
    if (data.users.length < 200) break
  }
  return null
}

let kullanici = await kullaniciBul()
if (!kullanici) {
  const { data, error } = await supabase.auth.admin.createUser({
    email: EPOSTA,
    password: randomBytes(32).toString('base64url'),
    email_confirm: true,
    user_metadata: { is_test: true, is_demo: true, display_name: 'Demo Listener' },
  })
  if (error) throw error
  kullanici = data.user
  console.log('Demo kullanıcı oluşturuldu.')
} else {
  console.log('Demo kullanıcı zaten var.')
}

const { error: kayitHatasi } = await supabase
  .from('demo_personalar')
  .upsert({ kod: KOD, user_id: kullanici.id, aciklama: 'Varsayılan önizleme dinleyicisi (sentetik).' }, { onConflict: 'kod' })
if (kayitHatasi) throw kayitHatasi

console.log(`demo_personalar('${KOD}') hazır. user_id: ${kullanici.id}`)
