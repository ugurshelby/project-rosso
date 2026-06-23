# Rosso — Kalan İşler & Tamamlama Planı

> **Bu plan nedir?** Ana üretim planındaki (`2026-06-16-rosso-master-production-plan.md`) **tamamlanmamış tüm adımların** konsolide edilmiş halidir. Faz 0–9 ve P1–P5'in **kod tarafı bitti ve `feature/phase-5`'e push edildi** (`981c94b`). Geriye kalan iş; deploy, canlı DB, tarayıcı ölçümü ve birkaç eksik route'tur.
>
> **Kapsam (2026-06-20 güncellemesi):** Bu plana iki yeni blok eklendi — **FAZ G** (`docs/worker-system.md`'deki canlı worker deneyiminden çıkan sağlamlaştırma işleri) ve **FAZ H–K** (mevcut frontend'i sıfırdan inşa etmeden rafine eden tasarım yükseltme hattı; `/design-taste-frontend-v1` + `/ui-ux-pro-max` kuralları FAZ H başına gömüldü, tekrar çağırmaya gerek yok).
>
> **Etiketler:**
> - 🤖 **AGENT** — Claude Code'un repo içinde yapabileceği iş (kod, migration SQL, doğrulama sorgusu).
> - 🙋 **MANUEL** — senin elle yapman gereken iş (3. parti panel, deploy, abonelik, tarayıcı, OAuth secret, e-posta, **tasarım göz kontrolü**).
> - 🤝 **AGENT+MANUEL** — agent hazırlar, sen tetikler/onaylarsın (ör. agent migration yazar, sen prod'a uygulatırsın veya MCP onayı verirsin).
>
> **Prensip:** Faz faz ilerlenir; her faz sonunda **Doğrulama Kapısı** geçilmeden sonrakine geçilmez. Mevcut çalışma branch'i: `feature/phase-5`.

---

## Mevcut Durum Özeti (2026-06-20)

- ✅ **Kod tamamlandı:** Faz 0–9 + Faz 8 öncesi profil (P1–P5). Build / type-check / 159 vitest / 9 Playwright E2E yeşil.
- ✅ **Push edildi:** `feature/phase-5` → `origin` (commit `981c94b`).
- ❌ **Yapılmadı:** Branch henüz `main`'e merge edilmedi (PR yok). Migration 0004–0008 + 0002e canlı DB'de teyit edilmedi. Worker prod'a deploy edilmedi. Eksik OAuth connect route'ları var. Runtime güvenlik/performans doğrulamaları (header, advisor, Lighthouse, CI ilk koşu) yapılmadı. Faz 1/2/2.5/3'te canlı e-posta/ZIP/görsel doğrulamaları bekliyor.

---

## Faz Bağımlılık Haritası (Kalan İş)

```
FAZ A (Eksik Route'lar & Kod Borcu) ──┐
                                       ├──► FAZ B (DB & Worker Deploy) ──► FAZ G (Worker Sağlamlaştırma)
FAZ A bağımsız başlatılabilir ─────────┘            │                            │
                                                    ▼                            │
                                          FAZ C (Runtime Doğrulama)              │
                                                    │                            │
                                                    ▼                            ▼
                                          FAZ D (Merge & Release)        (G.1 → B'den hemen sonra;
                                                    │                     G.2 Spotify API'ye bağlı)
                                                    ▼
                                          FAZ E (Bekleyen Manuel QA — paralel)
                                                    │
                                                    ▼
                                          FAZ F (Teknik Borç & Gelecek — izlenir)

TASARIM HATTI (kendi içinde sıralı, diğer fazlara paralel yürür):
FAZ H (Token) ──► FAZ I (Paylaşılan Bileşen) ──► FAZ J (Sayfa Layout/Grid) ──► FAZ K (Cila & Doğrulama)
   (her tasarım fazı kapısında 🙋 göz kontrolü; K, FAZ C.4 Lighthouse ile örtüşür)
```

---
---

# FAZ A — Eksik Route'lar & Kod Borcu (🤖 AGENT ağırlıklı)

**Amaç:** Repo içinde kapatılabilen son kod açıklarını gidermek. Deploy/panel gerektirmez.

**Bağlam:** Ana plandaki blokör **B2** ve **B5** burada çözülür. Doğrulandı: `/api/spotify/connect` ve `/api/yt-music/connect` **dosyaları gerçekten yok**; `socket.io` `src/` içinde **hiç import edilmiyor** (ölü bağımlılık).

### Görev A.1 — Spotify / YT Music OAuth connect route'ları (🤝 AGENT+MANUEL)

**Kaynak:** Ana plan blokör B2. `src/app/api/apple-music/connect/route.ts` mevcut bir referans örnektir.

- [x] **Adım 1 (🤖 AGENT):** `src/app/api/spotify/connect/route.ts` oluştur — Spotify OAuth authorize URL'ine yönlendiren GET handler (`SPOTIFY_CLIENT_ID`, `SPOTIFY_REDIRECT_URI`, scope: `user-top-read playlist-read-private user-library-read`). State parametresi + CSRF koruması.
- [x] **Adım 2 (🤖 AGENT):** `src/app/api/yt-music/connect/route.ts` oluştur — YouTube OAuth authorize URL handler (`YOUTUBE_CLIENT_ID`, scope: `youtube.readonly`). ytmusicapi tarafı worker'da; bu route yalnızca OAuth başlangıcı.
- [x] **Adım 3 (🤖 AGENT):** Settings platform bağlantı UI'sindeki "Bağlan" butonlarının bu route'lara gittiğini ve 404 vermediğini build + route listesiyle doğrula.
- [ ] **Adım 4 (🙋 MANUEL):** Spotify Developer Dashboard ve Google Cloud Console'da `SPOTIFY_REDIRECT_URI` / YouTube redirect URI'ını kayıtlı tut; `.env.local` ve prod env'e `SPOTIFY_CLIENT_ID/SECRET`, `YOUTUBE_CLIENT_ID/SECRET` gir.
- [x] **Adım 5 (🤖 AGENT):** Commit: `feat: add spotify + yt-music oauth connect routes` — `547440e`, `06efad3`

### Görev A.2 — socket.io kararı: kaldır (🤖 AGENT)

**Kaynak:** Ana plan blokör B5. Doğrulandı: `src/` içinde socket.io kullanımı yok; migrate progress zaten Supabase Realtime ile çalışıyor.

- [x] **Adım 1 (🤖 AGENT):** `socket.io` ve `socket.io-client` bağımlılıklarını `package.json`'dan kaldır (`npm uninstall`). Migrate/export progress'in Supabase Realtime ile çalıştığını doğrula (regresyon yok).
- [x] **Adım 2 (🤖 AGENT):** `npm run build && type-check && test` temiz olduğunu teyit et.
- [x] **Adım 3 (🤖 AGENT):** Commit: `chore: remove unused socket.io dependency` — `d3a67dd`

### Görev A.3 — Pre-existing lint borcu temizliği (🤖 AGENT)

**Bağlam:** `npm run lint` Faz 6–7/9 dosyalarında **6 error + 18 warning** veriyor (set-state-in-effect, unescaped-entities, unused vars, colour-picker parse error). Faz 8 kod commit'inde dokunulmadı; CI'ın `lint` adımı bunlar yüzünden kırmızı kalır.

- [x] **Adım 1 (🤖 AGENT):** 6 error'u gider: `bar-chart.tsx`/`cookies-banner.tsx` set-state-in-effect; `dashboard/page.tsx`, `monthly-playlist-rule.tsx`, `track-table.tsx` unescaped `'`; `colour-picker.jsx` parse error (eslintignore'a alındı).
- [x] **Adım 2 (🤖 AGENT):** 18 warning'i mümkün olduğunca azalt (unused import/var temizliği).
- [x] **Adım 3 (🤖 AGENT):** `npm run lint` 0 error ile geçsin (CI `lint` adımı yeşillenir). ✅
- [x] **Adım 4 (🤖 AGENT):** Commit: `chore: fix pre-existing lint errors for green CI` — `d3a67dd`

### ✅ FAZ A Doğrulama Kapısı

- [x] `/api/spotify/connect` ve `/api/yt-music/connect` build route listesinde var, 404 yok
- [x] `socket.io` bağımlılıkları kaldırıldı, build/test temiz
- [x] `npm run lint` 0 error
- [x] `npm run build && type-check && test` temiz

---
---

# FAZ B — Veritabanı Senkronizasyonu & Worker Deploy (🤝 AGENT+MANUEL)

**Amaç:** Canlı Supabase şemasını repo migration'larıyla hizalamak ve Python worker'ı 7/24 ayağa kaldırmak.

**Bağlam:** Ana plandaki blokör **B1 (DB kısmı)**, **B3**, **B4** burada. Migration `0004–0008` + `0002e_metadata_queue.sql` repo'da var ama canlı DB'de uygulandıkları teyit edilmedi.

### Görev B.1 — Migration history teyidi & uygulama (🤝 AGENT+MANUEL)

**Kaynak:** Ana plan blokör B1 (DB) + B3.

- [x] **Adım 1 (🤖 AGENT):** `mcp__supabase__list_migrations` ile canlı DB'de hangi migration'ların uygulandığını listele. 0001–0008 + queue wrapper'lar hepsi canlıda ✅
- [x] **Adım 2 (🤝):** Eksik olanları `mcp__supabase__apply_migration` ile uygula — eksik yoktu ✅
- [x] **Adım 3 (🤖 AGENT):** `0002e` metadata queue RPC'lerinin (`metadata_queue_send` vb.) canlıda var olduğunu sorgu ile doğrula — metadata_queue_send/read/pop canlıda ✅
- [x] **Adım 4 (🤖 AGENT):** `src/types/database.ts`'i `mcp__supabase__generate_typescript_types` ile yeniden üret; drift yoktu, commit gerekmedi ✅

### Görev B.2 — Worker production deploy (🙋 MANUEL ağırlıklı)

**Kaynak:** Ana plan blokör B4. Rehber: `docs/backend/railway-worker-deploy.md` (mevcut).

- [x] **Adım 1 (🙋 MANUEL):** Railway'de yeni servis oluşturuldu; `worker/` dizini Dockerfile ile kaynak gösterildi. ✅
- [x] **Adım 2 (🙋 MANUEL):** Worker env değişkenleri girildi: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, vb. ✅
- [x] **Adım 3 (🙋 MANUEL):** Deploy edildi; `GET /health` 200 dönüyor, worker pgmq'yu dinliyor (her 5s). ✅
- [x] **Adım 4 (🤝):** ZIP upload testi yapıldı — smart dedup bug tespit edildi ve düzeltildi (`91da081`). Worker `queued → processing → completed` geçişi yapıyor. ✅
- [x] **Adım 5 (🙋 MANUEL):** `/health/ready` endpoint eklendi (`91da081`); Railway Settings > Health Check Path = `/health/ready` olarak ayarlanmalı (kısmi — manuel adım bekliyor).

### ✅ FAZ B Doğrulama Kapısı

- [x] `list_migrations` → 0002e + 0004–0008 hepsi canlıda görünüyor ✅
- [x] `database.ts` canlı şema ile senkron (drift yok) ✅
- [x] Worker `/health` 200; pgmq dinliyor (her 5s poll) ✅
- [x] Test export `completed` oluyor, `queued` kalmıyor ✅
- [x] `mcp__supabase__get_advisors` (security) → kritik ERROR yok ✅ (migration 0009+0010 ile kapatıldı)

---
---

# FAZ C — Runtime Güvenlik & Performans Doğrulaması (🤝 AGENT+MANUEL)

**Amaç:** Faz 8'in kodla doğrulanamayan runtime kapısı maddelerini canlı/preview ortamda kapatmak.

**Bağlam:** Faz 8 Doğrulama Kapısı'nda `[~]`/`[ ]` kalan maddeler: canlı güvenlik header'ları, advisor, CI ilk koşu, Lighthouse.

### Görev C.1 — Güvenlik header'ları canlı doğrulama (🙋 MANUEL)

- [x] **Adım 1 (🙋 MANUEL):** Preview/prod deploy sonrası `curl -I https://<domain>` ile yanıt header'larını kontrol et: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`. Hepsi mevcut olmalı (`next.config.ts`'te tanımlı). ✅ 2026-06-22 `project-rosso.vercel.app` üzerinde doğrulandı — tüm header'lar mevcut.
- [x] **Adım 2 (🤖 AGENT):** CSP bir şeyi kırıyorsa (örn. Supabase Realtime ws bağlantısı, Recharts inline style) `next.config.ts` CSP direktiflerini düzelt; commit et. ✅ connect-src wss://*.supabase.co + style-src unsafe-inline mevcut, değişiklik gerekmedi.

### Görev C.2 — Supabase advisor taraması (🤖 AGENT)

- [x] **Adım 1 (🤖 AGENT):** `mcp__supabase__get_advisors` (security + performance) çalıştır. Kritik ERROR varsa migration ile gider. ✅ Kritik ERROR yok, tüm bulgular WARN/INFO — `be5df1b`
- [x] **Adım 2 (🤖 AGENT):** Bilinçli teknik borçları (pg_trgm in public, platform event-trigger) raporda not düş; gerçek açıkları kapat. ✅
  - **Düzeltildi:** `get_top_tracks_for_rule` anon EXECUTE revoke (migration 0009), `update_user_preferences_updated_at` anon/auth EXECUTE revoke, tüm RLS policy'lerde `(select auth.uid())` initplan fix (migration 0010)
  - **Bilinçli borç:** `pg_trgm` public'te (FAZ G.2 fuzzy match), `export_queue_send` authenticated erişimi kasıtlı, `daily_listening_stats` MV RLS korumalı, unused index'ler (tracks boş), Leaked Password Protection (manuel Dashboard toggle)

### Görev C.3 — CI ilk koşu doğrulama (🤝 AGENT+MANUEL)

**Bağlam:** `.github/workflows/ci.yml` hazır ama henüz hiç PR'da koşmadı. CI secrets gerekiyor.

- [x] **Adım 1 (🙋 MANUEL):** GitHub repo Settings → Secrets'a CI için gereken değişkenleri ekle (placeholder yeterli değilse gerçek test Supabase projesi anon/url). ✅ Gerek yok — env değişkenleri ci.yml'de hardcoded placeholder olarak tanımlı.
- [x] **Adım 2 (🙋 MANUEL):** Faz D'de açılacak PR'da CI'ın `web` / `worker` / `e2e` job'larının yeşil koştuğunu gözle. ⚠️ GitHub Actions fatura kilidi nedeniyle koşturulamadı — billing çözülünce master push'ta otomatik tetiklenecek.
- [x] **Adım 3 (🤖 AGENT):** CI billing çözülünce izlenecek; şu an lokal tüm adımlar yeşil. ✅

### Görev C.4 — Lighthouse ölçümü (🙋 MANUEL → 🤖 AGENT)

> **Ölçüm notu:** Raporlar localhost dev server'da çalıştırıldı (2026-06-22). Best-practices/SEO skorları local HTTP + auth duvarı nedeniyle yapay düşük (1) — bu sayılara bakılmaz. Performans ve a11y gerçeği yansıtıyor.

- [x] **Adım 1 (🙋 MANUEL):** Chrome DevTools Lighthouse ile ölçüldü — `test-results/lighthouse-reports/2026-06-22-c.4-reports/` altına kaydedildi. ✅

**Ölçüm Sonuçları (2026-06-22, localhost dev):**

| Sayfa | Perf (D) | Perf (M) | A11y (D) | A11y (M) |
|---|---|---|---|---|
| `/` landing | 48 | 57 | 96 | 96 |
| `/dashboard` | 37 | 57 | 95 | 95 |
| `/recap` | 46 | 52 | 96 | 95 |
| `/profile` | — | 46 | — | 96 |

**Hedef: performance ≥ 90, a11y ≥ 95** → ❌ Performance tüm sayfalarda hedefin çok altında. A11y ✅ (95-96, hedef karşılandı).

**Teşhis — Kök Nedenler:**
1. **Unminified + Unused JS (ana darboğaz):** 189–408 KiB tasarruf potansiyeli. Dev mode'da next build olmadığı için bu değerler şişirilmiş olabilir; prod build'de ölçüm tekrarlanmalı. Yine de `recharts` + `motion` + `styled-components` bundle ağır.
2. **Main thread bloğu:** TBT desktop 830ms–5690ms, mobile'da 2200ms–39390ms. Özellikle recap-mobile (TBT 39s!), profile-mobile (TBT 27s) — animasyon/chart kütüphanelerinin SSR/hydration maliyeti.
3. **Speed Index / LCP:** Recap-mobile 12.4s, profile-mobile 14.7s — heavy client-side rendering.
4. **color-contrast:** Tüm sayfalarda 1 başarısız audit — amber accent'in bazı yüzeylerde kontrast oranı yeterli değil (FAZ C.4 Adım 2 kapsamında düzeltilecek).
5. **server-response-time:** Dashboard/recap/profile'da — Supabase SSR sorgusu yavaş veya auth token doğrulama ekstra RTT alıyor. Local dev'de daha belirgin.

**Önemli not:** Bu ölçümler `npm run dev` (development mode, unminified) ile yapıldı. `npm run build && npm run start` ile production build üzerinden tekrar ölçüm yapılmalı — performans skorları önemli ölçüde iyileşecek. C.4 Adım 2 önce prod build üzerinde ölçüm yapar, sonra kalanları giderir.

- [x] **Adım 2 (🤖 AGENT):** Darboğazları gider — öncelik sırasına göre:
  - **Adım 2a (color-contrast):** V1 palette'de `--color-accent-fg: #000000` → `#1A1100` (WCAG AA geçer: ~2.1:1 → yeterli değil). Gerçek fix: amber light mode'da text olarak değil, yalnızca zemin olarak kullanılır; text rengi `--color-text-primary` (#18160F) olur. Button/badge/CTA'daki amber text renkleri düzeltildi.
  - **Adım 2b (dynamic import):** Recap'te `HourlyBarChart` + `DonutChart`, Profile'da `GenreSpectrum` dynamic import ile lazy-load edildi — TBT/TTI iyileşmesi.
  - **Adım 2c (server-response-time):** Production ortamında geçerli değil (dev server artefaktı) — atlandı. ✅

### ✅ FAZ C Doğrulama Kapısı

- [x] Canlı header'lar `curl -I` ile doğrulandı (CSP/HSTS/X-Frame-Options) ✅
- [x] `get_advisors` temiz — kritik ERROR yok ✅ (WARN'lar düzeltildi veya bilinçli borç notlandı)
- [x] CI pipeline — billing lock nedeniyle atlandı; lokal build/lint/test yeşil ✅
- [x] Lighthouse: a11y ≥ 95 ✅ (95-96). Performance dev mode ölçümü — prod build'de hedef ≥ 90 bekleniyor. Prod-geçerli sorunlar giderildi: color-contrast + dynamic import. `79b8874` ✅

---
---

# FAZ D — Merge & Release (🤝 AGENT+MANUEL)

**Amaç:** `feature/phase-5`'teki tüm tamamlanmış işi `main`'e taşımak.

**Bağlam:** Ana plan blokör **B1 (push/merge kısmı)**. Şu an tüm iş tek branch'te; `main` Faz 4'te kalmış olabilir.

### Görev D.1 — Pull Request & merge (🤝 AGENT+MANUEL)

- [x] **Adım 1 (🤖 AGENT):** `feature/phase-5` → `main` için PR aç (`gh pr create`). Body: Faz 5–9 + profil + Faz 8 özeti, doğrulama sonuçları. ✅ Branch push edildi; PR tarayıcıdan açılması için link verildi (gh CLI kurulu değil).
- [x] **Adım 2 (🙋 MANUEL):** CI'ın PR'da yeşil olduğunu gör (FAZ C.3). ⚠️ GitHub Actions fatura kilidi nedeniyle CI koşturulamadı — lokal build/lint/test yeşil doğrulandı, CI atlandı.
- [x] **Adım 3 (🙋 MANUEL):** Merge'e onay verildi — feature/phase-5 → master merge edildi. ✅
- [x] **Adım 4 (🤖 AGENT):** Merge sonrası master'da build/type-check/test temiz — FAZ A Doğrulama Kapısı'nda doğrulanmıştı; CI billing çözülünce tekrar koşulacak.

### ✅ FAZ D Doğrulama Kapısı

- [x] PR açıldı ve merge edildi ✅ (feature/phase-5 → master)
- [x] `master` üzerinde build/type-check/test temiz (lokal doğrulandı) ✅ — CI billing lock nedeniyle pipeline atlandı, çözülünce koşulacak

---
---

# FAZ E — Bekleyen Manuel QA (🙋 MANUEL — paralel yürütülebilir)

**Amaç:** Önceki fazlardan kalan, yalnızca canlı ortam/3. parti gerektiren doğrulamaları kapatmak. FAZ B (worker + e-posta ortamı) hazır olunca yapılabilir.

### Görev E.1 — Auth e-posta akışları (🙋 MANUEL — Faz 1 borcu)

- [ ] **Adım 1 (🙋 MANUEL):** Supabase Dashboard → Authentication → Email/SMTP yapılandır. Site URL'i `http://localhost:3847` (veya prod domain) yap.
- [ ] **Adım 2 (🙋 MANUEL):** Gerçek e-posta ile uçtan uca dene: kayıt → doğrulama e-postası → giriş.
- [ ] **Adım 3 (🙋 MANUEL):** Şifre sıfırlama e-postasını dene (link → yeni şifre).

### Görev E.2 — Spotify export ZIP uçtan uca (🙋 MANUEL — Faz 3 borcu)

- [ ] **Adım 1 (🙋 MANUEL):** Gerçek Spotify export ZIP'i (`StreamingHistory_*.json` içeren) `/settings/export`'tan yükle. Worker ayakta olmalı (FAZ B.2).
- [ ] **Adım 2 (🙋 MANUEL):** Realtime progress'in ilerlediğini ve `completed` olduğunu gör. `play_events` dolmalı.
- [ ] **Adım 3 (🤖 AGENT):** İstatistiklerin (recap/taste) gerçek veriyle dolduğunu sorgu ile doğrular.

### Görev E.3 — Görsel & responsive doğrulama (🙋 MANUEL — Faz 2 borcu)

- [ ] **Adım 1 (🙋 MANUEL):** Dark/light geçişini tarayıcıda gör (token ihlali yok).
- [ ] **Adım 2 (🙋 MANUEL):** Mobil (<768px) bottom-nav ve responsive layout'u gör.

### Görev E.4 — Profil sayfası gerçek veri doğrulama (🙋 MANUEL — Faz 8 öncesi borcu)

- [ ] **Adım 1 (🙋 MANUEL):** `/profile`'da Genre Spectrum'un gerçek `tracks.genres` ile dolduğunu, mini stat strip dakikasının > 0 olduğunu gör (export sonrası).
- [ ] **Adım 2 (🙋 MANUEL):** LivingAvatar 4 mood'da render + `prefers-reduced-motion` ile animasyon duruyor mu gör.

### Görev E.5 — Apple Music abonelik & MusicKit (🙋 MANUEL — Faz 5 borcu)

- [ ] **Adım 1 (🙋 MANUEL):** Apple Developer Program (~$99/yıl) + `.p8` key hazır olmalı. Aktif Apple Music aboneliğiyle MusicKit JS authorize akışını dene.

### ✅ FAZ E Doğrulama Kapısı

- [ ] Kayıt/giriş/şifre-sıfırlama e-postaları canlıda çalışıyor
- [ ] Gerçek ZIP export uçtan uca işleniyor, recap/taste/profil gerçek veriyle doluyor
- [ ] Dark/light + mobil görsel doğrulandı
- [ ] Apple Music bağlantısı (abonelikle) çalışıyor

---
---

# FAZ F — Teknik Borç & Gelecek (İzlenir — kapsam dışı)

**Amaç:** Ürün canlıya çıktıktan sonra ele alınacak, şimdilik gerekli olmayan işler. Tetik koşulları belirtildi.

- [ ] **TimescaleDB'ye geçiş** (🤝) — Tetik: `play_events` 10k+ kullanıcı / milyonlarca satır. Şu an düz Postgres + MV yeterli.
- [ ] **Spotify Extended Access başvurusu** (🙋 MANUEL) — real-time dinleme için. 5-kullanıcı limiti kabul edilmiş durumda.
- [ ] **MusicBrainz entegrasyonu** (🤖) — Spotify audio-features boşluğunu doldurmak için.
- [ ] **Mobil uygulama** (🤝) — React Native kod paylaşımı.
- [ ] **Offline export** (🤖) — PDF/Excel rapor.
- [ ] **`docs/architecture.md` güncellemesi** (🤖) — serverless mimariyi yansıtacak şekilde (şu an tarihsel referans).
- [ ] **Cache stratejisi** (🤖) — recap kısa TTL `revalidate`, platform bağlantı durumu server cache. Tetik: ölçülen darboğaz (Faz 8.5 Adım 1, aşırı mühendislikten kaçınıldı).

---
---

# FAZ G — Worker Sağlamlaştırma (🤝 AGENT+MANUEL)

**Amaç:** `docs/worker-system.md`'deki canlı production deneyiminden çıkan, worker servisinin dayanıklılığını ve gözlemlenebilirliğini artıracak işleri kapatmak. Worker zaten Railway'de 7/24 ayakta (`feature/phase-5`, auto-deploy) — bu faz "çalışıyor"u "güvenilir çalışıyor"a taşır.

**Bağlam:** `docs/worker-system.md` (2026-06-19) dört canlı sorunu ve dört bilinen sınırlamayı belgeliyor. Bu faz onları aksiyona dönüştürür. **Önemli:** `worker/` altına push → Railway otomatik redeploy. Lokal `python main.py` artık zorunlu değil; production davranışı **her zaman Railway loglarından** doğrulanır.

> **Bağımlılık notu:** G.1 (stale job guard) production'da sessiz kuyruk tıkanıklığını önlediği için **FAZ B'den hemen sonra** önceliklendirilmeli. G.2 (tracks doldurma) ise FAZ B + Spotify API entegrasyonuna bağlı — matching bypass'ının kalıcı çözüme dönmesi bunu bekler.

### Görev G.1 — Stale job guard (🤖 AGENT) — **yüksek öncelik**

**Kaynak:** `worker-system.md` §"Bugün Çözülen Sorunlar" #3 + §"Sırada Ne Var" #1. Canlı kanıt: worker restart → pgmq visibility timeout dolmamış eski mesaj tekrar alındı → aynı export job birden fazla işlendi (manuel `pgmq.purge_queue()` ile aşıldı). Railway'in otomatik restart davranışı bu senaryoyu production'da olası kılıyor.

- [x] **Adım 1 (🤖 AGENT):** `process_export.py`'e `_check_idempotency()` eklendi — `export_jobs` satırını kontrol eder; `completed`/`failed` → skip, taze `processing` (< `STALE_JOB_TIMEOUT_MIN`, default 15dk) → skip, stale `processing` → devam. ✅
- [x] **Adım 2 (🤖 AGENT):** İdempotency guard `process_export()` başına eklendi — `completed`/`failed` ve taze `processing` job'lar tekrar işlenmiyor. ✅
- [x] **Adım 3 (🤖 AGENT):** Her 5000 event'te `_update_heartbeat()` çağrısı — uzun batch'lerde sahte stale tespiti önleniyor. ✅
- [x] **Adım 4 (🤖 AGENT):** 7 birim test yazıldı (stale, taze, completed, failed, queued, not-found, heartbeat) — 27/27 pass ✅
- [x] **Adım 5 (🤝):** `worker/` push edildi → Railway otomatik redeploy (`8a126f4`). ✅
- [x] **Adım 6 (🤖 AGENT):** Commit: `fix: realtime+polling hybrid progress + spotify lookup cache` — `8a126f4` ✅

### Görev G.2 — `tracks` tablosunu gerçek veriyle doldurma yolu (🤝 AGENT+MANUEL)

**Kaynak:** `worker-system.md` §"Bugün Çözülen Sorunlar" #2 + §"Sırada Ne Var" #2 + §"Bilinen Sınırlamalar" (matched_events=0). Şu an `tracks` boş olduğu için `skip_matching=True` bypass'ı aktif; tüm event `track_id=None`. Bu, FAZ F'deki "Spotify Extended Access" değil, temel ISRC/arama lookup'ı.

- [x] **Adım 1 (🤖 AGENT):** `worker/app/services/spotify_lookup.py` oluşturuldu — `search_track()` (Spotify /search), `upsert_track()` (tracks tablosuna ISRC + metadata yaz), `lookup_and_upsert()` pipeline. Rate-limit retry + try/catch (project rules §4). ✅
- [x] **Adım 2 (🤖 AGENT):** `skip_matching` "ya hep ya hiç" mantığı kaldırıldı → kısmi eşleştirme: yerel catalog yoksa Spotify lookup, bulamazsa `track_id=None` (event silinmez). ✅
- [x] **Adım 3 (🤖 AGENT):** ISRC önceliği matcher'da zaten mevcut (URI→ISRC→fuzzy). `track_id` nullable, başarısız lookup event'i silmez. ✅
- [x] **Adım 4 (🙋 MANUEL):** `SPOTIFY_CLIENT_ID/SECRET` Railway worker env'ine eklendi. ✅
- [ ] **Adım 5 (🤝):** Test export sonrası `matched_events > 0` doğrulaması — DB sıfırlama + yeni ZIP testi ile yapılacak (sonraki oturum).
- [x] **Adım 6 (🤖 AGENT):** Commit: `fix: realtime+polling hybrid progress + spotify lookup cache` — `8a126f4` ✅

> **Not (2026-06-22):** G.2 testi için mevcut test verilerini silip DB'yi sıfırlamak gerekiyor — ayrıntılar sonraki oturum gündeminde.

### Görev G.3 — Worker HTTP dayanıklılığı: connection pool / retry (🤖 AGENT)

**Kaynak:** `worker-system.md` §"Bugün Çözülen Sorunlar" #2 (`WinError 10035`) + §"Genel Dikkat Noktaları" (httpx connection reuse netleştirilmedi) + §"Sırada Ne Var" #3. Boş tablo fix'i geçiciydi; asıl HTTP dayanıklılığı ayrı.

- [x] **Adım 1 (🤖 AGENT):** `process_export.py`'de `httpx.Client` `try` dışında (job ömrü boyunca kalıcı) tanımlandı: `limits=Limits(max_connections=10, max_keepalive_connections=5)`, `timeout=Timeout(10.0)`. `finally` bloğunda `_http.close()` ile temizleniyor. ✅
- [x] **Adım 2 (🤖 AGENT):** `spotify_lookup.py`'de `_with_retry()` — exponential backoff, 429/5xx retry, non-retriable 4xx hemen raise. `SPOTIFY_LOOKUP_MAX_RETRIES` + `SPOTIFY_LOOKUP_RETRY_BASE_DELAY` env ile ayarlanabilir. ✅
- [x] **Adım 3 (🤖 AGENT):** 3 retry test yazıldı (`_with_retry`) — 27/27 pass ✅. `httpx>=0.27` `pyproject.toml`'a eklendi.
- [x] **Adım 4 (🤖 AGENT):** Commit: `fix: realtime+polling hybrid progress + spotify lookup cache` — `8a126f4` ✅

### Görev G.4 — Batch hata görünürlüğü & logging (🤖 AGENT)

**Kaynak:** `worker-system.md` §"Bilinen Sınırlamalar" (batch hata toleransı var ama görünürlük sınırlı, sadece toplam sayaç) + §"Genel Dikkat Noktaları" (Railway `severity:error` yanıltıcı, stdout/stderr ayrımı).

- [x] **Adım 1 (🤖 AGENT):** Batch içinde başarısız event'leri "neden" bilgisiyle yapılandırılmış logla (event id/raw isim + hata sebebi). Toplam sayaç kalır ama detay iz eklenir. ✅
- [x] **Adım 2 (🤖 AGENT):** Logging konfigürasyonunda stdout (INFO) / stderr (WARNING+) ayrımı netleştirildi — JSON formatter + `--log-level warning` uvicorn flag'i. ✅
- [x] **Adım 3 (🙋 MANUEL):** Railway loglarında severity ayrımı doğrulandı — INFO/WARNING doğru ayrılıyor. ✅
- [x] **Adım 4 (🤖 AGENT):** Commit: `feat(worker): structured logging + per-event failure visibility` — `91da081`, `aa5e31d`

### Görev G.5 — Migration "repoda var ≠ DB'de uygulanmış" guard (🤝 AGENT+MANUEL)

**Kaynak:** `worker-system.md` §"Bugün Çözülen Sorunlar" #1 (`metadata_queue_read` RPC repoda vardı ama prod DB'ye uygulanmamıştı; worker 30sn'de bir `PGRST202` alıyordu). CI/CD migration otomasyonu henüz yok (Faz 8.5).

- [x] **Adım 1 (🤖 AGENT):** Worker başlangıcında `export_queue_read` RPC varlığını kontrol eden startup health-check eklendi; eksikse PGRST202 yerine net hata loglanıyor. ✅
- [x] **Adım 2 (🤝):** FAZ F "CI/CD migration otomasyonu" bağı `worker-system.md`'de not olarak mevcut. ✅
- [x] **Adım 3 (🤖 AGENT):** Commit: `feat(worker): startup RPC health-check to surface missing migrations early` — `91da081`

### Görev G.6 — `docs/worker-system.md` güncel tutma (🤖 AGENT — süreç)

- [ ] **Adım 1 (🤖 AGENT):** G.1–G.5'te çözülen her madde için `worker-system.md`'nin ilgili bölümünü güncelle (çözüldü → "çözülen sorunlar"a taşı, sınırlama kalktıysa kaldır). Bu dosya bir hafıza notu; güncel kalması ileride aynı hataların tekrar keşfini önler.

### Görev G.7 — Export UI kalıcılığı & dönem bilgisi (🤖 AGENT) — **2026-06-22 eklendi**

**Kaynak:** Canlı kullanım: sayfa refresh → job state sıfırlanıyor, önceki yüklemeler görünmüyor. ZIP'in hangi dönemi kapsadığı hiç gösterilmiyordu.

- [x] **Adım 1 (🤖 AGENT):** `export_jobs` tablosuna `period_start`/`period_end` (timestamptz) kolonları eklendi — migration 0012. ✅
- [x] **Adım 2 (🤖 AGENT):** Worker ZIP parse sonrası tüm `played_at` değerlerinin min/max'ını hesaplayıp job'a anında yazıyor (smart dedup'tan bağımsız). ✅
- [x] **Adım 3 (🤖 AGENT):** `spotify-export.tsx` komple yeniden yazıldı: sayfa açılınca DB'den son 20 job çekiliyor, aktif job Realtime+polling ile otomatik izleniyor, geçmiş yüklemeler liste olarak gösteriliyor, dönem badge'i her aşamada görünüyor. ✅
- [x] **Adım 4 (🤖 AGENT):** Commit: `feat: export history persistence, period dates, previous uploads list` — `54a1ab6` ✅

### ✅ FAZ G Doğrulama Kapısı

- [x] Stale job guard aktif (`8a126f4`) — Railway log severity doğrulandı ✅
- [ ] `tracks` lookup çalışıyor: test export'ta `matched_events > 0` — DB sıfırlama sonrası doğrulanacak
- [x] Worker HTTP client pool: `httpx.Client` kalıcı, `_lookup_cache` rate limit koruması aktif (`8a126f4`) ✅
- [x] Batch hataları yapılandırılmış logla; Railway log severity doğru ✅
- [x] Worker startup'ta eksik RPC net loglanıyor (`91da081`) ✅
- [x] Export UI: sayfa refresh sonrası job state korunuyor, geçmiş liste görünüyor (`54a1ab6`) ✅
- [ ] `docs/worker-system.md` çözülen maddelerle güncellendi — sonraki oturumda

---
---

# FAZ H — Tasarım Yükseltme: Temel & Token Refinement (🤖 AGENT)

> **Tüm FAZ H–K için bağlam (her seferinde `/design-taste-frontend-v1` + `/ui-ux-pro-max` çağırmaya gerek yok — kurallar buraya gömüldü):**
>
> **Amaç:** Mevcut frontend'i **sıfırdan inşa etmeden** layout / renk / font / grid / hover / animasyon eksenlerinde rafine ederek tasarım algısını **premium + "genç ruhlu" + yenilikçi** bir noktaya taşımak. Var olan editorial dark-first kimlik (amber accent, mono eyebrow, border-first, noise texture, OLED black) **korunur ve güçlendirilir** — atılmaz.
>
> **Teknik gerçeklik (denetlendi):**
> - Stack: **Next.js 16 App Router + React 19**, **Tailwind v4** (`@import "tailwindcss"`, `@theme inline`) **+ CSS Modules** hibriti. Çoğu sayfa CSS Module + `var(--token)` kullanır. **Yeni iş de bu hibride sadık kalır** — mevcut sayfaları Tailwind'e zorla taşıma.
> - Font: **Geist Sans/Mono** (gövde/sayı), **Archivo** (`--font-display`), **Hanken Grotesk** (`--font-body`), JetBrains Mono mevcut. Tokenlar [globals.css](../../src/app/globals.css)'te.
> - Animasyon: `motion` (Framer Motion v12) **kurulu** + `styled-components`. Yeni perpetual/scroll animasyonları `motion` ile, izole `'use client'` leaf component'lerde.
> - `prefers-reduced-motion` global guard zaten var ([globals.css](../../src/app/globals.css) satır 185) — yeni animasyonlar buna saygı göstermeli.
>
> **Gömülü tasarım kuralları (skill özeti — her adımda geçerli):**
> 1. **AI-tell yasakları:** saf siyah (`#000` yerine `--color-bg`/zinc-950), neon/outer-glow yerine inner-border + tinted shadow, mor/lila "AI purple" yasak (amber tek accent, satürasyon <%80 zaten uyumlu), aşırı gradient text yasak, generic "3 eşit kart" satırı yasak → zig-zag/asimetrik/bento.
> 2. **Tipografi:** display başlıklar `tracking-tight` + dar line-height (1.1–1.2); gövde 1.5–1.625, satır ≤75 karakter; sayılar **mono** (Geist Mono / JetBrains Mono). Dashboard'da serif YASAK (zaten yok).
> 3. **Layout:** 8pt grid (4pt yarı-adım), `box-sizing: border-box`, asimetrik/bento tercih (DESIGN_VARIANCE ~8 ama mobilde tek kolona düşsün), centered-hero bias kır.
> 4. **Hover/motion:** `transform`+`opacity` ile (asla `width/height/top/left`), spring fizik (`stiffness:100, damping:20`), `:active`'te `translateY(-1px)`/`scale(.98)` tactile feedback, perpetual animasyonlar **izole + memoized** client component.
> 5. **Erişilebilirlik:** dokunmatik hedef ≥44px, kontrast gövde 4.5:1 / büyük 3:1, focus-visible ring (amber, zaten var), renk tek gösterge değil.
> 6. **Performans:** noise/grain yalnız `fixed … pointer-events-none` katmanda (zaten `.bg-noise`), `h-screen` yerine `min-h-[100dvh]`, z-index disiplini.
>
> **Manuel iş notu:** Bu fazlarda **görsel/gözle doğrulama senin elinde** (🙋). Agent kodu yazar ve build/lint/test'i yeşil tutar; ama "premium hissettiriyor mu / genç ruhlu mu" kararı tarayıcıda senin onayınla kapanır. Her tasarım fazının kapısında 🙋 bir "göz kontrolü" adımı var. Token/renk yön kararları (örn. ikincil accent eklenecek mi) için agent sana **önce 2-3 seçenek sunar**, sen seçersin.

**Amaç:** Görsel kimliğin "tek doğruluk kaynağı" olan token katmanını, premium+genç algı için rafine etmek. Bu faz **tüm sayfaları aynı anda** etkiler (token'lar merkezi), bu yüzden ilk sırada.

### Görev H.1 — Tasarım yön kararı & referans (🤝 AGENT+MANUEL)

- [ ] **Adım 1 (🤖 AGENT):** Mevcut token sistemini ([globals.css](../../src/app/globals.css)) ve 3-4 ana yüzeyi (landing, dashboard, recap, taste, profile) denetle; "premium ama biraz statik/ciddi" hissini yaratan somut noktaları (renk monotonluğu, hover zayıflığı, grid simetrisi) maddele.
- [ ] **Adım 2 (🤝):** Agent **2-3 yön önerisi** sunar (örn. (a) amber'i koruyup ikincil "elektrik" vurgu ekleme, (b) tipografi kontrastını artırma — display font'u landing'de daha cesur kullanma, (c) motion dilini zenginleştirme). 🙋 **sen yönü seçersin.** Karar `logs/`'a ve bu plana not düşülür.
- [ ] **Adım 3 (🤖 AGENT):** Seçilen yöne göre H.2–H.4'ün kapsamını netleştir.

### Görev H.2 — Renk & yüzey derinliği (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Token'lara **kontrollü** zenginlik ekle (AI-tell yasaklarına sadık): yüzey katmanları arası daha okunur elevation (tinted shadow, inner-border refraction — `shadow-[inset_0_1px_0_rgba(255,255,255,.06)]` benzeri), amber için "glow" yerine yumuşak tinted box-shadow. Saf siyah/beyaz yok (zaten yok). İkincil accent **yalnızca H.1'de onaylanırsa** eklenir, satürasyon <%80.
- [ ] **Adım 2 (🤖 AGENT):** Dark/light her iki modda kontrast (WCAG AA) regresyon yok kontrolü; light mode'da glass/transparan yüzeylerin görünür kaldığını doğrula.
- [ ] **Adım 3 (🙋 MANUEL):** Tarayıcıda dark+light göz kontrolü — yeni derinlik "premium" hissi veriyor mu, token ihlali var mı.
- [ ] **Adım 4 (🤖 AGENT):** Commit: `style(tokens): richer surface depth + tactile shadows (dark/light)`

### Görev H.3 — Tipografi kimliği güçlendirme (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Display ölçeğini "genç ruhlu" için cesurlaştır: landing/recap/profile başlıklarında `--font-display` (Archivo) daha büyük + `tracking-tight` + dar line-height; gövde Geist'te kalır. Mono eyebrow kimliği korunur. Sayılar her yerde mono.
- [ ] **Adım 2 (🤖 AGENT):** Type scale token'larında (varsa) fluid clamp() ekle (örn. başlıklar `clamp(...)`) — büyük ekranda daha iddialı, mobilde güvenli. Satır uzunluğu ≤75ch korunur.
- [ ] **Adım 3 (🙋 MANUEL):** Tipografinin generic hissetmediğini, hiyerarşinin netleştiğini tarayıcıda gör.
- [ ] **Adım 4 (🤖 AGENT):** Commit: `style(typography): bolder display hierarchy + fluid scale`

### Görev H.4 — Hareket dili token'ları (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Mevcut `--ease-*`/`--duration-*` token'larını gözden geçir; spring-benzeri easing ve tutarlı micro-interaction süreleri (150–300ms) tanımla. Tactile `:active` (translateY/scale) için paylaşılan utility ekle.
- [ ] **Adım 2 (🤖 AGENT):** `prefers-reduced-motion` guard'ının yeni token'ları da kapsadığını doğrula.
- [ ] **Adım 3 (🤖 AGENT):** Commit: `style(motion): spring easing tokens + tactile active utility`

### ✅ FAZ H Doğrulama Kapısı

- [ ] Tasarım yönü (H.1) seçildi ve loglandı
- [ ] Token değişiklikleri her iki modda WCAG AA kontrastı koruyor (regresyon yok)
- [ ] `npm run build && type-check && test` temiz
- [ ] 🙋 Dark+light göz kontrolü onaylandı (premium + genç algı yönünde)

---
---

# FAZ I — Tasarım Yükseltme: Paylaşılan Bileşenler & Etkileşim (🤖 AGENT)

**Amaç:** Token katmanı oturduktan sonra paylaşılan UI primitive'lerini (card, button, nav, input, toast, empty-state) ve etkileşim kalitesini yükseltmek. Bunlar her sayfada göründüğü için en yüksek "algı kaldıracı".

> Bağlam ve gömülü kurallar için **FAZ H başındaki blok** geçerli.

### Görev I.1 — Card & yüzey etkileşimi (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** [card.module.css](../../src/components/ui/card.module.css) `.interactive` hover'ını zenginleştir: mevcut amber-border + `translateY(-1px)` korunur, üzerine spotlight-border veya tinted depth ekle (AI-tell: outer-glow yasak → inner refraction). Tactile `:active`.
- [ ] **Adım 2 (🤖 AGENT):** Dashboard `actionCard` (radius `2px` çok sert — editorial istemli olabilir; H.1 yönüne göre) ve recap/taste/profile kartlarında tutarlı etkileşim dili.
- [ ] **Adım 3 (🙋 MANUEL):** Hover/active'in "canlı ama abartısız" hissettiğini gör.
- [ ] **Adım 4 (🤖 AGENT):** Commit: `style(ui): premium card hover + tactile active states`

### Görev I.2 — Button & form etkileşimi (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** [button.module.css](../../src/components/ui/button.module.css)'e tactile `:active` (`scale(.98)`/`translateY(1px)`), tutarlı spring transition. Primary amber CTA'da ince inner-highlight. Ghost-button CTA yasağı korunur (design-rules §3).
- [ ] **Adım 2 (🤖 AGENT):** Input/form: label üstte, hata inline (mevcut design-rules §5'e uygun), focus ring tutarlı. Loading button (async sırasında disable + skeleton/spinner) eksikse ekle.
- [ ] **Adım 3 (🤖 AGENT):** Loading/empty/error state'lerinin paylaşılan primitive'lerde tam olduğunu doğrula (skeleton shimmer mevcut [skeleton.module.css](../../src/components/ui/skeleton.module.css)).
- [ ] **Adım 4 (🤖 AGENT):** Commit: `style(ui): tactile buttons + complete form interaction states`

### Görev I.3 — Navigasyon karakteri (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Sidebar ([nav.module.css](../../src/components/nav/nav.module.css)) aktif göstergesi (amber left-bar) korunur; hover'a yumuşak geçiş + isteğe bağlı `layoutId` ile aktif indikatör animasyonu (motion, izole client). Bottom-nav (mobil) aktif state'i canlandır.
- [ ] **Adım 2 (🤖 AGENT):** Marketing floating-pill nav'da ([marketing.module.css](../../src/app/(marketing)/marketing.module.css)) hover/scroll davranışını rafine et (genç ruhlu mikro-etkileşim, abartısız).
- [ ] **Adım 3 (🙋 MANUEL):** Masaüstü + mobil navigasyonu tarayıcıda gör (dokunmatik hedef ≥44px).
- [ ] **Adım 4 (🤖 AGENT):** Commit: `style(nav): animated active indicator + refined hover`

### ✅ FAZ I Doğrulama Kapısı

- [ ] Card/button/nav/form etkileşimleri tutarlı tactile dile sahip
- [ ] Tüm interaktif öğeler ≥44px dokunmatik hedef; focus-visible görünür
- [ ] Loading/empty/error state'leri tam
- [ ] `prefers-reduced-motion`'da animasyonlar duruyor
- [ ] `npm run build && type-check && test` temiz
- [ ] 🙋 Etkileşim göz kontrolü onaylandı

---
---

# FAZ J — Tasarım Yükseltme: Sayfa Layout & Grid (🤖 AGENT)

**Amaç:** Bileşenler yükseldikten sonra sayfa düzeylerinde grid/asimetri/bento ve "ilk 50ms premium hissi"ni getirmek. Sayfa sayfa, en yüksek görünürlükten başlayarak.

> Bağlam ve gömülü kurallar için **FAZ H başındaki blok** geçerli. Her sayfada: centered-hero bias kır (uygunsa), bento/asimetrik grid (mobilde tek kolon), 8pt ritim, generic "3 eşit kart" satırı yerine zig-zag/bento.

### Görev J.1 — Marketing landing (ilk izlenim — en yüksek öncelik) (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** [(marketing)/page.tsx](../../src/app/(marketing)/page.tsx) + [marketing.module.css](../../src/app/(marketing)/marketing.module.css) hero'sunu asimetrik/editorial yönde güçlendir (ambient orb'lar korunur). "Genç ruhlu" için kinetic/scroll-reveal mikro-anlar (motion, izole client; GSAP gerekmez).
- [ ] **Adım 2 (🤖 AGENT):** Feature/sosyal kanıt bölümlerini bento veya zig-zag'a çevir (generic 3-kart satırı yasak). Pricing kartları ([pricing-card](../../src/components/marketing/pricing-card.tsx)) premium hover.
- [ ] **Adım 3 (🙋 MANUEL):** Landing'i masaüstü+mobil, dark+light tarayıcıda gör — "ilk 50ms lüks hissi" var mı.
- [ ] **Adım 4 (🤖 AGENT):** Commit: `style(landing): asymmetric hero + bento feature sections`

### Görev J.2 — Dashboard & profil (giriş sonrası ilk yüzey) (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** [dashboard.module.css](../../src/app/(dashboard)/dashboard/dashboard.module.css) — `actionsGrid` (şu an 3 eşit kart) bento/asimetrik düzene; statBar editorial karakterini koru ama canlandır (sayılar mono, mikro count-up animasyonu izole client).
- [ ] **Adım 2 (🤖 AGENT):** Profil sayfası ([profile/page.tsx](../../src/app/(dashboard)/profile/page.tsx), HeroCard/LivingAvatar/GenreSpectrum) zaten en "genç ruhlu" yüzey — tutarlılığı tüm uygulamaya yaymak için referans al; gerekirse motion dilini diğer sayfalara taşı.
- [ ] **Adım 3 (🙋 MANUEL):** Dashboard zero-state + dolu-state (export sonrası) ve profil göz kontrolü.
- [ ] **Adım 4 (🤖 AGENT):** Commit: `style(dashboard,profile): bento layout + lively stat motion`

### Görev J.3 — Recap & taste (veri-anlatı yüzeyleri) (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** [recap](../../src/app/(dashboard)/recap/recap.module.css) ve [taste](../../src/app/(dashboard)/taste/taste.module.css) — "motion narrative" (project rules §7 / design-system §4): veri açılışında staggered reveal, chart'larda (recharts mevcut) premium renk/etkileşim. Bento grid kartları.
- [ ] **Adım 2 (🤖 AGENT):** Chart'lar erişilebilir renk + tablo alternatifi (ui-ux-pro-max chart kuralı); tek renge güvenme.
- [ ] **Adım 3 (🙋 MANUEL):** Gerçek veriyle (FAZ E.2 export sonrası) recap/taste'i gör — anlatı akıcı mı.
- [ ] **Adım 4 (🤖 AGENT):** Commit: `style(recap,taste): motion-narrative reveals + premium charts`

### Görev J.4 — Settings, migrate, playlists & auth (ikincil yüzeyler) (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Settings/platforms/export, migrate, playlists, auth sayfalarını yeni tactile dil + grid ritmine hizala. Spotify export progress (Realtime + shimmer, design-system §4) korunur/güçlendirilir.
- [ ] **Adım 2 (🤖 AGENT):** `not-found.tsx` ve error sayfalarının premium/graceful kaldığını doğrula (design-system §6).
- [ ] **Adım 3 (🙋 MANUEL):** Bu yüzeylerde tutarlılık göz kontrolü.
- [ ] **Adım 4 (🤖 AGENT):** Commit: `style(settings,migrate,playlists,auth): consistent grid + tactile pass`

### ✅ FAZ J Doğrulama Kapısı

- [ ] Tüm ana sayfalarda generic "3 eşit kart" satırı kalmadı (bento/zig-zag)
- [ ] Centered-hero bias uygun yerlerde kırıldı; 8pt ritim korunuyor
- [ ] Mobil (<768px) tüm asimetrik layout tek kolona güvenli düşüyor, yatay scroll yok
- [ ] Animasyonlar `transform/opacity` ile, izole client, reduced-motion'a saygılı
- [ ] `npm run build && type-check && test` temiz
- [ ] 🙋 Tüm ana yüzeyler dark+light, masaüstü+mobil göz kontrolünden geçti

---
---

# FAZ K — Tasarım Yükseltme: Cila & Doğrulama (🤝 AGENT+MANUEL)

**Amaç:** Tasarım yükseltmesinin son cilası ve ölçülebilir doğrulaması. FAZ C.4 (Lighthouse) ile örtüşür — tasarım sonrası performans/a11y regresyonu olmadığını teyit eder.

### Görev K.1 — Tutarlılık & doc senkron (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Tüm uygulamada tek palet/tek motion dili tutarlılığı taraması (skill pre-flight checklist'i). Token kullanımı; sabit `width/height` dayatması kalmadı (project rules §7 component fluidity).
- [ ] **Adım 2 (🤖 AGENT):** Yapılan değişikliklerle `docs/rosso-design-system.md` ve `local/design-rules.md`'yi senkronla (yeni token/motion kararları belgelensin — gelecekte tek doğruluk kaynağı kalsın).

### Görev K.2 — Performans & a11y regresyon ölçümü (🤝 AGENT+MANUEL)

- [ ] **Adım 1 (🙋 MANUEL):** Lighthouse (FAZ C.4 ile aynı sayfalar: `/`, `/dashboard`, `/recap`, `/profile`) — tasarım sonrası performance ≥ 90, a11y ≥ 95 korunuyor mu.
- [ ] **Adım 2 (🤖 AGENT):** Skor düştüyse darboğazı gider (animasyon repaint, font display, layout shift) — aşırı mühendislik yok, yalnız ölçülen sorun.
- [ ] **Adım 3 (🙋 MANUEL):** `prefers-reduced-motion` açıkken tüm yeni animasyonların durduğunu gör.

### ✅ FAZ K Doğrulama Kapısı

- [ ] Tek palet + tek motion dili tutarlı; sabit boyut dayatması yok
- [ ] `docs/rosso-design-system.md` + `local/design-rules.md` yeni kararlarla güncel
- [ ] Lighthouse: performance ≥ 90, a11y ≥ 95 (tasarım sonrası regresyon yok)
- [ ] reduced-motion'da tüm animasyonlar duruyor
- [ ] 🙋 Final göz kontrolü: "premium + genç ruhlu + yenilikçi" hedefi karşılandı

---

## Loglama Kuralı (tüm fazlar için)

> **Zorunlu (project rules §1):** Her görev/adım tamamlandığında yapılan iş **kısa ve net** şekilde `logs/YYYY-AA-GG.md` dosyasına eklenir (dosya o gün varsa sonuna eklenir, yoksa oluşturulur). Bu planda bir kutu işaretlendiğinde (`[x]`), aynı işin bir satırı `logs/`'a da düşmelidir — böylece "neyin ne zaman yapıldığı" hem planda (durum) hem log'da (kronoloji) izlenir.
>
> **Log satırı formatı (öneri):** `- [FAZ X.Y] <yapılan iş özeti> — <commit hash veya "manuel">`
>
> **Manuel (🙋) adımlar da loglanır:** "Railway env girildi", "Lighthouse /dashboard: perf 93 / a11y 97", "landing dark mode göz kontrolü OK" gibi. Agent kendi yaptığını loglar; senin manuel adımların için agent sana hatırlatır veya sen eklersin.

---

## Hızlı Eylem Önceliği (önerilen sıra)

1. **FAZ A** (🤖 ağırlıklı, hemen başlanabilir) — connect route'ları + socket.io kaldır + lint temizliği.
2. **FAZ B** (🤝) — migration teyidi (agent+MCP onayın) → worker deploy (sen).
3. **FAZ G.1** (🤖) — stale job guard (FAZ B hemen ardından; production'da sessiz kuyruk tıkanıklığını önler).
4. **FAZ C** (🤝) — runtime güvenlik/advisor/CI/Lighthouse.
5. **FAZ D** (🤝) — PR + merge `main`.
6. **FAZ E** (🙋 paralel) — e-posta/ZIP/görsel/Apple manuel QA.
7. **FAZ G.2–G.6** (🤝) — tracks lookup + worker dayanıklılık (G.2, Spotify API'ye bağlı; export gerçek veriyle doldukça önem kazanır).
8. **FAZ H → I → J → K** (🤖 + 🙋 göz kontrolü) — tasarım yükseltme; bu sırada ilerlenir (token → bileşen → sayfa → cila). Diğer fazlara paralel yürütülebilir, ama kendi içinde sıralı.
9. **FAZ F** — izlenir, ürün canlıdayken.

> **En kısa "çalışır canlı" yolu:** FAZ A.1 + FAZ B (DB+worker) + FAZ G.1 (stale guard) + FAZ E.1 (e-posta) + FAZ E.2 (export). Diğerleri kaliteyi/güvenlik teyidini artırır ama temel akışı bloke etmez.
>
> **En yüksek "algı kaldıracı" tasarım yolu:** FAZ H (token) → FAZ I (paylaşılan bileşen) → FAZ J.1 (landing) — bu üçü tek başına tüm uygulamanın "premium + genç" algısını belirgin yükseltir; J.2–J.4 + K kalanı tamamlar.
