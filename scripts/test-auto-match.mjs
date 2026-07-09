/**
 * test-auto-match.mjs — Mesajlaşma/eşleşme testini kolaylaştırır.
 *
 * Senin hesabın (holocraftai@gmail.com / ugur) ile test kullanıcıları arasında:
 *   1) Senin gönderdiğin BEKLEYEN match_request'leri otomatik KABUL eder
 *      (test kullanıcısı adına) → conversation açılır.
 *   2) Ek olarak, uyumlu (karşı cinsiyet) test kullanıcılarıyla karşılıklı takip
 *      + açık conversation kurar → direkt mesajlaşmayı hemen test edebilirsin.
 *   3) Her conversation'a test kullanıcısından bir "merhaba" mesajı ekler.
 *
 * Yalnız @rosso-test.local kullanıcılarına dokunur. Idempotent (tekrar çalışsa
 * çift kayıt olmaz — ON CONFLICT / kontrol).
 *
 * Kullanım: node scripts/test-auto-match.mjs
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const env = {}
for (const line of readFileSync(join(ROOT, '.env.local'), 'utf8').split('\n')) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim()
}
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const MY_EMAIL = 'holocraftai@gmail.com'

function orderedPair(a, b) { return a < b ? [a, b] : [b, a] }

async function main() {
  // Benim profilim
  const { data: meAuth } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  const me = (meAuth?.users ?? []).find(u => u.email === MY_EMAIL)
  if (!me) { console.error(`${MY_EMAIL} bulunamadı.`); process.exit(1) }
  const { data: myProfile } = await supabase.from('social_profiles')
    .select('user_id, gender, gender_pref').eq('user_id', me.id).single()
  if (!myProfile) { console.error('Sosyal profilin yok (önce onboarding).'); process.exit(1) }
  console.log(`Sen: ${myProfile.user_id} (${myProfile.gender})`)

  // Uyumlu test kullanıcıları (karşı cinsiyet filtresi + is_test)
  const testUsers = (meAuth.users ?? []).filter(u => u.email?.endsWith('@rosso-test.local'))
  const { data: testProfiles } = await supabase.from('social_profiles')
    .select('user_id, username, gender, gender_pref')
    .in('user_id', testUsers.map(u => u.id))

  const compatible = (testProfiles ?? []).filter(p =>
    (myProfile.gender_pref.length === 0 || p.gender === myProfile.gender_pref[0] || myProfile.gender_pref.includes(p.gender)) &&
    (p.gender_pref.length === 0 || p.gender_pref.includes(myProfile.gender)),
  )
  console.log(`Uyumlu test kullanıcısı: ${compatible.length}`)

  // 1) Bekleyen match_request'leri (benden) kabul et
  const { data: pending } = await supabase.from('match_requests')
    .select('id, sender_id, receiver_id')
    .eq('sender_id', me.id).eq('status', 'pending')
  for (const req of pending ?? []) {
    await supabase.from('match_requests')
      .update({ status: 'accepted', resolved_at: new Date().toISOString() })
      .eq('id', req.id)
    await ensureConversation(me.id, req.receiver_id, 'match')
    console.log(`  ✓ match kabul: ${req.receiver_id}`)
  }

  // 2) Uyumlu herkes için karşılıklı takip + conversation + merhaba mesajı
  for (const p of compatible) {
    // karşılıklı takip
    await supabase.from('follows').upsert(
      [{ follower_id: me.id, followee_id: p.user_id },
       { follower_id: p.user_id, followee_id: me.id }],
      { onConflict: 'follower_id,followee_id', ignoreDuplicates: true },
    )
    const convId = await ensureConversation(me.id, p.user_id, 'mutual_follow')
    // test kullanıcısından bir merhaba (idempotent: zaten mesajı varsa ekleme)
    const { count } = await supabase.from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('conversation_id', convId).eq('sender_id', p.user_id)
    if ((count ?? 0) === 0) {
      await supabase.from('messages').insert({
        conversation_id: convId, sender_id: p.user_id,
        body: `Merhaba! Ben ${p.username}. Ortak zevklerimiz için mesajlaşmayı test edebiliriz. 🎵`,
      })
    }
    console.log(`  ✓ ${p.username} ile karşılıklı takip + sohbet hazır`)
  }

  console.log('\nBitti. /messages sayfanda sohbetler görünecek.')
}

async function ensureConversation(a, b, via) {
  const [ua, ub] = orderedPair(a, b)
  const { data: existing } = await supabase.from('conversations')
    .select('id').eq('user_a', ua).eq('user_b', ub).maybeSingle()
  if (existing) {
    await supabase.from('conversations').update({ status: 'active' }).eq('id', existing.id)
    return existing.id
  }
  const { data: created } = await supabase.from('conversations')
    .insert({ user_a: ua, user_b: ub, opened_via: via, status: 'active' })
    .select('id').single()
  return created.id
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1) })
