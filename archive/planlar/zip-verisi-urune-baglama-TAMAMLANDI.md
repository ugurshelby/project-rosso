# FAZ ZIP-ÜRÜN — Faz kilidi + Account Data/Technical Log verisini ürüne bağlama

> ## ✅ TAMAMLANDI — 2026-08-02
>
> Altı paketin tamamı uygulandı. Migration **0176-0193**, 12 commit,
> 1 kalibrasyon scripti. Doğrulama: JS 383/383 · worker 635/635 · build 0 ·
> migration 0001-0193 boşluksuz.
>
> **⚠ Bu belge artık ARŞİV — otorite değil.** Buradaki sayılar uygulama
> anındaki ölçümlerdir; bir işe başlarken §6.1 gereği **yeniden ölçülmeli.**
>
> ### Plan bu üç yerde saptı (uygulamada düzeltildi)
>
> | Plan diyordu | Ölçüm gösterdi |
> |---|---|
> | A4 "Gözden Kaçırdıkların 1.271" | **218** |
> | A4 "Tozlu Raflar 326" | **137** |
> | A9 "shuffle verisi %99,5" | **%99,41** |
>
> ### Planın söylemediği, ölçümün bulduğu
>
> - **A1/A8 eşleştirmesi kısmi:** Spotify export'unda playlist URI'si yok;
>   112 listeden **30'u** eşleşiyor (ad VEYA URI ile).
> - **A9 ve A13.9 zaten bağlıymış:** `behavior_similarity` shuffle'ı kullanıyordu,
>   ikinci kez eklemek çift sayma olurdu.
> - **A12/A13.9 motora bağlanamaz:** iki tarafı da veriye sahip çift YOK
>   (33 kullanıcıda 1 Inferences). Koşullu ağırlıkla hazır bekliyor.
> - **8 günlük veri boşluğu:** ZIP 23 Haz'da bitiyor, canlı API 2 Tem'de
>   başlıyor. A10 bunu buldu ve görünür kıldı.
>
> ### Yapılmayan tek madde
>
> **A13.8** (dinleme dönemi metaforu) — planın kendi şartı gereği:
> *"listeningAge algoritması çözülmeden yapılmaz."* Ham veri
> `{listeningAge: 41, windowStartYear: 2000, decadePhase: "early"}`;
> 41'in ne olduğu bilinmiyor. **Karar Efendim'in.**
>
> Ayrıntılı oturum kaydı: [`logs/2026-08-02.md`](../../logs/2026-08-02.md)

---

> **Kararlar kapalı, kod bekliyor.** Karar spec'i 2026-07-29'da tamamlandı
> (A1–A13 onaylı, B1/B4/B9/B10 vazgeçildi) ve bu plana dönüştürüldü.
> **Tam gerekçe + ölçümler:** [`../reference/zip-verisi-karar-gerekceleri.md`](../reference/zip-verisi-karar-gerekceleri.md)
> **Ek kataloglar:** [`../decisions/inferences-katalog.md`](../decisions/inferences-katalog.md) (A12) ·
> [`../decisions/wrapped2025-katalog.md`](../decisions/wrapped2025-katalog.md) (A13)
>
> **Sıra bağlayıcıdır.** P0 → P1 → … kronolojik uygulanır; P0 bitmeden diğerleri
> başlamaz (faz kilidi olmadan her özellik "boş kart" gösterme riski taşır).
> Plan bittiğinde her şey hazır olmalı — ara sürüm/etiket yok.

---

## Faz tanımı (Efendim'in katman dili, 2026-07-29)

| Faz | Koşul | Kullanıcı görür |
|---|---|---|
| **1** | Kayıt + profil (bağlantı yok) | Hoş geldin, profil, ayarlar |
| **2** | + Spotify OAuth bağlı | Canlı API verisi, playlist'ler, beğen/kaldır (A5) |
| **3** | + **Streaming History ZIP** işlendi | `/gecmis`, `/recap`, `/taste`, `/journey`, `/mood`, shuffle (A9) |
| **4** | + **Account Data ve Technical Log ZIP** (**ikisi birlikte**) | A1–A4, A6–A8, A10–A12 |

