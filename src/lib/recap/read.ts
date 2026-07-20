import 'server-only'

/**
 * Recap okuma katmanı — BOŞ KABUK (2026-07-20, Efendim kararı).
 *
 * Efendim: *"Tüm recap ekranlarını sil, hepsini... Veri de silinsin, onu da
 * kurgulayacağım baştan. Tablo da gitsin."*
 *
 * Migration 0117 recap veri katmanını düşürdü: `recaps` + `recap_views`
 * tabloları, `build_recap`, `get_recap_by_label`, `list_recaps`,
 * `get_latest_*`, `get_yearly_*` (6 adet), `recap_*_archetype` (5 adet).
 *
 * Bu dosya SİLİNMEDİ çünkü üç sayfa hâlâ import ediyor ve Efendim
 * *"recap sayfası birebir aynı kalsın"* dedi:
 *   · /recap liste sayfası
 *   · /dashboard hızlı erişim kartları
 *   · components/recap/archive-by-year
 *
 * Fonksiyonlar artık boş döner → sayfalar kendi "henüz recap yok" boş
 * durumlarını gösterir. Bu bilinçli: hata fırlatılmaz, sayfa çökmez.
 *
 * ⚠ YENİ MİMARİ KURULURKEN: bu dosya bir SÖZLEŞME DEĞİLDİR. Eski payload
 *   şeması (RecapPayload vb.) bilinçli olarak SİLİNDİ — yeni şema sıfırdan
 *   tasarlanacak, buradaki tiplere uymak zorunda değil.
 */

/** Liste/arşiv kartlarının ihtiyaç duyduğu asgari şekil. */
export interface RecapSummary {
  id: string
  period_type: string
  period_label: string
  period_start: string
  period_end: string
  status: string
  generated_at: string
}

/**
 * En son aylık recap.
 * Veri katmanı düşürüldü (0117) → her zaman null.
 *
 * Dönüş tipi bilinçli olarak `RecapSummary | null` — düz `null` yazılırsa
 * TypeScript çağıran tarafta `never`'a daraltıp sayfalardaki mevcut
 * `recap ? … : …` bloklarını hataya düşürür. Efendim'in "recap sayfası
 * birebir aynı kalsın" şartı gereği o sayfalara dokunulmuyor.
 */
export async function getLatestMonthlyRecap(_userId: string): Promise<RecapSummary | null> {
  return null
}

/**
 * En son yıllık recap.
 * Veri katmanı düşürüldü (0117) → her zaman null.
 */
export async function getLatestYearlyRecap(_userId: string): Promise<RecapSummary | null> {
  return null
}

/**
 * Dönem tipine göre recap arşivi.
 * Veri katmanı düşürüldü (0117) → her zaman boş liste.
 */
export async function listRecaps(
  _userId: string,
  _periodType: 'month' | 'year',
): Promise<RecapSummary[]> {
  return []
}
