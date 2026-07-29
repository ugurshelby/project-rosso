# FAZ DİNLEME-GEÇMİŞİ — kalan iş: görsel dolgusu

> **Sayfa CANLI.** `/gecmis` (web) + `HistoryScreen` (mobil) çalışıyor: 3 sekme
> (Şarkı/Sanatçı/Albüm), zaman aralığı + özel tarih, grid sütun seçici, playlist
> oluşturma — hepsi uygulandı ve doğrulandı. RPC'ler: `history_top_tracks` ·
> `history_top_artists` · `history_top_albums`.
>
> **Bu dosyada yalnız AÇIK iş kalır** (Belge Yaşam Döngüsü, project rules §4.5).
> Uygulanan katmanların dökümü: [`archive/planlar/`](../../archive/planlar/).
>
> **Kalan tek konu: görseller.** Sayfa kapaksız da çalışır (placeholder), ama
> gri kutularla profesyonel görünmüyor. Bu iş artık bu sayfaya özgü değil —
> recap/dashboard dahil tüm yüzeyleri etkiliyor.

---

## 🔴 KALAN — Görsel doluluğu (canlı ölçüm 2026-07-29)

| Varlık | Hedef (plan) | **Canlı** | Durum |
|---|---|---|---|
| Track kapağı (`tracks.image_url`) | %85+ | **%7,9** (2.209/31.615) | 🔴 çok uzak |
| Sanatçı görseli (`artists.image_url`) | %70+ | **%2,3** (144/6.178) | 🔴 çok uzak |

**Cron'lar kurulu ve çalışıyor** — sorun kod değil, **hız**:
- `cover_backfill` (Kapak Dolgu Cron'u, saat başı) — env'leri Efendim set etti,
  çalışıyor ama yavaş (24 turda 7 başarılı ölçüldü, 2026-07-28).
- `artist_image_backfill` (2026-07-28 kuruldu) — günde 2 gece turu.
- Yavaşlığın sebebi §1.6 koruması + Spotify Dev Mode tavanı; bu **bilinçli**,
  hızlandırma kararı ölçüm ister (429 cezası 6,4 saat sürmüştü — project rules §1.6).

- [x] **Karar verildi + uygulandı (2026-07-29): "kullanıcının gördüğü önce".**
      Efendim hızlandırmayı değil **önceliklendirmeyi** seçti (429 riski almadan).
      Sanatçı görseli artık recap `top_artists` ağırlığına göre sıralanıyor
      (migration 0147, canlı 58 ms; ilk adaylar Imagine Dragons/XXXTENTACION/
      Eminem…). Gerekçe + ölçümler:
      [`../decisions/karar-gorsel-dolum-onceligi.md`](../decisions/karar-gorsel-dolum-onceligi.md)
- [ ] **Track kapağı (`cover_backfill`) için aynı öncelik** — bu turda ele
      alınmadı. Kapak %8 ve en görünür eksik; recap `top_tracks` aynı yöntemle
      kullanılabilir (payload'da hazır).
- [ ] **Ölç (birkaç gün sonra):** öncelikli 194 sanatçı doldu mu, AŞAMA 2'ye
      geçildi mi? Doluluk eğrisi beklendiği gibi mi?

---

## 🧰 Bu sayfaya bağlı küçük açık uçlar

- [ ] **Sanatçı görseli v2 — `spotify_artist_ids` %0.** Sanatçı köprüsü şu an
      track üzerinden kuruluyor (track → /tracks → ada eşleşen artist → /artists).
      Çalışıyor ama dolaylı; doğrudan artist ID saklamak istek sayısını yarıya
      indirir. Tetik: görsel dolumu hızlandırma kararı alınırsa birlikte ele alınır.

---

## 📌 Not — plandaki eski adlandırma

Plan `recap_top_albums` diyordu; uygulamada `history_top_albums` oldu (recap
RPC'lerinden ayrı tutuldu, doğru karar). Bir yerde eski adı ararsanız sebebi bu.
