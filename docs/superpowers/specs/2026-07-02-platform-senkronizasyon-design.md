# Platform Senkronizasyonu — Tasarım (Spotify Sürekli Sync + Playlist Yönetimi + YT Music Kademeli Entegrasyon)

**Tarih:** 2026-07-02
**Durum:** Onaylandı (Efendim) — implementasyon planına geçilecek
**Kapsam:** 3 alt-özellik, ortak mimari üzerine kurulu, tek spec

---

## 0. Özet

Rosso'nun canlı senkron mimarisi hiç yazılmamıştı (kök neden araştırması:
`2026-07-02-platform-senkronizasyon-arastirma.md`). Bu spec, günlerce süren
araştırma + iki NotebookLM doğrulama turu + Efendim'in ürün kararları
sonucunda üç bağımsız ama ortak altyapı paylaşan alt-özelliği tanımlar:

1. **Spotify Recently-Played Sync** — kullanıcının yeni dinlediği şarkıları
   kayıpsız şekilde `play_events`'e yazar, ISRC toplar.
2. **Playlist Yönetimi** — ZIP (ilk kurulum) + canlı API (sürekli tazeleme) +
   tam CRUD (görüntüleme, ekleme, çıkarma) + `nightly_sync.py`'nin aktif
   edilmesi (platformlar arası otomatik senkron kuralları).
3. **YT Music Kademeli Entegrasyon** — resmi API (sıfır risk) → ytmusicapi
   okuma (düşük risk) → ytmusicapi yazma (en riskli, en son) sırasıyla.

**Önceliklendirme ilkesi (Efendim):** Veri kaybı önleme > ISRC/zenginleştirme.
Kanıt: Efendim'in kendi 2.328 günlük dinleme geçmişinde günlerin **%45.5'i**
50 track/gün sınırını aşıyor (medyan 47, p99 163, maksimum 274) — bu yüzden
"günde 1 kez çek" gibi kaba stratejiler kabul edilmedi, pagination ile sıfır
kayıp garantisi şart koşuldu.

---

## 1. Ortak Mimari (Üç Alt-Özelliğin Paylaştığı Altyapı)

### 1.1 DB Şema Düzeltmesi — Token Kolonları

`platform_connections` tablosu **zaten** `access_token`/`refresh_token`
(TEXT, şifreli) kolonlarına sahip (`0004_playlists_and_connections.sql:11-12`)
— bu, Spotify tarafının kullandığı standart. YT Music için **yeni kolon
eklenmez**; mevcut `access_token`/`refresh_token` kullanılacak.

**Düzeltilecek kod (migration değil, kod düzeltmesi):**
- `worker/app/jobs/nightly_sync.py:111,166,246` — `oauth_token` (JSON,
  şemada yok) ve `music_user_token` (Apple Music'e özel, ayrı konu)
  referansları `access_token`/`refresh_token` standardına çekilecek. YT
  Music token'ı artık `json.loads()` ile ayrıştırılan tek JSON değil,
  `access_token` + `refresh_token` ayrı kolonlardan okunacak.
- `worker/app/routers/ytmusic_router.py` — `OAuthBody` içindeki `oauth_token:
  dict` parametresi korunur (TS'den worker'a HTTP body ile geçiş deseni
  değişmiyor, sadece worker'ın DB'den OKUMA yolu — yeni cron'lar için —
  standart kolonları kullanır).

### 1.2 Cooldown Mimarisi Genişlemesi

Mevcut `worker/app/services/cooldown.py` (DB-tabanlı, sleep yok, `MAX_COOLDOWN_S
= 21600`) her yeni cron için **ayrı provider adıyla** kullanılır — biri
bloklanırsa diğerleri etkilenmez (izolasyon ilkesi, `RAILWAY.md` deseniyle
tutarlı):

| Provider adı | Kullanan modül |
|---|---|
| `spotify_recently_played` | Bölüm 2 |
| `spotify_playlists` | Bölüm 3 |
| `yt_music_liked_videos` | Bölüm 4.1 (resmi API) |
| `yt_music_history` | Bölüm 4.2 (ytmusicapi okuma) |
| `yt_music_playlists` | Bölüm 4.3 (ytmusicapi yazma) |
| `nightly_sync` | Bölüm 3.4 |

Her cron başında `cooldown.is_blocked(client, provider)` kontrolü; 429/rate
limit alınırsa `cooldown.set_cooldown(client, provider, retry_after, reason)`
— retry loop veya `time.sleep` YAZILMAZ (mevcut genre pipeline deseniyle
birebir tutarlı, bkz. `2026-07-01-genre-rate-limit-dayaniklilik.md`).

### 1.3 Worker Token Okuma + Refresh

Yeni cron'lar **TS'ye bağımlı olmadan bağımsız çalışır**: DB'den
`access_token`/`refresh_token`'ı okur, `token_cipher.py` ile çözer.

- **Spotify:** access token 1 saat geçerli (NotebookLM Tur 1 doğrulandı).
  Worker tarafında yeni bir Python refresh fonksiyonu yazılır (mevcut
  `token_cipher.py` zaten şifre çözüyor; refresh, `accounts.spotify.com/api/token`'a
  ayrı bir HTTP çağrısı — Web API rate limit kotasını etkilemez, NotebookLM
  Tur 2 doğrulandı). Refresh sonrası dönebilecek yeni `refresh_token`
  DB'ye güncellenir (Spotify bazen yeni refresh_token döner, eskisi geçersiz
  kalabilir — NotebookLM Tur 1 uyarısı).
