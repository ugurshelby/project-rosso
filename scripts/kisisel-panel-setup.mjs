/**
 * Kişisel Rosso — panel adımları (Vercel env + Supabase kayıt kapalı).
 *
 * Gerekli ortam değişkenleri ( .env.local veya shell ):
 *   OWNER_EMAIL              — zaten yerelde olmalı
 *   VERCEL_TOKEN             — https://vercel.com/account/tokens
 *   SUPABASE_ACCESS_TOKEN    — https://supabase.com/dashboard/account/tokens
 *
 *   node scripts/kisisel-panel-setup.mjs
 *   node scripts/kisisel-panel-setup.mjs --dry-run
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DRY = process.argv.includes('--dry-run')

const PROJECT_REF = 'jcnkhyqxvufctjzvxrcp'
const VERCEL_PROJECT = 'project-rosso'
const VERCEL_TEAM = 'team_4W2ZmCIqlmu53h0PAaDYdjpx'

function loadEnvFile() {
  const env = {}
  try {
    const raw = readFileSync(join(ROOT, '.env.local'), 'utf8')
    for (const line of raw.split('\n')) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
      if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
    }
  } catch {
    /* yok */
  }
  return env
}

const fileEnv = loadEnvFile()
const ownerEmail = (
  process.env.OWNER_EMAIL ||
  fileEnv.OWNER_EMAIL ||
  'holocraftai@gmail.com'
).trim()

const vercelToken = process.env.VERCEL_TOKEN || fileEnv.VERCEL_TOKEN
const supabaseToken =
  process.env.SUPABASE_ACCESS_TOKEN || fileEnv.SUPABASE_ACCESS_TOKEN

function fail(msg) {
  console.error(`\n✗ ${msg}`)
  process.exit(1)
}

async function vercelSetOwnerEmail() {
  if (!vercelToken) {
    fail(
      'VERCEL_TOKEN yok. Vercel → Account → Tokens → oluştur, .env.local\'e ekle.',
    )
  }

  const url = new URL(
    `https://api.vercel.com/v10/projects/${VERCEL_PROJECT}/env`,
  )
  url.searchParams.set('teamId', VERCEL_TEAM)
  url.searchParams.set('upsert', 'true')

  const body = {
    key: 'OWNER_EMAIL',
    value: ownerEmail,
    type: 'encrypted',
    target: ['production', 'preview'],
    comment: 'Kişisel Rosso — tek sahip kilidi',
  }

  if (DRY) {
    console.log('[dry-run] Vercel OWNER_EMAIL →', ownerEmail)
    return
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${vercelToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    fail(`Vercel env hatası ${res.status}: ${JSON.stringify(data)}`)
  }
  console.log('✓ Vercel OWNER_EMAIL ayarlandı (production + preview)')
}

async function supabaseDisableSignup() {
  if (!supabaseToken) {
    fail(
      'SUPABASE_ACCESS_TOKEN yok. Supabase → Account → Access Tokens → oluştur.',
    )
  }

  const url = `https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`
  const body = { disable_signup: true }

  if (DRY) {
    console.log('[dry-run] Supabase disable_signup → true')
    return
  }

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${supabaseToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    fail(`Supabase auth config hatası ${res.status}: ${JSON.stringify(data)}`)
  }
  console.log('✓ Supabase yeni kayıt kapalı (disable_signup: true)')
}

async function vercelRedeploy() {
  if (!vercelToken || DRY) {
    if (DRY) console.log('[dry-run] Vercel redeploy atlandı')
    return
  }

  const listUrl = new URL('https://api.vercel.com/v6/deployments')
  listUrl.searchParams.set('projectId', 'prj_4EcTprdXZHdhlnn6OQl9FmSFBf0q')
  listUrl.searchParams.set('teamId', VERCEL_TEAM)
  listUrl.searchParams.set('limit', '1')
  listUrl.searchParams.set('target', 'production')

  const listRes = await fetch(listUrl, {
    headers: { Authorization: `Bearer ${vercelToken}` },
  })
  const listData = await listRes.json().catch(() => ({}))
  const deploymentId = listData?.deployments?.[0]?.uid
  if (!deploymentId) {
    console.log('⚠ Son production deploy bulunamadı; env sonraki push\'ta geçerli olur')
    return
  }

  const redeployUrl = new URL(
    `https://api.vercel.com/v13/deployments/${deploymentId}/redeploy`,
  )
  redeployUrl.searchParams.set('teamId', VERCEL_TEAM)

  const res = await fetch(redeployUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${vercelToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  })

  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    console.log(`⚠ Redeploy başarısız ${res.status} — Vercel panelden manuel redeploy gerekebilir`)
    console.log(JSON.stringify(data))
    return
  }
  console.log('✓ Vercel production redeploy tetiklendi')
}

console.log('Kişisel Rosso panel kurulumu')
console.log(`  OWNER_EMAIL: ${ownerEmail}`)
console.log(`  Supabase ref: ${PROJECT_REF}`)
console.log('')

await vercelSetOwnerEmail()
await supabaseDisableSignup()
await vercelRedeploy()

console.log('')
console.log('Manuel (API yok):')
console.log('  • Spotify Developer Dashboard → User Management → allowlist yalnız sahip')
console.log('  • İsteğe bağlı: INACTIVE proje fhtbjdoizrshuozlphay silinebilir')
