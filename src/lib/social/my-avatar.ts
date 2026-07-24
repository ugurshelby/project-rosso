import 'server-only'

import { createClient } from '@/lib/supabase/server'

const SIGNED_URL_TTL = 60 * 60 // 1 saat

/**
 * Oturumdaki kullanıcının SOSYAL ana profil fotoğrafının signed URL'i.
 * Onboarding'de `profile-photos` private bucket'ına yüklenen ana foto (is_main),
 * `/profile` ve sidebar gibi yüzeylerde gösterilmek için. Yoksa null döner
 * (çağıran taraf auth metadata avatar'ına fallback yapar).
 */
export async function getMyMainPhotoUrl(userId: string): Promise<string | null> {
  try {
    const supabase = await createClient()
    const { data: photo } = await supabase
      .from('profile_photos')
      .select('storage_path')
      .eq('user_id', userId)
      .eq('is_main', true)
      .order('position', { ascending: true })
      .limit(1)
      .maybeSingle()

    const storagePath = photo?.storage_path
    if (!storagePath) return null

    // PERF-1 (2026-07-24): signed URL'i BOYUTLU üret. Ana foto ~256×256 kaynak
    // ama sidebar/liste avatarı 32-40px gösteriliyordu → 261KB jpg iniyordu
    // (Lighthouse LCP adayı). Transform signed URL'de üretim anında verilir
    // (sonradan URL'ye ekleme token'ı bozar). 128px = ~2× DPR retina + webp.
    const { data: signed } = await supabase.storage
      .from('profile-photos')
      .createSignedUrl(storagePath, SIGNED_URL_TTL, {
        transform: { width: 128, height: 128, resize: 'cover', quality: 80 },
      })
    return signed?.signedUrl ?? null
  } catch {
    return null
  }
}
