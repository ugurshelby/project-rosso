# Spotify Veri Yönergesi — Developer & Yönetici Referansı

> **Amaç:** Rosso'nun kullandığı Spotify veri kaynaklarını, seçim kararlarını, içerik yapılarını
> ve her verinin projede hangi göreve bağlandığını tek belgede toplar.
> Hem geliştirici hem yönetici perspektifinden okunabilir.
>
> **Son güncelleme:** 2026-06-28

---

## 1. Veri Kaynakları Genel Bakış

Rosso, Spotify verilerine iki farklı yoldan ulaşır:

| Kaynak | Ne | Nasıl Alınır | Güncellik |
|---|---|---|---|
| **Spotify Web API** | Gerçek zamanlı profil, playlist, son dinlenenler | OAuth 2.0 + token refresh | Anlık / dakika bazlı |
| **GDPR Export (ZIP)** | Tam dinleme geçmişi, kişisel çıkarımlar, teknik loglar | Kullanıcı Spotify'dan talep eder → ZIP indirir → Rosso'ya yükler | Tek seferlik snapshot |

Bu iki kaynak birbirini tamamlar: API gerçek zamanlı, ZIP ise tarihi derinlik sağlar.

---

## 2. Spotify Web API

### Kimlik Doğrulama

Spotify OAuth 2.0 Authorization Code Flow kullanılır.

```
Kullanıcı → Spotify OAuth → authorization_code
→ /api/auth/spotify/callback → access_token + refresh_token
→ Supabase DB (users.spotify_tokens JSONB)
```

**Token yenileme:** `access_token` 1 saat geçerli. Worker ve API route'ları kullanmadan önce `refresh_token` ile otomatik yeniler.

### Kullanılan Endpoint'ler — OKUMA

| Endpoint | Kullanım |
|---|---|
| `GET /v1/me` | Kullanıcı profili (display_name, id) — ⚠ `country`/`product`/`email` **artık dönmez** |
| `GET /v1/me/playlists` | Kullanıcı playlist listesi |
| `GET /v1/playlists/{id}/items` | Playlist şarkıları — ⚠ `/tracks` DEĞİL |
| `GET /v1/artists/{id}` | Sanatçı metadata (ISRC backfill için) |
| `GET /v1/tracks/{id}` | Track metadata + ISRC — ⚠ **tekil**, `?ids=` toplu uç kaldırıldı |
| `GET /v1/me/top/{type}` | En çok dinlenen sanatçı/şarkı (çalışıyor — 2026-08-05 ölçüldü) |
| `GET /v1/me/player/recently-played` | Son çalınanlar (50 kayıt) |
| `GET /v1/me/library/contains?uris=` | Bir şey kütüphanede mi? — ⚠ `/me/tracks/contains` DEĞİL |

### ★ YAZMA İŞLEMLERİ — nasıl yapılır (2026-08-05, canlıda doğrulandı)

> Bu bölüm bir kez pahalıya mal oldu: Şubat 2026'da uçlar değişti, Rosso
> eskilerini çağırmaya devam etti, **beğeni butonu haftalarca sessizce
> çalışmadı** ve dört doğrulama (build/lint/test/type-check) de geçti.
> Ayrıntı: `logs/2026-08-05.md`.

**Altın kural:** Kütüphaneye bir şey **eklemek/çıkarmak** (şarkı beğenisi,
albüm kaydetme, sanatçı takip, playlist follow) artık **tek uçtan** yapılır:
`/v1/me/library`. Tür-özel uçların (`/me/tracks`, `/me/albums`,
`/me/following`, `/playlists/{id}/followers`) **hepsi kaldırıldı → 403.**

