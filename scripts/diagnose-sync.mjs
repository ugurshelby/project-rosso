import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'

const env = {}
for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
}

const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
const OWNER_ID = '08850f96-e0fc-4d85-99a9-c4ba1fb09462'

const { data: strips } = await sb
  .from('user_top_strips')
  .select('*')
  .eq('user_id', OWNER_ID)
  .order('rank', { ascending: true })

console.log('Total strips count:', strips?.length)
if (strips?.length) {
  const nowStrips = strips.filter(s => s.strip === 'now')
  const evergreenStrips = strips.filter(s => s.strip === 'evergreen')
  console.log('Now (Right Now) count:', nowStrips.length)
  console.log('Computed at:', nowStrips[0]?.computed_at)
  console.log('Top 5 Now tracks:', nowStrips.slice(0, 5).map(s => ({ rank: s.rank, title: s.title, artist: s.artist, weight: s.weight })))

  console.log('\nEvergreen count:', evergreenStrips.length)
  console.log('Top 5 Evergreen tracks:', evergreenStrips.slice(0, 5).map(s => ({ rank: s.rank, title: s.title, artist: s.artist, weight: s.weight })))
}
