# Veri Tazeliği + Bug Temizliği — Spec

> Tarih: 2026-07-10 · Durum: **KARARLAR ALINDI — uygulama onayı bekliyor**
> Kaynak: Ferzan canlı doğrulaması + 15 saatlik Railway logu + hafıza taraması + kod okuma
>
> **Efendim'in kararları (2026-07-10):**
> 1. FAZ 2 mimarisi → **worker'a korumalı `POST /internal/refresh` endpoint'i** (mantık tek yerde)
> 2. Uygulama sırası → **Faz 1 → Faz 3 → Faz 2 → Faz 4**
> 3. FAZ 5 (cipher KDF) → **ayrı güvenlik oturumu**; bu spec'te dokunulmaz

---

## 0. Neden bu spec?

Ferzan'ın hesabını doğrularken tek bir yapılandırma hatası aradık, **bir yığın
sessiz hata** bulduk. Ortak deseni şu:

> **Sistem hata verdiğinde bize "başarılı" diyor.**

- `spotify_recently_played` → "success, 2 kullanıcı" der, Ferzan'a 0 satır yazmıştı (403 yutuldu)
- `playlist_refresh` → "success, 0 playlist" der, aslında hiçbir şey senkronlanmıyordu
- `last_recently_played_sync_at` → her tur **geriye** yazılıyor, kimse fark etmedi
- `export` → 182 kez "recovery" der, ortada iş yok

Bunlara ek olarak Efendim'in canlı gözlemi:
> *"2 dk önce şarkı dinledim, Rosso'da son dinlediğim şarkı yerine eskiler çıkıyor."*

Sebep: cron **saatte bir** çalışıyor (log kanıtı: 23:01, 00:02, 01:00, 02:00…).
Kullanıcı bunu bilmiyor; ürün bozuk görünüyor.

---

## 1. Bulgular Envanteri

### 🔴 P0 — Veri kaybı / sistem kırık

| # | Bulgu | Kanıt | Dosya |
|---|---|---|---|
| **B1** | `playlist_refresh` cron'u **403'te tamamen çöküyor**. Kullanıcının *takip ettiği* (sahibi olmadığı) playlist'in şarkıları Dev Mode'da okunamaz → `raise_for_status()` → tüm cron ölür, **kimse için** playlist senkronlanmaz. | Railway deployment durumu = **CRASHED** (`47aeb626…`, 12:34). Panelde *"Last run failed"*. Log 13:54+13:55 `403`. Uğur'un 103 playlist'inin son senkronu **9 Tem 00:03**. | [playlist_refresh_runner.py:67](../../worker/app/pipeline/playlist_refresh_runner.py#L67) |
| **B2** | `last_recently_played_sync_at` **geriye yazılıyor**. Spotify en-yeniden-en-eskiye döner; kod döngünün *son* öğesini (= en eski) damga yapar. Sonuç: her tur `after` parametresi eski tarih → aynı ~45 kayıt tekrar tekrar çekilip upsert ediliyor. | Canlı API testi: `items[0]=12:57`, `items[-1]=07:56`. DB'de Uğur damgası **9 Tem**, en yeni olayı **10 Tem 13:43**. | [recently_played_runner.py:102](../../worker/app/pipeline/recently_played_runner.py#L102) |
| **B3** | Spotify **403 sessizce yutuluyor**. `fetch_recently_played` yalnız 401/429'u tanır; 403 dahil her şey `break` → **boş liste** döner. Çağıran taraf "bu kullanıcı yeni şey dinlememiş" sanır. Kalıcı yapılandırma hatası, geçici veri yokluğu gibi görünür. | Ferzan 12:53–13:20 arası hiç veri almadı, cron "success" dedi. `curl` ile `403 "user is not registered"` doğrulandı. | [spotify_recently_played.py:54](../../worker/app/services/spotify_recently_played.py#L54) |
| **B4** | Yarış durumunda **dinleme kaybı**. İki kullanıcı aynı yeni şarkıyı aynı anda dinlerse `tracks` INSERT'i unique-çakışır, kod `None` döner → o `play_event` **hiç yazılmaz**. | Yerel cron koşusunda 2 uyarı; iki şarkı da aslında tabloda vardı. | [recently_played_runner.py:149](../../worker/app/pipeline/recently_played_runner.py#L149) |

### 🟠 P1 — Ürün eksik / yanlış davranıyor

| # | Bulgu | Detay |
|---|---|---|
| **B5** | **Anlık tazelik yok.** `spotify_recently_played` saatte bir, `playlist_refresh` 12 saatte bir. Kullanıcı siteyi açtığında en kötü 60 dk eski veri görüyor. Yeni üye (Ferzan) playlist'lerinin gelmesi için cron saatini bekliyor — ve bunu bilmiyor. | Efendim'in doğrudan şikâyeti. Log: recently_played 16 koşu / 15 saat. |
| **B6** | **Sahiplik filtresi yok.** Cron, kullanıcının *takip ettiği* playlist'leri de onun kütüphanesi sanıyor. Ferzan'ın 16 listesinin **15'i başkasının** (çoğu Uğur'un). Doğruluk sorunu + B1'in tetikleyicisi. | `owner.id != user.spotify_id` kontrolü hiç yapılmıyor. |
| **B7** | **`taste_refresh` Railway'de YOK.** Kod (`worker/app/cron/taste_refresh.py`) ve testleri (`test_taste_runner.py`) var, ama Railway'de servisi yok ve **hiçbir yerden çağrılmıyor** → yetim kod. Bu yüzden Ferzan'ın (ve Uğur'un) zevk profili / tür vektörü / şarkı ağırlıkları **boş**. Veri topluyoruz ama işlemiyoruz. | Railway MCP `list_services` → 10 servis, `taste_refresh` yok. `grep` → çağıran yok. |
| **B7b** | `recap_refresh` + `auto_playlist` **kurulu ve sağlıklı** (start komutları doğru, deploy SUCCESS) ama **aylık** oldukları için henüz koşmamışlar ("Next in 3 weeks"). `pipeline_runs`'ta kayıt olmaması **normal**. → Aksiyon gerekmez, ilk koşuşta doğrulanacak. | Railway MCP `get_service_config` + panel ekranı. |
| **B8** | **`/me/player/recently-played` ISRC vermiyor.** Kod `item["isrc"]` okumaya çalışır, alan hiç gelmez (`external_ids` yok). Kırılma yok ama o satır hiçbir zaman çalışmıyor — ölü kod + yanlış beklenti. | Canlı API testi: `external_ids=None` (5/5 şarkıda). |

