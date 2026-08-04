/**
 * DENEY — Spotify gerçek hız eşiği nedir?
 *
 * Efendim (2026-08-05): *"Gerçekten sistemi anlamak için ceza yiye yiye test
 * yapalım ki elimizde bir şey olsun, ölçüme göre davranalım."*
 *
 * NEDEN GEREKLİ: Spotify kalan kotayı HİÇ söylemiyor (ölçüldü — ne
 * `X-RateLimit-Remaining` ne başka bir başlık). Kendi sayacımızı kuracaksak
 * eşiği bilmemiz gerekir; eşik ancak deneyerek öğrenilir.
 *
 * RİSK DEĞERLENDİRMESİ (ölçüldü):
 *   Paket cron'ları (period/journey/mood/taste/stats) Spotify'a HİÇ istek
 *   atmıyor — hepsi DB okur. Yani ceza yesek de Dashboard/Taste/Journey/Recap
 *   ETKİLENMEZ. Etkilenenler: recently_played (saatlik), playlist_refresh
 *   (12 saatte bir), nightly_sync (gecelik) — gecikmesi telafi edilebilir.
 *
 * YÖNTEM: kademeli hız artışı. Her kademede sabit hızda istek atar, 429
 * gelirse durur ve o kademeyi "kırılma noktası" olarak kaydeder.
 *
 * ⚠ Bu script BİLİNÇLİ olarak ceza yiyebilir. Elle çalıştırılır, cron'a
 * BAĞLANMAZ. Sonuç `docs/reference/` altına ölçüm tarihiyle yazılır.
 *
 * Kullanım:
 *   node scripts/olc-spotify-esik-deneyi.mjs bekle    → ceza bitene kadar bekler
 *   node scripts/olc-spotify-esik-deneyi.mjs durum    → şu anki durumu söyler
 *   node scripts/olc-spotify-esik-deneyi.mjs tara     → eşik taraması (ceza yiyebilir)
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

function kaydet(satir) {
  const damga = new Date().toISOString()
  console.log(satir)
  try {
    appendFileSync(LOG, `${damga}  ${satir}\n`)
  } catch {
    /* log yazılamazsa deney yine sürsün */
  }
}

async function token() {
  const r = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization:
        'Basic ' +
        Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString('base64'),
    },
    body: 'grant_type=client_credentials',
  })
  if (!r.ok) throw new Error(`Token alınamadı: ${r.status}`)
  return (await r.json()).access_token
}

/** Tek yoklama isteği — cezalı mıyız, kaç saniye kaldı? */
async function yokla(H) {
  const r = await fetch('https://api.spotify.com/v1/tracks/3TN0Q7BZYADUmqzj9upqQl', {
    headers: H,
  })
  return {
    status: r.status,
    retryAfter: Number(r.headers.get('retry-after')) || 0,
  }
}

const komut = process.argv[2] ?? 'durum'
const H = { Authorization: `Bearer ${await token()}` }

// ── durum ──────────────────────────────────────────────────────────────────
if (komut === 'durum') {
  const { status, retryAfter } = await yokla(H)
  if (status === 429) {
    kaydet(`DURUM: cezalı — ${retryAfter}s (${(retryAfter / 60).toFixed(1)} dk) kaldı`)
  } else {
    kaydet(`DURUM: temiz (HTTP ${status}) — deney yapılabilir`)
  }
  process.exit(0)
}

// ── bekle ──────────────────────────────────────────────────────────────────
// Ceza bitene kadar SEYREK yoklar (30 sn'de bir). Yoklama cezayı uzatmıyor
// (ölçüldü: Retry-After sabit bitişe sayıyor), ama yine de seyrek yokluyoruz.
if (komut === 'bekle') {
  for (;;) {
    const { status, retryAfter } = await yokla(H)
    if (status !== 429) {
      kaydet(`CEZA BİTTİ — HTTP ${status}. Eşik taraması yapılabilir.`)
      break
    }
    kaydet(`bekleniyor… ${retryAfter}s (${(retryAfter / 60).toFixed(1)} dk)`)
    await sleep(Math.min(30_000, Math.max(5_000, retryAfter * 100)))
  }
  process.exit(0)
}

// ── tara ───────────────────────────────────────────────────────────────────
if (komut === 'tara') {
  const ilk = await yokla(H)
  if (ilk.status === 429) {
    kaydet(`DURDURULDU: hâlâ cezalı (${ilk.retryAfter}s). Önce "bekle" komutunu çalıştır.`)
    process.exit(1)
  }

  kaydet('=== EŞİK TARAMASI BAŞLADI ===')
  kaydet('Yöntem: her kademede sabit hızda 40 istek. 429 gelirse kademe kırılma noktasıdır.')

  // Kademeler: istekler arası bekleme (ms) → efektif hız
  const kademeler = [
    { gap: 1000, ad: '1 istek/sn' },
    { gap: 500, ad: '2 istek/sn' },
    { gap: 250, ad: '4 istek/sn  ← mevcut kodun hızı' },
    { gap: 125, ad: '8 istek/sn' },
    { gap: 50, ad: '20 istek/sn' },
  ]

  for (const { gap, ad } of kademeler) {
    let basarili = 0
    let kirildi = false

    for (let i = 0; i < 40; i++) {
      const r = await fetch('https://api.spotify.com/v1/tracks/3TN0Q7BZYADUmqzj9upqQl', {
        headers: H,
      })
      if (r.status === 429) {
        const ra = Number(r.headers.get('retry-after')) || 0
        kaydet(
          `❌ ${ad}: ${basarili}. istekten sonra 429 — ceza ${ra}s (${(ra / 60).toFixed(1)} dk)`,
        )
        kirildi = true
        break
      }
      if (r.ok) basarili++
      await sleep(gap)
    }

    if (kirildi) {
      kaydet('Kırılma bulundu — tarama durduruldu (daha hızlı kademe denenmez).')
      break
    }
    kaydet(`✅ ${ad}: 40/40 istek geçti, ceza yok`)
    await sleep(2000) // kademeler arası nefes
  }

  kaydet('=== TARAMA BİTTİ ===')
  kaydet(`Ayrıntılı kayıt: ${LOG}`)
}
