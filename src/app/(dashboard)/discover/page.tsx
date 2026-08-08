import { permanentRedirect } from 'next/navigation'

/**
 * `/discover` → `/social` (301 kalıcı yönlendirme).
 *
 * Keşif ve Mesajlar 2026-08-07'de `/social` altında birleşti (Efendim kararı).
 * Bu dosya **yer imi ve paylaşılan linkler kırılmasın** diye duruyor —
 * silinirse eski bağlantılar 404 verirdi.
 *
 * `permanentRedirect` (308) kullanılıyor: arama motorları ve tarayıcılar
 * yeni adresi kalıcı olarak öğrensin.
 */
export default function DiscoverRedirect() {
  permanentRedirect('/social')
}
