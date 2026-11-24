/**
 * Canlı ölçüm — mevcut Spotify token'larında hangi izinler VAR?
 *
 * Spotify token yenileme yanıtı verilen scope listesini döner. Bir yazma
 * özelliği eklerken/doğrularken tek güvenilir kaynak budur: izinler DB'de
 * saklanmıyor (`platform_connections`'ta `scope` kolonu yok) ve 403 gövdesi
 * sebebi söylemiyor (ölçüldü: yalnız "Forbidden").
 *
 * Kullanım: node scripts/olc-spotify-scope.mjs
 * Spotify'a atılan istek: bağlantı başına 1 (token yenileme). §4.2 sınırında.
 *
 * ⚠ Token'ı EKRANA BASMAZ — yalnız izin listesini yazar.
 */
import { createDecipheriv, createHash } from 'crypto'
import { readFileSync } from 'fs'
import { createClient } from '@supabase/supabase-js'

const env = {}
for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
}

function decrypt(ciphertext) {
  const [ivB64, tagB64, dataB64] = ciphertext.split(':')
  const key = createHash('sha256').update(env.TOKEN_ENCRYPTION_KEY, 'utf8').digest()
  const d = createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64'))
  d.setAuthTag(Buffer.from(tagB64, 'base64'))
  return Buffer.concat([d.update(Buffer.from(dataB64, 'base64')), d.final()]).toString('utf8')
}

const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)

const { data, error } = await sb
  .from('platform_connections')
  .select('user_id, refresh_token, spotify_email, connected_at')
  .eq('platform', 'spotify')
  .eq('is_active', true)
  .order('connected_at', { ascending: false })
  .limit(5)

if (error) {
  console.error('DB hatasi:', error.message)
  process.exit(1)
}

/** Yazma özelliklerinin bağlı olduğu izinler — düşerse özellik sessizce kırılır. */
const KRITIK = {
  'user-library-modify': 'begeni ekleme/cikarma (PUT|DELETE /me/tracks)',
  'playlist-modify-private': 'ozel playlist yazma',
  'playlist-modify-public': 'herkese acik playlist yazma',
  'ugc-image-upload': 'playlist kapagi yukleme',
}

for (const row of data) {
  console.log(
    '\n=== ' + (row.spotify_email ?? row.user_id) + ' | baglanti: ' + row.connected_at + ' ===',
  )
  let refresh
  try {
    refresh = decrypt(row.refresh_token)
  } catch (e) {
    console.log('  refresh token cozulemedi:', e.message)
    continue
  }

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization:
        'Basic ' +
        Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString('base64'),
    },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refresh }),
  })

  const json = await res.json()
  if (!res.ok) {
    console.log('  token yenilenemedi:', res.status, JSON.stringify(json))
    continue
  }

  const scopes = (json.scope ?? '').split(' ').filter(Boolean)
  for (const [ad, ne] of Object.entries(KRITIK)) {
    console.log(`  ${scopes.includes(ad) ? 'VAR' : 'YOK'}  ${ad}  (${ne})`)
  }
}
