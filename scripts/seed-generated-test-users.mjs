/**
 * seed-generated-test-users.mjs — test-fixtures/{erkek,kadin}/ altındaki 30
 * sentetik profili canlı DB'ye yazar. Gerçek kullanıcı akışına en yakın yol:
 * auth.users → social_profiles + interests + prompts → tracks (upsert) →
 * play_events → PLAYLIST'ler (FAZ TEST-PLAYLIST) → refresh_user_taste() RPC
 * (weights/behavioral/genre/mainstream/identity/top_strips zincirini tek çağrıda).
 *
 * Tüm kullanıcılar email @rosso-test.local + user_metadata.is_test=true ile
 * İŞARETLİ → --purge ile yalnız bunlar silinebilir.
 *
 * ⚠ 2026-07-26 (§1.5 ölçüldü): Betik eskiden `docs/test-users/` diye VAR OLMAYAN
 * bir dizinden okuyordu — gerçek fixture'lar `test-fixtures/{erkek,kadin}/{isim}/`
 * altında (30 profil × social+tracks+play_events). Yol düzeltildi; playlist
 * üretimi eklendi (`scripts/lib/build-test-playlists.mjs`).
 *
 * Kullanım:
 *   node scripts/seed-generated-test-users.mjs          → oluştur
 *   node scripts/seed-generated-test-users.mjs --purge   → yalnız bu betiğin eklediklerini sil
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { buildProfilePlaylists } from './lib/build-test-playlists.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const TEST_USERS_DIR = join(ROOT, 'test-fixtures')
// Gerçek profiller yalnız bu iki cinsiyet-klasörünün altında; LLM-profiles ve
// diğer meta dizinler (raporlar, senaryolar) profil DEĞİL — atlanır.
const PROFILE_GROUPS = ['erkek', 'kadin']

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
  const dirs = []
  for (const group of PROFILE_GROUPS) {
    const groupPath = join(TEST_USERS_DIR, group)
    if (!existsSync(groupPath)) continue
    const users = readdirSync(groupPath).filter((u) => {
      const p = join(groupPath, u)
      // Profil = social.json içeren dizin (meta dosya/dizinleri elemek için).
      return statSync(p).isDirectory() && existsSync(join(p, 'social.json'))
    })
    for (const user of users) {
      dirs.push({ model: group, user, dir: join(groupPath, user) })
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

  console.log(
    `  ✓ ${tag} — ${result.written} play_event (${result.skipped} atlandı), ` +
    `${result.playlists} playlist — ${uid}`,
  )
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

  // 4b) PLAYLIST'ler (FAZ TEST-PLAYLIST) — profilin kendi track havuzundan
  //     deterministik üretilir. Eşleşme motoru `featured_playlist_id` okuyor;
  //     playlist'siz profil eksik görünüyordu (plan 00 P1). Öne çıkan playlist
  //     social_profiles.featured_playlist_id'ye atanır.
  const platform = rows[0]?.platform ?? 'spotify'
  const playlistDefs = buildProfilePlaylists(social.username, tracks, platform)
  let playlistsWritten = 0
  let featuredId = null
  for (const def of playlistDefs) {
    // playlist satırı
    const { data: pl, error: plErr } = await supabase
      .from('playlists')
      .insert({
        user_id: uid,
        platform: def.platform,
        name: def.name,
        description: def.description,
        is_public: def.is_public,
        track_count: def.track_keys.length,
      })
      .select('id')
      .single()
    if (plErr) throw new Error(`playlist (${email}, ${def.name}): ${plErr.message}`)

    // playlist_tracks — track_keys'i gerçek tracks.id'ye çevir, olmayanı atla
    const ptRows = []
    let pos = 0
    for (const key of def.track_keys) {
      const dbTrackId = trackIdByKey.get(key)
      if (!dbTrackId) continue // havuzda olmayan (teorik) — sessizce atlama yerine sayılır
      ptRows.push({ playlist_id: pl.id, track_id: dbTrackId, position: pos++ })
    }
    if (ptRows.length) {
      const { error: ptErr } = await supabase.from('playlist_tracks').insert(ptRows)
      if (ptErr) throw new Error(`playlist_tracks (${email}, ${def.name}): ${ptErr.message}`)
    }
    // Gerçek yazılan şarkı sayısına göre track_count'u düzelt (havuz eşleşmezse).
    if (ptRows.length !== def.track_keys.length) {
      await supabase.from('playlists').update({ track_count: ptRows.length }).eq('id', pl.id)
    }
    if (def.is_featured) featuredId = pl.id
    playlistsWritten++
  }

  // Öne çıkan playlist'i profile bağla (eşleşme yüzeyi bunu okuyor).
  if (featuredId) {
    const { error: fErr } = await supabase
      .from('social_profiles')
      .update({ featured_playlist_id: featuredId })
      .eq('user_id', uid)
    if (fErr) throw new Error(`featured_playlist_id (${email}): ${fErr.message}`)
  }

  // 4c) Profil fotoğrafları (profile-photos bucket + profile_photos tablosu)
  const photoFiles = readdirSync(dir).filter(
    (f) => f.endsWith('.jpg') || f.endsWith('.jpeg') || f.endsWith('.png') || f.endsWith('.webp'),
  )
  photoFiles.sort((a, b) => {
    if (a.includes('-2') && !b.includes('-2')) return 1
    if (!a.includes('-2') && b.includes('-2')) return -1
    return a.localeCompare(b)
  })

  let photoPos = 0
  for (const file of photoFiles) {
    const filePath = join(dir, file)
    const fileBuffer = readFileSync(filePath)
    const ext = file.split('.').pop() || 'jpg'
    const storagePath = `${uid}/${photoPos === 0 ? 'main' : `photo-${photoPos}`}.${ext}`

    await supabase.storage
      .from('profile-photos')
      .upload(storagePath, fileBuffer, {
        contentType: ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg',
        upsert: true,
      })

    const isMain = photoPos === 0
    const { data: existing } = await supabase
      .from('profile_photos')
      .select('id')
      .eq('user_id', uid)
      .eq('storage_path', storagePath)
      .maybeSingle()

    if (existing) {
      await supabase
        .from('profile_photos')
        .update({ position: photoPos, is_main: isMain })
        .eq('id', existing.id)
    } else {
      await supabase
        .from('profile_photos')
        .insert({
          user_id: uid,
          storage_path: storagePath,
          position: photoPos,
          is_main: isMain,
        })
    }
    photoPos++
  }

  // 5) taste zincirini tek RPC ile çalıştır (weights→behavioral→genre→mainstream→identity→strips)
  const { error: rErr } = await supabase.rpc('refresh_user_taste', { p_user_id: uid })
  if (rErr) throw new Error(`refresh_user_taste (${email}): ${rErr.message}`)

  return { written: rows.length, skipped, playlists: playlistsWritten }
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
