# Veri Envanteri — İki Yeni ZIP'in Ürün Entegrasyonu Kararına Hazırlık

> **Amaç:** Efendim bu iki yeni ZIP'ten (Account Data + Technical Log) gelen
> verinin üründe **nerede, nasıl** kullanılacağına Claude ile tartışarak karar
> verecek. Bu doküman o kararın önündeki tüm zemini kurar: *elimizde ne var,
> nerede kullanıyoruz, yeni ne geldi, DB'de nasıl duruyor.* Tahmin yok —
> sayılar 2026-07-27'de canlı DB'den ölçüldü (§1.5).
>
> **Statü:** Karar öncesi envanter. Karar verilince bu dosya `archive/`'a taşınır,
> uygulama planı `docs/plans/`'a girer.
>
> ⚠ **2026-07-28 GÜNCELLEME (plan 07):** Rosso saf Spotify oldu — YT Music + Apple
> Music + **playlist taşıma** kaldırıldı. Bu belgede "playlist taşıma/üretimi" geçen
> yerlerde artık YALNIZ **Spotify playlist OLUŞTURMA** var (taşıma yok). Envanterin
> asıl konusu (iki yeni ZIP verisi → hangi ekran) bundan etkilenmez.

---

## 0. Tek Bakışta Ana Mesaj

Rosso'nun elindeki veri üç kaynaktan geliyor: **(A)** Extended Streaming History
ZIP'i (dinleme geçmişi — ürünün bel kemiği, her yeri besliyor), **(B)** Spotify
Web API (canlı zenginleştirme — kapak, süre, ISRC) + Deezer/Last.fm (genre),
**(C)** iki yeni ZIP: Account Data + Technical Log.

**Kritik bulgu:** (A) ve (B) üründe yoğun kullanılıyor. Ama **(C)'nin doldurduğu
4 tablonun tamamı bugün hiçbir kullanıcı ekranında OKUNMUYOR** — veri sağlıklı
şekilde toplanıp DB'de duruyor (3.005 beğeni, 7.614 playlist olayı, 114 araba
seansı, 7 sinyal) ama yalnız *yazılıyor*, hiç *gösterilmiyor*. Kararın konusu
tam olarak bu: **bu atıl veriyi hangi ürün yüzeyine, nasıl bağlayacağız?**

---

## 1. Elimizde Ne Var? (Kaynak Kaynak, Ölçülmüş)

### Kaynak A — Extended Streaming History ZIP'i (dinleme geçmişi)

Ürünün temel yakıtı. Kullanıcının tüm dinleme geçmişi buradan gelir.

| Tablo | Ne tutar | Canlı doluluk (2026-07-27) |
|---|---|---|
| `play_events` | Her dinleme olayı (track, zaman, süre, platform) | **255.495 satır**, 32 kullanıcı |
| `podcast_events` | Podcast dinleme olayları | 776 satır |
| `tracks` | Çalınan parçaların kataloğu (kimlik + zenginleştirme) | **28.793 track** |

`play_events` bir organik kullanıcıda tek başına **124.849 satıra** ulaşıyor —
bu, "distinct/tüm satır" sorgularında REST'in ~1000 satır sessiz kırpmasının
(§1.65) gerçek bir risk olduğu ölçek. (KVKK export'unda bu yüzden sayfalama
kullandık.)

### Kaynak B — Canlı API Zenginleştirmesi (`tracks` tablosu kolonları)

`tracks` kataloğu ham ZIP'ten gelen isim/URI ile başlar, sonra API'lerle
zenginleşir:

