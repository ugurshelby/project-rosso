/**
 * Grafik ölçekleme — SAF mantık, React Native'e bağımlı DEĞİL.
 *
 * mobil-design.md §14 test kuralı: *"saf mantık (biçimlendirme, renk,
 * türetme) RN'e bağımlı modüllerden AYRI tutulur"* — RN'in Flow sözdizimi
 * Node test ortamında parse edilemez. Bu yüzden çubuk yüksekliği, zirve
 * bulma ve renk seçimi burada; çizim `components/charts/`'ta.
 */

export interface HourlyPoint {
  hour: number
  play_count: number
}

/**
 * Zirve saati bulur. Eşitlikte **ilk** saati döndürür — kararlı sonuç için
 * (aksi hâlde aynı veriyle her render farklı saat vurgulanabilirdi).
 *
 * Tüm değerler 0 ise `null` — "zirve yok" ile "saat 0 zirve" karışmasın.
 */
export function findPeakHour(data: HourlyPoint[]): number | null {
  let peak: HourlyPoint | null = null
  for (const d of data) {
    if (d.play_count <= 0) continue
    if (peak === null || d.play_count > peak.play_count) peak = d
  }
  return peak?.hour ?? null
}

/**
 * Çubuk yüksekliğini piksele çevirir.
 *
 * `minHeight` sıfır olmayan ama çok küçük değerlerin görünmesi için —
 * tamamen kaybolan çubuk "veri yok" gibi okunur, oysa veri var.
 */
export function barHeight(
  value: number,
  max: number,
  chartHeight: number,
  minHeight = 3,
): number {
  if (!Number.isFinite(value) || value <= 0) return 0
  if (!Number.isFinite(max) || max <= 0) return 0
  const oran = Math.min(1, value / max)
  return Math.max(minHeight, oran * chartHeight)
}

/**
 * Yoğunluğa göre `dataRamp` indeksi. Yüksek değer = koyu (indeks 0).
 *
 * ⚠ Zirve çubuğu bu fonksiyonu KULLANMAZ — o accent alır (§4).
 */
export function rampIndex(value: number, max: number, rampLength: number): number {
  if (rampLength <= 0) return 0
  if (!Number.isFinite(max) || max <= 0) return rampLength - 1
  const oran = Math.max(0, Math.min(1, value / max))
  return Math.min(rampLength - 1, Math.floor((1 - oran) * rampLength))
}

/** `14` → `"14:00"`. Eksen etiketi ve erişilebilirlik metni ortak kullanır. */
export function hourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`
}

/**
 * Zirve aralığı etiketi — web'deki *"20:00 – 21:00"* biçimi.
 * 23 → `"23:00 – 00:00"` (gün dönümünde sarmalar).
 */
export function peakRangeLabel(hour: number): string {
  return `${hourLabel(hour)} – ${hourLabel((hour + 1) % 24)}`
}
