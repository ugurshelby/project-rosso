# Rosso — Production Continuous Plan

> **Amaç:** Rosso'nun uzun vadeli iş akışını izleyen ana plan. Tamamlananlar kısa özetle korunur;
> devam eden ve sıradaki fazlar yüksek seviyede tanımlanır. Küçük uygulama detayları bu plana
> yazılmaz — ilgili alt-plan veya dökümana referans verilir.
>
> **Aktif branch:** `feature/phase-5` (Railway auto-deploy bağlı)
>
> **Son güncelleme:** 2026-07-15 — üst kısımdaki "TAMAMLANMIŞ FAZLAR" tablosu
> Oturum 32'den beri elle güncellenmiyor (aşağıdaki tarihli bölümler daha güncel
> otorite); bu tarih FAZ GÖRSEL çelişkisinin düzeltildiği son gözden geçirme.
> Aynı gün: ürün felsefesi kuzey yıldızı eklendi (`docs/vision/rosso-philosophy.md`).

---

## KUZEY YILDIZI — Ürün Felsefesi (2026-07-15)

> Tam metin + yakınlık takibi: [`docs/vision/rosso-philosophy.md`](../../vision/rosso-philosophy.md)
> Uygulamalı yaratıcı vizyon: [`docs/vision/rosso-creative-vision.md`](../../vision/rosso-creative-vision.md)
> Kaynak: Efendim, arka plan rehberi + yaratıcı vizyon notları (2026-07-15).

**Teşhis:** Sorun özellik eksikliği değil — hikâyenin her yüzeye aynı güçle yansımaması.
**Amaç:** İnsanın müzik kimliğini en iyi anlatmak · istatistik ilk katman, son durak değil.
**Cümle:** *"Spotify sana ne dinlediğini gösterir. Rosso ise bunu dinleyen insanı anlatır."*
**Rakip:** İnsanın kendi hafızası · *"Müziğin hafızası senden daha güçlü olabilir."*
**İmza:** Journey · **Taste:** Bugün nasılsın? / Nasıl biri oldun?
**Risk:** özellik çöplüğü — yeni özellik varsayılan hayır.
**Öncelik:** UX · onboarding · motion · yazı dili · landing merakı · gerçek-analiz bekleme.

### FAZ KALİTE — Kimlik Anlatısı Yüzeyi (📝 PLAN — 2026-07-15)

Mevcut yol haritasındaki teknik/sosyal işler durmaz; **yeni özellik önerisi**
gelince önce felsefe süzgecinden geçer. Asıl açık alan kalite katmanı
(`rosso-creative-vision.md`):

- [ ] **Landing:** "Ben bunu görmek istiyorum" merakı — app'ten bağımsız dil/motion;
      feature listesi merakın *sonrasında*; taşıma-CTA hiyerarşisini yeniden düşün
- [ ] **ZIP bekleme:** tam ekran sinematik; mesajlar gerçek analiz adımlarına bağlı
      (sahte loading yok)
- [ ] **Journey bekleme:** "arşiv çözümleniyor / analiz yaşanıyor" — anında rapor değil
- [ ] **Veri→Anlam→Kimlik:** Recap/Taste/Dashboard'da istatistik sonrası anlam cümlesi
- [ ] **Ürün dili:** jargon temizliği (identity/analysis/insight… gizle; hikâye/dönem/iz…)
- [ ] **Anlatıcı tonu:** müzik sesi ("Seni 2019'da fark ettim…") — şablonlara yansıt
- [ ] **Taste anlatısı:** Şu An = ruh hali · Değişmeyenler = karakter (yapı korunur)
- [ ] Journey'nin imza olarak landing + nav/hiyerarşide görünürlüğü
- [ ] Yakınlık tablosu güncellemesi — büyük kalite sprinti sonrası (`rosso-philosophy.md` §10)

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
| **FAZ H–K (UI Yükseltme)**         | Token/renk/tipografi denetimi, card/button/nav etkileşimi, skeleton shimmer, bento grid, asimetrik layout, spring motion, Lighthouse a11y ≥ 94, Best Practices 100. Alt-plan: `docs/plans/active/ui-improvement-plan.md` — FAZ UI-A, UI-C tamamlandı | `7c86f1b`, `b1124aa`  |
| **Profil Sayfası Yeniden Tasarım** | 2-sütun layout, ProfileHeader, genre gradient hero (`GENRE_GRADIENTS` 18 genre), double-bezel avatar, time-of-day ikon, sphere tamamen kaldırıldı                                                                                                   | `9f8b7cc`, pending    |
| **Genre Enrichment**               | `deezer_enrichment.py` — Deezer→MusicBrainz→Last.fm 3 katman, ~90 GENRE_MAP                                                                                                                                                                         | `13e129b`             |
| **Smart Dedup + Unique Index**     | Tarih aralığı bazlı dedup, fingerprint pagination, `(user_id, played_at, spotify_track_uri)` unique index                                                                                                                                           | `ba91ec4`, `200bbe6`  |
| **Circuit-Breaker**                | HTTP/2 ConnectionTerminated → SpotifyQuotaExhausted, FailedView UI                                                                                                                                                                                  | `bdedcbd`, `8b9bd72`  |
| **Recap Veri Doğruluğu**           | PostgREST 1000-satır limiti çözüldü — 5 DB-side aggregate RPC (migration 0020, 0021 IDOR guard). alltime 36 saat → 4579 saat                                                                                                                        | Oturum 21             |
| **Recap UI**                       | Donut chart platform dağılımı, TASTE hero kart, format düzeltmeleri, recap → arşiv sayfası dönüşümü                                                                                                                                                 | Oturum 21–22          |
| **Dashboard Yeniden Yapılanma**    | Canlı istatistikler recap'ten dashboard'a taşındı, AnimatePresence slide, period seçiminde scroll:false düzeltmesi                                                                                                                                  | Oturum 22             |
| **Güvenlik**                       | IDOR, SECURITY DEFINER, leaked password protection, anon SELECT kaldırıldı (migration 0019–0021)                                                                                                                                                    | Oturum 21             |
| **Worker Pipeline Güvenilirliği**  | `send_metadata_message` sessiz failure → 3-deneme retry, `_recover_stale_jobs` completed job'ları da yakalıyor, `_auto_trigger_pending_backfill` startup'ta devreye giriyor, `album_image_url` artık yazılıyor                                      | `4b90286` (Oturum 23) |
| **Musical Journey Anlatı Sistemi** | 24 modül, 256 benzersiz kombinasyon; `data/narrative-modules.json`, `src/lib/journey/narratives.ts`; §10.7 `rosso-recap-module.md`'ye eklendi                                                                                                       | Oturum 23             |