| Kolon | Kaynak | Doluluk | Nerede üretiliyor |
|---|---|---|---|
| `spotify_id` | ZIP (URI'den) | 28.679 / 28.793 (%99,6) | export parser |
| `genres` | **Deezer + Last.fm** (Spotify değil) | 26.280 (%91,3) | `enrichment` cron |
| `isrc` | Deezer/Spotify | 25.361 (%88,1) | `isrc_backfill` cron |
| `duration_ms` | Deezer/Spotify | 25.030 (%86,9) | `isrc_backfill` cron |
| `image_url` (kapak) | **Spotify Web API** | 1.309 (%4,5) | `cover_backfill` cron (yeni, dolduruyor) |

⚠ **Genre neden Deezer/Last.fm, Spotify değil?** Spotify Dev Mode'da genre
uçları kısıtlı + 23 saatlik 429 kotası (rate-limit dersi §1.6). Genre DNA'sı
çok-kaynaklı hiyerarşik kuruluyor. Kapak ise Spotify'dan geliyor çünkü orada
zengin — ama tekil uç + 250ms geçit ile (§1.6).

### Kaynak B (devam) — Türetilmiş kullanıcı kimliği

Yukarıdaki ham+zengin veriden hesaplanan üst katman:

| Tablo | Ne tutar | Doluluk |
|---|---|---|
| `recaps` | Yıllık/aylık recap kartları (JSONB payload) | 163 |
| `user_taste_profile` | Taste kimliği (6 eksen) | 32 (her kullanıcı) |
| `user_genre_vectors` | Genre DNA vektörü | — |
| `playlists` (+ `playlist_tracks`) | Kullanıcı + üretilen playlist'ler | 177 |
| `journey_arc` / `journey_year_milestones` | Journey anlatısı | — |

---

## 2. Bu Verileri Nerede / Nasıl Kullanıyoruz?

| Veri | Ürün yüzeyi | Nasıl |
|---|---|---|
| `play_events` | **Her yer.** Dashboard, `/gecmis` (Dinleme Geçmişi), Recap, Taste, `/mood` | Dinleme sayıları, top şarkı/sanatçı, saat/gün dağılımları, dönem grupları |
| `tracks.genres` | Taste (genre DNA), Recap (yıl türü), `/mood` öneri, eşleşme skoru | Genre contrast ana skor; sosyal eşleşmenin birincil boyutu |
| `tracks.image_url` | `/gecmis` kapak grid, playlist kartları, Recap görselleri | Kapaklı görsel dil (stats.fm ilhamı) |
| `tracks.isrc`/`duration_ms` | Playlist taşıma (eşleştirme), süre bazlı istatistik | ISRC = platformlar arası kesin eşleştirme anahtarı |
| `recaps` | `/recap`, `/recap/[period]` story ekranları | Donmuş JSONB payload (görseller dahil) |
| `user_taste_profile` | `/taste`, sosyal profil, eşleşme | 6 ayrık eksen, TR≠EN ayrı havuz |
| `playlists` | `/playlists`, taşıma, `/mood` | Kullanıcı + Rosso'nun ürettiği playlist'ler |

**Özet:** Kaynak A ve B, ürünün **görünen her katmanını** besliyor.

---

## 3. İki Yeni ZIP — Hangi Veriler Geliyor?

Spotify GDPR export talebinde 3 ZIP farklı gecikmelerle gelir. `streaming_history`
zaten Kaynak A. İki YENİ olan:

### 3a. Account Data ZIP (~4-5 günde gelir)

İşlenen dosyalar → hangi tabloya:

| ZIP dosyası | Ne içerir | Nereye yazılır |
|---|---|---|
| `YourLibrary.json` (beğeniler) | Beğenilen şarkılar (kütüphane) | `liked_songs_events` (event_type='liked') |
| `Playlist1.json` | Kullanıcının playlist'leri + içerikleri | `playlist_track_events` + `playlists` |
| `Wrapped2025.json` | Spotify'ın yıllık özeti | `user_export_signals` (source='wrapped_2025') |
| `YourSoundCapsule.json` | Aylık ruh hâli/tür kapsülü | `user_export_signals` (source='sound_capsule') |
| `Inferences.json` | Spotify'ın kullanıcı hakkındaki **çıkarımları** (reklam ilgi alanları, demografik tahminler) | `user_export_signals` (source='inferences') |

**Hard-discard (içerik okunmadan silinir):** `Identifiers.json`, `Identity.json`,
`UserAttributes.json`, reklam kimlik dosyaları — güvenlik gereği.

### 3b. Technical Log ZIP (~4-5 günde gelir, ~160 dosya, çoğu atlanır)

| ZIP dosyası | Ne içerir | Nereye yazılır |
|---|---|---|
| `AddedToCollection.json` / `RemovedFromCollection.json` | Beğeni ekleme/çıkarma **zaman damgalı** | `liked_songs_events` (liked/unliked + occurred_at) |
| `AddedToPlaylist.json` / `AddToPlaylist.json` | Playlist'e ekleme olayları (zamanlı) | `playlist_track_events` |
| `PlaylistCreated.json` | Playlist oluşturma anları | `user_export_signals` (playlist_created) |
| `CarDetectionEvent.json` | Arabaya bağlanma/çıkma çiftleri | `car_sessions` (connected/disconnected + süre) |
| `DaylistGenerated.json` | Günün saatine göre üretilen daylist'ler | `user_export_signals` (daylist_aggregate) |
| `OnRepeatContents.json` | Sürekli tekrar dinlenenler | `user_export_signals` (on_repeat) |
| `HomeSectionResponse.json` | Ana ekranda gösterilen kategoriler | `user_export_signals` (home_section_categories) |
| `ShuffleSequenceEvent*.json` | Karıştırma davranışı | (işlenir, sinyal) |

**Hard-discard:** `DeviceIdentifier.json`. Geri kalan ~160 dosya: atlanır.

### Ne kadar zengin? (Efendim'in gerçek ZIP'i, canlı DB — 2026-07-27)

| Tablo | Satır | Kaynak |
|---|---|---|
| `liked_songs_events` | **3.005** | Account (kütüphane) + Technical Log (zamanlı) + YT Music |
| `playlist_track_events` | **7.614** | Account + Technical Log |
| `car_sessions` | **114** | Technical Log (CarDetection) |
| `user_export_signals` | **7** (7 farklı kaynak) | Wrapped, SoundCapsule, Inferences, Daylist, OnRepeat, PlaylistCreated, HomeSection |

---

## 4. DB'de Bu Verileri Nasıl Tutuyoruz?

### Tasarım ilkesi: olay tabloları vs. sinyal tablosu

İki yeni ZIP verisi **iki desende** tutuluyor:

**(1) Yapılandırılmış olay tabloları** — sık, sayılabilir, zaman serisi olan
veriler kendi tablosunda, tiplenmiş kolonlarla:

```
liked_songs_events (id, user_id, spotify_uri, event_type 'liked'|'unliked',
                    occurred_at, platform, external_id, import_job_id)
playlist_track_events (id, user_id, track_uri, playlist_uri, added_at,
                       platform, import_job_id)
car_sessions (id, user_id, connected_at, disconnected_at, duration_seconds,
              import_job_id)
```

**(2) Esnek sinyal tablosu** — her biri farklı şekilli, seyrek, "bir kere gelir"
veriler tek bir JSONB tablosunda:

```
user_export_signals (id, user_id, signal_source, signal_data JSONB,
                     imported_at, export_job_id)
  -- Upsert: aynı (user_id, signal_source) yeni import eskiyi override eder.
```

**Neden bu ayrım?** Beğeni/playlist/araba olayları sayı ve sorgu gerektirir →
tiplenmiş kolon + index mantıklı. Wrapped/SoundCapsule/Inferences ise her biri
kendine özgü şekilli, yılda bir gelen belge → şemayı her biri için ayrı tablo
yapmak yerine JSONB'de esnek tutmak doğru (şema drift'i olmaz).

