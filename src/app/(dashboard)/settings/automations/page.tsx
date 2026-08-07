import { permanentRedirect } from 'next/navigation'

/**
 * `/settings/automations` → `/playlists/create` (308 kalıcı yönlendirme).
 *
 * Efendim kararı (2026-08-07): Playlists hero'sundaki **Create** kartı
 * bu sayfayı açıyor — üstte manuel oluşturma, altta otomasyon kartları.
 *
 * ⚠ Ayarlar bento'sundaki "Otomasyonlar" kartı da KALDIRILDI: iki yerden
 *   aynı sayfaya girmek, "Playlist oluştur" ve "Otomasyonlar" düğmelerinin
 *   ikisinin de aynı yere gitmesi hatasının tekrarı olurdu.
 */
export default function AutomationsRedirect() {
  permanentRedirect('/playlists/create')
}
