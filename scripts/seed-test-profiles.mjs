/**
 * seed-test-profiles.mjs — Rosso Social eşleşme/öneri algoritması için 10 sentetik
 * test profili (5 kız + 5 erkek) oluşturur. Canlı DB'ye yazar (service_role).
 *
 * Her profil: auth.users + social_profiles + profile_photos (bucket'a foto) +
 * user_track_weights (now+evergreen) + user_genre_vectors + user_taste_profile.
 *
 * 3 tür kümesi (öngörülebilir eşleşme testi):
 *   A: Rock/Metal/Indie   B: Pop/R&B/Soul   C: Elektronik/House/Jazz
 * Kasıtlı nadir ortaklık: "Radiohead" → deniz_indie & emre_indie (shared_rare testi).
 *
 * Tüm test kullanıcıları email @rosso-test.local + user_metadata.is_test=true ile
 * İŞARETLİ → sonra toplu silinebilir (bkz. --purge).
 *
 * Kullanım:
 *   node scripts/seed-test-profiles.mjs          → oluştur
 *   node scripts/seed-test-profiles.mjs --purge  → tüm test profillerini SİL
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

// .env.local yükle (basit parser — bağımlılık yok)
const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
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

const BUCKET = 'profile-photos'
const TEST_DOMAIN = '@rosso-test.local'
const IMG_DIR = join(ROOT, 'test-profiles', 'images')

// ── Tür vektörü şablonları (kosinüs için; anahtarlar normalize küçük harf) ────
const GENRE = {
  rock:   { rock: 0.9, metal: 0.5, punk: 0.3, indie: 0.4, blues: 0.2 },
  metal:  { metal: 0.95, rock: 0.6, punk: 0.35 },
  indie:  { indie: 0.9, rock: 0.5, folk: 0.4, pop: 0.2 },
  pop:    { pop: 0.95, 'r&b': 0.4, latin: 0.3, soul: 0.2 },
  rnb:    { 'r&b': 0.9, soul: 0.6, trap: 0.3, pop: 0.4 },
  soul:   { soul: 0.9, 'r&b': 0.6, jazz: 0.4, blues: 0.3 },
  house:  { house: 0.95, pop: 0.3, latin: 0.2 },
  jazz:   { jazz: 0.9, soul: 0.4, blues: 0.4, klasik: 0.3 },
}

// ── Şarkı havuzları (küme başına; nadir ortaklıklar kasıtlı) ─────────────────
// [title, artist]
const TRACKS = {
  rock:  [['Bohemian Rhapsody','Queen'],['Stairway to Heaven','Led Zeppelin'],['Back in Black','AC/DC'],['Smells Like Teen Spirit','Nirvana'],['Enter Sandman','Metallica'],['Paranoid','Black Sabbath']],
  metal: [['Master of Puppets','Metallica'],['Ace of Spades','Motörhead'],['Chop Suey!','System of a Down'],['Painkiller','Judas Priest'],['Raining Blood','Slayer'],['Paranoid','Black Sabbath']],
  indie: [['Creep','Radiohead'],['Karma Police','Radiohead'],['Mr. Brightside','The Killers'],['Do I Wanna Know?','Arctic Monkeys'],['Take Me Out','Franz Ferdinand'],['1901','Phoenix']],
  pop:   [['Blinding Lights','The Weeknd'],['Levitating','Dua Lipa'],['As It Was','Harry Styles'],['Shape of You','Ed Sheeran'],['bad guy','Billie Eilish'],['Watermelon Sugar','Harry Styles']],
  rnb:   [['SICKO MODE','Travis Scott'],['Redbone','Childish Gambino'],['Come Through and Chill','Miguel'],['Best Part','Daniel Caesar'],['Location','Khalid'],['Adorn','Miguel']],
  soul:  [['Ain’t No Sunshine','Bill Withers'],['Superstition','Stevie Wonder'],['I Heard It Through the Grapevine','Marvin Gaye'],['Respect','Aretha Franklin'],['Lovely Day','Bill Withers'],['Isn’t She Lovely','Stevie Wonder']],
  house: [['One More Time','Daft Punk'],['Losing It','FISHER'],['Opus','Eric Prydz'],['Strobe','deadmau5'],['Around the World','Daft Punk'],['Language','Porter Robinson']],
  jazz:  [['So What','Miles Davis'],['Take Five','Dave Brubeck'],['My Favorite Things','John Coltrane'],['Feeling Good','Nina Simone'],['Blue in Green','Miles Davis'],['Naima','John Coltrane']],
}

// ── Şehirler (koordinat = şehir merkezi; mesafe testi için) ──────────────────
const CITIES = {
  istanbul:  { city:'İstanbul',  country:'TR', lat:41.0082, lon:28.9784 },
  ankara:    { city:'Ankara',    country:'TR', lat:39.9334, lon:32.8597 },
  izmir:     { city:'İzmir',     country:'TR', lat:38.4237, lon:27.1428 },
  bursa:     { city:'Bursa',     country:'TR', lat:40.1826, lon:29.0665 },
  antalya:   { city:'Antalya',   country:'TR', lat:36.8969, lon:30.7133 },
  eskisehir: { city:'Eskişehir', country:'TR', lat:39.7767, lon:30.5206 },
}

// ── 10 profil tanımı ──────────────────────────────────────────────────────────
// primary = ana küme (foto sırasıyla eşlenir), mix = ikincil şarkı kümesi (çeşitlilik)
// Kişisel bilgiler (şehir/üniversite/meslek/ilgi/prompt) profil zenginliği için;
// prompt anahtarları src/lib/social/profile-constants.ts ile birebir eşleşmeli.
const PROFILES = [
  // ── KIZLAR (foto: kız 1..5) ──
  { username:'maya_rock',    display:'Maya',   gender:'Kadın', pref:['Erkek'], age:24, bio:'Gitar riffleri ve eski plaklar. Cumartesileri plakçıda geçer.', img:'kız (1).jfif', vec:GENRE.rock,  tracks:['rock','metal'],
    loc:CITIES.istanbul, uni:'Boğaziçi Üniversitesi', job:'Grafik tasarımcı',
    interests:['concerts','vinyl','guitar','record_shops','photography','coffee','cinema','thrifting'],
    prompts:{ guilty_pleasure:['Blinding Lights','The Weeknd'], three_am:['Paranoid','Black Sabbath'], on_repeat:['Back in Black','AC/DC'], first_song:['Bohemian Rhapsody','Queen'], cried_live:'Queen — Live Aid kaydını her izlediğimde.', first_album:'Nirvana — Nevermind', desert_island:'Led Zeppelin IV' } },

  { username:'deniz_indie',  display:'Deniz',  gender:'Kadın', pref:['Erkek'], age:26, bio:'Indie, sisli sabahlar, Radiohead. Kitap ve kahve.', img:'kız (2).jfif', vec:GENRE.indie, tracks:['indie','rock'],
    loc:CITIES.izmir, uni:'Ege Üniversitesi', job:'Editör',
    interests:['concerts','festivals','vinyl','books','poetry','coffee','city_walks','film_scores'],
    prompts:{ guilty_pleasure:['Levitating','Dua Lipa'], three_am:['Karma Police','Radiohead'], on_repeat:['Do I Wanna Know?','Arctic Monkeys'], first_song:['Creep','Radiohead'], cried_live:'Radiohead — ilk sırada ağlarım, garanti.', first_album:'Radiohead — OK Computer', desert_island:'Phoenix — Wolfgang Amadeus Phoenix' } },

  { username:'selin_pop',    display:'Selin',  gender:'Kadın', pref:['Erkek'], age:23, bio:'Pop hitleri ve dans. Konser biletim hep hazır.', img:'kız (3).jfif', vec:GENRE.pop,   tracks:['pop','rnb'],
    loc:CITIES.istanbul, uni:'İTÜ', job:'Pazarlama uzmanı',
    interests:['concerts','festivals','dancing','karaoke','fashion','brunch','travel','gaming'],
    prompts:{ guilty_pleasure:['Watermelon Sugar','Harry Styles'], three_am:['bad guy','Billie Eilish'], on_repeat:['As It Was','Harry Styles'], first_song:['Shape of You','Ed Sheeran'], cried_live:'Harry Styles — biletimi aldım bile.', first_album:'Dua Lipa — Future Nostalgia', desert_island:'The Weeknd — After Hours' } },

  { username:'ece_rnb',      display:'Ece',    gender:'Kadın', pref:['Erkek'], age:27, bio:'R&B, soul, gece sürüşleri.', img:'kız (4).jfif', vec:GENRE.rnb,   tracks:['rnb','soul'],
    loc:CITIES.ankara, uni:'ODTÜ', job:'Yazılım geliştirici',
    interests:['nightlife','vinyl','singing','coding','cocktails','road_trip','photography','podcasts'],
    prompts:{ guilty_pleasure:['SICKO MODE','Travis Scott'], three_am:['Best Part','Daniel Caesar'], on_repeat:['Redbone','Childish Gambino'], first_song:['Adorn','Miguel'], cried_live:'Daniel Caesar — canlı sesi başka.', first_album:'Frank Ocean — Blonde', desert_island:'D’Angelo — Voodoo' } },

  { username:'zeynep_house', display:'Zeynep', gender:'Kadın', pref:['Erkek'], age:25, bio:'Elektronik setler, festival ruhu. Yaz = festival.', img:'kız (5).jfif', vec:GENRE.house, tracks:['house','pop'],
    loc:CITIES.antalya, uni:'Akdeniz Üniversitesi', job:'Etkinlik yöneticisi',
    interests:['festivals','djing','production','nightlife','beach','travel','surfing','gym'],
    prompts:{ guilty_pleasure:['Shape of You','Ed Sheeran'], three_am:['Strobe','deadmau5'], on_repeat:['Losing It','FISHER'], first_song:['One More Time','Daft Punk'], cried_live:'Daft Punk — bir daha asla göremeyeceğim.', first_album:'Daft Punk — Discovery', desert_island:'Eric Prydz — Opus' } },

  // ── ERKEKLER (foto: erkek 1..5) ──
  { username:'kaan_metal',   display:'Kaan',   gender:'Erkek', pref:['Kadın'], age:28, bio:'Metal konserleri ve vinil. Boyun ağrısı kalıcı hasar.', img:'erkek (1).jfif', vec:GENRE.metal, tracks:['metal','rock'],
    loc:CITIES.bursa, uni:'Uludağ Üniversitesi', job:'Makine mühendisi',
    interests:['concerts','vinyl','drums','guitar','gym','martial_arts','board_games','craft_beer'],
    prompts:{ guilty_pleasure:['Levitating','Dua Lipa'], three_am:['Raining Blood','Slayer'], on_repeat:['Master of Puppets','Metallica'], first_song:['Enter Sandman','Metallica'], cried_live:'Metallica — S&M gecesi.', first_album:'Metallica — Master of Puppets', desert_island:'Black Sabbath — Paranoid' } },

  { username:'emre_indie',   display:'Emre',   gender:'Erkek', pref:['Kadın'], age:25, bio:'Indie gitar, Radiohead bağımlısı.', img:'erkek (2).jfif', vec:GENRE.indie, tracks:['indie','rock'],
    loc:CITIES.izmir, uni:'Dokuz Eylül Üniversitesi', job:'Mimar',
    interests:['concerts','guitar','songwriting','vinyl','books','cinema','coffee','hiking'],
    prompts:{ guilty_pleasure:['blinding lights','The Weeknd'], three_am:['Creep','Radiohead'], on_repeat:['1901','Phoenix'], first_song:['Karma Police','Radiohead'], cried_live:'Radiohead — hâlâ bekliyorum.', first_album:'Arctic Monkeys — AM', desert_island:'Radiohead — In Rainbows' } },

  { username:'can_pop',      display:'Can',    gender:'Erkek', pref:['Kadın'], age:24, bio:'Pop ve iyi bir melodi. Duş konserleri profesyonel seviyede.', img:'erkek (3).jfif', vec:GENRE.pop,   tracks:['pop','rnb'],
    loc:CITIES.istanbul, uni:'Marmara Üniversitesi', job:'Öğretmen',
    interests:['karaoke','singing','concerts','gaming','football','brunch','travel','podcasts'],
    prompts:{ guilty_pleasure:['bad guy','Billie Eilish'], three_am:['Location','Khalid'], on_repeat:['Blinding Lights','The Weeknd'], first_song:['Levitating','Dua Lipa'], cried_live:'Ed Sheeran — tek gitarla stadyum doldurması.', first_album:'Ed Sheeran — ÷', desert_island:'Harry Styles — Fine Line' } },

  { username:'mert_soul',    display:'Mert',   gender:'Erkek', pref:['Kadın'], age:29, bio:'Soul, funk, plakçı dükkanları. Pazar sabahları Marvin Gaye.', img:'erkek (4).jfif', vec:GENRE.soul,  tracks:['soul','rnb'],
    loc:CITIES.ankara, uni:'Hacettepe Üniversitesi', job:'Müzik yapımcısı',
    interests:['vinyl','record_shops','production','piano','cooking','wine','museums','live_venues'],
    prompts:{ guilty_pleasure:['Shape of You','Ed Sheeran'], three_am:['Ain’t No Sunshine','Bill Withers'], on_repeat:['Superstition','Stevie Wonder'], first_song:['Lovely Day','Bill Withers'], cried_live:'Stevie Wonder — hayattayken görmeliyim.', first_album:'Marvin Gaye — What’s Going On', desert_island:'Stevie Wonder — Songs in the Key of Life' } },

  { username:'arda_jazz',    display:'Arda',   gender:'Erkek', pref:['Kadın'], age:30, bio:'Caz gecelerinin adamı. Bir kadeh, bir Coltrane.', img:'erkek (5).jfif', vec:GENRE.jazz,  tracks:['jazz','house'],
    loc:CITIES.eskisehir, uni:'Anadolu Üniversitesi', job:'Akademisyen',
    interests:['live_venues','piano','vinyl','classical','wine','books','chess','museums'],
    prompts:{ guilty_pleasure:['One More Time','Daft Punk'], three_am:['Blue in Green','Miles Davis'], on_repeat:['Take Five','Dave Brubeck'], first_song:['So What','Miles Davis'], cried_live:'Nina Simone — kayıtları bile yeter.', first_album:'Miles Davis — Kind of Blue', desert_island:'John Coltrane — A Love Supreme' } },
]

const CONSENT_TYPES = ['music_processing','taste_profile','gender_pref_matching']
const NOW = new Date().toISOString()

function birthDateFor(age) {
  const d = new Date()
  d.setFullYear(d.getFullYear() - age)
  return d.toISOString().slice(0, 10)
}
function normArtist(a) { return a.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() }

async function purge() {
  console.log('— Test profilleri siliniyor —')
  const { data: list } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  const testUsers = (list?.users ?? []).filter(u => u.email?.endsWith(TEST_DOMAIN))
  for (const u of testUsers) {
    // bucket'taki fotoları da temizle
    const { data: files } = await supabase.storage.from(BUCKET).list(u.id)
    if (files?.length) {
      await supabase.storage.from(BUCKET).remove(files.map(f => `${u.id}/${f.name}`))
    }
    await supabase.auth.admin.deleteUser(u.id) // CASCADE → tüm bağlı satırlar gider
    console.log(`  silindi: ${u.email}`)
  }
  console.log(`Toplam ${testUsers.length} test kullanıcısı silindi.`)
}

async function seedOne(p, idx) {
  const email = `${p.username}${TEST_DOMAIN}`

  // 1) auth user (işaretli)
  const { data: created, error: uErr } = await supabase.auth.admin.createUser({
    email,
    password: 'RossoTest!2026',
    email_confirm: true,
    user_metadata: { is_test: true, display_name: p.display },
  })
  if (uErr) throw new Error(`auth (${email}): ${uErr.message}`)
  const uid = created.user.id

  // 2) foto → bucket + profile_photos
  const bytes = readFileSync(join(IMG_DIR, p.img))
  const path = `${uid}/main.jpg`
  const { error: upErr } = await supabase.storage.from(BUCKET)
    .upload(path, bytes, { contentType: 'image/jpeg', upsert: true })
  if (upErr) throw new Error(`storage (${email}): ${upErr.message}`)
  await supabase.from('profile_photos').insert({
    user_id: uid, storage_path: path, position: 0, is_main: true,
  })

  // 3) social_profiles (+ kişisel bilgiler: konum, üniversite, meslek)
  const { error: spErr } = await supabase.from('social_profiles').insert({
    user_id: uid, username: p.username, display_name: p.display, bio: p.bio,
    birth_date: birthDateFor(p.age), gender: p.gender, gender_pref: p.pref,
    is_discoverable: true, onboarded_at: NOW,
    city: p.loc.city, country: p.loc.country, lat: p.loc.lat, lon: p.loc.lon,
    university: p.uni, occupation: p.job,
  })
  if (spErr) throw new Error(`social_profiles (${email}): ${spErr.message}`)

  // 3b) ilgi alanları
  const { error: iErr } = await supabase.from('profile_interests').insert(
    p.interests.map((interest_key) => ({ user_id: uid, interest_key })),
  )
  if (iErr) throw new Error(`interests (${email}): ${iErr.message}`)

  // 3c) prompt'lar — dizi [başlık, sanatçı] ise şarkıya bağlanır (track_id),
  //     düz metin ise serbest cevap olarak yazılır.
  const promptRows = []
  let pos = 0
  for (const [key, val] of Object.entries(p.prompts)) {
    if (Array.isArray(val)) {
      const [title, artist] = val
      const trackId = await ensureTrack(title, artist)
      promptRows.push({ user_id: uid, prompt_key: key, answer: `${title} — ${artist}`, track_id: trackId, position: pos++ })
    } else {
      promptRows.push({ user_id: uid, prompt_key: key, answer: val, track_id: null, position: pos++ })
    }
  }
  const { error: prErr } = await supabase.from('profile_prompts').insert(promptRows)
  if (prErr) throw new Error(`prompts (${email}): ${prErr.message}`)

  // 4) user_consents (3 tip)
  await supabase.from('user_consents').insert(
    CONSENT_TYPES.map(t => ({ user_id: uid, consent_type: t, granted: true, granted_at: NOW })),
  )

  // 5) user_track_weights — birincil küme evergreen (kalıcı), ikincil now (güncel)
  const rows = []
  const prim = TRACKS[p.tracks[0]]
  const sec = TRACKS[p.tracks[1]]
  prim.forEach(([title, artist], i) => {
    rows.push(mkWeight(uid, title, artist, true,  0.9 - i * 0.1))  // evergreen
  })
  sec.slice(0, 4).forEach(([title, artist], i) => {
    rows.push(mkWeight(uid, title, artist, false, 0.7 - i * 0.1))  // now
  })
  const { error: wErr } = await supabase.from('user_track_weights').insert(rows)
  if (wErr) throw new Error(`track_weights (${email}): ${wErr.message}`)

  // 6) user_genre_vectors
  await supabase.from('user_genre_vectors').insert({
    user_id: uid, vector: p.vec,
    dominant_genre: Object.entries(p.vec).sort((a,b)=>b[1]-a[1])[0][0],
    contributing_tracks: rows.length, computed_at: NOW, updated_at: NOW,
  })

  // 7) user_taste_profile (davranışsal + identity)
  const { error: tpErr } = await supabase.from('user_taste_profile').insert({
    user_id: uid,
    intentionality: rnd(0.4,0.8), impatience: rnd(0.1,0.4),
    shuffle_reliance: rnd(0.3,0.8), completion_loyalty: rnd(0.5,0.9),
    peak_hour: 14 + (idx % 6), is_night_owl: idx % 2 === 0,
    country_diversity: 3 + (idx % 5), exploration_rate: rnd(0.2,0.6),
    entropy: rnd(0.3,0.7), mainstream_ness: rnd(0.3,0.7), mainstream_source: 'api_fallback',
    identity_words: [p.tracks[0], p.gender === 'Kadın' ? 'melodik' : 'ritmik', 'test'],
    identity_blurb: `${p.display} — sentetik test profili.`,
    has_l2: true, has_l3: false, genre_coverage_pct: 70, is_mature: true,
    computed_at: NOW, updated_at: NOW,
  })
  if (tpErr) throw new Error(`taste_profile (${email}): ${tpErr.message}`)

  console.log(`  ✓ ${p.username} (${p.gender}, ${p.tracks[0]}) — ${uid}`)
}

/**
 * Prompt'un işaret ettiği şarkının tracks satırını garanti eder.
 * Varsa id'sini döner; yoksa oluşturur. spotify_id yok → kapak gelmez,
 * UI placeholder gösterir (kırılmaz).
 * Aynı şarkı birden çok profilde geçebilir → süreç-içi cache.
 */
