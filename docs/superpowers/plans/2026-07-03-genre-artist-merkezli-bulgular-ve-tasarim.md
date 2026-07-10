# Genre Sistemi — Canlı Test Bulguları ve Artist-Merkezli Tasarım (Fable 5, 2026-07-03)

> Araştırma brief'i: `2026-07-03-genre-arastirma-fable5-brief.md`. Bu belge
> uygulama YAPMAZ — kanıta dayalı bulgular + Sonnet 5/Opus'un koda geçireceği
> somut tasarım içerir. Tüm testler canlı API + canlı DB (salt-okunur) ile yapıldı.

---

## BÖLÜM 0 — EN KRİTİK BULGU: %42'lik başarısızlık aslında bir P0 veri bug'ı

**"%42 genre başarısızlığı" anlatısı yanlıştı.** 7.051 `lookup_failed` track'in
**5.731'i (%81) tamamen boş çöp satır**: `title=''`, `artists=[]`,
`spotify_id/album/duration=NULL`.

### Kök neden (canlı doğrulandı)

Spotify'ın 2026 `/playlists/{id}/items` yanıtında track objesi artık `"track"`
değil **`"item"`** anahtarının altında. Canlı yanıt (kullanıcının kendi
playlist'i, HTTP 200):

```
item[0] anahtarları: ['added_at', 'added_by', 'is_local', 'item', 'primary_color', 'video_thumbnail']
item['item'] anahtarları: ['album', 'artists', ..., 'external_ids', 'id', 'name', ...]
item['track'] tipi: NoneType   ← ESKİ ANAHTAR YOK
```

`worker/app/services/spotify_playlists.py:71` hâlâ `item.get("track") or {}`
okuyor → her item boş dict → `_resolve_or_create_track`
(`playlist_refresh_runner.py:107`) spotify_id NULL olduğu için dedup bile
yapamadan **her cron çalışmasında yeni boş satır insert ediyor**.

### Kapsam (SQL ile doğrulandı)

- `playlist_tracks`'teki **5.632 satırın 5.632'si de** (%100) çöp track'lere
  işaret ediyor — 102 playlist. **Playlist senkron özelliği fiilen tamamen bozuk.**
- Zaman korelasyonu: 5.633 satır 2 Tem 19:00 (playlist cron ilk manuel tetikleme),
  98 satır 3 Tem 08:00 (kayıtlı `playlist_refresh` çalışması) — birebir örtüşüyor.
- Aynı savunmasız desen `recently_played_runner.py:137`'de de var (`title` ve
  `artists` doğrulanmadan insert) — recently-played yanıtı şu an doğru şekilli
  olduğu için henüz çöp üretmedi, ama guard eklenm eli.

### Gerekli düzeltmeler (uygulama fazına)

1. **Parser düzeltmesi**: `spotify_playlists.py` → `track = item.get("item") or item.get("track") or {}`
   (iki şemayı da destekle). `is_local=True` ve `id IS NULL` item'ları atla.
2. **Guard**: `_resolve_or_create_track` ve recently-played eşdeğeri — `title`
   boş VEYA `artists` boş VEYA `spotify_id` yoksa **insert etme**, `None` dön.
3. **Temizlik migration'ı**: çöp track'leri + onlara bağlı `playlist_tracks`
   satırlarını sil (5.731 track + 5.632 playlist_tracks). Playlist'ler düzeltme
   sonrası ilk cron'da yeniden dolar (snapshot_id değişmese bile force-resync gerekir
   — snapshot aynı kalacağı için kod "değişiklik yok" deyip atlayabilir, dikkat!).
4. Not: 0023 migration'ı öncesi `playlist_refresh` çalışmaları `pipeline_runs`'a
   kayıt düşememişti (CHECK constraint) — o pencerede sessiz çalışıp çöp üretti.

### Düzeltilmiş gerçek tablo

| | Önceki anlatı | Gerçek (çöp hariç) |
|---|---|---|
| Katalog | 16.968 | 11.237 |
| Genre dolu | 9.917 (%58) | 9.917 (**%88.3**) |
| Gerçek lookup_failed | 7.051 (%42) | **1.320 (%11.7)** |

