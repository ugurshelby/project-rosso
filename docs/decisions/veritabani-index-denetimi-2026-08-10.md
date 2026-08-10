# Veritabanı Index ve Sorgu Denetimi

> **Ölçüm tarihi:** 2026-08-10
> **Ortam:** Supabase production (canlı), PostgreSQL
> **İstatistik penceresi:** `pg_stat_database.stats_reset = 2026-05-22`
> → **80 günlük** birikmiş veri. Sayılar anlık değil, dönemsel toplam.
> **Yöntem:** `pg_stat_user_tables` · `pg_stat_user_indexes` ·
> `pg_stat_statements` · `EXPLAIN (ANALYZE, BUFFERS)`
> **Değişiklik yapılmadı** — bu tur yalnız okuma.

---

## 0. Neden bu denetim

Efendim standart bir "index audit" kontrol listesi getirdi (yavaş sorgu
tespiti · hedefli index ekleme · kullanılmayan index temizliği · unique
kısıt denetimi) ve *"bu bizde ne durumda?"* diye sordu.

Kontrol listesi genel geçerdir; **Rosso'ya uyup uymadığı ölçülmeden
bilinemez**. Ölçüldü: dört maddenin **ikisi bizde gerçek**, biri
**gerçek ama listedekinden farklı yerde**, biri **bizde sorun değil**.

---

## 1. GENEL DURUM

| | Değer |
|---|---:|
| Tablo (public) | 67 |
| Index | 153 |
| Toplam boyut | 192 MB |
| **Index'lerin payı** | **113 MB (%59)** |
| Hiç kullanılmayan index (`idx_scan = 0`) | 15 |

⚠ %59 index payı yüksek görünür ama **tek başına anlam taşımaz** —
tabloların küçük olduğu bir şemada normaldir. Karar için yazma yüküne
bakmak gerekir (§4).

---

## 2. 🔴 BULGU 1 — Asıl yük tek bir cron RPC'sinde

Yüksek çağrılı üretim sorgularının **hepsi 0,1 ms** (auth, session,
storage — Supabase altyapısı). Sorun orada değil.

⚠ **Ölçüm tuzağı:** `pg_stat_statements`'ta en yavaş görünen sorguların
çoğu **ajanın kendi MCP analiz sorgularıydı** (98 sn, 106 sn…).
Ayıklanmasaydı tamamen yanlış kök nedene koşulurdu. Üretim yolu, RPC
adına göre yeniden süzüldü:

| RPC | Çağrı | Ort. | **Toplam** | En yavaş |
|---|---:|---:|---:|---:|
| **`reactivate_small_artist_pending`** | 10.323 | 452 ms | **78 dk** | 2,9 sn |
| `recap_discovery_by_month` | 3.595 | 291 ms | 17 dk | 6,5 sn |
| `recap_listening_summary` | 777 | **1.262 ms** | 16 dk | 8,0 sn |
| `mood_profile` | 1.872 | 384 ms | 12 dk | 2,3 sn |
| `refresh_user_taste` | 864 | 497 ms | 7 dk | 7,9 sn |
| `user_genre_primary_counts` | 469 | 837 ms | 6,5 dk | 7,9 sn |
| **`get_journey_years`** | 104 | **3.604 ms** | 6 dk | 7,6 sn |
| `cover_backfill_candidates` | 115 | 2.089 ms | 4 dk | 4,0 sn |
| **`get_playlist_recommendations`** | 36 | **6.393 ms** | 4 dk | 8,0 sn |
| `build_playlist_reco_pkg` | 49 | 4.550 ms | 4 dk | 7,8 sn |

**En büyük tek kalem `reactivate_small_artist_pending`: 80 günde 78 dakika.**

### Kök neden (ölçüldü)

Fonksiyon gövdesi `artists[1]` üzerinden gruplama yapıyor:

```sql
select t.artists[1] as artist, count(*) from public.tracks t
join pending_artists pa on pa.artist = t.artists[1]
group by t.artists[1]
```

`EXPLAIN ANALYZE` sonucu:

```
HashAggregate  (actual time=42.603..44.573 rows=9199)
  Group Key: artists[1]
  ->  Seq Scan on tracks  (actual time=0.018..30.379 rows=31703)
Execution Time: 45.474 ms
```

🔴 **`artists[1]` bir ifadedir; üzerinde ifade index'i YOK** → her
çağrıda 31.703 satır sıralı taranıyor.

⚠ Ama 45 ms ≠ 452 ms. Aradaki fark `UPDATE` tarafında: aynı fonksiyon
`tracks` üzerinde toplu güncelleme yapıyor ve o tabloda **14 index** var
(§4). Yani bu bulgu §4 ile **aynı kök nedene** bağlanıyor.

