// ---------------------------------------------------------------------------
// Göreli zaman biçimlendirme (Efendim'in isteği, 2026-08-06 testi).
//
// Eski davranış: aynı gün → "08.58", sonrası → "05.08". Efendim:
//   "İlk 24 saat 'X dakika/saat önce', bir günü geçince 'N gün önce',
//    bir haftayı geçince '5 Ağustos'."
//
// ⚠ Saf fonksiyon — `now` parametre olarak alınır ki test edilebilsin.
//   Date.now()'a bağlı olsaydı testler saate göre kırılgan olurdu.
// ---------------------------------------------------------------------------

const DAKIKA = 60_000
const SAAT = 60 * DAKIKA
const GUN = 24 * SAAT
const HAFTA = 7 * GUN

const AYLAR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
] as const

/**
 * ISO zaman damgasını Türkçe göreli metne çevirir.
 *
 * | geçen süre | çıktı |
 * |---|---|
 * | < 1 dk | "az önce" |
 * | < 1 sa | "12 dakika önce" |
 * | < 24 sa | "3 saat önce" |
 * | < 7 gün | "2 gün önce" |
 * | ≥ 7 gün | "5 Ağustos" (farklı yılsa "5 Ağustos 2025") |
 *
 * Geçersiz/boş girdi → boş string (çağıran yer güvenle basabilsin).
 * Gelecek tarih → "az önce" (saat kayması negatif fark üretebilir).
 */
export function formatRelativeTime(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''

  const fark = now.getTime() - d.getTime()
  if (fark < DAKIKA) return 'az önce'

  if (fark < SAAT) {
    const dk = Math.floor(fark / DAKIKA)
    return `${dk} dakika önce`
  }

  if (fark < GUN) {
    const sa = Math.floor(fark / SAAT)
    return `${sa} saat önce`
  }

  if (fark < HAFTA) {
    const gun = Math.floor(fark / GUN)
    return `${gun} gün önce`
  }

  // Bir haftayı geçti → doğrudan tarih.
  const ayAdi = AYLAR[d.getMonth()]
  return d.getFullYear() === now.getFullYear()
    ? `${d.getDate()} ${ayAdi}`
    : `${d.getDate()} ${ayAdi} ${d.getFullYear()}`
}

/**
 * Sohbet listesi gibi DAR alanlar için kısa biçim.
 * "3 sa", "2 gün", "5 Ağu" — kart yüksekliğini bozmaz.
 */
export function formatRelativeTimeShort(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''

  const fark = now.getTime() - d.getTime()
  if (fark < DAKIKA) return 'şimdi'
  if (fark < SAAT) return `${Math.floor(fark / DAKIKA)} dk`
  if (fark < GUN) return `${Math.floor(fark / SAAT)} sa`
  if (fark < HAFTA) return `${Math.floor(fark / GUN)} gün`

  const ayKisa = AYLAR[d.getMonth()].slice(0, 3)
  return d.getFullYear() === now.getFullYear()
    ? `${d.getDate()} ${ayKisa}`
    : `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`
}