- **YT Music:** Resmi Google OAuth 2.0 (mevcut akış, `src/app/api/yt-music/connect/route.ts`).
  Access token yenileme aynı `token-refresh.ts` deseninin Python karşılığı
  olarak worker'a eklenir.

### 1.4 Railway Cron Servisleri

Her alt-özellik kendi cron'unda çalışır (mevcut `export.py`/`enrichment.py`
deseni: "iş var mı? varsa işle, çık", sürekli ayakta durmaz):

| Yeni cron dosyası | Sıklık | Bölüm |
|---|---|---|
| `worker/app/cron/spotify_recently_played.py` | Saatlik | 2 |
| `worker/app/cron/playlist_refresh.py` | Günde 1-2 kez | 3.2 |
| `worker/app/cron/nightly_sync_cron.py` | Günde 1 kez (02:00) | 3.4 |
| `worker/app/cron/ytmusic_liked.py` | Günde 1 kez | 4.1 |
| `worker/app/cron/ytmusic_history.py` | Günde 1 kez | 4.2 |

YT Music playlist yazma (4.3) **cron değil** — kullanıcı talebiyle (taşıma
işlemi sırasında) senkron çağrılır, zaten mevcut migrate akışının parçası.

**Railway maliyeti notu:** 5 yeni cron servisi (mevcut 2 ile toplam 7).
"Cron çalışıp çıkar" deseni maliyeti düşük tutar ama sıfır değil — Efendim'e
bilgi amaçlı not (spec onayı bunu kapsıyor, ayrı onay gerekmez).

---

## 2. Spotify Recently-Played Sync

### 2.1 Amaç

Kullanıcının platform bağladığı andan itibaren yeni dinlediği şarkıları
**kayıpsız** şekilde `play_events`'e yazmak + ISRC toplamak (ikincil kazanım).

### 2.2 Poll Stratejisi — Saatlik + Pagination (KESİN)

- Cron saatte 1 çalışır. Her aktif Spotify bağlantısı için:
  1. Son senkron zamanını oku (`platform_connections.last_synced_at` veya
     yeni bir alan — bkz. 2.3).
  2. `GET /me/player/recently-played?limit=50&after=<son_played_at_ms>` çağır.
  3. Yanıttaki `next` alanı doluysa, **`next` URL'i olduğu gibi çağır**
     (NotebookLM Tur 2: `next` zaten tüm parametreleri içerir) — `next` null
     olana kadar döngü.
  4. Her track için: `matcher.match_track()` ile `tracks` tablosunda ara
     (spotify_id öncelikli); eşleşme varsa ISRC boşsa doldurulur (mevcut
     kaydı bozmaz). Eşleşme yoksa `tracks`'e yeni satır INSERT (spotify_id +
     `external_ids.isrc` + title + artists ile, `genres`/`genre_data` NULL
     bırakılır — genre pipeline zaten `genres IS NULL` filtresiyle bu yeni
     track'i otomatik kuyruğa alır, ek kod gerekmez). Proaktif zenginleştirme
     fikriyle aynı desen (`docs/vision/feature-ideas-backlog.md` madde 6).
  5. `play_events`'e `source='api_realtime'`, `platform='spotify'` ile
     UPSERT — mevcut `play_events_dedup_idx` (`UNIQUE(user_id, played_at,
     track_id)`) zaten koruma sağlıyor, çakışmada `ON CONFLICT DO NOTHING`.
  6. Son işlenen track'in `played_at`'ini `last_synced_at`'e yaz.