**Sorun CANLI:** `genre_pending_reason` hâlâ **2.063 kayıtta** dolu,
cron her turda bunları tarıyor.

### Kullanıcıya dönük en yavaş üçlü

`get_playlist_recommendations` (6,4 sn) · `build_playlist_reco_pkg`
(4,6 sn) · `get_journey_years` (3,6 sn). Çağrı sayıları düşük olduğu
için toplam yükte küçükler, ama **kullanıcı bunları bekliyor**.

⚠ Journey'nin 3,6 sn'si, kimlikli Lighthouse turunda `/journey`'nin
7.260 ms LCP'siyle çelişmiyor — ikisi aynı hikâyenin iki ucu olabilir.
Ayrı doğrulanmalı.

---

## 3. 🔴 BULGU 2 — Eksik index: `artist_idf.listener_count`

`artist_idf` tablosunun tarama profili:

| Tablo | Satır | Sıralı tarama | Index tarama | **Sıralı %** |
|---|---:|---:|---:|---:|
| `artist_idf` | 2.917 | 23.272 | 79 | **%99,7** |
| `pipeline_runs` | 31.113 | 960 | 173 | %84,7 |
| `tracks` | 31.703 | 50.121 | 85.585.603 | %0,1 |
| `play_events` | 333.983 | 2.639 | 2.472.727 | %0,1 |

`artist_idf` neredeyse **tamamen sıralı taranıyor**. `EXPLAIN ANALYZE`:

```
Seq Scan on artist_idf  (actual time=0.585..21.099 rows=528)
  Filter: ((listener_count >= 2) AND (listener_count <= 17))
  Rows Removed by Filter: 2389
Execution Time: 21.210 ms
```

Mevcut index'ler `artist` (unique) ve `idf DESC` üzerinde —
**`listener_count` indekssiz**. Bu kolon `pair_match_score` içinde
`BETWEEN` ile süzülüyor, yani **her eşleşme hesabında** taranıyor.

⚠ Tablo küçük (2.917 satır); tek çağrı 21 ms. Sorun süre değil
**sıklık**: 23.272 sıralı tarama, 67,9 milyon satır okuması.

📌 **Not:** Bu kolon, planlanan FAZ EŞLEŞME-V2'de `rare_overlap`
kaldırılırsa **gereksizleşebilir**. Index eklemeden önce o planın
FAZ 9'u beklenmeli — yoksa yeni eklenen index birkaç hafta sonra
silinecek ölü index olur.

---

## 4. 🔴 BULGU 3 — `tracks` aşırı indeksli, HOT oranı %7,8

Yazma yoğun tabloların HOT (Heap-Only Tuple) profili:

| Tablo | Satır | Güncelleme | **HOT %** | Index |
|---|---:|---:|---:|---:|
| **`tracks`** | 31.703 | 173.565 | **%7,8** | **14** |
| `play_events` | 333.983 | 7.311 | %99,1 | 5 |
| `artists` | 6.194 | 9.932 | %1,9 | 4 |
| `user_track_weights` | 7.179 | 0 (ins/del) | — | 5 |

**HOT güncelleme = index'lere dokunmadan satır güncelleme.** `tracks`'te
oran %7,8 demek: güncellemelerin **%92'sinde 14 index birden yeniden
yazılıyor**. Karşılaştırma için `play_events` %99,1 — orada indeksleme
doğru kurulmuş.

### Ölçülen fazlalıklar (`tracks`)

| Kolon | Index 1 | Kullanım | Index 2 | Kullanım |
|---|---|---:|---|---:|
| `spotify_id` | `idx_tracks_spotify_id` (kısmi) | 1.063.368 | `tracks_spotify_id_key` (unique) | 36.692 |
| `apple_id` | `idx_tracks_apple_id` (kısmi) | **0** | `tracks_apple_id_key` (unique) | 201 |

⚠ **Bunlar körü körüne silinemez.** Kısmi index (`WHERE x IS NOT NULL`)
ile unique index farklı işler yapar: unique olan **veri bütünlüğünü**
zorlar, silinirse çift kayıt girebilir. Silinecek olan yalnız
`idx_tracks_apple_id` — **sıfır kullanım** ve unique kardeşi zaten var.

Ayrıca 2 kullanımlı `idx_tracks_artist_ids_pending` (2,3 MB) ve
3 kullanımlı `idx_tracks_isrc` (1,1 MB) sorgulanmalı — ama bunlar
**cron kuyruk index'leri**, düşük kullanım normal olabilir.

---

## 5. ✅ BULGU 4 — "Kullanılmayan index temizliği" BİZDE SORUN DEĞİL

Kontrol listesinin bu maddesi büyük bir kalem gibi anlatılır. Ölçüldü:

15 kullanılmayan index'in **hepsi ≤ 16 KB**. Dökümü:

