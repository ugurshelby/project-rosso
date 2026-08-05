/**
 * ÖLÇÜM — beğeni tazeleme mantığı canlı veriyle doğru sonuç veriyor mu?
 *
 * `syncLikedSongs` sunucu tarafı ('server-only') olduğu için doğrudan
 * çağrılamıyor. Bu betik AYNI mantığı canlı veriyle koşturur ve **yazma
 * yapmadan** ne olacağını raporlar (kuru çalışma).
 *
 * Kullanım: node scripts/olc-begeni-tazeleme.mjs
 * ⚠ HİÇBİR ŞEY YAZMAZ — yalnız Spotify'ı okur ve DB ile karşılaştırır.
 */
import { createDecipheriv, createHash } from 'crypto'
import { readFileSync } from 'fs'
import { createClient } from '@supabase/supabase-js'

const K = '08850f96-e0fc-4d85-99a9-c4ba1fb09462'
const GATE_MS = 250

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
const H = { Authorization: `Bearer ${t.access_token}` }

// ── Spotify'daki TUM begeniler (sayfalama + 250ms gecit) ──
console.log('Spotify okunuyor…')
const spotify = new Map()
let url = 'https://api.spotify.com/v1/me/tracks?limit=50&offset=0'
let sayfa = 0
let toplam = 0
const basla = Date.now()

while (url && sayfa < 200) {
  if (sayfa > 0) await bekle(GATE_MS)
  const r = await fetch(url, { headers: H })
  if (!r.ok) {
    console.log('  HATA', r.status, (await r.text()).slice(0, 120))
    process.exit(1)
  }
  const j = await r.json()
  if (sayfa === 0) toplam = j.total
  for (const it of j.items ?? []) {
    if (it.track?.id) spotify.set(it.track.id, { addedAt: it.added_at, track: it.track })
  }
  url = j.next
  sayfa++
}
const sure = ((Date.now() - basla) / 1000).toFixed(1)
console.log(`  ${sayfa} sayfa · ${spotify.size} sarki · ${sure} saniye (Spotify total: ${toplam})`)

// ── Fark: DB HESAPLAR (§4.3) ──
// ⚠ `user_liked_track_ids`'i REST'ten cekmek YANLIS: 2.661 satiri 1.000'e
// kirpiyor (bu betigin ilk surumu tam bu tuzaga dustu ve olcum yakaladi).
const { data: diff, error: diffErr } = await sb.rpc('liked_sync_diff', {
  p_user_id: K,
  p_spotify_ids: [...spotify.keys()],
})
if (diffErr) {
  console.log('liked_sync_diff HATA:', diffErr.message)
  process.exit(1)
}

// 0218 sozlesmesi: TEK SATIR + dizi (satir kumesi 1.000'de kirpiliyordu).
const fark = (Array.isArray(diff) ? diff[0] : diff) ?? {}
const eklenecek = fark.to_add ?? []
const cikarilacak = fark.to_remove ?? []
const katalogEksik = fark.catalog_missing ?? []

console.log('\n=== YAZILACAK OLAYLAR (kuru calisma) ===')
console.log(`  liked   : ${eklenecek.length}`)
console.log(`  unliked : ${cikarilacak.length}`)

if (eklenecek.length) {
  console.log('\n  Eklenecek ilk 5:')
  for (const id of eklenecek.slice(0, 5)) {
    const s = spotify.get(id)
    console.log(`    ${s.addedAt?.slice(0, 10)}  ${s.track.name} — ${s.track.artists?.[0]?.name}`)
  }
}

console.log(`\n  tracks'e acilacak: ${katalogEksik.length}`)

// ── Sonuc tahmini ──
// ⚠ Rosso'nun toplam begeni sayisini REST'ten ALAMAYIZ — 1.000'de kirpilir.
// Bu betigin ilk iki surumu tam burada yanildi. Sayimi DB'ye yaptiriyoruz.
const { data: sayimRows, error: sayimErr } = await sb.rpc('exec_count_liked', {
  p_user_id: K,
})
let rossoSayi = null
if (sayimErr) {
  // Boyle bir RPC yoksa sayiyi raporlamayiz — YANLIS sayi yazmaktansa
  // hic yazmamak dogru (kirpilmis 1.000 gercek sanilirdi).
  console.log('\n=== FARK OZETI ===')
  console.log(`  Eklenecek : ${eklenecek.length}`)
  console.log(`  Cikarilacak: ${cikarilacak.length}`)
  console.log(`  Spotify toplam: ${spotify.size}`)
  console.log('\n  ⚠ Rosso toplam sayisi REST\'ten guvenilir degil (1.000 kirpmasi).')
  console.log('     DB\'den dogrula:  select count(*) from user_liked_track_ids(\'<uid>\');')
} else {
  rossoSayi = sayimRows
  const sonrasi = rossoSayi + eklenecek.length - cikarilacak.length
  console.log('\n=== TAZELEMEDEN SONRA BEKLENEN ===')
  console.log(`  Rosso begeni : ${rossoSayi} -> ${sonrasi}`)
  console.log(`  Spotify      : ${spotify.size}`)
  console.log(`  ESLESIYOR MU : ${sonrasi === spotify.size ? 'EVET ✅' : 'HAYIR ❌'}`)
}