Sistem sanılandan çok daha iyi durumda; asıl işimiz bu 1.320'yi eritmek ve
tekrarını önlemek.

---

## BÖLÜM 1 — Format matrisi sonuçları (22 track × 3 platform, canlı)

Örneklem: 5 grup — İ'li başarısız, diğer-Türkçe başarısız, ASCII başarısız,
Türkçe kontrol (dolu), İngilizce kontrol (dolu).

| Varyant | Sonuç | Yorum |
|---|---|---|
| **Deezer D1** — mevcut `artist:"A" track:"T"` | 9/21 | İ'li 5 track'te 5/5 BAŞARISIZ. Ayrıca 2 **yanlış sanatçı** döndürdü (aşağıda). |
| **Deezer D2** — aynı sorgu, **unicode-fold** girişle | 13/21 | İ'li track'lerde **5/5 kurtardı**. Fold: `İ→I` ön-değişimi + NFD + combining işaretleri at + lower (`DAİM→daim`, `Gülşen→gulsen`). |
| **Deezer D3** — düz arama `A T` + **sanatçı+başlık doğrulaması** | 14/21 | En yüksek tekil oran. D2 ile birleşimi ≈ **16/21**. Doğrulama: fold'lanmış difflib, artist ≥0.85 VE title ≥0.6. |
| **Last.fm L1** — mevcut `track.getTopTags` | **0/21** | Kontrol (dolu) track'lerde bile 0 tag. |
| **Last.fm L2** — `autocorrect=1` | **0/21** | Fark yaratmadı. |
| **Last.fm L3** — `track.search` → düzeltilmiş adla getTopTags | **0/21 tag** (20/21 eşleşme) | Search track'i buluyor ama o track'lerde de tag yok. |
| **MusicBrainz M1** — mevcut fielded query | 4/21, **hepsinde 0 tag** | Bulunca bile genre taşımıyor. |
| **MusicBrainz M2** — fold'lu query | 4/21, 0 tag | Fark yok. |

### Çıkarımlar (kanıta dayalı, kesin)

1. **Last.fm track-seviyesi bu katalog için ÖLÜ** (TR/underground ağırlıklı).
   Son kontrol track'lerinde bile 0 tag. → `get_lastfm_track_tags_scored`
   çağrısını track akışından **tamamen çıkar** (track başına 1-2 istek tasarrufu).
   Last.fm'in tüm değeri **artist-seviyesinde** (zengin: `trap:100, Turkish Rap:44`).
