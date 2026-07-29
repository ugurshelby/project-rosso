# FAZ ZIP-ÜRÜN — Faz kilidi + Account Data/Technical Log verisini ürüne bağlama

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

**P0 bitti → sıradaki paket P1.**

---

## 🔵 P1 — Playlists & Beğeni (Faz 4; A5 Faz 2'den)

- [ ] **A5 — Beğen / beğeniden kaldır** (Faz 2'den itibaren)
      Spotify Web API **yazma**. §1.6 zorunlu: kuyruk + 250ms geçit + 429'da
      cooldown'ı DB'ye yaz. *Paketteki tek dış-API-yazan iş; A4 buna dayanır.*
- [ ] **A1 — Playlist tarih + sıralama** — oluşturma tarihi + şarkı bazında
      eklenme tarihi (`playlist_track_events.added_at`, **%100 dolu** — ölçüldü).
- [ ] **A2 — "Beğenilen Şarkılar" oto-playlist** (~3.000 satır)
      ⚠ **Sanallaştırma** + **DB-taraflı sıralı RPC** zorunlu. Supabase REST
      ~1000 satırda sessizce kırpar (project rules §1.65) — `.limit()` yalan söyler.
- [ ] **A4 — "Gözden Kaçırdıkların" + "Tozlu Raflar"** (2 sekme, satırda A5 aksiyonu)

      | Sekme | Filtre | Ölçülen (tek kullanıcı) |
      |---|---|---|
      | Gözden Kaçırdıkların | beğenilmemiş + 20+ dinleme | 1.271 |
      | Tozlu Raflar | beğenmiş + ≤2 çalma | 326 |
      | Tozlu Raflar (nostalji) | beğenmiş + 1 yıldır dinlenmemiş | 1.500 |
- [ ] **A8 — Playlist büyüme grafiği** — `added_at` → kümülatif alan.
      Grafik öncesi `dataviz` skill'i yüklenir.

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

- [ ] **A6 — Araba seansı, tek satır** — ayrı ekran YOK. Recap & Journey'de
      *"Bu yıl/ay arabada X saat"* (114 seans ≈ 18,4 saat).

---

## 🔵 P4 — Worker & ZIP Parser

- [ ] **A7 — YourLibrary parser** — bugün yalnız `tracks`; `albums` + `artists`
      eklenecek (albüm kaydetmek beğenmekten güçlü niyet sinyali). Worker + migration.
- [ ] **A10 — SoundCapsule** — arka plan **doğrulama** sinyali; kullanıcıya gösterilmez.
- [ ] **A12 — Inferences normalize** → `user_export_signals`. ~31 etiket tutulur,
      ~120 çöp atılır. Detay: [`../decisions/inferences-katalog.md`](../decisions/inferences-katalog.md)

---

## 🔵 P5 — Eşleşme & Öneri Motoru

> ⚠ **Ön koşul (2026-07-29 ölçüldü):** motor bugün gerçek kullanıcıyı atlıyor —
> Yankı'nın 5 slotunun **hepsi test profili**, oysa Ferzan'la **224 ortak şarkısı**
> var. Bu kalibrasyon sorunu çözülmeden yeni sinyal eklemek bozuk motoru besler.

- [ ] Kalibrasyon sorununu ölç ve düzelt (ön koşul)
- [ ] A12 — ~31 normalize etiketin entegrasyonu
- [ ] A13.9 — Multilinguist skoru
- [ ] A9 + A13.1 — Shuffle + duygu profili motor girdisi

---

## 🔵 P6 — Recap v2 (A13)

Katman: **Recap & Journey** (§4.5 → `recap-journey-design.md` bağlayıcı,
`design-taste-frontend`). ⚠ Recap kart prensipleri bağlayıcı: 1:1 oran kutsal,
ellipsis yasak, dikey yazım yasak.

- [ ] **Wrapped kalibrasyon scripti** (Holocraft hesabı) — A13.1'in ön koşulu
- [ ] **A13.1 — Duygu profili** ⭐ party/love/sad/angry. Önce kalibrasyon, sonra UI
      (yıllık + aylık). Kaynak `play_events`; Spotify'ın sayısı **kopyalanmaz**.
- [ ] **A13.2 — Yıllık keşif toplamı** (ay-bazlı Discovery kartı korunur)
- [ ] **A13.3 — #1 sanatçı/şarkı vurgusu** + dinleme saati
- [ ] **A13.4 — Sanatçı yıllık akış grafikleri** (yıllık only) — smooth, 12 keskin sütun DEĞİL
- [ ] **A13.5 — Takıntı AHA kartı** (yıllık only)
- [ ] **A13.6 — Top albümler** (yıllık only)
- [ ] **A13.7 — Tür çeşitliliği** manifesto satırı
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