**Faz 4 kuralı:** tek ZIP yeterli değil → `partialPhase4` bandı ("bir dosya daha
gerekiyor"), özellik açılmaz.

---

## ⚠ Canlı gerçek (2026-07-29 ölçüldü, §1.5)

**Test matrisi zaten canlıda mevcut** — dört fazın da gerçek kullanıcısı var:

| Kişi | Spotify | play_events | ZIP-2 sinyalleri | Doğal faz |
|---|---|---|---|---|
| uguracielma1@gmail.com | ❌ | 0 | 0 | **1** |
| Ferzan | ✅ | 124.893 | 0 | 3 → *test için 2'ye indirilecek* |
| Yankı | ✅ | 77.312 | 0 | **3** |
| Uğur (Efendim) | ✅ | 124.182 | 3.005 / 7.614 / 7 | **4** |

**Faz 4 verisi bugün TEK kullanıcıda.** Sonuçları:
- Her özellik veri yoksa görünmemeli (boş kart yasak — faz kilidinin varlık sebebi).
- ⚠ A4 eşikleri (1.271 / 326 / 1.500) tek kişiden kalibre; ikinci Faz-4
  kullanıcısı gelince yeniden ölçülmeli.

### Ölçülen kod gerçekleri (plan bunlara dayanıyor — varsayım değil)

| Bulgu | Sonuç |
|---|---|
| `platform_connections.export_imported` **üç kullanıcıda da `false`**, API'de dönüyor ama **hiçbir UI tüketmiyor** | Bayrak güvenilmez → faz **hesaplanacak** |
| `export_jobs.export_type` Ferzan+Uğur'un eski işlerinde **NULL** (alan sonradan eklendi) | Faz hesabı yalnız bu alana dayanamaz |
| Dashboard boş-durum kriteri: `dashStats.uniqueTracks > 0` → doğrudan `play_events` | Faz 3 sinyali = `play_events` varlığı |
| Faz-bağımlı sayfalar: dashboard (4 dosya), recap (5), journey (1) | Kilit noktaları belli |
| `src/content/phases.ts` **yok** | P0'da yeni dosya |
| Navigasyon: `src/components/nav/nav-config.ts` (`NAV_ITEMS` + 2 mobil liste) | Menü gizleme tek yerden |
| Worker ZIP `completed` → `refresh_after_import` (`worker/app/cron/export.py:116`) | Faz geçişi buraya bağlanır |

---

## ✅ P0 — FAZ KİLİDİ (TAMAMLANDI 2026-07-29)

> Uygulandı ve canlıda doğrulandı. Migration **0149** (`user_phase` RPC +
> `user_phase_overrides`) ve **0150** (`user_phase_announcements` +
> `mark_phase_announcement`). Kod: `src/lib/phase/` · `src/components/phase/` ·
> `src/content/phases.ts`.
>
> **Canlı doğrulama:** 4 katman matrisi çalışıyor — uguracielma1=1 · **Ferzan=2
> (override, `natural_phase`=3)** · Yankı=3 · Efendim=4. Ferzan'ın **124.893
> play_events + 74 recap'i yerinde** (hiçbir satır silinmedi). IDOR guard canlı
> sınandı: `authenticated` rolüyle başkasının fazı → `forbidden`.
> **Doğrulama:** type-check 0 · web 311/311 (12 yeni faz testi) · build EXIT 0 ·
> lint 0.

<details>
<summary>Uygulanan adımların dökümü</summary>

## 🔴 P0 — FAZ KİLİDİ (ilk adım, diğerlerinin ön koşulu)

> Efendim: *"Faz kilidi ve katman mantığı planın ilk adımı olsun; DB'den hangi
> kullanıcı hangi katmanda takip edilebilsin, UI ona göre şekillensin. Ferzan
> için de bir şey silmemize gerek kalmaz."*

### P0.1 — DB: faz hesaplama (tek doğruluk kaynağı)

- [x] **`user_phase(user_id)` RPC'si** — fazı **canlı veriden hesaplar**, bayrağa
      güvenmez. Kural sırası (yukarıdan aşağı ilk eşleşen):
      - `EXISTS(liked_songs_events ∪ playlist_track_events ∪ user_export_signals)` **→ 4**
      - `EXISTS(play_events)` **→ 3**
      - `EXISTS(platform_connections WHERE platform='spotify' AND is_active)` **→ 2**
      - aksi → **1**
      ⚠ `export_jobs.export_type` NULL olabildiği için **birincil ölçüt değil**;
      yalnız `partialPhase4` ayrımında yardımcı sinyal.
- [x] **`user_phase_overrides` tablosu** — `user_id` PK, `forced_phase int`,
      `reason text`, `expires_at timestamptz NULL`, `created_at`.
      Amaç: test/hata ayıklama için fazı elle sabitlemek. **Veri silmeden**
      Ferzan'ı Faz 2'de göstermenin yolu budur.
      §1.66: `SET search_path=public` + `GRANT EXECUTE ... TO authenticated, service_role`.
- [x] RPC override'a saygı duyar: override varsa (ve süresi dolmadıysa) o döner.
- [x] **Doğrulama:** 4 kullanıcıda canlı sorgu → beklenen fazlar (1/2/3/4) çıkmalı;
      override'lı ve override'sız ayrı ayrı ölçülür.

### P0.2 — Sunucu: `PhaseState` tek kaynak

- [x] `src/lib/phase/read.ts` — `getPhaseState(userId)`: `{ phase, capabilities,
      partialPhase4, processing }`. **`cache()`'li** (her sayfada tekrar sorgu yok).
- [x] `capabilities` **türetilmiş bayraklar** (sayfalar faz numarası yerine bunu okur):
      `canSeeRecap`, `canSeeTaste`, `canSeeHistory`, `canSeeMood`, `canSeeJourney`,
      `canLikeTracks`, `canSeeLikedSongs`, `canSeePlaylistTimeline`, `canSeeCar`.
- [x] `(dashboard)/layout.tsx`'e bir kez enjekte edilir (kullanıcı+bağlantı verisi
      zaten orada okunuyor — ek ağ turu yok, §performans).

