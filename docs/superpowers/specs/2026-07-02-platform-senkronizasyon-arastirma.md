# Platform Senkronizasyon Araştırması — Spotify Sürekli Sync, Playlist Yönetimi, YT Music Toplu Entegrasyon

**Tarih:** 2026-07-02
**Durum:** Araştırma tamamlandı — Efendim'in brainstorming/onay turu bekliyor
**Kapsam:** Ön-araştırma + spec taslağı (kod yazılmadı, migration uygulanmadı)

---

## 0. Özet (Efendim için 30 saniyelik versiyon)

Üç şikayetin kök nedeni aynı: **Rosso'nun canlı senkron mimarisi hiç yazılmamış.**
Sistem baştan sona "ZIP yükle → bir kerelik toplu işle" modeliyle kurulu. OAuth
sadece "taşıma" (migrate) özelliği için var. `nightly_sync.py` diye bir dosya
var ama üç ayrı sebepten **ölü kod**: (1) hiçbir Railway cron'u onu tetiklemiyor,
(2) referans verdiği `platform_connections` alanları (`oauth_token`) migration'da
yok, (3) amacı zaten "play_events senkronu" değil, "playlist A→B kopyalama"
(sync_rules). Ayrıca **Spotify OAuth scope'unda `user-read-recently-played` yok**
— bu API bugün çağrılsa bile 403 alırdık. Bunları aşağıda kanıtlarıyla anlatıyorum.

---

## 1. Problem Tanımı

Kullanıcı şikayeti üç parçaya ayrılıyor:

1. **"1 hafta önce ZIP yükledim ama yeni dinlediklerim gelmiyor."**
   Kök neden: Spotify'ın "son çalınanlar" API'sini çeken hiçbir kod yok. ZIP tek
   seferlik bir içe aktarım; sonrasında hiçbir otomatik/periyodik veri akışı yok.

2. **"Playlist'lerimi göremiyorum / yönetemiyorum."**
   Kök neden: `playlists` tablosu sadece ZIP'teki `spotify_playlists.py` parser'ı
   tarafından dolduruluyor (bkz. §Kanıtlar). Canlı Spotify API'den playlist çeken
   hiçbir yol yok. UI (`/playlists`) var ve çalışıyor ama sadece ZIP anındaki
   donmuş görüntüyü gösteriyor — "yönetim" (ekleme/çıkarma/yeniden adlandırma)
   hiç yok, sadece görüntüleme + platformlar arası tek seferlik "taşıma".

3. **"YT Music'e dair hiçbir şey göremiyorum."**
   Kök neden: YT Music entegrasyonu sadece "taşıma sırasında anlık arama/oluşturma"
   amaçlı (`ytmusic_router.py`). Toplu geçmiş/kütüphane/playlist içe aktarma akışı
   hiç yazılmamış; `get_history()`, `get_library_songs()`, `get_playlists()` gibi
   metodlar servis katmanında (`ytmusic.py`) MEVCUT ama hiçbir router endpoint'i
   veya cron onları çağırmıyor.

### Kanıtlar (dosya:satır)