**Kayıpsızlık garantisi:** `after` parametresi + `next` pagination döngüsü
birlikte, bir saatte 50'den fazla dinlenen track'leri de eksiksiz çeker
(NotebookLM Tur 2 doğruladı — bu spec'in en kritik teknik gereksinimi).

### 2.3 DB Şema Eki

```sql
ALTER TABLE platform_connections
  ADD COLUMN IF NOT EXISTS last_recently_played_sync_at TIMESTAMPTZ;
```

(Mevcut `last_synced_at` genel amaçlı — playlist tazeleme de kullanabilir,
karışmaması için recently-played'e özel ayrı kolon.)

### 2.4 ISRC Yazımı

Her track için `external_ids.isrc` (Spotify, önceki tur doğrulandı) varsa
`tracks.isrc` yazılır (yoksa dokunulmaz — `matcher.py`'nin ISRC katmanını
organik olarak besler).

### 2.5 Hata Durumları

- 401 (token geçersiz/revoke): `platform_connections.is_active = false`,
  kullanıcıya UI'da "yeniden bağlan" göster.
- 429: `cooldown.set_cooldown(client, "spotify_recently_played", retry_after)`.
- Track eşleşmesi/insert hatası: o track atlanır, loglanır, cron devam eder
  (tek track tüm batch'i durdurmaz — genre pipeline deseniyle tutarlı).

---

## 3. Playlist Yönetimi

### 3.1 Kapsam — Tam CRUD (KESİN, Efendim onayı)

Görüntüleme + tazeleme + **ekleme/çıkarma/sıralama**. Yeni Spotify scope'ları
gerekli:

```
playlist-modify-public
playlist-modify-private
playlist-read-collaborative   (mevcut playlist-read-private'a ek)
```

**Re-consent:** Mevcut bağlı kullanıcılar yeni scope'lar için yeniden onay
ekranı görecek (Spotify standardı, NotebookLM Tur 1 doğruladı). Kabul edildi.

### 3.2 İlk Senkron (ZIP) + Sürekli Tazeleme (API) Hibrit

- **İlk kurulum:** ZIP'teki Account Data (`AddedToPlaylist`/`RemovedFromPlaylist`
  event'leri — bkz. `docs/vision/feature-ideas-backlog.md` madde 8) tüm
  geçmiş playlist yapısını kurar. Bu adım zaten var olan export akışının
  parçası, değişmiyor.
- **Sürekli:** ZIP'ten SONRA periyodik ZIP talebi YOK. `playlist_refresh.py`
  cron'u (günde 1-2 kez) her aktif Spotify bağlantısı için:
  1. `GET /me/playlists` (pagination, 50/sayfa) — kullanıcının tüm playlist'leri.
  2. Her playlist için `playlists.snapshot_id` DB'dekiyle karşılaştırılır
     (`GET /playlists/{id}` ucuz çağrısı, sadece metadata).
  3. `snapshot_id` DEĞİŞMEDİYSE o playlist'in track'leri **çekilmez**
     (NotebookLM Tur 1: bu tam olarak `snapshot_id`'nin amacı — ucuz
     "değişti mi" kontrolü).
  4. Değiştiyse `GET /playlists/{id}/items` (pagination, 50/sayfa) ile tam
     track listesi çekilir, `playlist_tracks` upsert edilir (eklenenler
     INSERT, artık listede olmayanlar DELETE — snapshot diff).
  5. `playlists.synced_at`, `playlists.snapshot_id` güncellenir.

### 3.3 Yazma İşlemleri (CRUD)

Yeni API route'ları (Next.js, kullanıcı etkileşimiyle tetiklenir — cron değil):
- `POST /api/playlists/[id]/tracks` — track ekle (Spotify `POST
  /playlists/{id}/tracks`).
- `DELETE /api/playlists/[id]/tracks` — track çıkar (`DELETE
  /playlists/{id}/tracks`, `snapshot_id` ile concurrent-change koruması —
  NotebookLM Tur 1: "silerken tam olarak bu versiyondaki şarkıyı sil" diyerek
  çakışma önlenir).
- Sıralama: `PUT /playlists/{id}/tracks` (`range_start`/`insert_before`).

Her yazma işlemi sonrası dönen yeni `snapshot_id` hemen DB'ye yazılır (bir
sonraki `playlist_refresh` turunun gereksiz "değişti" algılamasını önler).

### 3.4 `nightly_sync.py` Aktivasyonu (KESİN, Efendim onayı — kapsama alındı)

Mevcut kod (`compute_playlist_diff`, `apply_spotify_diff/apple_diff/yt_diff`)
**zaten tam yazılmış** — sadece:
1. Token kolon referansları düzeltilir (bkz. 1.1).
2. Yeni `worker/app/cron/nightly_sync_cron.py` eklenir (günde 1, 02:00 —
   docstring'deki orijinal niyet, pgmq yerine normal Railway cron).
3. `cooldown` mimarisine bağlanır (`is_blocked(client, "nightly_sync")`).
4. UI'daki mevcut `sync-toggle.tsx` bileşeni (zaten var) gerçek veriyle çalışır
   hale gelir — kullanıcı bir playlist için "hedef platformlara otomatik
   senkronla" kuralını (`sync_rules`) açtığında bu cron onu işler.

### 3.5 Playlist Taşıma Özelliği Güçlendirmesi (KESİN, Efendim onayı — kapsama alındı)

Mevcut "taşıma" (migrate, tek seferlik kopyalama) özelliği, yeni
`playlist-modify-*` yetkisiyle **taşıma sonrası senkron kalabilir** hale
getirilir: taşıma tamamlandıktan sonra kullanıcıya "bundan sonra bu iki
playlist'i otomatik senkronla" seçeneği sunulabilir — bu, teknik olarak
`sync_rules`'a bir kural eklemekle aynı şey (3.4 ile aynı altyapı,
`src/lib/migration/engine.ts` sonunda opsiyonel `sync_rules` INSERT'i).

---

## 4. YT Music Kademeli Entegrasyon

**Auth doğrulandı (2026-07-02):** Rosso zaten resmi Google OAuth 2.0
kullanıyor (`src/app/api/yt-music/connect/route.ts` → `accounts.google.com`,
scope=`youtube.readonly`), `YTMusic(auth=oauth_token_dict)` deseni (dosya
yolu/cookie DEĞİL). Cookie taklidi riski yok. Ama **datacenter IP riski auth
yönteminden bağımsız** — Railway'den istek atmak hâlâ bot-tespiti riski
taşıyor (NotebookLM Tur 2 C8).

### 4.1 Aşama 1 — Resmi YouTube Data API v3 (Sıfır Risk, KESİN öncelik)

- `GET /youtube/v3/channels?part=contentDetails&mine=true` →
  `relatedPlaylists.likes` → "Beğenilen Videolar" (LL) playlist ID'si.
- `GET /youtube/v3/playlistItems?playlistId=LL...&part=snippet` (pagination,
  50/sayfa, **1 kota birimi/çağrı** — NotebookLM Tur 2 D12 doğruladı).
- YouTube ve YT Music aynı veritabanını paylaşıyor (NotebookLM Tur 2 D10) —
  YT Music'te kalp ikonuyla beğenilen şarkı burada da görünür. Tam "dinleme
  geçmişi" değil ama **%100 yasal, sıfır ban riski** zevk profili sinyali.
- Kapasite: günlük 10.000 birim kota ile **günde 10.000 kullanıcı** güvenle
  taranabilir (NotebookLM Tur 2 D12) — bu aşama kullanıcı ölçeğiyle hiç
  sınırlanmıyor.
- `worker/app/cron/ytmusic_liked.py` (günde 1) — beğenilen şarkıları `tracks`
  tablosuna (yoksa proaktif ekleme deseniyle) + kullanıcının zevk profiline
  sinyal olarak yazar (yeni bir tabloya, örn. `liked_songs_events` — zaten
  Account Data ZIP parser'ının kullandığı tablo, aynı şema tekrar kullanılır).

**Ek scope gerekmez** — mevcut `youtube.readonly` zaten yeterli.

### 4.2 Aşama 2 — ytmusicapi ile History/Library Okuma (Düşük Risk, İkincil)

- `get_history()`, `get_library_songs()` (worker'da zaten yazılı,
  `worker/app/services/ytmusic.py:109-126`, sadece router'da expose edilmemiş).
- **Mutlaka throttle'lı** (`worker/app/services/yt_throttle.py` zaten var,
  `throttle_sleep()`/`backoff_sleep()`) — paralel/agresif istek asla atılmaz.
- Yeni router endpoint: `worker/app/routers/ytmusic_router.py`'ye `/yt/history`,
  `/yt/library` eklenir (mevcut `OAuthBody` deseniyle, TS'den token body'de
  gelir — cron da DB'den okuyup aynı body formatını worker'a POST eder).
- `worker/app/cron/ytmusic_history.py` (günde 1, muhafazakar) — sonuç
  `play_events`'e `platform='yt_music', source='api_realtime'` ile yazılır
  (şema zaten destekliyor).
- Risk kabul edildi ama **okuma-only** — NotebookLM Tur 2 C9: "sadece okuma
  düşük risk, yazma/upload riskli" ayrımına göre en güvenli ytmusicapi
  kullanımı.

### 4.3 Aşama 3 — Playlist Yazma (En Riskli, En Son — Ayrı Değerlendirme)

Bu spec'in kapsamında **tasarım olarak yer alır ama implementasyon önceliği
en düşük**: mevcut migrate akışı zaten `ytmusic_router.py`'nin `/yt/playlists/create`,
`/yt/playlists/add-items` endpoint'lerini kullanıyor (bu spec bunları
DEĞİŞTİRMEZ). Yeni olan: bu endpoint'lerin **periyodik/otomatik** (3.4'teki
`nightly_sync` kuralları YT Music'i hedef platform seçtiğinde) tetiklenmesi —
bunun için ekstra bir throttle katmanı (kullanıcı başına daha uzun bekleme,
günde 1'den az çağrı) NotebookLM Tur 2 C9 uyarısı gereği eklenir.

### 4.4 Ban / Health-Check Deseni

`is_blocked(client, "yt_music_history")` / `"yt_music_playlists"` — 429/403
alınırsa cooldown damgalanır (Aşama 2/3 için). Aşama 1 (resmi API) için ayrı
bir health-check gerekmiyor — resmi kota sistemi zaten güvenilir.

---

## 5. Veri Akışı (Özet Diyagram — Metin)

```
Kullanıcı bağlanır (Spotify + YT Music OAuth)
  │
  ├─ Spotify recently_played cron (saatlik)
  │    → /recently-played?after=X (+ pagination) → matcher → tracks (ISRC dahil) → play_events
  │
  ├─ Spotify playlist_refresh cron (günde 1-2)
  │    → /me/playlists → snapshot_id diff → playlists + playlist_tracks
  │
  ├─ Spotify nightly_sync cron (günde 1, 02:00)
  │    → sync_rules → compute_playlist_diff → apply_*_diff (hedef platformlara yaz)
  │
  ├─ YT Music ytmusic_liked cron (günde 1) [Aşama 1, resmi API]
  │    → Beğenilen Videolar (LL) → tracks + liked_songs_events
  │
  └─ YT Music ytmusic_history cron (günde 1) [Aşama 2, ytmusicapi]
       → get_history() (throttle'lı) → matcher → play_events

Kullanıcı etkileşimi (senkron, cron değil):
  - Playlist track ekle/çıkar/sırala → Next.js API route → Spotify API → snapshot_id güncelle
  - Playlist taşıma (mevcut) → opsiyonel: sync_rules'a kural ekle
```

---

## 6. Güvenlik

- **Token şifreleme:** Mevcut AES-256-GCM (`token_cipher.py` / TS
  `token-cipher.ts`) korunur, yeni bir şema icat edilmez.
- **RLS:** Yeni tablo/kolon eklenirse (2.3'teki `last_recently_played_sync_at`)
  mevcut `platform_connections` RLS politikaları zaten kapsıyor (kolon eki,
  yeni politika gerekmez).
- **Kullanıcı bazlı rate-limit (manuel işlemler):** Playlist track ekle/çıkar
  gibi kullanıcı-tetiklemeli endpoint'ler `src/lib/security/rate-limit.ts`
  deseniyle korunur (örn. `playlist-write:{userId}` anahtarı, dakikada
  makul bir üst sınır — spam tıklama koruması).
- **3. parti ToS:**
  - Spotify: tam ToS uyumlu, Development Mode limiti (~5 kullanıcı) ürün
    stratejisi kısıtı, teknik değil.
  - YT Music: Aşama 1 (resmi API) sıfır risk. Aşama 2 (ytmusicapi okuma)
    kabul edilmiş düşük risk. Aşama 3 (yazma) en yüksek risk — throttle
    zorunlu, kullanıcıya UI'da bu riskin şeffaf gösterilmesi düşünülebilir
    (ileride, bu spec'in kapsamı dışı).

---

## 7. UI/UX

- **Bağlantı kartı (`platform-connection-card.tsx`):** Zaten "Son sync: ..."
  gösterebiliyor (`formatLastSync`) — sadece gerçek `last_synced_at`/
  `last_recently_played_sync_at` verisi akması gerekiyor, bileşen değişmez.
- **Playlist sayfası:** `synced_at` gösterimi + manuel "Yenile" butonu
  (rate-limit korumalı, spam tıklama engellenir) + track ekle/çıkar UI'ı
  (yeni, CRUD kapsamı gereği).
- **YT Music ilk bağlantı:** "İlk senkron başladı, birkaç dakika sürebilir"
  bekleme göstergesi (mevcut ZIP işleme Matrix loader diliyle tutarlı,
  memory: "Export processing UX Matrix loader").
- **Rate-limit şeffaflığı:** `api_cooldowns` tablosundan `blocked_until`
  okunup "Spotify şu an yoğun, birkaç dakika sonra tekrar dene" gibi mesaj
  (admin panelindeki cooldown gösterge deseninden esinlenilebilir, bu spec'te
  detaylandırılmıyor — implementasyon planında netleşir).

---

## 8. Test Stratejisi (TDD, implementasyon planında detaylandırılacak)

- **Recently-played pagination:** mock HTTP ile `next` zinciri (3+ sayfa),
  sıfır kayıp doğrulaması.
- **Matcher entegrasyonu:** yeni track INSERT + ISRC yazımı, mevcut track
  eşleşmesi (spotify_id önceliği).
- **Snapshot diff:** `snapshot_id` değişmeyince API çağrısı YAPILMADIĞININ
  doğrulanması (mock call count assertion).
- **Cooldown entegrasyonu:** her yeni cron için 429 → `set_cooldown` çağrısı
  (genre rate-limit testleriyle aynı desen).
- **nightly_sync token kolon düzeltmesi:** mevcut `test_diff.py`/`test_strategy.py`
  (varsa) regresyon kontrolü + yeni kolon okuma testi.
- Mevcut worker test paketi (258 test, 2026-07-02 itibarıyla) kırılmamalı.

---

## 9. Faz/Öncelik Sırası (İmplementasyon Planına Girdi)

1. **Playlist tazeleme (görüntüleme, 3.2)** — en düşük risk, şema hazır,
   scope zaten var (`playlist-read-private`).
2. **Spotify recently-played sync (Bölüm 2)** — yeni scope gerekir ama
   dedup/matcher altyapısı hazır, kullanıcı değeri en yüksek.
3. **Playlist CRUD (yazma, 3.3)** — yeni scope + re-consent, yazma-hata
   yönetimi.
4. **nightly_sync aktivasyonu (3.4)** — kod hazır, sadece bağlama işi.
5. **YT Music Aşama 1 (resmi API, 4.1)** — sıfır risk, hemen başlanabilir,
   4.1-4.4 arası bağımsız sırayla YT Music'in kendi içinde ilerler.
6. **YT Music Aşama 2 (ytmusicapi okuma, 4.2)**.
7. **Playlist taşıma güçlendirmesi (3.5)** — 3.4 tamamlanınca doğal uzantı.
8. **YT Music Aşama 3 (ytmusicapi yazma, 4.3)** — en son, en riskli.

Bağımlılıklar: 1→3 (aynı playlist altyapısı), 4→7 (sync_rules paylaşımı).
2 ve 4.x grupları birbirinden bağımsız, paralel geliştirilebilir.

---

## 10. Referans Dosyalar (Tam Bağlam)

Bu bölüm, implementasyona başlayacak agent'ın (veya yeni bir oturumun) sıfırdan
keşfe çıkmadan çalışabilmesi için ilgili tüm dosyaları kategori bazında listeler.

### 10.1 Önceki Araştırma/Karar Dosyaları (okuma sırası önerilir)

| Dosya | İçerik |
|---|---|
| `docs/superpowers/specs/2026-07-02-platform-senkronizasyon-arastirma.md` | Kök neden araştırması + NotebookLM Tur 1 cevapları (ham, satır satır) |
| `docs/superpowers/specs/2026-07-02-notebooklm-sorular-tur2.md` | NotebookLM Tur 2 soru+cevap (poll matematiği, ISRC, YT Music risk) |
| `docs/superpowers/specs/2026-07-02-platform-senkron-karar-ozeti.md` | Efendim'in tüm kararlarının kronolojik özeti — **bu dosyadaki "Hızlı Referans" bölümü en özet halidir** |
| `docs/vision/feature-ideas-backlog.md` (madde 6, 7, 8) | Proaktif genre zenginleştirme (ISRC/matcher ile ilişkili), platform senkron özeti, Account Data ZIP zenginleştirme kararları |
| `docs/superpowers/plans/2026-07-01-genre-rate-limit-dayaniklilik.md` | Bu spec'in taklit ettiği cooldown/rate-limit deseni — **implementasyon sırasında birebir örnek alınmalı** |
| `docs/vision/rosso-technical.md` | Genel mimari, platform kısıtları (§4 tablosu), DB şema özeti |
| `.claude/CLAUDE.md` | Proje anayasası — TDD, plan-önce kuralı, log tutma, sıfır regresyon prensibi |

### 10.2 Mevcut DB Şeması (migration dosyaları — DEĞİŞTİRİLECEK/OKUNACAK)

| Dosya | İlgili tablo/alan |
|---|---|
| `supabase/migrations/0003_play_events.sql` | `play_events` — `source` CHECK (`api_realtime` zaten tanımlı), dedup index |
| `supabase/migrations/0004_playlists_and_connections.sql` | `platform_connections` (access_token/refresh_token — **YT Music için de bu kolonlar kullanılacak, yeni kolon YOK**), `playlists` (snapshot_id, synced_at), `playlist_tracks` |
| `supabase/migrations/0015_feature_tables_restore.sql` | `sync_rules`, `sync_runs` (satır 34-79) — nightly_sync'in okuduğu tablolar, zaten var |
| `supabase/migrations/0005_export_v2_tables.sql` | `liked_songs_events`, `playlist_track_events` — Account Data ZIP parser'ının kullandığı tablolar, YT Music Aşama 1 için tekrar kullanılabilir |
| `supabase/migrations/` (tümü, `ls` ile taranmalı) | Yeni migration numarası çakışmasın diye son numara kontrol edilmeli |

### 10.3 Worker (Python) — Mevcut Kod

| Dosya | Rol |
|---|---|
| `worker/app/jobs/nightly_sync.py` | **Zaten yazılmış** playlist A→B diff+apply mantığı — token kolon referansları (satır 111, 166, 246) düzeltilecek, aktif edilecek |
| `worker/app/sync/diff.py` | `compute_playlist_diff`, `TrackRef` — nightly_sync'in bağımlılığı, değişmeyecek |
| `worker/app/sync/strategy.py` | `apply_spotify_diff`, `apply_apple_diff`, `apply_yt_diff`, `SyncResult` — değişmeyecek |
| `worker/app/matching/matcher.py` | `match_track()` — recently-played sync'in track eşleştirmesinde kullanılacak, DEĞİŞMEYECEK |
| `worker/app/matching/repo.py` | `SupabaseTrackRepo` — matcher'ın DB erişimi, spotify_id/ISRC/fuzzy cache'li |
| `worker/app/matching/normalize.py` | `MATCH_THRESHOLD`, `calculate_match_score` — fuzzy eşikleri |
| `worker/app/services/cooldown.py` | `is_blocked`, `set_cooldown` — TÜM yeni cron'ların uyacağı desen, birebir örnek |
| `worker/app/services/token_cipher.py` | AES-256-GCM şifre çözme — yeni cron'ların token okuması bunu kullanacak |
| `worker/app/services/apple_jwt.py` | Apple Music developer token — bu spec kapsamı dışı ama nightly_sync.py'de referans var, dokunulmayacak |
| `worker/app/services/ytmusic.py` | `get_history()`, `get_library_songs()`, `get_playlists()` (hazır, router'da expose edilmemiş), `_get_ytmusic()` (satır 30-34, auth deseni kanıtı) |
| `worker/app/services/yt_throttle.py` | `throttle_sleep()`, `backoff_sleep()` — YT Music Aşama 2/3'te zorunlu kullanım |
| `worker/app/routers/ytmusic_router.py` | Mevcut 5 endpoint (`/yt/playlists`, `/yt/search`, `/yt/playlists/create`, `/yt/playlists/add-items`, `/yt/playlists/tracks`) — yeni `/yt/history`, `/yt/library` eklenecek |
| `worker/app/cron/export.py`, `worker/app/cron/enrichment.py` | Mevcut cron deseni ("iş var mı? işle, çık") — yeni 5 cron bunu taklit edecek |
| `worker/app/cron/_logging.py` | Ortak log kurulumu, yeni cron'lar da kullanacak |
| `worker/app/pipeline/genre_runner.py` | Yeni eklenen track'lerin genre kuyruğuna nasıl otomatik girdiğinin canlı örneği (`genres IS NULL` filtresi) |
| `worker/app/db.py`, `worker/app/config.py` | Supabase client kurulumu, ortam değişkenleri okuma deseni |
| `worker/RAILWAY.md` | Cron servis tanımları, env listesi — yeni 5 cron buraya eklenecek, **`TOKEN_ENCRYPTION_KEY`'in burada olup olmadığı kontrol edilmeli** |

### 10.4 Worker (Python) — Test Dosyaları (TDD referans deseni)

| Dosya | Neyi örnekliyor |
|---|---|
| `worker/tests/test_cooldown.py` | Cooldown testlerinin nasıl yazıldığı |
| `worker/tests/test_genre_runner.py` | Batch cron test deseni (fake Supabase client, `_WriteClient` vb.) — yeni cron testleri bunu taklit etmeli |
| `worker/tests/test_deezer_genre.py` | Dış API mock deseni (fake HTTP client) |
| `worker/tests/test_musicbrainz_genre.py` | Rate-limit/seri kilit test deseni (Spotify saatlik pagination testinde benzer yaklaşım gerekebilir) |

### 10.5 Frontend (TypeScript) — Mevcut Kod

| Dosya | Rol |
|---|---|
| `src/app/api/spotify/connect/route.ts` | Mevcut Spotify OAuth scope listesi — **`playlist-modify-*`, `playlist-read-collaborative`, `user-read-recently-played` eklenecek** |
| `src/app/api/spotify/callback/route.ts` | OAuth callback akışı (bu spec'te muhtemelen değişmeyecek, referans için okunmalı) |
| `src/app/api/yt-music/connect/route.ts` | YT Music OAuth başlangıcı — scope=`youtube.readonly` zaten yeterli (Aşama 1 için ek scope gerekmiyor) |
| `src/app/api/yt-music/callback/route.ts`, `src/app/api/yt-music/refresh/route.ts` | YT Music token akışı |
| `src/lib/services/token-refresh.ts` (satır 141-181, `ensureValidToken`) | TS tarafındaki token yenileme deseni — worker (Python) tarafına PORT edilecek mantık |
| `src/lib/crypto/token-cipher.ts` | TS tarafı şifreleme — `token_cipher.py` ile format uyumlu olmalı (zaten öyle, docstring'de belirtilmiş) |
| `src/app/api/playlists/route.ts` | Mevcut salt-okuma playlist API'si — CRUD eklenecek yer |
| `src/app/(dashboard)/playlists/page.tsx` | Playlist UI sayfası — "yenile" butonu, senkron durumu buraya eklenecek |
| `src/components/playlists/playlist-card.tsx` | `synced_at` gösterimi burada kontrol edilmeli/eklenmeli |
| `src/components/playlists/sync-toggle.tsx` | Zaten var olan "otomatik senkronla" UI'ı — `nightly_sync` aktivasyonuyla gerçek veriye bağlanacak |
| `src/components/playlists/migrate-client.tsx` | Mevcut taşıma UI'ı — 3.5'teki güçlendirme burada |
| `src/components/playlists/track-table.tsx` | Playlist içerik tablosu — CRUD (ekle/çıkar/sırala) UI'ı muhtemelen burada genişler |
| `src/lib/migration/engine.ts` | Taşıma mantığı — `sync_rules` opsiyonel eklenmesi burada değerlendirilecek |
| `src/lib/security/rate-limit.ts` | `checkRateLimit` — kullanıcı-tetiklemeli playlist yazma endpoint'lerinde kullanılacak desen |
| `src/lib/auth/index.ts` | `getCurrentUser()` — tüm yeni API route'larının kullanacağı auth deseni |
| `src/lib/platform-auth.ts` | `getAppOrigin`, `oauthCookieOptions` — OAuth callback deseninin ortak parçaları |
| `src/lib/platforms.ts` | Platform sabitleri/tipleri — yeni scope'lar burada tanımlıysa güncellenmeli |

### 10.6 Dikkat Edilmesi Gereken Bilinen Tutarsızlıklar (implementasyon öncesi doğrulanmalı)

1. `worker/app/jobs/nightly_sync.py:166` — `platform_connections` SELECT'inde
   `oauth_token`, `music_user_token` kolonları isteniyor ama `oauth_token`
   şemada yok (Apple Music'in `music_user_token` alanı da migration'da
   doğrulanmalı, bu spec onu değiştirmiyor).
2. `worker/RAILWAY.md` env listesinde `TOKEN_ENCRYPTION_KEY` açıkça
   görünmüyor — implementasyon başlamadan Railway panelinden gerçek env
   listesi kontrol edilmeli.
3. Mevcut worker test sayısı (bu spec yazıldığı an): **258 test PASS**
   (`cd worker && venv/Scripts/python.exe -m pytest -q`) — implementasyon
   sonunda bu sayının üstüne çıkması, sıfır regresyon olması beklenir.

---

## Ek: Doğrulanamayan / Varsayım Noktaları

- Spotify Development Mode'un gerçek dakikalık/günlük çağrı tavanı resmi
  rakam olarak yayınlanmıyor (NotebookLM iki turda da "30sn rolling window"
  dedi, kesin sayı yok) — saatlik pollün güvenli olduğu teyit edildi ama
  "maksimum kaç kullanıcı" sorusu Development Mode'un ~5 kullanıcı limitiyle
  zaten sınırlı, ayrıca ölçülmedi.
- Apple Music ISRC entegrasyonu bu spec'in kapsamı DIŞINDA (Efendim kararı:
  MusicBrainz+Deezer önce, Apple Music sonraki faz) — ayrı bir spec'te
  ele alınacak.
- `worker` tarafında `TOKEN_ENCRYPTION_KEY` env'inin Railway'de set olup
  olmadığı önceki araştırmada doğrulanmamıştı — implementasyon başlamadan
  önce kontrol edilmeli (aksi halde yeni cron'lar token çözemez).