| İşlem | Doğru çağrı |
|---|---|
| İşlem | Doğru çağrı | Ölçüldü |
|---|---|---|
| **Şarkı beğen** | `PUT /v1/me/library?uris=spotify:track:{id}` | ✅ 200 |
| **Beğeniyi kaldır** | `DELETE /v1/me/library?uris=spotify:track:{id}` | ✅ 200 |
| **Playlist oluştur** | `POST /v1/me/playlists` · gövde `{name, description?, public}` | ✅ 201 |
| **Playlist'e şarkı ekle** | `POST /v1/playlists/{id}/items` · gövde `{uris:[...]}` | ✅ 201 |
| **Playlist'ten şarkı çıkar** | `DELETE /v1/playlists/{id}/items` · gövde **`{items:[{uri}]}`** | ✅ 200 |
| **Playlist adı/açıklaması** | `PUT /v1/playlists/{id}` · gövde `{name, description}` | ✅ 200 |
| **Playlist içeriğini oku** | `GET /v1/playlists/{id}/items` | ✅ 200 |
| **Playlist sırasını değiştir** | `PUT /v1/playlists/{id}/items` · gövde `{range_start, insert_before, range_length}` | ✅ 200 |
| **Playlist kapağı yükle** | `PUT /v1/playlists/{id}/images` · **ham base64 JPEG gövde**, `Content-Type: image/jpeg` (`ugc-image-upload`) | ✅ **202** |
| **Playlist'i kütüphaneden çıkar** | `DELETE /v1/me/library?uris=spotify:playlist:{id}` | ✅ 200 |

⛔ **Playlist "follow" çağrısı YAPMA.** `POST /me/playlists` listeyi zaten
kütüphaneye ekler (ölçüldü: hemen `contains → [true]`, `/me/playlists`'te
görünüyor). Ayrıca follow denemesi **500** döndürür — zaten üye olana tekrar
üyelik yok. Eski `PUT /playlists/{id}/followers` ise tamamen kaldırıldı (403).

⚠ **Kapak yükleme 202 döner, 200 değil.** Durum kontrolü `in (200, 202)`
olmalı; yalnız `200` bekleyen kod başarılı yüklemeyi hata sayar.

> **Tablo 2026-08-05'te uçtan uca ölçüldü** —
> `scripts/olc-spotify-yetenek-haritasi.mjs` ile tekrar koşulabilir (yazdığını
> geri alır, iz bırakmaz). ✅ = canlıda çalıştığı görüldü.
> §6.1 gereği: **karar anında yeniden ölç**, tablo nereye bakacağını söyler.

### Yanıt alan adları — `tracks` → `items` (ölçüldü)

Playlist yanıtında eski adlar **tamamen gitti**, geriye dönük uyumluluk YOK:

| Alan | Durum |
|---|---|
| `playlist.items` | ✅ VAR |
| `playlist.tracks` | ❌ YOK |
| satırda `.item` | ✅ VAR |
| satırda `.track` | ❌ YOK |

Kod her ikisini de deneyecek şekilde yazılmalı (`item.get("item") or
item.get("track")`) — worker'daki `spotify_playlists.py` bu deseni kullanıyor.
⚠ Playlist **içeriği** yalnız kullanıcının sahibi/katkıcısı olduğu listelerde
döner; başkasının listesinde `items` alanı hiç gelmez (metadata gelir).

⚠ **Üç tuzak — hepsi canlı ölçümle bulundu, hiçbiri belgede açıkça yazmıyor:**

1. **`/me/library` id değil URI alır** — `spotify:track:...`
2. **`/me/library` gövde değil SORGU DİZESİ** — `?uris=a,b`.
   Gövdeyle → `400 Missing required field: uris`
3. **Playlist uçları tam tersi: GÖVDE kullanır.** Üstelik anahtar adları
   metoda göre değişir:

| Çağrı | Gövde anahtarı | Yanlışı |
|---|---|---|
| `POST /playlists/{id}/items` | `{"uris": ["spotify:track:x"]}` | — |
| `DELETE /playlists/{id}/items` | `{"items": [{"uri": "spotify:track:x"}]}` | `{"tracks":...}` → 400 *"No uris provided"* · `{"items":["uri"]}` → 400 *"Invalid base62 id"* |

Ekleme düz URI dizisi, silme ise `{uri}` **nesnesi** ister. Bu asimetri
belgede yok; 2026-08-05'te dört biçim denenerek bulundu.

⚠ **403 sebebini SÖYLEMEZ** — yalnız `{"error":{"status":403,"message":
"Forbidden"}}`. Bir çağrı 403 veriyorsa **önce uç noktanın hâlâ var olduğunu
kontrol et**, izin aramaya sonra geç. (Bu sırayı ters yapmak iki tur kaybettirdi.)