| **Worker Yeniden Kurgu**           | Cron-tabanlı durumsuz worker: pgmq→DB-kuyruk, bellek→`api_cooldowns`, ISRC backfill→Spotify artist-genre, 2 Railway cron. 840 satır main.py→4 net modül (3132 satır silindi). Spec+plan: `docs/superpowers/`. Worker 163 test. | Oturum 31 (2026-06-30) |
| **Tüm App Yeni Şemaya Uyarlama**   | Frontend analytics (engine/identity/profile) raw_*→tracks JOIN, RPC title/artist_name. Yeni DB type-gen → 91 gizli drift; düşen özellik tabloları geri (migration 0015: sync_rules, auto_playlist, migration_jobs, user_preferences). type-check 0, lint 0, 158 test, build OK. | Oturum 31 (2026-06-30) |
| **Parser Düzeltme — Gerçek Spotify Format** | Account/Technical Log parser'ları gerçek alan adlarına (`message_item_uri`, `timestamp_utc`, `message_is_car_connected` vb.) çekildi. Inferences `Interest \| Music \|` prefix filtresi. Mixed ZIP desteği. zip_detect `message_*` anahtar kümesiyle. 10 görev TDD. 166 test. | Oturum 32 (2026-06-30) |
| **Export/Enrichment Sağlamlaştırma** | Spotify lookup export'tan kaldırıldı (timeout → SIGKILL). Stale-job recovery. `insert_tracks_batch` 42702 ambiguity fix (migration 0016). 122.996 event, 11.227 track 29.7sn'de işlendi. | Oturum 32 (2026-06-30) |
| **Genre — Deezer + Last.fm**       | Spotify Dev Mode 23 saat 429 → terk edildi. Deezer (artist+title search)+Last.fm fallback. `genre_normalize.py` ~20 kanonik tür. `genre_runner.py` yeniden kurgu. LAST_FM_API_KEY config fix. 184 test. Canlı doğrulandı: Ezhel→hip-hop, Fall Out Boy→alternatif. | Oturum 32 (2026-06-30) |
| **Genre DNA Sistemi**               | Eski düz-liste sistem tamamen yeniden yazıldı: çok kaynak (Deezer+Last.fm+MusicBrainz), ağırlıklı skor (`source_weight×count×frequency_bonus`), hiyerarşik sözlük (60+ tür), 2 katman (`genre_data` jsonb DNA + `genres[]` düz). `artists` tablosu (5 slot, 30 gün cache). Aile-süzme (`are_related`) isim çakışmasını (manifest→death metal) track-tabanlı çözdü. 236 test. Spec+plan: `docs/superpowers/`. | Oturum 33 (2026-07-01) |
| **Genre Başlık Temizleme + Çapa**   | feat.'li şarkılar Deezer'da bulunamıyordu (6'da 3 boş) → `title_clean.clean_title`, iki aşamalı arama (ham→temiz). Çapa: Deezer track hit'inin doğrulanmış sanatçı adı `is_artist_match` ile artist profiline geçirilir (kör arama yanlış sanatçı bulmasını önler); cache anahtarı DB adı sabit kalır. 252 test. `Alternatif` down-weight kasıtlı YAPILMADI (gerçek sinyal — Anıl Piyancı örneği). | Oturum 34 (2026-07-01) |
| **Genre Rate-Limit Dayanıklılık**   | Tam katalog öncesi 2 risk giderildi: MusicBrainz global seri kilit (`threading.Lock`, 8 paralel thread'de bile 1 req/sn garanti), Deezer/Last.fm 429→`RateLimitError`→`set_cooldown` besleme (track `lookup_failed` yazılmaz, sonraki cron dener). `batch_limit` 150→40. 258 test. Canlı doğrulama: 18 test track, 17/18 doğru, ~56sn, 0 hata. | Oturum 34 (2026-07-01) |
| **Platform Senkronizasyonu — Plan Hazır** | Kök neden: Rosso'nun canlı senkron mimarisi hiç yazılmamış (ZIP-only). 2 NotebookLM doğrulama turu + kapsamlı spec (`2026-07-02-platform-senkronizasyon-design.md`) + 23 task'lık implementasyon planı (`2026-07-02-platform-senkronizasyon.md`, 9 faz: Spotify recently-played sync saatlik+pagination sıfır kayıp, playlist ZIP+API hibrit+CRUD, YT Music kademeli — resmi API→ytmusicapi okuma→yazma). Fable 5 ile ikinci gözden geçirme 2 gerçek bug (`YtThrottle` sınıfı yok, `/yt/playlists/remove-items` endpoint yok) + 6 plan düzeltmesi buldu (en kritik: `playlist_tracks` UNIQUE constraint uyumsuzluğu). **[2026-07-12: iş CANLI; araştırma/plan/tasarım dosyaları arşiv temizliğinde silindi — kararlar `2026-07-02-platform-senkron-karar-ozeti.md`'de, mimari `vision/rosso-technical.md`'de.]** | Oturum 35 (2026-07-02) |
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

## DEVAM EDEN & SIRADAKI FAZLAR

### FAZ GENRE-HIZ — Genre zenginleştirme hızlandırma (🔧 UYGULANIYOR — 2026-07-16)

Kök neden ölçüldü: cron turu ~10 sn sürüyor, 300 sn'lik pencerenin %3'ü kullanılıyor;
8'li eşzamanlı darbe her turda Deezer 429'u tetikliyor (hit_count 505). Railway cron
minimumu 5 dk (doküman + canlı ölçüm) — sıklık artırılamaz, tur başına iş artırılır.

- [x] Deezer canlı sınama (170 istek): **limit 50 istek/5 sn KAYAN pencere** —
      51. istek 429, ~2 sn'de açılıyor. Koddaki "50 req/sn, 429 nadir" notu yanlıştı.
      Yan bulgu: kota HTTP 200 + gövde `{error.code:4}` olarak DA dönüyor;
      `_deezer_search` bunu yakalamıyordu → kota fırtınasında haksız KALICI
      lookup_failed. Düzeltildi (`_raise_if_quota`).
- [x] `_paced_get`: TÜM Deezer çağrıları tek geçitten, küresel ≥250ms
      (doğrulandı: 8 thread altında 4,2 istek/sn, min aralık 250ms)
- [x] `batch_limit` 40 → 200 + `time_budget_s` 240 sn (bütçe dolunca kalana
      dokunulmaz — lookup_failed YAZILMAZ, sonraki tur devralır)
- [x] Canlı doğrulama: hit_count 510'da dondu (5+ saat sıfır 429), kuyruk 16:21
      UTC'de boşaldı (~3 saat), katalog %53,87 → %77,36 ✅

### FAZ GENRE-KALAN — Az-track sanatçı + normalize boşluğu (🔧 UYGULANIYOR — 2026-07-16)

Kuyruk boşaldıktan sonra kalan: 6.502 track (%22,64) genresız — 5.763'ü
`artist_too_small` beklemesi (3.627 sanatçı), 739 kalıcı başarısız. Ölçülen iki
kök neden: (1) `normalize_genres` Deezer'ın kendi Türkçe etiketlerini ("Dans")
tanımıyor → track verisi bulunup boşa düşüyor; (2) az-track koruması, track-çapasından
DOĞRULANMIŞ artist.id gelse bile profili engelliyor — hâlbuki id'li yol isim
araması yapmaz, korumanın savunduğu risk (isim çakışması) o yolda yok.

- [x] Katman 1: 17 eksik etiket eklendi (`dance` kanoniği, `dünya müziği` çatısı) + sözleşme testi
- [x] Katman 2: `id_only` profil — doğrulanmış id'de bypass, Last.fm/MB isim aramaları küçük sanatçıda kapalı kalır
- [x] Katman 3: `small_artist_backfill` + migration 0101 (RPC iki reason temizler + kısmi indeks) — commit `5f3f9b3`
- [x] Canlı doğrulama (20:17 UTC): 4 turda pending −302, %69 çözüm oranı, hit_count 510 SABİT (sıfır 429); projeksiyon ≈5 saat, ~3.800+ track

### FAZ GECE-UI — Tıklanabilirlik + Loading + Blur + 4 Katman Renk/Tipografi (🌙 2026-07-16 gece, Efendim onayıyla otonom)

Efendim'in gece görevi (uyumadan önce verilen tam yetki): her mikro görev sonrası
commit+push, sonda log. Tarayıcı/canlı test YOK (gece kuralı) — build/test/lint doğrulama.

- [x] G1: 8 yüzey linklendi (dashboard son-dinlenenler, taste×3, public-profile×2,
      TopArtistCard, LastPlayedCard) + `.entity-link` deseni — commit `486e677`
- [x] G2: `NavigationProgress` (tıklama anında amber çizgi, dürüst ilerleme) +
      10 eksik `loading.tsx` — commit `8a5f099`
- [x] G3: VibeCardHero tam-genişlik blur sahnesi + profil galerisi dots scrim —
      commit `0661675`
- [x] G4: 4 katman ayrışması — Instrument Serif anlatı sesi (journey title/ritüel +
      recap H1), marketing tek imza kelime (`.leadEmphasis`), admin ops-teal +
      soğuk charcoal + GERÇEK semantik renkler (eski tema tümü gri — ayırt edilemiyordu)
- [x] G5: `rosso-design-system.md` — §1.5 Dört UI Katmanı, §6.3d entity-link,
      §8.1b gezinme tepkisi, §8.1c progressive blur, Instrument Serif satırı,
      design.md/ kopya notu + iki-katmanlı token ilkesi

### FAZ SOSYAL — Arka Plan Rehberi Notlarından Çıkan Planlar (📝 PLAN — 2026-07-13, kararlar netleşti)

Efendim `docs/ROSSO-ARKA-PLAN-REHBERI.md`'ye 8 not düştü (2026-07-12). Gece otonom
oturumda 4 teknik plan hazırlandı, 2026-07-13 sabahı Efendim'le karar turu yapıldı —
çoğu açık soru kapandı, uygulama onayı bekleniyor (kod henüz yazılmadı):

- [ ] **Eşleşme motoru üç-kulvar sıralama** — bkz. `docs/plans/active/eslesme-motoru-uc-kulvar-plani.md`.
      Şu An/Değişmeyenler/Nadir-Ortak kulvarları ayrı sıralanıp birleşik havuzdan top-5
      seçilecek. **Dedup netleşti:** en yüksek tekil skor kazanır, eşitlikte diğer
      kulvara bakılır. **Hero+diğer skorlar netleşti:** üç kulvarın skoru da gösterilir,
      baskın olan hero/vurgulu olur (örn. "Şu An %96, Değişmeyenler %78, Nadir %54").
      Kalan tek açık soru: kulvar başına minimum eşik.
- [ ] **Sosyal filtreleme + zıt-kutup öneri** — bkz. `docs/plans/active/sosyal-filtreleme-ve-oneri-plani.md`
      + `karar-7-zit-kutup-oneri-motoru.md`.
      FAZ 1 filtreler ✅ canlı. **Zıt-kutup tanımı ✅ (2026-07-14): V1 = D**
      (genre contrast ana skor, davranış eşik; C ele; B = V2). Fallback &lt; 3 sosyal
      aday · dedup · UI "Keşif önerisi" · swipe reuse · boşta empty-state.
      **Sırada:** FAZ 2 uygulama + FAZ 3 sosyal çevre.
- [ ] **Görsel kalıcı altyapı** — bkz. `docs/plans/active/gorsel-kalici-altyapi-oneri.md`.
      **Karar netleşti (önceki "kısa-TTL cache" önerisi yerine):** kalıcı depolama,
      ama "lazy" — görsel yalnızca kullanıcı tarafından görüntülendiğinde arka planda
      kaydedilir (toplu backfill değil). track/artist/playlist üçü de kapsıyor.
      ToS riski hâlâ not düşülü, storage sağlayıcı (Supabase Storage/Vercel Blob) kararı açık.
- [ ] **Admin panel ayrı servis/deploy (Railway)** — Vercel yerine Railway'de bağımsız servis olarak
      karar verildi (2026-07-16), plan güncellendi: `docs/plans/active/admin-panel-ayri-servis-plani.md`
      (YENİ, 2026-07-13 sabah). Efendim: "aynı DB/backend olsa da UI ile aynı yerde
      olması güvenli değil" — ayrı Vercel deploy'u öneriliyor (Yaklaşım B: tek repo,
      `apps/admin` alt-klasörü). Kapsamlı bir refactor, playlist taşıma + Apple Music
      işleri bitince ele alınacak (Efendim onayına bağlı).
- [x] Taşıma kuyruğu UI ("bu nedir?" sorusu) — cevaplandı, rehber dosyasına eklendi;
      zaten yapılmıştı (`migration-queue-panel.tsx`, FAZ YT-2).
- [x] Eşleşme canlı test senaryoları — bkz. `docs/test-users/ESLESME-TEST-SENARYOLARI.md`.
      6 somut senaryo (gerçek test kullanıcı adlarıyla) + 🔴 yeni bulunan bug: test
      profillerinde `gender`/`gender_pref` karışık dilde (TR/EN) kayıtlı, iki grup
      eşleşme motorunda birbirini hiç göremiyor — düzeltme kararı Efendim'de.
- [x] Duplicate index temizliği — `tracks.tracks_isrc_idx` silindi (migration 0078,
      canlıya uygulandı), `idx_tracks_isrc` ile birebir aynıydı.
- Ertelenen notlar (Efendim zaten "sonra" dedi, plana eklenmedi): Fable 5 güvenlik
  denetimi (backend bitince), Fable 5 rate-limit dayanıklılık testi.
- **Hatırlatma (Efendim'in isteğiyle, işler bitince tekrar gündeme getirilecek):**
  Supabase performance advisor'da 72 RLS politikasında `auth.uid()` initplan
  sarmalanmamış (44 tablo, `(select auth.uid())` ile düzeltilir — büyük performans
  kazancı, düşük risk). Playlist taşıma + Apple Music işleri bitince "belki işler
  bitince ekstra çıkar, birlikte yaparız" diyerek not düşüldü.

### FAZ STORY-DECK + VIBE KARTI — UI Ayakta, Backend Bekliyor (🚧 UI TAMAMLANDI — 2026-07-11)

Spotify Wrapped 2025 template incelemesi (Figma) sonrası Rosso'ya özgü story-deck dili
+ yeni bir "Vibe Kartı" badge katmanı canlı mockup (Artifact) üzerinden 3 turda
kararlaştırıldı. Henüz kod yok — sıradaki oturumda implementasyona geçilecek.

**Kararlaşan tasarım yönü:**
- Story-deck kartları: **Landmark Geometrik** yön (3 alternatiften seçildi — Hi-Fi Minimal,
  Bento Canvas elendi). Her tür kendi soyut SVG geometrisi + `docs/design/tokens/colour-palettes.md`
  genre→palette gradyanını taşıyor. Kart 03/06 (Top Şarkı+Sanatçı) komple redesign edildi:
  büyük hero (cover+şarkı) + compact top-3 sanatçı listesi, gerçek cover art/avatar
  kullanım noktaları işaretli (bkz. FAZ IMG proxy altyapısı — `/api/images/*` yeniden kullanılabilir).
- **Vibe Kartı (yeni katman):** Spotify "Club Badge" fikrinden ilham, 10 sabit kürasyonlu
  isim seti (Efendim'in kürasyonu): Gece Melankolisti, Synthwave Romantiği, Alacakaranlık
  Avcısı, Neon Yolcusu, Analog Koleksiyoncusu, Sessiz Minimalist, Ateş Ruhlu, Anı
  Koleksiyoncusu, Fırtına Taşıyan, Işık Arayıcısı (TR+EN karşılıkları var). 1000×1000
  kare format, sinematik/grain sanat sahnesi (insan figürü YOK — Efendim kararı, "saçma"
  bulundu). Gece Melankolisti + Synthwave Romantiği referans kalite.
- Kullanım noktaları: Recap kapanış kartı (dönemsel) + Taste sayfası hero (kalıcı kimlik) —
  ayrı bir "Vibe Kartları" galeri sayfası YAPILMAYACAK (Efendim kararı, kapsam dışı).

**UI implementasyonu tamamlandı (aynı oturum, 2026-07-11):**
- [x] `/recap/[period_label]` dinamik rota + `StoryDeck` orkestrasyon bileşeni (story bar,
      spring `{stiffness:380, damping:34}`, tap-zone + ok navigasyonu, `prefers-reduced-motion`)
- [x] 5 story-deck kartı (Kapak/Hacim/Top Şarkı+Sanatçı-redesign/Tür Kimliği/Kapanış) —
      gerçek `RecapPayload` alanlarıyla besleniyor (build_recap RPC, migration 0053/0054)
- [x] Top Şarkı+Sanatçı kartı gerçek `<CoverArt>` kullanıyor (FAZ IMG proxy) — placeholder değil
- [x] Genre→geometri+gradyan sistemi (`lib/story-deck/genre-geometry.ts`)
- [x] Vibe Kartı: 10'lu veri seti + placeholder SVG sanatı (`lib/vibe-cards/`, `components/vibe-cards/`)
- [x] Taste sayfası hero'suna `VibeCardHero` eklendi (kalıcı kimlik gösterimi)
- [x] type-check ✓, lint ✓ (yeni dosyalarda 0 uyarı), build ✓ — detay `logs/2026-07-11.md`

**Kalan (backend — Efendim bağlayacak):**
- [ ] `get_recap_by_label(p_user_id, p_period_label)` RPC — şu an yalnız `get_latest_*` var,
      `lib/recap/read.ts` `getRecapByLabel()` geçici olarak en son recap'lerle karşılaştırıyor,
      arşivdeki eski dönemler 404 veriyor
- [ ] Eşleştirme kural tablosu: hangi sinyal kombinasyonu hangi Vibe Kartı'nı tetikler —
      deterministik (LLM yok). Şu an `pickVibeCardId(seed)` hash-tabanlı placeholder
      (migration 0054 persona motoru yanına ek katman olması öneriliyor)
- [ ] Efendim gerçek sanat eserlerini (10 adet) temin edecek — `vibe-card-art.tsx`'teki
      placeholder SVG'lerin yerini alacak
- [ ] Migration: Vibe Kartı ataması `recaps.payload` veya `user_taste_profile` altına mı
      yazılır — henüz kararlaştırılmadı
- [ ] Yıllık recap 14 kartlık genişletme (§3.1) — şu an yalnız ortak 5+kapanış kart iskeleti var
- [ ] Gerçek oturumla görsel doğrulama yapılmadı (auth gerektiriyor) — Efendim kontrol etmeli

---

### FAZ UI-PAGES — Marketing ve Dashboard Sayfa Redesign (✅ TAMAMLANDI — Oturum 25)
- `/blog`: Editorial dark, büyük hero + liste, post detay okuma süresi
- `/pricing`: İki plan kartı + karşılaştırma tablosu, gradient featured kart
- `/automations`: Yeni `automations.module.css`, MonthlyPlaylistRule + SyncRulesList güncellendi
- Frontend lint: 10 error → 0 error (StatBar, RecapSlideWrapper, spotify-export, connections, palette)

### FAZ IMG — Platform Image Sistemi (🚧 UYGULANIYOR — Oturum 2026-07-05, Fable 5)
Yaklaşım (ToS-uyumlu, doğrulandı): **runtime proxy + lazy-load**. Görsel URL'leri
DB'ye KAYDEDİLMEZ (Spotify URL 24s'te bozulur + ToS). İhtiyaç anında `/api/images/*`
proxy'si Spotify'dan çeker, kısa cache header'ı verir. Client `<img>` (Next Image
değil — URL kaydedilmediğinden). CSP `img-src https:` zaten izinli. Batch endpoint
Dev Mode'da 403 → tekil `/tracks/{id}` + IntersectionObserver ile ekrandakiler çekilir.
- [x] Ufak test: `/api/images/track/[id]` → gerçek albüm kapağı, tarayıcıda yüklendi ✅
- [x] Track/Album: proxy + `<CoverArt>` lazy bileşeni, track-table'a takıldı. Rosso Test 6/6 ✅
- [x] Playlist: `/api/images/playlist/[id]`, grid + detay hero. 103 kapak doldu ✅
- [x] Artist: `/api/images/artist?name=` — isim→track.spotify_id→/tracks→artist.id→/artists
      köprüsü (kota-güvenli, /search YOK; spotify_artist_ids DB'de boş olduğundan track köprüsü).
      TopList (dashboard "En Çok Dinlenen") şarkı+sanatçı görselleri ✅
- Kalan (opsiyonel): taste sayfası artist görselleri, dashboard "Son Dinlenenler" (recently-played,
  track_id taşımıyor — ayrı ele alınmalı).

---

### FAZ E — Manuel QA (🙋 MANUEL — kısmen tamamlandı)

Tamamlanan: Spotify+YT OAuth uçtan uca (E.0). Bekleyen:

- **E.1:** SMTP mail yapılandırması — Supabase şu an Gmail geçici SMTP kullanıyor; Resend ile değiştirilecek (bkz. memory: SMTP Migration)
- **E.2:** Enrichment backfill sonucu doğrulama — `tracks WHERE isrc IS NULL` sayısı sıfıra inince tamamlandı
- **E.5:** Apple Music / MusicKit — ertelenmiş (Apple Developer Program gerekli)

Alt-plan yok; kısa görevler — burada takip edilir.

---

### FAZ UI-B/D — Recap & Bekleyen UI Görevleri (🤖 AGENT) not: henüz recap ve musical journey oluşturmak için tam hazır değiliz ui ve tasarım kısmı için manuel bir araştırma ve referans toplama işlemi yapılacak. 

Detay: `docs/plans/active/ui-improvement-plan.md`

- UI-B: Recap şarkı/sanatçı toggle, kapak görseli, top albüm RPC
- UI-D: Navbar güncellemesi, dashboard istatistikler, profil fotoğrafı, ~~playlist sayfası~~ ✅ (Faz 1–4, 2026-07-03), Taşı sayfası
- UI-E: Lighthouse final (production build) + prefers-reduced-motion son doğrulama

**Önkoşul:** Yok (UI-D için platform bağlantısı yok, doğrudan başlanabilir).

---

### FAZ RECAP — Recap & Musical Journey Modülü (🤖 AGENT ağırlıklı) henüz recap ve musical journey oluşturmak için tam hazır değiliz ui ve tasarım kısmı için manuel bir araştırma ve referans toplama işlemi yapılacak. 

Detay: `docs/vision/rosso-recap-module.md`

Mimari kararlar ve açık tercih noktaları o dokümanda. Musical Journey anlatı sistemi kodlandı (Oturum 23); render/UI entegrasyonu bekliyor.

**Önkoşul:** FAZ P6 (Taste modeli) + `tracks.genres` dolu.

#### FAZ RECAP-R1 — Veri Altyapısı (🤖 AGENT — 2026-07-09, UYGULANIYOR)

> Karar (2026-07-09): Modül 6 alt-faza bölündü (R1 veri → R2 worker/persona → R3 RPC-bağlama →
> R4 story-deck → R5 export → R6 journey). R1 ilk. **Envanter bulgusu:** `user_export_signals`
> tablosu + `account_data_parser.py` ZIP parser ZATEN canlıda (0005) — spec'in `user_identity_signals`
> önerisi eskimiş; mevcut kullanılır. `liked_songs_events` (1.698) + `play_events` (124K) dolu.
> Asıl eksik yalnız `recaps` tablosu. Hesaplama Postgres RPC'de (taste_runner deseni), worker tetikler.

- [ ] Migration 0053: `recaps` tablosu (spec §9) + RLS (`auth.uid()=user_id` SELECT, service_role yazma)
- [ ] RPC `build_recap(p_user_id, p_period_type, p_period_start, p_period_end, p_period_label)` — `play_events`+`tracks`'ten payload v1 (toplam dk, top5 şarkı/sanatçı, tür dağılımı, saatlik) → upsert. SECURITY DEFINER. Persona/anlatı R2'ye.
- [ ] RPC `get_latest_monthly_recap` / `get_latest_yearly_recap` / `list_recaps` / `get_user_export_signals` (IDOR guard)
- [ ] Worker: `account_data_parser`'a `AddedToPlaylist`/`Playlist1` → `playlist_track_events` (added_at) yazımı + pytest (şu an 0 kayıt)
- [ ] `src/types/database.ts` yeniden üret; `recap/page.tsx` + dashboard Your Recaps → RPC bağla
- [ ] KURULMAYAN (YAGNI): `user_identity_signals` (=mevcut `user_export_signals`), `user_library_gap` (RPC ile türetilir)

#### FAZ RECAP-R2 — Otomatik Üretim + Persona Motoru (🤖 AGENT — 2026-07-09, UYGULANIYOR)

> Karar (2026-07-09): tetikleme = aylık cron + geriye dönük backfill; persona = `build_recap`
> içine gömülü deterministik (LLM yok, spec §4). Taste profili (entropy/is_night_owl/peak_hour/
> exploration_rate/mainstream_ness/identity_words) canlıda dolu → persona besleneBİLİR.

- [x] Migration 0054: `build_recap`'e persona bloğu (`payload.persona`); genre→Türkçe etiket CASE (§10.5); İlke 1; eşikler canlı dağılıma kalibre (entropy Shannon!)
- [x] Worker `recap_runner.py` → `run_recap_refresh`: live (bu ay+bu yıl) + frozen backfill (idempotent); 12 pytest
- [x] Worker cron entry `app.cron.recap_refresh` + `run_log`
- [x] `lib/recap/read.ts` persona alanı; doğrulama (type-check 0, build OK, worker 427 pass)
- [x] Railway aylık cron `recap_refresh` deploy edildi (`0 3 1 * *`) — ilk üretim 1 Ağustos (2026-07-09)

#### FAZ RECAP-R6 — Musical Journey (✅ backend + UI — 2026-07-11)

> **Bağlam:** Anlatı motoru (24 modül → 256 kombinasyon) Oturum 23'te kodlandı ama HİÇBİR
> yere bağlı değildi (commit 1067038). Girdisi dinleme verisinden türetilmiyor — **MILESTONES
> anketiyle SORULUYOR** (`rosso-recap-module.md` §5.1). Eksik olan tek fonksiyon değil,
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

### FAZ PLAYLIST — Otomatik + Manuel Top Playlist (🤖 AGENT — 2026-07-09, UYGULANIYOR)

> **Envanter (2026-07-09):** Otomatik playlist sistemi HİÇ ÇALIŞMAMIŞ — 3 kopuk halka:
> (1) `get_top_tracks_for_rule` RPC hiç yazılmamış (rules.py onu çağırıyor), (2) cron
> tetikleyici yok (pgmq kaldırılınca koptu), (3) yıllık/isim/manuel eksik. Motor kodu
> (rules.py, auto_playlist_generator.py Python yazıcıları) + UI + `auto_playlist_rules`
> tablosu VAR. Next.js `migration/engine.ts` de platform playlist yazabiliyor (manuel için).
>
> Kararlar (2026-07-09): opt-in (`enabled`); aylık+yıllık hazır ayar; isim aylık
> "Mayıs - 2026" / yıllık "2025" (Top-N isimde YOK); dil şimdilik TR; manuel = tarih
> aralığı + şarkı sayısı + platform, çok dinlenenden aza. Recap'ten AYRI cron.

- [x] Migration 0055: `get_top_tracks_for_rule` RPC (tracks JOIN, play_count DESC, IDOR guard) + `name_format` default '{month} - {year}'
- [x] Worker: cron entry `app.cron.auto_playlist` → `run_auto_playlist_job`; `top_year` (Ocak'ta önceki yıl); isim "Mayıs - 2026"/"2025"
- [x] Manuel: `lib/playlists/generate.ts` (aralık+sayı+platform, engine.ts yazıcıları export) + `POST /api/playlists/generate`
- [x] UI: `/playlists` `ManualPlaylistCreator` (hazır aralık + serbest tarih + sayı + platform + canlı isim önizleme)
- [x] Doğrulama: type-check 0, build OK, worker 428 pass, canlı RPC doğru sıralı
- [ ] **Efendim:** Railway cron ekle (`python -m app.cron.auto_playlist`, `0 4 1 * *`)
- [ ] **Efendim:** kendi hesabınla playlist sayfasından manuel oluşturmayı test et (gerçek OAuth yazma)

---

### FAZ G (devam) — Worker Sağlamlaştırma (✅ büyük ölçüde tamamlandı)

- [x] Export timeout fix (Spotify lookup kaldırıldı)
- [x] Stale-job recovery (15 dk `processing` → `queued`)
- [x] `insert_tracks_batch` 42702 ambiguity fix (migration 0016)
- [x] Genre enrichment Deezer+Last.fm'e geçiş (Spotify terk edildi)
- [x] `export-system.md` güncellendi (bu oturumda)
- **Bekleyen:** Genre enrichment tamamlanma doğrulaması — `tracks.genres IS NOT NULL` sayısı 11.227'ye ulaşınca `genre_pending` otomatik temizlenir.

**Önkoşul:** Yok — devam ediyor.

---

### FAZ EXPORT-V2 — Account Data + Technical Log Worker Genişletmesi (🤖 AGENT)

Detay: `docs/engineering/export-system.md` → "Genişletilmiş Export Mimarisi" bölümü
Veri analizi: `docs/specs/spotify-data-spec.md`
Özellik kilitleri: `docs/specs/data-feature-relations-spec.md`

**Kapsam:**

- `export_jobs` tablosuna `export_type` alanı eklenir (migration)
- `process_export.py`'a `detect_zip_type()` fonksiyonu eklenir
- 3 ayrı parser branch: `process_streaming_export()` (mevcut), `process_account_data()` (yeni), `process_technical_log()` (yeni)
- Yeni DB tabloları (migration): `liked_songs_events`, `playlist_track_events`, `car_sessions`, `user_export_signals`
- Hard-discard güvenlik kapısı (whitelist dışı dosyalar atlanır, kimlik dosyaları parse edilmeden silinir)
- UI: Settings sayfasına 3 ZIP tipi açıklaması + özellik kilidi bildirimleri

**Öncelik sırası (agent'a direktif verilirken):**
1. `detect_zip_type()` + `export_type` migrasyonu
2. `liked_songs_events` tablosu + `AddedToCollection`/`RemovedFromCollection` parser
3. `user_export_signals` tablosu + `Wrapped2025`, `YourSoundCapsule`, `Inferences` parser
4. `playlist_track_events` + `car_sessions` tabloları + parser'ları
5. UI özellik kilidi bildirimleri

**Önkoşul:** Migration altyapısı çalışıyor, Railway deploy aktif.

**Düzeltme (2026-06-30, TDD):**
- [x] Account/Technical Log parser'ları gerçek Spotify export formatına çekildi
  (`message_item_uri`, `timestamp_utc`, `message_is_car_connected`,
  `message_playlist_title`/`message_daypart`, `message_title`, Inferences
  `Interest | Music |` prefix). Eski tahmini alanlar (`uri`/`timestamp`/...)
  hatalıydı → 0 kayıt işliyordu. Gerçek-format fixture'lar `worker/tests/fixtures/`.
- [x] Mixed ZIP desteği: `run_one_export` streaming + yan-veri birlikte işler.
- [x] zip_detect techlog kanıtı `message_*` alanlarına geçti.
- [x] Doğrulama: 166 test geçti (sıfır regresyon). Yeni migration GEREKMEDİ
  (tablolar 0005'te hazırdı). Detay: log 2026-06-30, plan
  `docs/superpowers/plans/2026-06-30-account-techlog-parser-duzeltme.md`.

---

### FAZ P1 — Spotify Playlist Sync (🤖 AGENT + 🙋) not: 27 haziran günü manuel denetimde agent yapacak.

Detay: `docs/design/playlist-tasi-feature.md`

Backend `/api/playlists/sync`, `playlists` + `playlist_tracks` tabloları, sync stratejisi, Playlist UI + Taşı UI.

**Önkoşul:** Spotify token aktif, `/me/playlists` Dev Mode'da açık.

---

### FAZ P2 — Spotify Real-Time Veri (🤖 AGENT + 🙋) not: 27 haziran günü manuel denetimde agent yapacak.

`/me/player/recently-played` polling — worker'a yeni job tipi, dedup mevcut unique index üzerinden.

**Önkoşul:** Spotify Extended Access (önce test, sonra başvuru) veya Dev Mode'da doğrulanmış.

---

### FAZ P3 — YT Music Dinleme Geçmişi (🤖 AGENT + 🙋) not: 27 haziran günü manuel denetimde agent yapacak.

`ytmusicapi.get_history()` entegrasyonu. ISRC eksikliği için Last.fm artist+title yolu. Fail-safe zorunlu.

**Önkoşul:** YT Music OAuth aktif.

---

### FAZ P3.5 — YT Music OAuth: Device-Code Akışına Geçiş (🤖 AGENT + 🙋) not: canlı test sırasında bulundu (2026-07-04), Efendim onayladı.

**Kök neden (canlı keşif):** Mevcut `yt-music/connect`/`callback` route'ları standart web
redirect (`authorization_code`) OAuth flow'u kullanıyor. Ama `ytmusicapi` kütüphanesi
(1.12.1) yalnızca **Device Authorization Grant** (TV/Limited-Input client tipi) ile
uyumlu — web redirect flow'uyla alınan token'lar `ytmusicapi`'nin `create_playlist`,
`add_playlist_items` gibi yazma çağrılarında "400 Bad Request: invalid argument"
veriyor (kütüphane genelinde bilinen sorun, GitHub #676/#682). TV/Limited-Input
client'ı web redirect_uri ile denendi → Google "loopback flow blocked" hatasıyla
tamamen reddetti. Yani **iki client tipi de aynı anda web flow + ytmusicapi ile
çalışamaz** — köklü bir mimari uyumsuzluk.

**Çözüm:** `yt-music/connect` akışını device-code flow'a taşı:
1. Worker'da `/yt/oauth/device/start` — `credentials.get_code()` çağırır,
   `{device_code, user_code, verification_url, interval}` döner.
2. Next.js connect sayfası kullanıcıya `user_code` + `verification_url` gösterir
   (buton yerine "şu adrese gidin, şu kodu girin" ekranı).
3. Worker'da `/yt/oauth/device/poll` — `credentials.token_from_code(device_code)`
   dener; kullanıcı henüz onaylamadıysa "authorization_pending" döner, Next.js
   tarafı `interval` saniyede bir polling yapar.
4. Onaylanınca gelen token (access_token + refresh_token) mevcut şifreleme
   (`encrypt`) ile `platform_connections`'a yazılır — DB şeması değişmiyor.
5. Yeni TV/Limited-Input client (`725879402492-st6mlp1nqnslredv7vh09ckuai22jtqg...`)
   Railway + `.env.local`'de zaten güncellendi (2026-07-04), device flow ile kullanılacak.

**TDD zorunlu:** worker `/yt/oauth/device/*` endpoint testleri + Next.js polling UI testi.
Sıfır regresyon: mevcut YT Music kullanıcıları (varsa) yeniden bağlanmalı.

**Uygulandı** (2026-07-04, commit 65f7897 + f1829a6): device-code akışı canlıda
çalışıyor, kullanıcı gerçekten bağlandı (DB doğrulandı). Ama **playlist oluşturma
hâlâ başarısız** — device-code token ile bile `ytmusicapi.create_playlist()` "400
Bad Request: invalid argument" veriyor. Debug ile kanıtlandı: `ytmusicapi`,
resmi YouTube Data API v3 DEĞİL, `music.youtube.com/youtubei/v1/playlist/create`
(ters mühendislikle bulunan, resmi olmayan bir iç web API) çağırıyor — Google bu
iç API'yi OAuth token'larla artık kabul etmiyor (GitHub #676/#682/#921, kütüphane
topluluğunda da çözülmemiş, "yt-update" etiketli sunucu tarafı bir değişiklik).
Yani device-code'a geçiş gerekliydi (OAuth token'ın kendisi artık doğru) ama
`ytmusicapi`'nin yazma çağrıları kütüphane seviyesinde kırık — bizim kodumuzda
düzeltilecek bir şey kalmadı.

**Önkoşul:** Yok, hemen başlanabilir.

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

**NotebookLM soru seti + karar özeti** (`docs/superpowers/plans/2026-07-04-yt-music-official-api-soru-seti.md`):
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

### FAZ P6 — Taste Modeli (🤖 AGENT ağırlıklı) not: agent direkt yapabilir.

> **Durum (2026-07-07):** ÇEKİRDEK CANLIDA. P6.0–P6.8 + P6.11 uygulandı, Vercel
> production'a deploy edildi (commit `3537189`). `/taste` sayfasında iki şerit
> (Şu An / Değişmeyenler) + katmanlı kimlik rozetleri canlı. Migration'lar
> 0032–0039 Supabase'de; worker `taste_runner`+cron kodu hazır (Railway servis
> kaydı bekliyor). BEKLEYEN (Efendim'e bağlı): P6.9/6.10 tam UI (görsel onay +
> L3 verisi), E4/E5/E6 kimlik kelime kürasyonu (zevk kararı), Railway cron kaydı.
>
> Tasarım otoritesi: `docs/vision/rosso-social-media.md` MODÜL 1 (§1.1–1.14).
> Motor mimarisi (Postgres RPC) + tablolar: `docs/vision/rosso-technical.md` §Taste.
> İlgili hafıza: `taste-model-evergreen-iki-serit`, `taste-davranissal-katman`,
> `taste-zip-skalerleri`, `taste-uc-katman-buyuyen-kimlik`, `taste-ui-kararlari`,
> `taste-motor-mimari`, `taste-identity-katmanli`.

**Önkoşul:** `tracks.genres` dolu — katalog yeniden-işleme, **ağırlıklı kapsama %90**
eşiğine ulaşmalı (en çok dinlenen şarkıların %90'ı işlendi). Tam %100 şart değil.

**Adım sıralaması (katalog dolunca):**

- [x] **P6.0 — Tür vektörü kuru testi (kod öncesi son doğrulama).** Katalog %90'a
  ulaşınca Efendim'in verisiyle SQL kuru test: tür rollup (şarkı→sanatçı→tür),
  L2-normalize, dinleme-oranlı ağırlık, **entropi** `H=-ΣP·log₂P`, baskın tür.
  Sonuç Efendim'e gösterilir, mantıklıysa koda geçilir. (Genre-bağımsız kısımlar —
  iki şerit, evergreen, davranışsal katman — zaten test edildi ✅.)

- [x] **P6.1 — DB şeması (migration).** `user_track_weights` (decay + evergreen 2×,
  eşik ≥40/2yıl), `user_genre_vectors` (pgvector, HNSW için hazır), `user_taste_profile`
  (entropi, mainstream, exploration, identity kelimeleri, davranışsal skalerler),
  `user_top_strips` (iki şerit: `top_now` decay + `top_evergreen`). Olgunluk yüzdesi
  kolonu. RLS. `db:types` güncelle.

- [x] **P6.2 — Taste engine çekirdeği (TDD, genre-bağımsız).** Şarkı ağırlığı
  `Σ(completion% × decay)`, decay `0.5^(ay/3)` sabit 3ay, evergreen tespiti
  (≥40/2yıl → decay muaf +2×), iki şerit hesabı. **completion% proxy** (duration_ms
  boş olduğundan `reason_end='trackdone'` + ms_played; duration dolunca gerçek).
  Kapılar (tekrar<10, ≥%70 sevilen).

- [x] **P6.3 — Davranışsal katman (TDD).** `play_events`'ten 6 skaler
  (kararlılık/sabırsızlık/shuffle/tamamlama/gün ritmi/coğrafya) → `user_taste_profile`.
  KVKK: ham log değil aggregate. Exploration rate.

- [x] **P6.4 — Tür vektörü + entropi (TDD).** Rollup, L2-normalize, dinleme-oranlı;
  entropi/baskın tür. `user_genre_vectors`'e yaz. **Olgunluk=ağırlıklı kapsama %90**
  hesabı + kısmi DNA durumu (eşik altı da yazılır, "hesaplanıyor %X" için).

- [~] **P6.5 — Identity kelimeleri (TDD, deterministik).** Kural tablosu §1.8
  (entropi/mainstream/baskın tür/ritim → persona). Estetik ilke (İlke 1: melankoli
  estetik evet/klinik hayır). Son cümle opsiyonel LLM cila (sınıflandırma değil).
  → **KISMEN:** E1 Davranış / E2 İlişki / E3 Ritüel eksenleri canlı (Efendim+Claude
  elle kürasyon, "Derin·Gel Git·Daimi" doğrulandı). **E4 Zevk / E5 Estetik / E6
  Kürasyon** kelime kürasyonu Efendim'in zevk kararını bekliyor (altyapı hazır).

- [x] **P6.6 — Mainstream-ness + L3 fallback (iskelet).** L3 varsa `Wrapped.party.avgTrackPopularity`;
  yoksa `NULL` (dürüst — proxy yok). Katman-farkında hesap. L3 gelince otomatik dolar.

- [x] **P6.7 — Materializasyon cron.** Top-20/Top-5 (iki şerit) **haftalık** +
  histerezis ~%10 (§1.9). `hidden_set` desteği. `refresh_user_taste` orkestratör
  (tüm RPC zinciri tek çağrı) + worker `taste_runner`+`cron/taste_refresh` (5 TDD test).
  0039 migration: `pipeline_runs` run_type CHECK'e `taste_refresh` eklendi.
  **Railway servis kaydı bekliyor** (kod hazır: `python -m app.cron.taste_refresh`).

- [x] **P6.8 — UI: iki şerit bileşeni + kimlik rozetleri.** `analytics/taste-profile.ts`
  (RPC tablolarından okuma: `getTasteProfile`/`getTopStrips`/`getGenreVector`). Yeni
  "Şu An / Değişmeyenler" yan yana bileşen (`two-strips.tsx`; mobil alt alta, yatay
  scroll yok) + `identity-badges.tsx` (katmanlı rozetler + büyüyen-kimlik ipucu).
  `/taste` sayfasına bağlandı, mevcut basit bileşenler alta korundu.

- [ ] **P6.9 — UI: kademeli açılım + katman farkındalığı.** (Efendim görsel onayı bekliyor.) GenreDNA "hesaplanıyor
  %X" rozeti + kısmi türler (§1.14-C). L1 kilitli-önizleme + Spotify uzun-vade top
  (§1.14-B). Davranışsal katman kartı. Tek akıllı yükleyici (ZIP L2/L3 otomatik
  algıla, §1.14-A) — `spotify-export.tsx` + zip_detect genişletme. Design otoritesi:
  `docs/design/` (dark-first/Bento/8pt/monospace/AI-slop-yok).

- [ ] **P6.10 — L3 seviye atlama UI.** (L3 verisi bekliyor.) L3 işlenince kutlama toast + yeni rozet
  vurgusu (Sessiz Küratör, mainstream ekseni, "Spotify seni X görüyor"), §1.14-F.
  Onboarding'de üç katman tanıtımı (§1.14-E).

- [~] **P6.11 — Doğrulama + Efendim canlı inceleme.** type-check/lint/test/build
  sıfır regresyon ✅ (worker 403/403, TS 220/220, build ✅); commit `3537189` +
  Vercel production deploy ✅; log + docs güncellendi ✅. **Efendim'in canlı profil
  incelemesi bekliyor** (`/taste` sayfası production'da hazır).

**Not:** duration_ms/isrc/release_year DB'de boş (import eksiği). P6.2 proxy ile
başlar; gerçek completion/era için ZIP `Extended Streaming History`'den backfill
ayrı bir iş (FAZ EXPORT-V2 veya P6 içi opsiyonel adım) — Efendim'le zamanlanır.

---

### FAZ SOCIAL — Sosyal Platform Modülü (🤖 AGENT, subagent'lerle) — Rosso'nun son era'sı

> **Durum (2026-07-08):** ✅ **UÇTAN UCA İNŞA EDİLDİ** (S1-S7 tamam). Migration 0042-0050
> canlıda; UI (/onboarding, /u/[username], /discover, /messages, /settings/privacy) + nav +
> profil aksiyonları bağlı. Doğrulama: type-check ✅ build ✅ test 226/226 ✅ (lint yalnız
> pre-existing hata). Efendim canlı test edip iteratif düzeltecek → sonra recap modülü.
> Spec: `docs/superpowers/specs/2026-07-08-social-media-modulu-spec.md`.
> Otorite kararlar: `docs/vision/rosso-social-media.md` (Modül 1-4 + EK A/B). Efendim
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
  verinin kesişimi incelendi; uygulanabilir sinyal tasarımı `docs/specs/match-alghorithm-reviev.md`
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

Spec: `docs/specs/recap-redesign-spec.md` (Efendim tam onay verdi).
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

Spec: `docs/specs/musical-journey-redesign.md` · Rapor:
`docs/research/Technical Integration Blueprint...md` · Efendim'in işleri:
`docs/specs/efendim-eylem-listesi.md`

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

### FAZ YT-2 — Taşıma kuyruğu + plan limitleri (🤖 AGENT — SIRADA)

**Efendim'in kararı:** Kota, YouTube'un sınırı gibi DEĞİL, **Rosso'nun plan limiti**
gibi sunulacak. **Pro: 65 şarkı/gün · Free: 30 şarkı/gün.**
Uğur Acıelma + Ferzan Özbal → **kalıcı olarak en yüksek plan**.

⚠ **İki tavan var** (kritik):
1. **Plan limiti** — kullanıcı başına, kullanıcıya **görünür**
2. **Uygulama havuzu** — YouTube'un ~66 şarkı/gün kotası, **tüm Rosso paylaşır**

Havuz boşsa kullanıcı "YouTube kotası" değil, **"Bugünlük kapasite doldu"** görür.
Efendim'in seçimi: **havuz + adil paylaşım** (sabit pay değil — boşta kapasite ziyan olmasın).

- [ ] `user_plans` tablosu (`free`/`pro`); Uğur + Ferzan kalıcı `pro`.
- [ ] `migration_queue` tablosu: playlist, **sıra**, ilerleme, tahmini bitiş, durum.
- [ ] Kota sayacı: kullanıcı **ve** havuz (mevcut `yt_search_quota` üstüne).
- [ ] `engine.ts`: `total > 50 → reddet` kapısını **kaldır**, kuyruğa al.
- [ ] Railway cron: kuyruğu işle (günlük kota kadar), ilerlemeyi yaz. **Efendim onayı gerekli.**
- [ ] UI: taşıma öncesi **"233 şarkı · 4 gün sürer · 15 Temmuz'da hazır"**.
- [ ] UI: bekleyen iş kartı — *"233'ten 65'i taşındı"* + **iptal** + **ertele**.
- [ ] UI: çoklu taşımada **sıra değiştirme** (öne al).
- [ ] ⚠ **Gerçek kapasiteyi ölç**: taşıma 100 birim/arama, ama beğenilen senkronu ve
      diğer işler de aynı havuzdan yiyor → gerçek sayı 66'dan **az** olabilir.
      Kullanıcıya 65 deyip 58'de tıkanmasın.

#### Kota muhasebesi (ölçüldü, 2026-07-12) — birimler nereye gidiyor?

Günlük havuz: **10.000 birim**. Ama fiyatlar **eşit değil**:

| İşlem | Birim | Not |
|---|---|---|
| **`search.list`** | **100** | 🔴 kotanın **%99'unu bu yiyor** |
| `playlistItems.insert` | 50 | |
| `playlists.insert` | 50 | |
| `playlistItems.list` (okuma) | **1** | |
| `videos.list` (kategori) | **1** | 50 video birden |
| `channels.list` | 1 | |

**1 şarkı taşıma = arama (100) + ekleme (50) = 150 birim** → 10.000/150 = **66 şarkı/gün**.

**Okuma işleri ihmal edilebilir:** beğenilen senkronu (1.695 video) toplam **~68 birim**
— havuzun **binde 7'si**. FAZ YT-1'de eklediğim kategori filtresi bunun 34'ü.
Yani *"filtre kotayı yer mi?"* sorusunun cevabı: **hayır, yemez.**

Sayaç doğruluyor: son kayıt **2026-07-04, 45 arama** — 8 gündür 0 (hiç taşıma yapılmadı).

- [ ] 🔴 **EŞLEŞME ÖNBELLEĞİ** (Efendim onayladı — kuyrukla birlikte gelecek).
      Bir şarkı YouTube'da bir kez bulununca `video_id` **kalıcı saklanır**; aynı
      şarkı bir daha **ARANMAZ**. Taşıma **150 → 50 birim** düşer.
      → **66 şarkı/gün → ~200 şarkı/gün (3 KAT)**. 233'lük playlist: 4 gün → **2 gün**.

  ⚠ **Canlı ölçüm iki şeyi düzeltti (2026-07-12):**

  | Sütun | Doluluk | Sonuç |
  |---|---|---|
  | `tracks.yt_video_id` | **0 / 11.692** | **Sütun ZATEN VAR ama hiç YAZILMIYOR!** Motor şarkıyı buluyor, playlist'e ekliyor, video kimliğini **atıyor**. Yarın aynı şarkı yine 100 birim harcayıp aranıyor. Önbellek yarı yarıya hazırmış — **yeni tablo GEREKMİYOR**. |
  | `tracks.isrc` | **292 / 11.692 (%2,5)** | 🔴 Gece "%99'a çıkacak" dediğim dolgu **HİÇ ÇALIŞMAMIŞ** — Railway cron'u henüz kurulmadı. Kod hazır, veri yok. |
  | `tracks.spotify_id` | **2.590 / 2.590 (%100)** | Playlist'teki her şarkıda var. |

  → **Önbelleğin anahtarı ISRC DEĞİL, `tracks.id`.** Her şarkının zaten satırı var;
    `yt_video_id`'yi oraya yazmak yeterli. **ISRC dolgusunu BEKLEMEYE GEREK YOK.**
    (ISRC'ye dayandırsaydım sistem %2,5 doluluğa çarpıp **çalışmazdı**.)
- [ ] **2. arama varyantını ölç**: başarısızlıkta ikinci arama +100 birim yakıyor.
      Gerçekte kaç şarkı kurtarıyor? %5 ise kotayı 2'ye katlayıp %5 kazanmak **kötü takas**.

---

### FAZ UI-4 — Playlist sayfası hero + araç kartları (🎨 TASARIM — 2026-07-12)

**Efendim'in isteği:** Sayfa üstü nefes alsın; taşıma aracı yukarıdan inip
**Araçlar** bölümüne kart olsun.

- [ ] **"Seç ve taşı" üstten KALKSIN** → aşağıdaki **Araçlar** bölümüne kart
      ("Playlist oluştur" / "Otomasyonlar" gibi). Tıklayınca panel açılır.
      *Gerekçe: taşıma sık kullanılan bir iş değil, ama sayfanın en tepesinde
      yer kaplıyor. Aşağı inince hero'ya alan açılıyor.*
- [ ] **Hero**: "Playlist'ler" + alt başlık büyür.
      Desktop → sayılar (103/1/5.679) **başlığın SAĞINDA**.
      Mobil → sayılar **başlığın ALTINDA**.
- [ ] ⚠ **Arama çubuğu + grid düğmeleri + ilk playlist sırası KONUM VE BOYUT OLARAK
      AYNI KALIR** (Efendim'in net şartı) — sayfa açılışında ilk playlist'ler
      görünmeye devam etmeli.
- [ ] Mobilde **yatay scroll olmayacak** (kalıcı ilke — gerçek tarayıcıda ölçülecek).

#### Stil kararı (Efendim seçti, 2026-07-12): **"Sakin Dev" + "Sessiz Şerit"**

- **Başlık: 30px → 72px** (desktop) · **40px** (mobil). Sakin, dergi kapağı gibi —
  bağırmıyor, nefes alıyor.
- **Sayılar: sessiz şerit** — orta boy (24px), krem; etiketler altta küçük ve soluk.
  Başlıkla **yarışmaz**, hero kahraman kalır.
- ⚠ **Yeni font YOK, yeni renk YOK.** Mevcut Rosso dili büyütülüyor, yeni stil icat
  edilmiyor. (`ui-ux-pro-max` skill'i yeni font çiftleri önerdi — **kullanılmadı**:
  soru "hangi font" değil, "mevcut fontu nasıl kahraman yaparım" idi.)
- ⚠ **Ölçek genişletilmeli**: mevcut sistem `--text-5xl` (48px) ile **bitiyor**.
  72px için yeni token gerekiyor (`--text-6xl`). Bu token **global** — eklerken
  diğer sayfaları bozmadığından emin ol.
- Kontrast **ölçülecek** (göz kararı değil — bkz. gece paleti dersi, ≥4.5:1).

---

## BUGÜNÜN GÖREVLERİ (2026-07-14, güncel durum)

> Sabah etiketlendi. Akşam: 1–2 büyük ölçüde bitti; #7 tanım kapandı.

1. **Recap + Journey** — büyük revizyon ✅ (9:16 export hariç); tabir listesi ayrı.
2. **Kalıcı görsel altyapı** — ✅ lazy cache (0084).
3. **Zıt-kutup + filtre + social test** — tanım ✅ **V1=D** (`karar-7-…`); **FAZ 2 kod bekliyor**.
4. **Admin panel ayrı servis** — hâlâ açık.
5. **Mobil uygulama** — #8, Plan Mode; sıfır teknik karar.

---

## EFENDİM'İN NOTLARINDAN ÇIKAN FAZLAR (2026-07-12, arka plan rehberi incelemesi)

> Kaynak: `docs/ROSSO-ARKA-PLAN-REHBERI.md` — Efendim baştan sona okuyup 8 not ekledi.
> **Sıra kararı:** önce FAZ YT-2 UI (bugünkü iş), sonra EŞLEŞME-V2 (önce mevcut motor ölçülecek).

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

### FAZ EŞLEŞME-V2 — Üç kulvar + filtreler + öneri motoru (🧠 BÜYÜK, tasarım önce)

**NOT 1 (Efendim) — kulvarlar ayrı sıralanır, ORTALAMA ALINMAZ:**
Şu an 3 örtüşme (Şu An / Değişmeyenler / Nadir Ortak) toplanıp ortalanıyor.
Efendim: her tip **kendi içinde** sıralanmalı, en yüksek skorlular gösterilmeli,
**tipi belli olmalı**. Örnek: 6x nadir-ortak, 5x şu-an, 4x değişmeyenler… hepsi
heterojen listede en yükseğe göre dizilir. Bazen 5 eşleşmenin hepsi tek tipten
çıkabilir — sorun değil, daha karakteristik. "Ağırlık ne olsun" sorunu ortadan kalkar.
- [ ] **Önce:** mevcut motoru canlı veriyle ölç/anlat (`pair_match_score`,
      `get_match_slots`, `_affinity_pct`) — Efendim'in kararı.
- [ ] Üç kulvar ayrı sıralama tasarımı → onay → kod.

**NOT 2 (Efendim) — filtreler + öneri motoru:**
- [ ] **Filtreler** (havuzu daraltır): yaş aralığı · şehir · cinsiyet · ilgi alanı.
      Her biri tek tek seçilebilir. ⭐ **Özel istek:** karşı tarafta **kendinde
      OLMAYAN** ilgi alanı isteyebilme (erkek kullanıcı "makyaj ilgi alanı olsun" der).
- [ ] **Öneri motoru** (eşleşmeden AYRI): "zıt kutuplar çeker" + takip/takipçi ağı.
      Kimseyi takip etmeyen için **fallback: müzik-zıtlığı**. Filtreler burada da
      geçerli (yaş/şehir/cinsiyet) ama **ilgi alanı filtresi YOK** (Efendim).
- [ ] Buz kırıcılar, okul, yaş, şehir metrikleri social modüle dahil.

### FAZ ADMIN-V2 — Kontrol kulesi (NOT 5) (🛠️ backend+UI)
**Efendim:** Admin her şeyi görebilmeli+yönetebilmeli. **Rosso çökse/hata verse
bile admin paneli ÇALIŞIR olmalı** — hataları görebilmeliyiz. Kullanıcı sayısı
artınca baş edebilmek için iyi planlanmalı. UI: sade, odaklı, hiyerarşik, şatafatsız.
- [ ] Dayanıklılık: Rosso down olsa bile admin ayakta (ayrı hata sınırları).
- [ ] Ölçeklenebilir kullanıcı/iş/hata görünürlüğü.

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

### FAZ GÜVENLİK-FABLE5 (NOT 3+4) (🔒 backend bitince)
**Efendim:** Fable 5 ile güvenlik acı derslerine + kırılgan noktalara bak.
Reverse engineering + olası senaryo testleri → bulgulardan sertleştir.
**Ne zaman:** backend tamamlanınca, dış servisler (SMTP mail, KVKK) bitince.
İlgili: [[feedback_security_audit_fable5]], [[isrc-fable5-yeniden-yapilandirma]]

---

## TEKNİK BORÇ (Ürün canlıya çıktıktan sonra)


| Madde                             | Tetik                            |
| --------------------------------- | -------------------------------- |
| Spotify Extended Access başvurusu | İlk 10 gerçek kullanıcı          |
| TimescaleDB geçişi                | `play_events` 10M+ satır         |
| CI/CD migration otomasyonu        | GitHub Actions billing çözülünce |
| Railway çoklu replica             | Concurrent kullanıcı yükü        |
| AcoustID entegrasyonu             | Entity resolution son çare       |


---

## REFERANS DOSYALAR


| Dosya                                               | İçerik                                       |
| --------------------------------------------------- | -------------------------------------------- |
| `docs/design.md`                                    | Tasarım giriş — `design/` haritası           |
| `docs/design/rosso-design-system.md`                | Rosso özgü token, Bento, motion              |
| `docs/design/tokens/colour-palettes.md`             | Tüm app + genre palet token'ları (güncel)    |
| `docs/vision/rosso-identity.md`                     | Ürün kimliği, ilkeler, marka tonu            |
| `docs/vision/rosso-technical.md`                    | Stack, mimari, API yüzeyi, veri modeli       |
| `docs/vision/rosso-social-media.md`                 | Sosyal platform mimari kararları (Modül 1–4) |
| `docs/vision/rosso-recap-module.md`                 | Recap & Musical Journey modül kararları      |
| `docs/plans/active/ui-improvement-plan.md`          | UI iyileştirme alt-planı (FAZ UI-A–E)        |
| `docs/design/playlist-tasi-feature.md`              | Playlist/Taşı özellik detayları              |
| `docs/platform-dev-docs/shared/database-schema.md`  | DB şema dokümantasyonu                       |
| `docs/platform-dev-docs/spotify/critical-points.md`  | Spotify Dev Mode kısıtları                   |
| `docs/specs/spotify-data-spec.md`                   | Spotify ZIP tipleri, seçilen dosyalar, API, DB yapısı |
| `docs/specs/data-feature-relations-spec.md`         | 3 aşamalı veri yolculuğu + özellik kilidi tabloları |
| `docs/specs/2026-06-28-spotify-export-veri-rehberi.md` | Tam ZIP içerik analizi ve dosya damgaları |
| `docs/engineering/export-system.md`                 | Worker mimarisi, 3 ZIP tipi, pipeline detayı |