### P0.3 — UI: faza saygı

- [x] **Navigasyon** (`nav-config.ts`): kilitli sayfalar menüde **görünmez**
      (`NAV_ITEMS` + `MOBILE_NAV_ITEMS_DATE` + `_MUSIC` üçü birden).
- [x] **Sayfa guard'ı:** kilitli rotaya doğrudan URL ile gidilirse boş/bozuk ekran
      değil, **açıklayıcı durum** ("Bu bölüm Streaming History dosyanı yükleyince
      açılır") + `/data`'ya yönlendiren eylem.
- [x] Dashboard: `hasData` kontrolü `capabilities`'e bağlanır (bugün doğrudan
      `uniqueTracks > 0`).
- [x] **Ara durum bantları:** `processing` (ZIP işleniyor) · `partialPhase4`
      (bir dosya eksik) · `failed`.
- [x] Katman: **Dashboard** (§4.5) — token/8pt/≥44px hedef/`prefers-reduced-motion`
      uygulandı. ⏳ `rosso-frontend` müfettiş denetimi + Efendim'in görsel onayı KALDI
      (§4 — ekran görüntüsü Efendim'den).

### P0.4 — Ferzan'ı Faz 2'ye indir (test kurulumu, **veri silinmez**)

- [x] `user_phase_overrides`'a Ferzan için `forced_phase=2`,
      `reason='4 katman test matrisi — Efendim, 2026-07-29'`.
- [x] **Doğrulama:** Ferzan'ın 124.893 `play_events` + 74 recap + 3.167
      track_weights **yerinde durmalı**; yalnız UI'da görünmemeli.
- [x] **Yan etki kararı:** cron'lar override'a BAKMAZ — `user_phase` yalnız okuma
      katmanında kullanılıyor, worker hiçbir yerde çağırmıyor (ölçüldü). Yani
      Ferzan'ın recap/taste verisi güncel kalır, sadece UI gizler. Override
      kalkınca hiçbir yeniden-işleme gerekmez.
- [x] Test bitince override silinir → Ferzan anında Faz 3'e döner.

### P0.5 — Faz geçişi + bilgilendirme paneli

- [x] **`user_phase_announcements` migration** — hangi kullanıcı hangi faz
      duyurusunu gördü; snooze 24s, `content_version`.
- [x] **Panel bileşeni** — desktop overlay / mobil sheet, carousel.
      ♿ focus trap · `prefers-reduced-motion` · Esc/overlay ile kapatma.
      Panelde **yalnız var olan route'lara** link (kırık link yasak).
- [x] **`src/content/phases.ts`** (yeni dosya) — faz metinleri tek yerde.
- [x] Tetikleme: worker ZIP'i `completed` yapınca (`export.py:116`,
      `refresh_after_import` yanında) faz değişimi işaretlenir; kullanıcı girince panel açılır.
