import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const raw = readFileSync('.env.local', 'utf8')
const env = {}
for (const line of raw.split('\n')) {
  const t = line.trim()
  if (!t || t.startsWith('#')) continue
  const i = t.indexOf('=')
  if (i < 1) continue
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')
}

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

async function run() {
  const { data: users } = await supabase.auth.admin.listUsers()
  const user = users.users.find((u) => u.email === env.ROSSO_EMAIL)
  console.log('User found:', user ? user.id : 'no')
  if (!user) return

  const { data: augustRecap } = await supabase
    .from('recaps')
    .select('*')
    .eq('user_id', user.id)
    .eq('period_label', 'August 2026')
    .single()

  const { data: yearlyRecap } = await supabase
    .from('recaps')
    .select('*')
    .eq('user_id', user.id)
    .eq('period_label', '2025')
    .single()

  console.log('August 2026 payload keys:', Object.keys(augustRecap?.payload || {}))
  console.log('August 2026 cover:', augustRecap?.payload?.cover)
  console.log('2025 payload keys:', Object.keys(yearlyRecap?.payload || {}))
  console.log('2025 cover:', yearlyRecap?.payload?.cover)
}

run().catch(console.error)