### 🔴 P0 — İkinci tur tarama (2026-07-10 akşam, geçmiş+API araştırması)

| # | Bulgu | Kanıt | Dosya |
|---|---|---|---|
| **B13** | **`auto_playlist` cron'u Spotify'ın KALDIRDIĞI uç noktayı kullanıyor.** `POST /users/{id}/playlists` Şubat 2026'da kaldırıldı → `POST /me/playlists` ile değiştirildi. Cron aylık olduğu için **henüz patlamadı**; ayın 1'inde sessizce başarısız olacaktı. TypeScript tarafı ([engine.ts:131](../../src/lib/migration/engine.ts#L131)) 2026-07-09'da düzeltilmiş — **Python tarafı unutulmuş.** | Canlı test: eski uç → **HTTP 403**. [Spotify migration guide](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide) | [auto_playlist_generator.py:112](../../worker/app/jobs/auto_playlist_generator.py#L112) |
| **B14** | **`system_logs` doğduğundan beri ÖLÜ.** `logger.py` `user_id/operation/platform/error_code/severity/…` yazıyor; tabloda yalnız **`level/message/context`** var. Her insert şema hatası verir, `except` yutar, bir uyarı loglanıp geçilir. Tabloda **0 satır**. | `insert into system_logs(user_id,…)` → `ERROR 42703: column "user_id" does not exist`. `select count(*)` → **0**. Railway log: *"system_logger: DB yazma başarısız"*. | [logger.py:37](../../worker/app/services/logger.py#L37) |
| **B15** | **Gözlemlenebilirlik yanılsaması.** `pipeline_runs`'ta **5994 koşu, sadece 6 hata**. Ama biliyoruz ki playlist cron'u günlerdir çöküyor, Ferzan'a hiç veri yazılmadı, damgalar geriye gidiyor. Sebep: cron **çöktüğünde** `record_run`'a hiç ulaşamıyor → DB'ye "error" yazılmaz. Ayrıca hiçbir **alarm/uyarı kanalı yok** (Sentry, e-posta, webhook — hiçbiri). Bir şey bozulursa **kimse haberdar olmaz.** | `select count(*) … where outcome='error'` → 6/5994. `grep -rli "sentry\|slack\|webhook"` → yok. | — |

### 🟠 P1 — İkinci tur

| # | Bulgu | Detay |
|---|---|---|
| **B16** | **Spotify Dev Mode kuralları 2026'da sertleşti ve BİZİ ETKİLİYOR.** (a) Client ID başına **5 kullanıcı** (eski bilgi "25" yanlış). (b) **Premium hesap zorunlu.** (c) Geliştirici başına **tek Dev Mode Client ID**. (d) 9 Mart 2026'dan beri **mevcut** entegrasyonlara da uygulanıyor. → Rosso şu an 2/5 kullanıcı. Beta'ya 3 kişi daha alınabilir, sonrası **duvar**. |
| **B17** | **Test kullanıcısı eklemenin API'si YOK.** Spotify allowlist yalnız Dashboard'dan, elle yönetiliyor. → "Admin panelinden link ile ekleme" **teknik olarak mümkün değil.** Yapılabilecek: kayıt akışını *yönetmek* (aşağıda §7). ✅ FAZ 6 (2026-07-11): ekleme elle kaldı, ama kör arama bitti — panel kimin hangi e-postayla ekleneceğini gösteriyor ve sonucu doğruluyor. |
| **B18** | **`/me/player/recently-played` Dev Mode'da kalıcı mı belirsiz.** Şubat 2026 değişikliğinde "desteklenen uçlar daraltıldı"; mevcut entegrasyonlar için uç kısıtı **ertelendi** ama iptal edilmedi. Rosso'nun temel veri damarı bu uç. **Risk izlenmeli.** |
| **B19** | **Sessiz-yutma deseni sistemik.** Worker'da `except … : pass/continue/return None` **7 nokta / 5 dosya**. İkisi (recently_played, playlist_refresh) zaten bug ürettiği kanıtlandı. Kalanlar: `zip_detect.py` (2), `ytmusic.py`, `ytmusic_official.py`. TS'de `.catch(() => …)` **19 nokta**. |
| **B20** | **Düzeltme oranı %41.** 447 commit'in **184'ü** fix/bug. En çok düzeltilen dosyalar hep **dış API sınırında**: `genre_runner` (7), `ytmusic` (4+4), `technical_log_parser` (4), `engine.ts` (3). → Kırılganlık dış API varsayımlarında yoğunlaşıyor; savunma oraya yapılmalı. |

### 🟡 P2 — Gürültü / teknik borç

| # | Bulgu | Detay |
|---|---|---|
| **B9** | `export` cron'u **her turda** `recovery: stale processing → queued` logluyor — UPDATE 0 satır etkilese bile. 15 saatte **182 yanlış "recovery"**. Gerçek bir kurtarma olduğunda ayırt edemeyiz. | [export.py:29](../../worker/app/cron/export.py#L29) koşulsuz `logger.info`. |
| **B10** | `api/playlists/[id]/tracks/route.test.ts` içinde **19 `any` lint hatası**. Projede `any` yasak (project rules). | `npx eslint src` → 19 error, hepsi tek dosyada. |
| **B11** | YT Music: `get_history` ve `get_all_playlist_tracks` **HTTP 400** veriyor; `ytmusic_history`/`ytmusic_liked` "success, events=0" diyor. Ayrıca `YT Music token refresh başarısız: user=08850f96…`. | Railway log 02:01, 03:03, 04:03. Sessiz başarısızlık deseni (B3 ile aynı). |
| **B12** | `system_logger: DB yazma başarısız, devam ediliyor` (2 kez). Sistem logları DB'ye düşmüyor. | Railway log 02:01, 04:03. |

### 🔵 Hafızadan çıkan, unutulmuş açık maddeler

| # | Madde | Durum |
|---|---|---|
| **M1** | **`cipher-kdf-gizli-tuzak`** — TS↔Python token şifreleme anahtar-türetme uyumsuzluğu. **Şu an çalışıyor** (anahtar 44 karakter, base64). Ama biri anahtarı güvenlik için `openssl rand -hex 32` ile **64-hex**'e yükseltirse → Python farklı bayt üretir → tüm token'lar çözülemez → `except: return ciphertext` sessiz fallback → **tüm platform senkronları sessizce 401**. Bu bir saatli bomba. Not: bu memory **MEMORY.md indeksinde bile yok** ve `[[fable5-guvenlik-uygulama-durumu]]` diye var olmayan bir dosyaya link veriyor. | Teşhis edildi, **çözülmedi** |
| **M2** | `rls_auto_enable` hook'u yeni `SECURITY DEFINER` fonksiyonlara otomatik `anon` GRANT veriyor. Savunma yalnız fonksiyon içi IDOR guard'da. `search_my_tracks` için canlı test ettim: guard tutuyor (`anon` → `forbidden`). Ama **guard yazmayı unutan bir fonksiyon açığa çıkar**. | Bilinen, sistemik |
| **M3** | Admin / kullanıcı paneli ayrımı — istendi (2026-06-30), başlanmadı. | Açık |
| **M4** | SMTP: Gmail → Resend geçişi (FAZ E.1). | Açık |
| **M5** | Landing page redesign taslağı hazır, uygulanmadı. | Açık |
| **M6** | Fikirler: ISRC-Deezer kesin arama · proaktif genre zenginleştirme · playlist genre önerisi · platform görsel sistemi. | Fikir |

---

## 2. Anlık Tazelik — Tasarım Kararı

Efendim'in sorusu: *"Ferzan siteye girdiği anda cron'ları tetikleyebilir miyiz?"*

**Cevap: evet, ve worker'a dokunmadan.** İki gerçeği keşfettim:

1. Next.js sunucusu Spotify'ı **zaten doğrudan çağırıyor** (`/api/images/track/[id]` → `api.spotify.com`). Token çözme, yenileme, hepsi `src/lib/services/token-refresh.ts`'te mevcut.
2. Worker'da FastAPI **zaten ayakta** (`worker/app/health.py`, `routers/ytmusic_router.py`).

Yani "kullanıcı geldi, verisini tazele" işini **Next.js içinde** yapabiliriz. Worker cron'ları
sessiz güvenlik ağı olarak kalır (kullanıcı hiç girmese de veri akar).

### Tetikleme kuralı

| Olay | Ne tazelenir | Nasıl |
|---|---|---|
| Kullanıcı `/dashboard` veya `/taste` açar | recently-played | Arka planda, sayfayı **bloklamadan** |
| Kullanıcı Spotify'ı **yeni bağlar** | recently-played + playlist'ler | Bağlantı callback'inde, **hemen** |
| Kullanıcı `/playlists` açar | playlist'ler | Arka planda |

### Gereksinimler (kötüye kullanımı önlemek için)

- **Debounce:** son tazeleme < 2 dk ise atla (DB'deki `last_*_sync_at` damgasına bakarak — B2 düzeldikten sonra bu damga güvenilir olur).
- **Bloklamaz:** sayfa anında açılır; veri gelince `router.refresh()`.
- **Rate limit:** kullanıcı başına dakikada 1 tetik.
- Spotify Dev Mode'da 5 kullanıcı sınırı olduğundan kota riski yok.

---

## 3. Fazlar

### FAZ 1 — Kanamayı durdur (P0 bug'lar) · ~yarım gün

**1.1 — `playlist_refresh` 403 dayanıklılığı + sahiplik filtresi** (B1 + B6)
- `fetch_user_playlists`'e `owner.id` alanı eklenir.
- Runner, kullanıcının Spotify ID'sini `/v1/me`'den bir kez alır; **yalnız `owner.id == me.id`** olan playlist'leri işler.
- `fetch_playlist_items` 403/404 alırsa → o playlist **atlanır**, cron devam eder. Cron asla tek bir playlist yüzünden ölmez.
- Sonuç: Ferzan'ın *"araba"* listesi gelir; Uğur'un 103 listesi tekrar güncellenmeye başlar.

**1.2 — `last_recently_played_sync_at` sıralama düzeltmesi** (B2)
- `latest_played_at = item["played_at"]` → **`max()`** ile en yeni damga.
- Sonuç: her tur yalnız *yeni* şarkılar çekilir. Boşa API çağrısı ve upsert biter.
- Not: mevcut damgalar geride (Uğur 9 Tem, Ferzan 6 Tem) — düzeltmeden sonra bir kez fazladan çekip kendini toparlar.

**1.3 — 403'ü sessizce yutma** (B3)
- `fetch_recently_played`: 403 → yeni `SpotifyForbiddenError`.
- Runner bunu yakalar; `is_active=false` **yapmaz** (token sağlam, sorun izin) — bunun yerine yeni bir kolon/alan ile *"Spotify hesabın uygulamaya kayıtlı değil"* durumu işaretlenir ve kullanıcıya gösterilir.
- Bilinmeyen HTTP kodları da artık `stats`'a yansır, "success" demez.

**1.4 — INSERT çakışmasında dinleme kaybı** (B4)
- `_resolve_or_create_track`: INSERT çakışırsa `find_by_spotify_id` ile **tekrar oku**, id'yi döndür. `None` dönme.
- Aynı düzeltme `playlist_refresh_runner._resolve_or_create_track` için de geçerli.

**1.5 — `auto_playlist` kaldırılmış Spotify ucunu kullanıyor** (B13) ⚠ *saatli bomba*
- `POST /users/{id}/playlists` → **`POST /me/playlists`** (canlı test: eski uç **403**).
- TS tarafı 2026-07-09'da düzeltilmişti; Python unutulmuştu. **Aynı hatayı iki dilde ayrı ayrı düzeltmek zorunda kalmamak için** ortak bir "Spotify uç noktaları" sabiti/notu bırak.
- Cron aylık; ayın 1'ine kadar fark edilmezdi.

**Doğrulama:** cron'ları elle koştur → Ferzan'ın playlist'i gelir, damgalar ileri gider,
`events` sayısı sıfıra yaklaşır (yeni şarkı yoksa), `auto_playlist` gerçek bir liste oluşturur.

---

### FAZ 2 — Anlık tazelik · ~1 gün · ✅ BACKEND BİTTİ (2026-07-11), 2.3 UI Cursor'da

**2.1 — Worker'da korumalı tazeleme ucu** ✅ *karar: worker endpoint'i* — **UYGULANDI**
- `app/routers/internal_router.py`: `POST /internal/refresh`, health app'e bağlandı.
- Güvenlik: `require_worker_secret` (ytmusic_router ile aynı hmac deseni), X-Worker-Secret.
- Runner'lar `user_id=` opsiyonel parametre aldı — mantık KOPYALANMADI, aynı fonksiyon
  hem cron (user_id yok) hem anlık tetik (user_id var) için çalışır. B2/B3/S1 otomatik geçerli.
- Debounce: recently-played < 2 dk ise `{skipped, reason:'debounce'}`.
- 5 router testi + izolasyon: `.env.local`'in gerçek WORKER_SHARED_SECRET'ı testlere
  sızıyordu (B14 guard'ının kardeşi) → reload-sonrası env düzeltmesiyle çözüldü.

**2.2 — Tetikleme noktaları** ✅ **UYGULANDI** (hepsi `void triggerUserRefresh` — fire-and-forget)
- `/dashboard`, `/taste` → recently_played · `/playlists` → playlists
- Spotify OAuth callback (`api/spotify/callback`) → **both, hemen** (Ferzan senaryosu).
- Sarmalayıcı: `src/lib/sync/trigger-refresh.ts` (server-only, timeout 8sn, tüm hata yutulur).

**2.3 — Kullanıcıya görünürlük** → **Cursor'a devredildi** (UI işi, sınır dışı bende).
- Görev: ~~cursor-faz2-tazelik-gostergesi-gorevi.md~~ (YAPILDI: `src/components/dashboard/freshness-bar.tsx` canlı; görev dosyası 2026-07-12'de silindi).
- 403 mesajı (B3 ürün karşılığı) FAZ 6'ya bağlı (spotify_access_denied alanı).

> ⚠ Deploy sonrası doğrulanacak: WORKER_URL + WORKER_SHARED_SECRET Vercel env'de
> tanımlı olmalı (worker'a erişim + 401 koruması için). Railway'de zaten var.

**2.1 (orijinal metin) — Worker'da korumalı tazeleme ucu** ✅ *karar: worker endpoint'i*
- Hedef: **Health (Web Servisi)** — Railway'de zaten *Online*, FastAPI, public domain'i var.
  Yeni servis/altyapı gerekmez.
- `POST /internal/refresh` eklenir.
  Gövde: `{ user_id, kind: "recently_played" | "playlists" | "both" }`
- **Yetki:** `WORKER_SHARED_SECRET` başlığı zorunlu; yoksa 401. Public'e açılmaz.
- Mevcut `recently_played_runner` / `playlist_refresh_runner` fonksiyonları **tek kullanıcı için**
  çağrılabilir hâle getirilir (bugün hepsini tarıyorlar). Mantık kopyalanmaz.
- Debounce burada uygulanır: `last_*_sync_at` < 2 dk ise **iş yapmadan** `{skipped: true}` döner.
- Next.js tarafı ince bir sarmalayıcı: `src/lib/sync/trigger-refresh.ts`.

> Ön koşul: worker servisinin Next.js'ten ağ üzerinden çağrılabilir olması
> (Railway'de dahili URL veya public domain + secret). Uygulama sırasında doğrulanacak.

**2.2 — Tetikleme noktaları**
- `/dashboard`, `/taste` → recently-played (arka plan)
- `/playlists` → playlist'ler (arka plan)
- Spotify OAuth callback → **ikisi de, hemen** (yeni üye deneyimi)

**2.3 — Kullanıcıya görünürlük**
- "Son güncelleme: 2 dakika önce" + manuel **Yenile** düğmesi.
- Tazeleme sürerken ince bir ilerleme göstergesi (sayfa bloklanmaz).
- Spotify 403 durumunda net mesaj: *"Spotify hesabın bu uygulamaya kayıtlı değil"* (B3'ün ürün karşılığı).

---

### FAZ 3 — Eksik cron + YT Music · ~yarım gün · *(Efendim'in kararı: Faz 1'den hemen sonra)*

**3.1 — `taste_refresh` Railway'e kurulur** (B7)
- Yeni cron servisi: `python -m app.cron.taste_refresh`.
- Sıklık önerisi: **günlük** (zevk profili yavaş değişir; saatlik gereksiz).
- ✅ `pipeline_runs.run_type` CHECK kısıtı `taste_refresh`'i **zaten kabul ediyor** (canlıda doğrulandı) → engel yok.
- Kurulunca Ferzan'ın ve Uğur'un zevk profili / tür vektörü / ağırlıkları dolar → `/taste` çalışır.

**3.2 — `recap_refresh` + `auto_playlist` doğrulaması** (B7b)
- Kurulular ve sağlıklılar, sadece aylık oldukları için henüz koşmadılar. **Kod değişikliği yok.**
- Elle bir kez tetikleyip `pipeline_runs`'a yazdıklarını doğrula (CHECK kısıtı testi de olur).

**3.3 — YT Music sessiz başarısızlığı** (B11)
- `get_history` → HTTP 400, `get_all_playlist_tracks` → HTTP 400, `YT Music token refresh başarısız`.
- Cron yine de "success, events=0" diyor → B3'ün YT Music'teki ikizi.

---

### FAZ 3.5 — Gözlemlenebilirlik: "sessiz çökme" çağını bitir · ~1 gün 🆕

> Efendim'in isteği: *"Hataları kolay tespit edilebilir, kayıtlı ve nokta atışı
> düzeltmelerle sistemi ayakta tutmak."*
>
> **Bugünkü gerçek:** 5994 koşuda 6 hata kaydı. `system_logs` boş. Alarm yok.
> Bir şey bozulduğunda **kimse haberdar olmuyor** — Ferzan'ın 25 dakikası, playlist
> cron'unun 1 günü, `system_logs`'un doğuşundan beri süren ölümü bunun kanıtı.

**3.5.1 — `system_logs` şema uyumsuzluğunu düzelt** (B14) ✅ **BİTTİ (2026-07-11)**
- Karar (Efendim onayı): **şema koda uyduruldu** — migration `0061_system_logs_rebirth.sql`:
  `level/message/context` düştü; `user_id/operation/platform/error_code/error_message/
  severity/related_id/metadata` geldi + created_at ve error/critical indexleri.
- İki dildeki yazar (`logger.py` + `observability/logger.ts`) **değişmeden** çalışır oldu.
- **Canlı yaz/oku testi yapıldı:** `b14_selftest` satırı yazıldı ve SELECT ile okundu —
  tablo doğuşundan beri İLK satırını aldı.
- Ek: `log_event`'e pytest guard'ı — testler `.env.local` yüklediği için guard olmasa
  runner testleri PRODUCTION'a log basardı (mock'lu birim testleri çalışmaya devam eder).
- Ek: S1/S2/B11 arıza noktaları `system_logs`'a bağlandı (`token_refresh_failed`,
  `spotify_403_forbidden`, `playlist_http_403/404` error_code'larıyla, user_id'li).

**3.5.2 — Cron çökmesi de kaydedilsin** (B15) ✅ **DOĞRULANDI — ZATEN UYGULANMIŞ (2026-07-11)**
- Tarama: 10 cron'un 10'unda da `try/except → record_run(outcome='error')` var.
- Canlı kanıt: playlist_refresh'in 403 çökmeleri `pipeline_runs`'a **yazılmış**
  (3 error kaydı, sonuncusu 10 Tem). Spec'in korkusu yanlıştı.
- Gerçek hastalık farklıydı: çökmeler kaydediliyordu ama **arızalar success olarak
  maskeleniyordu** (B3/B11/S1-S3 — hepsi düzeltildi). 5994 koşu / 6 hata bu yüzdendi.
- Kalan bilinçli sınır: `get_client()` try dışında — DB'ye hiç ulaşılamıyorsa kayıt da
  yazılamaz; bu durumda tek iz Railway stdout'u. Kabul edildi (DB'siz DB'ye yazılamaz).

**3.5.3 — Sessiz-yutma noktalarını sınıflandır** (B19)
7 Python + 19 TS noktasının her biri için karar ver:
- **Beklenen/zararsız** → yorumla gerekçelendir, `logger.debug`.
- **Zararlı** → yut**ma**; `logger.error` + `system_logs` + `record_run(outcome='partial')`.

**B19 taze tarama (2026-07-11 gece, Fable 5 sinsilik avı) — bulgu tablosu:**

| # | Yer | Sinsilik | Sınıf | Durum |
|---|-----|----------|-------|-------|
| **S1** | `recently_played_runner` | 403'lü + token'sız kullanıcı sessizce atlanıyor, outcome hep `success` (B11'in Spotify ikizi — FAZ 1 düzeltmemiz outcome'a yansıtmayı unutmuş) | ZARARLI | ✅ düzeltildi (2026-07-11) |
| **S2** | `playlist_refresh_runner` | Atlanan playlist (403/404) + token'sız kullanıcı + `/me` hatası sayılmıyor, outcome hep `success` | ZARARLI | ✅ düzeltildi (2026-07-11) |
| **S3** | `nightly_sync` | Kural hataları `sync_runs`'a yazılıyor (iyi) ama job outcome koşulsuz `success` → `pipeline_runs` yalan söylüyor | ZARARLI | ✅ düzeltildi (2026-07-11) |
| **S4** | `src/lib/analytics/engine.ts` (6×), `identity.ts`, `taste-profile.ts` | `catch → return []` — sorgu patlarsa dashboard "hiç dinlemen yok" gösteriyor; hata hiçbir yere yazılmıyor | ZARARLI | ✅ log eklendi (2026-07-11); system_logs entegrasyonu FAZ 3.5.1 sonrası |
| **S5** | `src/lib/platform-auth.ts` | Token refresh `!res.ok → null` — 400 (revoke) ile 500 (geçici) ayrılamıyor; çağıran nedenini bilemiyor | ORTA | log eklendi; tam ayrım FAZ 6 (403 akışı) ile birlikte |
| **S6** | `genre_runner` | outcome hep `success` ama lookup_failed/pending kendi durum makinesi zaten track-bazlı kayıtlı | BEKLENEN | dokunma — durum DB'de izlenebilir |
| **S7** | `src/lib/migration/engine.ts` (3×) | `catch → fuzzy fallback` — bilinçli eşleştirme stratejisi, yorumu var | BEKLENEN | dokunma |
| **S8** | `export_runner:179` | Yan-veri ZIP'inin normal bitişi | MASUM | dokunma |

**Kural (yeni, project rules'ye eklenecek):**
> Bir `except`/`catch` bloğu ya **hatayı yükseltir**, ya **kaydeder**.
> Sessizce yutan blok, yanındaki yorumla *neden zararsız olduğunu* açıklamak zorundadır.

**3.5.4 — Basit alarm kanalı**
- `pipeline_runs`'a `outcome='error'` düşerse → e-posta/webhook (Resend zaten planda, M4).
- Alternatif düşük maliyetli: admin panelinde **kırmızı rozet** + son 24 saatin hata özeti.
- Minimum: **haftada bir sağlık raporu** (hangi cron kaç kez, kaç hata).

**3.5.5 — Dış API sözleşme testleri** (B20'ye yanıt)
447 commit'in %41'i düzeltme; en çok düzeltilen dosyalar **hep dış API sınırında**.
- Spotify/YT Music uçları için **haftalık smoke test**: her uç hâlâ 200 dönüyor mu?
- Bu, B13'ü (kaldırılmış uç) aylar önce yakalardı.

---

### FAZ 4 — Gürültü + borç · ~yarım gün ✅ BİTTİ (2026-07-11)

- [x] **B9**: `export` recovery logu artık yalnız **fiilen satır güncellendiyse** yazılıyor
  (`len(res.data)`), ve kaç iş kurtarıldığını söylüyor. Eskiden koşulsuzdu → 15 saatte
  182 yanıltıcı "recovery". PostgREST'in etkilenmeyen UPDATE'te `data: []` döndürdüğü
  canlıda doğrulandı (varsayıma dayanmıyor).
- [x] **B8**: recently-played ISRC beklentisi **canlıda yeniden doğrulandı** (2026-07-11:
  5/5 şarkıda `external_ids = None`). Dal KALDIRILMADI, gerçek yorumla açıklandı: alan
  gelirse bedavaya doğru çalışır (yazma zaten `.is_("isrc","null")` korumalı), kaldırmak
  Spotify alanı geri getirdiğinde sessiz veri kaybı olurdu. ISRC'nin gerçek kaynağı ZIP
  export + genre zenginleştirmesi.
- [x] **B12**: **Kök neden bulundu — hata yutuluyordu.** `logger.py`'nin `except`'i yalnız
  "DB yazma başarısız" diyordu; nedeni asla öğrenemiyorduk (log sisteminin kendisi B19
  sinsilik desenini taşıyordu). Artık exception tipi/mesajı + hangi operasyon olduğu
  loglanıyor (`exc_info=True`). Yazma hatasının kendisi **B14 ile zaten çözülmüş**:
  canlı yazma testi başarılı, `system_logs` artık dolu. Şema uyumu da denetlendi
  (`related_id` = `text`, playlist ID'si string geçiyor — uyumlu).
- [x] **B10**: 19 `any` **tamamen temizlendi → lint 0 error.** Yardımcı fonksiyonlara
  çıkarıldı (`makeRequest`/`mockSupabase`/`sentBody`…), üç kez kopyalanmış mock kurulumu
  da kalktı. Test davranışı değişmedi (5/5 geçiyor).

**Doğrulama:** lint **19 error → 0** ✓ · type-check ✓ · vitest 241/241 ✓ · pytest 450/450 ✓

---

### FAZ 6 — Spotify kullanıcı kabulü · ~yarım gün ✅ BİTTİ (2026-07-11)

Detaylar §4.5'te. Özet:
- [x] **6.1** Spotify e-postası + user_id `platform_connections`'a yazılır (bağlantı anında).
  `user-read-email` izni eklendi (`connect/route.ts`); `fetchSpotifyIdentity()` → `/v1/me`.
- [x] **6.2** `spotify_allowlist_requests` tablosu (migration **0063**) + admin panelinde
  kabul kuyruğu (kopyala düğmesi + Dashboard bağlantısı + "Eklendi"/"Reddet").
- [x] **6.3** 403 alan kullanıcıya dürüst mesaj (boş sayfa değil) — hem bağlantı anında
  banner (`info` tonu, kırmızı alarm değil), hem sayfaya her gelişte kalıcı durum notu.
- [x] **6.4** Admin panelinde kapasite göstergesi (**2/5 dolu**); dolu iken "Eklendi"
  düğmesi kilitli + API 409 döner (panelde yalancı "eklendi" bırakmasın).

**Doğrulama halkası (spec'te yoktu, eklendi):** admin "Eklendi" der ama Spotify hâlâ
403 veriyorsa panel yalan söylerdi. `worker/app/services/spotify_allowlist.py::mark_access`
gözlenen gerçeği yazar: senkron başarılı → `active`, 403 → `pending`. `rejected` kararı
ezilmez. Böylece paneldeki durum Spotify'ın kendi cevabına dayanır.

**Geriye dönük dolgu:** Uğur + Ferzan bu tablo yokken bağlanmıştı; kuyrukta izleri
olmadığı için panel "0/5" yalanını söylerdi. Kanıta dayalı dolduruldu (aktif bağlantı +
son 14 günde Spotify `play_events` → 403 yemiyorlar) → **2/5**. `spotify_email`'leri
null; o bağlantılarda `user-read-email` izni yoktu, yeniden bağlanınca dolar.

**Güvenlik:** `get_spotify_capacity` SECURITY DEFINER'dı ve REST'te anon+authenticated'a
açıktı (linter 0028/0029). Veri sızdırmıyordu ama EXECUTE geri alındı, yalnız
service_role'da.

⚠ Spotify allowlist'e ekleme **elle kalır** — API yok (B17). Otomatikleşen: kimin,
hangi e-postayla ekleneceğinin **bilinmesi** ve sonucun **doğrulanması**.

⚠ `/v1/me`'nin kendisi de 403 verebilir (allowlist dışı kullanıcıda) → e-posta
öğrenilemez. Yutulmuyor: panelde "öğrenilemedi (403)" yazar, admin Rosso e-postasından
ulaşır.

---

### FAZ 5 — Saatli bomba ✅ BİTTİ (2026-07-11)

**M1 — token cipher KDF birleştirmesi.**

**Önce durum tespiti (kod okundu, hafızaya güvenilmedi):** spec'in korktuğu iki felaket
senaryosu **zaten kapatılmıştı** — Python sessiz fallback'i `raise`'e çevrilmiş, 64-char
anahtar iki tarafta da açıkça reddediliyordu. Kalan gerçek sorun daha incelikliydi:

> İki taraf aynı sonucu **TESADÜFEN** üretiyordu, aynı kuralı paylaştıkları için değil.
> TS ilk 32 **karakter** (UTF-8) alıyordu, Python ilk 32 **bayt** + sıfır dolgusu.
> Anahtar saf ASCII olduğu için örtüşüyorlardı. Türkçe karakter girse TS 37 bayt üretip
> AES'i patlatırdı, Python 32'ye keserdi (kanıtlandı). Ayrıca `key_override` yolu 64-char
> guard'ını **atlıyordu**. Ve **her iki taraf da token YAZIYOR** (TS OAuth'ta, Python
> yenilemede) → uyumsuzluk çift yönlü bozardı.

- [x] **Tek KDF: `SHA-256(raw)` → 32 bayt.** İki dilde matematiksel olarak aynı.
      Yan fayda: anahtarın uzunluğu/alfabesi artık **önemsiz** → 64-hex tuzağı KÖKTEN
      kalktı, guard'lara gerek kalmadı (testler artık 64-char'ın *çalıştığını* doğruluyor).
- [x] **Çift-okuma geçişi** (Efendim'in seçimi): yazma HER ZAMAN yeni KDF ile; okuma önce
      yeni, olmazsa legacy. Token'lar her yenilenmede **kendiliğinden göç eder**, kesinti YOK.
      Legacy dal, tüm token'lar göç ettikten sonra silinecek (bkz. aşağıdaki takip maddesi).
- [x] Python sessiz fallback'i zaten kalkmıştı; korundu (yeni+legacy ikisi de patlarsa raise).

**Doğrulama (kanıt, iddia değil):**
- Çapraz uyum canlı anahtarla: TS şifreledi → **Python çözdü** ✓ · Python şifreledi →
  **TS çözdü** ✓ (anahtar materyali hiçbir çıktıya sızdırılmadı).
- **Üretimdeki 6 gerçek token'ın 6'sı da yeni kodla çözüldü** (3 bağlantı × access+refresh).
  Çift-okuma çalışıyor → kimse platform bağlantısını kaybetmeyecek.
- pytest **453/453** ✓ · vitest **251/251** ✓ · type-check ✓ · lint 0 error ✓
- Yeni testler tesadüfü **sözleşmeye** çevirdi: KDF'yi bozan biri artık teste takılır.

**Takip (gelecek oturum):** tüm token'lar yenilendikten sonra (Spotify ~1 saat, YT ~1 saat
ömürlü → birkaç cron turu yeter) legacy okuma dalı `token-cipher.ts` ve `token_cipher.py`'den
silinebilir. Acil değil; legacy dal yalnız yeni KDF başarısız olursa deneniyor.

---

### FAZ 7 — Playlist öneri motoru · ✅ BİTTİ (2026-07-11) · *(Figma Spotify Kit esinli)*

- [x] **7.1** RPC `get_playlist_recommendations(p_user_id, p_playlist_id, p_limit)`
  (migration **0064**, canlı). `SECURITY DEFINER` + IDOR guard + sahiplik kontrolü.
  Canlı güvenlik testi (JWT taklidiyle): kendi verisi → 6 öneri; başkasının `user_id`'si
  → **0**; başkası benim playlist'ime bakıyor → **0**. `anon`'dan EXECUTE geri alındı.
- [x] **7.2** Kaynak: kullanıcının **zaten dinlediği** ama listede olmayan şarkılar.
  Boş dönerse UI bölümü **hiç render edilmez** (`return null`) — uydurma öneri yok.
- [x] **7.3** UI: `PlaylistRecommendations` bento (1/2/3 sütun responsive, `min-width:0`
  ile yatay taşma yok), playlist detayına bağlandı. 6 test.
- [x] **7.4** Cron değil, senkron RPC — `pipeline_runs` gerektirmiyor. ✓

**Skorlama (canlıda türetildi, kör yazılmadı):**
`skor = Σ(IDF ağırlıklı tür yakınlığı) × ln(1 + çalma sayısı)`, **sanatçı başına 1 şarkı**.

İlk denemede iki kusur canlı veriyle görüldü ve düzeltildi:
1. **Ham tür ağırlığı işe yaramıyordu** — adayların hepsinde tür skoru aynı (0.761) çıkıyordu,
   çünkü `alternatif+pop+rock` herkeste vardı. Skor fiilen "en çok dinlediğin şarkı"ya
   çökmüştü. **IDF** eklendi: kullanıcının her şeyinde geçen "pop" az bilgi taşır, nadir
   "indie rock" çok. Artık tür skorları ayrışıyor (94–120).
2. **Sanatçı tekrarı** — 6 kartın 4'ü aynı sanatçıydı (Dolu Kadehi Ters Tut). Sanatçı
   başına en iyi 1 şarkı kuralı eklendi.

**Neden "zaten dinlediği" şarkılar:** elimizde audio-feature yok, Dev Mode'da "benzer
sanatçı" ucu kısıtlı. Uydurma öneri yerine kanıtlı zemin. Kapak görseli de yok
(`tracks`'ta şarkı görseli tutulmuyor) → placeholder görsel yerine tipografi merkezli kart.

**Doğrulama:** type-check ✓ · lint 0 error ✓ · build ✓ · vitest **247/247** ✓
· canlı IDOR testi ✓ · öneri kalitesi gözle doğrulandı (8 farklı sanatçı, tematik tutarlı).

---

### FAZ 7 — (özgün spec metni)

**B21 — "Benzer playlist / sevebileceğin şarkılar" bento bölümü.** Spotify'ın Album/
Playlist ekranındaki "You might also like" grid'inin Rosso karşılığı. Görsel referans:
`docs/design/references/figma-spotify-kit/album-ekrani.png`. Bu **backend işi** —
playlist detayının altına, playlist'in tür/DNA profiline göre **kullanıcının zaten
sevdiği** şarkıları/playlist'leri öneren bento kartlar.

> Bu, uzun süredir bekleyen [[playlist-genre-oneri-ozelligi]] fikrinin (2026-07-02)
> hayata geçmesi. Spotify'ın yerleşimi fikri doğruladı.

- **7.1** Öneri RPC'si: `get_playlist_recommendations(p_user_id, p_playlist_id, p_limit)`
  — `SECURITY DEFINER` + IDOR guard (p_user_id ≠ auth.uid() ve service_role değilse
  `forbidden`). Playlist'in tür vektörünü (mevcut genre DNA altyapısı, bkz.
  [[genre-deezer-lastfm]]) kullanıcının `play_events`/`tracks` havuzuyla eşleştirir;
  playlist'te **zaten olan** şarkıları hariç tutar.
- **7.2** Kaynak seçimi: önce "kullanıcının sevdiği ama bu listede olmayan benzer tür"
  şarkılar; yeterli değilse kullanıcının **diğer playlist'lerinden** tür-yakını olanlar.
  Boş dönerse bölüm **hiç render edilmez** (uydurma öneri yok — dürüstlük ilkesi).
- **7.3** UI: `[id]/page.tsx`'e RPC çağrısı + `PlaylistRecommendations` bento bileşeni
  (2-3'lü grid, `album-ekrani.png` düzeni, Rosso token'larıyla). Bu bölümün UI'ı
  **Cursor'da değil burada** yapılır — çünkü veriye bağlı.
- **7.4** `pipeline_runs` gerektirmez (senkron RPC, cron değil).

⚠ Sıra: FAZ 1–6 bittikten **sonra**. Öneri kalitesi genre DNA kataloğunun dolu olmasına
bağlı (%96 dolu, yeterli). Playlist detayının **görünüm** işleri (hero/liste/aksiyon
şeridi) paralel olarak Cursor'da ilerliyor — bkz.
~~cursor-playlist-detay-gorevi.md~~ (YAPILDI: `src/app/(dashboard)/playlists/[id]/` canlı; görev dosyası 2026-07-12'de silindi).

---

## 4. Kapsam dışı (bu spec'te yok)

Admin/user panel ayrımı (M3) · SMTP→Resend (M4) · Landing redesign (M5) ·
Fikirler: ISRC-Deezer, proaktif genre, platform görselleri (M6).
*(Not: playlist genre önerisi artık kapsam dışı DEĞİL → FAZ 7'ye alındı.)*

---

## 4.5 Yeni Kullanıcı Kabulü — Efendim'in sorusuna cevap

> *"Yeni kullanıcıları elle mi eklemem lazım? Admin panelinden bir link üzerinden eklenemez mi?"*

**Kısa cevap: Spotify tarafını elle eklemek ZORUNDASIN. API yok.**
Ama etrafındaki her şey otomatikleştirilebilir — ve otomatikleştirilmeli.

### Değişmez kısıt (B16, B17)
- Allowlist yalnız **Dashboard → Settings → User Management**'tan, elle.
- **5 kullanıcı** tavanı (şu an 2 dolu: Uğur + Ferzan).
- Kullanıcının **Premium** hesabı olmalı.
- Eklenen e-posta, kişinin **Spotify hesabının** e-postası olmalı (Rosso kaydıyla aynı olmayabilir!
  Ferzan örneği: Rosso'ya `slowandreverbaby@`, Spotify'da başka).

### Otomatikleştirilebilir kısım (FAZ 6 — yeni)

**6.1 — Kayıt akışına "Spotify e-postası" alanı**
Kullanıcı Spotify'ı bağladığı an, `GET /v1/me` ile **Spotify user id**'sini zaten alıyoruz.
`email` alanı `user-read-email` izniyle gelir. Bunu `platform_connections`'a yaz.
→ Artık kimin hangi e-postayla ekleneceği **tahmine kalmaz**.

**6.2 — Admin panelinde "Bekleyen Erişim" listesi**
Yeni tablo: `spotify_allowlist_requests(user_id, spotify_email, spotify_user_id, status, requested_at, approved_at)`
- Kullanıcı Spotify'ı bağlar → 403 alırsa **otomatik kayıt** oluşur (`status='pending'`).
- Admin paneli bu listeyi gösterir: e-posta + **kopyala düğmesi** + Dashboard'a doğrudan bağlantı.
- Admin Dashboard'a ekler → panelde "Eklendi" işaretler → `status='approved'`.
- Sistem bir sonraki tazelemede doğrular; başarılıysa `status='active'`.

> Yani: **elle ekleme kalıyor, ama kör arama bitiyor.** Admin tam olarak hangi e-postayı
> ekleyeceğini görüyor, tek tıkla kopyalıyor, sonucu sistem doğruluyor.

**6.3 — Kullanıcıya dürüst mesaj** (B3'ün ürün karşılığı)
403 alan kullanıcı boş sayfa görmez. Görür:
> *"Spotify hesabın henüz Rosso'ya kayıtlı değil. Şu an sınırlı beta'dayız —
> isteğini aldık, onaylanınca haber vereceğiz."*

**6.4 — Kapasite göstergesi**
Admin panelinde: **"Spotify erişimi: 2/5 dolu"**. 5'e ulaşınca kayıt akışı
yeni Spotify bağlantısını **kibarca reddeder** (kullanıcıyı 403 duvarına göndermez).

---

## 5. Uygulama Sırası (karar verildi)

```
FAZ 1    (P0 bug'lar + B13)     ~yarım gün   ← kanamayı durdur
   ↓
FAZ 3    (taste cron + YT)      ~yarım gün   ← /taste çalışır hale gelir
   ↓
FAZ 3.5  (gözlemlenebilirlik)   ~1 gün   🆕  ← bir daha kör kalmayalım
   ↓
FAZ 2    (anlık tazelik)        ~1 gün       ← Efendim'in asıl isteği
   ↓
FAZ 6    (kullanıcı kabulü)     ~yarım gün 🆕 ← Spotify allowlist akışı
   ↓
FAZ 4    (gürültü + borç)       ~yarım gün
   ↓
FAZ 7    (playlist öneri motoru) ~1 gün   🆕  ← Figma esinli, veriye bağlı ürün fazı
   ↓
FAZ 5    (cipher KDF)           AYRI OTURUM  ← bu spec'te YOK
```

**Neden bu sıra:**
- Faz 2'nin debounce'u `last_*_sync_at` damgasına dayanıyor; o damga B2 yüzünden bozuk
  → **Faz 1 olmadan Faz 2 yanlış çalışır.**
- Faz 3 ucuz ve `/taste` sayfasını hemen ayağa kaldırıyor.
- **Faz 3.5 öne alındı:** sonraki fazları kör uçmadan yapmak için. Bugünkü tüm
  bulgular "sessizce başarısız olduk, kimse görmedi"den doğdu. Önce görme yeteneği.
- Faz 6, Faz 3.5'in `system_logs`'una yaslanıyor (403 → otomatik istek kaydı).

## 5.5 Paralel iş: Cursor (UI/metin)

Bu backend çalışması sürerken Cursor **yalnız UI/metin** katmanında çalışır.
Sınırlar ve promptlar: [`2026-07-10-cursor-ui-metin-kalitesi-spec.md`](./2026-07-10-cursor-ui-metin-kalitesi-spec.md)

Çakışma kuralı: Cursor `worker/`, `supabase/`, `src/lib/`, `src/app/api/` dosyalarına
**dokunmaz**. Claude `src/components/` ve sayfa metinlerine dokunmaz.

## 6. Railway durumu (MCP ile doğrulandı, 2026-07-10)

| Servis | Durum | Not |
|---|---|---|
| Health (Web Servisi) | 🟢 Online | **Faz 2'nin hedefi** — public domain var |
| Playlist Tazeleme Cron | 🔴 **CRASHED** | B1 — 403 çöküşü |
| Spotify recently-played | 🟢 success | ama B2 + B3 içeriyor (sessiz) |
| Export / Enrichment | 🟢 success | B9 log gürültüsü |
| Recap Refresh | 🟢 Ready | aylık — henüz koşmadı, **normal** |
| Auto Playlist | 🟢 Ready | aylık — henüz koşmadı, **normal** |
| Nightly Sync | 🟢 success | |
| YT Music History / Beğenilen | 🟡 "success" ama HTTP 400 | B11 |
| **taste_refresh** | ⛔ **SERVİS YOK** | B7 — kod var, çağıran yok |
