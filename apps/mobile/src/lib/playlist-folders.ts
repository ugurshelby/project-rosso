/**
 * Playlist yıl klasörleri — SAF mantık, RN'e bağımlı DEĞİL (§14 test kuralı).
 *
 * **FAZ 15.4.** Web karşılığı: `src/components/playlists/parse-month-folder.ts`
 * + `group-by-year.ts`. Mantık **birebir** taşındı, yeniden yorumlanmadı —
 * *"X gibi olsun = X'in bileşenlerini kullan, kendi versiyonunu yazma"*.
 * Web `'use client'`/React'e bağlı olduğu için mobil import edemiyor; bu
 * yüzden **kopya**, ama davranış aynı ve testle donduruldu.
 *
 * ## Neden isimden klasörleme
 *
 * Spotify Web API klasörleri **döndürmüyor** (resmî doküman: *"Folders are not
 * returned through the Web API"*). Rosso kendi klasörleme katmanını playlist
 * İSMİNDEN çıkarıyor. Yalnız **ay + yıl birlikte** geçenler klasörlenir;
 * yıllık ("2021") ya da serbest ad ("RÜYA") düz kalır.
 */

/** 1-tabanlı ay indeksi — TR + EN, kısaltmalar dahil (web ile aynı sözlük). */
const MONTHS: Record<string, number> = {
  ocak: 1, şubat: 2, subat: 2, mart: 3, nisan: 4, mayıs: 5, mayis: 5,
  haziran: 6, temmuz: 7, ağustos: 8, agustos: 8, eylül: 9, eylul: 9,
  ekim: 10, kasım: 11, kasim: 11, aralık: 12, aralik: 12,
  january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3,
  april: 4, apr: 4, may: 5, june: 6, jun: 6, july: 7, jul: 7,
  august: 8, aug: 8, september: 9, sep: 9, sept: 9,
  october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
}

const MONTH_LABELS = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export interface MonthFolderMatch {
  /** Klasör anahtarı — dört haneli yıl ("2021"). */
  year: string
  /** 1-12 ay indeksi; grup içi sıralama için. */
  month: number
  /** Tutarlı Türkçe ay etiketi ("Ağustos"). */
  monthLabel: string
}

/**
 * Playlist isminden ay+yıl klasör bilgisi çıkarır.
 *
 * Tanınan biçimler: `"2021 · Ağustos"` · `"Ağustos 2021"` ·
 * `"November 2023"` · `"2023 November"`. Ayraç serbest (`·`, `-`, `,`, boşluk).
 *
 * @returns İkisi de bulunduysa eşleşme; aksi hâlde `null`.
 */
export function parseMonthFolder(name: string): MonthFolderMatch | null {
  if (!name) return null

  const tokens = name
    .replace(/[·\-,]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  let month: number | null = null
  let year: string | null = null

  for (const token of tokens) {
    // ⚠ `toLocaleLowerCase('tr')`: `I` → `ı` olmalı. Düz `toLowerCase()`
    //   Türkçe ay adlarını bozar (bkz. `lib/tr-case.ts` dersi).
    const lower = token.toLocaleLowerCase('tr')
    if (month === null && lower in MONTHS) {
      month = MONTHS[lower]
      continue
    }
    if (year === null && /^(19|20)\d{2}$/.test(token)) {
      year = token
    }
  }

  // İKİSİ de gerekli — yalnız ay ya da yalnız yıl klasörlenmez.
  if (month === null || year === null) return null
  return { year, month, monthLabel: MONTH_LABELS[month] as string }
}

/** Klasörlenebilen asgari playlist şekli. */
export interface FoldablePlaylist {
  id: string
  name: string
}

export interface YearFolder<T extends FoldablePlaylist> {
  year: string
  /** O yılın aylık listeleri — ay indeksine göre artan (Ocak→Aralık). */
  playlists: T[]
}

export interface GroupedPlaylists<T extends FoldablePlaylist> {
  /** Yıl klasörleri, **en yeni yıl üstte**. */
  folders: YearFolder<T>[]
  /** Ay+yıl kalıbına uymayanlar — kullanıcının kendi kurduğu listeler. */
  unfoldered: T[]
}

/**
 * Listeyi yıl klasörlerine böler.
 *
 * ⚠ `unfoldered`'ın iç sırası **KORUNUR** — çağıranın sıralaması geçerli
 *   (kullanıcı "Yeni"ye göre sıraladıysa klasörsüzler de öyle kalmalı).
 */
export function groupByYear<T extends FoldablePlaylist>(
  playlists: T[],
): GroupedPlaylists<T> {
  const byYear = new Map<string, { p: T; month: number }[]>()
  const unfoldered: T[] = []

  for (const p of playlists) {
    const match = parseMonthFolder(p.name)
    if (!match) {
      unfoldered.push(p)
      continue
    }
    const bucket = byYear.get(match.year) ?? []
    bucket.push({ p, month: match.month })
    byYear.set(match.year, bucket)
  }

  const folders: YearFolder<T>[] = [...byYear.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([year, items]) => ({
      year,
      playlists: items.sort((a, b) => a.month - b.month).map((it) => it.p),
    }))

  return { folders, unfoldered }
}

/** Klasörlenebilir liste var mı? Klasör düğmesini göstermeye karar için. */
export function hasFoldablePlaylists(playlists: FoldablePlaylist[]): boolean {
  return playlists.some((p) => parseMonthFolder(p.name) !== null)
}

/**
 * Arama süzgeci — ada göre, Türkçe duyarlı.
 *
 * ⚠ `toLocaleLowerCase('tr')` şart: "İSTANBUL" araması `istanbul` yazan
 *   listeyi bulmalı. Düz `toLowerCase()` `İ`'yi `i̇` (birleşik) yapar ve
 *   eşleşme tutmaz.
 */
export function filterByName<T extends FoldablePlaylist>(items: T[], query: string): T[] {
  const q = query.trim().toLocaleLowerCase('tr')
  if (!q) return items
  return items.filter((p) => p.name.toLocaleLowerCase('tr').includes(q))
}