- [x] "Faz durumu" girişi (ayarlar veya header) — kullanıcı nerede olduğunu görebilsin.

</details>

---

## 🔴 P0.6 — Faz 2 "canlı API deneyimi" (Efendim'in denetimi, 2026-07-30)

> Efendim Ferzan'ın (Faz 2) tüm ekranlarını gezdi ve **doğru** tespit etti:
> *"Platform bağlı olmasına rağmen veri bağla kartı gözüküyor, son dinlenenler
> kısmı Ferzan için yok... Spotify API bağlı ama ona bağlı olan özellikler hiç
> yok. ZIP olmazsa bir kullanıcı böyle mi gözükecek?"*
>
> **Cevap: hayır.** P0'un kilidi doğruydu ama **fazla geniş kesti** — ZIP'i
> kapatırken canlı API verisini de birlikte kapattı. Faz 2 "boş ekran" değil,
> "canlı API deneyimi" olmalı.

### ⚠ Kök neden (ölçüldü, §1.5)

`play_events.source` **iki değer** taşıyor ve P0 bunu ayırt etmiyordu:

| Kullanıcı | `spotify_export` (ZIP) | `api_realtime` (canlı API) | API son gün |
|---|---|---|---|
| Efendim | 122.996 | **1.218** | 30 Tem |
| **Ferzan** | 124.371 | **558** | **29 Tem** |
| Yankı | 77.312 | 0 | — |

Ferzan'da **558 satır gerçek API verisi var** (9–29 Tem, 404 tekil şarkı, son 7
günde 195 dinleme) — Faz 2'de gösterilmesi gereken tam olarak bu. Ama
`getRecentActivity` ve `getDashboardStats` **kaynak ayrımı yapmıyor**; dashboard
`hasData`'yı `canSeeHistory`'ye bağlayınca API verisi de kapandı.

**Ders:** faz kilidi ikili (`var/yok`) değil, **kaynak-farkındalıklı** olmalı.

### P0.6.1 — `capabilities` kaynak-farkındalıklı olur

