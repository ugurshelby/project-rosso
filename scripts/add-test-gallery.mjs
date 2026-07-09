// maya_rock'a galeri testi için 2 ek foto ekler (kaydırma testi).
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const env = {}
for (const l of readFileSync(join(ROOT, '.env.local'),'utf8').split('\n')) { const m=l.match(/^([A-Z0-9_]+)=(.*)$/); if(m) env[m[1]]=m[2].trim() }
const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth:{persistSession:false} })
const IMG = join(ROOT,'test-profiles','images')

const { data: prof } = await sb.from('social_profiles').select('user_id').eq('username','maya_rock').single()
const uid = prof.user_id
const extra = ['kız (2).jfif','kız (3).jfif']
let pos = 1
for (const img of extra) {
  const path = `${uid}/extra-${pos}.jpg`
  await sb.storage.from('profile-photos').upload(path, readFileSync(join(IMG,img)), { contentType:'image/jpeg', upsert:true })
  const { count } = await sb.from('profile_photos').select('id',{count:'exact',head:true}).eq('user_id',uid).eq('storage_path',path)
  if ((count??0)===0) await sb.from('profile_photos').insert({ user_id:uid, storage_path:path, position:pos, is_main:false })
  console.log(`  + ${path}`); pos++
}
console.log('maya_rock artık 3 fotoğraflı — galeri kaydırma test edilebilir.')
