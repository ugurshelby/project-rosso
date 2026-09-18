/**
 * Tek migration dosyasını canlı Postgres'e uygular (service role REST DDL yapamaz).
 *
 *   node scripts/db-migration-uygula.mjs 0282_kisisel_auth_kayit_kapisi.sql
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const file = process.argv[2]
if (!file) {
  console.error('Kullanım: node scripts/db-migration-uygula.mjs <dosya.sql>')
  process.exit(1)
}

const envRaw = readFileSync(join(ROOT, '.env.local'), 'utf8')
const env = {}
for (const line of envRaw.split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
}

const password = env.DATABASE_PASSWORD
const url = env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const refMatch = url.match(/https:\/\/([^.]+)\.supabase\.co/)
const ref = refMatch?.[1]
if (!password || !ref) {
  console.error('DATABASE_PASSWORD veya NEXT_PUBLIC_SUPABASE_URL eksik (.env.local).')
  process.exit(1)
}

const sqlPath = join(ROOT, 'supabase', 'migrations', file)
const sql = readFileSync(sqlPath, 'utf8')

const hosts = [
  `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-1-eu-west-2.pooler.supabase.com:5432/postgres`,
  `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-1-eu-west-2.pooler.supabase.com:6543/postgres`,
  `postgresql://postgres:${encodeURIComponent(password)}@db.${ref}.supabase.co:5432/postgres`,
  `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-0-eu-central-1.pooler.supabase.com:5432/postgres`,
  `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-0-eu-west-1.pooler.supabase.com:5432/postgres`,
]

let lastErr
for (const connectionString of hosts) {
  const client = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } })
  try {
    await client.connect()
    await client.query(sql)
    await client.end()
    console.log(`✓ Uygulandı: ${file}`)
    process.exit(0)
  } catch (err) {
    lastErr = err
    try {
      await client.end()
    } catch {
      /* */
    }
  }
}

console.error(`✗ Bağlantı/uygulama hatası: ${lastErr?.message ?? lastErr}`)
process.exit(1)
