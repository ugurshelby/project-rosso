/**
 * ÖLÇÜM — Spotify kalan kota başlığı gönderiyor mu?
 *
 * Neden bu script: "railway limit takibi sistemi"nin TAMAMI şu varsayımın
 * üstüne kurulacak: *"Spotify yanıtta kalan kotayı söylüyor."* Bu varsayım
 * yanlışsa sistem baştan yanlış tasarlanır. Kural (project rules «Ölçüme güven»):
 * koda dökmeden önce canlıda test et.
 *
 * Ne yapar: app-wide Client Credentials token'ı alır, birkaç GERÇEK istek atar
 * ve HER yanıtın TÜM başlıklarını döker. Aranan: `x-ratelimit-*`, `retry-after`
 * veya kotaya dair başka herhangi bir sinyal.
 *
 * Kullanım: node scripts/olc-spotify-ratelimit.mjs
 *
 * ⚠ Dış API disiplini (kural-veritabani-islemleri.md §1): istekler arası 250ms
 * geçit, toplam 4 istek. Ölçüm için ceza yeme riski yok.
 */

import { readFileSync } from 'node:fs'

// ── .env.local'den kimlik ──
const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]
    }),
)

const ID = env.SPOTIFY_CLIENT_ID
const SECRET = env.SPOTIFY_CLIENT_SECRET
if (!ID || !SECRET) {
  console.error('SPOTIFY_CLIENT_ID / SECRET .env.local içinde bulunamadı')
  process.exit(1)
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** İlgilendiğimiz başlıklar — ve "hiç yok" durumunu da görebilmek için hepsi. */
function dokBasliklar(etiket, res) {
  console.log(`\n── ${etiket} → HTTP ${res.status}`)
  const hepsi = [...res.headers.entries()].sort(([a], [b]) => a.localeCompare(b))

  const kotaIlgili = hepsi.filter(([k]) =>
    /ratelimit|rate-limit|retry|quota|x-spotify|remaining/i.test(k),
  )

  if (kotaIlgili.length > 0) {
    console.log('   🎯 KOTA İLE İLGİLİ BAŞLIKLAR:')
    for (const [k, v] of kotaIlgili) console.log(`      ${k}: ${v}`)
  } else {
    console.log('   ⚠ Kota ile ilgili HİÇBİR başlık yok')
  }

  console.log('   — tüm başlıklar:')
  for (const [k, v] of hepsi) {
    const kisa = v.length > 70 ? v.slice(0, 70) + '…' : v
    console.log(`      ${k}: ${kisa}`)
  }
}

// ── 1) Token al ──
console.log('=== Spotify kalan-kota başlığı ölçümü ===')
console.log('Tarih:', new Date().toISOString())

const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    Authorization: 'Basic ' + Buffer.from(`${ID}:${SECRET}`).toString('base64'),
  },
  body: 'grant_type=client_credentials',
})

dokBasliklar('TOKEN (accounts.spotify.com)', tokenRes)

if (!tokenRes.ok) {
  console.error('\nToken alınamadı — ölçüm durduruldu.')
  process.exit(1)
}
const { access_token: token } = await tokenRes.json()
const H = { Authorization: `Bearer ${token}` }

// ── 2) Gerçek API istekleri (250ms geçitle) ──
// Farklı uçlar: başlık davranışı uca göre değişebilir.
const uclar = [
  ['/v1/tracks/{id} (tekil track)', 'https://api.spotify.com/v1/tracks/3TN0Q7BZYADUmqzj9upqQl'],
  ['/v1/artists/{id} (tekil artist)', 'https://api.spotify.com/v1/artists/0TnOYISbd1XYRBk9myaseg'],
  ['/v1/search (arama)', 'https://api.spotify.com/v1/search?q=radiohead&type=artist&limit=1'],
]

for (const [etiket, url] of uclar) {
  await sleep(250) // §1 geçit
  try {
    const res = await fetch(url, { headers: H })
    dokBasliklar(etiket, res)
  } catch (e) {
    console.log(`\n── ${etiket} → İSTEK HATASI: ${e.message}`)
  }
}

console.log('\n=== SONUÇ ===')
console.log('Yukarıda "KOTA İLE İLGİLİ BAŞLIKLAR" satırı hiç görünmediyse:')
console.log('  → Spotify kalan kotayı SÖYLEMİYOR. Limit takibi başlıktan')
console.log('    okunamaz; KENDİ sayacımızı tutmamız gerekir.')
