# FAZ DİNLEME-GEÇMİŞİ — ✅ TAMAMLANDI (2026-07-29)

> ☆ **ARŞİV — otorite DEĞİL.** Bitmiş işin kaydı (Belge Yaşam Döngüsü §4.5).
> Görsel dolum kararının gerekçesi:
> [`../../docs/decisions/karar-gorsel-dolum-onceligi.md`](../../docs/decisions/karar-gorsel-dolum-onceligi.md)

## Ne yapıldı

**Sayfa canlı:** `/gecmis` (web) + `HistoryScreen` (mobil) — 3 sekme
(Şarkı/Sanatçı/Albüm), zaman aralığı + özel tarih, grid sütun seçici, playlist
oluşturma. RPC'ler: `history_top_tracks` · `history_top_artists` ·
`history_top_albums`.

> Not: plan `recap_top_albums` diyordu; uygulamada `history_top_albums` oldu
> (recap RPC'lerinden bilinçli olarak ayrıldı).

## Katman 0 — görsel dolumu (son kapanan parça)

Efendim'in kararı: **hızlandırma değil önceliklendirme** (429 riski almadan,
aynı istek bütçesiyle akıllı sıra). Uygulanan iki migration:

| Migration | Konu | Ölçüm |
|---|---|---|
| **0147** | Sanatçı görseli — recap `top_artists` ağırlığı | timeout → **58 ms** |
| **0148** | Track kapağı — recap `top_tracks` ağırlığı | 3.057 ms → **70 ms** (43×) |

**0148'de ayrıca bir performans tuzağı kapatıldı:** eski
`cover_backfill_candidates` her aday için `play_events`'i (333k) sayıyordu,
üstelik `LIMIT`'ten önce (3.057 ms · 91.011 buffer). Bu, 0143'ün ve 0147 ilk
sürümünün birebir aynı tuzağıydı — saat başı dönen bir cron için ağırdı ve
Rosso ile worker aynı Postgres'i paylaştığı için kullanıcıya dolaylı gecikme
riski taşıyordu.

**Üç aşamalı sıra (0148):** recap'te görünenler → playlist'te geçenler →
kalan katalog. Kota dolmazsa sonraki aşamaya düşer; hiçbir track kapsam dışı
kalmaz. İstek sayısı değişmedi, yalnız sıra → 429 riski artmadı.

**Canlı doğrulama:** ilk adaylar gerçek recap şarkıları (Lady Gaga "Die With A
Smile", Måneskin "Beggin'", OneRepublic "Sunshine"…); `p_limit=900` → 900 tekil,
tekrar yok. Sanatçı tarafında ilk adaylar Imagine Dragons (4.861), XXXTENTACION,
Eminem, Radiohead. worker 518/518 test.

## Devam eden (bu plana ait değil — takibi ana planda)

- Görsel doluluğu zamanla dolacak (Dev Mode tavanı nedeniyle yavaş, ama artık
  **doğru sırayla**). Başlangıç: kapak %8, sanatçı %2,3.
- Birkaç gün sonra ölçülecek: öncelikli küme doldu mu, sonraki aşamaya geçildi mi?
- `spotify_artist_ids` %0 — sanatçı köprüsü track üzerinden dolaylı kuruluyor;
  doğrudan artist ID saklamak istek sayısını yarıya indirir (v2 fikri).
