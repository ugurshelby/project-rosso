/**
 * Türkçe-doğru büyük harf — SAF mantık, RN'e bağımlı DEĞİL (§14 test kuralı).
 *
 * 🔴 ÖLÇÜLMÜŞ HATA (2026-08-09, FAZ 13.1): Efendim'in cihazında Recap kart
 *    10/12'de `ŞEHRİME BOMBALAR` yerine **`SEHRIME BOMBALAR`** çıktı
 *    (kare `23:16:56`). Plan bunu "font fallback" diye not etmişti — ölçüm
 *    başka bir şey gösterdi:
 *
 *    `textTransform: 'uppercase'` React Native'de **locale'siz** çalışır.
 *    Android'in varsayılan kök locale'i çoğu cihazda `en-US`; orada:
 *      `ş` → `S`   (nokta/çengel kaybı)
 *      `i` → `I`   (Türkçe'de `İ` olmalı)
 *      `ı` → `I`   (doğru ama `i` ile ayırt edilemez hâle gelir)
 *
 *    Yani harf **kırpılmadı, dönüştürüldü**. Ölçekleme düzeltmesi bunu
 *    çözmezdi; kaynak farklı.
 *
 * ⚠ `toUpperCase()` de aynı hatayı yapar — `cover-fallback.test.ts:41`
 *   bunu zaten not etmişti. Doğru çağrı `toLocaleUpperCase('tr-TR')`.
 *
 * ⚠ `mobil-design.md` §5 / dashboard §4 zaten *"`textTransform: 'uppercase'`
 *   YASAK — metin zaten büyük yazılmış hâlde gelir"* diyordu. Kural vardı,
 *   üç stil onu çiğniyordu.
 */

/**
 * Metni Türkçe kurallarına göre büyütür.
 *
 * `İstanbul` → `İSTANBUL` (İ korunur) · `şehrime` → `ŞEHRİME`
 */
export function trUpper(s: string): string {
  return s.toLocaleUpperCase('tr-TR')
}

/** Türkçe küçük harf — `I` → `ı`, `İ` → `i`. */
export function trLower(s: string): string {
  return s.toLocaleLowerCase('tr-TR')
}
