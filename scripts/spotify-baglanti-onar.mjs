/**
 * Sahip Spotify bağlantısını onarır: token yenile, is_active=true, allowlist active.
 *
 *   node scripts/spotify-baglanti-onar.mjs
 */
import { createClient } from '@supabase/supabase-js'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OWNER_ID = '08850f96-e0fc-4d85-99a9-c4ba1fb09462'

const env = {}
for (const line of readFileSync(join(ROOT, '.env.local'), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
}

function deriveKey(raw) {
  return createHash('sha256').update(raw, 'utf8').digest()
}
function deriveLegacyKey(raw) {
  return Buffer.from(raw.slice(0, 32), 'utf8')
}
function decrypt(ciphertext) {
  const raw = env.TOKEN_ENCRYPTION_KEY
  const [ivB64, tagB64, dataB64] = ciphertext.split(':')
  const iv = Buffer.from(ivB64, 'base64')
  const tag = Buffer.from(tagB64, 'base64')
  const data = Buffer.from(dataB64, 'base64')
  const run = (key) => {
    const decipher = createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
  }
  try {
    return run(deriveKey(raw))
  } catch {
    return run(deriveLegacyKey(raw))
  }
}
function encrypt(plaintext) {
  const raw = env.TOKEN_ENCRYPTION_KEY
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', deriveKey(raw), iv)
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [iv.toString('base64'), tag.toString('base64'), encrypted.toString('base64')].join(':')
}

const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const { data: conn, error } = await sb
  .from('platform_connections')
  .select('access_token,refresh_token,token_expires,is_active,spotify_email,spotify_user_id')
  .eq('user_id', OWNER_ID)
  .eq('platform', 'spotify')
  .maybeSingle()

if (error || !conn?.refresh_token) {
  console.error('Bağlantı kaydı yok:', error?.message)
  process.exit(1)
}

console.log('Mevcut:', {
  is_active: conn.is_active,
  token_expires: conn.token_expires,
  spotify_email: conn.spotify_email,
})

const refreshToken = decrypt(conn.refresh_token)
const basic = Buffer.from(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`).toString('base64')
const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
  method: 'POST',
  headers: {
    Authorization: `Basic ${basic}`,
    'Content-Type': 'application/x-www-form-urlencoded',
  },
  body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }),
})

const tokenBody = await tokenRes.text()
if (!tokenRes.ok) {
  console.error(`Spotify refresh başarısız HTTP ${tokenRes.status}:`, tokenBody.slice(0, 300))
  process.exit(1)
}

const tokens = JSON.parse(tokenBody)
const expiresAt = new Date(Date.now() + tokens.expires_in * 1000).toISOString()

const meRes = await fetch('https://api.spotify.com/v1/me', {
  headers: { Authorization: `Bearer ${tokens.access_token}` },
})
if (meRes.status === 403) {
  console.error('Spotify /me 403 — Developer allowlist dışı:', conn.spotify_email)
  process.exit(1)
}
const me = meRes.ok ? await meRes.json() : null

const update = {
  access_token: encrypt(tokens.access_token),
  refresh_token: tokens.refresh_token ? encrypt(tokens.refresh_token) : conn.refresh_token,
  token_expires: expiresAt,
  is_active: true,
  spotify_email: me?.email ?? conn.spotify_email,
  spotify_user_id: me?.id ?? conn.spotify_user_id,
}

const { error: upErr } = await sb
  .from('platform_connections')
  .update(update)
  .eq('user_id', OWNER_ID)
  .eq('platform', 'spotify')
if (upErr) {
  console.error('DB güncelleme:', upErr.message)
  process.exit(1)
}

const { error: allowErr } = await sb.from('spotify_allowlist_requests').upsert(
  {
    user_id: OWNER_ID,
    spotify_email: update.spotify_email,
    spotify_user_id: update.spotify_user_id,
    status: 'active',
    activated_at: new Date().toISOString(),
  },
  { onConflict: 'user_id' },
)
if (allowErr) {
  console.error('Allowlist:', allowErr.message)
  process.exit(1)
}

console.log('✓ Onarıldı:', { is_active: true, token_expires: expiresAt, spotify_email: update.spotify_email })