const _trackCache = new Map()
async function ensureTrack(title, artist) {
  const key = `${title}::${artist}`.toLowerCase()
  if (_trackCache.has(key)) return _trackCache.get(key)

  const { data: found } = await supabase
    .from('tracks').select('id').eq('title', title).contains('artists', [artist]).maybeSingle()
  if (found) { _trackCache.set(key, found.id); return found.id }

  const { data: created, error } = await supabase
    .from('tracks').insert({ title, artists: [artist] }).select('id').single()
  if (error) throw new Error(`track (${title}): ${error.message}`)
  _trackCache.set(key, created.id)
  return created.id
}

function mkWeight(uid, title, artist, evergreen, w) {
  const mk = `${normArtist(artist)}::${title.toLowerCase().trim()}`
  return {
    user_id: uid, merge_key: mk, title, artist,
    play_count: Math.round(w * 100), raw_weight: w, decayed_weight: w,
    is_evergreen: evergreen, final_weight: w,
    first_played_at: NOW, last_played_at: NOW, computed_at: NOW,
  }
}
function rnd(a, b) { return Math.round((a + Math.random() * (b - a)) * 100) / 100 }

async function main() {
  if (process.argv.includes('--purge')) { await purge(); return }
  console.log('— 10 sentetik test profili oluşturuluyor —')
  for (let i = 0; i < PROFILES.length; i++) {
    try { await seedOne(PROFILES[i], i) }
    catch (e) { console.error(`  ✗ ${PROFILES[i].username}: ${e.message}`) }
  }
  console.log('Bitti. /discover için: build_match_batch bir test kullanıcısı için çağrılmalı.')
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1) })
