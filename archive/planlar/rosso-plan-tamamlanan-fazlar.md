# Tamamlanmış Fazlar — Arşiv

> `rosso-production-continuous-plan.md`'den **2026-07-17**'de kesilen tamamlanmış (✅) fazlar.
> 13 bölüm / 7 blok. Tarihsel kayıt — güncel gerçek koddadır, otorite değildir.

---

## TAMAMLANMIŞ FAZLAR


| Faz                                | Özet                                                                                                                                                                                                                                                | Commit                |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| **Platform Auth Hardening**        | Spotify+YT OAuth, token refresh, settings UI banner                                                                                                                                                                                                 | `3e302c2`             |
| **FAZ A**                          | Spotify+YT OAuth connect route'ları, socket.io kaldırıldı                                                                                                                                                                                           | `547440e`, `d3a67dd`  |
| **FAZ B**                          | Migration 0001–0014 canlı DB, worker Railway deploy, `/health` 200                                                                                                                                                                                  | `8a126f4`             |
| **FAZ C**                          | Güvenlik header'ları (CSP/HSTS/X-Frame), Supabase advisor temizliği, Lighthouse a11y ≥ 95                                                                                                                                                           | `be5df1b`, `79b8874`  |
| **FAZ D**                          | `feature/phase-5` → `master` merge                                                                                                                                                                                                                  | —                     |
| **FAZ G.1–G.5**                    | Stale job guard, idempotency, heartbeat, spotify_lookup.py, exponential backoff, yapılandırılmış logging, startup health-check                                                                                                                      | `8a126f4`, `91da081`  |
| **FAZ G.7**                        | Export UI kalıcılığı, dönem tarihleri, geçmiş listesi                                                                                                                                                                                               | `54a1ab6`             |
| **FAZ H–K (UI Yükseltme)**         | Token/renk/tipografi denetimi, card/button/nav etkileşimi, skeleton shimmer, bento grid, asimetrik layout, spring motion, Lighthouse a11y ≥ 94, Best Practices 100. Alt-plan: `docs/plans/ui-improvement-plan.md` — FAZ UI-A, UI-C tamamlandı | `7c86f1b`, `b1124aa`  |
| **Profil Sayfası Yeniden Tasarım** | 2-sütun layout, ProfileHeader, genre gradient hero (`GENRE_GRADIENTS` 18 genre), double-bezel avatar, time-of-day ikon, sphere tamamen kaldırıldı                                                                                                   | `9f8b7cc`, pending    |
| **Genre Enrichment**               | `deezer_enrichment.py` — Deezer→MusicBrainz→Last.fm 3 katman, ~90 GENRE_MAP                                                                                                                                                                         | `13e129b`             |
| **Smart Dedup + Unique Index**     | Tarih aralığı bazlı dedup, fingerprint pagination, `(user_id, played_at, spotify_track_uri)` unique index                                                                                                                                           | `ba91ec4`, `200bbe6`  |
| **Circuit-Breaker**                | HTTP/2 ConnectionTerminated → SpotifyQuotaExhausted, FailedView UI                                                                                                                                                                                  | `bdedcbd`, `8b9bd72`  |
| **Recap Veri Doğruluğu**           | PostgREST 1000-satır limiti çözüldü — 5 DB-side aggregate RPC (migration 0020, 0021 IDOR guard). alltime 36 saat → 4579 saat                                                                                                                        | Oturum 21             |
| **Recap UI**                       | Donut chart platform dağılımı, TASTE hero kart, format düzeltmeleri, recap → arşiv sayfası dönüşümü                                                                                                                                                 | Oturum 21–22          |
| **Dashboard Yeniden Yapılanma**    | Canlı istatistikler recap'ten dashboard'a taşındı, AnimatePresence slide, period seçiminde scroll:false düzeltmesi                                                                                                                                  | Oturum 22             |
| **Güvenlik**                       | IDOR, SECURITY DEFINER, leaked password protection, anon SELECT kaldırıldı (migration 0019–0021)                                                                                                                                                    | Oturum 21             |
| **Worker Pipeline Güvenilirliği**  | `send_metadata_message` sessiz failure → 3-deneme retry, `_recover_stale_jobs` completed job'ları da yakalıyor, `_auto_trigger_pending_backfill` startup'ta devreye giriyor, `album_image_url` artık yazılıyor                                      | `4b90286` (Oturum 23) |
| **Musical Journey Anlatı Sistemi** | 24 modül, 256 benzersiz kombinasyon; `data/narrative-modules.json`, `src/lib/journey/narratives.ts`; §10.7 `recap-journey-backend-mimarisi.md`'ye eklendi                                                                                                       | Oturum 23             |


