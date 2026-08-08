import 'server-only'

import { cache } from 'react'
import { unstable_cache } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

const SIGNED_URL_TTL = 60 * 60 // 1 saat

/**
 * Önbellek ömrü — imzalı URL'in TTL'inden KISA olmak ZORUNDA.
 *
 * 45 dk < 60 dk: önbellekten dönen URL en kötü durumda 15 dakika daha geçerli
 * kalır. Eşit ya da uzun tutulsaydı, süresi tam dolmuş bir URL servis edilir ve
 * avatar kırık görünürdü.
 */
const AVATAR_CACHE_TTL = 45 * 60 // 45 dakika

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
/** Asıl iş: DB'den path oku + Storage'dan imzalı URL üret (iki tur). */
async function fetchMyMainPhotoUrl(
  userId: string,
  size: number,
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

/**
 * 2026-07-30 (Aşama 1, Bulgu 0.2-C) — iki katmanlı önbellek.
 *
 * SORUN: Bu fonksiyon 28 dashboard sayfasının HEPSİNDE, her gezinmede iki tur
 * ödüyordu: `profile_photos` okuması + Storage `createSignedUrl` çağrısı
 * (~50-150 ms). Oysa ürettiği URL **1 saat** geçerli — saatte bir üretilse
 * yeterdi, her tıklamada değil.
 *
 * KATMAN 1 · `unstable_cache` (istekler ARASI, 45 dk): asıl iş burada saklanır.
 * Anahtar `[userId, size]` — boyut çağıran tarafa göre değişiyor (sidebar 128,
 * ayarlar daha büyük), bu yüzden anahtarın parçası olmak ZORUNDA; yoksa ayarlar
 * sayfası sidebar'ın küçük URL'ini alır ve bulanık çizer.
 *
 * KATMAN 2 · `cache()` (istek İÇİ): aynı render'da layout + sayfa ikisi de
 * çağırırsa tek sonucu paylaşırlar.
 *
 * ⚠ TTL sırası kritik: 45 dk < 60 dk (bkz. `AVATAR_CACHE_TTL` notu).
 *
 * ⚠ Kullanıcı fotoğrafını DEĞİŞTİRİRSE eski URL en fazla 45 dk daha görünür.
 * Kabul edilebilir: fotoğraf değişimi nadir, ve yükleme akışı `revalidatePath`
 * ile sayfayı zaten tazeliyor. Anında yansıma gerekirse `revalidateTag`
 * eklenmeli — bugün gerekmedi.
 */
export const getMyMainPhotoUrl = cache(
  async (userId: string, size = 128): Promise<string | null> =>
    unstable_cache(
      () => fetchMyMainPhotoUrl(userId, size),
      ['my-main-photo', userId, String(size)],
      { revalidate: AVATAR_CACHE_TTL },
    )(),
)
