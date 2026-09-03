/**
 * Biçimlendirme yardımcıları — Türkçe, tabular sayı disiplini.
 * Otorite: dashboard-design.md §3.5 "Sayılar veri gibi dizilir" —
 * mono + tabular-nums, `tr-TR` binlik ayraç (278.923).
 *
 * ⚠ Sayı biçimi TEK yerden gelir. Ekranlarda `new Intl.NumberFormat` kurmak
 * yasak değil ama gereksiz: her ekranda ayrı kurmak hem maliyetli hem de
 * ayraç/dil sapmasına açık (bir ekran `tr-TR` unutur, sayı `278,923` olur).
 */

/** Modül seviyesinde TEK kurulum — her çağrıda yeniden kurulmaz. */
const NUMBER_FORMAT = new Intl.NumberFormat('en-US')

/** 278923 → "278.923" */
export function formatNumber(value: number | string | null | undefined): string {
  const n = Number(value ?? 0)
  if (!Number.isFinite(n)) return '0'
  return NUMBER_FORMAT.format(Math.round(n))
}

/** 0.9485 → "95%" */
export function formatPercent(ratio: number | string | null | undefined): string {
  const n = Number(ratio ?? 0)
  if (!Number.isFinite(n)) return '0%'
  return `${Math.round(n * 100)}%`
}

/** Already-percent value (percentage: 100.0 → "100%") */
export function formatPercentValue(value: number | string | null | undefined): string {
  const n = Number(value ?? 0)
  if (!Number.isFinite(n)) return '0%'
  return `${Math.round(n)}%`
}

/**
 * Milisaniye → saat. Büyük istatistiklerde kullanılır ("16.756.418.085 ms"
 * kimseye bir şey anlatmaz, "4.654 saat" anlatır).
 */
export function msToHours(ms: number | string | null | undefined): number {
  const n = Number(ms ?? 0)
  if (!Number.isFinite(n)) return 0
  return Math.round(n / 3_600_000)
}

/** Milisaniye → "4.654 saat" biçiminde okunur metin. */
export function formatHours(ms: number | string | null | undefined): string {
  return formatNumber(msToHours(ms))
}

/**
 * Milisaniye → şarkı süresi ("3:45"). Liste satırlarında kullanılır
 * (Spotify liste hiyerarşisi: sıra + kapak + ad + süre).
 */
export function formatDuration(ms: number | string | null | undefined): string {
  const n = Number(ms ?? 0)
  if (!Number.isFinite(n) || n <= 0) return '—'
  const totalSeconds = Math.round(n / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

/** Minutes → "12d 4h" / "6h" / "48m". */
export function formatMinutesHuman(minutes: number | string | null | undefined): string {
  const n = Number(minutes ?? 0)
  if (!Number.isFinite(n) || n <= 0) return '0m'
  if (n < 60) return `${Math.round(n)}m`
  const hours = Math.floor(n / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.floor(hours / 24)
  const restHours = hours % 24
  return restHours > 0 ? `${days}d ${restHours}h` : `${days}d`
}

/**
 * ISO tarih → "3 gün önce" / "Az önce". Senkron zamanı, son çalma vb.
 * Geçersiz/boş tarih `null` döner — çağıran "hiç" durumunu kendi yazar.
 */
export function formatRelativeTime(iso: string | null | undefined): string | null {
  if (!iso) return null
  const t = new Date(iso).getTime()
  if (!Number.isFinite(t)) return null

  const diffMs = Date.now() - t
  if (diffMs < 0) return 'Just now' // clock skew — treat future as now

  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(months / 12)}y ago`
}

/** ISO tarih → "4 Ağustos 2026". */
export function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (!Number.isFinite(d.getTime())) return null
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
}

/**
 * Tür etiketini görüntülemeye hazırlar: "hip-hop" → "Hip-Hop".
 * ⚠ `text-transform: uppercase` yasak (dashboard §4) — bu yüzden BÜYÜK HARF
 * değil, yalnız baş harfler büyütülür.
 */
export function titleCaseGenre(genre: string | null | undefined): string {
  if (!genre) return ''
  return genre
    .split(/([\s-])/)
    .map((part) =>
      /[\s-]/.test(part)
        ? part
        : part.charAt(0).toLocaleUpperCase('en-US') + part.slice(1),
    )
    .join('')
}

/**
 * Recap dönem etiketini insanca yazar: "2026-07" → "Temmuz 2026", "2026" → "2026".
 * Web'in recap başlıklarıyla aynı okunuş.
 */
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export function formatPeriodLabel(label: string | null | undefined): string {
  if (!label) return ''
  const monthMatch = /^(\d{4})-(\d{2})$/.exec(label)
  if (monthMatch) {
    const year = monthMatch[1]!
    const monthIndex = Number(monthMatch[2]) - 1
    const name = MONTH_NAMES[monthIndex]
    if (name) return `${name} ${year}`
  }
  return label
}
