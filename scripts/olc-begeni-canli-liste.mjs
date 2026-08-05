/**
 * ÖLÇÜM — beğenilen şarkılar API'den CANLI çekilebilir mi?
 *
 * Efendim'in sorusu: "tek kaynak ZIP ise belli bir tarihten sonrasını
 * kapsamaz." Doğru. Ama `GET /me/tracks` (listeleme) Şubat 2026'da
 * KALDIRILMADI — yalnız yazma uçları değişti. Bu betik ölçer:
 *   · uç gerçekten çalışıyor mu (403 değil mi)
 *   · toplam kaç şarkı diyor (Spotify'ın gerçeği)
 *   · `added_at` geliyor mu (ne zaman beğenildiği)
 *   · sayfalama çalışıyor mu (2700 kayıt için ~54 istek)
 *
 * Kullanım: node scripts/olc-begeni-canli-liste.mjs
 * Spotify'a istek: 3 (token + 2 sayfa). §4.2 geçidi uygulanır.
 * ⚠ Hiçbir şey YAZMAZ, yalnız okur.
 */
import { createDecipheriv, createHash } from 'crypto'
import { readFileSync } from 'fs'
import { createClient } from '@supabase/supabase-js'

const K = '08850f96-e0fc-4d85-99a9-c4ba1fb09462'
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

// 1) Ilk sayfa — toplam sayiyi ogren
const r1 = await fetch('https://api.spotify.com/v1/me/tracks?limit=50&offset=0', { headers: H })
console.log('GET /me/tracks durum :', r1.status)
if (!r1.ok) {
  console.log('  govde:', (await r1.text()).slice(0, 200))
  process.exit(1)
}
const j1 = await r1.json()
console.log('SPOTIFY TOPLAM       :', j1.total, 'sarki')
console.log('bu sayfada           :', j1.items.length)
console.log('sayfalama (next)     :', j1.next ? 'VAR' : 'yok')

const ilk = j1.items[0]
console.log('\nEN SON BEGENILEN:')
console.log('  added_at :', ilk?.added_at)
console.log('  sarki    :', ilk?.track?.name, '—', ilk?.track?.artists?.[0]?.name)
console.log('  id       :', ilk?.track?.id)

// 2) DB ile karsilastir: bu sayfadaki 50 sarkinin kaci Rosso'da begenili?
const ids = j1.items.map((i) => i.track?.id).filter(Boolean)
const { data: liked } = await sb.rpc('user_liked_track_ids', { p_user_id: K })
const rossoSet = new Set((liked ?? []).map((r) => r.spotify_id))
const eksik = ids.filter((id) => !rossoSet.has(id))

console.log('\nKARSILASTIRMA (en son 50 begeni):')
console.log('  Rosso biliyor    :', ids.length - eksik.length)
console.log('  Rosso BILMIYOR   :', eksik.length)

if (eksik.length) {
  console.log('\n  Rosso da olmayanlardan ornekler:')
  for (const i of j1.items.filter((x) => eksik.includes(x.track?.id)).slice(0, 5)) {
    console.log(`    ${i.added_at?.slice(0, 10)}  ${i.track?.name} — ${i.track?.artists?.[0]?.name}`)
  }
}

// 3) Sayfalama gercekten calisiyor mu?
await bekle(300)
const r2 = await fetch('https://api.spotify.com/v1/me/tracks?limit=50&offset=2650', { headers: H })
const j2 = r2.ok ? await r2.json() : null
console.log('\nDERIN SAYFA (offset=2650):', r2.status, j2 ? `${j2.items.length} kayit` : '')

console.log('\n--- SONUC ---')
console.log('Tam senkron icin gereken istek:', Math.ceil((j1.total ?? 0) / 50), 'sayfa x 250ms =',
  Math.round((Math.ceil((j1.total ?? 0) / 50) * 250) / 1000), 'saniye')
