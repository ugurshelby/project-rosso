/**
 * fix-mood-playlist-covers.mjs — MANUEL: kapaksız mood playlist'lerine Spotify
 * kapağı yükler (Efendim 2026-07-27: "Rosso Gece Sürüşü hâlâ kapaksız, manuel düzelt").
 *
 * Neden bu playlist kapaksız (§1.5 ölçüldü): kapak kodu (uploadMoodCoverToSpotify)
 * canlıda vardı — Efendim'in YENİ aktardığı "Odak" kapaklı geldi. Ama "Gece Sürüşü"
 * o koddan ÖNCE oluşmuştu → kapaksız kaldı. Bu script geriye dönük düzeltir.
 *
 * Çalıştır (Node 22.6+ gerekli — .ts import için --experimental-strip-types):
 *   node --experimental-strip-types scripts/fix-mood-playlist-covers.mjs
 *
 * §1.5: token AES-256-GCM şifreli (SHA-256(TOKEN_ENCRYPTION_KEY) KDF, token-cipher
 * ile birebir). Süresi dolmuşsa refresh eder VE DB'ye yeni token'ı yazar (Efendim'in
 * bağlantısı bozulmasın — refresh'i bozmak = 401 dersi). moodCoverSvg birebir aynı
 * kapağı üretir (drift yok).
 */

import { createClient } from '@supabase/supabase-js'
import { createDecipheriv, createCipheriv, createHash, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import sharp from 'sharp'
import { moodCoverSvg } from '../src/lib/analytics/mood-cover-svg.ts'

// MOODS title+tagline→key (mood.ts ile aynı; mood.ts import edilemiyor çünkü
// @/lib alias zinciri Node'da çözülmüyor — moodCoverSvg saf olduğu için o
// import ediliyor). 5 sabit mood, drift riski yok. mood.ts değişirse burası da.
const MOODS = [
  { key: 'gece3', title: 'Gecenin Üçü', tagline: 'Uykunun kaçtığı, dünyanın sustuğu saatlerin sesi.' },
  { key: 'gecesurus', title: 'Gece Sürüşü', tagline: 'Camlar açık, şehir arkanda — kafa dağıtma müziği.' },
  { key: 'gunduz', title: 'Gündüz Yakıtı', tagline: 'Günün ortasında enerjini yükselten sert parçalar.' },
  { key: 'sabah', title: 'Sabah', tagline: 'İlk kahvenin yanında, güne yumuşak bir giriş.' },
  { key: 'odak', title: 'Odak', tagline: 'Sözsüz, dikkatini dağıtmayan; sadece sen ve iş.' },
]

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const env = {}
for (const line of readFileSync(join(ROOT, '.env.local'), 'utf8').split('\n')) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim()
}

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

// ── token-cipher.ts ile BİREBİR aynı (§1.5: format kontrol edildi) ──
// KDF: SHA-256(TOKEN_ENCRYPTION_KEY). Paket: "ivB64:tagB64:dataB64" (join ':').
function deriveKey() {
  return createHash('sha256').update(env.TOKEN_ENCRYPTION_KEY, 'utf8').digest()
}
function decrypt(ciphertext) {
  const parts = ciphertext.split(':')
  if (parts.length !== 3) throw new Error('Invalid ciphertext format')
  const iv = Buffer.from(parts[0], 'base64')
  const tag = Buffer.from(parts[1], 'base64')
  const data = Buffer.from(parts[2], 'base64')
  const decipher = createDecipheriv('aes-256-gcm', deriveKey(), iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
}
function encrypt(plaintext) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', deriveKey(), iv)
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [iv.toString('base64'), tag.toString('base64'), enc.toString('base64')].join(':')
}

