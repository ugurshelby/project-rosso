/**
 * Kişisel Rosso — yabancı hesapları KALICI siler.
 *
 * Geri alınamaz. Üç kapı birden şart:
 *   1. Dry-run (varsayılan) — CONFIRM=SİL yoksa yazmaz
 *   2. OWNER_EMAIL ortamda ve listedeki bir hesapla eşleşir
 *   3. O hesabın play_events sayısı > 0
 *
 *   node scripts/kisisel-temizlik.mjs
 *   node scripts/kisisel-temizlik.mjs --sil
 *     (ayrıca env CONFIRM=SİL)
 */
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const envRaw = readFileSync(join(ROOT, '.env.local'), 'utf8')
const env = {}
for (const line of envRaw.split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
}

const url = env.NEXT_PUBLIC_SUPABASE_URL
const key = env.SUPABASE_SERVICE_ROLE_KEY
const ownerEmail = (env.OWNER_EMAIL || process.env.OWNER_EMAIL || '')
  .trim()
  .toLowerCase()
const confirm = (process.env.CONFIRM ?? '').trim()
const doDelete = process.argv.includes('--sil') && confirm === 'SİL'
const PHOTO_BUCKET = 'profile-photos'

if (!url || !key) {
  console.error('NEXT_PUBLIC_SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY yok.')
  process.exit(1)
}
if (!ownerEmail) {
  console.error('OWNER_EMAIL yok — yanlış hesabı silmemek için duruyorum.')
  process.exit(1)
}

const supabase = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function eventCount(userId) {
  const { count, error } = await supabase
    .from('play_events')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
  if (error) throw new Error(error.message)
  return count ?? 0
}

async function deleteStorageFolder(userId) {
  const { data: files } = await supabase.storage.from(PHOTO_BUCKET).list(userId)
  if (!files?.length) return 0
  const paths = files.map((f) => `${userId}/${f.name}`).filter(Boolean)
  if (!paths.length) return 0
  await supabase.storage.from(PHOTO_BUCKET).remove(paths)
  return paths.length
}

const { data: list, error: listError } = await supabase.auth.admin.listUsers({
  perPage: 1000,
})
if (listError) {
  console.error('auth.users okunamadı:', listError.message)
  process.exit(1)
}

const users = list?.users ?? []
const owner = users.find((u) => (u.email ?? '').trim().toLowerCase() === ownerEmail)
if (!owner) {
  console.error(`OWNER_EMAIL=${ownerEmail} auth.users içinde yok. SİLME.`)
  process.exit(1)
}

const ownerEvents = await eventCount(owner.id)
if (ownerEvents <= 0) {
  console.error('Sahip hesabında play_events=0 — yanlış hesap olabilir. SİLME.')
  process.exit(1)
}

const victims = users.filter((u) => u.id !== owner.id)

console.log('--- Kişisel temizlik ---')
console.log('mod:', doDelete ? 'SİLME' : 'dry-run')
console.log(`kalacak: ${owner.email} events=${ownerEvents} id=${owner.id}`)
console.log(`silinecek: ${victims.length} hesap`)
for (const v of victims) {
  console.log(`  ${v.email ?? '(yok)'}  ${v.id}`)
}

if (!doDelete) {
  console.log('')
  console.log('Yazma yok. Silmek için: CONFIRM=SİL node scripts/kisisel-temizlik.mjs --sil')
  process.exit(0)
}

let purged = 0
let failed = 0
let photos = 0
for (const v of victims) {
  try {
    photos += await deleteStorageFolder(v.id)
    const { error } = await supabase.auth.admin.deleteUser(v.id)
    if (error) throw error
    purged += 1
    console.log(`silindi ${v.email}`)
  } catch (err) {
    failed += 1
    console.error(`HATA ${v.email}:`, err instanceof Error ? err.message : err)
  }
}

const victimIds = victims.map((v) => v.id)
if (victimIds.length) {
  await supabase.from('system_logs').delete().in('user_id', victimIds)
  await supabase.from('spotify_allowlist_requests').delete().in('user_id', victimIds)
}

const { data: after } = await supabase.auth.admin.listUsers({ perPage: 1000 })
const remaining = after?.users ?? []
console.log('')
console.log(`sonuç: silinen=${purged} hata=${failed} foto=${photos} kalan_users=${remaining.length}`)
if (remaining.length !== 1 || remaining[0]?.id !== owner.id) {
  console.error('DOĞRULAMA BAŞARISIZ: auth.users 1 sahip satırı değil.')
  process.exit(1)
}
const afterEvents = await eventCount(owner.id)
if (afterEvents !== ownerEvents) {
  console.error(`DOĞRULAMA: sahip play_events ${ownerEvents} → ${afterEvents}`)
  process.exit(1)
}
console.log('doğrulama: 1 kullanıcı, play_events aynı.')