- **9'u primary key / unique kısıt** — silinemez, veri bütünlüğü
- **4'ü boş tabloda** (`migration_queue`, `user_saved_library`,
  `reports` — 0 satır)
- Gerçek aday yalnız **2 tane**: `idx_car_sessions_user_time` (16 KB,
  unique kardeşi var) ve `idx_tracks_apple_id` (8 KB)

**Toplam kazanç: ~24 KB.** İhmal edilebilir.

⚠ Ders: kontrol listesi "unused index" için ciddi disk kazancı vaat
ediyordu; **bizde yok**. Ölçmeden uygulansaydı boşa iş olurdu.

---

## 6. ✅ Doğru kurulmuş olanlar

- **`play_events`** — `(user_id, played_at DESC)` var, ayrıca
  `api_realtime` için `INCLUDE (track_id, ms_played, incognito_mode)`
  kapsayıcı kısmi index. HOT %99,1. Bu tablo örnek gösterilebilir.
- **Unique kısıtlar** — kontrol listesinin 4. maddesi (`email`,
  `username`, `slug` gibi tekil kolonlarda unique index) bizde
  **karşılanıyor**: `tracks_spotify_id_key`, `tracks_apple_id_key`,
  `artist_idf_artist_idx`, `play_events_dedup_idx` vb.
- **Kısmi index kullanımı** — `WHERE ... IS NOT NULL` desenli index'ler
  yaygın ve doğru; gereksiz satırları index dışında bırakıyor.

---

## 7. ⚠ Kontrol listesinin bize UYMAYAN yanı

Metin `CREATE INDEX CONCURRENTLY` öneriyor (production güvenliği için).

**Bizde gereksiz:**
- En büyük tablomuz `play_events` = **333 bin satır**. Normal
  `CREATE INDEX` saniyeler sürer.
- `CONCURRENTLY` **transaction bloğunda çalışmaz** — Supabase
  migration'ları transaction içinde koşar, yani migration dosyasına
  konamaz. Ayrı, elle çalıştırılan bir adım gerektirir.
- Karmaşıklık kazançtan büyük.

📌 Karar: normal `CREATE INDEX` kullanılacak. Tablo 1 milyon satırı
geçerse yeniden değerlendirilir.

---

## 8. ÖNERİLEN EYLEMLER (öncelik sırasıyla)

### 🔴 E1 — `tracks((artists[1]))` ifade index'i
En büyük tek kalemi (78 dk) hedefler.
```sql
create index idx_tracks_first_artist on public.tracks ((artists[1]));
```
⚠ **Önce ölç:** index eklendikten sonra `reactivate_small_artist_pending`
yeniden `EXPLAIN ANALYZE` edilmeli. `Seq Scan` kalkmazsa index yanlış
tasarlanmış demektir — 45 ms'lik `SELECT` tarafı düzelse bile 452 ms'lik
toplam süre §4'teki `UPDATE` yükünden geliyor olabilir.

### 🔴 E2 — `reactivate_small_artist_pending` çağrı sıklığı
80 günde **10.323 çağrı** = günde ~129. Bu bir bakım işi; bu sıklık
gerekli mi? Kök neden index olmayabilir, **gereksiz sık koşma** olabilir.
⚠ Index eklemeden önce bu sorulmalı — yoksa yanlış sorunu çözeriz.

### 🟡 E3 — `idx_tracks_apple_id` silinsin
Sıfır kullanım, unique kardeşi (`tracks_apple_id_key`) zaten var.
`tracks`'in 14 index'inden biri eksilir, HOT oranına küçük katkı.

### 🟡 E4 — Kullanıcıya dönük yavaş üçlü
`get_playlist_recommendations` (6,4 sn) · `build_playlist_reco_pkg`
(4,6 sn) · `get_journey_years` (3,6 sn) tek tek `EXPLAIN ANALYZE`
edilmeli. Çağrı sayısı düşük ama **kullanıcı bekliyor**.

### 🟢 E5 — `artist_idf.listener_count` index'i
⏸ **BEKLESİN.** FAZ EŞLEŞME-V2 `rare_overlap`'i kaldırırsa bu kolon
gereksizleşir. O plan FAZ 9'a gelmeden index eklenirse ölü index olur.

### 🟢 E6 — `pipeline_runs` %84,7 sıralı tarama
31.113 satır, `(run_type, created_at DESC)` index'i **var** ama
kullanılmıyor — sorgular muhtemelen `run_type` olmadan filtreliyor.
Düşük öncelik: tablo küçük, sorgular yalnız admin panelinde.

---

## 9. GENEL DEĞERLENDİRME

**Veritabanı iyi durumda.** Kullanıcıya dönük yollar hızlı; yüksek
çağrılı sorguların hepsi 0,1 ms. `play_events` — en büyük tablomuz —
örnek gösterilecek şekilde indekslenmiş.

