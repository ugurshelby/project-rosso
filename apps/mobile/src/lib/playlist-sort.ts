/**
 * Çalma listesi sıralama ölçüleri — SAF mantık, RN'e bağımlı DEĞİL
 * (§14 test kuralı; `offline-policy.ts` dersi: karar NetInfo çeken dosyaya
 * konunca test `SyntaxError` ile çöküyor).
 *
 * 🔴 FAZ 11.5 ölçümü (2026-08-09, canlı DB): `playlists` tablosunda **142
 *    satır var, 28'inde `synced_at` NULL**. Eski sıralama yalnız `synced_at`'e
 *    bakıp NULL'lara `0` veriyordu — o 28 liste, ne kadar yeni olursa olsun,
 *    "Yeni" sıralamasının en dibine düşüyordu. Sıralama çalışıyor GÖRÜNÜP
 *    yanlış cevap veriyordu; build/test/lint hiçbiri bunu yakalamaz.
 */

/** Sıralanabilir asgari liste şekli — tam `PlaylistRow` gerekmez. */
export interface SortablePlaylist {
  syncedAt: string | null
  updatedAt: string | null
}

/**
 * "Yeni" sıralamasının ölçüsü: eşitleme ve güncelleme damgalarının **en
 * yenisi**, epoch ms olarak. İkisi de yoksa `0`.
 *
 * ⚠ Geçersiz tarih dizgisi `NaN` üretir ve `NaN` ile yapılan her karşılaştırma
 *   `false` döner — sıralama sessizce bozulurdu. Bu yüzden ayıklanıyor.
 */
export function sonHareketZamani(p: SortablePlaylist): number {
  const ms = (s: string | null): number => {
    if (!s) return 0
    const t = new Date(s).getTime()
    return Number.isFinite(t) ? t : 0
  }
  return Math.max(ms(p.syncedAt), ms(p.updatedAt))
}
