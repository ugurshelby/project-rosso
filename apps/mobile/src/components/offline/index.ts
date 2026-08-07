/**
 * Çevrimdışı yüzeyler (FAZ 0.10) — Efendim'in 9.4/9.5 kararı.
 *
 * `ConnectionLost` — sayfa dış kaynağa muhtaçsa içeriğin YERİNE geçer.
 * `OfflineNotice`  — içerik önbellekten gösterilebiliyorsa ince şerit.
 *
 * ⚠ Mesaj ekranı İSTİSNA: geçmiş okunur, gönderme pasif, panel çıkmaz.
 */

export { ConnectionLost, OfflineNotice } from './connection-lost'
