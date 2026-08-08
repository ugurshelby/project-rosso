/**
 * DENEY 2 — Spotify'ın eşiği HIZ değil HACİM mi?
 *
 * DENEY 1 BULGUSU (2026-08-05): 20 istek/sn'e kadar 200 istek atıldı, HİÇ ceza
 * gelmedi. Yani mevcut koddaki 250ms geçit (4 istek/sn) "güvenli hız" olarak
 * tasarlanmıştı ama ceza oradan gelmiyormuş.
 *
 * HİPOTEZ: Spotify kayan bir pencerede TOPLAM istek sayısına bakıyor
 * (örn. "30 saniyede N istek" veya "saatte N istek"). Hız değil hacim.
 *
 * YÖNTEM: sabit ve makul bir hızda (4 istek/sn — mevcut kodun hızı) SÜREKLİ
 * istek atar; 429 gelene kadar kaç istek geçtiğini ve kaçıncı saniyede
 * kırıldığını kaydeder. Bu bize "pencere başına kaç istek" sorusunun cevabını
 * verir.
 *
 * ⚠ Bu deney BİLİNÇLİ ceza yer — amacı zaten o. Elle çalıştırılır.
 * Risk ölçüldü: paket cron'ları (Dashboard/Taste/Journey/Recap) Spotify'a
 * HİÇ istek atmıyor, etkilenmezler.
 *
 * Kullanım: node scripts/olc-spotify-hacim-deneyi.mjs [istek_araligi_ms]
 */

import { readFileSync, appendFileSync } from 'node:fs'

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]
    }),
)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const LOG = 'scripts/_olcum-spotify-esik.log'
const GAP = Number(process.argv[2] ?? 250)

function kaydet(s) {
  console.log(s)
  try {
    appendFileSync(LOG, `${new Date().toISOString()}  ${s}\n`)
  } catch {}
}

const tr = await fetch('https://accounts.spotify.com/api/token', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    Authorization:
      'Basic ' +
      Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString('base64'),
  },
  body: 'grant_type=client_credentials',
})
const H = { Authorization: `Bearer ${(await tr.json()).access_token}` }

kaydet(`=== HACİM DENEYİ === aralık=${GAP}ms (${(1000 / GAP).toFixed(1)} istek/sn)`)

const t0 = Date.now()
let gecen = 0
const kilometreTaslari = [50, 100, 200, 300, 500, 750, 1000, 1500, 2000]
let sonrakiTas = 0

for (let i = 1; i <= 3000; i++) {
  const r = await fetch('https://api.spotify.com/v1/tracks/3TN0Q7BZYADUmqzj9upqQl', {
    headers: H,
  })
  const sn = Math.round((Date.now() - t0) / 1000)

  if (r.status === 429) {
    const ra = Number(r.headers.get('retry-after')) || 0
    kaydet(
      `❌ KIRILDI: ${gecen} başarılı istekten sonra (${sn}. saniyede) 429 — ` +
        `ceza ${ra}s (${(ra / 60).toFixed(1)} dk / ${(ra / 3600).toFixed(2)} saat)`,
    )
    kaydet(`   → efektif dayanma: ${gecen} istek / ${sn} sn = ${(gecen / Math.max(sn, 1)).toFixed(1)} istek/sn ortalama`)
    process.exit(0)
  }

  if (r.ok) gecen++

  if (sonrakiTas < kilometreTaslari.length && gecen >= kilometreTaslari[sonrakiTas]) {
    kaydet(`   ${gecen} istek geçti (${sn}. sn) — ceza yok`)
    sonrakiTas++
  }

  await sleep(GAP)
}

kaydet(`✅ 3000 istek atıldı, HİÇ ceza gelmedi (${Math.round((Date.now() - t0) / 1000)} sn)`)
