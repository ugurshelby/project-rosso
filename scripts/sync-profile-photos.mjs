/**
 * sync-profile-photos.mjs — test-fixtures/{erkek,kadin}/ altındaki 30 kullanıcının
 * profil fotoğraflarını Supabase Storage 'profile-photos' bucket'ına yükler
 * ve 'profile_photos' tablosuna kaydeder.
 *
 *   node scripts/sync-profile-photos.mjs
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const TEST_USERS_DIR = join(ROOT, 'test-fixtures')
const PROFILE_GROUPS = ['erkek', 'kadin']
const PHOTO_BUCKET = 'profile-photos'

const envRaw = readFileSync(join(ROOT, '.env.local'), 'utf8')
const env = {}
for (const line of envRaw.split('\n')) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
}

if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error('NEXT_PUBLIC_SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY eksik.')
  process.exit(1)
}

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

async function syncPhotos() {
  console.log('--- 1. social_profiles tablosundaki kullanıcıları çekiyoruz ---')
  const { data: dbProfiles, error: spErr } = await supabase
    .from('social_profiles')
    .select('user_id, username')

  if (spErr || !dbProfiles) {
    console.error('social_profiles okunamadı:', spErr)
    process.exit(1)
  }

  const userByUsername = new Map()
  for (const p of dbProfiles) {
    if (p.username) userByUsername.set(p.username.toLowerCase(), p.user_id)
  }
  console.log(`DB'de ${userByUsername.size} profil bulundu.`)

  let totalUploaded = 0
  let totalInserted = 0

  for (const group of PROFILE_GROUPS) {
    const groupPath = join(TEST_USERS_DIR, group)
    if (!existsSync(groupPath)) continue

    const dirs = readdirSync(groupPath).filter((u) => {
      const p = join(groupPath, u)
      return statSync(p).isDirectory() && existsSync(join(p, 'social.json'))
    })

    for (const dirName of dirs) {
      const userDir = join(groupPath, dirName)
      const socialPath = join(userDir, 'social.json')
      const social = JSON.parse(readFileSync(socialPath, 'utf8'))
      const username = social.username.toLowerCase()
      const userId = userByUsername.get(username)

      if (!userId) {
        console.warn(`⚠ ${username} DB'de bulunamadı, atlanıyor.`)
        continue
      }

      // Kullanıcının fotoğraflarını topla
      const files = readdirSync(userDir).filter(
        (f) => f.endsWith('.jpg') || f.endsWith('.jpeg') || f.endsWith('.png') || f.endsWith('.webp')
      )

      // Ana foto (örn: selin-arslan.jpg) önce, 2. foto sonra gelsin
      files.sort((a, b) => {
        if (a.includes('-2') && !b.includes('-2')) return 1
        if (!a.includes('-2') && b.includes('-2')) return -1
        return a.localeCompare(b)
      })

      console.log(`\n[${username}] (${userId}) ${files.length} fotoğraf işleniyor:`)

      let pos = 0
      for (const file of files) {
        const filePath = join(userDir, file)
        const fileBuffer = readFileSync(filePath)
        const ext = file.split('.').pop() || 'jpg'
        const storagePath = `${userId}/${pos === 0 ? 'main' : `photo-${pos}`}.${ext}`

        // 1. Storage'a upload (upsert)
        const { error: upErr } = await supabase.storage
          .from(PHOTO_BUCKET)
          .upload(storagePath, fileBuffer, {
            contentType: ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg',
            upsert: true,
          })

        if (upErr) {
          console.error(`  ✗ Storage upload hatası (${storagePath}):`, upErr.message)
          continue
        }
        totalUploaded++

        // 2. profile_photos tablosuna upsert / insert
        const isMain = pos === 0
        const { data: existing } = await supabase
          .from('profile_photos')
          .select('id')
          .eq('user_id', userId)
          .eq('storage_path', storagePath)
          .maybeSingle()

        if (existing) {
          await supabase
            .from('profile_photos')
            .update({ position: pos, is_main: isMain })
            .eq('id', existing.id)
        } else {
          const { error: insErr } = await supabase
            .from('profile_photos')
            .insert({
              user_id: userId,
              storage_path: storagePath,
              position: pos,
              is_main: isMain,
            })
          if (insErr) {
            console.error(`  ✗ DB insert hatası (${storagePath}):`, insErr.message)
          } else {
            totalInserted++
          }
        }

        console.log(`  ✓ ${file} → ${storagePath} (main: ${isMain}, pos: ${pos})`)
        pos++
      }
    }
  }

  console.log(`\n--- TAMAMLANDI: ${totalUploaded} fotoğraf yüklendi, ${totalInserted} DB kaydı açıldı. ---`)
}

syncPhotos().catch(console.error)
