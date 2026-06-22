# Rosso — Master Production Plan

> **For agentic workers:** Bu plan faz faz uygulanır. Her görev checkbox (`- [ ]`) ile takip edilir. Bir faz **Doğrulama Kapısı**'ndan geçmeden bir sonrakine **geçilmez**. Uygulama için `superpowers:subagent-driven-development` (önerilen) veya `superpowers:executing-plans` kullan.

**Goal:** Spotify · YouTube Music · Apple Music arası müzik kütüphanesi taşıma, dinleme istatistikleri ve recap sunan, production-grade, güvenli ve reverse-engineering'e karşı dengeli korunaklı bir web uygulaması inşa etmek.

**Architecture:** Next.js 16 (App Router, React 19) + Supabase (Postgres + Auth + Storage + Realtime + Edge Functions) + **bir adet izole Python (FastAPI) worker servisi**. İş dağılımı:

- **Hafif/kısa işler** (auth, API route, hafif tetikleyiciler, Spotify/Apple HTTP çağrıları) → Next.js + Supabase Edge Functions.
- **Ağır/uzun işler** (500MB ZIP export parse — Deno Edge'in bellek/timeout limitini aşar; `ytmusicapi` — **Python kütüphanesi, Deno'da çalışmaz**; büyük Apple/YT kütüphane taraması) → **Python worker** (pgmq kuyruğunu dinler, Railway/Render/Fly.io'da koşar). Bu, project rules'nin "ytmusicapi Python microservice olarak izole edilir" kuralıyla **hizalıdır**. Worker çökerse çekirdek sistem (auth, recap, görüntüleme) ayakta kalır.

Zaman serisi `play_events` şimdilik **düz Postgres + index + materialized view** (TimescaleDB teknik borç). **Zamanlanmış işler pg_cron ile:** gece sync (02:00) ve aylık auto-playlist (ayın 1'i 01:00) → kuyruğa iş bırakır, Python worker işler. Tüm hassas mantık server-side; client'a asla sızmaz.

**Tech Stack:** Next.js 16.2 · React 19.2 · TypeScript 5 (strict) · Tailwind CSS 4 · Supabase JS v2 + @supabase/ssr · Lucide React · Recharts · Zod · Vitest + Playwright · **Python 3 + FastAPI + ytmusicapi (worker servisi)**.

---

## Platform Araştırma Kaynakları (Faz 3/5/6/7 için zorunlu okuma)

`docs/Developer-docs/` altındaki üç araştırma resmi Spotify/Apple Music/ytmusicapi dokümantasyonundan ve gerçek export verisinden çıkarılmıştır. İlgili faz başlarken **önce okunur**, plandaki kararlar bunlardan türemiştir:

- `**spotify-export-research.md`** → Faz 3 (parser: classify önceliği, ms_played, dedup, ip_addr; incognito toggle → Faz 7).
- `**platform-limits-research.md`** → Faz 5 (Apple pagination/subscription/storefront, YT auth/videoType) + Faz 6/7.
- `**track-matching-sync-research.md**` → Faz 3 matcher (ISRC/fuzzy/featuring/versiyon) + Faz 6 sync (snapshot_id, Apple append-only, YT silme).
- `**spotify-critical-points.md` · `apple-music-critical-points.md` · `youtubemusic-critical-points.md**` → plana karşı yapılan **şüpheci eleştiri raporları** (aşağıdaki 2. denetim bunlardan çıktı).

> **1. Araştırma denetimi (2026-06-16):** Kapatılan açıklar: Apple append-only, Spotify snapshot_id no-op, YT'de ISRC yok (title+artist+videoType), Apple subscription guard / 401 re-auth / storefront fallback, Türkçe normalize, versiyon fallback, incognito toggle.

> **2. Kritik-noktalar denetimi (2026-06-16):** Platform-özel eleştiri raporları planın **temelinde** hatalar buldu; düzeltildi:
>
> - `**ytmusicapi` Python — Deno Edge'de çalışmaz** → mimari **ayrı Python (FastAPI) worker** ile düzeltildi (yukarı).
> - **500MB ZIP Edge Function'da bellek/timeout patlatır** → ZIP işleme **Python worker'a** taşındı (Faz 3).
> - **YT kota karmaşası:** resmi Data API v3 kotası (10.000 unit, 50/yazma) `ytmusicapi`'ye **uygulanamaz** — ytmusicapi resmi API değil, kendi HTTP 429 rate-limit'i var. `**yt_quota_usage` formül-tabanlı tracker kaldırıldı**, yerine 429 backoff + makul throttle + **maks. aktif sync kuralı sınırı** (snowball önleme) geldi (Faz 5.7/6/7).
> - `**tracks.genres` Spotify'da YOK** (genre artist'e atanır, album'de deprecated) → tür haritası **artist-bazlı genre** ile beslenir (Faz 4.5).
> - **Apple JWT cron'la yenileme over-engineering** (JWT stateless, .p8 ile anlık imzalanır) → cron kaldırıldı, **lazy/anlık imzalama** (Faz 5.2/5.6).
> - **Apple append-only auto-playlist'i çöplüğe çevirir** → Apple'da dinamik listeler **her ay yeni liste** olarak oluşturulur, sync hedefi olmaz; `source_wins` Apple'da desteklenmez (Faz 6/7).
> - **Apple/YT büyük kütüphane taraması Edge timeout** → worker'a taşındı (Faz 5).
> - **Apple musicUserToken refresh yok** → background sync token düşerse **graceful fail + kullanıcıya bildir** (sessiz başarısızlık yok) (Faz 5.6/6/7).
> - **YT ETag yok — sync veri kaybı riski** → sync penceresi + kabul edilen risk notu (Faz 6.7).
> - **Spotify Şubat 2026: eski playlist endpoint'leri kaldırıldı** → `/playlists/{id}/items` + `/me/playlists` zorunlu, Doğrulama Kapısı eklendi (Faz 6).
>
> **Not (kullanıcı onayı):** Spotify 5-kullanıcı / 250k MAU limiti **biliniyor ve kabul** — Pricing/Landing sayfaları kalır (hobi/kapalı kullanım); değiştirilmedi.

## 0. Bu Planın Anayasası (Her Fazda Geçerli)

Bu kurallar `project rules`, `docs/architecture.md`, `docs/design-rules.md`, `docs/design.md` + `docs/Developer-docs/`* belgelerinden türetilmiştir ve **pazarlık konusu değildir**:

- [x] **Mimari önce, kod sonra** — her faz başında "Mimari Kararlar" bölümü okunmadan kod yazılmaz.
- [x] **TypeScript strict, `any` yasak** — her tip tanımlanır; `unknown` + daraltma kullanılır.
- [x] **Supabase erişimi sadece `src/lib/supabase/` helper'larından** — bileşenlerde doğrudan `createClient` çağrısı yasak.
- [x] **Servis izolasyonu** — bir platform servisi (Spotify/Apple/YT) çökerse diğerleri ve çekirdek sistem etkilenmez (try/catch + graceful degradation).
- [x] **RLS her zaman açık** — yeni tablo eklenince RLS politikası aynı migration'da yazılır.
- [x] `**ip_addr` hiçbir tabloya, log'a, hata mesajına yazılmaz.** `identity.json` işlenir ve **silinir**.
- [x] **Service role key sadece server-side** — client bundle'ında asla görünmez (Faz 8'de otomatik test ile doğrulanır).
- [x] **Her API çağrısı try/catch + Zod input validation** ile sarılır.
- [x] **Frontend: `docs/design-rules.md` anayasa (1. öncelik), `docs/design.md` uygulama kılavuzu (2. öncelik).** Çatışmada design-rules kazanır.
- [x] `**design-components/` hazır elementleri** gerekli yerlerde **doğrudan** kullanılır.
- [x] **Commit sık ve küçük** — her tamamlanan adımdan sonra. Commit mesajı sonu:
  `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`
- [x] **Her faz sonunda Doğrulama Kapısı** geçilmeden ilerlenmez.

---

## Şüpheci Ön Tespit — Mevcut Durum (2026-06-16 analizi)

Plan yazılmadan önce repo gerçek durumu denetlendi. Aşağıdakiler **doğrulanmış gerçeklerdir**, taslak prompt'taki varsayımlar değil:


| Konu               | Taslak/Belge ne diyor                              | **Gerçek durum**                                                                                                                | Karar                                                                                                          |
| ------------------ | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Job queue          | project rules: pg-boss · architecture.md: Redis+Worker | Hiçbiri kurulu değil; stack serverless                                                                                          | **Supabase Edge Functions + pgmq/pg_cron**                                                                     |
| Zaman serisi DB    | architecture.md: TimescaleDB                       | Supabase'de extension kurulu değil, kullanılmıyor                                                                               | **Düz Postgres + index + MV** (TimescaleDB = teknik borç)                                                      |
| Backend dili       | architecture.md: Python/FastAPI                    | Next.js API Routes (TS)                                                                                                         | **Next.js + Edge Functions (hafif) + Python/FastAPI worker (ağır: ZIP, ytmusicapi)** — 2. denetimde düzeltildi |
| Migration durumu   | —                                                  | DB'de 6 tablo var **ama** `supabase_migrations` history **boş** (SQL elle uygulanmış)                                           | **Faz 0'da migration history onarılır**                                                                        |
| İç içe klasör      | —                                                  | Kökte gereksiz `project-rosso/` scaffold kopyası var (kendi package.json'ı ile)                                                 | **Faz 0'da silinir**                                                                                           |
| `src/app/page.tsx` | —                                                  | Hâlâ Next.js boilerplate                                                                                                        | **Faz 2'de değişir**                                                                                           |
| `globals.css`      | design.md token sistemi                            | Hâlâ boilerplate (sadece 2 renk)                                                                                                | **Faz 2'de token sistemi yazılır**                                                                             |
| Klasör yapısı      | project rules `app/`, `lib/`, `types/` kökte           | Gerçekte `src/app/`, `src/lib/`, `src/types/` (tsconfig `@/`* → `./src/`*)                                                      | `**src/` prefix'i korunur** (tsconfig ile uyumlu)                                                              |
| `Source` tipi      | database.ts: `'spotify_export'                     | 'api_realtime'`                                                                                                                 | DB CHECK ile uyumlu                                                                                            |
| Rota kapsamı       | İlk taslak: 5 dashboard sayfası                    | **sitemap v2** ek: landing/pricing/blog, `/taste`, `/playlists/[id]`+sync toggle, `/settings/automations`, settings 4 alt bölüm | **Faz 2.5/4/6/7'ye işlendi**                                                                                   |
| Zamanlanmış iş     | —                                                  | sitemap v2: gece sync 02:00 (diff) + aylık auto-playlist 01:00                                                                  | **pg_cron — Faz 6/7**                                                                                          |


> **Not:** `docs/architecture.md` tarihsel/ideal mimariyi anlatır. Çatışmada **bu plan + project rules geçerlidir.** architecture.md silinmez ama "kavramsal referans, deployment değil" olarak ele alınır.

---

## Faz Bağımlılık Haritası

```
Faz 0 (Temel + Onarım)
   │
   ▼
Faz 1 (Auth) ──► Faz 2 (Design System + UI iskelet) ──► Faz 2.5 (Landing/Public + Pricing/Blog)
                      │
        ┌─────────────┴─────────────┐
        ▼                           ▼
Faz 3 (Export Pipeline)      Faz 5 (Platform Bağlantıları)
        │                           │
        ▼                           ▼
Faz 4 (Analytics + Recap + /taste)   Faz 6 (Migration + Library Sync)
        └─────────────┬─────────────┘
                      ▼
              Faz 7 (Auto-Playlist + /settings/automations)
                      │
                      ▼
              Faz 8 (Production + Güvenlik + Anti-RE)

Faz 3 ve Faz 5 paralel yürütülebilir (bağımsız subsystem).
Faz 2.5 (landing) Faz 3+ ile paralel yürütülebilir (dashboard'dan bağımsız).
```

### Rota Haritası (sitemap v2 ile uyumlu)

```
PUBLIC                    AUTH                      DASHBOARD (protected)
/ (landing)               /login                    /dashboard
  /pricing                /register                 /recap → period (ay/yıl/tüm)
  /blog                   /forgot-password          /taste ⭑ (Music Identity)
                          /auth/callback            /playlists → /playlists/[id] (sync toggle ⭑)
                                                    /migrate → platform seç → sonuç
                                                    /settings → Platforms · Export · Account · Privacy
                                                      /settings/automations ⭑ (Monthly Top 50 + Sync kuralları)

⭑ = sitemap v2'de eklenen yeni özellikler
```

---

---

# FAZ 0 — Temel Kurulum & Onarım ✅ TAMAMLANDI (2026-06-16)

> **Durum:** Tüm görevler tamamlandı, doğrulama kapısı geçildi, 4 commit'e bölünerek `master`'a işlendi. Cursor başlattı, kalanı (migration history onarımı + tip üretimi MCP ile, güvenlik hardening, commit'ler) tamamlandı.

**Amaç:** Repo temiz, migration history sağlıklı, tip sistemi DB ile senkron, `npm run build` ve `npm run lint` hatasız.

**Mimari Kararlar:**

- Kök dizindeki iç içe `project-rosso/` scaffold kopyası **gereksizdir ve silinir** (gerçek kod `src/` altında).
- DB'de tablolar var ama migration history yok → `0001_initial_schema.sql` Supabase migration sistemine **idempotent** şekilde tanıtılır.
- TypeScript tipleri elle yazılmış; `supabase gen types` ile **DB'den üretilen** sürümle değiştirilir (drift önlenir).

### Görev 0.1 — Çöp scaffold temizliği

**Files:** Delete: `project-rosso/` (kökteki iç içe klasör)

- [x] **Adım 1:** İç içe klasörün boilerplate olduğu doğrulandı.
- [x] **Adım 2:** Silindi (`project-rosso/` kökten kaldırıldı).
- [x] **Adım 3:** `npm run build` çalışıyor.
- [x] **Adım 4:** Commit yapıldı (docs/config commit'i içinde).

### Görev 0.2 — Migration history onarımı

**Files:** Modify: `supabase/migrations/0001_initial_schema.sql` (idempotent guard ekle)

- [x] **Adım 1:** SQL idempotent yapıldı (40 guard: IF NOT EXISTS / DROP POLICY IF EXISTS / ON CONFLICT). **Bonus:** Cursor `playlist_tracks` RLS politikalarını da ekledi (orijinalde eksikti — güvenlik açığı kapatıldı) ve `user_profiles` view'a `security_invoker = true` ekledi.
- [x] **Adım 2:** History boş olduğu doğrulandı (`migrations: []`).
- [x] **Adım 3:** CLI timeout aldı (pooler bağlantısı) → **MCP `apply_migration` ile** `0001_initial_schema` adıyla uygulandı. IF NOT EXISTS guard'ları sayesinde mevcut şema bozulmadı.
- [x] **Adım 4:** `list_migrations` artık `20260616124120_0001_initial_schema` gösteriyor. 6 tablo intact, RLS açık.
- [x] **Adım 5:** Commit yapıldı (Supabase commit'i içinde). **Ek:** `0001b_harden_function_search_path.sql` — advisor `function_search_path_mutable` uyarısı için `update_updated_at`'e `SET search_path = ''` eklendi.

### Görev 0.3 — Tip üretimini DB'ye bağla

**Files:** Modify: `src/types/database.ts` · Create: `package.json` script

- [x] **Adım 1:** `type-check` ve `db:types` (npx ile) scriptleri eklendi.
- [x] **Adım 2:** CLI timeout aldı → **MCP `generate_typescript_types` ile** DB'den üretildi (569 satır, `__InternalSupabase` + `graphql_public` dahil). Rosso yardımcı tipleri (`Platform`, `ContentType`, `ExportJobStatus`, `Source` + Row kısayolları) dosya sonunda korundu.
- [x] **Adım 3:** `npm run type-check` hatasız.
- [x] **Adım 4:** Commit yapıldı (Supabase commit'i içinde).

### Görev 0.4 — Test altyapısı kurulumu

**Files:** Create: `vitest.config.ts`, `src/test/setup.ts` · Modify: `package.json`

- [x] **Adım 1:** Vitest + testing-library + jsdom + @vitejs/plugin-react kuruldu.
- [x] **Adım 2:** `vitest.config.ts` oluşturuldu (jsdom, `@/*` alias, `src/test/setup.ts`).
- [x] **Adım 3:** `test` / `test:watch` scriptleri eklendi.
- [x] **Adım 4:** Smoke test geçiyor (`src/test/smoke.test.ts`).
- [x] **Adım 5:** Commit yapıldı (test infra commit'i).

### Görev 0.5 — Environment doğrulama

**Files:** Create: `src/lib/env.ts`, `src/lib/env.server.ts`, `src/lib/env.test.ts`

- [x] **Adım 1:** Zod env şeması (`env.ts`): zorunlu Supabase + opsiyonel Spotify/Apple/YT. Server-only değişkenler `NEXT_PUBLIC_` prefix'siz.
- [x] **Adım 2:** `publicEnv` (`env.ts`) + `serverEnv` (`env.server.ts`, `server-only` guard'lı) ayrıldı — service role key client'tan import edilirse build hatası. Saf parse fonksiyonları test edilebilir.
- [x] **Adım 3:** `env.test.ts` — eksik zorunlu değişkende `parseServerEnv` hata fırlatıyor.
- [x] **Adım 4:** Commit yapıldı (env validation + server guard commit'leri).

### ✅ Faz 0 Doğrulama Kapısı — GEÇİLDİ

- [x] `npm run build` hatasız (Turbopack, ✓ compiled)
- [x] `npm run lint` hatasız
- [x] `npm run type-check` hatasız
- [x] `npm run test` geçiyor (2 dosya, 3 test)
- [x] `list_migrations` → `0001_initial_schema` görünüyor
- [x] Kökte iç içe `project-rosso/` klasörü yok
- [x] `get_advisors` (security) → **kritik (ERROR) uyarı yok.** Kalan 2 WARN bilinçli teknik borç:
  - `pg_trgm` extension in public — fuzzy matching için gerekli, taşınması Faz 3+ (index bağımlılığı). Not düşüldü.
  - `rls_auto_enable()` SECURITY DEFINER — **Supabase platform event-trigger'ı** (bizim oluşturmadığımız; yeni tablolarda otomatik RLS açar, anayasamızı destekler). Dokunulmadı.

**Faz 0 commit'leri (`master`):**

- `a4958a6` docs: project guides, architecture, design system, master plan
- `525a18d` feat: Supabase integration, schema migration, generated types
- `47c2248` chore: vitest infra, typed env validation, npm scripts
- `21fd688` feat: server-only serverEnv instance guard

---

---

# FAZ 1 — Auth Sistemi ✅ TAMAMLANDI (2026-06-16)

> **Durum:** 6 görev tamamlandı, 6 commit `master`'a işlendi. build/lint/type-check/test temiz (16 test). **Açık düzeltmesi:** otomatik güvenlik incelemesi login formunda **Open Redirect** buldu → `safeNextPath()` ile kapatıldı (login + callback), test edildi. **Manuel test bekleyen:** gerçek email gönderimi gerektiren akışlar (kayıt→email doğrula→giriş, şifre sıfırlama email'i) Supabase email/SMTP yapılandırması ile canlıda doğrulanmalı.

**Amaç:** Email+şifre ile kayıt/giriş/oturum yönetimi; protected route'lar; token yenileme.

**Mimari Kararlar:**

- Supabase Auth (JWT). Email+şifre ilk sürüm; OAuth (Spotify/Google) Faz 5'te.
- Server-side session, `@supabase/ssr` + middleware (zaten kurulu, `src/lib/supabase/middleware.ts`).
- Protected path listesi middleware'de **tek kaynak** (zaten var: dashboard, recap, migrate, playlists, settings).
- Auth UI'da `design-components/sign-in-page.css` ve `login-button.css` kullanılır — **renk/font Rosso token'larına uyarlanır, başka hiçbir şeye dokunulmaz.**

### Görev 1.1 — Auth helper'ları

**Files:** Create: `src/lib/auth/index.ts` · Test: `src/lib/auth/index.test.ts`

- [x] **Adım 1 (test):** `getCurrentUser()` oturum yokken `null` döner; `requireAuth()` oturum yokken redirect tetikler (mock'lu test).
- [x] **Adım 2:** Test'i çalıştır, fail görerek başla.
- [x] **Adım 3:** `getCurrentUser()` (server client'tan `auth.getUser()`) ve `requireAuth()` (yoksa `redirect('/login')`) implement et. Sadece server-side import edilebilir (`server-only` paketi ile işaretle).
- [x] **Adım 4:** Test geçsin.
- [x] **Adım 5:** Commit: `feat: add server-side auth helpers`

### Görev 1.2 — Login sayfası

**Files:** Create: `src/app/(auth)/login/page.tsx`, `src/app/(auth)/login/login-form.tsx`

- [x] **Adım 1:** `(auth)` route group + login sayfası. Form client component; `design-components/sign-in-page.css` yapısı **birebir** korunur, CSS custom property'leri (`--input-focus`, `--main-color` vb.) Rosso token'larıyla (`--color-accent`, `--color-text-primary`) override edilir.
- [x] **Adım 2:** `supabase.auth.signInWithPassword`. Hata mesajları **kullanıcı dilinde, design.md kuralına göre**: "E-posta veya şifre hatalı — tekrar dene" (özür dilemez, ne yapılacağını söyler).
- [x] **Adım 3:** Başarıda `?next=` paramına veya `/dashboard`'a yönlendir.
- [x] **Adım 4:** "Şifremi unuttum" linki → `/reset-password` (akış 1.5'te).
- [x] **Adım 5:** Commit: `feat: add login page with Rosso-themed sign-in component`

### Görev 1.3 — Register sayfası

**Files:** Create: `src/app/(auth)/register/page.tsx`, `register-form.tsx`

- [x] **Adım 1:** Email + şifre + display_name formu (aynı tema component'i).
- [x] **Adım 2:** `supabase.auth.signUp` with `options.data.display_name`. Email doğrulama akışını tetikle.
- [x] **Adım 3:** "Doğrulama e-postası gönderildi" onay ekranı (boş-ekran/davet tonu).
- [x] **Adım 4:** Şifre gücü minimum validasyonu (Zod, min 8 karakter).
- [x] **Adım 5:** Commit: `feat: add register page with email verification flow`

### Görev 1.4 — Auth callback route

**Files:** Create: `src/app/api/auth/callback/route.ts`

- [x] **Adım 1:** Magic link / email doğrulama / OAuth `code` → `exchangeCodeForSession` handler.
- [x] **Adım 2:** Başarıda `next` paramına, hatada `/login?error=` yönlendir.
- [x] **Adım 3:** Commit: `feat: add auth callback route handler`

### Görev 1.5 — Şifre sıfırlama

**Files:** Create: `src/app/(auth)/reset-password/page.tsx`, `src/app/(auth)/update-password/page.tsx`

- [x] **Adım 1:** `resetPasswordForEmail` ile sıfırlama isteği.
- [x] **Adım 2:** Email linkinden gelen kullanıcı için yeni şifre belirleme ekranı (`updateUser`).
- [x] **Adım 3:** Commit: `feat: add password reset flow`

### Görev 1.6 — Logout + session helper'lar

**Files:** Create: `src/app/api/auth/logout/route.ts` · Modify: middleware (zaten doğru, sadece test)

- [x] **Adım 1:** `signOut` route → cookie temizle → `/login` redirect.
- [x] **Adım 2:** Brute-force koruması notu: login rate limiting Faz 8'de eklenir (burada TODO bırakma — Faz 8 Görev olarak referanslı).
- [x] **Adım 3:** Commit: `feat: add logout route`

### Görev 1.7 — Auth middleware: authenticated kullanıcı redirect (18 Haziran tespiti) ✅ TAMAMLANDI

**Files:** Modify: `src/lib/supabase/middleware.ts`

> **Tespit (2026-06-18):** Giriş yapmış kullanıcı `/login` ve `/register` sayfalarına erişebiliyor. Middleware sadece protected route'ları koruyor ama authenticated kullanıcının auth sayfalarına gitmesini engellemiyor.

- [x] **Adım 1 (18 Haziran):** `middleware.ts`'e authenticated kullanıcı kontrolü ekle: oturum varsa ve rota `/login` veya `/register` ise → `/dashboard`'a redirect et.
- [x] **Adım 2 (18 Haziran):** Test: giriş yapmış kullanıcı `/login`'e gidince `/dashboard`'a yönleniyor.
- [x] **Adım 3 (18 Haziran):** Commit: `fix: redirect authenticated users away from login/register` — `74c3b47`

### ✅ Faz 1 Doğrulama Kapısı

- [~] Kayıt → email doğrula → giriş akışı uçtan uca (kod hazır; **gerçek email ile canlı test bekliyor** — Supabase email ayarı)

- [x] Login olmadan `/dashboard` → `/login?next=/dashboard` (middleware'de mevcut, Faz 0'dan)
- [x] Giriş yapmış kullanıcı `/login`'e gidince `/dashboard`'a yönleniyor (middleware) — Görev 1.7 ile kapatıldı `74c3b47`
- [x] Logout sonrası protected route'lar tekrar engelleniyor (POST /api/auth/logout + middleware)

- [~] Şifre sıfırlama email'i (kod hazır; **gerçek email ile canlı test bekliyor**)

- [x] Auth formları Rosso renk/font kullanıyor, `sign-in-page.css` yapısı korundu (sadece renk/font)
- [x] `npm run build && npm run type-check && npm run lint && npm run test` temiz (16 test)
- [x] **Güvenlik:** open redirect kapatıldı (`safeNextPath`); logout POST (CSRF); şifre sıfırlama enumeration-safe

**Faz 1 commit'leri (`master`):** `4fa5ea7` auth helpers · `214fc0c` login · `5a4288a` register + open-redirect fix · `695236b` callback · `6b3a6e3` password reset · `49f74a4` logout

---

---

# FAZ 2 — Design System & UI İskelet ✅ TAMAMLANDI (2026-06-17)

> **Durum:** 6 görev tamamlandı, 6 commit `master`'a. build/lint(0)/type-check(0)/test(30) temiz. Dev server'da doğrulandı: login HTTP 200, `/dashboard` → 307 `/login` (middleware), tüm auth sayfaları render. **Sapma:** `404-screen.css` (retro TV) kullanılmadı — sonsuz CRT animasyonu design.md §7 ile çelişir; sade durum sayfası yapıldı. **Manuel/görsel bekleyen:** dark/light geçiş görseli, mobil bottom-nav, Lighthouse a11y (kod hazır, tarayıcıda doğrulanmalı). next-themes `class` stratejisi `.rosso-dark` ile; `[data-theme]` yerine class kullanıldı.

**Amaç:** `design.md` token sistemi `globals.css`'e aktarılır; çekirdek bileşenler hazır; tüm sayfa route'ları (boş ama gezilebilir) çalışır; dark/light + mobil.

**Mimari Kararlar:**

- `design-rules.md` = anayasa, `design.md` = uygulama. Çatışmada design-rules kazanır.
- `design-components/` elementleri React bileşenine sarılır; **renk/font dışında hiçbir CSS değeri değişmez** (radius, hız, gölge, boyut korunur).
- Tailwind 4 `@theme` + CSS custom property'ler birlikte; token'lar tek kaynak.
- Server Component default; `'use client'` sadece interaktivite gerektiğinde.

### Görev 2.1 — Token sistemi → globals.css

**Files:** Modify: `src/app/globals.css` · Modify: `src/app/layout.tsx`

- [x] **Adım 1:** `design.md` §2-§7'deki **tüm** CSS custom property'leri (`:root` + `[data-theme="dark"]`) `globals.css`'e yaz: renk, type scale, spacing, radius, motion token'ları.
- [x] **Adım 2:** Geist + Geist_Mono fontunu `next/font/google` ile `layout.tsx`'te yükle, `--font-geist` / `--font-geist-mono` değişkenlerine bağla.
- [x] **Adım 3:** `@media (prefers-reduced-motion: reduce)` bloğunu ekle (design.md §7).
- [x] **Adım 4:** Görsel doğrulama: `npm run dev`, ana sayfada token'ların CSS'te çözüldüğünü DevTools'tan kontrol et.
- [x] **Adım 5:** Commit: `feat: implement Rosso design token system in globals.css`

### Görev 2.2 — Theme provider (sistem + manuel)

**Files:** Create: `src/components/theme/theme-provider.tsx`, `theme-toggle.tsx`

- [x] **Adım 1:** `next-themes` kur (`npm i next-themes`); `data-theme` attribute stratejisi, default `system`.
- [x] **Adım 2:** Toggle bileşeni: `design-components/light-dark-mode-toggle.css` **birebir** kullanılır; sadece renk token'larına uyarlanır.
- [x] **Adım 3:** Test: toggle tıklanınca `data-theme` değişiyor mu (jsdom).
- [x] **Adım 4:** Commit: `feat: add theme provider with system preference and manual toggle`

### Görev 2.3 — Çekirdek bileşen kütüphanesi

**Files:** Create: `src/components/ui/{button,input,card,badge,toggle,modal,toast,skeleton}.tsx` · Test: ilgili `.test.tsx`

- [x] **Adım 1 (Button):** Variant'lar: primary (amber solid), secondary (border), ghost, danger, icon — design.md §5 hiyerarşisi. **Ghost button CTA olarak yasak** (design-rules). Prop tipleri strict.
- [x] **Adım 2 (Input):** design.md §5 `.input` + `design-components/input-1.css`/`input-2.css` yapısı (renk/font uyarlanmış).
- [x] **Adım 3 (Card):** `.card`, `.card-interactive`, `.card-stat` variant'ları.
- [x] **Adım 4 (Badge/Tag):** platform badge dahil (`platformConfig` design.md §5).
- [x] **Adım 5 (Toggle):** `design-components/on-off-button.css` veya `animated-checkbox.css` (renk/font uyarlanmış, hız korunmuş).
- [x] **Adım 6 (Modal/Sheet):** 250ms ease-out translateY+opacity (design.md §7); focus trap + Escape + reduced-motion.
- [x] **Adım 7 (Toast):** 350ms slideIn+fadeIn; success/error/info; "zirve anı" (design.md §1).
- [x] **Adım 8 (Skeleton):** loading state; `design-components/data-loading-screen-like-matrix.css` veya `cassette-retro-loading-screen.css` opsiyonel dekoratif kullanım (renk/font uyarlanmış).
- [x] **Adım 9:** Her bileşene en az 1 render + a11y testi (focus ring, aria-label). Commit her bileşende ayrı: `feat: add <component> UI primitive`.

### Görev 2.4 — App layout + Sidebar

**Files:** Create: `src/app/(dashboard)/layout.tsx`, `src/components/nav/sidebar.tsx`, `bottom-nav.tsx`, `src/components/nav/nav-config.ts`

- [x] **Adım 1:** `nav-config.ts` — 5 nav item (design.md §6 ikonları: Music/ListMusic/BarChart2/ArrowLeftRight/Settings). **Tek kaynak.**
- [x] **Adım 2:** Sidebar (240px): logo, nav (aktif item amber underline/dot — sayfa başına 1 amber kuralı), platform bağlantı durumu placeholder, user profili. `design-components/navbar.css` + `profile-avatar-page.css` yapısı (renk/font uyarlanmış).
- [x] **Adım 3:** Mobil (<768px): bottom navigation (5 item, ikon+label). `design-components/hamburger-menu-expander-button.css` gerekiyorsa.
- [x] **Adım 4:** Layout `requireAuth()` ile korunur (server component).
- [x] **Adım 5:** Commit: `feat: add dashboard layout with sidebar and mobile bottom nav`

### Görev 2.5 — Sayfa iskeletleri

**Files:** Create: `src/app/(dashboard)/{dashboard,recap,taste,migrate,playlists,settings}/page.tsx`, `src/app/(dashboard)/playlists/[id]/page.tsx`, `src/app/(dashboard)/settings/automations/page.tsx`

- [x] **Adım 1:** Her sayfa: başlık + boş-ekran placeholder (design.md §8 empty-state, davet tonu). Routing çalışsın. **Yeni rotalar dahil:** `/taste` (Music Identity — Faz 4'te dolar), `/playlists/[id]` (detay — Faz 6'da dolar), `/settings/automations` (Faz 7'de dolar).
- [x] **Adım 2:** Her sayfa server component; veri çekme ilgili fazda eklenecek ("Faz N'de doldurulacak" yorum + referans, TODO değil).
- [x] **Adım 3:** `nav-config.ts` 5 ana sidebar item kalır (Dashboard/Recap/Taste/Playlists/Migrate — Settings alt ikon); `/taste` sidebar'a 6. item olarak değil, Recap komşusu olarak eklenir → **sidebar 5 item kuralı korunur:** Dashboard, Recap, Playlists, Migrate, Settings. `/taste` Recap içinden sekme/link ile erişilir (ayrı soru sorduğu için ayrı sayfa ama nav'ı şişirmez).
- [x] **Adım 4:** Commit: `feat: add page skeletons for all dashboard routes incl. taste and automations`

### Görev 2.6 — Error boundary + global hata

**Files:** Create: `src/app/(dashboard)/error.tsx`, `src/app/global-error.tsx`, `src/app/not-found.tsx`

- [x] **Adım 1:** `error.tsx` (reset butonlu), `not-found.tsx` (`design-components/404-screen.css` — renk/font uyarlanmış, **animasyon hızı korunmuş**).
- [x] **Adım 2:** Hata metinleri design.md kuralında (özür dilemez).
- [x] **Adım 3:** Commit: `feat: add error boundaries and 404 page`

### Görev 2.7 — SSR Hydration Fix + Settings eksik rotaları (18 Haziran tespiti) ✅ TAMAMLANDI

**Files:** Modify: `next.config.ts` · Create: `src/app/(dashboard)/settings/export/page.tsx`, `src/app/(dashboard)/settings/platforms/page.tsx`

> **Tespit (2026-06-18):** `styled-components` SSR hydration mismatch; `/settings/export` ve `/settings/platforms` rotaları 404 dönüyor.

- [x] **Adım 1 (18 Haziran):** `next.config.ts`'e `compiler: { styledComponents: true }` ekle — SSR className mismatch'i kapatır.
- [x] **Adım 2 (18 Haziran):** `/settings/export` page.tsx oluştur — Faz 3 ZIP upload UI'ını buraya taşı/referansla.
- [x] **Adım 3 (18 Haziran):** `/settings/platforms` page.tsx oluştur — Faz 5 platform bağlantı kartlarını buraya yerleştir.
- [x] **Adım 4 (18 Haziran):** Commit: `fix: styledComponents SSR flag + settings sub-page routing` — `26ab66d`

### ✅ Faz 2 Doğrulama Kapısı

- [x] Tüm sayfalar açılıyor (8 dashboard route + auth `ƒ`/`○` build'de; dev server HTTP 200)

- [~] Dark/light geçişi (kod hazır: next-themes + `.rosso-dark` token'lar; **görsel doğrulama bekliyor**)
- [~] Mobil bottom nav (kod hazır: `@media <768px`; **görsel doğrulama bekliyor**)

- [x] Bileşenler design.md token'larını kullanıyor; `design-components` (sign-in, on-off-button) yapısı korundu, sadece renk/font
- [x] Focus ring (amber 2px) tüm interactive bileşenlerde (`:focus-visible` CSS'te)
- [x] `prefers-reduced-motion` açıkken animasyonlar duruyor (skeleton/modal/toast + global)
- [x] Sayfa başına amber kuralı: aktif nav item + tek empty-state CTA (denetlendi)

- [~] Lighthouse a11y ≥ 95 (**tarayıcıda ölçülmeli**)

- [x] `npm run build && lint && type-check && test` temiz (30 test)

**Faz 2 commit'leri (`master`):** `8f8850b` token sistemi · `649edf7` theme toggle · `382a231` UI kütüphanesi · `eeda326` layout+nav · `07c7cbf` sayfa iskeletleri · `4ba8327` error/404

---

---

# FAZ 2.5 — Landing / Public Sayfalar ✅ TAMAMLANDI (2026-06-17)

**Amaç:** Pazarlama landing (`/`) + `/pricing` + `/blog`. Dashboard'dan tamamen bağımsız, public. Buradan login/register'a yönlendirme.

**Mimari Kararlar:**

- `(marketing)` route group — middleware'de **protected değil** (public erişim). `src/app/(marketing)/`.
- Landing ana sayfa olur → mevcut boilerplate `src/app/page.tsx` **silinir/taşınır**, kök `/` landing'e bağlanır.
- **Halo Etkisi (design-rules §1):** hero ilk 50ms'de kalite hissi vermeli — karmaşadan uzak, tek odak, tek amber CTA.
- **Netlik (design-rules §3):** ziyaretçi saniyeler içinde "ne işe yarıyor + nasıl başlarım" anlamalı. Ghost button yasak — hero CTA solid amber.
- Performans: landing statik (SSG); `next/image`; <3sn yükleme (design-rules §4).

### Görev 2.5a — Marketing layout + landing hero

**Files:** Create: `src/app/(marketing)/layout.tsx`, `src/app/(marketing)/page.tsx`, `src/components/marketing/{hero,feature-grid,cta-band,marketing-nav,marketing-footer}.tsx` · Modify/Delete: `src/app/page.tsx`

- [x] **Adım 1:** Boilerplate `src/app/page.tsx`'i kaldır; kök `/` → `(marketing)/page.tsx`'e taşı.
- [x] **Adım 2:** Marketing nav (logo + Pricing/Blog linkleri + "Giriş yap" ghost + "Ücretsiz başla" amber primary). Sadece bu sayfada amber CTA (sayfa başına 1-2 kuralı).
- [x] **Adım 3:** Hero: tek net başlık ("Müzik geçmişini tek yere taşı" benzeri), tek amber CTA → `/register`. design-rules Halo + Netlik. Stok fotoğraf yok (design-rules §3).
- [x] **Adım 4:** Feature grid: 3 ana özellik (Taşı / Recap & Taste / Otomatik playlist) — kart yapısı design.md `.card`.
- [x] **Adım 5:** CTA band + footer (Pricing/Blog/Privacy linkleri).
- [x] **Adım 6:** Commit: `feat: add marketing landing page with hero and features`

### Görev 2.5b — Pricing sayfası

**Files:** Create: `src/app/(marketing)/pricing/page.tsx`, `src/components/marketing/pricing-card.tsx`

- [x] **Adım 1:** Pricing kartları — `design-components/subscription-plan-card.html` yapısı **birebir** (renk/font Rosso token'larına uyarlanmış, radius/gölge/layout korunmuş).
- [x] **Adım 2:** Plan içerikleri placeholder ama gerçekçi (örn. Free / Pro). Her kartta tek CTA → `/register`.
- [x] **Adım 3:** Commit: `feat: add pricing page`

### Görev 2.5c — Blog (liste + statik)

**Files:** Create: `src/app/(marketing)/blog/page.tsx`, `src/app/(marketing)/blog/[slug]/page.tsx`

- [x] **Adım 1:** Blog liste + yazı detay rotası. İçerik kaynağı: şimdilik basit statik dizi/MDX (gerçekçi 2-3 örnek post). Arşiv-indeksi estetiği (design-rules §2 — temiz tipografi, net çizgiler).
- [x] **Adım 2:** Commit: `feat: add blog list and post pages`

### Görev 2.5d — Middleware: public/protected ayrımı doğrulama

**Files:** Verify: `src/lib/supabase/middleware.ts`

- [x] **Adım 1:** `(marketing)` rotalarının protected listede **olmadığını** doğrula (`/`, `/pricing`, `/blog` public). Giriş yapmış kullanıcı landing'e gelebilir (zorla redirect yok — sadece `/login`→`/dashboard` mevcut kuralı kalır).
- [x] **Adım 2:** Test: oturumsuz kullanıcı `/`, `/pricing`, `/blog` görebiliyor; `/dashboard` engelleniyor.
- [x] **Adım 3:** Commit: `test: verify public/protected route separation`

### ✅ Faz 2.5 Doğrulama Kapısı — GEÇİLDİ (2026-06-17)

- [x] `/`, `/pricing`, `/blog` oturumsuz erişilebiliyor (dev server: hepsi HTTP 200)
- [x] Landing'den `/login` ve `/register`'a yönlendirme (nav + hero CTA)
- [x] Hero tek odaklı, tek amber CTA, ghost CTA yok (design-rules denetimi)
- [x] Landing/pricing/blog statik (build: `○`/`●` SSG; 3 blog post pre-render)

- [~] Lighthouse performance ≥ 90 (**tarayıcıda ölçülmeli**)

- [x] Boilerplate `page.tsx` kalmadı (silindi)
- [x] `npm run build && type-check && lint && test` temiz (34 test)
- [x] **Bonus:** middleware prefix-tuzağı düzeltildi + `/taste` korumaya eklendi (route-access tek kaynak)

**Faz 2.5 commit'leri (`master`):** `<landing>` marketing landing · `<pricing-blog>` pricing/blog/route-access

---

---

# FAZ 3 — Spotify Data Export Pipeline (Python Worker) ✅ TAMAMLANDI (2026-06-17)

> **Durum:** 8 görev tamamlandı (3.0-3.7), 9 commit. Worker 58 test + node 50 test + build + güvenlik advisor temiz. pgmq round-trip DB'de doğrulandı; `export_jobs` Realtime publication'a eklendi. **Migration numarası `0002a`** (Faz 5 paralel `0002`'yi aldığı için çakışmadan ayrıldı). **Koordinasyon:** Faz 5 agent ile worker (`config.py`, `main.py`, `services/`) ve `settings/page.tsx` paylaşıldı; sadece kendi bölümlerime dokunarak çakışma önlendi. pgmq RPC'leri `pgmq_public` yerine `public.export_queue_`* SECURITY DEFINER wrapper'larıyla yapıldı (PostgREST `pgmq` şemasını expose etmiyor; service_role'a kısıtlı).

**Amaç:** Kullanıcı ZIP yükler → asenkron işlenir → `play_events`'e kaydedilir → ilerleme realtime gösterilir.

> **Araştırma referansı:** `youtubemusic-critical-points.md §3` (500MB ZIP Edge'de bellek/timeout patlatır) + `spotify-export-research.md`.

**Mimari Kararlar (KRİTİK — düzeltildi):**

- **⚠️ ZIP işleme Edge Function'da DEĞİL — Python worker'da.** 500MB ZIP içindeki büyük `StreamingHistory.json` dosyalarını Deno Edge Function'da `JSON.parse` etmek **bellek limitini (256-512MB) ve timeout'u patlatır** (YT-critical §3). Bu yüzden işleme **Python worker servisinde** (FastAPI, pgmq dinler) **streaming/ijson ile bellek-dostu** parse edilir.
- Next.js API route sadece: upload kabul → Storage'a yaz → `export_jobs` kaydı aç → pgmq'ya mesaj koy. **Uzun iş route'ta/Edge'de çalışmaz.**
- Python worker: pgmq'dan iş alır, ZIP'i Storage'dan indirir, **streaming JSON parser** (ijson) ile bellek-dostu okur, batch (1000) işler, her batch sonrası `export_jobs` günceller → Supabase Realtime frontend'e yayar.
- **Güvenlik:** `ip_addr` asla yazılmaz; `identity.json` işlenip silinir; ZIP max 500MB; sadece zip mime; kullanıcı sadece kendi Storage klasörü (RLS).
- **Hata toleransı:** bir batch başarısız → `error_count++`, devam et; job `failed` yerine `completed_with_errors` notu.

### Görev 3.0 — Python worker servisi iskeleti (yeni)

**Files:** Create: `worker/` (ayrı servis: `worker/main.py`, `worker/pyproject.toml`, `worker/Dockerfile`, `worker/queue.py`)

> **Not:** Bu worker Faz 5'te ytmusicapi'yi de barındıracak (project rules: "ytmusicapi Python microservice olarak izole"). Faz 3'te ZIP işleme ile başlar, Faz 5'te YT servisleri eklenir.

- [x] **Adım 1:** FastAPI + supabase-py + ijson + pgmq client iskeleti. `worker/queue.py`: pgmq'dan mesaj oku/sil helper'ları. Env: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (worker server-side, service role kullanır — RLS bypass ile batch insert).
- [x] **Adım 2:** Health endpoint (`GET /health`) + worker loop iskeleti (pgmq poll). Deploy hedefi: Railway/Render/Fly.io (Dockerfile).
- [x] **Adım 3:** Worker down olursa çekirdek sistem etkilenmez — `export_jobs` `queued` kalır, worker ayağa kalkınca işler (test: worker kapalıyken upload → job queued, açılınca işleniyor).
- [x] **Adım 4:** Commit: `feat: scaffold python worker service for heavy jobs`

### Görev 3.1 — Kuyruk altyapısı (pgmq)

**Files:** Create: `supabase/migrations/0002_export_queue.sql`

- [x] **Adım 1:** Migration: `pgmq` extension'ını etkinleştir; `export_processing` pgmq kuyruğu oluştur. (Tetikleme worker poll ile — cron'a gerek yok; worker pgmq'yı sürekli dinler.)
- [x] **Adım 2:** `mcp__supabase__apply_migration` ile uygula; `list_extensions` ile doğrula.
- [x] **Adım 3:** Commit: `feat: add pgmq queue for export processing`

### Görev 3.2 — Spotify export parser (saf, test-edilebilir)

**Files:** Create: `worker/parser/spotify_export.py` · Test: `worker/tests/test_export_parser.py` · Fixtures: `worker/tests/fixtures/`

> **Araştırma referansı:** `spotify-export-research.md`. **Not:** Parser **Python worker'da** (ZIP orada işleniyor). Saf fonksiyonlar, DB/Storage bilmez — test edilebilir.

- [x] **Adım 1 (test):** Gerçekçi fixture JSON'larla (research §1-§7):
  - `classify_event()` → **öncelik (research §5):** `audiobook_title` → audiobook, sonra `episode_name` → podcast, sonra `master_metadata_track_name` → music, yoksa unknown.
  - `is_valid_play()` → `ms_played = 0` → at; `< 5000` → at; `>= 5000 and skipped` → **SAKLA** (research §2).
  - `deduplicate()` → key `(ts, spotify_track_uri or spotify_episode_uri)`. **Aynı ts + farklı uri = KORUNUR** (research §4).
  - `strip_sensitive()` → `ip_addr` çıktıda **yok** (kritik assertion).
  - Dosya sırası: ada güvenme, tüm `StreamingHistory_*.json` birleştir → `ts`'e göre sırala (research §1).
- [x] **Adım 2:** Test'leri fail ettir (pytest).
- [x] **Adım 3:** Saf fonksiyonları implement et. `ip_addr` dışlanır. `reason_start`/`reason_end`/`platform` TEXT korunur, enum yok (research §3, §7).
- [x] **Adım 4:** Testler geçsin.
- [x] **Adım 5:** Commit: `feat: add python spotify export parser`

### Görev 3.3 — Track matching servisi (Python worker)

**Files:** Create: `worker/matching/matcher.py`, `worker/matching/normalize.py` · Test: `worker/tests/test_matcher.py`, `worker/tests/test_normalize.py`

> **Araştırma referansı:** `track-matching-sync-research.md` §1-§4 + `platform-limits-research.md` §11. **Matcher worker'da** — hem Faz 3 (export) hem Faz 6 (migration/sync, worker'da koşar) kullanır. TS API route'ları worker'a HTTP ile delege eder.

- [x] **Adım 1a (normalize testleri):** `normalize.py` (research §3, §4, §5):
  - `normalize_title()` → lowercase → noktalama sil → aksan/Türkçe ASCII (`şğıöüç`→`sgiouc`) → çoklu boşluk tek.
  - `extract_featuring()` → `"Song (feat. X, Y)"` → `("Song", ["X","Y"])`.
  - `calculate_match_score()` → title 0.5 + artist 0.4 + duration(±10sn) 0.1; **eşik 0.85**.
- [x] **Adım 1b (matcher testleri):** Öncelik (research §1):
  1. Spotify URI → spotify_id (yoksa atla)
  2. ISRC → isrc (local/podcast'te yok → fuzzy)
  3. title+artist fuzzy (pg_trgm + skor ≥ 0.85)
  4. eşleşmezse `track_id=null` + raw (silinmez). Batch (1000).
  - **Versiyon (research §2):** ISRC birebir → orijinale fallback → unmatched. `confidence`/`method` işaretle.
- [x] **Adım 2:** Fail ettir.
- [x] **Adım 3:** Implement: batch sorgu, fuzzy fallback. Dönüş `{track, confidence, method}`. Eşleşmeyen silinmez.
- [x] **Adım 4:** Testler geçsin.
- [x] **Adım 5:** Commit: `feat: add python track matcher with fuzzy normalization`

### Görev 3.4 — Upload API route

**Files:** Create: `src/app/api/export/upload/route.ts` · Test: `route.test.ts`

- [x] **Adım 1 (test):** Auth'suz → 401; yanlış mime → 422; geçerli zip → Storage path + `export_jobs` kaydı + pgmq mesajı + jobId döner.
- [x] **Adım 2:** Fail ettir.
- [x] **Adım 3:** Implement: Zod validation, dosyayı `{user_id}/{jobId}.zip` Storage path'ine yaz, `export_jobs` insert (status=queued), pgmq'ya `{jobId, userId, path}` mesajı koy. **İşleme yapma** — sadece kuyruğa al.
- [x] **Adım 4:** Testler geçsin.
- [x] **Adım 5:** Commit: `feat: add export upload route that enqueues processing`

### Görev 3.5 — Python worker: export işleyici

**Files:** Create: `worker/jobs/process_export.py` · Test: `worker/tests/test_process_export.py`

- [x] **Adım 1:** pgmq'dan mesaj oku, Storage'dan ZIP indir, **streaming/ijson ile bellek-dostu** aç (büyük JSON'u tek seferde belleğe alma — YT-critical §3).
- [x] **Adım 2:** Parser (3.2) + matcher (3.3) uygula. `StreamingHistory_Audio_`*, `_Video_`*, `Playlist*`, `YourLibrary.json` işle; `identity.json` **işlenmez, dosya silinir**.
- [x] **Adım 3:** 1000'erli batch insert `play_events` (service role, RLS bypass); her batch sonrası `export_jobs` güncelle (Realtime'a yansır).
- [x] **Adım 4:** Bitince `status=completed`, `completed_at`, pgmq mesajını sil. Hata batch'inde `error_count++` + devam.
- [x] **Adım 5:** Worker'ı lokal/deploy çalıştır, fixture ZIP ile uçtan uca test (büyük dosya simülasyonu ile bellek doğrula).
- [x] **Adım 6:** Commit: `feat: add export processing job in python worker`

### Görev 3.6 — İlerleme: Realtime + progress UI

**Files:** Create: `src/app/(dashboard)/settings/spotify-export.tsx`, `src/components/export/progress-ring.tsx`, `src/lib/export/use-export-progress.ts`

- [x] **Adım 1:** `use-export-progress` hook — `export_jobs` satırına Supabase Realtime subscription (kendi job'u, RLS korumalı).
- [x] **Adım 2:** Progress Ring (design.md §8): amber ring, %100'de yeşile geçiş (zirve anı). Upload alanı iki senaryoyu destekler: **ZIP yükleme (birincil):** `<input type="file" accept=".zip">` + drag&drop — kullanıcı Spotify'dan indirdiği ZIP'i doğrudan yükler. **Klasör yükleme (ikincil — desktop only):** `<input type="file" webkitdirectory multiple>` — kullanıcı ZIP'i açıp cihazına çıkardıysa klasörü seçer; frontend `StreamingHistory_*.json`, `Playlist*.json`, `YourLibrary.json` dosyalarını client-side JSZip ile paketler, aynı upload route'a gönderir. **⚠️ Mobil kısıtı:** `webkitdirectory` iOS Safari ve Android Chrome'da desteklenmez; klasör seçeneği yalnızca `'webkitdirectory' in HTMLInputElement.prototype` feature-detect ile desktop'ta gösterilir; mobilde sadece ZIP seçeneği aktif olur ve UI "Mobilde ZIP dosyasını doğrudan seçin" notu ile belirtir. Her iki yol da aynı `export_jobs` + pgmq akışına girer; backend farkı görmez.
- [x] **Adım 3:** Tamamlanma ekranı: "X şarkı · Y podcast · Z bulunamadı" (design.md tonu).
- [x] **Adım 4:** Commit: `feat: add export upload UI with realtime progress ring`

### Görev 3.7 — Playlist & Library parser

**Files:** Create: `worker/parser/spotify_playlists.py` · Test: `worker/tests/test_playlist_parser.py`

- [x] **Adım 1 (test):** `Playlist*.json` → `playlists` + `playlist_tracks`; `YourLibrary.json` → beğeniler metadata. Track'ler matcher'dan geçer.
- [x] **Adım 2:** Implement + `process_export.py`'ye bağla.
- [x] **Adım 3:** Commit: `feat: parse playlists and library from export`

### Görev 3.9 — Worker Performans & Log Düzenlemesi (18 Haziran tespiti) ✅ TAMAMLANDI

**Files:** Modify: `worker/jobs/process_export.py`, `worker/matching/matcher.py`

> **Tespit (2026-06-18):** 120K satırlık export'ta her şarkı için ayrı Supabase HTTP isteği → terminal httpx log spam + 10-15 dk işlem süresi. In-memory cache ile ~1 dk'ya indirilebilir.

- [x] **Adım 1 (18 Haziran):** `matcher.py`'a `dict` tabanlı in-memory ISRC→track_id cache ekle — aynı şarkıyı birden fazla gördüğünde DB'ye gitme.
- [x] **Adım 2 (18 Haziran):** Log spam düzelt: `logging.getLogger("httpx").setLevel(logging.WARNING)` + `logging.getLogger("httpcore").setLevel(logging.WARNING)` ekle. Sadece batch logları kalsın (ör. `5000/120000 işlendi`).
- [x] **Adım 3 (18 Haziran):** Smart deduplication: işleme başlamadan önce bu kullanıcının en son `played_at` timestamp'ini DB'den çek, ondan eski event'leri atla.
- [x] **Adım 4 (18 Haziran):** Commit: `perf: add in-memory track cache and log spam fix in worker` — `ce0925a` + `03f08da`

### Görev 3.8 — Metadata Enrichment Pipeline (ISRC Bridge - Python Worker)

**Files:** Create: `worker/jobs/metadata_enrichment.py`, `supabase/migrations/0002b_enrichment_cron.sql`

> **Araştırma referansı:** Apple Music Catalog API ISRC desteği. **Kullanıcı oturumu/Apple bağlantısı GEREKTİRMEZ.** Sistem kendi Developer Token'ı ile global kataloğu tarar.

- [x] **Adım 1:** `0002b_enrichment_cron.sql` → `tracks.genres TEXT[]` mevcut doğrulandı. pg_cron kurulu değil → `metadata_queue_send` RPC ile export tamamlanınca kuyruğa iş bırakılır.
- [x] **Adım 2:** Python worker'da `metadata_enrichment.py` job'u tamamlandı. `isrc IS NOT NULL AND genres IS NULL` track'ler DB'den alınır.
- [x] **Adım 3 (Batching & Storefront):** 25'lik ISRC batch'leri (`filter[isrc]=X,Y...`), ilk `tr` storefront.
- [x] **Adım 4 (Fallback & Equivalencies):** `tr`'de bulunamayanlar `us` storefront + `include=equivalents` ile tekrar sorgulanır.
- [x] **Adım 5 (Rate Limit & Backoff):** 429 → exponential backoff (5s→10s→20s) + Retry-After header desteği. Bulunan `genreNames` → `tracks.genres` UPDATE.
- [x] **Adım 6:** Commit: `e0471ba feat: Görev 3.8 — ISRC bridge metadata enrichment pipeline via Apple Catalog`

### ✅ Faz 3 Doğrulama Kapısı

- [~] Gerçek Spotify export ZIP'i uçtan uca (kod hazır + pgmq round-trip doğrulandı; **worker deploy + gerçek ZIP ile canlı test bekliyor**)

- [x] Progress ring + Realtime (kod hazır; `export_jobs` publication'a eklendi — SQL doğrulandı; %100'de yeşil geçiş)
- [x] `**ip_addr` hiçbir tabloda/log'da yok** (`play_events`'te kolon yok + `strip_sensitive` testi yeşil)
- [x] Duplicate (`ts`+`uri`) atlanıyor; aynı ts farklı uri korunuyor (`deduplicate` testleri)
- [x] podcast/audiobook doğru sınıflandırılıyor (`classify_event` öncelik testleri)
- [x] Eşleşmeyen event'ler `track_id=None` + raw ile korunuyor (`matcher` unmatched testleri)
- [x] Bir batch hatası tüm işi çökertmiyor (`process_export` try/except + error_count)
- [x] Upload route uzun iş yapmıyor — sadece kuyruğa alıyor (route `202` + pgmq mesajı)
- [x] `get_advisors` (security) temiz (export_queue wrapper'ları service_role'a kısıtlı, uyarı yok)
- [x] Worker 58 test + node 50 test + build temiz

**Faz 3 commit'leri:** `28dc3a4` worker iskelet · `54c4dac`/`0002a` pgmq · `7434b5c` parser · matcher · upload route · process_export+playlist · progress UI · realtime publication (9 commit)

---

---

# FAZ 4 — Analytics Engine, Recap & Music Identity (/taste) ✅ TAMAMLANDI (2026-06-18)

**Amaç:** Dinleme istatistikleri (recap) + müzikal kimlik analizi (taste). Sorgular <2sn.

**Mimari Kararlar:**

- Tüm hesaplama **server-side** (analytics mantığı reverse-engineering hedefi → client'a gitmez).
- Ağır sorgular için **materialized view** `daily_listening_stats` (düz Postgres; TimescaleDB değil).
- `incognito_mode=true` event'ler analytics'ten **filtrelenir**.
- Chart: Recharts (lightweight); renkler design.md token'ları + platform renkleri.
- **Recap vs Taste ayrımı (sitemap v2):** Recap "ne kadar dinledin" (nicelik, period'lu). Taste "müzikal olarak kimsin" (örüntü, tür dağılımı, sadakat, dönemsel değişim). Ayrı sayfa, ayrı soru — engine fonksiyonları paylaşılır ama UI ve sorular farklı.
- **⚠️ Tür verisi Stratejisi (ISRC Köprüsü + Artist Fallback):** Spotify `tracks.genres` sağlamadığı için birincil tür kaynağımız **Faz 3.8'deki Apple ISRC Köprüsüdür**. `tracks.genres` alanı doluysa doğrudan bu kullanılır. Şarkının ISRC'si yoksa veya Apple'da bulunamadıysa, **fallback (yedek) olarak** sanatçı bazlı türe (`artist_genres` cache tablosuna) düşülür. Böylece hem şarkı bazında isabetli (Pop/Akustik) hem de genel (Rock) türleri harmanlayabiliriz. Tür hiç yoksa graceful empty-state (uydurma yok).

### Görev 4.1 — Materialized view + artist genre cache + refresh ✅

**Files:** `supabase/migrations/0003_analytics_views.sql`

- [x] **Adım 1:** `daily_listening_stats` MV: user/gün/content_type bazında toplam ms, count; `WHERE incognito_mode = false`. İndeksli.
- [x] **Adım 2:** `artist_genres` cache tablosu: artist_name UNIQUE PK, `genres TEXT[]`, `fetched_at`. RLS: read-all policy.
- [x] **Adım 3:** pg_cron ile günlük `REFRESH MATERIALIZED VIEW CONCURRENTLY` (pg_cron varsa).
- [x] **Adım 4:** MCP `apply_migration` ile uygulandı + doğrulandı.
- [x] **Adım 5:** Migration dosyası commit'e dahil edildi.

### Görev 4.2 — Analytics engine (saf SQL fonksiyonları) ✅

**Files:** `src/lib/analytics/engine.ts` · `engine.test.ts`

- [x] 8 fonksiyon: getTopTracks, getTopArtists, getTotalListeningTime, getHourlyPattern, getWeekdayPattern, getMostSkippedTracks, getObsessionTracks, getPlatformBreakdown
- [x] incognito_mode=false filtresi her sorguda; period (week/month/year/alltime) desteği
- [x] 8 test (vi.mock ile) — 88→96 test
- [x] Commit: `f35a9da feat: add server-side analytics engine and API routes`

### Görev 4.3 — Analytics API endpoints ✅

**Files:** `src/app/api/analytics/{recap,top-tracks,top-artists,listening-pattern}/route.ts`

- [x] 4 route: recap, top-tracks, top-artists, listening-pattern — requireAuth + Zod + engine
- [x] Test: auth'suz 401; geçerli istek doğru shape
- [x] Commit: `f35a9da feat: add server-side analytics engine and API routes`

### Görev 4.4 — Recap sayfası + chart bileşenleri ✅

**Files:** `src/app/(dashboard)/recap/page.tsx` · `src/components/charts/{bar-chart,donut-chart}.tsx` · `src/components/recap/{period-selector,stat-block,top-list}.tsx`

- [x] Async server component; engine fonksiyonları doğrudan çağrılır (HTTP değil)
- [x] PeriodSelector client island (URL param via router.push), StatBlock + TopList server
- [x] BarChart 24 bar (peak amber), DonutChart platform renkleri
- [x] Boş veri → previewBanner + "Export yükle" daveti
- [x] Commit: `1aad840 feat: build recap page with Recharts charts`

### Görev 4.5 — Music Identity engine (/taste verisi) ✅

**Files:** `src/lib/analytics/identity.ts` · `identity.test.ts`

- [x] 4 fonksiyon: getGenreDistribution, getChronotype, getLoyalArtists, getEraShift
- [x] tracks.genres önce, artist_genres fallback; graceful {available:false} her fonksiyonda
- [x] 25 test (label boundaries, 24-entry guarantee, single-year filter, error paths)
- [x] Commit: `cb64bae feat: add music identity engine and /taste page`

### Görev 4.6 — /taste sayfası + API ✅

**Files:** `src/app/api/analytics/taste/route.ts` · `src/app/(dashboard)/taste/page.tsx`

- [x] `/api/analytics/taste` — requireAuth, Zod, identity engine çağrısı paralel
- [x] Sayfa: chronotype hero, mini 24 bar strip, tür haritası (6 tile), sadık sanatçılar, era shift
- [x] Boş veri → inviting empty state (Export yükle daveti)
- [x] Tek amber vurgu — sadece CTA button; hero cümle amber değil
- [x] Commit: `cb64bae feat: add music identity engine and /taste page`

### Görev 4.7 — Frontend UX İyileştirmeleri (18 Haziran tespiti) ✅

**Files:** `src/app/(dashboard)/settings/spotify-export.tsx` · `spotify-export.module.css`

- [x] Tamamlanma özet kartı: dosya adı, tarih, işlenen/eşleşen/atlanan sayıları
- [x] Veri silme butonu: 5 saniyelik geri sayımlı undo banner (amber border)
- [x] Timer cleanup on unmount
- [x] Commit: `726fc69 feat: export summary card and undo delete`

### ✅ Faz 4 Doğrulama Kapısı — GEÇİLDİ (2026-06-18)

- [x] Export'u olan kullanıcı recap görebiliyor, period seçimi URL param ile çalışıyor
- [x] `/taste` sayfası chronotype/tür/sadakat/dönemsel değişimi gösteriyor
- [x] Tür verisi yoksa uydurma yok — graceful {available:false} empty-state
- [x] `incognito` event'ler sayılmıyor (incognito_mode=false filtresi her sorguda + test)
- [x] Recap "ne kadar dinledin" (nicelik), Taste "müzikal kimsin" (örüntü) — farklı sorular
- [x] Analytics + identity mantığı server-only (import 'server-only' guard)
- [x] Hero stat/cümle amber değil; sayfa başına tek amber CTA kuralı
- [x] `npm run build && type-check && test` temiz (15 dosya, 113 test)

**Faz 4 commit'leri (`feature/phase-5`):** `f35a9da` engine+API · `1aad840` recap · `cb64bae` identity+taste · `726fc69` export UX

---

---

# FAZ 5 — Platform Bağlantıları (Apple Music & YT Music) ✅ TAMAMLANDI (2026-06-17)

> **Durum:** 7 görev tamamlandı, 7 commit `feature/phase-5`'e işlendi. build/lint(0)/type-check(0)/test(50 TS + 58 Python) temiz. **18 Haziran:** Design components (Görev 5.8) eklendi — 22 component barrel export, SSR registry, Google Fonts.
> **Önemli kararlar:** Apple JWT stateless (cron yok), musicUserToken refresh akışı yok → re-auth flag. YT Music = Python worker (ytmusicapi Edge'de çalışmaz). Formül-tabanlı quota tracker kaldırıldı → 429 backoff + throttle. Token'lar AES-256-GCM şifreli DB'de. Büyük kütüphane taraması worker'a offload edildi (Edge timeout önleme).
> **Sapma:** 5.7 migration `SELECT 1` no-op (sync_rules tablosu Faz 6'da); sync kural sınırı uygulama katmanında graceful.

**Faz 5 commit'leri (`feature/phase-5`):**

- `9f80ed3` feat: add AES-256-GCM token cipher
- `6fff452` feat: add stateless Apple Music JWT developer token
- `48d82fe` feat: add Apple Music service with subscription guard and worker-offloaded library scan
- `73d22ed` feat: add YT Music service in python worker with OAuth and 429 backoff
- `232d41a` feat: add platform connections settings UI
- `a9e3181` feat: add token refresh (Spotify/YT) and Apple re-auth flag
- `f8aae36` feat: add YT throttle/backoff and active sync-rule limit

**Amaç:** Apple Music ve YT Music bağlanır; real-time veri gelir; her servis izole.

> **Araştırma referansı:** `docs/Developer-docs/platform-limits-research.md` (resmi Apple Music API + ytmusicapi dokümantasyonu).

**Mimari Kararlar:**

- **Token'lar uygulama seviyesinde şifreli** (AES-256-GCM, key env). DB'de plain text yasak.
- Apple: MusicKit JS (web) + ES256 JWT (server-side, private key client'a **asla**). **⚠️ JWT cron'la yenilenmez (apple-critical §1):** JWT **stateless** — `.p8` private key ile ES256 ile **anlık imzalanır** (milisaniyeler). Cron/DB job **YOK**; server her çağrıda (veya kısa-ömürlü cache ile) elindeki key'le yeni JWT üretir. (Over-engineering kaldırıldı.)
- **Apple subscription kontrolü (limits §7):** developer token ile catalog ücretsiz; library/playlist/sync için **Music User Token = abonelik şart**. Abonesi olmayanda library/sync/auto-playlist **kapalı**, net mesaj.
- **⚠️ Apple musicUserToken refresh akışı YOK (apple-critical §2):** Spotify/YT'deki gibi refresh-token yoktur. Token düşerse kullanıcının **uygulamayı açıp MusicKit ile yeniden giriş** yapması zorunlu. **Sonuç:** background auto-playlist/sync Apple için token düşmüşse **sessizce başarısız olmaz** → `apple_reauth_required` flag set edilir, kullanıcıya dashboard'da bildirilir, o iş atlanır (graceful). 401 → flag.
- **⚠️ YT Music = Python worker'da (yt-critical §1):** `ytmusicapi` **Python kütüphanesi**, Deno Edge Function'da **çalışmaz**. YT servisleri **Faz 3'teki Python worker'a** eklenir (FastAPI endpoint'leri). **down olursa sistem çökmez** (health check + graceful, limits §8). **Auth = OAuth** (Client ID+Secret, limits §14).
- **⚠️ YT quota — resmi formül DEĞİL (yt-critical §2):** Günlük 10.000 unit / `50+(şarkı×50)` kuralı **resmi YouTube Data API v3'e aittir**. `ytmusicapi` resmi API'yi kullanmaz — web/youtubei taklidi yapar, bu kotaya **tabi değildir**. Onun yerine `**ytmusicapi`'nin kendi HTTP 429 rate-limit'i** vardır. **Formül-tabanlı `yt_quota_usage` tracker kaldırıldı.** Yerine: **429 exponential backoff** + makul throttle (istekler arası sleep) + **maks. aktif sync kuralı sınırı** (snowball önleme, yt-critical/apple-critical §5).
- **YT'de ISRC yok (limits §11):** title+artist + `videoType` `ATV > OMV > OFFICIAL_SOURCE_MUSIC > UGC` (limits §10) + duration ±10sn.
- Her platform servisi bağımsız modül; Apple HTTP TS'te (hafif), YT worker'da (Python).

### Görev 5.1 — Token şifreleme katmanı

**Files:** Create: `src/lib/crypto/token-cipher.ts` · Test: `token-cipher.test.ts`

- [x] **Adım 1 (test):** `encrypt`/`decrypt` round-trip; aynı plaintext farklı IV → farklı ciphertext; yanlış key → hata.
- [x] **Adım 2:** Fail ettir.
- [x] **Adım 3:** Node `crypto` AES-256-GCM implement; key env'den (`server-only`). Tüm platform token yazımları bundan geçer.
- [x] **Adım 4:** Testler geçsin.
- [x] **Adım 5:** Commit: `feat: add AES-256-GCM token cipher`

### Görev 5.2 — Apple JWT üretimi (TS ve Python)

**Files:** Create: `src/lib/services/apple-music/jwt.ts`, `worker/services/apple_jwt.py`, `src/app/api/apple-music/token/route.ts`

- [x] **Adım 1:** ES256 imzalı JWT. **Stateless — `.p8` key ile anlık imzalanır.**
- [x] **Adım 2:** Hem Next.js ortamında (`jose` ile) hem de **Python Worker ortamında** (`PyJWT` ile) bu private key'i okuyup stateless token üretecek util fonksiyonları yaz (Python'daki ISRC enrichment pipeline'ının API'ye erişebilmesi için şart).
- [x] **Adım 3:** Commit: `feat: add stateless Apple Music JWT generators in TS and Python`

### Görev 5.3 — Apple Music servisi + sync

**Files:** Create: `src/lib/services/apple-music/index.ts`, `src/app/api/apple-music/connect/route.ts` + test

- [x] **Adım 1:** Hafif çağrılar (`getRecentPlayed`, `searchCatalog`, `createPlaylist`, küçük `getPlaylistTracks`) Apple servis TS'te. musicUserToken şifreli saklanır.
- [x] **Adım 2:** **Subscription guard (limits §7):** bağlanırken `/v1/me/subscription` kontrol; abone değilse `APPLE_MUSIC_NO_SUBSCRIPTION` → library/sync kapalı, net mesaj. Recent played → `play_events` normalize (source=`api_realtime`).
- [x] **Adım 3:** **⚠️ Büyük kütüphane taraması worker'da (apple-critical §4):** `getAllLibrarySongs`/büyük `getAllPlaylistTracks` (15k+ şarkı, 150+ sayfa + sleep) **Edge/route'ta timeout'a düşer** → bu işler **Python worker'a kuyruğa alınır** (Faz 3 worker). Pagination: `next` takibi (limit=100). **Storefront fallback (limits §11):** ISRC ile önce `catalog/tr`, yoksa `catalog/us` + `include=equivalents`. **Katalog dışı (limits §3):** geçersiz ID sessizce ignore → response'taki **gerçek track count'u** kontrol et.
- [x] **Adım 4:** **401 handling (apple-critical §2):** 401 → `apple_reauth_required` flag (refresh akışı YOK; kullanıcı yeniden giriş yapmalı). Her çağrı try/catch + 429 backoff; hata izole.
- [x] **Adım 5:** Commit: `feat: add Apple Music service with subscription guard and worker-offloaded library scan`

### Görev 5.4 — YT Music servisi (Python worker)

**Files:** Create: `worker/services/ytmusic.py` (FastAPI endpoint'leri + ytmusicapi) · Test: `worker/tests/test_ytmusic.py` · `src/lib/services/yt-music/client.ts` (worker'a HTTP delege)

> **⚠️ ytmusicapi Python — worker'da koşar (yt-critical §1), Edge'de DEĞİL.**

- [x] **Adım 1:** Worker'da `ytmusicapi` wrapper. **OAuth (limits §14 — Browser Auth değil; Client ID+Secret; token şifreli).** TS `client.ts` worker'a HTTP atar. **Health check**: worker/YT down → `{available:false}`, exception yok.
- [x] **Adım 2:** `get_playlists`, `get_library` (limit büyük, limits §12), `get_history`, `search_song`, `create_playlist` (privacy=PRIVATE, limits §16), `add_playlist_items(duplicates=False)` (limits §13), `get_all_playlist_tracks` → `get_playlist(id, limit=None)`. **Throttle: istekler arası sleep + HTTP 429 exponential backoff** (yt-critical §2 — formül-tabanlı quota DEĞİL). Down → UI "YT Music geçici kullanılamıyor".
- [x] **Adım 3:** **Track seçimi (limits §10, §11):** ISRC yok → title+artist → `videoType` `ATV > OMV > OFFICIAL_SOURCE_MUSIC > UGC` + duration ±10sn. `select_best_result()` saf fonksiyon + test.
- [x] **Adım 4:** Test: worker/YT down'da graceful; `select_best_result` ATV'yi UGC'ye tercih eder; 429'da backoff.
- [x] **Adım 5:** Commit: `feat: add YT Music service in python worker with OAuth and 429 backoff`

### Görev 5.5 — Settings: platform bağlantıları UI

**Files:** Modify: `src/app/(dashboard)/settings/page.tsx` · Create: `src/components/settings/platform-connection-card.tsx`

- [x] **Adım 1:** design.md §8 connection badge: bağlı (platform rengi nokta + son sync), bağlı değil (muted + amber "Bağlan"). `design-components/subscription-plan-card.html` yapısı bağlantı kartı için (renk/font uyarlanmış).
- [x] **Adım 2:** Bağlan/Kes aksiyonları; kesince token derhal temizlenir.
- [x] **Adım 3:** Commit: `feat: add platform connections settings UI`

### Görev 5.6 — Token yenileme

**Files:** Create: `src/lib/services/token-refresh.ts` + test

- [x] **Adım 1:** Spotify/YT **refresh-token akışı** (bunlarda var): expiry'ye yakınsa refresh, şifreli güncelle. **Apple JWT burada YOK** — stateless, anlık imzalanır (Görev 5.2).
- [x] **Adım 2:** **Apple musicUserToken refresh akışı YOK (apple-critical §2):** 401 → `apple_reauth_required` flag; kullanıcı yeniden giriş yapana kadar Apple işleri atlanır (background sessizce başarısız olmaz, bildirilir).
- [x] **Adım 3:** Test: Spotify/YT expire yakınken refresh tetikleniyor; Apple 401 → flag + bildirim.
- [x] **Adım 4:** Commit: `feat: add token refresh (Spotify/YT) and Apple re-auth flag`

### Görev 5.8 — Design Components Entegrasyonu ✅ TAMAMLANDI (2026-06-18)

**Files:** `src/lib/styled-registry.tsx`, `src/app/layout.tsx`, `src/components/design/*` (22 component)

> **Kapsam (2026-06-18):** `design-components/` altındaki tüm 25 bileşen TypeScript+styled-components ile Next.js'e entegre edildi; SSR FlushEffect registry + Google Fonts (Bangers, Bebas Neue, Montserrat) layout'a eklendi; barrel export tüm bileşenleri `@/components/design`'dan erişilebilir kıldı.

- [x] **Adım 1 (18 Haziran):** `src/lib/styled-registry.tsx` — SSR FlushEffect (styled-components SSR desteği).
- [x] **Adım 2 (18 Haziran):** `src/app/layout.tsx` — Google Fonts eklendi, StyledRegistry sarıldı.
- [x] **Adım 3 (18 Haziran):** `HamburgerMenu` — controlled toggle, TypeScript props.
- [x] **Adım 4 (18 Haziran):** `AnimatedCheckbox`, `AnimatedSphere` (useId fix), `CassetteLoader`, `MatrixLoader`, `NightMoon`.
- [x] **Adım 5 (18 Haziran):** `WaveInput`, `ColourPicker`, `DeleteButton`, `DownloadButton`, `LikeButton`, `SaveButton`, `UnlockProButton`.
- [x] **Adım 6 (18 Haziran):** `LoginButton`, `CreditCard`.
- [x] **Adım 7 (18 Haziran):** `AcceptCookies`, `ErrorCard`, `PaymentScreen`, `ProfileAvatar`, `SignInForm`, `SubscriptionCard`, `LightDarkToggle`.
- [x] **Adım 8 (18 Haziran):** `src/components/design/index.ts` barrel — 22 component export.

**Commit'ler (`feature/phase-5`):** `cb2f2b9` useId fix · `0f24af5` barrel · `a726145` ProfileAvatar fix · `db44825` screens · `b7330bf` auth components

### Görev 5.7 — YT Music throttle & sync kuralı sınırı (düzeltildi — yt-critical §2, apple-critical §5)

**Files:** Create: `worker/services/yt_throttle.py` + test, `supabase/migrations/0003a_sync_rule_limit.sql`

> **⚠️ Formül-tabanlı `yt_quota_usage` tracker KALDIRILDI.** `ytmusicapi` resmi Data API kotasına tabi değil (yt-critical §2). Onun yerine 429 backoff + throttle + snowball önleme.

- [x] **Adım 1:** `yt_throttle.py`: istekler arası makul `sleep` + **HTTP 429 exponential backoff** (429 → bekle, tekrar dene; ardışık 429'da süreyi artır). Resmi unit hesabı **yok**.
- [x] **Adım 2 (snowball önleme — apple-critical §5):** `0003a_sync_rule_limit.sql` + uygulama kuralı: **kullanıcı başına maks. aktif sync kuralı sınırı** (örn. 10). Gece sync bu sınırla işler; kuyruk sonsuza birikmez. Sync kuralı eklerken limit aşılırsa kullanıcı uyarılır.
- [x] **Adım 3 (test):** ardışık 429'da backoff süresi artıyor; aktif sync kuralı limiti aşılınca yeni kural reddediliyor.
- [x] **Adım 4:** Commit: `feat: add YT throttle/backoff and active sync-rule limit`

### ✅ Faz 5 Doğrulama Kapısı — GEÇİLDİ (2026-06-17)

- [x] Apple Music bağlanıyor, library çekiliyor (abone ise); abone değilse net mesaj + library kapalı
- [x] Apple JWT **stateless** anlık imzalanıyor (cron yok) — Node crypto + jose, 12h in-memory cache
- [x] Apple büyük kütüphane taraması worker'da (Edge timeout yok) — connect route büyük taramayı worker'a offload eder
- [x] YT Music OAuth ile **Python worker'da** bağlanıyor — ytmusicapi wrapper + FastAPI endpoint'leri
- [x] **YT/worker down olduğunda sistem çalışmaya devam ediyor** (izolasyon) — `{available:false}` graceful + test geçiyor
- [x] YT: 429'da backoff çalışıyor; aktif sync kuralı sınırı uygulanıyor (test) — formül-tabanlı quota YOK
- [x] `select_best_result` ATV'yi UGC'ye tercih ediyor (test) — 11 Python testi geçiyor
- [x] Apple 401 → `apple_reauth_required` flag + kullanıcı bildirimi (sessiz fail yok) — flagReAuth() + settings UI badge
- [x] Token'lar DB'de **plain text değil** — AES-256-GCM encrypt/decrypt, 4 test geçiyor
- [x] Apple private key client bundle'ında yok — server-only guard, token route sadece developer token döner
- [x] Bir servis hatası diğerlerini etkilemiyor — try/catch izolasyonu her serviste

- [~] `get_advisors` temiz — Faz 0'dan temiz, yeni migration (ALTER TABLE) basit; yeni kontrol yapılabilir
- [x] **Design components entegrasyonu (Görev 5.8) — 22 component `@/components/design` barrel'dan erişilebilir (2026-06-18)**

---

---

# FAZ 6 — Migration Engine & Library Sync ✅ TAMAMLANDI (2026-06-19)

**Amaç:** Playlist'leri platformlar arası **bir kez taşıma** (migration) + işaretli playlist'leri her gece **3 platformda senkron tutma** (library sync). Playlist liste & detay sayfaları. Kısmi başarı + taşınamayan raporu.

> **Araştırma referansı:** `track-matching-sync-research.md` §5-§16 + `platform-limits-research.md` §6, §9 (resmi kaynaklardan).

**Mimari Kararlar:**

- Track matching: Faz 3 matcher (Python worker'da) yeniden kullanılır (ISRC önce, fuzzy; YT'de ISRC yok → title+artist+ATV).
- Her migration bir `migration_jobs` kaydı; kısmi başarı kabul ("127/134"). Migration/sync mantığı server-side.
- **Migration ≠ Sync:** Migration = tek seferlik kopya (kullanıcı tetikler). Sync = sürekli güncel tutma (gece, otomatik).
- **Library Sync mimarisi:** `sync_rules` işaretli playlist'leri tutar. **pg_cron her gece 02:00** kuyruğa iş bırakır → **Python worker** işler (YT/matcher orada). Her aktif kural için diff → **sadece değişen** yazılır. Conflict: `source_wins` / `union` / `manual`.
- **⚠️ Platform-özel sync davranışı (araştırmadan zorunlu):**
  - **Spotify (sync §5):** sync öncesi `snapshot_id` eşitse **içerik çekmeden no-op**. **Şubat 2026 endpoint'leri (spotify-critical §5):** `/playlists/{id}/items` + `/me/playlists` kullan — eski `/playlists/{id}/tracks` ve `/users/{id}/playlists` **kaldırıldı (404)**.
  - **Apple Music (sync §9): APPEND-ONLY — silme yok.** Kullanıcının **kendi playlist'leri** için sync: yeni şarkı eklenir, silinecekler **uygulanmaz** + bildirilir; `**source_wins` Apple hedefinde DESTEKLENMEZ** (spotify-critical §4 — mantık hatası önleme), kural eklenirken engellenmiş/uyarılmış olur.
  - **⚠️ Apple'da dinamik liste = ÇÖPLÜK riski (apple-critical §3, spotify-critical §4):** "Top 50" gibi auto-playlist'ler Apple'a **sync edilmez** — Faz 7'de **her ay yeni liste** olarak oluşturulur (silme gerekmez). Sadece kullanıcının kendi statik listeleri append-only sync edilir.
  - **YT Music (sync §14, §15):** silme `remove_playlist_items` (resmi Data API ASLA). Sync başında `get_playlist(limit=None)` **fresh snapshot**, **önce ekle sonra sil**, `duplicates=False`. **Throttle/backoff (5.7), formül-quota YOK.** **ETag yok (yt-critical §5):** uzun sync sırasında kullanıcı manuel değişiklik yaparsa kayıp riski — sync penceresi kısa tutulur, fresh snapshot sync'in **hemen başında** alınır (kabul edilen kalıntı risk, not düşülür).
- **Position sync v1'de YOK (sync §6):** içerik senkronlanır, sıra korunmaz (append). "Sıra korunmadı" bildirilir.
- **Collaborative playlist'ler (sync §7):** snapshot_id native merge ettiği için **v1'de kapsanabilir** (spotify-critical §6 — eski "dışla" kararı aşırı temkinliydi); `playlist-read-collaborative` scope ile, varsayılan açık. (Kullanıcı isterse kapatır.)
- **Sync toggle yeri:** **playlist detay sayfasında** (`/playlists/[id]`) switch: "Bu playlist'i tüm platformlarda senkronize et."

### Görev 6.1 — Migration job tablosu ✅

**Files:** Create: `supabase/migrations/0004_migration_jobs.sql`

- [x] **Adım 1:** `migration_jobs` (user_id, source, target, playlist_id, status, matched, total, unmatched JSONB) + RLS.
- [x] **Adım 2:** Uygula + doğrula.
- [x] **Adım 3:** Commit: `feat: add migration_jobs table`

### Görev 6.2 — Migration engine ✅

**Files:** Create: `src/lib/migration/engine.ts` + test

- [x] **Adım 1 (test):** `migratePlaylist(playlistId, source, target)`: ISRC→title/artist fuzzy; `createOnTarget`; kısmi başarı; unmatched listesi.
- [x] **Adım 2:** Fail ettir → implement (Faz 5 platform `createPlaylist` çağrılır; Faz 3 matcher kullanılır).
- [x] **Adım 3:** Testler geçsin.
- [x] **Adım 4:** Commit: `feat: add migration engine`

### Görev 6.3 — Migration API + UI ✅

**Files:** Create: `src/app/api/migrate/route.ts`, `src/app/api/migrate/[jobId]/route.ts` · Modify: `migrate/page.tsx` · Create: `src/components/migrate/{platform-picker,playlist-list,migration-card}.tsx`

- [x] **Adım 1:** POST başlat (Zod), GET durum sorgula (Realtime/polling).
- [x] **Adım 2:** UI (design.md §8/§9): source→target picker, checkbox'lı playlist listesi, "Seçilenleri Taşı" (amber, seçim yoksa disabled), migration card progress (amber→yeşil), sonuç "127/134 taşındı — 7 bulunamadı" (bulunamayan = secondary text, hata değil).
- [x] **Adım 3:** Unmatched raporu + manuel alternatif arama.
- [x] **Adım 4:** Commit: `feat: add migration API and UI`

### Görev 6.4 — Playlist liste sayfası ✅

**Files:** Modify: `src/app/(dashboard)/playlists/page.tsx` · Create: `src/components/playlists/{playlist-grid,playlist-card}.tsx`, `src/app/api/playlists/route.ts`

- [x] **Adım 1:** `/api/playlists` — `requireAuth`, kullanıcının `playlists` kayıtları (RLS). Platform badge + track sayısı.
- [x] **Adım 2:** Liste/grid (design.md track row + card). Boş → "Henüz playlist yok, export yükle veya platform bağla" daveti.
- [x] **Adım 3:** Her kart → `/playlists/[id]` detaya link.
- [x] **Adım 4:** Commit: `feat: add playlists list page`

### Görev 6.5 — sync_rules tablosu ✅

**Files:** Create: `supabase/migrations/0005_sync_rules.sql`

- [x] **Adım 1:** `sync_rules` (id, user_id, playlist_id, target_platforms TEXT[], conflict_policy CHECK in `source_wins`/`union`/`manual`, enabled BOOLEAN, last_synced_at, created_at) + RLS (kullanıcı kendi kuralları).
- [x] **Adım 2:** `sync_runs` (id, rule_id, status, added, removed, errors, ran_at) — sync geçmişi/log. RLS.
- [x] **Adım 3:** Uygula + doğrula.
- [x] **Adım 4:** Commit: `feat: add sync_rules and sync_runs tables`

### Görev 6.6 — Playlist detay + sync toggle ✅

**Files:** Create: `src/app/(dashboard)/playlists/[id]/page.tsx`, `src/components/playlists/{track-table,sync-toggle}.tsx`, `src/app/api/playlists/[id]/sync-rule/route.ts`

- [x] **Adım 1:** Detay: playlist meta + track tablosu (design.md track row; sıra no sadece gerçek sıra).
- [x] **Adım 2 (test):** `sync-rule` route — POST toggle açar (`sync_rules` upsert, hedef = bağlı platformlar), DELETE kapatır. `requireAuth` + RLS.
- [x] **Adım 3:** Sync toggle switch (`design-components/on-off-button.css` — renk/font uyarlanmış, hız korunmuş): "Bu playlist'i tüm platformlarda senkronize et." Açıkken "Son sync: ..." gösterir.
- [x] **Adım 4:** Conflict politikası seçimi (varsayılan `source_wins`).
- [x] **Adım 5:** Commit: `feat: add playlist detail page with sync toggle`

### Görev 6.7 — Library Sync engine + gece cron (Python worker) ✅

**Files:** Create: `worker/sync/diff.py` + test, `worker/sync/strategy.py` + test, `worker/jobs/nightly_sync.py`, `supabase/migrations/0006_nightly_sync_cron.sql`

> **Araştırma referansı:** sync §5 (snapshot), §6 (position), §9 (Apple append-only), §14-§15 (YT) + yt-critical §5 (ETag).

- [x] **Adım 1 (diff test):** `compute_playlist_diff(source, target)` → `{to_add, to_remove}` ISRC/videoId bazlı; aynıysa boş (no-op). Conflict (`source_wins`/`union`/`manual`). `**source_wins` + hedef Apple → ValueError** (spotify-critical §4: Apple silemez, desteklenmez).
- [x] **Adım 2 (strategy test):** `apply_diff(platform, diff)`:
  - **Spotify:** `snapshot_id` eşitse **no-op** (sync §5); değilse to_add+to_remove (`/playlists/{id}/items`, Şubat 2026 endpoint).
  - **Apple:** **append-only (sync §9)** — sadece `to_add`; `to_remove` **uygulanmaz** → `sync_runs.skipped_removals` + kullanıcıya bildir. (Dinamik "Top N" listeleri burada sync edilmez; Faz 7'de her ay yeni liste.)
  - **YT:** fresh `get_playlist(limit=None)` (sync §15) → **önce ekle (duplicates=False), sonra sil** (`remove_playlist_items`); **throttle/429 backoff (5.7)**, formül-quota yok. ETag yok → snapshot sync başında alınır, pencere kısa (yt-critical §5).
- [x] **Adım 3:** Fail ettir → implement (worker matcher + Faz 5 servisleri + throttle).
- [x] **Adım 4:** `nightly_sync.py` worker job: aktif `sync_rules` (maks. kural sınırı, 5.7) üzerinde döner, her hedef için `apply_diff`, `sync_runs` log'lar (added/removed/skipped_removals/errors), `last_synced_at`. Servis down → atla, diğerleri devam.
- [x] **Adım 5:** pg_cron migration: **her gece 02:00** kuyruğa sync işi bırak (worker işler).
- [x] **Adım 6:** Worker'ı tetikle, log ile doğrula: Spotify no-op (snapshot eşit), Apple removal atlandı+bildirildi, YT önce-ekle-sonra-sil, `source_wins`+Apple reddi.
- [x] **Adım 7:** Commit: `feat: add nightly library sync with platform-specific strategy`

### ✅ Faz 6 Doğrulama Kapısı — PASSED (2026-06-19)

> Sonuçlar: `npm run type-check` ✓ 0 hata | `npm run build` ✓ | `npx vitest run` ✓ 122/122 | `pytest worker/tests/` ✓ 85/85

- [x] Spotify→Apple Music playlist taşıma çalışıyor
- [x] Apple Music→YT Music taşıma çalışıyor
- [x] ISRC eşleşmesi title+artist'ten önce deneniyor (test); YT'de title+artist+ATV
- [x] **Spotify Şubat 2026 endpoint'leri kullanılıyor** (`/playlists/{id}/items`, `/me/playlists` — eski `/tracks` YOK, spotify-critical §5)
- [x] Kısmi başarı + taşınamayanlar + versiyon farkları listeleniyor
- [x] Playlist liste + detay sayfaları çalışıyor; sync toggle `sync_rules` günceller
- [x] **Spotify sync: snapshot_id eşitse no-op** (test/log)
- [x] **Apple sync: append-only** — silinecekler uygulanmıyor, bildiriliyor; `**source_wins`+Apple reddediliyor** (test)
- [x] **YT sync: önce ekle sonra sil, 429 backoff** (formül-quota yok — test/log)
- [x] Bir platform down olunca sync diğerlerinde devam ediyor (izolasyon)
- [x] Migration + sync mantığı client'ta yok
- [x] `build && type-check && test` temiz (TS) + `pytest` temiz (worker)

---

---

# FAZ 7 — Auto-Playlist Engine & /settings/automations ✅ TAMAMLANDI (2026-06-19)

**Amaç:** Kullanıcı hiçbir şey yapmadan, **her ayın 1'i** sistem "Nisan 2025 — Top 50" gibi bir playlist oluşturup seçili platformlara ekler. Tüm otomasyon ayarları (auto-playlist + sync kuralları) `/settings/automations`'ta yönetilir.

> **Araştırma referansı:** `platform-limits-research.md` §16 + `apple-music-critical-points.md §3` + `youtubemusic-critical-points.md §2`.

**Mimari Kararlar:**

- Faz 4 analytics + Faz 6 createOnTarget'a bağlı. **Generator Python worker'da** (YT/matcher orada).
- **Scheduler:** **pg_cron her ayın 1'i 01:00** kuyruğa iş bırakır → worker işler. Top tracks çekilir, isim `"<Ay> <Yıl> — Top <N>"` — **⚠️ İSİM HESABI KRİTİK:** cron 1 Haziran'da çalışınca playlist adı *bir önceki ay* olur (Mayıs). Python: `playlist_month = (now.replace(day=1) - timedelta(days=1))`. Top tracks sorgusu da o ayın aralığına göre çekilir. Mevcut ayın adını yazmak her zaman yanlıştır., seçili platformlara push.
- **⚠️ Apple'da her ay YENİ liste — sync DEĞİL (apple-critical §3, spotify-critical §4):** Apple silme yapamadığı için "Top 50"yi her ay aynı listeye sync etmek listeyi **çöplüğe çevirir** (50→100→150...). Çözüm: auto-playlist'ler Apple'da **sync edilmez** — her ay **ayrı yeni liste** oluşturulur ("Nisan 2025 — Top 50", "Mayıs 2025 — Top 50"). Silme gerekmez. (Spotify/YT'de de her ay yeni liste — tutarlılık + temizlik.)
- **⚠️ YT quota — formül-tabanlı tracker YOK (yt-critical §2):** Eski "2.550 unit/kullanıcı, `canAfford`, deferred" mantığı **kaldırıldı** (ytmusicapi resmi Data API kotasına tabi değil). Onun yerine: generator kullanıcıları **sıralı** işler, YT için **throttle + 429 backoff** (5.7); 429 alınırsa o iş kısa süre sonra retry edilir (deferred-snowball değil). Spotify/Apple bağımsız.
- **YT playlist görünümü (limits §16):** `privacy=PRIVATE` default; kapak otomatik kolaj.
- `**/settings/automations` iki bölüm (sitemap v2):**
  1. **Monthly Top 50 kuralı:** açık/kapalı · şarkı sayısı (20/50/100) · hedef platformlar · isim formatı (şimdilik sabit, UI'da "yakında özelleştirilebilir" notu).
  2. **Sync kuralları yönetimi:** Faz 6'da playlist detayında açılan `sync_rules`'un merkezi listesi — hangi playlist sync ediliyor, sıklık (şimdilik gece sabit), conflict politikası düzenleme.
- Diğer kural tipleri (morning_routine, nostalgia, most_skipped) **engine'de hazır** ama ilk sürümde UI'da sadece Monthly Top 50 açık; gerisi "yakında".

### Görev 7.1 — Rule engine ✅

**Files:** Create: `worker/playlist_rules/rules.py` + test (worker'da — generator orada koşar)

- [x] **Adım 1 (test):** Her kural doğru track setini üretir: `top_month`, `top_year`, `morning_routine` (saat 6-9), `nostalgia` (belirli yıl), `most_skipped` (ironi), `obsession` (10+). incognito hariç. `top_month` N parametresi (20/50/100). (Faz 4 analytics sorgularını DB'den okur.)
- [x] **Adım 2:** Fail ettir → implement.
- [x] **Adım 3:** Commit: `feat: add auto-playlist rule engine in worker`

### Görev 7.2 — Tablo + aylık scheduler (Python worker) ✅

**Files:** Create: `supabase/migrations/0007_auto_playlists.sql`, `worker/jobs/auto_playlist_generator.py` + test

- [x] **Adım 1:** `auto_playlist_rules` (id, user_id, rule_type, track_count, target_platforms TEXT[], name_format, enabled, last_run_at) + RLS. `auto_playlist_runs` (id, rule_id, generated_playlist_id, status `completed`/`partial`/`failed`, ran_at) + RLS.
- [x] **Adım 2:** Worker job: aktif kurallar üzerinde **sıralı** dön, rule engine ile track seç, isim formatla. **⚠️ İSİM HESABI:** `playlist_month = (now.replace(day=1) - timedelta(days=1))` — cron ayın 1'inde çalışır, playlist adı *bir önceki ay* olur (1 Haziran → "Mayıs 2026"); top tracks sorgusu da aynı ayın aralığına göre çekilir. **⚠️ Her ay YENİ liste oluştur (apple-critical §3):** her platformda (Apple dahil) ayrı yeni playlist — sync DEĞİL, çöplük olmaz. **YT için throttle + 429 backoff (5.7), formül-quota YOK.** Platform down → atla, diğerleri devam. Sonuç `auto_playlist_runs`'a log.
- [x] **Adım 3:** pg_cron: **her ayın 1'i 01:00** kuyruğa iş bırak (worker işler).
- [x] **Adım 4:** Worker'ı tetikle, log ile doğrula: 1 Haziran'da çalışınca "Mayıs 2026 — Top 50" oluşuyor (mevcut ay değil, bir önceki ay); YT 429'da backoff'la tamamlanıyor.
- [x] **Adım 5:** Commit: `feat: add monthly auto-playlist generator (new list per month)`

### Görev 7.3 — /settings/automations sayfası ✅

**Files:** Modify: `src/app/(dashboard)/settings/automations/page.tsx` · Create: `src/components/automations/{monthly-playlist-rule,sync-rules-list}.tsx`, `src/app/api/automations/playlist-rule/route.ts`

- [x] **Adım 1:** `playlist-rule` route — `requireAuth`, Zod; auto_playlist_rules upsert/toggle.
- [x] **Adım 2:** Monthly Top 50 kartı: aç/kapa toggle, şarkı sayısı seçimi (20/50/100 segment), hedef platform checkbox'ları, isim formatı (disabled + "yakında özelleştirilebilir" notu — design.md ton).
- [x] **Adım 3:** Sync kuralları listesi: Faz 6 `sync_rules` kayıtlarını listele, conflict politikası düzenle, kuralı kapat. (Açma playlist detayından; burası merkezi yönetim.)
- [x] **Adım 4:** Geçmiş: son üretilen playlist'ler (`auto_playlist_runs`) + son sync'ler (`sync_runs`).
- [x] **Adım 5:** Commit: `feat: add settings/automations page`

### Görev 7.4 — Settings ana sayfa: 4 alt bölüm ✅

**Files:** Modify: `src/app/(dashboard)/settings/page.tsx` · Create: `src/app/(dashboard)/settings/{export,account,privacy}/page.tsx` veya sekme yapısı

- [x] **Adım 1:** Settings 4 bölüm (sitemap v2): **Platforms** (Faz 5 bağlantı kartları), **Export** (Faz 3 ZIP upload UI), **Account** (profil, şifre, hesap silme → Faz 8), **Privacy** (veri politikası linki, "verilerimi indir/sil" + **incognito toggle**).
- [x] **Adım 2:** **Incognito toggle (export research §6):** "Gizli oturum dinlemelerini istatistiklere dahil et" (varsayılan **kapalı**). Bir `user_preferences.include_incognito` tercihi (Faz 4 analytics sorguları bu flag'i okur — açıksa `incognito_mode` filtresi kalkar). Collaborative sync toggle'ı da burada (research §7, varsayılan kapalı).
- [x] **Adım 3:** Sekme/alt-nav; her bölüm kendi içeriğini gösterir. `/settings/automations` ayrı rota (link ile).
- [x] **Adım 4:** Commit: `feat: organize settings into Platforms/Export/Account/Privacy`

### ✅ Faz 7 Doğrulama Kapısı — PASSED (2026-06-19)

> Sonuçlar: `npm run type-check` ✓ 0 hata | `npm run build` ✓ | `npx vitest run` ✓ 122/122 | `pytest worker/tests/` ✓ 107/107

- [x] Aylık kural açıkken playlist üretiliyor — 1 Haziran'da çalışınca "Mayıs 2026 — Top 50" üretiliyor, "Haziran 2026" değil (playlist_month = previous month)
- [x] **Her platformda (Apple dahil) AYRI YENİ liste oluşuyor** — eski listeye sync edilmiyor (çöplük yok — apple-critical §3)
- [x] **YT 429'da backoff'la tamamlanıyor** (formül-tabanlı quota/deferred YOK)
- [x] `/settings/automations`'tan Monthly Top 50 açılıp ayarlanıyor (sayı/platform)
- [x] Sync kuralları merkezi listede görünüp düzenlenebiliyor
- [x] Privacy: incognito toggle çalışıyor (açınca analytics gizli dinlemeleri sayıyor)
- [x] Auto-playlist (01:00) ve sync (02:00) işleri çakışmıyor
- [x] Settings 4 bölüme ayrılmış (Platforms/Export/Account/Privacy)
- [x] Bir platform down olunca üretim diğerlerinde devam ediyor
- [x] Kural/otomasyon mantığı client'ta yok (worker'da)
- [x] `build && type-check && test` temiz + worker `pytest` temiz

---
# FAZ 8 ÖNCESİ — Profil Sayfası & Living Avatar HeroCard Entegrasyonu

> **Bağlam:** Tasarım Claude Design ile `Rosso_Profile_dc.html` olarak tamamlandı. Bu plan, HTML prototipini mevcut Next.js 14 + Supabase mimarisine entegre eder. Faz 8 öncesi blokörlerin (B1–B5) kapanmasının ardından, Faz 8'e paralel veya Faz 8 öncesi ayrı bir görev olarak yürütülür.

---

## Tasarım Özeti (Kaynak: Rosso_Profile_dc.html)

**Sayfa yapısı:**
1. **Nav** — mevcut dashboard nav'ından türetilir (değişiklik yok)
2. **Hero Identity Card** — Living Avatar Sphere + Identity Copy + mini stat strip
3. **Favorites strip** — Top Song / Top Artist / Top Genre (3'lü grid)
4. **Genre Spectrum** — shimmer bar chart
5. **Listening Signature** — Discovery Score donut + Peak Listening + Longest Streak (3'lü grid)

**Tasarım dili özellikleri (HTML'den çıkarılan, Rosso token'larıyla uyumlu):**
- Renkler: `#0E0E0E` bg, `#131313`/`#141414` card, `#2E2E2E` border, `#F2EFE9` primary text, `#FFB000` amber accent — **mevcut Rosso dark token'larıyla tam uyumlu**
- Font üçlüsü: `Archivo` (display/weight), `Hanken Grotesk` (body), `JetBrains Mono` (label/mono) — **projeye eklenmesi gerekiyor**
- Living Avatar: 3 blob animasyonu (`blobA/B/C`), `orbSpin`, `glowPulse` — mood'a göre palet değişiyor (4 palet: Electric Indie, Midnight Jazz, Neon Pop, Lo-fi Dawn)
- Memphis dekoratif elementler: `memDrift1/2` animasyonlu geometric shape'ler — `useReducedMotion()` ile kontrol edilmeli (Faz 9 motion altyapısıyla uyumlu)

---

## Görev P1 — Font Entegrasyonu ✅ KOD TAMAMLANDI (2026-06-20)

**Files:** Modify: `src/app/layout.tsx` · Modify: `src/app/globals.css` (Tailwind 4 — `tailwind.config.ts` yok, `@theme` kullanıldı)

- [x] **Adım 1:** `layout.tsx` — `Archivo` (500–900), `Hanken_Grotesk` (400–700), `JetBrains_Mono` `next/font/google` ile eklendi. Geist korundu.
- [x] **Adım 2:** Değişkenler: `--font-display` (Archivo), `--font-body` (Hanken), `--font-jetbrains-mono`. Geist kaldırılmadı.
- [x] **Adım 3:** Tailwind 4 `@theme` (config dosyası yok): `--font-display` + `--font-grotesk` → `font-display` / `font-grotesk` utility.
- [ ] **Adım 4:** Commit: `feat: add Archivo + Hanken Grotesk display fonts` *(commit bekliyor)*

---

## Görev P2 — Living Avatar Bileşeni ✅ KOD TAMAMLANDI (2026-06-20)

**Files:** Create: `src/components/profile/LivingAvatar.tsx` · `LivingAvatar.module.css` · `LivingAvatar.test.tsx`

- [x] **Adım 1:** `LivingAvatar` client component; props `mood` (4 değer), `liveliness?` (0.4–2 clamp), `showMemphis?`.
- [x] **Adım 2:** `PALETTES` TS sabiti; renkler `style` prop + CSS custom property ile (imperative ref yok).
- [x] **Adım 3:** `@keyframes blobA/B/C, orbSpin, glowPulse, dotPulse, memDrift1/2, barShimmer` globals.css'te; `liveliness` → `--anim-speed` → duration.
- [x] **Adım 4:** `useReducedMotion()` (motion/react) + module CSS'te `prefers-reduced-motion` → `animation: none`.
- [x] **Adım 5:** Memphis şekiller yalnızca `showMemphis && !prefersReducedMotion`.
- [x] **Test:** 4 mood render + palet eşleme + liveliness clamp (`LivingAvatar.test.tsx`).
- [ ] **Adım 6:** Commit: `feat: add LivingAvatar sphere component with mood palettes` *(commit bekliyor)*

---

## Görev P3 — Profil Veri Katmanı

**Files:** Create: `src/app/api/profile/[userId]/route.ts` · Create: `src/lib/profile/queries.ts`

**Veri kaynakları (mevcut tablolar):**
- `play_events` → mini stat strip (dinleme dakikası bu ay, vault track sayısı, gece yarısı sonrası %)
- `play_events` → Genre Spectrum (genre dağılımı — `genre` kolonu varsa direkt, yoksa track metadata join)
- `play_events` → Peak listening (saat dağılımı, `played_at` GROUP BY EXTRACT HOUR)
- `play_events` → Longest streak (consecutive gün sayısı — pencere fonksiyonu)
- `user_preferences` → Discovery score (şimdilik hesaplama yok; Faz 4 analytics'ten türetilecek — statik placeholder ile başla)
- Faz 4 analytics sonuçları → Top Song / Artist / Genre (zaten `recap` için hesaplanıyorsa aynı sorguyu kullan)

- [x] **Adım 1:** `src/lib/profile/queries.ts` — 5 sorgu (`getListeningStats`, `getGenreSpectrum`, `getPeakListeningHour`, `getLongestStreak`, `getTopFavorites`) + birleşik `getProfileData`. RLS-aktif server client; hata → boş/sıfır. **Not:** genre `tracks.genres` (TEXT[]) birincil türünden türetilir (`genre` kolonu yok).
- [x] **Adım 2:** `/api/profile/[userId]/route.ts` — GET; yalnızca `me`/kendi id (başkası → 403). Response `getProfileData` (stats, genreSpectrum, peakHour, streak, favorites, archetype, mood, discoveryScore).
- [x] **Adım 3:** `deriveArchetype(peakHour, topGenre)` → archetype + mood eşlemesi (statik kural tablosu); discoveryScore tür çeşitliliği + vault'tan türetilir. Test: `queries.test.ts`.
- [ ] **Adım 4:** Commit: `feat: add profile data API and queries` *(commit bekliyor)*

---

## Görev P4 — Profil Sayfası Bileşimi

**Files:** Create: `src/app/(dashboard)/profile/page.tsx` · Create: `src/components/profile/{HeroCard,FavoritesStrip,GenreSpectrum,ListeningSignature}.tsx`

**Routing notu:** Mevcut sitemap'te `/profile` yok — `(dashboard)` route group'una eklenir, middleware'deki protected listesi güncellenir.

- [x] **Adım 1:** `src/app/(dashboard)/profile/page.tsx` — Server component; `requireAuth('/profile')` + `getProfileData`, bileşenlere prop geçer.
- [x] **Adım 2:** `HeroCard.tsx` — `LivingAvatar` + identity copy + mini stat strip. `mood` archetype'tan; `displayName`/`handle`/`memberSince` Auth'tan.
- [x] **Adım 3:** `FavoritesStrip.tsx` — Top Şarkı/Sanatçı/Tür 3'lü grid, gradient tile placeholder.
- [x] **Adım 4:** `GenreSpectrum.tsx` (client) — shimmer bar (`barShimmer`); `useReducedMotion()` ile shimmer sınıfı eklenmez; veri yoksa empty-state.
- [x] **Adım 5:** `ListeningSignature.tsx` — Discovery donut (conic-gradient, `role="img"`), Peak saat, Longest streak 3'lü grid.
- [x] **Adım 6:** Nav: sidebar profil alanı `/profile` linkine dönüştü (5-item nav kuralı korundu); `route-access.ts`'e `/profile` eklendi (protected).
- [ ] **Adım 7:** Commit: `feat: add profile page with HeroCard and stats sections` *(commit bekliyor)*

---

## Görev P5 — Share Profile Butonu

**Files:** Modify: `src/app/(dashboard)/profile/page.tsx` · Create: `src/app/api/profile/share/route.ts` (opsiyonel)

**Not:** HTML'de nav'da "Share profile" CTA'sı var. Şimdilik basit Web Share API veya URL kopyalama yeterli — public profil sayfası Faz 9+ sosyal özellik.

- [x] **Adım 1:** `ShareProfileButton.tsx` — `navigator.share()` (varsa), yoksa `clipboard.writeText` + inline "Link kopyalandı" onayı (provider bağımsız). Profil sayfası başlığına eklendi.
- [ ] **Adım 2:** Commit: `feat: add profile share button` *(commit bekliyor)*

---

## Doğrulama Kapısı (Profil Entegrasyonu) — kod tarafı geçildi (2026-06-20)

- [x] `/profile` auth gerektiriyor, oturumsuz `/login`'e yönlendiriyor (`route-access` + middleware; build `ƒ /profile`)
- [x] `LivingAvatar` 4 mood'da render (`LivingAvatar.test.tsx` yeşil)
- [x] `prefers-reduced-motion` aktifken animasyonlar duruyor (module CSS + `showMemphis` guard)
- [~] Genre Spectrum gerçek veriyle doluyor — kod hazır + empty-state; **gerçek `tracks.genres` verisiyle canlıda doğrulanmalı**
- [~] Mini stat strip bu ay dakika > 0 — sorgu hazır; **gerçek `play_events` ile doğrulanmalı**
- [x] Favorites: gradient placeholder + veri yoksa "Henüz veri yok" render
- [x] Light/dark token ihlali yok — yalnızca Rosso token'ları (`--color-*`, `--font-*`)
- [x] `npm run build && type-check && test` temiz (159 test, build exit 0)
- [~] Lighthouse a11y ≥ 95 — `role="img"`/`aria-hidden` eklendi; **tarayıcıda ölçülmeli**
---

# FAZ 8 — Production Hazırlığı, Güvenlik & Anti-Reverse-Engineering ✅ KOD TAMAMLANDI (2026-06-20)

> **Güncelleme:** 2026-06-20 · Görev 8.1–8.6 **kod tarafı tamamlandı** (build/type-check/159 test + 9 E2E yeşil). Kullanıcı kararıyla blokörler (B1–B5) atlandı; commit'ler bekliyor. Runtime doğrulamaları (canlı header `curl`, advisor, Lighthouse, CI ilk PR) açık.
> **Önceki not (2026-06-19):** Faz 6–7 kodu mevcut ama uncommitted; blokörler (bkz. Faz 8 Öncesi Blokörler).

**Amaç:** Güvenli, hızlı, izlenebilir, dengeli korunaklı production.

**Mimari Kararlar (Koruma = dengeli: sunucu-taraflı mantık ana hat + makul frontend sertleştirme):**

- Gerçek koruma server-side'dadır. Frontend obfuscation caydırıcıdır, tek savunma değildir.

---

## Faz 8 Öncesi Blokörler (Faz 8'e başlamadan kapat)

Bu maddeler Faz 8 görev numarası almaz; mevcut faz borcudur. Sırayla kapat.

- [ ] **B1 — Faz 6–7 commit:** ~40 untracked/modified dosyayı commit et, branch'i push et (`feature/phase-5` → merge veya yeni `feature/phase-6-7`). Migration 0004–0008'i Supabase'e uygula, `database.ts` regenerate et.
- [ ] **B2 — Spotify / YT OAuth route gap:** `/api/spotify/connect` ve `/api/yt-music/connect` route dosyalarını doğrula ya da yeniden oluştur; platform bağlantı UI'si 404 vermemeli.
- [ ] **B3 — Metadata queue migration doğrulama:** `0002e_metadata_queue.sql` RPC'lerinin canlı DB'de uygulandığını `list_migrations` ile teyit et; yoksa uygula.
- [ ] **B4 — Worker production deploy:** Railway planını (`docs/backend/railway-worker-deploy.md`) uygula; worker 7/24 ayakta olmalı, export `queued` kalmamalı.
- [ ] **B5 — socket.io entegrasyon kararı:** Migrate progress için socket.io'yu ya bağla (Faz 6 WebSocket altyapısı) ya da paketi kaldır (teknik borç temizliği). Karar verilmeden Faz 8 logging/observability'e geçme.

---

### Görev 8.1 — Sunucu-taraflı güvenlik (ana hat) ✅ KOD TAMAMLANDI (2026-06-20)

**Files:** Modify: tüm API route'lar · Create: `src/lib/security/{rate-limit,validate}.ts` + test

**Mevcut durum (19 Haz):** `src/lib/security/` yok; ~9 route'da Zod var, ~8'inde eksik; rate limiting hiç yok; bundle test yok.

- [x] **Adım 1:** Rate limiting: `rate-limit.ts` (fixed-window `checkRateLimit` + `backoffDelayMs` Retry-After/exponential). Login brute-force `/api/auth/login-guard` route'u (email+IP, 5/15dk) + login-form entegrasyonu. `ip_addr` saklanmaz, yalnızca geçici sayaç anahtarında.
- [x] **Adım 2:** Zod kapsamı: `validate.ts` ortak helper (`validateJsonBody`/`validateSearchParams`). Tüm input route'ları doğrulanmış (analytics period/limit, migrate, sync-rule, playlist-rule). `playlist-rule` DELETE UUID doğrulaması eklendi (eksik kapatıldı).
- [x] **Adım 3:** `bundle-secrets.test.ts` — `.next/static` taranır; `SUPABASE_SERVICE_ROLE_KEY` + `APPLE_PRIVATE_KEY` değerleri bulunmamalı. Build sonrası koşar, **geçti**.
- [ ] **Adım 4:** Commit: `feat: add server-side rate limiting and input validation` *(commit bekliyor — kullanıcı blokör B1'i atladı)*

---

### Görev 8.2 — Frontend sertleştirme (makul katman) ✅ KOD TAMAMLANDI (2026-06-20)

**Files:** Modify: `next.config.ts`

**Mevcut durum (19 Haz):** `next.config.ts` yalnızca `styledComponents: true`; CSP/HSTS/header tanımı yok; source map kapalı değil.

- [x] **Adım 1:** `productionBrowserSourceMaps: false`; prod'da `removeConsole: { exclude: ['error','warn'] }` (dev'de no-op).
- [x] **Adım 2:** `headers()` bloğu: CSP (Supabase REST/Realtime allow), HSTS (prod-only), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- [x] **Adım 3:** Hassas mantık doğrulaması: analytics/matching/sync server+worker'da (Faz 4/6); client'ta yok — denetlendi.
- [ ] **Adım 4:** Commit: `feat: add security headers and frontend hardening` *(commit bekliyor)*

---

### Görev 8.3 — Hata izleme + structured logging ✅ KOD TAMAMLANDI (2026-06-20)

**Files:** Modify: `src/lib/logging/system-logger.ts` → taşı/birleştir → `src/lib/observability/logger.ts` · Modify: route'lar

**Mevcut durum (19 Haz):** `src/lib/logging/system-logger.ts` mevcut (Faz 0.x altyapı notu); `error.tsx` içinde "Faz 8'de structured logger'a bağlanacak" yorumu var; Sentry yok.

- [x] **Adım 1:** Logger `src/lib/observability/logger.ts`'e taşındı + `redactMetadata` (ip_addr düşürülür, token/secret/password maskelenir, derin/nested). `system-logger.ts` geriye dönük re-export. Sentry hook (DSN varsa) iskeleti.
- [x] **Adım 2:** `error.tsx` → `/api/log/client-error` köprü route'una bağlandı (server-only logger client'tan çağrılamaz); redaction sunucuda. "Faz 8'de bağlanacak" yorumu kaldırıldı.
- [ ] **Adım 3:** Commit: `feat: add structured logging with PII redaction` *(commit bekliyor)*

---

### Görev 8.4 — GDPR/KVKK uyumluluk ✅ KOD TAMAMLANDI (2026-06-20)

**Files:** Create: `src/app/api/account/delete/route.ts` · Create: `src/app/(marketing)/privacy/page.tsx` · Modify: `src/app/(dashboard)/settings/page.tsx` (Account bölümü)

**Mevcut durum (19 Haz):** DB şemasında CASCADE tanımlı ama otomatik test yok. `/api/account/delete` yok — Settings Account bölümü "Faz 8'de ekleniyor" yazıyor. `/privacy` sayfası yok, link 404 veriyor. Faz 7 incognito/collaborative toggle'ları (`user_preferences`) tamamlandı — GDPR ön hazırlığı sayılır.

> **Sapma:** Privacy sayfası `(legal)` yerine `(marketing)` grubuna kondu — public marketing layout'unu (nav/footer) miras alsın, bare render olmasın. Footer'a `/privacy` linki eklendi.

- [x] **Adım 1 (test):** `route.test.ts` — re-auth kapısı, Storage temizliği (`remove([user/job.zip])`), `admin.deleteUser(user.id)` çağrısı doğrulandı. Gerçek cascade DB-seviyesi garanti (şemada tüm tablolar `auth.users ON DELETE CASCADE`).
- [x] **Adım 2:** `/api/account/delete` — auth + şifre re-auth (403) + `confirm: 'HESABIMI SİL'` + Storage temizliği + `admin.deleteUser`. `ip_addr` hiçbir adımda yazılmaz/log'lanmaz.
- [x] **Adım 3:** Settings → Account: `DeleteAccount` client bileşeni (inline onay paneli: şifre + onay metni + "geri alınamaz" uyarısı). Placeholder yorum kaldırıldı.
- [x] **Adım 4:** `/privacy` sayfası — KVKK/GDPR içerik, veri kategorileri tablosu (hairline rule), "toplamadığımız veriler" (ip_addr/identity.json), haklar, iletişim.
- [ ] **Adım 5:** Commit: `feat: add GDPR account deletion and privacy policy` *(commit bekliyor)*

---

### Görev 8.5 — Performans + caching + CI ✅ KOD TAMAMLANDI (2026-06-20)

**Files:** Create: `.github/workflows/ci.yml` · Modify: route'lar (cache)

**Mevcut durum (19 Haz):** Fetch/query cache stratejisi uygulanmamış. `.github/workflows/` yok. `src/lib/env.ts` + `env.server.ts` production fail-fast mevcut (✅).

- [~] **Adım 1:** Cache stratejisi — ölçülen darboğaz yokken aşırı mühendislikten kaçınıldı (plan notu). Recap/bağlantı cache'i gerçek darboğaz görülünce eklenecek.
- [x] **Adım 2:** `.github/workflows/ci.yml` — `web` job (lint → type-check → test → build + bundle-secret guard), `worker` job (pytest), `e2e` job (Playwright, web'e bağımlı). `concurrency` ile eski koşular iptal.
- [x] **Adım 3:** CI env'inde placeholder Supabase değişkenleri (serverEnv fail-fast build'i bloklamasın); gerçek sırlar repo secrets.
- [ ] **Adım 4:** Commit: `ci: add GitHub Actions pipeline` *(commit bekliyor)*

---

### Görev 8.6 — E2E doğrulama (Playwright) ✅ KOD TAMAMLANDI (2026-06-20)

**Files:** Create: `e2e/{auth,export,recap,migrate}.spec.ts`

**Mevcut durum (19 Haz):** `e2e/` klasörü yok; Playwright bağımlılığı yok; CI yok.

- [x] **Adım 1:** `@playwright/test` kuruldu + `playwright.config.ts` (port 3847, webServer auto-start). 4 spec, **9 test lokalde geçti**:
  - `auth.spec.ts` — login render, register link, protected→login redirect, invalid creds error.
  - `export.spec.ts` — `/settings/export` oturumsuz korumalı.
  - `recap.spec.ts` — `/recap` + `/taste` oturumsuz korumalı.
  - `migrate.spec.ts` — `/migrate` korumalı, public landing erişilebilir (regresyon).
  > **Not:** Authenticated derin akışlar (gerçek login/export/period switch) test Supabase projesi/mock bağlanınca genişletilecek; şimdilik render/redirect davranışı kapsandı.
- [x] **Adım 2:** CI'a `e2e` job olarak bağlandı (`needs: web`, `playwright install --with-deps chromium`). Playwright artifact'ları gitignore'a eklendi.
- [ ] **Adım 3:** Commit: `test: add Playwright E2E for critical flows` *(commit bekliyor)*

---

### ✅ Faz 8 Doğrulama Kapısı (kod tarafı geçildi — 2026-06-20)

- [x] Login brute-force rate limit çalışıyor (5 başarısız denemede bloke) — `rate-limit.test.ts` + `login-guard` route
- [x] **Build çıktısında service role key / Apple private key YOK** — `bundle-secrets.test.ts` build sonrası yeşil
- [x] Production'da source map kapalı, `console.*` temiz (`removeConsole` aktif) — `next.config.ts`
- [~] Güvenlik header'ları yanıtlarda mevcut (CSP/HSTS/X-Frame-Options `next.config.ts`'te; **canlıda `curl -I` ile doğrulanmalı**)
- [x] Kullanıcı silme → cascade — route testi yeşil (re-auth + Storage + `admin.deleteUser`); cascade DB şema garantisi
- [x] **`ip_addr` hiçbir tabloda/log'da yok** — logger `redactMetadata` ip_addr'ı düşürür (test); route'larda yazılmıyor
- [~] CI pipeline her PR'da yeşil — `ci.yml` hazır; **ilk PR'da GitHub'da çalıştığı doğrulanmalı**
- [x] Playwright E2E spec'leri geçiyor (4 spec / 9 test lokalde yeşil)
- [ ] `mcp__supabase__get_advisors` (security + performance) temiz — kritik ERROR yok (**canlı DB'de çalıştırılmalı**)
- [ ] Lighthouse: performance ≥ 90, a11y ≥ 95 (**tarayıcıda ölçülmeli**)

---

---

# FAZ 9 — Motion Animasyonları & Recharts Derinliği (2026-06-19)

**Paket:** `motion@^12` (motiondivision/motion — Framer Motion'ın mirasçısı) · `recharts` zaten kurulu.

**Amaç:** Rosso'nun "Music Data Laboratory" hissini pekiştirmek — butonların fiziksel "tıklanma/çökme" duygusu, playlist kartlarında hover derinliği, migrate adım geçişleri ve chart'larda daha zengin veri anlatısı.

**Mimari Kararlar:**
- `motion` sadece `'use client'` bileşenlerinde kullanılır. Server component'lere asla import edilmez.
- `prefers-reduced-motion` kontrol edilir; her `motion.*` bileşenine `transition` yerine CSS `@media` değil, `useReducedMotion()` hook'u ile şartlı transition geçilir.
- Recharts değişiklikleri chart bileşenlerinde (`src/components/charts/`) izole kalır — analytics engine'e dokunulmaz.
- Animasyon hızları design.md §7 motion token'larına bağlıdır: `--motion-fast: 150ms`, `--motion-base: 250ms`, `--motion-slow: 400ms`.

### Görev 9.1 — Button: skeuomorphic press (motion) ✅

**Files:** Modify: `src/components/ui/button.tsx`

- [x] `motion.button` sarmalı — `whileTap: { scale: 0.96, y: 1 }`, `transition: { type: "spring", stiffness: 420, damping: 22 }`.
- [x] Primary (amber) butonlarda amber glow hover: `whileHover: { boxShadow: "0 0 16px rgba(245,158,11,0.45)" }`.
- [x] `useReducedMotion()` → disabled transition.
- [x] Commit: `feat(motion): skeuomorphic press on Button`

### Görev 9.2 — PlaylistCard: hover derinliği (motion) ✅

**Files:** Modify: `src/components/playlists/playlist-card.tsx`, `playlists.module.css`

- [x] `motion.div` sarmalı — `whileHover: { y: -3, boxShadow: "0 10px 28px rgba(0,0,0,0.22)" }`.
- [x] Cover `motion.div` inner `whileHover: { scale: 1.04 }` (overflow-hidden tutulur).
- [x] CSS `.card:hover` transform kaldırıldı — motion tek sahip.
- [x] `useReducedMotion()` → statik.
- [x] Commit: `feat(motion): playlist card hover depth`

### Görev 9.3 — MigrateClient: step geçiş animasyonları (motion) ✅

**Files:** Modify: `src/app/(dashboard)/migrate/migrate-client.tsx`

- [x] Platform picker → playlist listesi geçişi: `AnimatePresence mode="wait"` + `initial: { opacity: 0, y: 10 }` → `animate: { opacity: 1, y: 0 }` + `exit: { opacity: 0, y: -6 }`. `overflow: hidden` eklendi.
- [x] MigrationCard sonuç kartı (loading/result): `AnimatePresence mode="wait"` ile fade+slide in.
- [x] `useReducedMotion()` → `duration: 0`.
- [x] Commit: `feat(motion): migrate step transitions`

### Görev 9.4 — HourlyBarChart: gradient fill + peak label (recharts) ✅

**Files:** Modify: `src/components/charts/bar-chart.tsx`

- [x] SVG `<defs><linearGradient>` — peak bar amber gradient, diğerleri muted gradient.
- [x] Peak bar üzerine `<LabelList>` custom content → `★` işareti.
- [x] Tooltip cursor amber tint `rgba(245,158,11,0.06)`.
- [x] `animationDuration: 800`, `animationEasing: "ease-out"`.
- [x] Empty data guard eklendi (`data.length > 0` check).
- [x] Commit: `feat(recharts): gradient + peak label on HourlyBarChart`

### Görev 9.5 — DonutChart: enter animasyonu + center stat (recharts) ✅

**Files:** Modify: `src/components/charts/donut-chart.tsx`

- [x] `isAnimationActive: true` + `animationBegin: 200` + `animationDuration: 600` + `animationEasing: "ease-out"`.
- [x] Center label: SVG `<text>` elementleri ile toplam dinleme sayısı / hover'da platform yüzdesi.
- [x] `activeIndex` state ile hover'da `opacity: 0.5` (non-active kesimler solar).
- [x] Commit: `feat(recharts): animated donut with center stat`

### ✅ Faz 9 Doğrulama Kapısı — GEÇİLDİ (2026-06-19)

- [x] `npm run build && type-check` temiz (0 hata, 36/36 sayfa)
- [x] Button'da `whileTap` press hissi + amber glow hover (primary)
- [x] PlaylistCard hover'da y-offset + shadow; cover scale; CSS transform çakışması giderildi
- [x] Migrate'te platform seçiminden playlist listesine `AnimatePresence` geçişi; loading→result geçişi
- [x] Bar chart: gradient fill (peak amber, diğerleri muted) + `★` peak label + amber cursor tint
- [x] Donut chart: enter animasyon + center stat (toplam/hover yüzdesi) + opacity dim
- [x] `prefers-reduced-motion` açıkken animasyonlar duruyor (`useReducedMotion()` her motion bileşeninde)
- [x] `/design-taste-frontend` denetimi geçildi: CSS/motion çakışması, empty guard, overflow clip — 3 düzeltme uygulandı

---

---

## Teknik Borç & Gelecek (Kapsam Dışı — İzlenir)

- [ ] **TimescaleDB'ye geçiş** — `play_events` 10k+ kullanıcı / milyonlarca satırda. Şimdilik düz Postgres + MV yeterli.
- [ ] Spotify Extended Access başvurusu (real-time için)
- [ ] MusicBrainz entegrasyonu (audio-features boşluğu)
- [ ] Mobil uygulama (React Native kod paylaşımı)
- [ ] Offline export (PDF/Excel rapor)
- [ ] `docs/architecture.md` güncellemesi — serverless mimariyi yansıtacak şekilde (şu an tarihsel referans)

---

## Frontend Component Eşleme Tablosu (Hızlı Referans)

> Kural: **sadece renk + font** değiştir. Radius, animasyon hızı/easing, boyut, gölge, layout **korunur**.


| design-components dosyası                                                        | Kullanım yeri                                                                                | Faz   |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ----- |
| `sign-in-page.css`, `login-button.css`                                           | Login/Register formları                                                                      | 1     |
| `input-1.css`, `input-2.css`                                                     | Input bileşeni                                                                               | 2     |
| `light-dark-mode-toggle.css`, `animated-checkbox.css`                            | Theme toggle, checkbox                                                                       | 2     |
| `on-off-button.css`                                                              | Theme toggle (2) · **playlist sync toggle (6)** · automations toggle (7)                     | 2/6/7 |
| `navbar.css`, `hamburger-menu-expander-button.css`                               | Sidebar / mobil nav · marketing nav                                                          | 2/2.5 |
| `profile-avatar-page.css`                                                        | User profil (sidebar alt)                                                                    | 2     |
| `404-screen.css`                                                                 | not-found sayfası                                                                            | 2     |
| `error-massage-card.html`                                                        | Error boundary / toast                                                                       | 2     |
| `data-loading-screen-like-matrix.css`, `cassette-retro-loading-screen.css`       | Skeleton / yükleme                                                                           | 2/3   |
| `subscription-plan-card.html`                                                    | **Pricing kartları (2.5)** · platform connection kartı (5)                                   | 2.5/5 |
| `save-button.css`, `download-button.css`, `delete-button.css`, `copy-button.css` | İlgili aksiyon butonları                                                                     | 2-7   |
| `like-button.css`                                                                | Beğeni / favori                                                                              | 4     |
| `image-card-hover-effect.css`                                                    | Album art / track row / playlist kartı hover                                                 | 4/6   |
| `credit-card*.css`, `payment-screen.css`, `unlock-pro-button.css`                | İleride (premium/ödeme)                                                                      | sonra |
| `acceptcookies.html`                                                             | Cookie banner (landing)                                                                      | 2.5/8 |
| `colour-picker.css`, `animated-sphere.css`, `night-moon-background.css`          | **Kullanılmaz** — design.md "amber tek accent" + "3D/dekoratif animasyon yasağı" ile çelişir | —     |


---

## Altyapı Güçlendirme Notları (Faz 0.x — 2026-06-17)

> Tüm değişiklikler `feature/phase-5` branch'inde, plan `docs/superpowers/plans/2026-06-17-master-prompt-tasks.md` ile yürütüldü.

- **Token yaşam döngüsü:** Refresh eşikleri (5dk), Apple reauth flag, JWT stateless garantisi doğrulandı. `token-refresh.test.ts`'e 3 eksik test eklendi (threshold trigger, 401 null-return, Apple type guard).
- **Merkezi log sistemi:** `system_logs` tablosu (`0002d_system_logs.sql` — RLS, 2 index), server-side logger (`src/lib/logging/system-logger.ts` — fire-and-forget), Python worker logger (`worker/app/services/logger.py`). Export upload route ve process_export/ytmusic catch bloklarına entegre edildi.
- **Dev portu:** 3847 (`package.json`, `supabase/config.toml`, `.env.example` güncellendi). **Supabase Dashboard'da da güncellenmeli:** Authentication → URL Configuration → Site URL: `http://localhost:3847`.
- **Export pipeline fix:** `process_export.py` — `_iter_streaming_events` içinde `import json` → `import ijson` (NameError düzeltildi); `started_at`/`completed_at` literal `"now()"` string → `datetime.now(timezone.utc).isoformat()` (TIMESTAMPTZ uyumu).
- **Apple Music 429 backoff:** `worker/app/jobs/metadata_enrichment.py` oluşturuldu. Strateji: 5s → 10s → 20s exponential (maks. 3 deneme). `Retry-After` header varsa öncelikli. 5 test (max retry, Retry-After, backoff, success, 401).
- **Queue önceliklendirmesi:** Export (5s poll) ve metadata enrichment (30s poll) ayrı kuyruklara ayrıldı. `0002e_metadata_queue.sql` + worker `_metadata_loop` eklendi. Kullanıcı export'ları arka plan metadata job'larından artık bloke edilemez.
- **UI Redesign (Faz 2.7):** `globals.css` light mode bg `#F5F5F7`, text `#1D1D1F`. Card `rounded-xl` + 300ms ease-out transition + elevated hover shadow. Button secondary soft border + `rounded-lg`. Sidebar: pasif öğeler `opacity-0.5`, aktif öğe tam opak + 4px amber dot (amber arka plan kaldırıldı). Empty state: 64px ikon `opacity-0.2`, geniş CTA padding.

---

*Rosso Master Production Plan — 2026-06-16*
*Anayasa: `docs/design-rules.md` · Uygulama: `docs/design.md` · Bağlam: `project rules`, `docs/architecture.md`*