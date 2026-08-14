/**
 * Recap dönem etiketini EKRANDA Türkçeleştirir.
 *
 * 🔴 NEDEN GÖSTERİM KATMANINDA, VERİTABANINDA DEĞİL
 *
 * `recaps.period_label` İngilizce üretiliyor: migration 0122
 * (`to_char(date_trunc('month', …), 'TMMonth YYYY')`). `TM` yerelleştirme ister
 * ama sunucunun `lc_time` ayarı `en_US.UTF-8` → "July 2026".
 *
 * ⚠ Bu alan yalnız bir etiket DEĞİL, aynı zamanda **URL anahtarı**
 * (`/recap/July%202026`) ve **kapak sanatı tohumu** (`${userId}:${periodLabel}`).
 * Canlıda 214 aylık kayıt bu değerle duruyor. DB'yi değiştirmek tüm mevcut
 * recap linklerini kırar ve kapak görsellerini değiştirir.
 *
 * Efendim'in kararı (2026-08-14, kullanıcı testi Ş-17): **yalnız gösterimde çevir.**
 * URL'ler, DB ve tohum olduğu gibi kalır; kullanıcı Türkçe görür.
 *
 * Not: Kartların İÇİ zaten Türkçeydi ("TEMMUZ", "ARALIK") — bu yüzden aynı
 * ekranda "July 2026" ile "TEMMUZ" yan yana duruyordu.
 */

const AY_TR: Record<string, string> = {
  january: 'Ocak',
  february: 'Şubat',
  march: 'Mart',
  april: 'Nisan',
  may: 'Mayıs',
  june: 'Haziran',
  july: 'Temmuz',
  august: 'Ağustos',
  september: 'Eylül',
  october: 'Ekim',
  november: 'Kasım',
  december: 'Aralık',
}

/**
 * Tek bir ay adını çevirir. Tanınmayan değer (zaten Türkçe ya da beklenmedik)
 * OLDUĞU GİBİ döner — sessizce bozmaz.
 */
export function ayAdiTr(ay: string): string {
  return AY_TR[ay.trim().toLowerCase()] ?? ay
}

/**
 * Dönem etiketinin tamamını çevirir.
 * - `'July 2026'` → `'Temmuz 2026'`
 * - `'2025'`      → `'2025'`   (yıllık; dokunulmaz)
 * - `'Temmuz 2026'` → `'Temmuz 2026'` (zaten Türkçe; dokunulmaz)
 */
export function donemEtiketiTr(label: string): string {
  const parts = label.trim().split(/\s+/)
  if (parts.length < 2) return label
  const ay = ayAdiTr(parts[0])
  return [ay, ...parts.slice(1)].join(' ')
}