2. **MusicBrainz recording sorgusu track akışından ÇIKAR** — 1 istek/sn darboğazı
   %100 boşa. (MB *artist* genre'ları ayrı konu, artist profilinde kalabilir.)
3. **Deezer tek track-seviyesi kaynak olarak kalır**, iki aşamalı:
   - Aşama A: `artist:"fold(A)" track:"fold(T)"` (kesin, ucuz)
   - Aşama B (A boşsa): düz `A T` araması + fold'lu difflib doğrulaması
   - **Her iki aşamada da sanatçı doğrulaması ZORUNLU** — mevcut kod yanlış
     sanatçının track'ini kabul edebiliyor: canlıda `Stabil - Kovala` sorgusu
     Ati242'nin track'ini, `Sergey Yenanov - Graceful Ascent` "Melodrama"yı
     döndürdü. (DB'deki bazı mevcut genre'lar bu yüzden şüpheli olabilir —
     ayrı bir denetim konusu, şimdilik kapsam dışı.)

---

## BÖLÜM 2 — Last.fm artist güven kriteri (kalibre edilmiş, somut eşikler)

18 sanatçıda `artist.getTopTags` → worker'ın `normalize_genres` + `are_related`
fonksiyonlarıyla tutarlılık ölçümü:

| Sanatçı | Beklenen | Ölçülen slots | İkili tutarlılık | Sonuç |
|---|---|---|---|---|
| Manifest | çakışma | death metal + pop | **0%** | ✓ yakalandı |
| Azer Bülbül | çakışma | arabesk + black metal | **0%** | ✓ yakalandı |
| **Motive** | temiz sanılıyordu | hip-hop + metalcore + ... | **16%** | ✓ **GERÇEK ÇAKIŞMA YAKALANDI** — ABD metalcore grubu "Motive" ile karışıyor; DB'deki 124 track'i hip-hop. Köre güven 124 track'i zehirlerdi. |
| Şehinşah, Ceza, Egzod, Kamufle, Farazi V Kayra | temiz | tek tür | n/a | ✓ güvenilir |
| CLANN, BEGE, Sleep Fruits | temiz | çok tür | **100%** | ✓ güvenilir |
| Otnicka, Essenger | temiz | electropop+elektronik vb. | **0%** (yanlış alarm) | ✗ taksonomi açığı (aşağıda) |
| Ati242 | temiz | **BOŞ** | — | ✗ normalizer açığı: `hiphop` eşlenmiyor! |

### Tespit edilen normalizer açıkları (uygulamada düzeltilecek)

- **`hiphop` (tiresiz) → `hip-hop` alias'ı YOK** — Ati242 gibi sanatçıların
  gayet net sinyali (`hiphop:100`) tamamen boşa düşüyor; sanatçı bu yüzden
  lookup_failed olmuş.
- **`electropop`, `synthwave`, `synthpop`, `hardstyle` → `elektronik` ailesine
  bağlı değil** — `are_related` bunları akraba saymıyor, temiz sanatçılar
  yanlışlıkla %0 tutarlılık alıyor (Otnicka, Essenger).
- Bu iki düzeltme YAPILMADAN tutarlılık eşiği üretime alınmamalı (yanlış
  pozitif şüphe oranı yükselir).

### Önerilen somut güven kuralı (`lastfm_artist` için)

```
resolve_lastfm_trust(profile, db_track_genres) →  TRUSTED | SUSPECT | EMPTY

1. slots boş → EMPTY.
2. len(slots) == 1 → TRUSTED.                       (Şehinşah, Ceza deseni)
3. İkili are_related tutarlılığı ≥ %50 → TRUSTED.   (CLANN 100, Evgeny 66)
4. Tutarlılık < %50 → db_tracks HAKEMLİĞİ:
   a. Sanatçının DB'de genre'lı track sayısı ≥ 5 ise:
      - DB çoğunluk türü, lastfm slots'un HERHANGİ biriyle akraba →
        yalnız o aile korunur, yabancı slots atılır → TRUSTED (daraltılmış).
        (Motive: DB=hip-hop → metalcore atılır, hip-hop kalır.)
      - Akraba değilse → SUSPECT (profili yazma, lookup_failed bırak).
   b. DB'de <5 genre'lı track → SUSPECT.             (Azer Bülbül 2 track → dokunma)
```

Eşik gerekçeleri: %50 tutarlılık, ölçülen temiz çok-türlülerin (%66-100) altını
ve çakışmalıların (%0-16) üstünü net ayırıyor; 5-track hakemlik eşiği Motive
(124, kesin hakem) ile Azer Bülbül (2, yetersiz) arasını ayırıyor.

---

## BÖLÜM 3 — Artist-merkezli worker akışı (uygulama tasarımı)

Efendim'in onayladığı ilkeler: önce sanatçı kesinleşir → sonra track'ler;
sanatçısı çözülmüş HİÇBİR track kalıcı boş kalamaz; geri kontrol şart.

### Yeni akış (tek cron, iki faz)

```
GENRE CRON (5 dk'da bir, mevcut cron kimliğiyle)

FAZ A — SANATÇI ÇÖZÜMLEME (önce bu biter)
  1. Kuyruk: genres IS NULL + lookup_failed IS NULL track'lerin DISTINCT
     birincil sanatçıları; artists tablosunda taze profili OLMAYANLAR.
  2. Her sanatçı için (batch ~20):
     a. Last.fm artist.getTopTags  → normalize → BÖLÜM 2 güven kuralı
     b. Deezer artist (isim doğrulamalı — mevcut is_artist_match korunur)
     c. MusicBrainz artist (mevcut)
     d. db_tracks frekansı (mevcut)
     e. merge_scores → select_slots → artists tablosuna yaz
        (TRUSTED lastfm artık kaynak listesinde; SUSPECT ise lastfm hariç merge)
  3. Hepsi boş → artists.genre_lookup_failed_at (ama artık 30 gün TTL yerine
     7 gün sonra YENİDEN denenir — "kalıcı kilit" kalkıyor, sınırlı retry).

FAZ B — TRACK DOLDURMA (sanatçısı çözülmüş track'ler)
  1. Kuyruk: genres IS NULL + birincil sanatçısının artists profili dolu.
  2. Track-seviyesi: SADECE Deezer, iki aşamalı (BÖLÜM 1: fold-exact →
     plain+doğrulama). Last.fm track + MB recording ÇAĞRILMAZ.
  3. Deezer track sonucu varsa → mevcut fill_empty_slots ile artist
     profilinden tamamla (aile-süzme korunur).
  4. Deezer track boşsa → artist profili DOĞRUDAN atanır
     (genre_source='artist_profile'). _TRUSTED_BASE_SOURCES'a
     'lastfm_artist' (yalnız TRUSTED skorlusu) eklenir.
  5. Track lookup_failed YALNIZ sanatçı profili de boşsa yazılır.

GERİ KONTROL (aynı cron'un sonunda, ucuz)
  - Bu turda profili YENİ dolan/güncellenen her sanatçı için: o sanatçının
    genre_lookup_failed_at dolu track'lerinin işareti SİLİNİR → sonraki
    turda FAZ B bunları normal akışla doldurur. (Ayrı backfill cron'u
    gerekmez; genre_backfill.py bu tasarımla emekli olur.)
```

### Değişecek dosyalar (uygulama fazı için harita)

| Dosya | Değişiklik |
|---|---|
| `services/spotify_playlists.py` | **P0**: `item.get("item") or item.get("track")` + is_local/id guard |
| `pipeline/playlist_refresh_runner.py` | **P0**: boş title/artists insert guard'ı |
| `pipeline/recently_played_runner.py` | Aynı guard |
| yeni migration | Çöp temizliği (5.731 track + 5.632 playlist_tracks) + playlist force-resync (snapshot_id sıfırla) |
| `services/deezer_genre.py` | `fold()` yardımcısı; iki aşamalı track araması; sanatçı doğrulaması zorunlu |
| `services/genre_normalize.py` | `hiphop` alias; electropop/synthwave/synthpop/hardstyle→elektronik ailesi |
| `services/lastfm_genre.py` | track fonksiyonları akıştan çıkar (fonksiyon durabilir, çağrı kalkar) |
| `services/artist_profile.py` | Güven kuralı (BÖLÜM 2); lookup_failed 7 gün TTL retry |
| `pipeline/genre_runner.py` | İki fazlı akış; MB recording + Last.fm track çağrıları kalkar; geri kontrol adımı |
| `pipeline/genre_backfill.py` | Emekli (geri kontrol akışı yerini alıyor) — silinebilir |

### Beklenen etki (kanıta dayalı tahmin)

- Çöp temizliği: lookup_failed 7.051 → 1.320.
- 1.320'nin ~%43'ünün sanatçı profili zaten var (315/730 sanatçı) → geri kontrol
  + lastfm-TRUSTED ile büyük kısmı dolar.
- Kalanlar için fold'lu Deezer (+%30-45 örneklem kurtarma oranı) + yeni sanatçı
  çözümleme. Gerçekçi hedef: kalıcı başarısızlık **%11.7 → %3-4 bandı**
  (tek-track'lik ultra-niş sanatçılar kabul edilen kayıp).
- Hız/istek bütçesi: track başına MB (1 sn bekleme!) + 2 Last.fm çağrısı
  kalkıyor → enrichment throughput'u belirgin artar, rate-limit baskısı düşer.

## Sıradaki adım

Sonnet 5/Opus: önce **P0 playlist bug'ı** (parser + guard + temizlik migration +
force-resync) — bu, genre işinden bağımsız ve production'ı kanatıyor. Sonra bu
belgenin BÖLÜM 1-3 tasarımını TDD ile uygula.