**Gereken izinler:** `user-library-modify` (beğeni/kütüphane yazma) ·
`playlist-modify-private` + `playlist-modify-public` · `ugc-image-upload`.
Yeni izin eklerken OAuth'a `show_dialog=true` şart — yoksa Spotify onay
ekranını atlar ve yeni izin sessizce gelmez.

### Dev Mode Kısıtları (Şubat 2026 sonrası)

Spotify uygulaması **Development Mode**'da (`Client ID: bd2ed9d1...`):

- **5 kullanıcı** sınırı (eskiden 25). Şu an 2/5: Efendim + Ferzan
- App sahibinin **Spotify Premium** olması şart — düşerse uygulama durur
- Toplu metadata uçları (`GET /tracks?ids=`, `/artists?ids=`…) **kaldırıldı**;
  tekil çağrı + 250ms geçit
- `GET /search` limiti **maks 10** (varsayılan 5) — eskiden 50
- `/browse/*`, `/artists/{id}/top-tracks`, `/markets`, `GET /users/{id}` yok
- Playlist içeriği yalnız kullanıcının **sahibi/katkıcısı olduğu** listelerde döner

**Kaybolan alanlar** (kod `undefined` beklemeli): Track/Album `popularity`,
`available_markets` · Artist `followers`, `popularity` · User `country`,
`email`, `product`, `explicit_content`.
✅ `external_ids` (ISRC) Mart 2026'da **geri alındı** — duruyor.

Kaynak: `docs/platform-dev-docs/` → Şubat 2026 Changelog + Migration Guide.
Extended Quota'ya geçilirse bu kısıtların hiçbiri uygulanmaz.

### Ek Araçlar

**Deezer API:** Track ISRC alındıktan sonra genre enrichment için kullanılır.
`GET https://api.deezer.com/track/isrc:{isrc}` → genre bilgisi

**Last.fm API:** Deezer'da bulunamayan track'ler için fallback genre kaynağı.
`artist.getInfo` + `track.getInfo` endpoint'leri

**MusicBrainz:** ISRC → genre eşleştirme için üçüncü katman.

---

## 3. GDPR Export (ZIP) — 3 ZIP Türü

Kullanıcı Spotify hesabından "Verilerimi İndir" talebi açtığında **3 ayrı ZIP** gelir, farklı gecikmelerde:

| ZIP Türü | Spotify'dan Gelme Süresi | İçerik Özeti |
|---|---|---|
| **Extended Streaming History** | ~1 gün | Tam dinleme geçmişi (ts, ms_played, skip, shuffle, reason, platform) — `Streaming_History_Audio_*.json` |
| **Account Data** | ~4-5 gün | Kütüphane, playlist, çıkarımlar, yıllık özet + basit `StreamingHistory_music_*.json` (sadece 4 alan: endTime/artistName/trackName/msPlayed — URI, skip, shuffle **yok**) |
| **Technical Log Information** | ~4-5 gün | Sistem logları + değerli davranış event'leri |

Rosso bunların üçünü de kabul eder, her birini ayrı bir pipeline ile işler. Kullanıcı ZIP'leri aynı drop zone'a atar; worker ZIP içeriğini analiz ederek tipini otomatik tespit eder.

---

## 4. Seçilen Dosyalar ve Görevleri

### 4.1 Streaming History ZIP

| Dosya | Seçildi mi | DB Hedefi | Görev |
|---|---|---|---|
| `StreamingHistory_music_*.json` | ✅ | `play_events` | Tüm dinleme geçmişi — Rosso'nun temel veri kaynağı |
| `StreamingHistory_podcast_*.json` | ⏭️ Atla | — | Rosso müzik odaklı, podcast işlenmez |

### 4.2 Account Data ZIP

