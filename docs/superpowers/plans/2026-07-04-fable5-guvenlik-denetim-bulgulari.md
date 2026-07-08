# Fable 5 Güvenlik Denetimi — Bulgular (2026-07-04)

> Denetçi: Fable 5. Protokol: `2026-07-04-fable5-guvenlik-denetimi-protokol.md`
> Format: her bulgu ayrı `##` bloğu, kritik/yüksek üstte.
> Küçük düzeltme yetkisi kullanıldıysa bulguda **Durum: düzeltildi** + ne değiştiği yazılır.

**DURUM: birinci tam tur BİTTİ (2026-07-04). Toplam 18 bulgu + 3 doğrulanan-güvenli not.**

---

## GÜNCELLEME (2026-07-07) — kalan bulgular düzeltildi

Efendim onayıyla kalan açık bulgular risk sırasıyla ele alındı. Canlı DB advisor +
kod ile her biri yeniden doğrulandı.

**✅ DÜZELTİLDİ (bu turda, kod + test):**
- **#1+#8 Cipher (kritik):** Anahtar 44-char (canlı teyit) → cipher zaten çalışıyordu,
  bug "gizli tuzak". KDF'ye DOKUNULMADI (Efendim kararı: sıfır token riski). TS+Python'a
  64-hex anahtar guard'ı (`KeyMismatchError` / net Error) + Python sessiz `return
  ciphertext` fallback'i kaldırıldı → anahtar varken çözme başarısızsa RAISE eder
  (sessiz 401 kök nedeni bitti). Yalnız anahtar YOKSA dev passthrough. worker 410/410.
- **#3 Zip-bomb:** `zip_detect.guard_zip_bomb` (açılmış-boyut 2GB + oran 100x),
  `export_runner`'da parse öncesi reddet + temizle. 4 TDD test.
- **#2 CSP nonce → GERİ ALINDI (2026-07-08):** nonce-tabanlı CSP denendi ama Next.js 16
  kendi hydration inline-script'lerine nonce uygulanamadı → CSP 16 script'i blokladı,
  hydration hiç çalışmadı, tüm client component'ler (Motion/hero) `opacity:0`'da dondu
  (landing hero boş kaldı — Chrome DevTools ile teşhis edildi). `script-src 'unsafe-inline'`
  eski çalışan haline döndürüldü. Nonce'lu CSP AYRI kapsamlı iş olarak ertelendi (Next 16 +
  styled-components + Motion üçlüsü için nonce entegrasyonu araştırılmalı). HÂLÂ AÇIK bulgu.
- **#4 (kısmi):** YT history `errors` sayacı + `partial`/`error` ayrımı (yanlış-success
  giderildi). #4.2 recap ms_played=0 dışlaması → Efendim: ŞİMDİLİK DOKUNMA.
- **#7 RLS niyeti:** migration 0041 (tablo yorumları, davranış değişmedi).
- **#11 rate-limit** sweep; **#12 decrypt** IV/tag doğrulaması.

**✅ ZATEN ÇÖZÜLMÜŞ (denetimden sonra, doğrulandı):**
- **#9 avatar magic-byte:** `image-validate.ts` (sniffImageType + validateAvatar) aktif.
- **#0027 rls_auto_enable:** canlı teyit — anon/auth EXECUTE=false.

**⏰ EFENDİM'E KALAN (kod değil):**
- **#5 leaked-password:** Supabase Dashboard → Auth → Password Security toggle'ı.

Tarama sırası (plan):
1. [x] `src/lib/security/` + `src/lib/crypto/token-cipher.ts`
2. [x] `src/lib/auth/` + `src/lib/admin/auth.ts` + `src/lib/supabase/`
3. [x] `src/app/api/**` route'ları (kritik/yüksek riskli olanlar okundu)
4. [x] `src/lib/migration/engine.ts` + `src/lib/services/yt-music/` (bilinen kırılgan alan)
5. [x] `next.config.ts` CSP
6. [x] `worker/app/routers/` + config (kimliksiz erişim — KRİTİK bulgu)
7. [x] `worker/app/parser/` (ZIP güvenliği — zip-bomb bulgusu)
8. [x] `worker/app/services/` + sync/pipeline (soft-failure — 2 bulgu)
9. [x] `supabase/migrations/` RLS + `rls_auto_enable` anon açığı (canlı advisor + fonksiyon gövdesi doğrulandı)

### Fable 5'in uyguladığı küçük düzeltmeler (yetki dahilinde, hepsi type-check + test geçti)
1. **[YÜKSEK]** Admin PIN kalıcı-kilit bug'ı — `src/lib/admin/auth.ts` (+ test)
2. **[YÜKSEK]** Login rate-limit baypası (kimliksiz `success` sıfırlama) — `src/app/api/auth/login-guard/route.ts`
3. **[ORTA]** JPEG avatar silinemiyordu — `src/app/api/profile/avatar/route.ts`
4. **[DÜŞÜK]** Admin verify 500→401 (JSON catch) — `src/app/api/admin/verify/route.ts`
5. **[ORTA]** Ready-fix migration yazıldı (UYGULANMADI): `supabase/migrations/0027_revoke_rls_auto_enable_exec.sql`

### Sonnet/Efendim'in yapacakları (öncelik sırası)
- **KRİTİK**: Worker `/yt/*` shared-secret auth (kapsamlı) + `YT_WORKER_URL` public mı teyit.
- **KRİTİK**: TS↔Python cipher anahtar-türetme birleştirme (KDF) + `TOKEN_ENCRYPTION_KEY` uzunluğu 64 mü teyit + stored-token migration.
- **YÜKSEK**: `apply_yt_diff` envelope-unwrap (`success` gövde kontrolü).
- **ORTA**: 0027 migration'ı uygula; zip-bomb decompressed-boyut guard; CSP nonce; history sync outcome + ms_played recap kararı.
- **DÜŞÜK**: leaked-password protection toggle; pg_trgm şema; RLS-no-policy niyet yorumu; avatar magic-byte; cipher KDF (TS); rate-limit map temizliği; decrypt IV/tag doğrulaması.

---

<!-- BULGULAR: kritik/yüksek üstte, düşük altta -->

## [ÖNCELİK: orta] CSP `script-src 'unsafe-inline'` XSS savunmasını zayıflatıyor (gerekçe yalnız style-src'yi kapsıyor)

- **Dosya**: `next.config.ts:13`
- **Ne buldum**: Production CSP'sinde `script-src 'self' 'unsafe-inline'`. Dosya yorumu bunu "styled-components + Tailwind inline stil" ile gerekçelendiriyor — ama o gerekçe yalnızca `style-src 'unsafe-inline'` (satır 14) için geçerli. Inline STİL, inline SCRIPT'i gerektirmez.
- **Neden sorun**: `script-src 'unsafe-inline'`, CSP'nin en önemli XSS korumasını fiilen devre dışı bırakır — herhangi bir yansıtılan/enjekte edilen inline `<script>` çalışır. Reverse-engineering/XSS yüzeyini büyütür. Next.js App Router hydration için inline script kullandığından tamamen kaldırmak nonce altyapısı gerektirir; ama mevcut haliyle koruma zayıf.
- **Önerilen çözüm**: Nonce-tabanlı CSP (middleware'de per-request nonce üret, `script-src 'self' 'nonce-...'`, `'unsafe-inline'` kaldır). Orta boyutlu değişiklik (middleware + Next config) → spec-only. En azından yorum düzeltilmeli: script-src gerekçesi Next hydration'dır, styled-components değil.
- **Durum**: doğrulandı

## [NOT: doğrulanan güvenli noktalar — devam]

- **Güvenlik header'ları (`next.config.ts`)**: HSTS (prod), `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, `object-src 'none'`, `Referrer-Policy`, `Permissions-Policy` mevcut; `productionBrowserSourceMaps: false` (RE caydırıcı). İyi.
- **settings/automations/sync-rule route'ları**: Hepsi `user.id` ile scoped, Zod doğrulamalı, `sync-rule` sahiplik kontrolü yapıyor. IDOR yok.

## [ÖNCELİK: yüksek] Sync `apply_yt_diff` worker gövdesindeki `success: false`'u yok sayıyor → yanlış "eklendi" sayımı — DÜZELTİLDİ

- **Dosya**: `worker/app/sync/strategy.py` (apply_yt_diff); router `worker/app/routers/ytmusic_router.py:86-95`
- **Ne buldum**: `apply_yt_diff` yalnızca `r.status_code == 200` kontrol edip `result.added`/`result.removed` artırıyordu. Ama `/yt/playlists/add-items` ve `/remove-items` endpoint'leri **her zaman HTTP 200** döndürüyor; gerçek sonuç gövdede `{"success": true|false}` olarak geliyor. Kod gövdeyi hiç okumuyordu.
- **Neden sorun (UI etkisi)**: Worker "başarısız" (`success: false`) dese bile HTTP 200 olduğu için sync, track'leri "eklendi/çıkarıldı" sayardı. `sync_runs`'a yanlış `added/removed` yazılır; kullanıcı **ayarlar > otomasyon** kartında ("Son çalışmalar" satırı, `sync-rules-list.tsx`) "success +N" görür ama YT Music playlist'i değişmemiştir. Yanıltıcı UI.
- **Yapılan düzeltme (Fable 5)**: `_yt_op_ok(resp)` helper'ı eklendi — `status_code == 200 AND body.success is True` değilse başarısız sayılır ve `result.errors` artar + uyarı loglanır. add ve remove bloklarının ikisi de bu kontrolü kullanıyor. `_safe_body` ile başarısız yanıt gövdesi güvenli loglanıyor.
- **Testler**: `test_sync_strategy.py`'ye `TestYtStrategy` (3 test): success:true→added, success:false→error+added artmaz (regresyon guard), remove success:false→removed artmaz. Worker suite 393/393 geçti.
- **Durum**: **düzeltildi (kod)**

## [ÖNCELİK: orta] YT Music history sync tüm bağlantılar patlasa bile "success" dönüyor + yazılan event'ler recap'ten dışlanıyor

- **Dosya**: `worker/app/pipeline/ytmusic_history_runner.py:82-86, 95-107`
- **Ne buldum (2 sorun)**:
  1. **Yanlış success**: Her bağlantının `fetch_history_via_worker` çağrısı `except: continue` ile yutuluyor; döngü sonunda koşulsuz `{"outcome": "success", "events_written": N}` dönüyor. Worker down / tüm token'lar bozuksa `events_written=0` ama outcome="success" — "kullanıcının yeni geçmişi yok" durumundan ayırt edilemez, cron sağlıklı görünür.
  2. **Analytics dışlaması**: Yazılan play_events `ms_played: 0` ile geliyor (YT Music history süre vermiyor). Ama TÜM recap RPC'leri `AND ms_played >= 5000` filtresi uyguluyor (`0008_analytics_rpcs.sql`). Yani YT Music history event'leri DB'ye yazılıyor ama recap/top-tracks/summary'de HİÇ sayılmıyor. Bilinçli mi (yalnız "son çalınanlar" gösterimi için) yoksa bug mı belirsiz.
- **Neden sorun**: (1) gerçek arıza sağlıklı raporlanıyor → sessiz veri kaybı fark edilmez. (2) Kullanıcı YT Music dinlemelerinin recap'e yansımadığını görebilir; ürün beklentisiyle çelişebilir.
- **Önerilen çözüm**: (1) `errors` sayacı tut; hepsi patladıysa `outcome: "error"`/"partial" dön. (2) Ürün kararı: history event'leri recap'e girecekse ya `ms_played` filtresi bu source için gevşetilmeli ya da bu event'ler ayrı ele alınmalı. **Ürün kararı gerektirir → spec-only.**
- **Durum**: doğrulandı (kod seviyesinde)

## [ÖNCELİK: orta] `rls_auto_enable()` event-trigger fonksiyonu anon/authenticated'a RPC olarak açık

- **Dosya**: Canlı DB fonksiyonu (migration'da yok — Supabase şablonu/dashboard'dan gelmiş). Ready-fix: `supabase/migrations/0027_revoke_rls_auto_enable_exec.sql`
- **Ne buldum**: `public.rls_auto_enable()` bir **event trigger** fonksiyonu (`RETURNS event_trigger`) — DDL sonrası tablolara otomatik RLS açmak için. Ama `SECURITY DEFINER` ve `EXECUTE` yetkisi `anon` + `authenticated`'da → `/rest/v1/rpc/rls_auto_enable` ile kimliksiz çağrılabilir (Supabase advisor `anon_security_definer_function_executable` WARN).
- **Neden sorun**: Gerçek istismar edilebilirlik DÜŞÜK: gövde `pg_event_trigger_ddl_commands()` çağırıyor; bu yalnızca gerçek bir event-trigger bağlamında veri döndürür, düz RPC çağrısında hata verir/no-op olur — veri sızıntısı, yetki yükseltme yok. Ancak API şemasında anon'a açık `SECURITY DEFINER` fonksiyon bulunması yanlış hijyen; ileride gövde değişirse veya benzer fonksiyonlar eklenirse risk büyür. Saldırı yüzeyini gereksiz genişletir.
- **Önerilen çözüm / yapılan**: Tek satır, güvenli, kırılmayan düzeltme — `REVOKE EXECUTE ... FROM anon, authenticated, PUBLIC`. Event trigger'ın kendisi fonksiyonu sistem bağlamında (owner olarak) çalıştırdığı için EXECUTE grant'ından bağımsızdır; revoke otomatik RLS'i BOZMAZ. **Migration dosyası yazıldı ama UYGULANMADI** (production DB dokunuşu protokol gereği Efendim/Sonnet'e ait). `mcp apply_migration` ile ya da `supabase db push` ile uygulanmalı.
- **Durum**: doğrulandı; ready-fix migration hazır (uygulanmadı)

## [ÖNCELİK: düşük] Supabase "leaked password protection" kapalı

- **Dosya**: Supabase Auth ayarı (config, kod değil)
- **Ne buldum**: HaveIBeenPwned kontrolü kapalı (advisor `auth_leaked_password_protection` WARN). Kullanıcılar sızmış/yaygın şifre seçebiliyor.
- **Önerilen çözüm**: Supabase Dashboard → Auth → Password Security → "Leaked password protection" aç. Tek toggle, kod yok.
- **Durum**: doğrulandı

## [ÖNCELİK: düşük] RLS açık ama politikası olmayan tablolar (default-deny — güvenli, ama niyet belirsiz)

- **Dosya**: `api_cooldowns`, `pipeline_runs`, `yt_search_quota` (advisor `rls_enabled_no_policy` INFO)
- **Ne buldum**: Bu tablolarda RLS açık ama hiç policy yok → anon/authenticated için **default-deny** (yalnız service_role bypass eder). Worker service_role kullandığı için çalışıyor.
- **Neden sorun**: Güvenlik açığı DEĞİL (aksine sıkı). Ama "policy unutuldu mu, bilinçli mi" belirsizliği bırakır; ileride biri "policy ekleyeyim" derken yanlışlıkla açabilir. Niyeti kodda belgelemek iyi olur.
- **Önerilen çözüm**: Migration'a yorum ekle ("service_role-only, bilinçli policy yok") veya açıkça `TO service_role` no-op policy. Aciliyet yok.
- **Durum**: doğrulandı

## [ÖNCELİK: düşük] `pg_trgm` extension `public` şemasında

- **Dosya**: DB extension (advisor `extension_in_public` WARN)
- **Ne buldum**: `pg_trgm` public şemada kurulu; Supabase best-practice ayrı şema (`extensions`) önerir.
- **Neden sorun**: Doğrudan istismar değil; şema hijyeni + gelecekteki ad çakışması riski.
- **Önerilen çözüm**: `extensions` şemasına taşı (dikkat: bağımlı index/fonksiyon varsa migration gerekir — düşük öncelik).
- **Durum**: doğrulandı

## [NOT: doğrulanan güvenli noktalar — bulgu değil]

- **Recap/analytics RPC'leri (`0008_analytics_rpcs.sql`)**: Tümü `SECURITY DEFINER` ama her biri `IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN RAISE 'forbidden'` guard'ı içeriyor → başkasının `p_user_id`'siyle çağrılamaz. **IDOR yok.** `get_my_profile()` doğrudan `auth.uid()` kullanıyor, e-posta döndürmüyor. Advisor'ın "authenticated SECURITY DEFINER" uyarıları bu guard'lar sayesinde zararsız.
- **RLS politikaları (`0004`, `0005`)**: `platform_connections`, `playlists`, `playlist_tracks`, `podcast_events`, `liked_songs_events` vb. `auth.uid() = user_id` ile doğru kısıtlı; `playlist_tracks` alt-sorguyla `playlists.user_id`'ye bağlı. Migration engine'in RLS güveni yerinde.
- **OAuth callback state doğrulaması (`spotify/callback`)**: CSRF'e karşı `spotify_oauth_state` cookie eşleşmesi var; token'lar `encrypt()` ile şifreli yazılıyor.

## [ÖNCELİK: kritik] TS↔Python token şifreleme anahtarı 64-karakterlik key'de uyumsuz + çözme sessizce ciphertext döndürüyor

- **Dosya**: `worker/app/services/token_cipher.py:11-16` (_get_key) vs `src/lib/crypto/token-cipher.ts:8-14` (getKey); ayrıca `token_cipher.py:38-39` (silent fallback)
- **Ne buldum**: İki taraf anahtarı FARKLI türetiyor:
  - **TS**: `Buffer.from(raw.slice(0, 32), 'utf8')` → anahtarın ilk 32 KARAKTERİNİN UTF-8 baytları.
  - **Python**: `bytes.fromhex(raw) if len(raw) == 64 else raw.encode()` → **anahtar tam 64 karakterse** hex olarak decode edilip 32 bayta çevriliyor; diğer uzunluklarda ilk 32 bayt UTF-8.
  - Sonuç: anahtar **tam 64 karakterse** (ki `openssl rand -hex 32` tam olarak bunu üretir — en yaygın anahtar üretme yöntemi) iki taraf TAMAMEN FARKLI 32 baytlık anahtar kullanır. TS'in şifrelediği token'ı Python worker çözemez.
- **Neden sorun (somut senaryo)**: Spotify/YT Music token'ları Next.js callback'inde TS `encrypt()` ile şifrelenip DB'ye yazılıyor (`spotify/callback/route.ts:71`, `yt-music/device/poll/route.ts:67`). Worker bunları `decrypt_token` ile çözmeye çalışıyor. 64-karakter anahtar durumunda çözme başarısız olur → **`except Exception: return ciphertext`** (satır 38-39) devreye girer ve worker, şifreli blob'u DÜZ token sanarak `Authorization: Bearer <ciphertext>` gönderir → upstream 401 → hata sessizce yutulur, iş "tamamlandı" görünebilir. Bu tam olarak protokolün uyardığı sessiz-başarısızlık pattern'i ve bugün yaşanan YT Music "bayat token/401" sınıfı sorunların olası bir kök nedeni.
- **Önerilen çözüm**: Her iki tarafı TEK bir anahtar-türetme sözleşmesine bağla — tercihen `SHA-256(raw)` (bkz. token-cipher.ts KDF bulgusu). Ayrıca `decrypt_token` fallback'i: anahtar VARSA ve çözme başarısızsa ciphertext döndürme; logla/raise et (yalnız anahtar YOKSA dev fallback). **Kapsamlı, koordineli değişiklik + stored-data migration gerekir** → kod değiştirilmedi.
- **Durum**: doğrulandı (kod seviyesinde). Runtime teyidi: `TOKEN_ENCRYPTION_KEY`'in uzunluğu tam 64 mü? (değeri ASLA yazma — yalnız uzunluk sınıfı). 64 ise **kritik/aktif bug**; değilse **yüksek/gizli tuzak** (ileride 64'lük key'e geçilince patlar).

## [ÖNCELİK: orta] Export ZIP zip-bomb'a karşı korumasız (decompressed boyut sınırı yok) → worker DoS

- **Dosya**: `worker/app/pipeline/export_runner.py:139-141`, `worker/app/parser/account_data_parser.py:121-124` (json.load), `worker/app/services/zip_detect.py:70-82`
- **Ne buldum**: Yükleme sınırı 500MB ama bu SIKIŞTIRILMIŞ boyut (`validate-upload.ts:3`). Worker `json.load(fp)` ile ZIP girdilerini tümüyle belleğe açıyor (account/techlog dosyaları). Decompressed boyut/oran kontrolü yok.
- **Neden sorun**: Kimlik doğrulamalı bir kullanıcı, `YourLibrary.json` gibi bilinen adla yüksek oranda sıkışan (ör. birkaç MB → birkaç GB) bir ZIP yükleyip export cron'unu OOM ile öldürebilir → paylaşılan cron durur, diğer kullanıcıların export işlemleri gecikir/başarısız olur. (Not: ZIP diske açılmadığı için path-traversal YOK — yalnız bellek DoS.)
- **Önerilen çözüm**: Her `ZipInfo.file_size` (decompressed) ve toplam decompressed boyut için üst sınır; sıkıştırma oranı guard'ı (ör. >100x reddet). Büyük dosyalarda `json.load` yerine ijson streaming'e zorla. Orta boyutlu değişiklik → spec'e bırakıldı.
- **Durum**: doğrulandı (kod seviyesinde)

## [ÖNCELİK: kritik] Worker'ın tüm `/yt/*` endpoint'leri kimlik doğrulamasız (public, shared-secret yok) — DÜZELTİLDİ

- **Dosya**: `worker/app/routers/ytmusic_router.py` (tüm route'lar), `worker/app/health.py:35-37` (router mount)
- **Ne buldum**: FastAPI `/yt/*` router'ının hiçbir endpoint'inde auth yok — ne API key, ne shared-secret header, ne IP allowlist. Bu router, Railway healthcheck servisine (`app.health:app`) mount edilmiş. Next.js backend bu endpoint'lere kullanıcının **tam YT Music OAuth token'ını** (`oauth_token` / `access_token`) düz POST gövdesinde gönderiyor (ör. `src/app/api/yt-music/device/poll/route.ts:39`).
- **Neden sorun**: Worker'ın `YT_WORKER_URL`'i public bir domain'e (`*.railway.app` vb.) işaret ediyorsa, URL'yi bilen/tahmin eden herkes şunları yapabilir:
  1. **`POST /yt/oauth/device/start`** (gövdesiz, kimliksiz): Uygulamanın Google OAuth client_id/secret'ını kullanarak sınırsız device-auth akışı başlatır → Google tarafında rate-limit/abuse, ve kötü niyetli device-code phishing.
  2. **`POST /yt/official/search`**: Uygulamanın günlük 100-çağrılık YouTube Data API kotasını tüketir → taşıma DoS.
  3. Geçerli bir `oauth_token` ele geçiren biri `/yt/playlists`, `/yt/history`, `/yt/library` ile kurbanın YT Music verisine erişir/değiştirir.
- **Yapılan düzeltme (Fable 5, doğrudan uygulama, Efendim onayı ile)**:
  - Worker: `routers/ytmusic_router.py`'ye `require_worker_secret` FastAPI dependency'si eklendi ve router seviyesinde `dependencies=[Depends(...)]` ile TÜM `/yt/*` endpoint'lerine uygulandı. `WORKER_SHARED_SECRET` tanımlıyken `X-Worker-Secret` header'ı `hmac.compare_digest` (sabit-zamanlı) ile doğrulanır, eşleşmezse 401. Tanımsızsa (yerel dev) kontrol atlanır. `/health` etkilenmez (ayrı, router dışı).
  - Worker→worker çağrıları: yeni `services/worker_auth.py:worker_secret_headers()` helper'ı; `sync/strategy.py` (add/remove), `jobs/nightly_sync.py` (playlists/tracks), `pipeline/ytmusic_history_runner.py` (history) header gönderiyor.
  - Next.js: `lib/services/yt-music/client.ts`'e `workerSecretHeaders()` eklendi ve merkezi `workerFetch`'e enjekte edildi; ayrıca `api/yt-music/device/start` ve `device/poll` route'ları (client.ts'i baypas eden 2 doğrudan fetch) güncellendi.
  - Env: `.env.example` (kök + worker) `WORKER_SHARED_SECRET` ile güncellendi.
  - Testler: `test_ytmusic_router.py`'ye 4 auth testi (eksik/yanlış/doğru secret + dev-skip); `test_nightly_sync.py` mock imzası `**kwargs` ile gerçek httpx'e uyumlandı. Tüm worker router testleri (13) + sync/nightly (20) + TS yt-music (14) geçti; `tsc --noEmit` temiz.
- **Durum**: **düzeltildi (kod)**. **Efendim/Sonnet'in yapacakları (deploy — kod değil):** (1) `WORKER_SHARED_SECRET`'i güçlü bir değerle (`openssl rand -hex 32`) hem Vercel (Next.js env) hem Railway (worker + cron servisleri) ortamlarına ekleyip AYNI değer olduğundan emin ol. (2) İkinci savunma katmanı olarak worker'a public domain vermeyip Railway private network'e almayı değerlendir — ANCAK device-auth tarayıcı akışının worker'a doğrudan eriştiği bir yer varsa teyit et (kod incelemesinde device akışı Next.js üzerinden proxy'leniyor, doğrudan tarayıcı→worker erişimi görünmüyor; bu doğruysa private network güvenli).

## [ÖNCELİK: orta] JPEG avatar hiçbir zaman silinemiyordu (GDPR temizlik boşluğu)

- **Dosya**: `src/app/api/profile/avatar/route.ts:12-16` (DELETE)
- **Ne buldum**: POST, uzantıyı MIME tipinden türetiyor (`file.type.split('/')[1]`), yani `image/jpeg` → dosya `avatars/{userId}.jpeg` olarak kaydediliyor. DELETE ise yalnızca `['jpg','png','webp','gif']` uzantılarını silmeyi deniyordu — `jpeg` listede yoktu. Sonuç: JPEG avatar yükleyen kullanıcı avatarını "kaldır" dese bile dosya Storage'da (public bucket) kalıyor. Hesap silmede de aynı bucket farklı yolla temizleniyor ama tekil avatar silme boşluk bırakıyordu.
- **Neden sorun**: Kullanıcı görselini kaldırdığını sanıyor ama public URL hâlâ erişilebilir → gizlilik/GDPR beklentisi ihlali. Kodun amacı "tüm avatar dosyalarını sil" idi, eksik yaptı.
- **Önerilen çözüm / yapılan**: exts listesine `'jpeg'` eklendi.
- **Durum**: **düzeltildi** (Fable 5)

## [ÖNCELİK: düşük] Avatar yüklemede içerik doğrulaması yalnızca tarayıcı MIME tipine güveniyor

- **Dosya**: `src/app/api/profile/avatar/route.ts:35-47`
- **Ne buldum**: Dosya tipi yalnızca `file.type` (tarayıcının bildirdiği, sahtelenebilir MIME) ile doğrulanıyor; magic-byte/gerçek içerik kontrolü yok. Bucket public.
- **Neden sorun**: Saldırgan `image/png` tipiyle rastgele içerik yükleyebilir. Supabase public URL `contentType: image/png` ile servis edildiği için tarayıcı HTML olarak çalıştırmaz (XSS riski düşük); ama kirli içerik depolanır ve boyut/tip garantisi zayıflar.
- **Önerilen çözüm**: İlk baytları kontrol et (PNG `89 50 4E 47`, JPEG `FF D8 FF` vb.) veya sharp ile yeniden encode et. Aciliyet düşük.
- **Durum**: tespit edildi

## [ÖNCELİK: yüksek] Login rate-limit sayacı kimlik doğrulaması olmadan sıfırlanabiliyordu (koruma baypası)

- **Dosya**: `src/app/api/auth/login-guard/route.ts:41-45` (düzeltme öncesi)
- **Ne buldum**: `action: 'success'` isteği geldiğinde route, hiçbir oturum/kimlik kontrolü yapmadan `emailKey` ve `ipKey` sayaçlarını sıfırlıyordu. Bu endpoint kimliksiz (public) çağrılabilir.
- **Neden sorun**: Brute-force yapan saldırgan her `check` (deneme) çağrısından sonra `{email, action:'success'}` POST'layarak sayacı sıfırlar → rate-limit fiilen devre dışı kalır. Sınırsız şifre denemesi mümkün olur. Kodun amacı "başarılı login sonrası temizle" idi ama "başarılı login" doğrulanmıyordu.
- **Önerilen çözüm / yapılan**: `success` dalında Supabase `getUser()` ile gerçekten oturum açmış ve e-postası eşleşen kullanıcı doğrulanıyor; ancak o zaman sayaç sıfırlanıyor. Doğrulanamazsa sayaç dokunulmadan bırakılıyor (doğal 15 dk pencere dolumuna güvenir). Client akışı `success`'i zaten `signInWithPassword` başarısından sonra çağırdığı için meşru kullanıcı etkilenmez.
- **Durum**: **düzeltildi** (Fable 5, küçük-düzeltme yetkisiyle). Not: cookie propagasyonu best-effort; sıfırlama olmasa bile pencere doğal dolar.

## [ÖNCELİK: yüksek] Login brute-force koruması kimliksiz `success` çağrısıyla sıfırlanabiliyordu

- **Dosya**: `src/app/api/auth/login-guard/route.ts:41-45`
- **Ne buldum**: `action: 'success'` hiçbir kimlik doğrulaması yapmadan e-posta+IP sayaçlarını sıfırlıyordu. Route zaten kimliksiz erişilebilir (login öncesi çalışmak zorunda).
- **Neden sorun**: Saldırgan şifre denemesi → `{action:'success'}` isteği → sayaç sıfır → sınırsız brute-force. 5-deneme/15-dk koruması tamamen etkisiz hale geliyordu.
- **Önerilen çözüm / yapılan**: `success` dalında Supabase server client ile `getUser()` kontrolü eklendi — sayaç yalnızca oturum açmış VE e-postası istekle eşleşen kullanıcı için sıfırlanır. (Gerçek login sonrası `@supabase/ssr` çerezleri set edilmiş olur, meşru akış etkilenmez — `login-form.tsx:53` success'i signIn başarısından sonra çağırıyor.) Yanıt her durumda `ok: true` (bilgi sızdırmaz).
- **Durum**: **düzeltildi** (Fable 5, küçük-düzeltme yetkisiyle)

## [ÖNCELİK: düşük] `check` aksiyonuyla kurban e-postası uzaktan kilitlenebilir (login DoS)

- **Dosya**: `src/app/api/auth/login-guard/route.ts:47-58`
- **Ne buldum**: `action: 'check'` kimliksizdir ve her çağrı denemeyi sayar; saldırgan kurbanın e-postasıyla 5 istek atarak onun girişini 15 dk bloke edebilir.
- **Neden sorun**: Hedefli rahatsızlık (login DoS). Etkiyi azaltan: sayaç hafıza-içi/instance-başına olduğundan blokaj tutarlı değil; ayrıca gerçek şifre denemesi Supabase'e gitmeye devam eder — bu route yalnızca ön kapı.
- **Önerilen çözüm**: E-posta-bazlı kil
## [ÖNCELİK: yüksek] Admin PIN rate-limit kilidi süresi dolunca asla açılmıyordu (kalıcı kilit)

- **Dosya**: `src/lib/admin/auth.ts:45-55` (checkRateLimit)
- **Ne buldum**: 5 başarısız PIN denemesinden sonra 15 dakikalık kilit konuyor, ama süre dolduktan sonra `checkRateLimit` yine `count >= MAX_ATTEMPTS` dalına düşüp sonsuza dek `allowed: false` dönüyordu. Sayaç yalnızca `recordFailedAttempt` içinde sıfırlanıyordu — o da kilitliyken hiç çağrılmıyor (route 429'u `verifyPin`'den önce dönüyor). Sonuç: meşru admin, instance yeniden başlayana kadar kalıcı kilitli.
- **Neden sorun**: Amaçlanan davranış açıkça "15 dk kilit" (`LOCK_MS` sabiti); gerçekleşen davranış kalıcı kilit. Availability hatası + kodun yapmaya çalıştığı şeyin tersi.
- **Önerilen çözüm / yapılan**: `checkRateLimit` içinde `until` süresi dolmuşsa kayıt siliniyor ve izin veriliyor.
- **Durum**: **düzeltildi** (Fable 5, küçük-düzeltme yetkisiyle) + kilit-süresi-dolumu testi eklendi (`auth.test.ts`), 9/9 test geçti.

## [ÖNCELİK: düşük] Admin verify route geçersiz JSON gövdede 500 dönüyordu

- **Dosya**: `src/app/api/admin/verify/route.ts:33`
- **Ne buldum**: `await request.json()` catch'siz — JSON olmayan gövde yakalanmamış exception ile 500 üretiyordu.
- **Neden sorun**: 500, saldırgana "burada işlenmemiş hata var" sinyali verir ve log gürültüsü yaratır; projenin kendi kalıbı (`security/validate.ts`) `.catch(() => null)` kullanıyor.
- **Önerilen çözüm / yapılan**: `.catch(() => ({}))` eklendi — boş pin `verifyPin('')`'e düşüp normal 401 akışını izliyor.
- **Durum**: **düzeltildi** (Fable 5)

## [ÖNCELİK: düşük] Admin rate-limit hafıza-içi — serverless'ta instance başına sıfırlanır

- **Dosya**: `src/lib/admin/auth.ts:9-10`
- **Ne buldum**: `_attempts` Map'i modül seviyesinde; Vercel'de her yeni instance temiz sayaçla başlar, paralel instance'lar sayaç paylaşmaz. Kodda bu bilinçli olarak belgelenmiş.
- **Neden sorun**: PIN brute-force koruması instance'lar arasında tutarsız. Etkiyi azaltan: route zaten önce Supabase `role === 'admin'` şartı arıyor (`admin/verify/route.ts:16`), yani saldırı yüzeyi "admin rolüne sahip oturum açmış hesap" ile sınırlı — pratik risk düşük.
- **Önerilen çözüm**: İstenirse sayaç Postgres'e taşınabilir (api_cooldowns benzeri). Aciliyet yok.
- **Durum**: tespit edildi

## [ÖNCELİK: orta] Token şifreleme anahtarı KDF'siz, ham UTF-8 truncate ile üretiliyor

- **Dosya**: `src/lib/crypto/token-cipher.ts:8-14`
- **Ne buldum**: AES-256-GCM anahtarı `TOKEN_ENCRYPTION_KEY` env değerinin ilk 32 karakterinin ham UTF-8 baytlarından üretiliyor (`raw.slice(0, 32)`); KDF (scrypt/HKDF/SHA-256) yok.
- **Neden sorun**: Anahtar tipik olarak hex/base64/insan-okur karakterlerden oluşur; her karakter 8 bit yerine ~4-6 bit entropi taşır. "256-bit AES" fiilen 128-192 bit efektif entropiye düşer. Ayrıca 32 karakterden uzun anahtarın fazlası sessizce atılır — operatör 64-karakter hex key üretse yalnızca yarısı kullanılır ve bunu kimse fark etmez.
- **Önerilen çözüm**: `crypto.createHash('sha256').update(raw).digest()` ile 32-byte anahtar türet. DİKKAT: bu değişiklik mevcut şifreli tokenları çözülemez yapar — migration (eski yöntemle çöz → yeni yöntemle şifrele) gerekir. Bu yüzden **kod değiştirilmedi**, kapsamlı iş olarak işlendi. Worker tarafındaki `worker/app/services/token_cipher.py` ile birebir uyumlu kalmalı (aynı truncate mantığı orada da varsa ikisi birlikte değişmeli).
- **Durum**: tespit edildi

## [ÖNCELİK: düşük] Rate-limit bucket Map'i süresi dolan kayıtları hiç temizlemiyor

- **Dosya**: `src/lib/security/rate-limit.ts:29-60`
- **Ne buldum**: `buckets` Map'ine her yeni anahtar (ör. `login:{email}`) sonsuza dek ekleniyor; süresi dolan pencereler yalnızca aynı anahtar tekrar geldiğinde üzerine yazılıyor, hiçbir zaman silinmiyor.
- **Neden sorun**: Uzun ömürlü bir Node instance'ında bot trafiği her denemede farklı e-posta kullanırsa Map sınırsız büyür (yavaş bellek sızıntısı). Serverless'ta instance ömrü kısa olduğu için etki sınırlı; dosya zaten "best-effort" olduğunu belgeliyor.
- **Önerilen çözüm**: `checkRateLimit` çağrısında fırsatçı temizlik (ör. her N çağrıda bir `resetAt < now` kayıtları sil) veya Map boyutuna üst sınır.
- **Durum**: tespit edildi

## [ÖNCELİK: düşük] decrypt() IV/tag uzunluğunu doğrulamıyor

- **Dosya**: `src/lib/crypto/token-cipher.ts:33-45`
- **Ne buldum**: `decrypt` üç parçaya bölüyor ama IV'nin 12 bayt, tag'in 16 bayt olduğunu doğrulamıyor.
- **Neden sorun**: Bozuk/oynanmış ciphertext'te GCM zaten hata fırlatır (auth tag doğrulaması), yani güvenlik açığı değil; ama hata mesajı OpenSSL seviyesinden gelir ve teşhis zorlaşır. Düşük öncelikli sağlamlaştırma.
- **Önerilen çözüm**: parse sonrası `iv.length === 12 && tag.length === 16` kontrolü, değilse `Invalid ciphertext format`.
- **Durum**: tespit edildi