- `worker/app/jobs/nightly_sync.py:1-12` — docstring "pgmq mesajıyla tetiklenir (pg_cron her gece 02:00)" diyor; ama pgmq **tamamen kaldırıldı** (`worker/RAILWAY.md:39`: "pgmq KALDIRILDI"). Hiçbir cron bu dosyayı çağırmıyor — `worker/RAILWAY.md:6-21` sadece 2 cron listeliyor: `app.cron.export` (2 dk) ve `app.cron.enrichment` (5 dk).
- `nightly_sync.py:164-168` — `platform_connections` tablosundan `music_user_token, oauth_token, subscription_active` kolonlarını SELECT etmeye çalışıyor. `oauth_token` kolonu **hiçbir migration'da yok** (grep sonucu: sadece docstring/kod içinde geçiyor, `supabase/migrations/*.sql` içinde `oauth_token` adında bir `ADD COLUMN` yok). Bu kod DB şemasıyla uyumsuz — çalıştırılsa hata verir.
- `nightly_sync.py` amacı zaten play_events senkronu değil: `sync_rules`/`sync_runs` tablolarını okuyup **playlist A platformundan B platformuna** diff uygular (`compute_playlist_diff`, `apply_spotify_diff` vb.) — yani "playlist kopyalama otomasyonu", "yeni dinlenenleri çek" değil.
- `src/app/api/spotify/connect/route.ts:6-10` — scope listesi: `user-top-read`, `playlist-read-private`, `user-library-read`. **`user-read-recently-played` yok.** Bu scope olmadan `/me/player/recently-played` endpoint'i 403 döner (Spotify dokümantasyonu gereği scope zorunlu).
- `src/app/api/playlists/route.ts:9-13` ve `src/app/(dashboard)/playlists/page.tsx:19-24` — sadece `SELECT ... FROM playlists`. Hiçbir INSERT/UPSERT yok.
- `playlists` tablosuna yazan tek kod: `worker/app/parser/spotify_playlists.py` (ZIP parse akışı) — grep doğrulaması: `playlists` tablosuna dokunan dosyalar arasında `auto_playlist_generator.py`, `nightly_sync.py` (playlist_tracks güncellemez, sadece diff uygular), `spotify_playlists.py`, `ytmusic_router.py`/`ytmusic.py` (sadece migrate akışında canlı çağrı, DB'ye yazmaz), `sync/strategy.py`.
- `worker/app/services/ytmusic.py:99-127` — `get_playlists()`, `get_library_songs()`, `get_history()` fonksiyonları **var ve çalışır durumda**, ama `worker/app/routers/ytmusic_router.py:11-71` bu üçünü hiç expose etmiyor (sadece `/yt/playlists`, `/yt/search`, `/yt/playlists/create`, `/yt/playlists/add-items`, `/yt/playlists/tracks` var — `get_history` ve `get_library_songs` router'da hiç kullanılmıyor).

---

## 2. Kapsam Kararı

Üç özellik **ayrı alt-spec'lere bölünmeli** çünkü:
- Farklı API'ler (Spotify vs YT Music), farklı rate-limit rejimleri, farklı risk profilleri (resmi vs gayriresmi API).
- Farklı öncelik/karmaşıklık seviyeleri (bkz. §12).
- Brainstorming sürecinde her biri kendi açık sorularıyla ayrı ele alınmalı.

Bu doküman **hepsini tek yerde toplayan ön-araştırma**; onay sonrası her biri
`docs/plans/active/` altında kendi implementasyon planına dönüşmeli (muhtemelen
3 ayrı madde, mevcut `rosso-production-continuous-plan.md`'ye eklenerek).

---

## 3. Spotify Periyodik Senkron Tasarımı

### 3.1 `/me/player/recently-played` gerçek kısıtları (doğrulanmadı — Spotify resmi dokümantasyonu canlı sorgulanmadı, bilinen genel davranışa dayanıyor)

- **Sadece son 50 çalma** döner (`limit` max 50). **Tarihsel geriye gitme YOK** —
  `before`/`after` parametreleri sayfalama için var ama toplamda platformun
  tuttuğu pencere sınırlı; API kullanıcının TÜM geçmişini vermez, sadece yakın
  zamanlı olanı. Bu, ZIP'in yaptığı "tüm ömür boyu geçmiş" işiyle temelden farklı
  bir veri kaynağı — recently-played sadece "buradan sonrasını takip et" için
  kullanılabilir, geçmişi doldurmaz.
- **Kayıp riski:** Kullanıcı art arda 50'den fazla şarkı dinlerse ve poll aralığı
  yeterince sık değilse, aradaki şarkılar kalıcı olarak kaybolur (API o kayıtları
  bir daha döndürmez). Bu yüzden poll sıklığı = kabaca "kullanıcının 50 şarkı
  dinleyebileceği süre" ile sınırlı olmalı. Tahmini: ortalama şarkı 3.5 dk →
  50 şarkı ≈ 3 saat. **Güvenli pay ile her 30-60 dakikada bir poll** makul bir
  başlangıç noktası (tahmini, kesin değil — Efendim'in onayına açık).
- **Webhook/push yok** (doğrulanmadı ama Spotify Web API'de bilinen bir push
  bildirim mekanizması olmadığı yaygın bilgi) — yani **polling zorunlu**.
- **Dedup:** `played_at` (Spotify `played_at` alanı) + `track_id` zaten
  `play_events_dedup_idx` (migration `0003_play_events.sql:77-78`,
  `UNIQUE (user_id, played_at, track_id)`) ile korunuyor. Yeni API akışı bu
  UNIQUE index'e güvenip upsert/ignore-conflict yapabilir — şema değişikliği
  gerektirmez, `source = 'api_realtime'` zaten `play_events.source` CHECK
  listesinde tanımlı (`0003_play_events.sql:65`).

### 3.2 Rate limit (tahmini — Spotify resmi rakam yayınlamıyor)

Spotify Web API rate limit'i genel olarak "rolling 30 saniyelik pencerede
istek sayısı" şeklinde işler ve **resmi sabit bir sayı yayınlamaz**. Yaygın
bilinen pratik: uygulama bazlı, aşırı istekte 429 + `Retry-After` header'ı
döner. Mevcut kod tabanı zaten bunun için mimari kurmuş
(`worker/app/services/cooldown.py` — DB-tabanlı, sleep yok, `MAX_COOLDOWN_S = 21600`).
Yeni Spotify sync cron'u da **aynı `cooldown.py` mimarisine bağlanmalı** —
`is_blocked(client, "spotify_recently_played")` kontrolüyle başlayıp 429 alırsa
`set_cooldown(...)` çağırmalı, retry loop/sleep yazılmamalı.

### 3.3 En kritik kısıt: Development Mode kullanıcı sayısı

`docs/vision/rosso-technical.md:228-229` ve `docs/vision/rosso-technical.md:...`
(bkz. `## 4. Platformlar & Dış API'ler` tablosu, satır "**Spotify** ... Development
Mode: ~5 test kullanıcısı") — Rosso'nun Spotify entegrasyonu şu an **Development
Mode**'da, yani **en fazla ~5 kullanıcı** Spotify OAuth ile bağlanabilir (Spotify
tarafında whitelist edilmiş test kullanıcıları). `docs/platform-dev-docs/shared/platform-limits-research.md`
içindeki eleştirel analiz de bunu teyit ediyor: Extended Quota Mode (limit
kaldırma) için **250.000 aylık aktif kullanıcı** şartı var — bu proje ölçeğinde
gerçekçi değil (doğrulanmadı — Spotify'ın güncel 2026 politikası canlı
kontrol edilmedi, ama iki bağımsız not bunu teyit ediyor).

**Sonuç:** Sürekli/sık polling mimarisi tasarlarken kapasite planı (bkz. §10)
"5-10 kullanıcı" ölçeğinde düşünülmeli — "1000 kullanıcı" senaryosu şu an
teorik, Development Mode aşılmadan mümkün değil.

### 3.4 Cron mimarisi önerisi

`nightly_sync.py` **yeniden kullanılmamalı** — amacı ve içeriği tamamen farklı
(playlist A→B kopyalama). Yeni, ayrı bir modül gerekir:

- Öneri: `worker/app/jobs/recently_played_sync.py` + `worker/app/cron/recently_played.py`
  (mevcut `worker/app/cron/export.py` ve `enrichment.py` ile aynı desen: "iş var
  mı? varsa işle, çık").
- Railway'de **3. bir cron servisi** eklenmesi gerekir (mevcut RAILWAY.md yapısına
  ek): örn. `*/30 * * * *` (30 dakikada bir) — tahmini, Efendim onaylamalı.
- Cooldown mimarisiyle entegre: her poll öncesi `is_blocked(client, "spotify_recently_played")`.

### 3.5 Token refresh akışı

Zaten sağlam bir altyapı var: `src/lib/services/token-refresh.ts:141-181`
(`ensureValidToken`) — süresi dolmak üzere olan (5 dk kala) token'ı otomatik
yeniler, refresh başarısızsa `null` döner. **Ancak bu TS tarafında** (Next.js
API route'ları içinde çağrılıyor); worker (Python) tarafında token refresh
mantığı **yok** — `nightly_sync.py` sadece `decrypt_token` çağırıyor, süre
kontrolü/refresh yapmıyor. Yeni Spotify sync cron'u Python tarafında çalışacaksa
ya (a) TS tarafında bir "token'ı tazele" endpoint'i worker'dan çağrılmalı, ya da
(b) Python tarafına da bir refresh fonksiyonu yazılmalı (mevcut `token_cipher.py`
zaten şifre çözebiliyor, refresh HTTP çağrısı ekstra iş). Bu bir açık karar
noktası (bkz. §11).

---

## 4. Playlist Görüntüleme/Yönetim Tasarımı

### 4.1 Mevcut durum

- `playlists` tablosu şeması zengin: `snapshot_id`, `synced_at`, `cover_url`,
  `track_count` zaten var (`supabase/migrations/0004_playlists_and_connections.sql:43-58`).
  Yani **snapshot-versiyonlama için şema hazır** — snapshot_id Spotify'ın
  playlist versiyon damgası, zaten kolon var ama hiç doldurulmuyor (ZIP'te yok).
- `playlist_tracks` tablosu da hazır (`0004_playlists_and_connections.sql:84-91`),
  `position` ile sıralı.
- UI (`src/app/(dashboard)/playlists/page.tsx`) zaten "grid + istatistik + taşı
  bölümü" olarak var ve iyi tasarlanmış — sadece veri canlı değil.
- `sync_rules`/`sync_runs` tabloları (`0015_feature_tables_restore.sql:33-79`)
  "kaynak playlist → hedef platformlara otomatik senkron" için tasarlanmış,
  UI'da `sync-toggle.tsx` bileşeni var (`src/components/playlists/sync-toggle.tsx`) —
  bu zaten "yönetim"in bir parçası ama sadece platformlar-arası kopyalama
  kuralı, "şu playlist'e şu şarkıyı ekle" gibi manuel yönetim değil.

### 4.2 Öneri: on-demand + arka plan tazeleme hibriti

- **On-demand refresh** (kullanıcı "yenile" butonuna basınca): `/api/playlists`
  route'una `POST /api/playlists/refresh` gibi bir endpoint eklenip Spotify
  `/me/playlists` + `/playlists/{id}/tracks` (Şubat 2026 sonrası doğru endpoint
  adı `/playlists/{id}/items` — `docs/platform-dev-docs/shared/platform-limits-research.md`
  kaynaklı eleştiri notu bunu vurguluyor, `nightly_sync.py:55` zaten doğru
  endpoint'i (`/items`) kullanıyor) çekip `playlists` + `playlist_tracks`'i upsert eder.
- **Periyodik arka plan tazeleme** düşük öncelik: playlist içerikleri "son
  çalınanlar" kadar sık değişmez, günde 1 kez cron ile tazelemek yeterli
  (mevcut `enrichment.py`/`export.py` cron desenine benzer 3. bir cron ya da
  aynı cron'a ek görev).
- **"Son güncelleme" UI'sı:** `playlists.synced_at` kolonu zaten var, sadece
  `PlaylistCard` bileşeninde gösterilmeli (şu an gösterilip gösterilmediği
  doğrulanmadı — `src/components/playlists/playlist-card.tsx` içinde kontrol
  edilmeli, bu araştırmada dosyanın içeriği okunmadı).

### 4.3 "Yönetim" kapsamı — AÇIK SORU

Kullanıcının "yönetemiyorum" ifadesi belirsiz. İki olası kapsam:
1. **Sadece görüntüleme + taze veri** (mevcut "taşı" özelliği zaten var).
2. **Gerçek CRUD**: track ekleme/çıkarma, yeniden sıralama, playlist adı/açıklama
   düzenleme — bunlar Spotify'a **yazma** işlemi gerektirir (`playlist-modify-public`/
   `playlist-modify-private` scope'ları şu an **YOK**, sadece `playlist-read-private`
   var — `src/app/api/spotify/connect/route.ts:6-10`).

Bu netleşmeden implementasyon planı yazılamaz — bkz. §11 açık sorular.

---

## 5. YT Music Entegrasyonu Tasarımı

### 5.1 Mevcut altyapı — kullanılmayan potansiyel

`worker/app/services/ytmusic.py` zaten üç önemli fonksiyonu barındırıyor ve
muhtemelen çalışır durumda (test edilmemiş ama kod tam):
- `get_history()` (satır 119-126) — son dinleme geçmişi, ters kronolojik, limit yok.
- `get_library_songs()` (satır 109-116) — kullanıcının kütüphanesindeki TÜM şarkılar (limit=10000).
- `get_playlists()` (satır 99-106) — kullanıcının playlist'leri.

Bunlar **router'da expose edilmemiş** (`ytmusic_router.py` sadece 5 endpoint
tanımlıyor, playlists/search/create/add-items/tracks — history ve
library_songs yok).

### 5.2 Resmi olmayan API riski

`ytmusicapi` Google'ın resmi desteklemediği, web istemcisi davranışını taklit
eden bir kütüphane (`worker/app/services/ytmusic.py:1-8` docstring bunu açıkça
belirtiyor). `docs/platform-dev-docs/shared/platform-limits-research.md:203-230`
şu notu düşmüş: "Google güncellemesinde kırılabilir", "Kasım 2024 breaking
change: Client ID+Secret zorunlu oldu", "metrik/stabilite verisi yok". Kod
tabanında zaten **muhafazakar throttle mimarisi var**:
- `worker/app/services/yt_throttle.py` (`throttle_sleep()`, `backoff_sleep()`) —
  her çağrı öncesi bekleme + 429'da exponential backoff (`ytmusic.py:40-53`,
  `_MAX_RETRIES = 3`).
- Bu, ban riskini azaltan doğru yönde bir tasarım; yeni "toplu senkron" akışı da
  aynı throttle katmanından geçmeli — asla paralel/agresif istek atmamalı.

### 5.3 İlk senkron + periyodik akış önerisi

- **"İlk senkron" (ZIP'e eşdeğer):** Kullanıcı YT Music bağladığında, bağlantı
  sonrası bir kerelik `get_library_songs()` + `get_playlists()` + her playlist
  için `get_all_playlist_tracks()` çağrısı zinciri — bu potansiyel olarak
  yüzlerce/binlerce çağrı demek, mutlaka **arka planda, throttle'lı, worker
  cron'unda** yapılmalı (senkron HTTP request içinde değil).
- **Periyodik güncelleme:** `get_history()` günlük 1 kez çağrılabilir (resmi
  kota yok ama agresif olmamak adına düşük sıklık öneriliyor — tahmini,
  Efendim'in onayına açık). Play event kaydı için YT Music `get_history()`
  sonucu `play_events`'e `platform='yt_music', source='api_realtime'` ile
  yazılabilir (şema zaten destekliyor — `0003_play_events.sql:62-65`).
- **Health check deseni:** `platform-limits-research.md:216-230` önerisi
  (her gece health check, down ise dashboard'da badge) — mevcut `cooldown.py`
  mimarisiyle birleştirilebilir: `is_blocked(client, "yt_music")` kontrolü ile
  aynı desen tekrar kullanılabilir.

### 5.4 OAuth token saklama

`platform_connections.oauth_token` kolonu **DB şemasında yok** ama
`nightly_sync.py:111` ve `ytmusic_router.py` içindeki `oauth_token` dict'i
frontend'den (`route.ts`) her istekte HTTP body'de gönderiliyor gibi görünüyor
(`worker/app/routers/ytmusic_router.py:14-40` — `OAuthBody`, her body'de
`oauth_token: dict` bekliyor). Yani **worker DB'den token okumuyor, TS tarafı
her çağrıda token'ı decrypt edip worker'a body içinde yolluyor** — bu doğrulanmalı
ama kanıt bu yönde. Bu, "periyodik cron worker içinde bağımsız çalışsın" tasarımını
zorlaştırır: cron'un token'a erişmesi için ya (a) worker DB'den okuyup decrypt
etmeli (TOKEN_ENCRYPTION_KEY zaten worker'da mevcut — `worker/RAILWAY.md` env
listesinde yok ama `token_cipher.py` `TOKEN_ENCRYPTION_KEY` env'ini bekliyor,
worker tarafında bu env'in set edilip edilmediği doğrulanmadı), ya da (b) TS
tarafında bir cron/route worker'ı tetiklemeli. Bu bir açık mimari karar (§11).

---

## 6. DB Şema Değişiklik Önerileri (taslak — kesin SQL değil)

| Tablo | Değişiklik | Gerekçe |
|---|---|---|
| `platform_connections` | `oauth_token` kolonu eksik, ya eklenmeli ya da `nightly_sync.py`'deki referans temizlenmeli | Kod-şema uyumsuzluğu; ölü kod aktif edilirse hemen patlar |
| `platform_connections` | `last_recently_played_sync_at TIMESTAMPTZ` (yeni) | Spotify poll cron'unun "son nereye kadar çektim" durumunu izlemesi için — `recently-played` `after` parametresi bu değeri kullanabilir |
| `playlists` | mevcut `synced_at`, `snapshot_id` zaten yeterli, ek kolon gerekmeyebilir | Şema zaten hazır, sadece doldurulmuyor |
| `playlists` | opsiyonel: `sync_source TEXT` ('zip' / 'api') ayrımı | ZIP'ten mi API'den mi geldiğini ayırt etmek debugging'i kolaylaştırır |
| yeni tablo | `yt_music_sync_state` (user_id, last_history_synced_at, last_library_synced_at) benzeri | YT Music periyodik senkron cursor'ı için — `sync_rules`'a karıştırmadan ayrı tutulmalı (farklı amaç) |
| `platform_connections` | `oauth_token` yerine YT Music da `access_token`/`refresh_token` kolonlarını mı kullanmalı yoksa ayrı JSON kolon mu — **karar gerekiyor** | Şu an iki farklı temsil var (TS: access_token/refresh_token ayrı kolonlar; worker kodu: `oauth_token` tek JSON) — birleştirilmeli |

Bu tablo bir **başlangıç noktası**; gerçek migration implementasyon planında yazılacak.

---

## 7. Worker Mimari Değişiklik Önerileri

- **Yeni cron(lar) mı, mevcuda ekleme mi?** Öneri: **ayrı cron'lar**, mevcut
  `export.py`/`enrichment.py` cron'larına yük bindirilmemeli (farklı hata/kota
  izolasyonu ilkesi zaten `RAILWAY.md`'de var: "bir platform diğerini etkilemesin").
  - `worker/app/cron/spotify_recently_played.py` (yeni, örn. 30 dk)
  - `worker/app/cron/playlist_refresh.py` (yeni, örn. günde 1-2 kez)
  - `worker/app/cron/ytmusic_sync.py` (yeni, örn. günde 1 kez, muhafazakar)
- Her biri **`cooldown.py` mimarisine bağlanmalı** — provider adı ayrı
  (`spotify_recently_played`, `spotify_playlists`, `yt_music_sync`) ki birinin
  cooldown'u diğerini bloklamasın.
- Railway maliyeti: her yeni cron = yeni Railway servisi (mevcut mimari
  "cron çalışıp çıkar" deseni — `RAILWAY.md:36` "Cron servisleri çalışıp çıkar;
  sürekli ayakta durmaz → Railway maliyeti düşük"). 3 yeni cron eklemek toplam
  6 servise çıkarır — maliyet etkisi küçük ama sıfır değil (Efendim'e not).

---

## 8. UI/UX Önerileri

- **Bağlantı durumu:** `platform-connection-card.tsx` zaten "Son sync: ..."
  gösterebiliyor (`formatLastSync`, satır 28-31) — bu bileşen zaten hazır,
  sadece `lastSyncedAt` prop'una gerçek veri akması gerekiyor.
- **Playlist listesi:** `synced_at` alanını `PlaylistCard`'da göstermek + manuel
  "Yenile" butonu eklemek (rate-limit'e karşı buton'a kısa bir cooldown/disable
  state eklenmeli — kullanıcı spam tıklamasın).
- **Rate-limit şeffaflığı:** Kullanıcıya "Spotify şu an yoğun, birkaç dakika
  sonra tekrar dene" gibi mesajlar — mevcut `api_cooldowns` tablosundan
  `blocked_until` okunup frontend'e "tahmini X dakika sonra" şeklinde
  gösterilebilir (admin panelinde zaten benzer bir kalıp olabilir, ama bu
  araştırmada admin cooldown UI'si okunmadı — kontrol edilmeli).
- **YT Music "hiçbir şey görünmüyor" şikayeti için:** Bağlantı kurulduğunda
  en azından "İlk senkron başladı, birkaç dakika sürebilir" gibi bir bekleme
  durumu göstergesi gerekir (ZIP işleme ekranındaki Matrix loader deseniyle
  tutarlı olabilir — mevcut memory notu "Export processing UX Matrix loader"a
  referansla aynı dilde tasarlanabilir).

---

## 9. Güvenlik Değerlendirmesi

- **Token şifreleme:** Hem TS (`src/lib/crypto/token-cipher.ts` — bu araştırmada
  doğrudan okunmadı ama `token-refresh.ts` üzerinden `encrypt`/`decrypt`
  çağrıldığı görüldü) hem Python (`worker/app/services/token_cipher.py`)
  tarafında AES-256-GCM kullanılıyor, aynı formatı paylaşıyorlar
  (`token_cipher.py:2` docstring: "matches TS token-cipher.ts"). Bu tutarlı ve
  sağlam — yeni akışlar aynı şifreleme katmanını kullanmalı, yeni bir şema
  icat edilmemeli.
- **RLS:** `platform_connections`, `playlists`, `playlist_tracks` üzerinde
  zaten `auth.uid() = user_id` politikaları var (migration 0004). Worker
  service_role ile bu politikaları bypass ediyor (beklenen davranış). Yeni
  tablo eklenirse aynı desen (`FOR ALL USING (user_id = auth.uid())` veya
  ayrıntılı SELECT/INSERT/UPDATE/DELETE politikaları) tekrarlanmalı.
- **Kullanıcı bazlı rate-limit / kötüye kullanım:** Mevcut `src/lib/security/rate-limit.ts`
  sadece login brute-force için tasarlanmış (bellek-içi, fixed-window,
  `LOGIN_RATE_LIMIT = 5/15dk`). Yeni "manuel yenile" butonları için benzer bir
  desen (aynı dosyadaki `checkRateLimit` fonksiyonu) tekrar kullanılabilir —
  örn. `refresh:{userId}` anahtarıyla "dakikada 1 manuel yenileme" sınırı.
  Not: bu bellek-içi sayaç, dosyanın kendi yorumunda da belirtildiği gibi
  "serverless'te best-effort" — çoklu Vercel instance'ında güvenilir tam
  koruma sağlamaz, gerekirse Postgres tabanlı sayaca geçiş önerilir (dosya
  içindeki not zaten bunu öngörüyor: "Kalıcı/dağıtık sayaç gerekiyorsa aynı
  arayüz Postgres sayacıyla beslenebilir").
- **3. parti ToS uyumu:**
  - Spotify: OAuth + resmi API kullanımı ToS'a uygun, ancak Development Mode
    kullanıcı limiti (~5) aşılmamalı — otomatik/sık polling bu limiti
    değiştirmez ama "daha fazla kullanıcı" hedefleniyorsa Extended Quota Mode
    başvurusu (250k MAU şartı) gerçekçi değil, bu bir **ürün stratejisi
    kısıtı**, teknik değil.
  - YT Music: `ytmusicapi` resmi olmayan bir kütüphane, Google'ın ToS'una
    aykırı olma riski var (web istemcisi taklidi). Kod tabanı zaten "izolasyon
    + throttle" yaklaşımıyla riski azaltmaya çalışıyor
    (`platform-limits-research.md:210-230`). Bu risk **azaltılabilir ama
    tamamen ortadan kaldırılamaz** — Efendim'e açıkça bildirilmeli: YT Music
    hesabının Google tarafından işaretlenmesi/kısıtlanması teorik bir risktir.

---

## 10. Rate Limit / Kapasite Planlama (tahmini rakamlar — kesin değil)

**Spotify (Development Mode, ~5 kullanıcı sınırı aşılamıyor şu an):**
- 5 kullanıcı × 30 dk'da 1 `/recently-played` çağrısı = günde 5×48 = 240 istek/gün.
  Spotify'ın bilinen genel rate-limit toleransının çok altında — pratikte
  sorun olmaz.
- Playlist tazeleme (günde 1-2 kez, kullanıcı başına ~5-20 playlist × sayfalama
  çağrısı) — yine 5 kullanıcı ölçeğinde önemsiz.
- **10-100-1000 kullanıcı senaryosu şu an teorik** — Development Mode limiti
  (~5) aşılmadan bu ölçekler mümkün değil. Extended Quota Mode başvurusu için
  250k MAU şartı bu projenin bugünkü aşamasında karşılanamaz (doğrulanmadı,
  ama iki bağımsız kaynak notu bunu teyit ediyor — bkz. §3.3).
- Eğer gelecekte Extended Quota alınırsa: 1000 kullanıcı × 30dk poll = 1000×48
  = 48.000 istek/gün ≈ dakikada ortalama 33 istek — muhtemelen Spotify'ın genel
  rate-limit'i içinde ama **kesin resmi rakam bilinmiyor**, gerçek ölçekte
  test edilmeden garanti verilemez.

**YT Music (resmi kota yok, kendi throttle'ımızla sınırlı):**
- `yt_throttle.py` her çağrı öncesi sabit bekleme uyguluyor — kullanıcı sayısı
  arttıkça toplam süre lineer büyür (paralelleştirme riskli, ban ihtimalini
  artırır). 5-10 kullanıcı ölçeğinde günlük "ilk senkron" kuyruğu makul sürede
  biter; 100+ kullanıcıda kuyruk saatler sürebilir — bu ölçekte kuyruk/öncelik
  mimarisi (kullanıcı başına sıra) gerekebilir. Şu an hiç kuyruk yok, cron
  "bul-işle-çık" deseninde tek seferde kaç kullanıcı işleyeceği tanımlı değil.

**Genel:** Şu anki kullanıcı ölçeğinde (Development Mode ~5 kullanıcı) kapasite
sorun teşkil etmez. Asıl darboğaz **Spotify Development Mode kullanıcı limiti**,
API rate limit değil.

---

## 11. Açık Sorular (Efendim'in karar vermesi gereken noktalar)

1. **Spotify scope genişletme:** `user-read-recently-played` eklemek mevcut
   bağlı kullanıcıların yeniden onay (re-consent) vermesini gerektirir mi yoksa
   sessizce mi genişler? (Genelde Spotify yeni scope istenirse kullanıcı tekrar
   izin ekranı görür.) Bu kabul edilebilir mi, yoksa "bağlantıyı kopar-yeniden
   bağla" akışı mı istenir?

2. **Playlist "yönetim" kapsamı:** Sadece görüntüleme + tazeleme mi (A), yoksa
   gerçek CRUD (track ekle/çıkar, sıralama, ad/açıklama düzenleme — bu da
   `playlist-modify-*` scope'u gerektirir) mi (B)? A çok daha az risk/efor, B
   kullanıcı beklentisine daha yakın olabilir ama scope + yazma-hata yönetimi
   ekler.

3. **YT Music token mimarisi:** Worker'ın kendi DB'den token okuyup periyodik
   cron çalıştırması mı (A — bağımsız, ama `platform_connections.oauth_token`
   şema tutarsızlığı önce çözülmeli), yoksa TS tarafında bir route'un worker'ı
   tetiklemesi mi (B — mevcut "TS body'de token yollar" desenine daha yakın
   ama gerçek "arka plan periyodik" için garip)?

4. **Spotify poll sıklığı:** 30 dk mı, 1 saat mi, yoksa kullanıcının aktif
   olduğu saatlerde daha sık (adaptif) mi? Adaptif karmaşıklık ekler ama kayıp
   riskini azaltır.

5. **Development Mode limiti kabul mü, büyüme planı mı?** Bu üç özellik
   geliştirilirken hedef kitle hâlâ "~5 test kullanıcısı" ise mimari basit
   tutulabilir. Eğer gelecekte Extended Quota Mode / public launch hedefleniyorsa
   şimdiden "N kullanıcı" ölçeğine dayanıklı kuyruk mimarisi mi kurulmalı
   (fazladan efor, şu an gereksiz olabilir)?

6. **YT Music risk toleransı:** ytmusicapi'nin resmi olmayan doğası kabul
   edilebilir mi (mevcut "taşıma" özelliği zaten bu riski taşıyor, sadece
   kapsamı genişletiyoruz), yoksa toplu/periyodik kullanım öncesi ekstra
   güvenlik önlemi (örn. kullanıcı başına daha uzun bekleme, günde 1 kereden
   az) mi isteniyor?

7. **`nightly_sync.py`'nin akıbeti:** Bu dosya hâlâ "playlist A→B kopyalama"
   özelliği için mi tutulacak (o zaman ayrı bir cron'a bağlanıp aktif edilmeli,
   şema uyumsuzluğu düzeltilmeli) yoksa şimdilik ölü kod olarak mı bırakılacak,
   yeni "recently-played sync" bundan tamamen bağımsız mı yazılacak? (Bu
   dokümanda "bağımsız yeni modül" öneriliyor ama onay gerekiyor.)

---

## 12. Öncelik / Faz Önerisi

**Öneri sırası: (1) Playlist görüntüleme/tazeleme → (2) Spotify recently-played
sync → (3) YT Music toplu entegrasyon**

Gerekçe:
1. **Playlist tazeleme en düşük risk, en yüksek görünür değer.** Şema zaten
   hazır (`synced_at`, `snapshot_id` boşta duruyor), sadece "on-demand refresh"
   endpoint'i + cron eklemek yeterli. Yazma (CRUD) kapsamı dışarıda bırakılırsa
   (sadece okuma) yeni OAuth scope bile gerekmeyebilir (`playlist-read-private`
   zaten var).
2. **Spotify recently-played** orta karmaşıklık: yeni scope (re-consent
   gerektirebilir — açık soru #1), yeni cron, ama dedup mimarisi zaten hazır
   (UNIQUE index). Kullanıcı değeri yüksek ("yeni dinlediklerim neden gelmiyor"
   şikayetinin doğrudan çözümü).
3. **YT Music toplu entegrasyon** en yüksek risk (resmi olmayan API, kütüphane
   kararlılığı belirsiz, potansiyel ban riski) ve en yüksek efor (kuyruk
   mimarisi, ilk-senkron akışı, health-check). Mevcut kod parçaları var
   (`ytmusic.py` fonksiyonları hazır) ama router+cron+kuyruk entegrasyonu
   sıfırdan yazılmalı.

Bağımlılık notu: Playlist tazeleme ile Spotify recently-played birbirinden
bağımsız yapılabilir (paralel de geliştirilebilir), YT Music ise kendi başına
izole bir iş — hiçbiri diğerini blokemiyor, sıralama sadece risk/değer
önceliklendirmesi.

---

## Ek: Bu araştırmada doğrulanamayan / varsayım olarak işaretlenen noktalar

- Spotify Web API'nin resmi rate-limit rakamları (canlı dokümantasyon
  sorgulanmadı, bilinen genel davranışa dayanıldı).
- `src/lib/crypto/token-cipher.ts` içeriği doğrudan okunmadı (sadece
  `token-refresh.ts` üzerinden dolaylı doğrulandı).
- `src/components/playlists/playlist-card.tsx` içeriği bu araştırmada
  okunmadı — `synced_at`'in şu an UI'da gösterilip gösterilmediği doğrulanmadı.
- Worker'da `TOKEN_ENCRYPTION_KEY` env'inin Railway'de gerçekten set edilip
  edilmediği doğrulanmadı (`RAILWAY.md` env listesinde açıkça yok, ama
  `token_cipher.py` bunu bekliyor — bu bir tutarsızlık olabilir, ayrıca
  kontrol edilmeli).
- Admin panelindeki cooldown/rate-limit gösterge UI'si bu araştırmada
  incelenmedi.


Notebook Lm cevapları:
Spotify
A. Recently Played (Son Çalınanlar)
1. /me/player/recently-played limit parametresi: Bu endpoint tek bir çağrıda maksimum 50 track döndürür (limit=50) 
.
2. Geriye dönük sorgulama (after/before): Yalnızca "en son çalınan N şarkı" ile sınırlı değilsiniz; endpoint after ve before parametrelerini (Unix timestamp, milisaniye cinsinden) destekler 
. Bu sayede zaman çizelgesinde belirli bir tarih aralığına doğru geriye dönük sorgulamalar yapabilirsiniz 
. (Ancak, Spotify API'nin geçmiş veriyi kendi sunucularında ne kadar süreyle tuttuğuna dair dökümanlarda kesin bir zaman sınırı/gün belirtilmemiştir.)
3. 50'den fazla dinleme ve kayıp riski: Evet, eğer kullanıcı iki API çağrınız arasında 50'den fazla şarkı dinlerse ve siz sadece limit=50 ile en son dinlenenleri çekerseniz, aradaki şarkılar kalıcı olarak kayıp gider 
. Bunu önlemek için, kullanıcının dinleme hızını hesaba katarak saatte bir veya birkaç saatte bir after parametresi ile (bir önceki çekimde alınan son timestamp'i kullanarak) polling (düzenli sorgu) yapmanız gerekir 
.
4. Gereken OAuth Scope: Bu endpoint için yalnızca user-read-recently-played yetkisi (scope) gereklidir, başka bir scope'a ihtiyacınız yoktur 
.
5. Rate Limit Durumu: Bu endpoint için özel (ayrı) bir kısıtlama belirtilmemiştir. İstekleriniz, Spotify'ın genel Web API limitine tabidir 
. Bu limit, uygulamanızın 30 saniyelik kayan bir pencere (rolling window) içerisinde yaptığı toplam çağrı sayısına göre hesaplanır 
. Eğer bu pencerede kotaları aşarsanız API size dinamik bir süre beklemeniz için 429 Too Many Requests hatası döndürür 
.
6. Track ISRC Bilgisi (Kritik Teyit): Efendinizin talimatında "Spotify ISRC vermiyor" olarak belirtilmiş olsa da, Spotify Web API dökümanları ve güncel değişiklik kayıtları bunun tam tersini göstermektedir. recently-played endpoint'inden dönen TrackObject nesnesi içerisinde external_ids objesi yer alır ve bu objenin altında isrc bilgisi net bir şekilde dönmektedir 
. Şubat 2026'da Spotify bu external_ids alanını kaldırmayı denemiş olsa da, Mart 2026 güncellemesiyle bu karar geri alınmış (reverted) ve ISRC verilmeye devam edilmiştir 
. Kararınızı buna göre yeniden değerlendirebilirsiniz.
B. Playlist Bilgisi ve Yetkileri
7. Playlist Görüntüleme Yetkisi (Scope): Spotify, playlist'leri okuyabilmeniz için iki farklı scope sunar:
playlist-read-private: Kullanıcının kendi gizli (private) playlist'lerini görebilmenizi sağlar 
.
playlist-read-collaborative: Kullanıcının başkalarıyla ortaklaşa oluşturduğu işbirlikçi (collaborative) playlist'lerini görebilmenizi sağlar 
. Kullanıcının kütüphanesindeki tüm listelere erişebilmek için genellikle bu ikisinin birlikte istenmesi gerekir 
.
8. Playlist Düzenleme Yetkisi: Evet, Spotify API playlist düzenleme (track ekleme, çıkarma, sıralama) yetkisi vermektedir ve bu da görünürlük durumuna göre ikiye ayrılır:
playlist-modify-public: Sadece herkese açık (public) playlist'leri düzenlemenize izin verir 
.
playlist-modify-private: Sadece gizli (private) ve işbirlikçi (collaborative) playlist'leri düzenlemenize izin verir 
.
9. Geçmiş/Audit Log (Değişiklik Takibi): Spotify API, "şu şarkı şu tarihte çıkarıldı" şeklinde bir audit log veya geçmiş tutulmuş veri listesi sunmaz. Playlist verisi çektiğinizde, sadece o playlist'in o anki durumunu (snapshot) elde edersiniz 
. Bu anlık döküm içerisinde sadece şarkıların ne zaman eklendiği (added_at) ve kimin eklediği (added_by) bilgisi yer alır 
. Dolayısıyla şarkıların silinmesi gibi durumları yakalamak için belirli aralıklarla snapshot alıp, eski verinizle yeni verinizi (diff yöntemiyle) sizin karşılaştırmanız gerekmektedir.
10. snapshot_id Kullanımı: Evet, playlist değişikliklerini ucuza ve hızlıca anlamak için snapshot_id biçilmiş kaftandır. Spotify'da bir playlist'e şarkı eklendiğinde, çıkarıldığında veya sıralaması değiştiğinde playlist yeni bir "duruma" geçer ve buna yeni bir snapshot_id atanır 
. Her kontrolde yüzlerce şarkıyı tekrar tekrar çekmek yerine, playlist'in ana profilini çekip içindeki snapshot_id değerini veri tabanınızdakiyle karşılaştırarak bir değişiklik olup olmadığını anlayabilirsiniz 
. Ayrıca bu ID, bir şarkıyı silerken "tam olarak bu versiyondaki şarkıyı sil" diyerek çakışmaları (concurrent changes) önlemek için de kullanılır 
.
11. Büyük Playlist'lerde Pagination (Sayfalama): Şarkıları okuduğunuz endpoint tek seferde maksimum 50 item (şarkı) döndürür 
. Örneğin 500 şarkılık bir playlist'i çekmek için, ilk isteği offset=0 (0-49. şarkılar), ikinci isteği offset=50 (50-99. şarkılar) şeklinde toplamda 10 ayrı API isteği yaparak (next URL'i bitene kadar) gerçekleştirmeniz gerekir 
.
12. Toplam İstek Sayısının Hesaplanması: Bir kullanıcının tüm listelerini ve içeriklerini çekmenin toplam maliyeti şu formülle hesaplanır:
Ön Bilgi: Şubat 2026 itibarıyla GET /playlists/{id}/tracks endpoint'i kapatılmış, yerine GET /playlists/{id}/items getirilmiştir 
.
Adım 1: Kullanıcının playlist'lerini bulmak için GET /me/playlists kullanılır (Max limit 50) 
. (Örn: 100 listesi varsa 2 istek).
Adım 2: Her bir playlist'in içini çekmek için GET /playlists/{playlist_id}/items (Max limit 50) çağrılır 
.
Hesap: (Toplam Playlist Sayısı / 50) + Her bir playlist için ayrı ayrı (İlgili Playlist'teki Şarkı Sayısı / 50) (Bölme işlemleri her zaman yukarı yuvarlanır). Toplu bir fetch (batch) endpoint'i bulunmadığı için API trafiği büyük kütüphanelerde oldukça yüksek olacaktır 
.
C. Rate Limit ve Kota (Development Mode özelinde)
13. Rate Limit Detayları Development Mode'daki rate limit, dakika başına sabit bir sayı değil; uygulamanızın son 30 saniyelik kayan pencere (rolling window) içinde yaptığı toplam istek sayısına göre dinamik olarak hesaplanır
. Bu limit kullanıcı başına (per-user) değil, doğrudan uygulamanız başına (per-app) uygulanır
.
14. Dev Mode vs. Extended Quota Mode Eşiği Evet, Development Mode limitleri Extended Quota Mode'a göre çok daha kısıtlıdır
. Extended Quota Mode'a geçiş yapabilmeniz (Development Mode kısıtlamalarını kaldırmanız) için uygulamanızın yasal olarak kayıtlı bir ticari işletmeye ait olması, aktif/yayında bir hizmet olması ve aylık en az 250.000 aktif kullanıcı (MAU) barajına ulaşmış olması gerekmektedir
. Bu koşulları sağladığınızda dolduracağınız bir başvuru formu Spotify tarafından incelenir ve bu süreç 6 haftaya kadar sürebilir
. Bireysel geliştiriciler veya küçük çaplı uygulamalar bu kota uzatımına başvuramamaktadır
.
15. Retry-After Header'ı ve 19+ Saatlik Cezalar Uygulamanız limitleri aştığında ve 429 Too Many Requests hatası aldığında, yanıt başlığı (header) normal şartlarda tekrar istek atmadan önce beklemeniz gereken saniye cinsinden değeri barındıran Retry-After başlığını içerir
. Önceki sohbetlerimizde de tespit ettiğimiz üzere, gördüğünüz 19+ saatlik absürt cezalar tamamen güvenilir ve Spotify'ın bilinen bir koruma davranışıdır. Kotayı çok agresif ve anlık olarak tükettiğinizde (örneğin arka arkaya binlerce istek attığınızda), sistem kendini korumak için katlanarak artan (exponential backoff) çok uzun cezalar dayatır. Bu sürelere uymak ve sistemin belirttiği süre boyunca yeni çağrı yapmamak zorunludur
.
16. Development Mode İçin Kullanıcı Kapasitesi Development Mode'daki bir uygulama, mimari olarak zaten maksimum 5 adet onaylanmış (allowlisted) kullanıcı ile sınırlandırılmıştır
. Yani sisteminizi 5 kullanıcı için güvenle çalıştırabilirsiniz
. İşlemlerinizi (recently-played, playlist vb.) günlük çekerken 429 hatası yememek için yapmanız gereken tek şey, worker'ınızın aynı 30 saniyelik periyoda tüm istekleri yığmasını engellemek ve aralara ufak bekleme süreleri koyarak yükü dağıtmaktır
.
D. Webhook / Push
17. Webhook / Polling Durumu Spotify Web API tarafında "kullanıcı yeni şarkı dinledi" veya "playlist değişti" gibi değişiklikler için webhook veya push bildirim mekanizması bulunmamaktadır. Önceki konuşmalarımızda da detaylandırdığımız gibi, aktif dinlemeyi veya kütüphane değişikliklerini takip etmenin tek yolu periyodik olarak API'ye çağrı atmak (polling) şeklindedir.
E. Token Yönetimi
18. Token Süreleri ve Yenileme Erişim anahtarının (access_token) geçerlilik süresi tam olarak 1 saattir (3600 saniye)
. refresh_token (yenileme anahtarı) ise süresizdir; kullanıcı uygulamanızın yetkisini manuel olarak kaldırmadığı sürece geçerliliğini korur (önceki verilerimizden sabit). Ancak dikkat etmeniz gereken çok önemli bir kural vardır: /api/token endpoint'ine giderek yeni bir access_token talep ettiğinizde, Spotify yanıtın içinde yeni bir refresh_token döndürebilir
. Eğer yanıtta yeni bir refresh_token varsa, eski token'ınızın üzerine mutlaka bunu yazarak güncellemeli; yoksa elinizdekini kullanmaya devam etmelisiniz
.
19. Bağlantının Koptuğunu Anlama (Revoke Durumu) Eğer kullanıcı Spotify hesap ayarlarından uygulamanızın erişim iznini iptal ederse, elinizdeki token ile yapacağınız API çağrılarında yetkilendirmenin reddedildiğini bildiren 401 Unauthorized (Yetkisiz İşlem) HTTP hata koduyla karşılaşırsınız
. Bu statü kodunu aldığınızda, söz konusu kullanıcının uygulamanızla bağlantısını kopardığını yakalayabilir ve sisteminizde bu durumu işleyebilirsiniz.

Yt Music
Belirttiğiniz sorular, resmi olmayan bir kütüphane (ytmusicapi) ile üretim (production) ortamına çıkmanın getireceği riskleri ve veri sınırlarını anlamak açısından son derece kritiktir. Sorularınızı, sağladığınız kaynaklar, önceki konuşmalarımız ve teknik mimari standartları (kaynak dışı ek bilgilerle) çerçevesinde aşağıda yanıtlıyorum.
A. Dinleme Geçmişi
1. ytmusicapi'nin get_history() endpoint'i ve sınırı:
Kaynaklardaki Durum: ytmusicapi kütüphanesi, dinleme geçmişini ters kronolojik sırayla (en yeniden en eskiye) döndürür
. Kaynaklarda get_history için net bir üst sınır (limit) belirtilmemiştir. Kütüphanenin kendi sayfalama (continuation) mekanizması vardır; limit parametresi verilmezse kütüphane sunucudan veri dönmeyene kadar sayfalamaya devam etmeye çalışır
.
Kaynak dışı teknik bilgi: Gerçekte bu fonksiyon arka planda YouTube Music web istemcisinin kullandığı browse endpoint'ini (genellikle FEmusic_history id'si ile) çağırır. YouTube, izleme geçmişini kendi sunucularında binlerce şarkıya kadar tutar ancak API üzerinden tek seferde çekilebilecek veri miktarı sınırlıdır.
2. Geçmişin Formatı:
Geçmiş verisi Spotify'ın recently-played yapısına benzer şekilde "en son çalınanlar" listesi olarak ters kronolojik sırayla döner
. Tarih bazlı klasörlenmiş/gruplanmış bir yapı doğal olarak gelmez; ancak dönen listedeki her bir dinleme öğesi bir feedbackToken içerir
 ve veriler uygulamanız tarafında işlenirken tarih bazlı gruplanabilir.
3. OAuth Destekleniyor mu, Rosso Hangisini Kullanıyor?
Evet, resmi olarak desteklenmektedir. ytmusicapi kütüphanesi Kasım 2024 itibarıyla Google Cloud Console üzerinden alınan "TVs and Limited Input devices" (TV ve Sınırlı Girişli Cihazlar) OAuth flow'unu desteklemektedir
.
Browser Cookie (headers) vs. OAuth: Kütüphane her iki yöntemi de sunar. Sadece müzik arama ve çalma listesi okuma gibi işlemler için OAuth kullanılabilirken
; şarkı yükleme (upload) gibi bazı işlemler OAuth ile çalışmaz, tarayıcı başlıklarını (browser headers/cookie) kopyalamanızı zorunlu kılar
.
Rosso'nun Durumu: Kodunuzu göremediğim için Rosso'da tam olarak hangisini kurduğunuzu kesin söyleyemem. Ancak projeniz kullanıcıların kendi hesaplarına giriş yapmasını gerektiriyorsa ve cookie çalmak gibi güvensiz/manuel bir işlem yapmıyorsanız, ideal olan kütüphanenin oauth.json tabanlı OAuth mekanizmasını kullanıyor olmanızdır.
B. Playlist
4. ytmusicapi playlist fonksiyonlarının güvenilirliği:
ytmusicapi, eylemlerinizi bir web tarayıcısında yapıyormuşsunuz gibi taklit eden (emulate eden) resmi olmayan bir araçtır ve Google tarafından desteklenmez veya onaylanmaz
.
Arayüzdeki davranışlarla (ekleme, silme, listeleme) eşleşmesi başarılıdır; ancak bu, ters mühendislik ürünü olduğu için Google'ın web arayüzünün (DOM/JSON yapısı) kodlarında yapacağı anlık bir değişiklikte önceden haber verilmeksizin kırılabileceği (kullanılamaz hale gelebileceği) anlamına gelir. Bu her zaman bir risktir.
5. Playlist'lerde zaman damgası (timestamp) var mı?
Evet, dönüyor. Resmi YouTube Data API v3 belgelerine göre, bir playlist öğesi (playlistItem) için snippet.publishedAt özelliği bulunur ve bu, öğenin oynatma listesine eklendiği tarih ve saati (ISO 8601 formatında) temsil eder
.
C. Rate Limit / Ban Riski (Kritik)
6. Rate Limit ve Askıya Alma Riski:
ytmusicapi dökümanlarında "Kesinlikle bir rate limit vardır, ancak normal kullanımda buna takılmamanız gerekir" ifadesi yer alır
. Özellikle "Çalma listesi oluşturma" ve "Uploads" (şarkı yükleme) işlemlerinde limitlerin daha katı olduğu belirtilmiştir
.
Kaynak dışı bilgi: Topluluk standartlarında, gayriresmi API scraping işlemlerinde dakikada 30-60 istekten fazlası genellikle riskli kabul edilir.
7. Bot Tespiti ve Railway Sunucusu Riski:
Kaynak dışı bilgi: Google; User-Agent, çerezlerin (cookies) tazeliği, aynı IP'den gelen anormal istek sıklığı ve veri çekme paterni üzerinden bot trafiğini kolayca tespit eder.
Uygulamanızın Railway gibi bir bulut sunucusundan (datacenter IP'si) toplu istek atması ekstra ve çok büyük bir risk taşır. Veri merkezi IP'leri (AWS, Railway, DigitalOcean vb.) Google tarafından normal ev/mobil kullanıcılarına göre daha katı filtrelerden geçer.
8. Ban Durumunda Kullanıcı Deneyimi:
Kaynak dışı bilgi: Bot tespiti yapıldığında genellikle iki seviyeli ceza olur:
IP Ban: Railway sunucunuzun IP adresi Google tarafından engellenirse 429 veya 403 hatası almaya başlarsınız. Bu durumda uygulamanızdaki tüm kullanıcıların YouTube Music bağlantısı kesilir (uygulama genelinde paylaşılan risk).
Hesap Kısıtlaması: Eğer bir kullanıcının OAuth token'ı veya Cookie'si üzerinden saniyede onlarca istek atılırsa, Google o kullanıcının hesabını şüpheli aktivite nedeniyle geçici olarak askıya alabilir veya doğrulama (Captcha) isteyebilir.
D. Alternatif / Resmi Yol
9. YouTube Data API v3 (Resmi Yol) Mümkün mü? Ne Kazanır/Kaybederiz?
Evet, mümkündür. Resmi YouTube Data API v3 üzerinden oynatma listelerini (playlists), çalma listesi içeriklerini (playlistItems) listeleme, ekleme, güncelleme ve silme işlemleri yapılabilir
. Kullanıcının yüklediği veya beğendiği videolar gibi özel listelere Kanal ID'si üzerinden erişilebilir
.
Kazanımlarımız (Resmi API):
Tamamen yasal ve güvenlidir. Sunucu/IP ban yeme veya hesabı tehlikeye atma riskiniz ortadan kalkar.
Uygulamanız Google Cloud üzerinde günlük 10.000 birimlik (units) resmi kotalara tabi olur
. Bu kotayı doldurduğunuzda yasal olarak kota artırımı talep edebilirsiniz
.
Kaybedeceklerimiz (ytmusicapi'yi bırakırsak):
Dinleme Geçmişi Yok: Resmi Data API v3, kullanıcının izleme/dinleme geçmişine (history) erişim sağlamaz.
Müzik Odaklı Veri Eksikliği: YouTube Data API tüm YouTube platformuna hitap eder; ytmusicapi ise doğrudan "Şarkı Sözleri" (Lyrics)
, "Mod ve Türler" (Moods & Genres)
, "Radio" veya "Shuffle" listeleri
 gibi doğrudan YouTube Music arayüzüne has verileri çekmenizi sağlar. Resmi API'de şarkı sözlerini veya müzik türü (genre) algoritmalarını doğrudan bulamazsınız.