Sorun **kullanıcının hissettiği yerde değil, arka plan işlerinde**.
En büyük kalem tek bir bakım cron'u ve muhtemelen çözümü index değil,
**çağrı sıklığı**.

⚠ Bu denetim eşleşme motoru planından (FAZ EŞLEŞME-V2) **daha düşük
öncelikli**: orası kullanıcının gördüğü yüzey, burası arka plan.
E5 zaten o planın sonucunu bekliyor.

---

## 10. Bu denetimin sınırları (dürüstlük notu)

- **Yazma yapılmadı.** Tüm bulgular `EXPLAIN` ve istatistik tablolarından;
  hiçbir index eklenmedi/silinmedi.
- **`EXPLAIN ANALYZE` service_role bağlamında koştu.** RLS uygulanmıyor;
  gerçek kullanıcı sorguları **daha yavaş** olabilir
  ([[kimliksiz-rpc-olcumu-yaniltir]] dersi).
- **80 günlük toplam** okundu; son 7 günün profili farklı olabilir.
- `reactivate_small_artist_pending`'in 452 ms'sinin **ne kadarı SELECT,
  ne kadarı UPDATE** ayrıştırılmadı. E1 uygulanmadan önce ayrıştırılmalı.

---

## 13. E4 SONUCU (2026-08-10, uygulama turu)

### ✅ E1 uygulandı — ölçülen kazanç

`tracks((artists[1]))` ifade index'i (migration 0263):

| | Süre | Plan |
|---|---:|---|
| Önce | 64,9 ms | `Seq Scan on tracks` 31.715 satır |
| Sonra | **20,2 ms** | `Index Scan using idx_tracks_first_artist` |

⚠ **İlk ölçüm 76,8 ms gösterip "gerileme" gibi durdu** — sebep soğuk
okumaydı (`Buffers: read=57`). Sıcak tur 20,2 ms. Tek turluk ölçüme
güvenilseydi index yanlışlıkla geri alınırdı.

### 🔵 E2'nin asıl cevabı — bakım işi SIFIR sonuç üretiyor

`reactivate_small_artist_pending`'in ağır sorgusu `rows=0` döndürüyor:
2.063 pending kaydın sanatçılarından **hiçbiri 5 track eşiğini
geçmiyor**. İş her turda koşup hiçbir şey aktive etmiyor.

Artık 20 ms (ucuz), ama *"neden hiç aktive olmuyor?"* ayrı bir **ürün
sorusu** — eşik (5) fazla yüksek olabilir ya da kuyruk kalıcı olarak
tıkalı. Ana plana yazıldı.

### 🔴 E4 — `get_journey_years` kök nedeni: DİSKE TAŞAN SIRALAMA

`EXPLAIN ANALYZE` (içteki ağır sorgu, 124.685 satır):

```
Sort Method: external merge  Disk: 6136kB
Execution Time: 1379 ms
```

Ölçüldü: `work_mem = 2184 kB` (2,1 MB) ama sıralama **6,1 MB** istiyor.
Fark diske yazılıyor — sürenin çoğu bu.

⚠ **Kod tarafında çözülemiyor:** sorgu zaten `user_id` index'ini
kullanıyor (`Index Only Scan`), `tracks` join'i de gerekli. Sorun plan
seçimi değil **bellek tavanı**.

⚠ **Aynı sorgu ikinci turda 253 ms** döndü — plan birebir aynı, tek
fark cache. Yani "1,4 sn" rakamı **soğuk** senaryodur; kullanıcı ilk
açılışta bunu görür, sonraki açılışlarda görmez.

🚫 **`work_mem` DEĞİŞTİRİLMEDİ.** Bu bir altyapı ayarı (project rules §6
"dur ve sor" listesinde) ve **tüm veritabanını** etkiler: her bağlantı
o kadar bellek ayırabilir, yanlış değer OOM üretir. Efendim'in kararı.

**Seçenekler (Efendim'e):**
1. `work_mem`'i sorgu bazında yükselt (`SET LOCAL work_mem` — yalnız o
   fonksiyonun içinde, güvenli yol)
2. Journey verisini **paketle** — `journey_year_pkg` tablosu zaten var
   ve cron doldurabiliyor; RPC canlı hesap yerine paketten okur
   (mimarinin geri kalanıyla tutarlı: "UI hesaplamaz, paket okur")
3. Dokunma — soğuk açılışta 1,4 sn, sonraki turlarda 253 ms

📌 Öneri: **(2)**. `journey_year_pkg` altyapısı hazır, "cron üretir UI
okur" deseni projede zaten kurulu ve 1,4 sn'yi tamamen ortadan kaldırır.
