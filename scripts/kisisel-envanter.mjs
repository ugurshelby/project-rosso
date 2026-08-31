/**
 * Kişisel Rosso — kullanıcı envanteri (YALNIZ SELECT).
 *
 * Yazmaz. Silmez. Çıktı: kalacak / silinecek adayları.
 *
 *   node scripts/kisisel-envanter.mjs
 *
 * OWNER_EMAIL varsa o satır "kalacak" işaretlenir; yoksa en çok
 * play_events'i olan hesap önerilir (yine de silme bu betikte yok).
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
if (!url || !key) {
  console.error('NEXT_PUBLIC_SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY yok.')
  process.exit(1)
}

const ownerEmail = (env.OWNER_EMAIL || process.env.OWNER_EMAIL || '').trim().toLowerCase()
const supabase = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
})

function countByUser(rows, idCol = 'user_id') {
  const map = new Map()
  for (const r of rows ?? []) {
    const id = r[idCol]
    if (!id) continue
    map.set(id, (map.get(id) ?? 0) + 1)
  }
  return map
}

async function countExact(table, userId) {
  const { count, error } = await supabase
    .from(table)
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
  if (error) return { count: null, error: error.message }
  return { count: count ?? 0, error: null }
}

const { data: list, error: listError } = await supabase.auth.admin.listUsers({
  perPage: 1000,
})
if (listError) {
  console.error('auth.users okunamadı:', listError.message)
  process.exit(1)
}

const users = list?.users ?? []

const { data: profiles } = await supabase
  .from('social_profiles')
  .select('user_id, username, display_name, is_discoverable, onboarded_at, deleted_at')

const profileByUser = new Map((profiles ?? []).map((p) => [p.user_id, p]))

const { data: allowlist } = await supabase
  .from('spotify_allowlist_requests')
  .select('id, email, status, user_id, created_at')

const rows = []
for (const u of users) {
  const events = await countExact('play_events', u.id)
  const jobs = await countExact('export_jobs', u.id)
  const profile = profileByUser.get(u.id)
  rows.push({
    id: u.id,
    email: u.email ?? '(yok)',
    created_at: u.created_at,
    is_test: u.user_metadata?.is_test === true || (u.email ?? '').endsWith('@rosso-test.local'),
    username: profile?.username ?? null,
    display_name: profile?.display_name ?? null,
    is_discoverable: profile?.is_discoverable ?? null,
    onboarded_at: profile?.onboarded_at ?? null,
    deleted_at: profile?.deleted_at ?? null,
    play_events: events.count,
    play_events_error: events.error,
    export_jobs: jobs.count,
  })
}

rows.sort((a, b) => (b.play_events ?? 0) - (a.play_events ?? 0))

const suggested =
  (ownerEmail && rows.find((r) => r.email.toLowerCase() === ownerEmail)) ||
  rows.find((r) => (r.play_events ?? 0) > 0 && !r.is_test) ||
  rows[0]

console.log('--- Kişisel Rosso envanter (yazma yok) ---')
console.log('proje:', url)
console.log('auth.users:', users.length)
console.log('OWNER_EMAIL:', ownerEmail || '(tanımsız — en çok olay önerilir)')
console.log('')

for (const r of rows) {
  const keep =
    suggested && r.id === suggested.id ? 'KALACAK' : 'SİLİNECEK'
  console.log(
    `${keep}\t${r.email}\t@${r.username ?? '-'}\tevents=${r.play_events}\tzip=${r.export_jobs}\ttest=${r.is_test}\tid=${r.id}`,
  )
}

console.log('')
console.log('spotify_allowlist_requests:', (allowlist ?? []).length)
for (const a of allowlist ?? []) {
  console.log(`  ${a.status}\t${a.email ?? '-'}\tuser=${a.user_id ?? '-'}`)
}

const keepCount = suggested ? 1 : 0
console.log('')
console.log(`özet: kalacak ${keepCount} · silinecek ${Math.max(users.length - keepCount, 0)}`)
if (suggested && (suggested.play_events ?? 0) === 0) {
  console.log('UYARI: önerilen hesapta play_events=0 — yanlış hesap olabilir, SİLME.')
}
