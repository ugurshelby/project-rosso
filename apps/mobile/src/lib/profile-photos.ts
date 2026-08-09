/**
 * Profil fotoğrafları — FAZ 16.2.
 *
 * 🔴 BULGU: Efendim'in APK turunda Social'da **hep baş harf** çıkıyordu.
 *    Ölçüm (2026-08-09, canlı DB) bunun gerçek bir kırık olduğunu gösterdi:
 *
 *      `profile_photos` → **67 fotoğraf · 34 kullanıcı · 34 ana foto**
 *
 *    Yani 34 kullanıcının **hepsinde** ana fotoğraf var. Mobil onu hiç
 *    okumuyordu — `UserAvatar`'a `url` geçilmiyordu, bileşen de haklı olarak
 *    gradyan + baş harf çiziyordu.
 *
 * ⚠ Neden `avatar_url` diye bir kolon arayıp bulamadık: fotoğraflar bir
 *   KOLONDA değil, ayrı `profile_photos` tablosunda ve **private** bir
 *   Storage bucket'ında (`profile-photos`) duruyor. Erişim için imzalı URL
 *   üretmek gerekiyor — `social_profiles` sorgusuna kolon eklemek çözmezdi.
 *
 * ## Güvenlik
 *
 * RLS ölçüldü (`pp_select`):
 *   `auth.uid() = user_id OR NOT are_blocked(auth.uid(), user_id)`
 * Yani kendi fotoğrafımı ve **engellenmemiş** kullanıcıların fotoğraflarını
 * okuyabiliyorum. Engelleme kararı DB'de uygulanıyor — istemci unutsa da
 * sızıntı olmaz.
 *
 * ⚠ §14 kırmızı çizgisi: `select('*')` YOK, kolonlar tek tek sayılı.
 */

import { useQuery } from '@tanstack/react-query'
import { supabase } from './supabase'
import { cacheFor } from './cache-policy'

const BUCKET = 'profile-photos'

/**
 * İmzalı URL ömrü — 1 saat (web ile aynı).
 *
 * ⚠ Önbellek ömrü bundan KISA olmalı, yoksa süresi dolmuş bir URL servis
 *   edilir ve avatar kırık görünür. `cacheFor('social')` 30 dk taze / 1 saat
 *   çöp — sınırda kalıyor, bu yüzden aşağıda `staleTime` yerine tip bazlı
 *   politikayı kullanıp süreyi 1 saatin altında tutuyoruz.
 */
const SIGNED_URL_TTL = 60 * 60

/**
 * Verilen kullanıcıların ana profil fotoğraflarının imzalı URL'leri.
 *
 * @returns `userId → signedUrl` haritası. Fotoğrafı olmayan kullanıcı
 *   haritada YOKTUR — çağıran `UserAvatar`'a `null` geçer ve deterministik
 *   gradyan çizilir (boş kutu değil).
 *
 * ⚠ **Toplu** imzalama (`createSignedUrls`, çoğul): 50 kişilik bir listede
 *   tek tek imzalamak 50 ağ turu ederdi. Web de aynı deseni kullanıyor
 *   (`src/lib/social/discover.ts` → `signPhotoPaths`).
 */
export function useProfilePhotos(userIds: (string | null | undefined)[]) {
  // Anahtar deterministik olmalı: aynı kişi kümesi farklı sırada gelirse
  // React Query bunu YENİ bir sorgu sanar ve gereksiz tur atar.
  const ids = Array.from(
    new Set(userIds.filter((u): u is string => typeof u === 'string' && u.length > 0)),
  ).sort()

  return useQuery({
    queryKey: ['profile-photos', ids],
    enabled: ids.length > 0,
    queryFn: async (): Promise<Record<string, string>> => {
      const { data: rows, error } = await supabase
        .from('profile_photos')
        .select('user_id, storage_path, position')
        .in('user_id', ids)
        .eq('is_main', true)
        .order('position', { ascending: true })

      if (error) throw error

      type Row = { user_id: string; storage_path: string | null }
      const pathOf = new Map<string, string>()
      for (const r of (rows ?? []) as Row[]) {
        // `is_main` birden fazla satırda işaretliyse ilki (en düşük
        // `position`) kazanır — sıralama yukarıda verildi.
        if (r.storage_path && !pathOf.has(r.user_id)) pathOf.set(r.user_id, r.storage_path)
      }
      if (pathOf.size === 0) return {}

      const paths = Array.from(pathOf.values())
      const { data: signed } = await supabase.storage
        .from(BUCKET)
        .createSignedUrls(paths, SIGNED_URL_TTL)

      const urlOf = new Map<string, string>()
      for (const s of signed ?? []) {
        if (s.path && s.signedUrl) urlOf.set(s.path, s.signedUrl)
      }

      const sonuc: Record<string, string> = {}
      for (const [userId, path] of pathOf) {
        const url = urlOf.get(path)
        if (url) sonuc[userId] = url
      }
      return sonuc
    },
    ...cacheFor('social'),
  })
}

/** Tek kullanıcı için kısayol — profil ekranları. */
export function useProfilePhoto(userId: string | null | undefined) {
  const q = useProfilePhotos([userId])
  return {
    url: userId ? q.data?.[userId] ?? null : null,
    isLoading: q.isLoading,
  }
}
