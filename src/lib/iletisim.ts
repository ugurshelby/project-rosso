import { SITE_IDENTITY } from './site-identity'

/**
 * İletişim adresleri — `site-identity.ts`e bağlı ince katman.
 *
 * ─── Tarihçe (neden bu dosya var) ───────────────────────────────────────
 * 2026-08-19 refine taramasında yakalandı: `/help` `destek@rosso.app`,
 * `/privacy` `privacy@rosso.app` gösteriyordu. **`rosso.app` bize ait
 * değil** — `docs/reference/mobil-ekran-denetimi-2026-08-05.md`'de
 * ölçülmüş: o alan adı Ema Health S.r.l. adlı başka bir şirkete ait.
 * Kullanıcı KVKK talebini yabancı bir şirkete yazıyordu.
 *
 * ─── Şimdi (2026-10-12) ─────────────────────────────────────────────────
 * Alan adı kesinleşti (`project-rosso.site`) ve adres artık tek bir
 * sabitte. Eskiden adres env'den okunuyor, tanımsızken `null` dönüyordu;
 * env'in sitenin geri kalanından FARKLI bir adres göstermesi mümkündü.
 * Artık env okunmaz: destek, gizlilik/KVKK başvurusu ve footer aynı
 * adrese gider. Fonksiyonlar çağıran kodu bozmamak için korunuyor.
 */

/** Genel destek adresi. */
export function destekEpostasi(): string {
  return SITE_IDENTITY.email
}

/**
 * KVKK / gizlilik başvuru adresi.
 *
 * Ayrı bir kutu şu an yok: tek kişilik projede tek kanal. Ayrışması
 * gerekirse yalnız bu fonksiyon değişir, sayfalar etkilenmez.
 */
export function gizlilikEpostasi(): string {
  return SITE_IDENTITY.email
}
