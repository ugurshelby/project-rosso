import { permanentRedirect } from 'next/navigation'

/**
 * /migrate → /playlists kalıcı yönlendirme (FAZ UI-4, Efendim 2026-07-26 gece).
 *
 * ÖLÇÜLEN GERÇEK (§1.5): Taşıma işlevi 2026-07-11'de zaten /playlists içine
 * taşınmıştı — `MigratePanel` hem playlist detayında (tek) hem kütüphanede
 * (çoklu seçim, "Seç ve taşı" Araçlar bölümünde) çalışıyor. Bu /migrate sayfası
 * eski `MigrateClient`'ı kullanan TERK EDİLMİŞ ikinci giriş noktasıydı: hiçbir
 * menü/nav ona link vermiyordu (grep ile doğrulandı), yalnız URL elle yazılınca
 * ulaşılıyordu ve yeni akışla çakışan eski bir arayüz gösteriyordu.
 *
 * İki ayrı taşıma arayüzü drift'ini bitirmek için sayfa kalıcı yönlendirmeye
 * çevrildi. `permanentRedirect` → HTTP 308 (kalıcı, arama motoru/tarayıcı önbelleği
 * doğru davranır). `/migrate` `route-access.ts`'te korumalı kalır: giriş yapmamış
 * kullanıcı önce login'e, sonra /playlists'e düşer (doğru sıra).
 *
 * Not: Eski `MigrateClient` + alt bileşenleri (`components/migrate/*`) artık ölü
 * kod ama silinmedi — `migrate.module.css` yeni akışın da (platform-picker,
 * migration-card, grid-selector) paylaştığı stil dosyası; silmek regresyon riski
 * taşır, kapsam dışı. Tetik gelince ayrı temizlik.
 */
export default function MigratePage() {
  permanentRedirect('/playlists')
}
