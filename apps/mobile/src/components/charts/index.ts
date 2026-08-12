/**
 * Grafik bileşenleri (FAZ 0.2).
 *
 * Web `recharts` kullanır; RN'de o yok — bunlar saf `View` ile çizilir.
 * Bağımlılık eklemedik: 24 çubuk için kütüphane taşımak, performans
 * önceliğine (mobil-design.md §1) aykırı olurdu.
 *
 * Kural: `dataRamp` kullanılır, `categoryColors` YALNIZ tür/kategori
 * görselinde (§4). Zirve accent alabilir — o "nerede olduğun" bilgisidir.
 */

export { HourlyBarChart, type HourlyDatum } from './hourly-bar-chart'
export { PeakRow } from './peak-row'
export { GenreDnaBar } from './genre-dna-bar'