- [x] `PhaseCapabilities`'e **`historyWindow: 'none' | 'api' | 'full'`** eklenir
      (`canSeeHistory` boolean'ı korunur — uzun-geçmiş sayfaları onu okumaya devam eder).
      - Faz 1 → `'none'` · Faz 2 → `'api'` · Faz 3+ → `'full'`
- [x] Faz 2'ye açılan yeni yetenekler: `canSeeRecentPlays`, `canSeeShortTermStats`.
- [x] `/recap` `/taste` `/journey` `/mood` `/gecmis` **kilitli kalır** — uzun
      geçmiş isterler, 20 günlük pencereyle anlamsızlar.
- [x] Bonus: `BooleanCapability` tipi — `ROUTE_CAPABILITY` artık `historyWindow`
      gibi dizge bir alana bağlanamaz (derleyici engelliyor; truthy `'api'`
      kilidi sessizce açardı).

### P0.6.2 — Analitik sorguları kaynağa saygı duyar

- [x] `recap_listening_summary` · `recap_top_tracks` · `recap_top_artists` ·
      `user_genre_primary_counts`'a **`p_source text DEFAULT NULL`** parametresi
      (NULL = bugünkü davranış → **geriye dönük uyumlu**, Faz 3/4 etkilenmez).
      §1.8: forward-fix, yeni migration **0151**; `CREATE OR REPLACE` + idempotent.
      ⚠ `DROP FUNCTION` gerekti (yeni parametre overload yaratıp "function is not
      unique" verirdi) — canlıda tek imza olduğu doğrulandı, veri dokunulmadı.
- [x] `getDashboardStats` / `getRecentActivity` / `getTotalListeningTime` /
      `getTopTracks` / `getTopArtists` → `historyWindow === 'api'` ise
      `source='api_realtime'` süzgeciyle çağrılır.
- [x] `recap_listening_summary` **önbellek tuzağı** kapatıldı: `p_from=NULL`
      iken önbellekten okuyordu ve önbellek tüm kaynakları topluyor →
      `p_source` verildiğinde önbellek atlanır (yoksa Faz 2'ye ZIP toplamı dönerdi).
- [x] **Doğrulama (§1.8) — canlı ölçüldü 30 Tem:**
      | Kullanıcı | süzgeçsiz (Faz 3/4) | `api_realtime` (Faz 2) |
      |---|---|---|
      | Ferzan | 15.892 şarkı / 5.135 sanatçı | **404 / 229** ✓ |
      | Efendim (Faz 4) | 8.312 / 2.571 — **değişmedi** ✓ | 402 / 186 |
      | Yankı (Faz 3) | 3.551 / 1.656 — **değişmedi** ✓ | 0 (API verisi yok) |

### P0.6.3 — Dashboard Faz 2'de dolu görünür

- [x] 🔴 **Onboarding kartı hatası:** "Platform bağla" kartı `!hasData` bloğunda —
      Spotify bağlıyken de görünüyor. Kart artık **bağlantı durumuna** bakar
      (`phase >= 2` → gösterilmez). "Spotify geçmişini yükle" kartı Faz 2'de
      **kalır** (asıl çağrı: Faz 3'e davet) ve metni Faz 2'de değişir:
      *"Recap, müzik zevkin ve yolculuğun bu dosyayla açılıyor."*
      Yerine gelen kart: **"Çalma listelerin"** (Faz 2'de zaten açık bir yüzey).
- [x] **Son Dinlenenler** Faz 2'de açılır (`canSeeRecentPlays`).
- [x] **StatBar** Faz 2'de açılır, ama API penceresinden sayılır + altına
      pencere etiketi (**"Spotify bağlantından beri"**) — kullanıcı 404 şarkının
      tüm geçmişi olduğunu sanmasın.
- [x] **Dinlemelerim** Faz 2'de açılır, `PeriodSelector` **yalnız Hafta + Ay**
      (Efendim onayı, 2026-07-30). Tüm Zamanlar / Yıllık → Faz 3.
      ⚠ `?period=alltime` **URL parametresi de süzülüyor** — nav'ı sınırlamak
      yetmez, elle yazan kullanıcı ZIP verisi görürdü.
- [x] `InsightsRow` Faz 2'de **kapalı** — `hasData` değil `canSeeHistory`'ye
      bağlandı: bu iki RPC kaynak süzgeci ALMIYOR, `hasData` ile bırakılsa
      Faz 2'ye ZIP verisi sızardı (Platform Dağılımı zaten kaldırılacak).

### P0.6.4 — Playlist önerisi Faz 2'de global katalogdan

> Efendim: *"ZIP yüklemeden sadece Spotify bağlantısı varsa genel katalog
> üstünden öneri usulü olabilir... dinleme sayısı gözükmez çünkü Ferzan'ın zipi
> yokmuş gibi davranıyoruz."*

Ölçüm: `get_playlist_recommendations` **tamamen kullanıcının kendi
`play_events`'ine** dayanıyor (`loved` CTE'si) → Ferzan'da bu ZIP verisi demek.

- [x] **Migration 0151→0153** (yürürlükteki gövde **0153**): `p_mode text DEFAULT
      'personal'`. `'catalog'` modunda `loved` CTE'si devre dışı; skor yalnız
      playlist DNA'sından (tür IDF + sanatçı yakınlığı + dönem + dil profili)
      hesaplanır, havuz **global `tracks`** kataloğu.
      ⚠ Arada **0152 performans denemesi başarısız oldu** (LATERAL'a taşımak
      alt sorguyu korelasyonlu yaptı → catalog 2,8× / personal 1,7× YAVAŞ).
      0153 ile geri alındı; dosya §1.8 gereği silinmedi, ders orada.
- [x] ⚠ **Sıkı yakınlık filtresi zorunlu.** Zorunlu tür kesişimi (INNER JOIN
      `dna_idf`) + dil profili yakınlığı + dönem yakınlığı + yabancı-tür cezası.
- [x] `reason` yeni değer: **`'catalog'`** → UI etiketi **"bu listeye yakın"**.
- [x] UI: `reason === 'catalog'` ise **"N kez dinledin" gösterilmez**
      (`reasonText()`; sayı yalnız `loved`'da anlamlı). Faz 2'de `playCount` 0.
- [x] `getRecommendationMode()` — mod faza göre tek noktadan türetilir (sayfa +
      refresh action ikisi de oradan okur, mantık kopyalanmıyor).
- [x] **Doğrulama — canlı ölçüldü 30 Tem** (Ferzan'ın "araba" listesi, 22 şarkı):
      - `catalog` → Aşık Veysel · Tarkan · Ahmet Kaya · Müslüm Gürses · Ahmet Şafak
        — **hepsi Türkçe**, `play_count=0`, alakasız İngilizce pop YOK ✓
      - `personal` → Aydın Kurtoğlu 47 · Aynur Aydın 33 · karaca 11 · Mabel Matiz 14
        — Efendim'in 29 Tem ekran görüntüsüyle **birebir aynı → regresyon yok** ✓
      - ⚠ Ölçüm notu: fonksiyon `postgres` rolüyle **boş döner** — IDOR guard'ı
        (`p_user_id = auth.uid()`) doğru çalışıyor. Ölçmek için
        `set_config('request.jwt.claims', …)` ile gerçek kullanıcı bağlamı şart.
        (İlk turda bunu atlayıp "bug var" sandım; guard'ın kendisiydi.)

### P0.6.5 — Doğrulama

- [x] type-check **0** · web **318/318** (7 yeni kaynak-süzgeç testi) · build
      **EXIT 0** · lint: dokunulan 10 dosyada **0 hata 0 uyarı**.
      ⚠ Depoda 1 lint hatası duruyor (`apps/mobile/metro.config.js` —
      `require()` yasağı). Bu turda **dokunulmadı**, mobil iskeletten (8b15e46)
      kalma; ölçüldü, bizim değişikliğimizden gelmiyor. Ayrı iş.
- [x] **Canlı 4 katman matrisi koşuldu** — Yankı (Faz 3) ve Efendim (Faz 4)
      sayıları **birebir aynı kaldı**; yalnız Faz 2 doldu (P0.6.2 tablosu).
- [x] Test borcu kapatıldı: `read.test.ts`'teki elle kopyalanmış yetenek listesi
      kaldırıldı, artık **gerçek `getPhaseState`'ten** üretiliyor. Kopya liste
      hem her yeni alanda testi kırıyordu hem de ürün kodundan sessizce
      sapabilirdi.
- [ ] ⏳ Efendim'in görsel onayı (§4) — **Ferzan'ın dashboard'u + playlist
      detay ekranı** gezilecek: StatBar "Spotify bağlantından beri" etiketiyle
      dolu mu, Son Dinlenenler geldi mi, dönem seçici yalnız Hafta/Ay mı,
      öneriler "bu listeye yakın" etiketli ve sayısız mı?
- [ ] ⏳ `rosso-frontend` müfettişi (dashboard katmanı).

---

## 🔵 P1 — Playlists & Beğeni (Faz 4; A5 Faz 2'den)

- [x] ✅ **A5 — Beğen / beğeniden kaldır** (2026-08-02) — `lib/library/like-track.ts`
      + `like-action.ts` + `LikeButton`. §4.2'nin dördü de uygulandı: 250ms geçit ·
      429'da cooldown DB'ye · tur başında `is_blocked` · Retry-After yoksa 1 saat.
      **11 test; geçit ve `is_blocked` sabotajla doğrulandı.**
- [x] ✅ **A1 — Playlist eklenme tarihi** (migration 0180)
      ⚠ **Planın söylemediği:** `added_at` %100 dolu AMA **playlist eşleştirmesi
      kısmi** — Spotify export'unda playlist URI'si YOK, parser adı kullanıyor
      (`account_data_parser.py:224`). Ölçüm: 112 listeden URI ile 13, URI+ad ile
      **30** eşleşiyor. Eşleşmeyen listede sütun hiç görünmez.
      Track eşleşmesi güçlü: **7.556/7.614 (%99,2)**.
- [x] ✅ **A2 — "Beğenilen Şarkılar"** (migration 0176) — `liked_songs_page`,
      DB-taraflı sıralı + sayfalı. Canlı: **2.650 şarkı**. `user_liked_track_ids`
      olay tablosunu son duruma indirger (10 `unliked` doğru elenir).
- [x] ✅ **A4 — Keşif kovaları** (migration 0176) — `/kitapligim`, 4 sekme,
      satırda A5 aksiyonu.
      ⚠ **Plandaki üç eşik de SAPTI** (§6.1 — 2026-08-02 kimlikli ölçüm):

      | Sekme | Plan | Ölçüm |
      |---|---|---|
      | Gözden Kaçırdıkların | 1.271 | **218** |
      | Tozlu Raflar | 326 | **137** |
      | Nostalji | 1.500 | **1.549** |

      Eşikler **koda gömülmedi** — hepsi RPC parametresi (`p_min_plays`,
      `p_max_plays`, `p_stale_days`). Tek kullanıcıdan kalibre sayı sabitlenirse
      ikinci kullanıcıda sessizce yanlış olur.
- [x] ✅ **A8 — Playlist büyüme serisi** (0177 + 0178 forward-fix) —
      `playlist_growth_series`, kümülatif DB'de. Canlı: 69 ay / 7.614.
      ⏳ **Grafik UI kaldı** (`dataviz` skill'i ile).

---

## 🔵 P2 — Taste & Kimlik

- [ ] **A9 — Shuffle → kimlik metriği** (Faz 3; **veri hazır: %99,5** — ölçüldü)
      Ayrı kart DEĞİL; recap/journey/taste kimlik metriği + eşleşme girdisi.
- [ ] **A3 — Beğeni → taste skoru** — ağırlık bu pakette belirlenir.
- [ ] **A11 — Daylist → öneri adı havuzu** + Rosso kimlik metinleriyle kıyas. **UI yok.**
- [ ] **A13.9 — Motor girdileri:** `avgTrackPopularityScore`,
      `percentListenedExplicit`, `multilinguistRankingScore`.

---

## 🔵 P3 — Journey & Bağlam

- [x] ✅ **A6 — Araba seansı, tek satır** (migration 0177) — recap manifesto
      kartının altında dipnot. Ayrı ekran YOK; dört dev satırın arasına beşinci
      sayı olarak da GİRMEDİ (poster ritmi). Plandaki **114 seans / 18,4 saat
      DOĞRULANDI**. Worker payload'a yazar; veri yoksa anahtar hiç yazılmaz.
      ⏳ Journey tarafı kaldı (recap bağlandı).

---

## 🔵 P4 — Worker & ZIP Parser

- [x] ✅ **A7 — YourLibrary `albums` + `artists`** (migration 0179 + parser) —
      yeni `user_saved_library` tablosu (SNAPSHOT semantiği, RLS'li).
      Track'ler BİLİNÇLİ dışarıda: `liked_songs_events`'e karıştırmak A2/A4/taste
      sorgularını sessizce bozardı. **6 test, sabotajla doğrulandı.**
      ⚠ Kullanıcı bir albümü kütüphaneden çıkarırsa tablo bunu bilmez (silme
      senaryosu kapsam dışı — "eskiden kaydetmiştin" de bir sinyal).
- [x] ✅ **A12 — Inferences normalize** — `normalize_inference_genres`.
      Canlı 18 etiket → **17 Rosso türü**; "Music | Music" tautolojisi eleniyor.
      Kullanıcıya GÖSTERİLMEZ (motor yakıtı). 6 test; biri gerçek 18 etiketle
      yazıldı — Spotify şema değiştirirse patlar.
      ⏳ Motor entegrasyonu (P5) kaldı: normalize çıktı üretiliyor ama henüz
      eşleşme skoruna girmiyor.
- [x] ✅ **A10 — SoundCapsule doğrulaması** (0184) — 8 günlük ZIP↔API boşluğu BULDU

---

## 🔵 P5 — Eşleşme & Öneri Motoru

> ⚠ **Ön koşul (2026-07-29 ölçüldü):** motor bugün gerçek kullanıcıyı atlıyor —
> Yankı'nın 5 slotunun **hepsi test profili**, oysa Ferzan'la **224 ortak şarkısı**
> var. Bu kalibrasyon sorunu çözülmeden yeni sinyal eklemek bozuk motoru besler.

- [x] ✅ **Kalibrasyon sorunu ÖLÇÜLDÜ ve DÜZELTİLDİ** (migration 0181, 2026-08-02)

      Plan doğrulandı: Yankı'nın 5 slotunun hepsi test profiliydi, Ferzan yoktu.
      **Kök neden:** skor tamamen kosinüs benzerliği — oransal, büyüklükten
      bağımsız. Kütüphane boyutları: Ferzan 3.170 · Uğur 2.583 · Yankı 817 ·
      **test profilleri 3-6 şarkı.** 4 şarkının 3'ü örtüşünce %75, Ferzan'ın
      3.170'inde 225 örtüşünce %7 → sahte profil gerçeği eziyordu.

      **Çözüm:** güven ağırlığı `n/(n+50)`. Canlı sonuç:

      | Çift | Önce | Sonra | Ortak şarkı |
      |---|---|---|---|
      | Uğur × Ferzan | — | **0,322** | 536 |
      | Yankı × Ferzan | 0,345 | **0,282** | 225 |
      | Yankı × Gizem (test) | 1,000 | 0,022 | 4 |
      | Yankı × Pelin (test) | 1,000 | 0,010 | 2 |

      ⚠ **K=50 bir sabit değil, kalibrasyon parametresi.** Bugün 3 gerçek
      kullanıcıdan türetildi; kullanıcı sayısı artınca YENİDEN ÖLÇ.
      ⚠ Skorlar bir sonraki `match_batch` cron turunda yenilenir.
- [x] ✅ A12 — normalize etiket entegrasyonu (0185, KOŞULLU ağırlık)
- [x] ✅ A13.9 — motor girdileri (0189)
- [x] ✅ A9 + A13.1 — shuffle (0186) + duygu profili (0191)

---

## 🔵 P6 — Recap v2 (A13)

Katman: **Recap & Journey** (§4.5 → `recap-journey-design.md` bağlayıcı,
`design-taste-frontend`). ⚠ Recap kart prensipleri bağlayıcı: 1:1 oran kutsal,
ellipsis yasak, dikey yazım yasak.

- [x] ✅ **Wrapped kalibrasyon scripti** — `scripts/wrapped-duygu-kalibrasyon.mjs`
      ⚠ "Holocraft hesabı" notu ERİŞİM İHTİYACI DEĞİLDİ: referans dört sayı
      19 Tem'den beri `user_export_signals` → `wrapped_2025`'te duruyordu.
- [x] ✅ **A13.1 — Duygu profili** ⭐ (0191 + mood-card). Kalibrasyon hatası 2,62 puan
      (yıllık + aylık). Kaynak `play_events`; Spotify'ın sayısı **kopyalanmaz**.
- [x] ✅ **A13.2 — Yıllık keşif toplamı** (0192, manifesto dipnotu)
- [x] ✅ **A13.3 — #1 vurgusu + dinleme saati** (0192, top-artists #1 satırı)
- [~] **A13.4 — akış grafikleri**: mevcut yıl matrisi bu işi görüyor; ayrı kart açılmadı
- [x] ✅ **A13.5 — Takıntı AHA kartı** (0193 — YOĞUNLAŞMA ölçer, toplam çalma değil)
- [x] ✅ **A13.6 — Top albümler** (0192 — ≥3 farklı şarkı şartı, single tuzağı)
- [x] ✅ **A13.7 — Tür çeşitliliği** (0192, manifesto dipnotu)
- [ ] **A13.8 — Dinleme dönemi metaforu** — *"Sen 2010'ların insanısın"*.
      ⚠ Spotify'ın `listeningAge` algoritması çözülmeden yapılmaz; "DNA" dili yasak.

---

## ⛔ Vazgeçilenler — tekrar açma

| ID | Fikir | Neden |
|---|---|---|
| B1 | "Bu playlist'ten X kez çaldın" | `play_events`'te playlist context YOK (ölçüldü) |
| B4 | HomeSection maruz kalma | Ham kodlar gürültülü, seçim verisi yok |
| B9 | OnRepeat ayrı UI | Taste "şu an" zaten yapıyor |
| B10 | Arama sorguları | Gerek yok |
| — | Dinleme günü sayısı (301/365) | Efendim: UI'ya eklenmez |
| — | Fan yüzdeliği / leaderboard | Efendim: "çöp" |
| — | Kulüp metaforu (`SOFT_HEARTS_CLUB`) | Taste vibe kartlarında karşılığı var |

---

## Değişmez ilkeler

- **Veri yoksa özellik yok** (§1.5) — olmayan metrik uydurulmaz, boş kart gösterilmez.
- **Spotify verisi kullanıcıya "Spotify böyle dedi" diye gösterilmez** (A12, A13) —
  Inferences ve Wrapped **motor yakıtı**, ürün yüzeyi değil.
- **Rate-limit** (§1.6): her Spotify yazma işlemi kuyruk + 250ms geçit + cooldown.
- **~1000 satır tuzağı** (§1.65): A2 gibi büyük listelerde DB-taraflı RPC şart.
- **Faz kilidi veri silmez** — görünürlüğü yönetir; test override'ı geri alınabilir.
