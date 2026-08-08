/**
 * Katalog bileşenleri (FAZ 0.7) — şarkı · sanatçı · albüm satırları.
 *
 * `CatalogRow`'da `onPress` ZORUNLU: 2026-08-07 ölçümünde HistoryScreen ve
 * PlaylistDetailScreen'de 0 `onPress` bulundu (hiçbir satır tıklanmıyordu).
 * Tıklanamayan satır artık bilinçli bir seçim: `CatalogRowStatic`.
 */

export { CatalogRow, CatalogRowStatic, type CatalogRowProps } from './catalog-row'
