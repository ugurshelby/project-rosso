import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

function loadEnv() {
  const raw = readFileSync('.env.local', 'utf8')
  const env = {}
  for (const line of raw.split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i < 1) continue
    env[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')
  }
  return env
}

async function main() {
  const env = loadEnv()
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Supabase URL or Service Key missing')
    process.exit(1)
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  // Get first user
  const { data: users, error: userErr } = await supabase.auth.admin.listUsers()
  if (userErr || !users.users.length) {
    console.error('No users found:', userErr)
    process.exit(1)
  }

  const userId = users.users[0].id
  console.log('Testing core RPCs for user:', userId, users.users[0].email)

  const coreRpcs = [
    { name: 'build_user_stats_pkg', params: { p_user_id: userId } },
    { name: 'build_user_pattern_pkg', params: { p_user_id: userId } },
    { name: 'build_user_period_pkg', params: { p_user_id: userId } },
    { name: 'build_user_taste_pkg', params: { p_user_id: userId } },
    { name: 'materialize_user_top_strips', params: { p_user_id: userId, p_limit: 20 } },
  ]

  for (const item of coreRpcs) {
    const start = Date.now()
    const { data, error } = await supabase.rpc(item.name, item.params)
    const elapsed = Date.now() - start
    if (error) {
      console.error(`❌ ${item.name} FAILED (${elapsed}ms):`, error.message)
    } else {
      console.log(`✅ ${item.name} SUCCESS (${elapsed}ms)`)
    }
  }
}

main().catch(console.error)