| Dosya | Seçildi mi | DB Hedefi | Görev |
|---|---|---|---|
| `Inferences.json` | ✅ | `user_export_signals` | Spotify'ın müzik genre etiketleri → "Spotify vs Rosso" karşılaştırması, identity kelimeleri. **233 etiket:** 19 müzik (`Interest\|Music\|*`), 37 diğer ilgi, 53 üçüncü taraf (`3P_Custom_*`: Capital One, Sonos vb.), 124 diğer. Yalnızca `Interest\|Music\|*` prefix'li etiketler alınır; `3P_` prefix'liler filtrelenir. |
| `YourLibrary.json` | ✅ | `liked_songs_events` + `user_export_signals` | Aktif beğeni listesi, "beğenip dinlememiş" analizi |
| `Playlist1.json` | ✅ | `playlists` + `playlist_tracks` | Tüm playlist'ler + şarkıları (ekleme tarihi dahil) |
| `Wrapped2025.json` | ✅ | `user_export_signals` | Yıllık recap bootstrap: ruh hali dağılımı, toplam süre, streak |
| `YourSoundCapsule.json` | ✅ | `user_export_signals` | Haftalık kapsüller, "Türkiye ortalaması" karşılaştırması, FIRST_TO_DISCOVER |
| `StreamingHistory_music_*.json` | ✅ | `play_events` | Ek dönem varsa streaming history ile birleşir |
| `Follow.json` | ⏭️ Atla | — | Spotify kullanıcı takip listesi (sosyal bağlantılar) — Rosso bu özelliği işlemiyor. Not: sanatçı takibi değil, 5 kullanıcı takip kaydı içerir; `YourLibrary.json`'daki `artists` bu exportta boş geldi. |
| `Identifiers.json` | 🔒 Hard-discard | — | E-posta — kimlik verisi, parse edilmez |
| `Identity.json` | 🔒 Hard-discard | — | Kimlik |
| `UserAttributes.json` | 🔒 Hard-discard | — | Doğum tarihi, Facebook UID |
| `AdsIdentitySecondPartyIdentifiers.json` | 🔒 Hard-discard | — | Reklam profil ID'leri |
| `SearchQueries.json` | ⏭️ Atla | — | Ham arama logu — KVKK gereği bireysel log saklanmaz |
| `AgentGateway.json`, `Marquee.json`, `Payments.json`, `S4XProfile.json` | ⏭️ Atla | — | Destek/reklam/ödeme logları |

### 4.3 Technical Log ZIP