### Kanıt / izlenebilirlik

Her satırda `import_job_id`/`export_job_id` var → hangi ZIP'ten geldiği izlenir.
ZIP Storage'dan silinse bile `export_jobs` karnesi (`matched_events`,
`skipped_events`, `export_type`) "ZIP'te ne vardı" sorusunu cevaplar.

### ⚠ Bu tabloların bugünkü durumu: YAZILIYOR ama OKUNMUYOR

Kod taraması (2026-07-27): `liked_songs_events`, `playlist_track_events`,
`car_sessions`, `user_export_signals` — **`src/` (frontend/ürün) içinde hiçbir
okuma yok.** Yalnız worker parser'ları yazıyor (+ yeni KVKK data-export okuyor).
Bu, kararın çıkış noktası.

---

## 5. Karar İçin Açık Sorular (tartışılacak)

Bu envanter kararı vermez; zemini kurar. Efendim + Claude'un tartışacağı sorular:

1. **Beğeni geçmişi (`liked_songs_events`, 3.005 olay)** — zaman damgalı beğeni/
   çıkarma akışı elimizde. Bu "beğeni yolculuğu" nereye? Taste'e bir "en çok
   beğendiğin dönem" mi, Recap'e bir kart mı, `/gecmis`'e ayrı sekme mi?

2. **Playlist olayları (`playlist_track_events`, 7.614)** — hangi şarkıyı ne
   zaman hangi playlist'e ekledin. Journey'e "playlist kürasyon anları" mı?

3. **Araba seansları (`car_sessions`, 114)** — "araba müziği" bir mood/bağlam
   mı? `/mood`'a "Araba" modu mu (zaten Gece Sürüşü var)?

4. **Sinyaller (`user_export_signals`)** — özellikle `inferences` (Spotify'ın
   senin hakkındaki çıkarımları) güçlü bir ayna olabilir: "Spotify seni böyle
   görüyor, Rosso ise şöyle." Wrapped/SoundCapsule ile Rosso Recap'i
   karşılaştırmak? Bu, felsefedeki "unuttuğun hâlini hatırla" ile örtüşür mü?

5. **Öncelik + özellik kilidi** — bu ZIP'ler geç geldiği için (4-5 gün) UI'da
   kilit sistemi var. Hangi özellik hangi ZIP'e bağlanacak, kilit metni ne?

---

## İlgili Dokümanlar

| Dosya | İçerik |
|---|---|
| `docs/reference/export-zip-sistemi.md` | ZIP upload + worker + 3 ZIP tipi + parser mimarisi |
| `docs/reference/veri-ozellik-kilit-haritasi.md` | Hangi veri → hangi özelliği açar |
| `docs/reference/spotify-veri-yonergesi.md` | Tüm ZIP dosyaları + seçim kararları |
| `docs/vision/urun-felsefesi-kuzey-yildizi.md` | "Hatırlama" ekseni — 4. sorunun felsefi zemini |
