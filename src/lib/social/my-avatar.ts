import 'server-only'

import { createClient } from '@/lib/supabase/server'

const SIGNED_URL_TTL = 60 * 60 // 1 saat

/**
 * Oturumdaki kullanıcının SOSYAL ana profil fotoğrafının signed URL'i.
 * Onboarding'de `profile-photos` private bucket'ına yüklenen ana foto (is_main),
 * `/profile` ve sidebar gibi yüzeylerde gösterilmek için. Yoksa null döner
 * (çağıran taraf auth metadata avatar'ına fallback yapar).
 *
 * @param size - Transform genişlik/yükseklik (px). PERF-1 (2026-07-24): sidebar'da
 * 32-40px gösterim için 128px sabitlenmişti (~2× DPR retina). 2026-07-30: Ayarlar
 * sayfasındaki hesap kartı aynı 128px'i daha büyük (56-80px) çizince bulanıklaşıyordu
 * — çağıran taraf artık kendi gösterim boyutuna göre `size` geçer (bkz. `settings/page.tsx`).
 */
export async function getMyMainPhotoUrl(
  userId: string,
  size = 128,
): Promise<string | null> {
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

    // Transform signed URL'de üretim anında verilir (sonradan URL'ye ekleme
    // token'ı bozar). Kaynak foto ~256×256 — `size` bunun üstüne çıkarsa
    // Supabase image transform kaynağı büyütmez, olduğu gibi döner (upscale yok).
    const { data: signed } = await supabase.storage
      .from('profile-photos')
      .createSignedUrl(storagePath, SIGNED_URL_TTL, {
        transform: { width: size, height: size, resize: 'cover', quality: 80 },
      })
    return signed?.signedUrl ?? null
  } catch {
    return null
  }
}