| Dosya | Seçildi mi | DB Hedefi | Görev |
|---|---|---|---|
| `AddedToCollection.json` | ✅ | `liked_songs_events` | Kronolojik beğeni geçmişi (like event'leri) |
| `RemovedFromCollection.json` | ✅ | `liked_songs_events` | Beğeni geri çekme event'leri |
| `AddedToPlaylist.json` | ✅ | `playlist_track_events` | 1.801 kayıt. Alan adları: `{message_playlist_uri, message_item_uri, message_item_uri_kind, message_client_platform, timestamp_utc}`. Platform değeri: `"None"` string veya platform adı. |
| `AddToPlaylist.json` | ✅ | `playlist_track_events` | 166 kayıt. **Farklı format:** `{message_item_uris (liste), message_playlist_uri, message_new_playlist, cihaz context alanları}`. Parser'da ayrı ele alınmalı. |
| `PlaylistCreated.json` | ✅ | `playlists.created_at` | Playlist oluşturma tarihleri |
| `DaylistGenerated.json` | ✅ | `user_export_signals` | Günlük mood/genre/zaman etiketleri (chronotype çapraz doğrulama) |
| `OnRepeatContents.json` | ✅ | `user_export_signals` | On Repeat içeriği (evergreen kalibrasyon) |
| `ShuffleSequenceEvent*.json` | ✅ | `user_export_signals` | Shuffle davranışı analizi |
| `CarDetectionEvent.json` | ✅ | `car_sessions` | Araçta dinleme süresi (recap kartı: "X saat araçta müzik"). **Önemli:** `message_is_car_connected` alanı Python **bool** (`True`/`False`) — string `'True'` değil. Worker'da `== True` ile karşılaştır. |
| `HomeSectionResponse.json` | ✅ | `user_export_signals` | Spotify'ın bu kullanıcıya sunduğu kategori başlıkları (genre algoritması sinyali) |
| `DeviceIdentifier.json` | 🔒 Hard-discard | — | Google Advertising ID, Android ID |
| Diğer ~160 dosya | ⏭️ Atla | — | Sistem telemetrisi: cache, audio, auth, Bluetooth, OAuth, push, DRM |

---

## 5. DB Tablo Yapısı — Export Verisi

### Mevcut Tablolar (Export ile Kullanılanlar)

```
play_events          → Streaming History şarkı olayları
playlists            → Playlist metadata (created_at alanı PlaylistCreated.json'dan gelir)
playlist_tracks      → Playlist şarkı listesi
export_jobs          → Her ZIP yükleme iş kaydı (status, pipeline_step, tip)
```

### Yeni Tablolar (Account Data + Technical Log için)

```sql
-- Aktif beğeni event geçmişi
-- AddedToCollection + RemovedFromCollection → net aktif liked songs
liked_songs_events (
  id              UUID PRIMARY KEY,
  user_id         UUID REFERENCES users(id),
  spotify_uri     TEXT NOT NULL,          -- spotify:track:{id}
  event_type      TEXT NOT NULL,          -- 'liked' | 'unliked'
  occurred_at     TIMESTAMPTZ NOT NULL,
  import_job_id   UUID REFERENCES export_jobs(id)
)
-- Not: "aktif liked songs" = liked - unliked (event replay). Ham geçmiş saklanır,
-- görünümde net aktif liste hesaplanır.

-- Playlist'e şarkı ekleme event'leri
playlist_track_events (
  id              UUID PRIMARY KEY,
  user_id         UUID REFERENCES users(id),
  track_uri       TEXT NOT NULL,
  playlist_uri    TEXT NOT NULL,
  added_at        TIMESTAMPTZ NOT NULL,
  platform        TEXT,                   -- 'android' | 'desktop' | 'web'
  import_job_id   UUID REFERENCES export_jobs(id)
)

-- Araçta dinleme seansları
car_sessions (
  id               UUID PRIMARY KEY,
  user_id          UUID REFERENCES users(id),
  connected_at     TIMESTAMPTZ NOT NULL,
  disconnected_at  TIMESTAMPTZ,
  duration_seconds INTEGER,               -- hesaplanmış: disconnect - connect
  import_job_id    UUID REFERENCES export_jobs(id)
)

-- Export kaynaklı tüm sinyal verileri (esnek JSONB yapısı)
user_export_signals (
  id              UUID PRIMARY KEY,
  user_id         UUID REFERENCES users(id),
  signal_source   TEXT NOT NULL,
  -- 'wrapped_2025' | 'sound_capsule' | 'inferences' | 'daylist_aggregate'
  -- | 'on_repeat' | 'shuffle_behavior' | 'home_section_categories'
  signal_data     JSONB NOT NULL,
  imported_at     TIMESTAMPTZ DEFAULT NOW(),
  export_job_id   UUID REFERENCES export_jobs(id)
)
-- Aynı signal_source için yeni import eskiyi override eder (upsert on user_id+signal_source)
```

### export_jobs Tablosu Genişlemesi

```sql
-- Mevcut tabloya eklenmesi gereken alanlar:
ALTER TABLE export_jobs ADD COLUMN export_type TEXT;
-- 'streaming_history' | 'account_data' | 'technical_log'
-- Worker ZIP içeriğini analiz edip bu alanı otomatik doldurur.
```

---

## 6. Worker Pipeline — Akıllı ZIP Tespiti (Yol C)

Kullanıcı herhangi bir ZIP atar. Worker ZIP içindeki dosya isimlerini tarayarak tipi otomatik tespit eder.

### Tespit Mantığı

```python
def detect_zip_type(zip_namelist: list[str]) -> str:
    basenames = {n.rsplit("/", 1)[-1] for n in zip_namelist}

    # Extended Streaming History sinyali: Streaming_History_Audio_YYYY*.json
    # NOT: Account Data ZIP'inde de StreamingHistory_music_*.json var — bu sinyali KULLANMA!
    if any(b.startswith("Streaming_History_Audio") for b in basenames):
        return "extended_streaming_history"

    # Account Data sinyali: Inferences.json veya YourLibrary.json veya Wrapped2025.json
    # NOT: Account Data'da StreamingHistory_music_*.json bulunabilir ama bu yine account_data'dır.
    account_signals = {"Inferences.json", "YourLibrary.json", "Wrapped2025.json",
                       "Playlist1.json", "YourSoundCapsule.json"}
    if basenames & account_signals:
        return "account_data"

    # Technical Log sinyali: AddedToCollection.json veya DaylistGenerated.json
    techlog_signals = {"AddedToCollection.json", "DaylistGenerated.json",
                       "CarDetectionEvent.json", "ShuffleSequenceEvent.json"}
    if basenames & techlog_signals:
        return "technical_log"

    return "unknown"
```

### Whitelist — Her Zip Tipi İçin İşlenecek Dosyalar

```
extended_streaming_history → Streaming_History_Audio_*.json
                             Streaming_History_Video_*.json → ⏭️ ATLA (Rosso müzik odaklı)
                             (içerik sinyali doğrulaması: ts + ms_played alanı var mı)

account_data       → Inferences.json, YourLibrary.json, Playlist1.json,
                     Wrapped2025.json, YourSoundCapsule.json,
                     StreamingHistory_music_*.json (varsa)
                     Hard-discard: Identifiers.json, Identity.json,
                                   UserAttributes.json, AdsIdentitySecondPartyIdentifiers.json

technical_log      → AddedToCollection.json, RemovedFromCollection.json,
                     AddedToPlaylist.json, AddToPlaylist.json,
                     PlaylistCreated.json, DaylistGenerated.json,
                     OnRepeatContents.json, ShuffleSequenceEvent*.json,
                     CarDetectionEvent.json, HomeSectionResponse.json
                     Hard-discard: DeviceIdentifier.json
```

**Kural:** Whitelist dışındaki her dosya sessizce atlanır, log'a "skipped: {filename}" yazılır.

### Pipeline Adımları

```
ZIP Upload (Supabase Storage)
    ↓
pgmq mesajı → Worker alır
    ↓
detect_zip_type() → export_type belirlenir, export_jobs güncellenir
    ↓
Tip bazlı parser seçilir:
  streaming_history → process_streaming_export()   [mevcut]
  account_data      → process_account_data()        [yeni]
  technical_log     → process_technical_log()       [yeni]
    ↓
Hard-discard güvenlik kapısı (içerik okunmadan silinir)
    ↓
Whitelist dosyaları parse edilir → DB'ye yazılır
    ↓
export_jobs: status=completed, pipeline_step=done
    ↓
(streaming_history için) isrc_backfill kuyruğa alınır
```

---

## 7. KVKK / GDPR Uyumluluk Notları

1. **Hard-discard:** `Identifiers.json`, `UserAttributes.json`, `DeviceIdentifier.json`, `AdsIdentitySecondPartyIdentifiers.json` — içerik parse edilmeden silinir, log'a yalnızca "discarded: {filename}" yazılır.
2. **Arama geçmişi:** `SearchQueries.json` bireysel log olarak saklanmaz. Aggregate analiz yapılacaksa yalnızca toplu metrikler (toplam arama sayısı) yazılır.
3. **İşlenen ZIP silinir:** Her pipeline sonunda ZIP, Supabase Storage'dan kaldırılır — ham kişisel veri tutulmaz.
4. **`Inferences.json` reklam etiketleri:** Yalnızca müzik kategorileri kullanılır; demografik/davranışsal reklam etiketleri (öğrenci, araba kullanıcısı vb.) filtrelenir.
5. **Kullanıcı bilgilendirmesi:** Import UI'da hangi verilerin işlendiği, hangilerinin atıldığı özet olarak gösterilir.

---

## 8. Veri Kalitesi ve Sınırlamalar

| Kısıt | Etki | Geçici Çözüm |
|---|---|---|
| `StreamingHistory` yalnızca son ~1 yıl | Eski dinleme verisi yok | Kullanıcı birden fazla ZIP yükleyebilir (farklı dönemler) |
| `Wrapped2025.json` URI'ları obfuscate | Sanatçı ISRC eşleşmesi gerekiyor | Spotify API `/artists/{id}` çağrısı |
| `CarDetectionEvent` zaman çözünürlüğü | Kısa seans tespiti yanlış olabilir | Min 60s seans eşiği uygula |
| Dev Mode limiti (25 kullanıcı) | API kullanımı kısıtlı | Extended Access başvurusu (ilk 10 gerçek kullanıcı) |
| Technical Log ~4-5 gün gecikmeli | Import sonrası özellikler kilide alınır | UI'da bekleme bildirimi + özellik kilidi sistemi |
