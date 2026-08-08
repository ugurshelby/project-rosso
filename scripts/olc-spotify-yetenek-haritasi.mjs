/**
 * ÖLÇÜM — Rosso'nun kullandığı/kullanabileceği HER Spotify ucu çalışıyor mu?
 *
 * Neden: 2026-08-05'te "yazma tamamen kapalı" sandık, sonra "yalnız kitaplık
 * kapalı" sandık, sonucta sorun kaldırılmış uçlardı. Her turda tahmin bir tur
 * kaybettirdi. Bu betik tahmini bitirir: tek koşuda tam envanter.
 *
 * Kullanım: node scripts/olc-spotify-yetenek-haritasi.mjs
 * ⚠ Yazma testleri GERÇEK yazar ve HEMEN geri alır. Kalıcı iz bırakmaz.
 * İstek sayısı ~20, aralarda 300ms geçit (§4.2).
 */
import { createDecipheriv, createHash } from 'crypto'
import { readFileSync } from 'fs'
import { createClient } from '@supabase/supabase-js'

const K = '08850f96-e0fc-4d85-99a9-c4ba1fb09462'
const TRACK = '2OC7TDRpQDfWgo9IEBG807'
const ARTIST = '0TnOYISbd1XYRBk9myaseg'

const env = {}
for (const l of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = l.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
}
function dec(c) {
  const [a, b, d] = c.split(':')
  const k = createHash('sha256').update(env.TOKEN_ENCRYPTION_KEY, 'utf8').digest()
  const x = createDecipheriv('aes-256-gcm', k, Buffer.from(a, 'base64'))
  x.setAuthTag(Buffer.from(b, 'base64'))
  return Buffer.concat([x.update(Buffer.from(d, 'base64')), x.final()]).toString('utf8')
}
const bekle = (ms) => new Promise((r) => setTimeout(r, ms))

const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
const { data: c } = await sb
  .from('platform_connections').select('refresh_token')
  .eq('platform', 'spotify').eq('user_id', K).single()

const tr = await fetch('https://accounts.spotify.com/api/token', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    Authorization: 'Basic ' + Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString('base64'),
  },
  body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: dec(c.refresh_token) }),
})
const t = await tr.json()
const H = { Authorization: `Bearer ${t.access_token}`, 'Content-Type': 'application/json' }
const me = await (await fetch('https://api.spotify.com/v1/me', { headers: H })).json()

const sonuc = []
async function dene(ad, url, opt = {}) {
  await bekle(300)
  const r = await fetch(url, { headers: H, ...opt })
  const ok = r.status < 300
  sonuc.push([ok ? '✅' : '❌', r.status, ad])
  return { r, ok }
}

console.log('=== OKUMA ===')
await dene('GET /me', 'https://api.spotify.com/v1/me')
await dene('GET /me/playlists', 'https://api.spotify.com/v1/me/playlists?limit=1')
await dene('GET /me/tracks (begeni listesi)', 'https://api.spotify.com/v1/me/tracks?limit=1')
await dene('GET /me/top/artists', 'https://api.spotify.com/v1/me/top/artists?limit=1')
await dene('GET /me/top/tracks', 'https://api.spotify.com/v1/me/top/tracks?limit=1')
await dene('GET /me/player/recently-played', 'https://api.spotify.com/v1/me/player/recently-played?limit=1')
await dene('GET /me/following (takip edilenler)', 'https://api.spotify.com/v1/me/following?type=artist&limit=1')
await dene('GET /me/albums', 'https://api.spotify.com/v1/me/albums?limit=1')
await dene('GET /me/library/contains', `https://api.spotify.com/v1/me/library/contains?uris=${encodeURIComponent('spotify:track:' + TRACK)}`)
await dene('GET /tracks/{id} (tekil)', `https://api.spotify.com/v1/tracks/${TRACK}`)
await dene('GET /artists/{id}', `https://api.spotify.com/v1/artists/${ARTIST}`)
await dene('GET /artists/{id}/albums', `https://api.spotify.com/v1/artists/${ARTIST}/albums?limit=1`)
await dene('GET /search (limit=10)', 'https://api.spotify.com/v1/search?q=radiohead&type=track&limit=10')

console.log('\n=== YAZMA: KUTUPHANE ===')
const beg = await dene('PUT /me/library (begen)', `https://api.spotify.com/v1/me/library?uris=${encodeURIComponent('spotify:track:' + TRACK)}`, { method: 'PUT' })
if (beg.ok) await dene('DELETE /me/library (geri al)', `https://api.spotify.com/v1/me/library?uris=${encodeURIComponent('spotify:track:' + TRACK)}`, { method: 'DELETE' })

console.log('\n=== YAZMA: PLAYLIST ===')
const olustur = await dene('POST /me/playlists (YENI liste)', 'https://api.spotify.com/v1/me/playlists', {
  method: 'POST',
  body: JSON.stringify({ name: 'Rosso yetenek testi (silinecek)', public: false, description: 'otomatik test' }),
})

let plId = null
if (olustur.ok) {
  try { plId = (await olustur.r.json()).id } catch { /* yok */ }
}

if (plId) {
  await dene('POST /playlists/{id}/items (sarki ekle)', `https://api.spotify.com/v1/playlists/${plId}/items`, {
    method: 'POST', body: JSON.stringify({ uris: [`spotify:track:${TRACK}`] }),
  })
  await dene('PUT /playlists/{id} (ad/aciklama degistir)', `https://api.spotify.com/v1/playlists/${plId}`, {
    method: 'PUT', body: JSON.stringify({ name: 'Rosso yetenek testi 2', description: 'guncellendi' }),
  })
  await dene('GET /playlists/{id}/items (icerik oku)', `https://api.spotify.com/v1/playlists/${plId}/items?limit=1`)
  await dene('DELETE /playlists/{id}/items (sarki cikar)', `https://api.spotify.com/v1/playlists/${plId}/items`, {
    method: 'DELETE', body: JSON.stringify({ tracks: [{ uri: `spotify:track:${TRACK}` }] }),
  })
  await dene('PUT /me/library (playlist follow)', `https://api.spotify.com/v1/me/library?uris=${encodeURIComponent('spotify:playlist:' + plId)}`, { method: 'PUT' })
  // Temizlik
  await dene('DELETE /me/library (playlist kaldir = sil)', `https://api.spotify.com/v1/me/library?uris=${encodeURIComponent('spotify:playlist:' + plId)}`, { method: 'DELETE' })
} else {
  console.log('  (playlist olusturulamadi -> alt testler atlandi)')
}

console.log('\n=== KAYBOLAN ALANLAR (kod bunlari beklememeli) ===')
const trk = await (await fetch(`https://api.spotify.com/v1/tracks/${TRACK}`, { headers: H })).json()
for (const alan of ['popularity', 'available_markets', 'external_ids', 'linked_from']) {
  console.log(`  ${alan in trk ? 'VAR' : 'YOK'}  track.${alan}`)
}
for (const alan of ['country', 'product', 'email', 'explicit_content']) {
  console.log(`  ${alan in me ? 'VAR' : 'YOK'}  user.${alan}`)
}

console.log('\n=== OZET ===')
for (const [ik, st, ad] of sonuc) console.log(`  ${ik} ${st}  ${ad}`)
const kirik = sonuc.filter((s) => s[0] === '❌')
console.log(`\n${sonuc.length - kirik.length}/${sonuc.length} calisiyor`)
if (kirik.length) {
  console.log('KIRIK:')
  for (const [, st, ad] of kirik) console.log(`  ${st}  ${ad}`)
}
