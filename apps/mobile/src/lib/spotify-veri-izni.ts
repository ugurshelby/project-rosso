import type { Session } from '@supabase/supabase-js'

/**
 * Spotify ile GİRDİ ama veri bağlamadı mı? (2026-08-26, refine turu)
 *
 * ─── Ölçülmüş boşluk ──────────────────────────────────────────────────
 * Web'de bu durum BACKEND TURU'nda (2026-08-25) karşılandı:
 * `spotify_veri_izni_gerekli` uyarısı — Spotify ile giren ama veri
 * bağlantısı olmayan kullanıcıya durumu bilen özel bir çağrı gösterir.
 * Mobilde bu durum hiç karşılanmamıştı; mobil giriş ekranı AYNI sağlayıcı
 * bayrağını okuyor (`resolveAuthProviders`), yani panel açıldığı gün web
 * kullanıcısı açıklayıcı bir mesaj görürken mobil kullanıcı sessizce boş
 * dashboard'a düşecekti.
 *
 * Saf fonksiyon olarak ayrıldı ki mantık, bileşen render edilmeden
 * (Supabase/React Query bağlamı kurulmadan) test edilebilsin.
 */
export function spotifyVeriIzniGerekliMi(
  identities: Session['user']['identities'] | undefined,
  veriBaglantisiVar: boolean,
  platformlarYukleniyor: boolean,
): boolean {
  if (platformlarYukleniyor) return false
  const spotifyIleGirdi = (identities ?? []).some((i) => i.provider === 'spotify')
  return spotifyIleGirdi && !veriBaglantisiVar
}
