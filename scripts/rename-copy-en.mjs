/**
 * Remap stored Turkish identity words + Rosso monthly playlist names to English,
 * then rename matching Spotify playlists (PUT, ≥250ms between calls).
 *
 *   node scripts/rename-copy-en.mjs
 *
 * Companion to migration 0283 (function rewrite). This script covers DATA +
 * Spotify even if the SQL function is applied separately.
 */
import { createClient } from '@supabase/supabase-js'
import { createDecipheriv, createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const env = {}
for (const line of readFileSync(join(ROOT, '.env.local'), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
}

const WORD = {
  Derin: 'Deep',
  Keşfeden: 'Explorer',
  Sabırlı: 'Patient',
  Atlayan: 'Skipper',
  Akışta: 'In the Flow',
  Yöneten: 'In Control',
  Sadık: 'Loyal',
  'Gel Git': 'Come and Go',
  'Hep İleri': 'Always Forward',
  Şafakçı: 'Dawn',
  Günortası: 'Midday',
  Alacakaranlık: 'Twilight',
  'Gece Kuşu': 'Night Owl',
  Daimi: 'Constant',
}

const MONTHS = [
  ['Ağustos', 'August'],
  ['Agustos', 'August'],
  ['Haziran', 'June'],
  ['Temmuz', 'July'],
  ['Eylül', 'September'],
  ['Eylul', 'September'],
  ['Şubat', 'February'],
  ['Subat', 'February'],
  ['Nisan', 'April'],
  ['Mayıs', 'May'],
  ['Mayis', 'May'],
  ['Ocak', 'January'],
  ['Aralık', 'December'],
  ['Aralik', 'December'],
  ['Kasım', 'November'],
  ['Kasim', 'November'],
  ['Ekim', 'October'],
  ['Mart', 'March'],
]

function englishName(name) {
  let out = name
  for (const [tr, en] of MONTHS) out = out.split(tr).join(en)
  return out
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
    return run(createHash('sha256').update(raw, 'utf8').digest())
  } catch {
    return run(Buffer.from(raw.slice(0, 32), 'utf8'))
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms))
}

const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const { data: profiles, error: pErr } = await sb
  .from('user_taste_profile')
  .select('user_id, identity_words')
if (pErr) {
  console.error('taste read', pErr.message)
  process.exit(1)
}

let wordsUpdated = 0
for (const row of profiles ?? []) {
  const next = (row.identity_words ?? []).map((w) => WORD[w] ?? w)
  const changed = JSON.stringify(next) !== JSON.stringify(row.identity_words ?? [])
  if (!changed) continue
  const { error } = await sb
    .from('user_taste_profile')
    .update({ identity_words: next })
    .eq('user_id', row.user_id)
  if (error) console.error('taste write', row.user_id, error.message)
  else wordsUpdated++
}

const { data: lists, error: lErr } = await sb
  .from('playlists')
  .select('id, user_id, name, platform, platform_id')
if (lErr) {
  console.error('playlists read', lErr.message)
  process.exit(1)
}

const renamed = []
for (const row of lists ?? []) {
  const next = englishName(row.name)
  if (next === row.name) continue
  const { error } = await sb.from('playlists').update({ name: next }).eq('id', row.id)
  if (error) {
    console.error('playlist write', row.name, error.message)
    continue
  }
  renamed.push({ ...row, name: next, oldName: row.name })
}

console.log(`identity_words rows: ${wordsUpdated}`)
console.log(`playlist names in DB: ${renamed.length}`)

const byUser = new Map()
for (const r of renamed) {
  if (r.platform !== 'spotify' || !r.platform_id) continue
  if (!byUser.has(r.user_id)) byUser.set(r.user_id, [])
  byUser.get(r.user_id).push(r)
}

let spotifyOk = 0
let spotifyFail = 0
for (const [userId, items] of byUser) {
  const { data: conn } = await sb
    .from('platform_connections')
    .select('access_token, refresh_token, token_expires')
    .eq('user_id', userId)
    .eq('platform', 'spotify')
    .maybeSingle()
  if (!conn?.access_token) {
    console.warn('no spotify token', userId)
    spotifyFail += items.length
    continue
  }
  let token = decrypt(conn.access_token)
  const exp = conn.token_expires ? new Date(conn.token_expires).getTime() : 0
  if (exp < Date.now() + 60_000 && conn.refresh_token) {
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
    if (tokenRes.ok) {
      const body = await tokenRes.json()
      token = body.access_token
    } else {
      console.warn('spotify refresh failed', userId, tokenRes.status)
    }
  }

  for (const item of items) {
    const resp = await fetch(`https://api.spotify.com/v1/playlists/${item.platform_id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: item.name }),
    })
    if (resp.ok || resp.status === 204) {
      spotifyOk++
      console.log('spotify', item.oldName, '→', item.name)
    } else {
      spotifyFail++
      const detail = await resp.text().catch(() => '')
      console.warn('spotify fail', item.name, resp.status, detail.slice(0, 120))
    }
    await sleep(250)
  }
}

console.log(`spotify renamed: ${spotifyOk}, failed: ${spotifyFail}`)
