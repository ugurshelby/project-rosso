/**
 * add-playlists-to-existing-test-users.mjs — MEVCUT test profillerine playlist ekler.
 *
 * FAZ TEST-PLAYLIST (Efendim onayı 2026-07-27). §1.5 ölçüldü: 30 test kullanıcısı
 * (@rosso-test.local) DB'de ZATEN VAR (profil + 6.568 play_events tam), yalnız
 * playlist eksik (0/30) + featured_playlist_id NULL. Ayrıca test kullanıcılarının
 * GERÇEK kullanıcılarla 3 sohbeti var → tam seed'in --purge'ü o sohbetleri CASCADE
 * ile SİLERDİ (geri alınamaz veri kaybı). Bu yüzden kullanıcıları silip yeniden
 * kurmuyoruz — SADECE eksik playlist'i ekliyoruz.
 *
 * Bu betik auth/profil/play_events'e DOKUNMAZ. Yalnız:
 *   playlists + playlist_tracks yazar, social_profiles.featured_playlist_id atar.
 * Playlist içeriği kullanıcının KENDİ play_events track'lerinden türer (DB'de
 * kesin var olanlar — fixture'a bağlı değil, §1.5).
 *
 * Idempotent değil ama güvenli: zaten playlist'i olan kullanıcıyı ATLAR (çift
 * eklemez). İkinci çalıştırma yalnız playlist'siz kalanları tamamlar.
 *
 * Kullanım: node scripts/add-playlists-to-existing-test-users.mjs
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { buildProfilePlaylists } from './lib/build-test-playlists.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')

const envRaw = readFileSync(join(ROOT, '.env.local'), 'utf8')
const env = {}
for (const line of envRaw.split('\n')) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim()
}

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const TEST_DOMAIN = '@rosso-test.local'

async function main() {
  // 1) Mevcut test kullanıcıları (auth.users email ile).
  const { data: usersList, error: uErr } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  if (uErr) throw new Error(`listUsers: ${uErr.message}`)
  const testUsers = (usersList?.users ?? []).filter((u) => u.email?.endsWith(TEST_DOMAIN))
  console.log(`— ${testUsers.length} test kullanıcısı bulundu —`)

  let added = 0
  let skipped = 0
  let failed = 0

  for (const u of testUsers) {
    try {
      // 2) Profil (username + mevcut playlist + platform).
      const { data: prof } = await supabase
        .from('social_profiles')
        .select('user_id, username, featured_playlist_id')
        .eq('user_id', u.id)
        .maybeSingle()
      if (!prof) { console.log(`  ⤳ ${u.email}: profil yok, atlandı`); skipped++; continue }

      // Zaten playlist'i var mı? (idempotent güvenlik — çift ekleme)
      const { count: existing } = await supabase
        .from('playlists')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', u.id)
      if ((existing ?? 0) > 0) {
        console.log(`  = ${prof.username}: zaten ${existing} playlist var, atlandı`)
        skipped++
        continue
      }

      // 3) Kullanıcının GERÇEK track'leri (play_events → tracks). Playlist
      //    içeriği bunlardan türer — DB'de kesin var (playlist_tracks FK güvenli).
      const { data: peRows } = await supabase
        .from('play_events')
        .select('track_id, platform, tracks(title, artists, genres)')
        .eq('user_id', u.id)
        .limit(2000)
      const trackMap = new Map() // "title|artist0" → track_id
      const trackObjs = []
      for (const r of peRows ?? []) {
        const t = r.tracks
        if (!t || !t.title || !t.artists?.length) continue
        const key = `${t.title.toLowerCase()}|${t.artists[0].toLowerCase()}`
        if (!trackMap.has(key)) {
          trackMap.set(key, r.track_id)
          trackObjs.push({ title: t.title, artists: t.artists, genres: t.genres })
        }
      }
      if (trackObjs.length === 0) { console.log(`  ⤳ ${prof.username}: track yok, atlandı`); skipped++; continue }

      const platform = (peRows?.[0]?.platform) ?? 'spotify'
      const playlistDefs = buildProfilePlaylists(prof.username, trackObjs, platform)

      // 4) Playlist'leri yaz.
      let featuredId = null
      let plCount = 0
      for (const def of playlistDefs) {
        const { data: pl, error: plErr } = await supabase
          .from('playlists')
          .insert({
            user_id: u.id,
            platform: def.platform,
            name: def.name,
            description: def.description,
            is_public: def.is_public,
            track_count: def.track_keys.length,
          })
          .select('id')
          .single()
        if (plErr) throw new Error(`playlist (${def.name}): ${plErr.message}`)

        const ptRows = []
        let pos = 0
        for (const key of def.track_keys) {
          const tid = trackMap.get(key)
          if (!tid) continue
          ptRows.push({ playlist_id: pl.id, track_id: tid, position: pos++ })
        }
        if (ptRows.length) {
          const { error: ptErr } = await supabase.from('playlist_tracks').insert(ptRows)
          if (ptErr) throw new Error(`playlist_tracks (${def.name}): ${ptErr.message}`)
        }
        if (ptRows.length !== def.track_keys.length) {
          await supabase.from('playlists').update({ track_count: ptRows.length }).eq('id', pl.id)
        }
        if (def.is_featured) featuredId = pl.id
        plCount++
      }

      // 5) featured_playlist_id ata (yoksa).
      if (featuredId && !prof.featured_playlist_id) {
        const { error: fErr } = await supabase
          .from('social_profiles')
          .update({ featured_playlist_id: featuredId })
          .eq('user_id', u.id)
        if (fErr) throw new Error(`featured: ${fErr.message}`)
      }

      console.log(`  ✓ ${prof.username}: ${plCount} playlist${featuredId ? ' (+featured)' : ''}`)
      added++
    } catch (e) {
      console.error(`  ✗ ${u.email}: ${e.message}`)
      failed++
    }
  }

  console.log(`\nBitti. Eklendi: ${added}, atlandı: ${skipped}, başarısız: ${failed}.`)
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1) })
