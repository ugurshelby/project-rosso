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
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const

const AYLAR_KISA = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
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
  if (fark < DAKIKA) return 'Just now'

  if (fark < SAAT) {
    const dk = Math.floor(fark / DAKIKA)
    return `${dk} ${dk === 1 ? 'minute' : 'minutes'} ago`
  }

  if (fark < GUN) {
    const sa = Math.floor(fark / SAAT)
    return `${sa} ${sa === 1 ? 'hour' : 'hours'} ago`
  }

  if (fark < HAFTA) {
    const gun = Math.floor(fark / GUN)
    return `${gun} ${gun === 1 ? 'day' : 'days'} ago`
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
  if (fark < DAKIKA) return 'now'
  if (fark < SAAT) return `${Math.floor(fark / DAKIKA)}m`
  if (fark < GUN) return `${Math.floor(fark / SAAT)}h`
  if (fark < HAFTA) return `${Math.floor(fark / GUN)}d`

  const ayKisa = AYLAR_KISA[d.getMonth()]
  return d.getFullYear() === now.getFullYear()
    ? `${d.getDate()} ${ayKisa}`
    : `${d.getDate()} ${ayKisa} ${d.getFullYear()}`
}