| **Worker Yeniden Kurgu**           | Cron-tabanlı durumsuz worker: pgmq→DB-kuyruk, bellek→`api_cooldowns`, ISRC backfill→Spotify artist-genre, 2 Railway cron. 840 satır main.py→4 net modül (3132 satır silindi). Spec+plan: `docs/superpowers/`. Worker 163 test. | Oturum 31 (2026-06-30) |
| **Tüm App Yeni Şemaya Uyarlama**   | Frontend analytics (engine/identity/profile) raw_*→tracks JOIN, RPC title/artist_name. Yeni DB type-gen → 91 gizli drift; düşen özellik tabloları geri (migration 0015: sync_rules, auto_playlist, migration_jobs, user_preferences). type-check 0, lint 0, 158 test, build OK. | Oturum 31 (2026-06-30) |
| **Parser Düzeltme — Gerçek Spotify Format** | Account/Technical Log parser'ları gerçek alan adlarına (`message_item_uri`, `timestamp_utc`, `message_is_car_connected` vb.) çekildi. Inferences `Interest \| Music \|` prefix filtresi. Mixed ZIP desteği. zip_detect `message_*` anahtar kümesiyle. 10 görev TDD. 166 test. | Oturum 32 (2026-06-30) |
| **Export/Enrichment Sağlamlaştırma** | Spotify lookup export'tan kaldırıldı (timeout → SIGKILL). Stale-job recovery. `insert_tracks_batch` 42702 ambiguity fix (migration 0016). 122.996 event, 11.227 track 29.7sn'de işlendi. | Oturum 32 (2026-06-30) |
| **Genre — Deezer + Last.fm**       | Spotify Dev Mode 23 saat 429 → terk edildi. Deezer (artist+title search)+Last.fm fallback. `genre_normalize.py` ~20 kanonik tür. `genre_runner.py` yeniden kurgu. LAST_FM_API_KEY config fix. 184 test. Canlı doğrulandı: Ezhel→hip-hop, Fall Out Boy→alternatif. | Oturum 32 (2026-06-30) |
| **Genre DNA Sistemi**               | Eski düz-liste sistem tamamen yeniden yazıldı: çok kaynak (Deezer+Last.fm+MusicBrainz), ağırlıklı skor (`source_weight×count×frequency_bonus`), hiyerarşik sözlük (60+ tür), 2 katman (`genre_data` jsonb DNA + `genres[]` düz). `artists` tablosu (5 slot, 30 gün cache). Aile-süzme (`are_related`) isim çakışmasını (manifest→death metal) track-tabanlı çözdü. 236 test. Spec+plan: `docs/superpowers/`. | Oturum 33 (2026-07-01) |
| **Genre Başlık Temizleme + Çapa**   | feat.'li şarkılar Deezer'da bulunamıyordu (6'da 3 boş) → `title_clean.clean_title`, iki aşamalı arama (ham→temiz). Çapa: Deezer track hit'inin doğrulanmış sanatçı adı `is_artist_match` ile artist profiline geçirilir (kör arama yanlış sanatçı bulmasını önler); cache anahtarı DB adı sabit kalır. 252 test. `Alternatif` down-weight kasıtlı YAPILMADI (gerçek sinyal — Anıl Piyancı örneği). | Oturum 34 (2026-07-01) |
| **Genre Rate-Limit Dayanıklılık**   | Tam katalog öncesi 2 risk giderildi: MusicBrainz global seri kilit (`threading.Lock`, 8 paralel thread'de bile 1 req/sn garanti), Deezer/Last.fm 429→`RateLimitError`→`set_cooldown` besleme (track `lookup_failed` yazılmaz, sonraki cron dener). `batch_limit` 150→40. 258 test. Canlı doğrulama: 18 test track, 17/18 doğru, ~56sn, 0 hata. | Oturum 34 (2026-07-01) |
| **Platform Senkronizasyonu — Plan Hazır** | Kök neden: Rosso'nun canlı senkron mimarisi hiç yazılmamış (ZIP-only). 2 NotebookLM doğrulama turu + kapsamlı spec (`2026-07-02-platform-senkronizasyon-design.md`) + 23 task'lık implementasyon planı (`2026-07-02-platform-senkronizasyon.md`, 9 faz: Spotify recently-played sync saatlik+pagination sıfır kayıp, playlist ZIP+API hibrit+CRUD, YT Music kademeli — resmi API→ytmusicapi okuma→yazma). Fable 5 ile ikinci gözden geçirme 2 gerçek bug (`YtThrottle` sınıfı yok, `/yt/playlists/remove-items` endpoint yok) + 6 plan düzeltmesi buldu (en kritik: `playlist_tracks` UNIQUE constraint uyumsuzluğu). **[2026-07-12: iş CANLI; araştırma/plan/tasarım dosyaları arşiv temizliğinde silindi — kararlar `2026-07-02-platform-senkron-karar-ozeti.md`'de, mimari `reference/teknik-mimari-referansi.md`'de.]** | Oturum 35 (2026-07-02) |
| **Platform Senkronizasyonu — Faz 0-5 Uygulandı + Canlı Doğrulama** | Cursor ile faz faz (Task 1-16): Faz 0-1 ön doğrulama+ortak altyapı, callback token-encrypt güvenlik açığı bulunup düzeltildi (OAuth token'lar düz metin kaydediliyordu), Faz 2 Spotify recently-played sync, Faz 3 playlist tazeleme, Faz 4 playlist CRUD+scope genişletme, Faz 5 nightly_sync aktivasyonu. Her Cursor raporu diskte doğrulandı (git log+pytest/npm test — körü körüne güvenilmedi). **Sonra canlı test turu (gerçek Spotify API + gerçek DB) — 3 kritik bug bulundu ve düzeltildi:** (1) `token_cipher.py` TS↔Python format uyumsuzluğu (tüm Faz 2-5'i etkiliyordu, mock testler yakalayamamıştı), (2) Spotify playlist API şema değişikliği (`tracks`→`items`), (3) Spotify DELETE endpoint deprecated şema kullanımı. Canlı doğrulama: 50 gerçek dinleme kaydı, 102 playlist/5632 track senkronu, uçtan uca playlist CRUD testi. Worker suite 295 PASS, TS suite 180 PASS. **Hiçbir Railway cron'u henüz kurulmadı** (tüm fazlar bitince hep birden devreye alınacak, Efendim kararı). Sırada Faz 6-9 (YT Music + kapanış). | Oturum 36 (2026-07-02) |
| **Genre — Deezer Artist DNA (çoklu-albüm genre_id çoğunluğu)** | Kök neden: `get_deezer_artist_genres_scored` tek top-track albümüne bakıyor + Deezer albüm nesnesinin `genres.data` alanı TR'de sık boş (asıl tür `genre_id`'de). Motive (Türkçe rapçi) → yanlış "elektronik"/"pop" (raw 0.005). Fix: sanatçının **çoklu albümünün `genre_id`'lerini** topla → çoğunluk (Motive 42/48 = Rap/Hip Hop). Deezer sabit tür-ID haritası. TDD. Sistemik: aynı açık kim bilir kaç sanatçıyı etkiledi → etkilenenler yeniden çözülecek. | Oturum 37 (2026-07-04) |
| **FAZ P3.6 — YT Music Resmi API + Canlı Doğrulama** | `ytmusicapi`'nin OAuth ile kırık iç API'si terk edildi, resmi YouTube Data API v3'e geçildi (search/create/add-item, kota sayacı 100/gün). Efendim gerçek hesabında canlı doğruladı — "Rosso Test" playlist'i 6 track ile Spotify'dan YT Music'e taşındı. Ek 2 bug bulunup düzeltildi: YT access token otomatik yenileme yoktu (`ensureValidToken` eklendi), `migration_jobs.debug_log` sütunu koddan yazılıyordu ama migration'da yoktu (migration 0029 ile eklendi). Worker 9 test + router 4 test. | Oturum 38 (2026-07-05) |

**DB durumu (2026-07-02 — Genre DNA production açılışı):**

- Migration 0001–0020 uygulandı (0019: `artists` genre profil, 0020: `tracks.genre_data`).
- **Canlı veriler:** 122.996 play_event, 11.227 track (gerçek Streaming History ZIP işlendi).
- **Genre DNA — tam katalog açıldı, enrichment cron 5 dakikaya alındı (Efendim, Railway).**
  `batch_limit=40`, tahmini tempo ~480 track/saat → tam katalog ~23 saatte tamamlanır.
  18 test track ile canlı doğrulandı (17/18 doğru tür, 1 dürüst lookup_failed — Chef Bi,
  3 kaynakta da gerçek veri yokluğu). İzleme devam ediyor: ilerleme/kalite/hız/sağlık.
- Genre kaynağı: **Deezer + Last.fm + MusicBrainz**, ağırlıklı DNA, aile-süzme + çapa korumalı.
- Railway 3 cron servisi kurulu ve çalışıyor (health-web + export-cron + enrichment-cron).

---


### FAZ UI-PAGES — Marketing ve Dashboard Sayfa Redesign (✅ TAMAMLANDI — Oturum 25)
- `/blog`: Editorial dark, büyük hero + liste, post detay okuma süresi
- `/pricing`: İki plan kartı + karşılaştırma tablosu, gradient featured kart
- `/automations`: Yeni `automations.module.css`, MonthlyPlaylistRule + SyncRulesList güncellendi
- Frontend lint: 10 error → 0 error (StatBar, RecapSlideWrapper, spotify-export, connections, palette)


#### FAZ RECAP-R6 — Musical Journey (✅ backend + UI — 2026-07-11)

> **Bağlam:** Anlatı motoru (24 modül → 256 kombinasyon) Oturum 23'te kodlandı ama HİÇBİR
> yere bağlı değildi (commit 1067038). Girdisi dinleme verisinden türetilmiyor — **MILESTONES
> anketiyle SORULUYOR** (`recap-journey-backend-mimarisi.md` §5.1). Eksik olan tek fonksiyon değil,
> modülün tamamıydı.
>
> **Efendim kararları (2026-07-11):**
> - **Gizli Matris korunuyor** (§5.3) — anket cevapları anlatıda birebir tekrarlanmaz.
>   Uygulama notu: sihri bozmayacağım ama *"bunu müziğinden okuduk"* diye **açık bir iddiada
>   da bulunmayacağım** (yanılsama ≠ yalan). Anket cevapları gizlilik metninde beyan edilir.
> - **Kilit dokümandaki gibi** (§5.2): kullanıcının SAHİP OLDUĞU tüm yıllık recap'ler
>   izlenmiş + 4 anket sorusu cevaplanmış. ⚠ Efendim'in 10 yıllık recap'i var (2017–2026)
>   → kapı ağır; bilinçli seçim.
> - **Önce backend**, UI sonra (Efendim/Cursor giydirecek).

- [x] Migration **0065**: `recap_views` (izleme takibi — HİÇ YOKTU, kilit için şarttı) +
      `journey_milestones` (4 anket cevabı, CHECK'ler anlatı motorunun preset tipleriyle birebir) +
      `journey_arc`; hepsi RLS'li
- [x] RPC `mark_recap_viewed` — recap'in sahipliğini de doğrular (kimse başkasının recap'iyle
      kilidi açamaz) → `/api/recap/viewed`
- [x] RPC `save_journey_milestones` → `/api/journey/milestones` (sunucu tarafı preset doğrulaması)
- [x] RPC `get_journey_lock_status` — açık mı + EKSİK NE (UI dürüst ilerleme gösterebilsin).
      Canlı test: 0/10 kilitli → anket → 1/10 kilitli → **10/10 AÇILDI** ✓
- [x] Migration **0066**: RPC `build_journey_arc` — üç omurga (§10.1). Dönemler **değişimde
      kesilir** (ardışık aynı tür birleşir), yoksa "Hip-Hop Dönemi" 6 kez tekrarlanırdı.
      `genre_to_label` = 0054'teki sözlüğün TEK OTORİTE hâli (iki yerde yaşatmak drift üretir).
- [x] TS: `lib/journey/read.ts` — motor (`assembleJourneyNarrative`) gerçek veriye bağlandı;
      10 test (Gizli Matris testi dahil: anket cevapları anlatıda birebir GEÇMİYOR)
- [x] KURULMAYAN (YAGNI): `journey_snapshots` — `journey_arc` dönemsel veriyi zaten taşıyor.

**Canlı bulgu + düzeltme:** İlk sürümde 2020–2026'nın tamamı tek "Eklektik Dönem"e çöktü
(entropi ≥2.0 hepsini aynı etiketledi) → 7 yıl tek kutuda, **2025'teki gerçek hip-hop→pop
kayması GÖRÜNMEZ oldu**. "Eklektik" artık SIFAT: "Eklektik Hip-Hop Dönemi" / "Eklektik Pop
Dönemi". Kimliği ezmiyor, niteliyor.

**Gerçek çıktı (Efendim'in verisi):** Dua Lipa "New Rules" (2017) → 2017 Pop · 2019 Hip-Hop ·
2020–2024 Eklektik Hip-Hop [Chef Bi ×264] · 2025–2026 Eklektik Pop [Don Toliver ×144] →
INNA "Morenito" (bugün). En büyük kayma: **Eklektik Hip-Hop → Eklektik Pop (2025)**.

**KALAN (UI — Efendim/Cursor):** ~~4 soruluk anket ekranı · `/journey` rotası · kilitli kart ·
story-deck kapanışında `/api/recap/viewed` çağrısı · görsel dil (§6).~~ **✅ 2026-07-11 Cursor UI**
(anket story-deck'e gömülü · `/journey` · kilitli/açık kart · viewed zaten vardı · §6 spring+geometri)

---


### FAZ P3.6 — YT Music Playlist Yazma: Resmi YouTube Data API v3'e Geçiş (✅ TAMAMLANDI — Oturum 2026-07-05, canlı doğrulandı)

**Kök neden:** P3.5 notuna bak — `ytmusicapi`'nin `create_playlist`/`add_playlist_items`
çağrıları resmi olmayan bir iç API kullanıyor ve bu artık kırık.

**Çözüm:** Playlist YAZMA işlemlerini (`create_playlist`, `add_playlist_items`,
`remove_playlist_items`) `ytmusicapi`'den çıkarıp **resmi YouTube Data API v3**
(`googleapis.com/youtube/v3/playlists`, `.../playlistItems`) ile değiştir.
Kısıtlar:
- Resmi API bir "video"ya track ekler (videoId gerekir) — `ytmusicapi.search()`
  (OKUMA işlemi, muhtemelen hâlâ çalışıyor çünkü search farklı endpoint kullanıyor
  olabilir — doğrulanmalı) veya YouTube Data API v3 `search.list` ile şarkı için
  en iyi video eşleştirmesi yapılmalı.
- OAuth scope zaten `https://www.googleapis.com/auth/youtube` (yazma dahil) —
  scope değişikliği gerekmiyor, mevcut device-code token'lar kullanılabilir.
- `get_history`/`get_library_songs`/`get_playlists` gibi OKUMA fonksiyonlarının
  hâlâ çalışıp çalışmadığı ayrıca doğrulanmalı (aynı 400 hatasını verebilirler,
  P3.5'te search endpoint'inde de aynı sorun bildirilmişti — GitHub #676).

**TDD zorunlu.** Sıfır regresyon: mevcut worker `/yt/*` endpoint'leri (okuma)
bozulmamalı.

**Doğrulama sonucu (2026-07-04, izole debug):** Kapsam beklenenden büyük —
sadece `create_playlist` değil, `search`, `get_library_playlists`, `get_history`
dahil `ytmusicapi`'nin OAuth ile yaptığı **her çağrı** aynı "400 invalid argument"
hatasını veriyor. Kütüphanenin OAuth desteği şu an (2026-07-04 itibarıyla, Google
sunucu tarafı değişikliği sonrası) tamamen kırık — yalnızca playlist yazma değil.
Resmi API'ye geçiş bu yüzden şarkı arama/eşleştirme mantığını da kapsayacak
(YT Music'e özel ATV/OMV video tipi önceliği kaybolur, YouTube genel video
araması ile değiştirilmesi gerekir).

**Manuel doğrulama (2026-07-04):** Resmi YouTube Data API v3 ile izole script
testinde tüm zincir çalıştı — `playlists.list` (200, 14 gerçek playlist),
`playlists.insert` (200, gerçek playlist oluştu), `search.list` (200, doğru
video eşleşmesi), `playlistItems.insert` (200), `playlists.delete` (204,
temizlik). Aynı device-code OAuth token (`youtube` scope) ek yetki gerekmeden
resmi API'de de çalışıyor.

**NotebookLM soru seti + karar özeti** (`docs/archive/superpowers-gecmis/2026-07-04-yt-music-official-api-soru-seti.md`):
- **Kota gerçeği (kritik kısıt):** `search.list` = 1 birim, `playlists.insert`/
  `playlistItems.insert` = 50 birim/çağrı. Günlük genel kota 10.000 birim AMA
  ayrıca **günlük 100 `search.list` çağrısı sınırı var** (proje geneli, tüm
  kullanıcılar paylaşır) — bu, şarkı başına 1 arama gerektiği için asıl darboğaz.
  Batch insert endpoint'i yok, her şarkı ayrı çağrı gerektirir.
- **Karar (Efendim, 2026-07-04):** MVP için playlist başına **50 şarkı üst
  sınırı**. Kota aşımında (`quotaExceeded`/`dailyLimitExceeded`, HTTP 403) net
  hata mesajı + "yarın tekrar dene" — kuyruğa alma/otomatik devam YOK (basit
  tutulacak, gerekirse sonra eklenir).
- **Arama kalitesi:** ATV/OMV gibi resmi bir video-tipi sinyali yok. Eşleştirme
  `snippet.channelTitle` + `snippet.title` + süre toleransı ile manuel yapılmalı
  (`videoDuration`/`videoEmbeddable`/`videoSyndicated` filtreleriyle daraltılabilir).
- **Hata haritası:** `videoAlreadyInPlaylist` → sessizce atla (skip);
  `videoNotFound` → unmatched say; `playlistContainsMaximumNumberOfVideos` /
  `maxPlaylistExceeded` → işlemi tamamen durdur (fail-fast).
- **Sıra:** `position` alanı GÖNDERİLMEMELİ (manuel sıralama olmayan listede
  `manualSortRequired` hatası verir) — track'ler Spotify sırasıyla art arda
  (sıralı/senkron) insert edilerek doğal sıra korunur.
- **Metin temizliği:** playlist başlığı/açıklamasından `<`/`>` karakterleri
  sanitize edilmeli (resmi API'de playlists için belgelenmemiş ama
  channelSections gibi diğer kaynaklarda kesin yasak — güvenli varsayım).

**Uygulandı** (commit `c33b551`): `ytmusic_official.py` (search_video_official,
create_playlist_official, add_playlist_item_official + kota sayacı
`yt_search_quota.py`), router `/yt/official/*` 3 endpoint, TS `client.ts`
(searchYtVideoOfficial/createYtPlaylistOfficial/addYtPlaylistItemOfficial),
`migration/engine.ts`'in YT Music dalı tamamen bunlara yönlendirildi
(`YT_MUSIC_MAX_TRACKS = 50` limiti dahil). Worker: 9 test (hata haritası tam —
kota aşımı, sanitize, maxPlaylistExceeded, duplicate skip, playlistFull,
videoNotFound). Router: 4 test.

**Oturum 2026-07-05 ek doğrulama + düzeltme:** Efendim gerçek YT Music
hesabında canlı test etti — "Rosso Test" playlist'i 6 track ile Spotify'dan
YT Music'e başarıyla taşındı (görsel doğrulama). Bu sırada bulunan 2 ek sorun
düzeltildi: (1) `getUserTokens` artık `ensureValidToken` ile YT access token'ı
otomatik yeniliyor (token 1 saatte doluyor, önceden yenileme mekanizması
yoktu — bayat token'la sessiz 401 riski). (2) `migration_jobs.debug_log`
sütunu koddan yazılıyordu ama migration'da tanımlı değildi (her taşımada
sessiz DB hatası) — migration `0029` ile eklendi, canlı Supabase'e uygulandı.

**Önkoşul:** P3.5 tamamlandı ✅. **TAMAMLANDI, canlı üretimde çalışıyor.**

---


### FAZ SOCIAL — Sosyal Platform Modülü (🤖 AGENT, subagent'lerle) — Rosso'nun son era'sı

> **Durum (2026-07-08):** ✅ **UÇTAN UCA İNŞA EDİLDİ** (S1-S7 tamam). Migration 0042-0050
> canlıda; UI (/onboarding, /u/[username], /discover, /messages, /settings/privacy) + nav +
> profil aksiyonları bağlı. Doğrulama: type-check ✅ build ✅ test 226/226 ✅ (lint yalnız
> pre-existing hata). Efendim canlı test edip iteratif düzeltecek → sonra recap modülü.
> Spec: `docs/archive/superpowers-gecmis/2026-07-08-social-media-modulu-spec.md`.
> Otorite kararlar: `docs/reference/sosyal-platform-kararlari.md` (Modül 1-4 + EK A/B). Efendim
> spec + planı önceden onayladı; **kod aşamasında soru sorulmadan** ilerlenir, Efendim
> canlı test edip düzeltmeleri iteratif yapar. Modül 1 (zevk modeli) P6'da CANLIDA →
> bu faz Modül 2/3/4 + profil kartı + kayıt inşa eder, P6 taste verisi üzerine oturur.
>
> **Yeni social sayfaları UI:** Rosso dilini (dark-first/amber/8pt/monospace/AI-slop-yok)
> koru + `docs/design/styles/`'ten Editorial/Bento/Card/Swiss/Minimalism mix (spec §3.1).

**Önkoşul:** P6 tamamlanmış ✅ (taste tabloları + genre vector canlı).

- [x] **S1 — DB şeması + RLS (migrations).** `social_profiles` (+ public view, gender_pref
  gizli), `profile_photos`, `follows`, `blocks`, `reports`, `match_requests`,
  `match_daily_slots`, `match_passes`, `conversations`, `messages`, `comments`,
  `user_consents`. RLS her tabloda (`auth.uid()` wrap); `are_blocked` helper. `db:types`
  MCP ile güncelle (spec §1).

- [x] **S2 — Kayıt/onboarding (EK B).** `/register` → 18+ gerçek doğum tarihi kapısı +
  granular rıza (müzik/taste/cinsiyet-tercih ayrı). `/onboarding` wizard: username,
  cinsiyet, cinsiyet tercihi, doğum tarihi, fotoğraf (1-3). Foto pipeline: private
  bucket + server re-encode (EXIF strip) + UUID + signed URL (Modül 4.6).

- [x] **S3 — Profil kartı (EK A).** `/u/[username]` public profil: iki yüzlü flip kart
  (ön=müzik kimliği: identity kelimeleri + top-5 + dinleme dakikası; arka=sosyal:
  takipçi/takip + Takip/Mesaj/Comment). Taste özeti (P6 verisinden). Editorial+Card
  stili. `hidden_set` uygulanmış top-5.

- [x] **S4 — Eşleşme + öneri (Modül 2).** `build_match_batch` RPC (Multi-Channel
  Retrieval: Kanal A genre kosinüs + Kanal B high-IDF; hard filter cinsiyet çift-taraflı
  + block + anti-tekrar; heavy scoring S_final = 0.85·S + 0.15·davranış; iki şerit ayrı
  örtüşme). `/discover`: günlük 5 eşleşme kovası (slot mantığı §2.2) + öneri tab
  (çeşitlilik + mood homojenlik limiti). Uyum % (percentile, cold-start fallback).
  Bento+Swiss stili. v1 SQL kosinüs (HNSW v2'ye ertelendi).

- [x] **S5 — Takip + mesajlaşma + comment/intro (Modül 3).** `follows` + karşılıklı
  takip → Mesaj kilidi. `conversations`/`messages` + Supabase Realtime (`/messages`,
  `/messages/[id]`). Comment/intro görünürlük asimetrisi (§3.2) + ret sayacı (2. ret →
  engel). Sohbet açılış üç yol (mutual/comment/match). Minimalism stili. Rate limit.

- [x] **S6 — Block/report + moderasyon + gizlilik.** `block_user` (follows iki yönlü
  sil, sessiz, her yüzey filtre) + `unblock_user`. `report_target` → moderasyon kuyruğu
  (v1 manuel). `/settings/privacy`: block listesi + unblock + görünürlük toggle + rıza.

- [x] **S7 — Doğrulama + Efendim canlı test.** type-check/lint/test/build sıfır
  regresyon; nav'a `/discover` + `/messages` eklenir; Efendim canlı test → iteratif
  düzeltme. commit + log + push (social bitince).

- [x] **S8 — Profil zenginleştirme (2026-07-10).** (a) İlgi havuzu 16 → 73, 7 kategoriye
  ayrıldı; kategorik akordiyon + Türkçe-duyarlı arama (`InterestPicker`). (b) Şarkı-tipli
  prompt'lar: cevap serbest metin yerine kullanıcının kendi dinleme geçmişinden seçilir
  (migration 0060: `profile_prompts.track_id` + `search_my_tracks` RPC), profilde kapakla
  gösterilir. (c) Profil fotoğrafına ✏ ile foto yönetimi (ekle/sil/ana yap, kırp-döndür).
  (d) 10 sentetik test profili zenginleştirildi (şehir/üniversite/meslek/8 ilgi/7 prompt).
- [x] **S4 sonrası eşleşme sinyali incelemesi (2026-07-11).** Mevcut `pair_match_score`
  ile Musical Journey/recap, platform senkronu, playlist hareketleri, ISRC ve davranışsal
  verinin kesişimi incelendi; uygulanabilir sinyal tasarımı `docs/archive/match-alghorithm-reviev.md`
  altına eklendi. Kod veya şema değişikliği yapılmadı.

**Kapsam dışı (v1, spec §5):** feed YOK; pgvector HNSW v2; CSAM/görsel moderasyon
otomasyonu (launch-öncesi ayrı iş); cross-border/VERBİS/avukat (Modül 4.1, launch-öncesi).
KVKK hukuki süreci teknik geliştirmeyle paralel — Efendim yürütür.

---

### FAZ UI-1 — Hayalet token + bulanık kapak (2026-07-11)

Efendim playlist detayında kapağın bozuk göründüğünü bildirdi. İnceleme iki ayrı
hata ortaya çıkardı; ilki bildirilenden çok daha genişti.

- [x] **U1 — Hayalet token temizliği (bildirilenden ÇOK daha genişti).** Sistematik
  tarama yazıldı: `globals.css`'te tanımlı token'lar ↔ `src/`'de kullanılanlar.
  **6 hayalet** bulundu (tanımsız + yedeksiz → tarayıcı kuralı sessizce düşürüyor):
  - `--color-surface` (14 dosya/25 kullanım) → menü/panel/kart yüzeyleri **şeffaftı**;
    Efendim'in gördüğü iç içe geçmiş metnin sebebi buydu.
  - `--color-hover` (11 dosya/14 kullanım) → **hiçbir liste satırı/menü öğesi fare
    altında tepki vermiyordu.** Tüm hover geri bildirimi ölüydü.
  - `--color-bg-base` (11 dosya) → `color-mix()` içinde tanımsız kalınca kuralın
    TAMAMI düşer; mesajlaşma/palet seçici/sosyal profil arka planları hiç uygulanmıyordu.
  - `--color-surface-raised`, `--color-text-muted`, `--radius-base` + ölçek boşlukları
    `--space-7`/`--space-9` (4px ızgarada atlanmış).

  **Çözüm:** hepsi `globals.css`'te tek noktadan tanımlandı (5 palet). Bileşenlere
  dokunulmadı. Sahte alarmlar elendi: Next font'ları (runtime enjeksiyon),
  `design/` demoları, `--admin-*` (kendi tema dosyası), `--grad-*` (inline style).

- [x] **U2 — Hero kapağı bulanık.** `CoverArt`'a `size={220}` veriliyordu; `pickImage`
  bunu "220 yeter" okuyup **300px** görseli seçiyor, CSS ise `width:100%` ile ~1300px'e
  esnetiyordu (4× büyütme). Kanıt: `pickImage` izole koşturuldu — `size=220`→300px,
  `size=640`→640px. **Çözüm:** `size={640}` + kare kapak kendi en-boy oranında net
  gösteriliyor (yan yana düzen), arkası yumuşak renk geçişi; `loading.tsx` iskeleti de
  yeni geometriye uyduruldu (yükleme bitince sayfa zıplamasın).
  Not: `cover_url` DB'de **bilinçli olarak null** (104/104) — ToS gereği runtime proxy.

  **Doğrulama:** type-check ✓ · lint 0 hata · vitest 263/263 · build ✓ (sıfır regresyon).

---

### FAZ UI-2 — Recap ekranları yeniden tasarımı (2026-07-11)

Spec: `docs/archive/recap-redesign-spec.md` (Efendim tam onay verdi).
Şikayet: 6 kartın 4'ü aynı düzendeydi (kırmızı gradyan + alt köşeye sıkışık metin),
"heyecan vermiyor". Spec: Swiss (devasa tipografi) + Bento (her veriye kendi odası)
+ Glassmorphism. Neumorphism YASAK.

- [x] **U3 — `artist_count` veri hatası (tasarımdan ÖNCE çıktı).** Kartlar "5 sanatçı"
  diyordu. Kaynak (0053/0054): `COUNT(*) FROM jsonb_array_elements(v_top_artists)` —
  **top-5 listesinin uzunluğunu** sayıyordu, benzersiz sanatçıyı değil. Yani değer
  yapısal olarak hep ≤5. **Gerçek: 2025→809, 2024→1.143, 2023→1.583.**
  Migration **0067**: `COUNT(DISTINCT tr.artists[1])` + mevcut recap'ler yeniden
  üretildi (payload donmuş olduğu için kendiliğinden düzelmezdi). Canlı doğrulandı.
  Spec "büyük veriyi kutla" diyordu — kutlanacak veri yanlıştı.

- [x] **U4 — Payload'a iki sinyal (0067).** `dominant_genre_share` (tür payı) ve
  `peak_hour` (zirve saat). Yeni sorgu maliyeti YOK — mevcut jsonb'lerden türetilir.

- [x] **U5 — 5 kart yeniden tasarlandı.** Her kart artık AYRI kompozisyon:
  - **Kapak** — dergi kapağı; `persona.identity_words` ilk kez gösteriliyor
    (üretiliyordu ama hiçbir yerde görünmüyordu).
  - **Hacim** — Swiss: devasa rakam (22cqw) + **gün ritmi grafiği**. `hourly[]`
    hep hesaplanıyordu, hiçbir kartta gösterilmiyordu. Zirve saat adlandırılıyor.
  - **Top** — Bento: dev albüm kapağı (84px → kartın üst yarısı) + sanatçılar
    yatay kutularda (sıkışık dikey liste gitti).
  - **Tür** — Swiss taşan tipografi + "1/3" devasa + **tür dağılımı barları**
    (`genre_distribution` 8 tür taşıyor, eskiden yalnız 1.'sinin ADI kullanılıyordu).
  - **Vibe** — görsel %40 → %66; özet cam şeritte 3 rakam.

- [x] **U6 — Anket + onay ekranı.** Soru büyüdü (9cqw), şıklar neo-brutalist
  (sert köşe + sol şerit, 52px dokunma hedefi), onay ekranı kutlama kazandı
  (parlayan halka + tik). `prefers-reduced-motion` saygılı.

**Bilinçli sapma:** Spec vibe görselini "arka plana bulanık yay" diyordu — YAPMADIM.
`VibeCardArt`'ın `<defs>` id'leri sabit (`v1bg`, `v4glow`…); ikinci kopya **yinelenen
HTML id** üretir (geçersiz DOM). Derinliği gölge + geometri alanıyla verdim.

**Doğrulama:** type-check ✓ · lint 0 hata · vitest **273/273** (10 yeni kart testi:
sıfıra bölme, boş tür dağılımı, eski payload uyumu) · build ✓ · **Playwright ile
gerçek tarayıcıda 360px/390px'te yatay taşma ölçüldü → 10/10 temiz** (Efendim'in
kalıcı "yatay scroll olmasın" ilkesi; taşan tipografi kart içinde kesiliyor).

---

### FAZ UI-3 — Playlist deneyimi (Efendim'in 6 maddelik isteği, 2026-07-11)

Efendim: üç nokta bug'ı · track/artist/albüm detay sayfaları · Spotify-benzeri
ızgara ("aidiyet ve aşinalık") · taşımayı panel + çoklu seçime çevir · otomasyonları
sayfa altına al. **Parça parça** ilerleniyor; her parçada commit+push+test.

#### Parça 1 — Üç nokta bug'ı + detay sayfaları ✅ (commit bekliyor)

- [x] **BUG (Efendim bildirdi): menü kapanmıyordu.** Her satır kendi native
  `<details>` elementiydi; `<details>`'ler birbirinden habersizdir → biri açıkken
  diğerine tıklayınca **ilki açık kalıyordu**. Artık React state'i tek menü açık
  tutar (dışarı tık + Escape kapatır, odak geri döner). Test kilitledi.

- [x] **Menü ISRC gösteriyordu.** Efendim: "kimse ISRC görmek istemez." Menü
  albüm/süre/ISRC basmaya çalışıyordu; **albüm 0/11679, süre 0/11679 dolu** (canlı
  ölçüm) → geriye tek başına ISRC kalıyor, o da yoksa "ek bilgi yok". Artık üç
  gerçek eylem: **Şarkı detayı · Sanatçı detayı · Spotify'da aç**.

- [x] **Track & Sanatçı detay sayfaları** (`/track/[id]`, `/artist/[name]`).
  Migration **0068**: 4 RPC (IDOR guard + `anon` kapalı, `authenticated` açık —
  0064 deseni). Hero kapak + kullanıcının o parçayla HİKÂYESİ:
  *"280 kez dinledin · 565 dk · ilk keşif 21 Eylül 2022 · 13 playlist'inde · 36 ay"*
  + aylık dinleme ritmi grafiği. Sanatçı: *"3.866 dinleme · 39 şarkı · 9.525 dk"*
  + en çok dinlenenler. Canlıda RPC çağrısıyla doğrulandı.
  Şarkı/sanatçı adları **her yerde** bu sayfalara bağlanıyor.

- [x] **ALBÜM SAYFASI YOK — bilinçli.** `tracks.album` **0/11679** dolu. Albüm
  sayfası boş kabuk olurdu; albüm adları **link de yapılmadı** (tıklayıp boşluk
  görmek, link olmamasından kötü). Veri gelirse ayrı iş.

- [x] **Öneri kartlarına kapak görseli** (Efendim'in isteği, sağ üst köşe) +
  kart artık Spotify'a değil **detay sayfasına** götürüyor (detayda zaten
  "Spotify'da aç" var → kullanıcı önce kendi hikâyesini görüyor).

- [x] **GÜVENLİK (canlı denetimde bulundu):** `build_recap` ve `get_recap_by_label`
  RPC'leri **`anon`'a açıktı**. 0068 ile kapatıldı. Doğrulandı: artık hiçbir RPC'de
  `anon` yok.

  **Doğrulama:** type-check ✓ · lint 0 hata · vitest **279/279** (6 yeni bug testi) ·
  build ✓ (`/track/[id]`, `/artist/[name]` rotaları canlı).

#### Parça 2 — Spotify-benzeri ızgara + kart ✅

- [x] **Izgara:** mobilde 3 → **2 sütun** (Spotify 2 kullanır; 3'te kapaklar
  küçücük kalıyordu). Masaüstünde `auto-fill minmax(180px)` — pencere genişledikçe
  sütun artar, kapak boyu sabit kalır. Playwright ile ölçüldü: 360px→2 sütun/132px ·
  768px→3/208px · 1280px→6/167px · **yatay taşma yok**.
- [x] **Kart artık KUTU DEĞİL.** Kenarlık/dolgu/zemin kalktı — Spotify'da kart
  yoktur; kapak öne çıkar, altında 2 satır metin, hover'da zemin belirir. Kapak
  gölge kazandı. Ad 2 satıra sarıyor (tek satıra kesmek uzun adları okunmaz yapıyordu).
- [x] **Şarkı satırı** 48 → 56px (Spotify ölçüsü), ayırıcı çizgi kalktı, kapak 48px.
- [x] **BOM bulgusu:** 15 CSS dosyası UTF-8 BOM taşıyordu. İzole testle kanıtlandı:
  BOM inline `<style>` içindeki **İLK kuralı tamamen öldürüyor**. Next.js derlemede
  yutuyor → üretimde zarar yoktu, ama gizli mayın. 15 dosyadan da temizlendi.

#### Parça 3-4-5 — Taşıma paneli · çoklu seçim · araçlar ✅

- [x] **SESSİZ HATA (kod okurken bulundu):** Eski istemci API'ye `syncEnabled` +
  `conflictPolicy` gönderiyordu; API Zod ile **`autoSync`** bekliyor ve bilinmeyen
  alanları **yok sayıyor**. Yani kullanıcı "otomatik senkron"u açsa bile **hiçbir
  şey olmuyordu** (B19 deseni). Düzeltildi + test kilitledi. `conflictPolicy`
  motorda hiç kullanılmıyordu → arayüzden kaldırıldı (olmayan ayarı sunmuyoruz).
- [x] **Taşıma paneli** (`MigratePanel`): sayfa üstüne açılan panel (native
  `<dialog>` → focus trap + Escape tarayıcıdan). Hedef seçimi → onay → ilerleme →
  **dürüst sonuç** (hangi playlist kaç şarkı eşleşti). Tek playlist ve çoklu seçim
  aynı paneli kullanır.
- [x] **Playlist detayında "Taşı" düğmesi** — eylem şeridinde, panel açar.
- [x] **Çoklu seçim** (kütüphane): "Seç ve taşı" → kartlar seçilebilir olur
  (seçim modunda kart `<button>`, navigasyon yapmaz) → "Taşı" toplu eylem.
- [x] **Üstteki taşıma tanıtım kutusu KALDIRILDI** (Efendim: "yerleşimi en üstte
  olmamalı, playlistler ile karışık duruyor").
- [x] **Araçlar sayfanın ALTINA** (`PlaylistToolsSection`): manuel playlist
  oluşturucu (eskiden en üstte AÇIK duruyordu, playlist'lerin önüne geçiyordu) →
  artık altta, katlanır, kapalı başlar. Yanına otomasyon özeti + köprü.

  **Doğrulama:** type-check ✓ · lint 0 hata · vitest **285/285** (6 yeni panel testi) ·
  build ✓ · Playwright ızgara ölçümü temiz.

---

### FAZ JOURNEY — Musical Journey yeniden tasarımı + rapor sertleştirmesi ✅ (2026-07-12)

Spec: `docs/archive/musical-journey-redesign.md` · Rapor:
`docs/research/Technical Integration Blueprint...md` · Efendim'in işleri:
`docs/archive/plans-done/eylem-listesi-2026-07-12-tamamlanan.md`

- [x] **"Eklektik" kaldırıldı → tür HERO + kırılım** (0071). Efendim'in her yılı
  "Eklektik" çıkıyordu → sıfat ayırt ediciliğini kaybetmişti. Karar: sıfatı silmek
  yerine **hiyerarşi**: tür hero, dağınıklık altında ("50 farklı tür · en çoku %21").
  ⚠ Canlı bug yakalandı: hero HAM türden, kırılım ETİKETLİ türden hesaplanıyordu →
  başlıkta "HIP-HOP", altında en uzun bar "Pop" olacaktı. **Ekran kendisiyle
  çelişecekti.** İkisi de etiketli türe bağlandı; kırılma yılı 2025→**2024** düzeldi.
- [x] **Anket YIL BAZLI + çoklu seçim** (0069). Eski tablo user başına TEK satırdı ama
  soru "O YIL nasıl geçti?" diyordu → **cevaplanamaz bir soruydu** (Efendim: "kendime
  yakın tam cevabı bulamadım"). Seçenekler 4→6, en fazla 2 seçim.
- [x] **Minimum veri eşiği** (≥500 dinleme & ≥3 ay, `year_has_enough_data` = tek
  otorite). Canlıda **2018 için 0 şarkılık recap** vardı ve kilit onu izletiyordu.
  Veri yetersiz yılların recap'leri silindi (play_events'ten yeniden üretilebilir).
- [x] **Anlatı motoru yeniden yazıldı**: çapraz çarpım (16 metin, ölçeklenmiyordu) →
  eksen-bağımsız (24 metin) + bağlaçla harmanlama. **1296** benzersiz anlatı (eski 256).
- [x] **Journey arayüzü**: özel **evre paleti** (renk türe değil yolculuğa bağlı —
  7 yıl aynı tür dinlenmiş, tür paleti işe yaramazdı) · zaman çizgisi · bento ·
  gerçek kapak mozaiği · kırılma hero'su · sessizlik perdesi.
  ⚠ Kontrast **ölçüldü**: ilk palet 1.9:1 (okunmuyordu) → 5.5:1.
- [x] **Katalog dolgusu** (0072): ISRC %2,5→~%99 + duration_ms + album + release_year.
  50'lik batch (rapor: 234 istek). ⚠ **Rapor yanıldı**: "duration_ms=0 → çalınamaz"
  dedi; ölçtüm — değer **NULL**, 0 değil. Kök neden bizim kodumuzdaydı.
  → **Railway cron servisi Efendim onayı bekliyor.**
- [x] **Sıra bütünlüğü DENETLENDİ**: rapor uyardı ama kodumuz zaten sıralı
  (`for`+`await`, `Promise.all` yok). Düzeltme gerekmedi — **test ile kilitlendi**.
- [x] **YouTube kota gerçeği**: yorumumuz yanlıştı (100 çağrı ≠ 100 birim). Gerçek:
  **150 birim/şarkı → ~66 şarkı/gün**. 50'lik sınır doğruymuş. Kullanıcıya artık
  **sebebiyle** söyleniyor.
- [ ] **YT Music "Production"** (Efendim): OAuth "Testing" modunda refresh token
  **7 günde ölüyor** → `ytmusic_liked` cron'unun `error` sebebi bu. Kod işi değil.

  **Doğrulama:** vitest **310/310** · pytest **465/465** · lint 0 hata · build ✓ ·
  yatay kaydırma yok (7 genişlik) · IDOR testi geçti.

---

### FAZ SERTLEŞTİRME — Güvenlik + eşleştirme + docs temizliği ✅ (2026-07-12, gece)

- [x] 🔴 **CANLI GÜVENLİK AÇIĞI KAPATILDI** (0073). Denetim 31 SECURITY DEFINER
  fonksiyonunun `anon`'a açık olduğunu buldu; **3'ünde iç guard YOKTU**. Sömürüyü
  canlıda kanıtladım: **kimliksiz istemci iki gerçek kullanıcının MESAFESİNİ ve
  ENGEL DURUMUNU gördü** (12 profilin 12'sinde konum var). → guard eklendi,
  `anon` **31→0**, 7 fonksiyonun `search_path`'i sabitlendi.
  Doğrulama: meşru kullanıcı görüyor · **üçüncü kişi `null` alıyor** (üçgenleme yok).
- [x] **429/Retry-After** (`fetch-retry.ts`): `engine.ts` Spotify'a **çıplak fetch**
  atıyordu → 429'da şarkı sessizce "bulunamadı" sayılıyordu (yalan) ve Retry-After
  yok sayılıyordu. Rapor: *"aksi hâlde uygulama BAN edilir."* Worker'da koruma vardı,
  TS unutulmuştu. 6 çağrı sarmalandı.
- [x] **Kademeli arama** (`normalize.ts`): başlık **ham** aranıyordu → 331 feat +
  176 tire eki + 32 remaster kaçıyordu. ⚠ Raporun "Türkçe'yi transliterate et"
  önerisi **körü körüne uygulanmadı** (Spotify Türkçe destekliyor; "Vazgeçtim"i
  bozardı) → ham → temiz → transliterasyon (**son çare**).
  YouTube'da **en fazla 2 varyant**: her arama 100 birim, kota ~66 şarkı/gün.
- [x] **Sıra bütünlüğü**: rapor uyardı ama kod **zaten doğruydu** (`for`+`await`).
  Düzeltme gerekmedi — **test ile kilitlendi**.
- [x] **Apple equivalencies YAPILMADI** (bilinçli): canlıda **0 Apple bağlantısı** var.
  Kullanıcısı olmayan yola emek harcanmaz.
- [x] **Anlatı metinleri kısaltıldı** (Efendim: "bir paragraf fazla uzun"):
  144–291 → **57 karakter** ortalama. Uzunluk disiplini test ile kilitli.
- [x] **DOCS TEMİZLİĞİ**: **108 → 78 markdown**, 30 dosya / **14.969 satır** silindi.
  Her silme tek tek doğrulandı (kör silme yok). Kırık referanslar onarıldı,
  README yeniden yazıldı + "bir daha şişmesin" kuralları.
- [x] **Sağlık taraması**: `playlist_refresh` 3 hata = eski kayıt (düzeltme sonrası
  0 hata ✓). `ytmusic_liked` hatası **7 gün kuralının kanıtı**.

  **Doğrulama:** vitest **338/338** · pytest **465/465** · lint 0 hata · build ✓

---

### FAZ YT-1 — Beğenilenleri müzikle sınırla (🤖 AGENT — 2026-07-12)

**Kök bulgu (canlı ölçüm, tahmin değil):** YT Music "Beğenilenler" listesinin
**yalnızca %8,4'ü müzik**. YouTube'un `LL` playlist'i **tüm YouTube'u** kapsıyor —
YT Music'e özel değil. Bizim varsayımımız baştan yanlıştı.

| Kategori | Adet | Oran |
|---|---|---|
| **MÜZİK** | **143** | **8,4%** |
| Eğlence | 396 | 23,4% |
| Vlog/Kişisel | 296 | 17,5% |
| Silinmiş/erişilemez | 198 | 11,7% |
| Spor · Eğitim · Komedi · Film · Oyun · Otomobil … | 662 | 39,0% |

→ `liked_songs_events`'teki **1.698 kaydın 1.555'i şarkı değil** (F1 videoları,
araba incelemeleri, "Maskeleme bandı nedir?") ve **zevk profilini besliyordu**.

- [x] `ytmusic_liked.py`: `videos.list` ile `categoryId` çek, **yalnızca `10` (Müzik)**
      kabul et. Maliyet ucuz: 50 video/1 birim → 1.695 video ≈ **34 kota birimi**.
- [x] Silinmiş/erişilemez videolar da elensin (`videos.list` onları döndürmez).
- [x] Test: müzik-olmayan ve silinmiş videolar elenmeli (8 yeni test).
      ⚠ `videos.list` **hatasında batch ATLANIR** — hatayı "hepsi müzik" saymak,
      temizlemeye çalıştığımız kirliliği geri getirirdi. Eksik veri > yanlış veri.
- [x] Mevcut kirli kayıtlar silindi: **1.698 → 143** (1.555 silindi).
      ⚠ **Kuru çalıştırma bir tuzak yakaladı**: Supabase varsayılan **1.000 satır**
      döndürüyor → sayfalama olmadan **698 kaydı sessizce atlayıp** "temizledim"
      diye yalan raporlayacaktım. Sayfalama + `count='exact'` doğrulaması eklendi.
- [x] ~~Taste'i yeniden hesapla~~ **GEREKMEDİ**: `liked_songs_events` tablosunu
      **hiçbir taste/recap hesabı OKUMUYOR** (yalnızca yazan var). Kod tabanı
      tarandı — `taste_runner`/`build_recap` bu tabloya dokunmuyor. Yani kirlilik
      henüz zarar VERMEMİŞTİ; sonraki okuyucu için temizlendi.

  **Doğrulama:** pytest **470/470** ✓ (16 "hata" ortam eksikliğiydi — `requests` +
  `ytmusicapi` yereldeydi yok; stash ile **benim kodumdan bağımsız olduğu kanıtlandı**,
  paketler kurulunca tamamı geçti)


### FAZ YT-2 UI — Taşıma kuyruğu arayüzü ✅ (2026-07-12, commit d81da36)
- [x] İlerleme kartı: *"65/233 taşındı"* + ilerleme çubuğu + tahmini bitiş
      ("~3 gün · 15 Temmuz civarı hazır"). `MigrationQueuePanel` — bekleyen iş
      varsa görünür, 15 sn'de bir tazelenir.
- [x] **İptal** + **ertele/devam** düğmeleri (`/api/migrate/queue` PATCH).
- [x] Migrate panelinde 202 (kuyruğa alındı) yanıtı — hata değil, açıklamalı gösterim.
- [x] `get_migration_queue` RPC bağlandı (kapasite + eta_days).
- [~] Çoklu taşımada **sıra değiştirme**: API hazır (`action:'move'`), sürükle-bırak
      UI **ertelendi** — tek kullanıcının aynı anda çok bekleyen işi nadir.
- [x] ÖLÇÜLDÜ: kontrast AA (eta/hint surface'te tertiary→secondary düzeltildi) ·
      yatay taşma yok (320→1440px, uzun playlist adıyla).


### FAZ GÖRSEL — Kalıcı görsel altyapısı (NOT 6) — ✅ TAMAMLANDI (2026-07-14/15)
**Karar verildi ve uygulandı:** "lazy cache on view" — yalnız gerçekten görüntülenen
track/artist/playlist görseli ilk açılışta Spotify'dan çekilip `catalog-images`
Storage bucket'ına kaydedilir (migration 0084), bir daha Spotify'a gidilmez. Toplu
backfill DEĞİL — talep bazlı, gereksiz depolama/istek yok.
- [x] Migration 0084 canlı: `tracks`/`artists`/`playlists.image_url` + public bucket.
- [x] 3 proxy route (`/api/images/track|artist|playlist`) "önce DB'ye bak" mantığına geçti.
- [x] Fire-and-forget kaydetme (`cacheImageInBackground`), kullanıcı response'unu bloklamıyor.
- [x] 2026-07-15: Efendim'in Recap+Journey ekranları için 412 eksik görsel onaylı
      tek seferlik backfill script'iyle dolduruldu (300ms/istek, 0 hata) — bkz.
      `logs/2026-07-15.md`.

