/**
 * seed-generated-test-users.mjs — docs/test-users/ altındaki 30 sentetik profili
 * (6 model × 5 kişi) canlı DB'ye yazar. Gerçek kullanıcı akışına en yakın yol:
 * auth.users → social_profiles + interests + prompts → tracks (upsert) →
 * play_events → refresh_user_taste() RPC (weights/behavioral/genre/mainstream/
 * identity/top_strips zincirini tek çağrıda çalıştırır).
 *
 * Tüm kullanıcılar email @rosso-test.local + user_metadata.is_test=true ile
 * İŞARETLİ → scripts/seed-test-profiles.mjs --purge ile birlikte silinebilir.
 *
 * Kullanım:
 *   node scripts/seed-generated-test-users.mjs          → oluştur
 *   node scripts/seed-generated-test-users.mjs --purge   → yalnız bu betiğin eklediklerini sil
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const TEST_USERS_DIR = join(ROOT, 'docs', 'test-users')

const envRaw = readFileSync(join(ROOT, '.env.local'), 'utf8')
const env = {}
for (const line of envRaw.split('\n')) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim()
}

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } },
)

const TEST_DOMAIN = '@rosso-test.local'
const NOW = new Date().toISOString()
const CONSENT_TYPES = ['music_processing', 'taste_profile', 'gender_pref_matching']

function listProfileDirs() {
  const models = readdirSync(TEST_USERS_DIR).filter((d) => {
    const p = join(TEST_USERS_DIR, d)
    return statSync(p).isDirectory() && d !== 'LLM-profiles'
  })
  const dirs = []
  for (const model of models) {
    const users = readdirSync(join(TEST_USERS_DIR, model)).filter((u) =>
      statSync(join(TEST_USERS_DIR, model, u)).isDirectory(),
    )
    for (const user of users) {
      dirs.push({ model, user, dir: join(TEST_USERS_DIR, model, user) })
    }
  }
  return dirs
}

async function purge() {
  console.log('— Bu betiğin eklediği test profilleri siliniyor —')
  const dirs = listProfileDirs()
  const usernames = new Set()
  for (const { dir } of dirs) {
    const social = JSON.parse(readFileSync(join(dir, 'social.json'), 'utf8'))
    usernames.add(social.username)
  }
  const { data: list } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  const testUsers = (list?.users ?? []).filter(
    (u) => u.email?.endsWith(TEST_DOMAIN) && usernames.has(u.email.replace(TEST_DOMAIN, '')),
  )
  for (const u of testUsers) {
    await supabase.auth.admin.deleteUser(u.id) // CASCADE → bağlı satırlar gider
    console.log(`  silindi: ${u.email}`)
  }
  console.log(`Toplam ${testUsers.length} kullanıcı silindi.`)
}

const _trackCache = new Map()
async function ensureTrack(title, artists, genres) {
  const key = `${title}::${artists[0]}`.toLowerCase()
  if (_trackCache.has(key)) return _trackCache.get(key)

  const { data: found } = await supabase
    .from('tracks')
    .select('id')
    .eq('title', title)
    .contains('artists', [artists[0]])
    .maybeSingle()
  if (found) {
    _trackCache.set(key, found.id)
    return found.id
  }

  const { data: created, error } = await supabase
    .from('tracks')
    .insert({ title, artists, genres: genres?.length ? genres : null })
    .select('id')
    .single()
  if (error) throw new Error(`track (${title}): ${error.message}`)
  _trackCache.set(key, created.id)
  return created.id
}

async function seedOne({ model, user, dir }) {
  const social = JSON.parse(readFileSync(join(dir, 'social.json'), 'utf8'))
  const tracks = JSON.parse(readFileSync(join(dir, 'tracks.json'), 'utf8'))
  const playEvents = JSON.parse(readFileSync(join(dir, 'play_events.json'), 'utf8'))
  const tag = `${model}/${user} (${social.username})`
  const email = `${social.username}${TEST_DOMAIN}`

  // 1) auth user (işaretli)
  const { data: created, error: uErr } = await supabase.auth.admin.createUser({
    email,
    password: 'RossoTest!2026',
    email_confirm: true,
    user_metadata: { is_test: true, display_name: social.display_name, source_model: model },
  })
  if (uErr) throw new Error(`auth (${email}): ${uErr.message}`)
  const uid = created.user.id

  let result
  try {
    result = await seedRest(uid, email, social, tracks, playEvents)
  } catch (e) {
    // yarım kalan denemeyi geride bırakma: auth kullanıcısını geri al (CASCADE ile bağlı satırlar da gider)
    await supabase.auth.admin.deleteUser(uid)
    throw e
  }

  console.log(`  ✓ ${tag} — ${result.written} play_event yazıldı (${result.skipped} atlandı) — ${uid}`)
}

async function seedRest(uid, email, social, tracks, playEvents) {
  // 2) social_profiles
  const { error: spErr } = await supabase.from('social_profiles').insert({
    user_id: uid,
    username: social.username,
    display_name: social.display_name,
    bio: social.bio,
    birth_date: social.birth_date,
    gender: social.gender,
    gender_pref: social.gender_pref,
    is_discoverable: social.is_discoverable ?? true,
    onboarded_at: NOW,
    city: social.city ?? null,
    country: social.country ?? null,
    university: social.university ?? null,
    occupation: social.occupation ?? null,
  })
  if (spErr) throw new Error(`social_profiles (${email}): ${spErr.message}`)

  // 2b) ilgi alanları
  if (social.profile_interests?.length) {
    const { error: iErr } = await supabase
      .from('profile_interests')
      .insert(social.profile_interests.map((interest_key) => ({ user_id: uid, interest_key })))
    if (iErr) throw new Error(`interests (${email}): ${iErr.message}`)
  }

  // 2c) prompt'lar
  if (social.profile_prompts?.length) {
    const { error: prErr } = await supabase.from('profile_prompts').insert(
      social.profile_prompts.map((p, pos) => ({
        user_id: uid,
        prompt_key: p.prompt_key,
        answer: p.answer,
        track_id: null,
        position: pos,
      })),
    )
    if (prErr) throw new Error(`prompts (${email}): ${prErr.message}`)
  }

  // 2d) user_consents
  const { error: cErr } = await supabase
    .from('user_consents')
    .insert(CONSENT_TYPES.map((t) => ({ user_id: uid, consent_type: t, granted: true, granted_at: NOW })))
  if (cErr) throw new Error(`consents (${email}): ${cErr.message}`)

  // 3) tracks upsert + track_id haritası (merge_key = title|artist üzerinden değil,
  //    play_events.json'daki track_id zaten "title|artist" formatında geldiği için haritalıyoruz)
  const trackIdByKey = new Map()
  for (const t of tracks) {
    const dbId = await ensureTrack(t.title, t.artists, t.genres)
    const key = `${t.title.toLowerCase()}|${t.artists[0].toLowerCase()}`
    trackIdByKey.set(key, dbId)
  }

  // 4) play_events (track_id -> gerçek tracks.id)
  const rows = []
  let skipped = 0
  for (const pe of playEvents) {
    const dbTrackId = trackIdByKey.get(pe.track_id)
    if (!dbTrackId) { skipped++; continue }
    rows.push({
      played_at: pe.played_at,
      user_id: uid,
      track_id: dbTrackId,
      platform: pe.platform ?? 'spotify',
      source: 'spotify_export',
      ms_played: pe.ms_played,
      conn_country: pe.conn_country ?? null,
      reason_start: pe.reason_start ?? null,
      reason_end: pe.reason_end ?? null,
      shuffle: pe.shuffle ?? null,
      skipped: pe.skipped ?? false,
      offline: false,
      incognito_mode: false,
    })
  }
  // dedup: (user_id, played_at, track_id) unique index'i olduğu için parça parça yaz
  const CHUNK = 200
  for (let i = 0; i < rows.length; i += CHUNK) {
    const { error: peErr } = await supabase.from('play_events').insert(rows.slice(i, i + CHUNK))
    if (peErr) throw new Error(`play_events (${email}): ${peErr.message}`)
  }

  // 5) taste zincirini tek RPC ile çalıştır (weights→behavioral→genre→mainstream→identity→strips)
  const { error: rErr } = await supabase.rpc('refresh_user_taste', { p_user_id: uid })
  if (rErr) throw new Error(`refresh_user_taste (${email}): ${rErr.message}`)

  return { written: rows.length, skipped }
}

async function main() {
  if (process.argv.includes('--purge')) { await purge(); return }
  let dirs = listProfileDirs()
  const onlyIdx = process.argv.indexOf('--only')
  if (onlyIdx !== -1) {
    const uname = process.argv[onlyIdx + 1]
    dirs = dirs.filter((d) => {
      const social = JSON.parse(readFileSync(join(d.dir, 'social.json'), 'utf8'))
      return social.username === uname
    })
  }
  console.log(`— ${dirs.length} sentetik test profili oluşturuluyor —`)
  let ok = 0
  let fail = 0
  for (const d of dirs) {
    try {
      await seedOne(d)
      ok++
    } catch (e) {
      fail++
      console.error(`  ✗ ${d.model}/${d.user}: ${e.message}`)
    }
  }
  console.log(`\nBitti. Başarılı: ${ok}, başarısız: ${fail}.`)
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1) })
