# Performans referans çizgisi — 2026-07-30

> `scripts/perf-watch.sql` çıktısının **uygulama turu başlamadan önceki** hâli.
> Sonraki her ölçüm buna kıyaslanır. Belge: `docs/reference/performans-olcumleri.md`

**İstatistik penceresi:** `stats_reset` = 2026-06-29 15:37 UTC → **31,1 gün**
(Tüm `calls` ve `toplam_sn` değerleri bu 31 günün birikimidir.)

**Kullanıcı:** 3 gerçek · 33 toplam (30 test profili)

⚠ **Okuma kuralı:** Paylaşımlı CPU yüzünden aynı sorgu 165/795/2365 ms
ölçülebilir (14 kat). Tek sayıya değil **büyüklük sırasına** bakılır.
200 → 250 ms gürültü; 200 → 2000 ms bulgudur.

---

## 1. Sayfa yolundaki en yavaş RPC'ler (ort_ms)

| RPC | ort ms | çağrı | Sayfa | Planlanan düzeltme |
|---|---|---|---|---|
| `get_playlist_recommendations` | **6358 / 5583 / 2310** | 90 | `/playlists/[id]` | Aşama 1 ✅ (Suspense) → Aşama 3 paket |
| `refresh_listening_summary_cache` | 4331 | 6 ⚠ | cron | — (az örnek) |
| `get_journey_years` | **3620 / 1785** | 139 | `/journey` | Aşama 3 · `journey_year_pkg` |
| `history_top_tracks` | 3205 | 7 | `/gecmis` | Aşama 2 (paketlenemiyor) |
| `recap_user_ids` | 2086 | 14 | cron | — |
| `cover_backfill_candidates` | 1908 | 61 | cron | — |
| `user_genre_primary_counts` | **1731 / 837** | 502 | Dashboard · Taste · Profil | Aşama 3 · `user_stats_pkg` |
| **`mood_playlist`** | **1533** | **104** | `/mood` ×5 · `/mood/[key]` | **Aşama 0 ← ŞİMDİ** |
| `user_era_shift` | 1404 | 84 | ~~`/taste`~~ | Aşama 1 ✅ (sayfa yolundan çıktı) |
| `recap_listening_summary` | 1262 | 777 | Dashboard · Geçmiş | Aşama 3 |
| `user_streaks` | 1080 | 70 | Profil | Aşama 3 |
| `user_genre_all_counts` | 1034 | 84 | `/taste` | Aşama 3 · `user_taste_pkg` |
| `user_hourly_play_counts` | 972 | 224 | Taste · Profil | Aşama 3 · `user_pattern_pkg` |
| `user_listening_stats` | 947 | 70 | Dashboard | Aşama 3 |
| `get_yearly_champion_artists` | 923 | 66 | `/journey` | Aşama 3 |
| `recap_top_tracks` | 755 | 235 | Dashboard · Recap | Aşama 3 |
| `recap_top_artists` | 647 | 235 | Dashboard · Recap | Aşama 3 |
| `get_artist_detail` | 621 | 54 | `/artist/[name]` | İndeks (paketlenmez) |
| `refresh_user_taste` | **505** | **505** | cron | ✅ ölçüldü — sağlıklı |
| `recap_hourly_pattern` | 438 | 733 | Recap | Aşama 3 |

## 2. Toplam CPU yükü (31 günde, saniye)

⚠ **Bu tablo belgede YOK — `perf-watch.sql` ilk çalıştırmasında çıktı.**
Farklı soru soruyor: "en yavaş" değil, **"toplamda en pahalı"**.

| RPC | toplam sn | çağrı | ort ms | Not |
|---|---|---|---|---|
| **`reactivate_small_artist_pending`** | **2600,5** 🔴 | 7253 | 358 | ⚠ **YENİ BULGU** — tek başına diğer her şeyden pahalı |
| `recap_listening_summary` | 1170,8 | 3240 | 419 | Dashboard + Geçmiş + recap üretimi |
| `tracks` (doğrudan sorgu) | 592,5 | 180.165 | 8,5 | Çok çağrı × ucuz — sağlıklı |
| `user_genre_primary_counts` | 449,5 | 502 | 1284 | 3 sayfa |
| `get_journey_years` | 435,3 | 139 | 2703 | |
| `get_playlist_recommendations` | 417,2 | 91 | 4916 | |
| `play_events` (doğrudan) | 322,9 | 14.764 | 47 | Sağlıklı |
| `record_run` | 263,3 | 21.350 | 12 | Sağlıklı |

### 🔴 Açık bulgu: `reactivate_small_artist_pending`

31 günde **43 dakika CPU** — projedeki en pahalı tek iş. Kullanıcıyı doğrudan
bekletmiyor (cron) ama **aynı Postgres'i paylaşıyor**; §11.4'teki "paylaşımlı CPU
oynaklığının" muhtemel kaynaklarından biri.

Belge bunu hiç incelemedi çünkü sayfa yolunda değil. **Aşama 4'e madde olarak
eklendi** — bu tur kapsamı dışı, ama kayda geçti.

## 3. Doğru modelin kanıtı

`recaps.payload` (donmuş paket) → okuma **1,7 ms**. Hedef mimarinin projede
zaten çalışan örneği.