/** Geçerli Spotify access token — süresi dolmuşsa refresh + DB güncelle. */
async function getValidSpotifyToken(userId) {
  const { data: conn } = await supabase
    .from('platform_connections')
    .select('access_token, refresh_token, token_expires, is_active')
    .eq('user_id', userId).eq('platform', 'spotify').single()
  if (!conn?.is_active || !conn.access_token) throw new Error('Spotify bağlı değil')

  const expired = conn.token_expires && new Date(conn.token_expires).getTime() < Date.now() + 60_000
  if (!expired) return decrypt(conn.access_token)

  // Refresh (§1.5: DB'ye yaz, yoksa bir sonraki gerçek iş eski token'la 401 alır).
  const refreshToken = decrypt(conn.refresh_token)
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token', refresh_token: refreshToken,
      client_id: env.SPOTIFY_CLIENT_ID, client_secret: env.SPOTIFY_CLIENT_SECRET,
    }),
  })
  if (!res.ok) throw new Error(`Token refresh başarısız: ${res.status}`)
  const data = await res.json()
  const newAccess = data.access_token
  await supabase.from('platform_connections').update({
    access_token: encrypt(newAccess),
    refresh_token: data.refresh_token ? encrypt(data.refresh_token) : conn.refresh_token,
    token_expires: new Date(Date.now() + (data.expires_in ?? 3600) * 1000).toISOString(),
  }).eq('user_id', userId).eq('platform', 'spotify')
  console.log('  ↻ token yenilendi + DB güncellendi')
  return newAccess
}

/** Playlist adından moodKey (token-cipher route'undaki eşleşmenin aynısı). */
function moodKeyFromName(name) {
  const norm = name.toLocaleLowerCase('tr')
  for (const m of MOODS) if (norm.includes(m.title.toLocaleLowerCase('tr'))) return m.key
  return null
}

async function main() {
  // Kapaksız (image_url NULL) mood-adlı Spotify playlist'leri.
  const { data: playlists } = await supabase
    .from('playlists')
    .select('id, name, platform_id, user_id, image_url')
    .eq('platform', 'spotify')
  const candidates = (playlists ?? []).filter((p) => {
    return p.platform_id && moodKeyFromName(p.name)
  })
  console.log(`— ${candidates.length} mood-adlı Spotify playlist bulundu —`)

  let fixed = 0, failed = 0
  for (const p of candidates) {
    const mood = MOODS.find((m) => p.name.toLocaleLowerCase('tr').includes(m.title.toLocaleLowerCase('tr')))
    if (!mood) continue
    try {
      const token = await getValidSpotifyToken(p.user_id)

      // 1) Ad ("Rosso ·" öneki temizle → sadece mood.title) + açıklama (tagline).
      //    Spotify PUT /playlists/{id} — name + description güncellenir.
      const metaRes = await fetch(`https://api.spotify.com/v1/playlists/${p.platform_id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: mood.title, description: mood.tagline }),
      })
      const metaOk = metaRes.ok

      // 2) Kapak (SVG → JPEG → PUT /images).
      const svg = moodCoverSvg(mood.key, 640)
      const jpegB64 = (await sharp(Buffer.from(svg)).jpeg({ quality: 82 }).toBuffer()).toString('base64')
      const imgRes = await fetch(`https://api.spotify.com/v1/playlists/${p.platform_id}/images`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'image/jpeg' },
        body: jpegB64,
      })

      // 3) Rosso DB'sini de tutarlı tut (name öneksiz + description).
      await supabase.from('playlists')
        .update({ name: mood.title, description: mood.tagline })
        .eq('id', p.id)

      if (metaOk && imgRes.ok) {
        console.log(`  ✓ ${p.name} → "${mood.title}" — ad+açıklama+kapak düzeltildi`)
        fixed++
      } else {
        console.error(`  ⚠ ${p.name}: ad/açıklama ${metaRes.status}, kapak ${imgRes.status}`)
        failed++
      }
    } catch (e) {
      console.error(`  ✗ ${p.name}: ${e.message}`); failed++
    }
  }
  console.log(`\nBitti. Düzeltildi: ${fixed}, başarısız: ${failed}.`)
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1) })
