# Rosso — Master Production Plan

> **For agentic workers:** Bu plan faz faz uygulanır. Her görev checkbox (`- [ ]`) ile takip edilir. Bir faz **Doğrulama Kapısı**'ndan geçmeden bir sonrakine **geçilmez**. Uygulama için `superpowers:subagent-driven-development` (önerilen) veya `superpowers:executing-plans` kullan.

**Goal:** Spotify · YouTube Music · Apple Music arası müzik kütüphanesi taşıma, dinleme istatistikleri ve recap sunan, production-grade, güvenli ve reverse-engineering'e karşı dengeli korunaklı bir web uygulaması inşa etmek.

**Architecture:** Next.js 16 (App Router, React 19) + Supabase (Postgres + Auth + Storage + Realtime + Edge Functions). Ağır/uzun süren işler (ZIP export işleme) **Supabase Edge Functions + pgmq/pg_cron kuyruğu** ile serverless-native çalışır — ayrı worker/Redis/FastAPI **yoktur**. Zaman serisi `play_events` şimdilik **düz Postgres + index + materialized view** ile yönetilir (TimescaleDB teknik borç olarak ertelenir). **Zamanlanmış işler pg_cron ile:** gece sync (02:00, diff-based) ve aylık auto-playlist (her ayın 1'i 01:00) Edge Function'ları tetikler. Tüm hassas mantık server-side; client'a asla sızmaz.

**Tech Stack:** Next.js 16.2 · React 19.2 · TypeScript 5 (strict) · Tailwind CSS 4 · Supabase JS v2 + @supabase/ssr · Lucide React · Recharts · Zod · Vitest + Playwright.

---

## 0. Bu Planın Anayasası (Her Fazda Geçerli)

Bu kurallar `CLAUDE.md`, `docs/architecture.md`, `docs/design-rules.md`, `docs/design.md` belgelerinden türetilmiştir ve **pazarlık konusu değildir**:

- [ ] **Mimari önce, kod sonra** — her faz başında "Mimari Kararlar" bölümü okunmadan kod yazılmaz.
- [ ] **TypeScript strict, `any` yasak** — her tip tanımlanır; `unknown` + daraltma kullanılır.
- [ ] **Supabase erişimi sadece `src/lib/supabase/` helper'larından** — bileşenlerde doğrudan `createClient` çağrısı yasak.
- [ ] **Servis izolasyonu** — bir platform servisi (Spotify/Apple/YT) çökerse diğerleri ve çekirdek sistem etkilenmez (try/catch + graceful degradation).
- [ ] **RLS her zaman açık** — yeni tablo eklenince RLS politikası aynı migration'da yazılır.
- [ ] **`ip_addr` hiçbir tabloya, log'a, hata mesajına yazılmaz.** `identity.json` işlenir ve **silinir**.
- [ ] **Service role key sadece server-side** — client bundle'ında asla görünmez (Faz 8'de otomatik test ile doğrulanır).
- [ ] **Her API çağrısı try/catch + Zod input validation** ile sarılır.
- [ ] **Frontend: `docs/design-rules.md` anayasa (1. öncelik), `docs/design.md` uygulama kılavuzu (2. öncelik).** Çatışmada design-rules kazanır.
- [ ] **`design-components/` hazır elementleri** gerekli yerlerde **doğrudan** kullanılır. **İzinli tek değişiklik: renk, font.** Köşe yuvarlaklığı (radius), animasyon hızı/easing, boyut, gölge, layout, box-shadow offset gibi diğer tüm detaylara **dokunulmaz**.
- [ ] **Commit sık ve küçük** — her tamamlanan adımdan sonra. Commit mesajı sonu:
  `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`
- [ ] **Her faz sonunda Doğrulama Kapısı** geçilmeden ilerlenmez.

---

## Şüpheci Ön Tespit — Mevcut Durum (2026-06-16 analizi)

Plan yazılmadan önce repo gerçek durumu denetlendi. Aşağıdakiler **doğrulanmış gerçeklerdir**, taslak prompt'taki varsayımlar değil:

| Konu | Taslak/Belge ne diyor | **Gerçek durum** | Karar |
|---|---|---|---|
| Job queue | CLAUDE.md: pg-boss · architecture.md: Redis+Worker | Hiçbiri kurulu değil; stack serverless | **Supabase Edge Functions + pgmq/pg_cron** |
| Zaman serisi DB | architecture.md: TimescaleDB | Supabase'de extension kurulu değil, kullanılmıyor | **Düz Postgres + index + MV** (TimescaleDB = teknik borç) |
| Backend dili | architecture.md: Python/FastAPI | Next.js API Routes (TS) | **Next.js API Routes + Edge Functions** |
| Migration durumu | — | DB'de 6 tablo var **ama** `supabase_migrations` history **boş** (SQL elle uygulanmış) | **Faz 0'da migration history onarılır** |
| İç içe klasör | — | Kökte gereksiz `project-rosso/` scaffold kopyası var (kendi package.json'ı ile) | **Faz 0'da silinir** |
| `src/app/page.tsx` | — | Hâlâ Next.js boilerplate | **Faz 2'de değişir** |
| `globals.css` | design.md token sistemi | Hâlâ boilerplate (sadece 2 renk) | **Faz 2'de token sistemi yazılır** |
| Klasör yapısı | CLAUDE.md `app/`, `lib/`, `types/` kökte | Gerçekte `src/app/`, `src/lib/`, `src/types/` (tsconfig `@/*` → `./src/*`) | **`src/` prefix'i korunur** (tsconfig ile uyumlu) |
| `Source` tipi | database.ts: `'spotify_export' | 'api_realtime'` | DB CHECK ile uyumlu | OK |
| Rota kapsamı | İlk taslak: 5 dashboard sayfası | **sitemap v2** ek: landing/pricing/blog, `/taste`, `/playlists/[id]`+sync toggle, `/settings/automations`, settings 4 alt bölüm | **Faz 2.5/4/6/7'ye işlendi** |
| Zamanlanmış iş | — | sitemap v2: gece sync 02:00 (diff) + aylık auto-playlist 01:00 | **pg_cron — Faz 6/7** |

> **Not:** `docs/architecture.md` tarihsel/ideal mimariyi anlatır. Çatışmada **bu plan + CLAUDE.md geçerlidir.** architecture.md silinmez ama "kavramsal referans, deployment değil" olarak ele alınır.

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

# FAZ 1 — Auth Sistemi

**Amaç:** Email+şifre ile kayıt/giriş/oturum yönetimi; protected route'lar; token yenileme.

**Mimari Kararlar:**
- Supabase Auth (JWT). Email+şifre ilk sürüm; OAuth (Spotify/Google) Faz 5'te.
- Server-side session, `@supabase/ssr` + middleware (zaten kurulu, `src/lib/supabase/middleware.ts`).
- Protected path listesi middleware'de **tek kaynak** (zaten var: dashboard, recap, migrate, playlists, settings).
- Auth UI'da `design-components/sign-in-page.css` ve `login-button.css` kullanılır — **renk/font Rosso token'larına uyarlanır, başka hiçbir şeye dokunulmaz.**

### Görev 1.1 — Auth helper'ları

**Files:** Create: `src/lib/auth/index.ts` · Test: `src/lib/auth/index.test.ts`

- [ ] **Adım 1 (test):** `getCurrentUser()` oturum yokken `null` döner; `requireAuth()` oturum yokken redirect tetikler (mock'lu test).
- [ ] **Adım 2:** Test'i çalıştır, fail görerek başla.
- [ ] **Adım 3:** `getCurrentUser()` (server client'tan `auth.getUser()`) ve `requireAuth()` (yoksa `redirect('/login')`) implement et. Sadece server-side import edilebilir (`server-only` paketi ile işaretle).
- [ ] **Adım 4:** Test geçsin.
- [ ] **Adım 5:** Commit: `feat: add server-side auth helpers`

### Görev 1.2 — Login sayfası

**Files:** Create: `src/app/(auth)/login/page.tsx`, `src/app/(auth)/login/login-form.tsx`

- [ ] **Adım 1:** `(auth)` route group + login sayfası. Form client component; `design-components/sign-in-page.css` yapısı **birebir** korunur, CSS custom property'leri (`--input-focus`, `--main-color` vb.) Rosso token'larıyla (`--color-accent`, `--color-text-primary`) override edilir.
- [ ] **Adım 2:** `supabase.auth.signInWithPassword`. Hata mesajları **kullanıcı dilinde, design.md kuralına göre**: "E-posta veya şifre hatalı — tekrar dene" (özür dilemez, ne yapılacağını söyler).
- [ ] **Adım 3:** Başarıda `?next=` paramına veya `/dashboard`'a yönlendir.
- [ ] **Adım 4:** "Şifremi unuttum" linki → `/reset-password` (akış 1.5'te).
- [ ] **Adım 5:** Commit: `feat: add login page with Rosso-themed sign-in component`

### Görev 1.3 — Register sayfası

**Files:** Create: `src/app/(auth)/register/page.tsx`, `register-form.tsx`

- [ ] **Adım 1:** Email + şifre + display_name formu (aynı tema component'i).
- [ ] **Adım 2:** `supabase.auth.signUp` with `options.data.display_name`. Email doğrulama akışını tetikle.
- [ ] **Adım 3:** "Doğrulama e-postası gönderildi" onay ekranı (boş-ekran/davet tonu).
- [ ] **Adım 4:** Şifre gücü minimum validasyonu (Zod, min 8 karakter).
- [ ] **Adım 5:** Commit: `feat: add register page with email verification flow`

### Görev 1.4 — Auth callback route

**Files:** Create: `src/app/api/auth/callback/route.ts`

- [ ] **Adım 1:** Magic link / email doğrulama / OAuth `code` → `exchangeCodeForSession` handler.
- [ ] **Adım 2:** Başarıda `next` paramına, hatada `/login?error=` yönlendir.
- [ ] **Adım 3:** Commit: `feat: add auth callback route handler`

### Görev 1.5 — Şifre sıfırlama

**Files:** Create: `src/app/(auth)/reset-password/page.tsx`, `src/app/(auth)/update-password/page.tsx`

- [ ] **Adım 1:** `resetPasswordForEmail` ile sıfırlama isteği.
- [ ] **Adım 2:** Email linkinden gelen kullanıcı için yeni şifre belirleme ekranı (`updateUser`).
- [ ] **Adım 3:** Commit: `feat: add password reset flow`

### Görev 1.6 — Logout + session helper'lar

**Files:** Create: `src/app/api/auth/logout/route.ts` · Modify: middleware (zaten doğru, sadece test)

- [ ] **Adım 1:** `signOut` route → cookie temizle → `/login` redirect.
- [ ] **Adım 2:** Brute-force koruması notu: login rate limiting Faz 8'de eklenir (burada TODO bırakma — Faz 8 Görev olarak referanslı).
- [ ] **Adım 3:** Commit: `feat: add logout route`

### ✅ Faz 1 Doğrulama Kapısı

- [ ] Kayıt → email doğrula → giriş akışı uçtan uca çalışıyor (manuel test)
- [ ] Login olmadan `/dashboard` → `/login?next=/dashboard` yönlendirmesi çalışıyor
- [ ] Giriş yapmış kullanıcı `/login`'e gidince `/dashboard`'a yönleniyor
- [ ] Logout sonrası protected route'lar tekrar engelleniyor
- [ ] Şifre sıfırlama email'i geliyor ve çalışıyor
- [ ] Auth formları Rosso renk/font kullanıyor, component yapısı bozulmamış
- [ ] `npm run build && npm run type-check && npm run test` temiz

---
---

# FAZ 2 — Design System & UI İskelet

**Amaç:** `design.md` token sistemi `globals.css`'e aktarılır; çekirdek bileşenler hazır; tüm sayfa route'ları (boş ama gezilebilir) çalışır; dark/light + mobil.

**Mimari Kararlar:**
- `design-rules.md` = anayasa, `design.md` = uygulama. Çatışmada design-rules kazanır.
- `design-components/` elementleri React bileşenine sarılır; **renk/font dışında hiçbir CSS değeri değişmez** (radius, hız, gölge, boyut korunur).
- Tailwind 4 `@theme` + CSS custom property'ler birlikte; token'lar tek kaynak.
- Server Component default; `'use client'` sadece interaktivite gerektiğinde.

### Görev 2.1 — Token sistemi → globals.css

**Files:** Modify: `src/app/globals.css` · Modify: `src/app/layout.tsx`

- [ ] **Adım 1:** `design.md` §2-§7'deki **tüm** CSS custom property'leri (`:root` + `[data-theme="dark"]`) `globals.css`'e yaz: renk, type scale, spacing, radius, motion token'ları.
- [ ] **Adım 2:** Geist + Geist_Mono fontunu `next/font/google` ile `layout.tsx`'te yükle, `--font-geist` / `--font-geist-mono` değişkenlerine bağla.
- [ ] **Adım 3:** `@media (prefers-reduced-motion: reduce)` bloğunu ekle (design.md §7).
- [ ] **Adım 4:** Görsel doğrulama: `npm run dev`, ana sayfada token'ların CSS'te çözüldüğünü DevTools'tan kontrol et.
- [ ] **Adım 5:** Commit: `feat: implement Rosso design token system in globals.css`

### Görev 2.2 — Theme provider (sistem + manuel)

**Files:** Create: `src/components/theme/theme-provider.tsx`, `theme-toggle.tsx`

- [ ] **Adım 1:** `next-themes` kur (`npm i next-themes`); `data-theme` attribute stratejisi, default `system`.
- [ ] **Adım 2:** Toggle bileşeni: `design-components/light-dark-mode-toggle.css` **birebir** kullanılır; sadece renk token'larına uyarlanır.
- [ ] **Adım 3:** Test: toggle tıklanınca `data-theme` değişiyor mu (jsdom).
- [ ] **Adım 4:** Commit: `feat: add theme provider with system preference and manual toggle`

### Görev 2.3 — Çekirdek bileşen kütüphanesi

**Files:** Create: `src/components/ui/{button,input,card,badge,toggle,modal,toast,skeleton}.tsx` · Test: ilgili `.test.tsx`

- [ ] **Adım 1 (Button):** Variant'lar: primary (amber solid), secondary (border), ghost, danger, icon — design.md §5 hiyerarşisi. **Ghost button CTA olarak yasak** (design-rules). Prop tipleri strict.
- [ ] **Adım 2 (Input):** design.md §5 `.input` + `design-components/input-1.css`/`input-2.css` yapısı (renk/font uyarlanmış).
- [ ] **Adım 3 (Card):** `.card`, `.card-interactive`, `.card-stat` variant'ları.
- [ ] **Adım 4 (Badge/Tag):** platform badge dahil (`platformConfig` design.md §5).
- [ ] **Adım 5 (Toggle):** `design-components/on-off-button.css` veya `animated-checkbox.css` (renk/font uyarlanmış, hız korunmuş).
- [ ] **Adım 6 (Modal/Sheet):** 250ms ease-out translateY+opacity (design.md §7); focus trap + Escape + reduced-motion.
- [ ] **Adım 7 (Toast):** 350ms slideIn+fadeIn; success/error/info; "zirve anı" (design.md §1).
- [ ] **Adım 8 (Skeleton):** loading state; `design-components/data-loading-screen-like-matrix.css` veya `cassette-retro-loading-screen.css` opsiyonel dekoratif kullanım (renk/font uyarlanmış).
- [ ] **Adım 9:** Her bileşene en az 1 render + a11y testi (focus ring, aria-label). Commit her bileşende ayrı: `feat: add <component> UI primitive`.

### Görev 2.4 — App layout + Sidebar

**Files:** Create: `src/app/(dashboard)/layout.tsx`, `src/components/nav/sidebar.tsx`, `bottom-nav.tsx`, `src/components/nav/nav-config.ts`

- [ ] **Adım 1:** `nav-config.ts` — 5 nav item (design.md §6 ikonları: Music/ListMusic/BarChart2/ArrowLeftRight/Settings). **Tek kaynak.**
- [ ] **Adım 2:** Sidebar (240px): logo, nav (aktif item amber underline/dot — sayfa başına 1 amber kuralı), platform bağlantı durumu placeholder, user profili. `design-components/navbar.css` + `profile-avatar-page.css` yapısı (renk/font uyarlanmış).
- [ ] **Adım 3:** Mobil (<768px): bottom navigation (5 item, ikon+label). `design-components/hamburger-menu-expander-button.css` gerekiyorsa.
- [ ] **Adım 4:** Layout `requireAuth()` ile korunur (server component).
- [ ] **Adım 5:** Commit: `feat: add dashboard layout with sidebar and mobile bottom nav`

### Görev 2.5 — Sayfa iskeletleri

**Files:** Create: `src/app/(dashboard)/{dashboard,recap,taste,migrate,playlists,settings}/page.tsx`, `src/app/(dashboard)/playlists/[id]/page.tsx`, `src/app/(dashboard)/settings/automations/page.tsx`

- [ ] **Adım 1:** Her sayfa: başlık + boş-ekran placeholder (design.md §8 empty-state, davet tonu). Routing çalışsın. **Yeni rotalar dahil:** `/taste` (Music Identity — Faz 4'te dolar), `/playlists/[id]` (detay — Faz 6'da dolar), `/settings/automations` (Faz 7'de dolar).
- [ ] **Adım 2:** Her sayfa server component; veri çekme ilgili fazda eklenecek ("Faz N'de doldurulacak" yorum + referans, TODO değil).
- [ ] **Adım 3:** `nav-config.ts` 5 ana sidebar item kalır (Dashboard/Recap/Taste/Playlists/Migrate — Settings alt ikon); `/taste` sidebar'a 6. item olarak değil, Recap komşusu olarak eklenir → **sidebar 5 item kuralı korunur:** Dashboard, Recap, Playlists, Migrate, Settings. `/taste` Recap içinden sekme/link ile erişilir (ayrı soru sorduğu için ayrı sayfa ama nav'ı şişirmez).
- [ ] **Adım 4:** Commit: `feat: add page skeletons for all dashboard routes incl. taste and automations`

### Görev 2.6 — Error boundary + global hata

**Files:** Create: `src/app/(dashboard)/error.tsx`, `src/app/global-error.tsx`, `src/app/not-found.tsx`

- [ ] **Adım 1:** `error.tsx` (reset butonlu), `not-found.tsx` (`design-components/404-screen.css` — renk/font uyarlanmış, **animasyon hızı korunmuş**).
- [ ] **Adım 2:** Hata metinleri design.md kuralında (özür dilemez).
- [ ] **Adım 3:** Commit: `feat: add error boundaries and 404 page`

### ✅ Faz 2 Doğrulama Kapısı

- [ ] Tüm sayfalar açılıyor, sidebar + bottom nav gezinme çalışıyor
- [ ] Dark/light geçişi çalışıyor, token'lar her iki temada doğru
- [ ] Mobil görünümde bottom nav görünüyor (responsive)
- [ ] Bileşenler design.md token'larını kullanıyor; `design-components` elementlerinde sadece renk/font değişmiş
- [ ] Klavye ile tüm interaktif elementlere ulaşılıyor, focus ring (amber 2px) görünür
- [ ] `prefers-reduced-motion` açıkken animasyonlar duruyor
- [ ] Sayfa başına en fazla 1-2 amber element (design.md §1 kuralı manuel denetim)
- [ ] Lighthouse a11y skoru ≥ 95
- [ ] `npm run build && npm run type-check && npm run test` temiz

---
---

# FAZ 2.5 — Landing / Public Sayfalar

**Amaç:** Pazarlama landing (`/`) + `/pricing` + `/blog`. Dashboard'dan tamamen bağımsız, public. Buradan login/register'a yönlendirme.

**Mimari Kararlar:**
- `(marketing)` route group — middleware'de **protected değil** (public erişim). `src/app/(marketing)/`.
- Landing ana sayfa olur → mevcut boilerplate `src/app/page.tsx` **silinir/taşınır**, kök `/` landing'e bağlanır.
- **Halo Etkisi (design-rules §1):** hero ilk 50ms'de kalite hissi vermeli — karmaşadan uzak, tek odak, tek amber CTA.
- **Netlik (design-rules §3):** ziyaretçi saniyeler içinde "ne işe yarıyor + nasıl başlarım" anlamalı. Ghost button yasak — hero CTA solid amber.
- Performans: landing statik (SSG); `next/image`; <3sn yükleme (design-rules §4).

### Görev 2.5a — Marketing layout + landing hero

**Files:** Create: `src/app/(marketing)/layout.tsx`, `src/app/(marketing)/page.tsx`, `src/components/marketing/{hero,feature-grid,cta-band,marketing-nav,marketing-footer}.tsx` · Modify/Delete: `src/app/page.tsx`

- [ ] **Adım 1:** Boilerplate `src/app/page.tsx`'i kaldır; kök `/` → `(marketing)/page.tsx`'e taşı.
- [ ] **Adım 2:** Marketing nav (logo + Pricing/Blog linkleri + "Giriş yap" ghost + "Ücretsiz başla" amber primary). Sadece bu sayfada amber CTA (sayfa başına 1-2 kuralı).
- [ ] **Adım 3:** Hero: tek net başlık ("Müzik geçmişini tek yere taşı" benzeri), tek amber CTA → `/register`. design-rules Halo + Netlik. Stok fotoğraf yok (design-rules §3).
- [ ] **Adım 4:** Feature grid: 3 ana özellik (Taşı / Recap & Taste / Otomatik playlist) — kart yapısı design.md `.card`.
- [ ] **Adım 5:** CTA band + footer (Pricing/Blog/Privacy linkleri).
- [ ] **Adım 6:** Commit: `feat: add marketing landing page with hero and features`

### Görev 2.5b — Pricing sayfası

**Files:** Create: `src/app/(marketing)/pricing/page.tsx`, `src/components/marketing/pricing-card.tsx`

- [ ] **Adım 1:** Pricing kartları — `design-components/subscription-plan-card.html` yapısı **birebir** (renk/font Rosso token'larına uyarlanmış, radius/gölge/layout korunmuş).
- [ ] **Adım 2:** Plan içerikleri placeholder ama gerçekçi (örn. Free / Pro). Her kartta tek CTA → `/register`.
- [ ] **Adım 3:** Commit: `feat: add pricing page`

### Görev 2.5c — Blog (liste + statik)

**Files:** Create: `src/app/(marketing)/blog/page.tsx`, `src/app/(marketing)/blog/[slug]/page.tsx`

- [ ] **Adım 1:** Blog liste + yazı detay rotası. İçerik kaynağı: şimdilik basit statik dizi/MDX (gerçekçi 2-3 örnek post). Arşiv-indeksi estetiği (design-rules §2 — temiz tipografi, net çizgiler).
- [ ] **Adım 2:** Commit: `feat: add blog list and post pages`

### Görev 2.5d — Middleware: public/protected ayrımı doğrulama

**Files:** Verify: `src/lib/supabase/middleware.ts`

- [ ] **Adım 1:** `(marketing)` rotalarının protected listede **olmadığını** doğrula (`/`, `/pricing`, `/blog` public). Giriş yapmış kullanıcı landing'e gelebilir (zorla redirect yok — sadece `/login`→`/dashboard` mevcut kuralı kalır).
- [ ] **Adım 2:** Test: oturumsuz kullanıcı `/`, `/pricing`, `/blog` görebiliyor; `/dashboard` engelleniyor.
- [ ] **Adım 3:** Commit: `test: verify public/protected route separation`

### ✅ Faz 2.5 Doğrulama Kapısı

- [ ] `/`, `/pricing`, `/blog` oturumsuz erişilebiliyor
- [ ] Landing'den `/login` ve `/register`'a yönlendirme çalışıyor
- [ ] Hero tek odaklı, tek amber CTA, ghost CTA yok (design-rules denetimi)
- [ ] Landing statik/SSG, <3sn yükleniyor (Lighthouse performance ≥ 90)
- [ ] Boilerplate `page.tsx` kalmadı
- [ ] `npm run build && type-check && test` temiz

---
---

# FAZ 3 — Spotify Data Export Pipeline (Serverless)

**Amaç:** Kullanıcı ZIP yükler → asenkron işlenir → `play_events`'e kaydedilir → ilerleme realtime gösterilir.

**Mimari Kararlar (KRİTİK — taslaktan farklı):**
- **Worker yok.** İşleme **Supabase Edge Function** (Deno) içinde olur; kuyruk **pgmq** (Postgres Message Queue) + **pg_cron** ile tetiklenir. Redis/FastAPI/S3 **yok** — Storage = Supabase Storage.
- Next.js API route sadece: upload kabul → Storage'a yaz → `export_jobs` kaydı aç → pgmq'ya mesaj koy. **Uzun iş route'ta çalışmaz** (Vercel timeout riski elenir).
- Edge Function ZIP'i Storage'dan stream eder, batch (1000) işler, her batch sonrası `export_jobs` günceller → Supabase Realtime frontend'e yayar.
- **Güvenlik:** `ip_addr` asla yazılmaz; `identity.json` işlenip silinir; ZIP max 500MB (bucket policy zaten var); sadece zip mime; kullanıcı sadece kendi Storage klasörü (RLS zaten var).
- **Hata toleransı:** bir batch başarısız → `error_count++`, devam et; job `failed` yerine `completed_with_errors` notu.

### Görev 3.1 — Kuyruk altyapısı (pgmq + pg_cron)

**Files:** Create: `supabase/migrations/0002_export_queue.sql`

- [ ] **Adım 1:** Migration: `pgmq` ve `pg_cron` extension'larını etkinleştir; `export_processing` adında pgmq kuyruğu oluştur.
- [ ] **Adım 2:** pg_cron job: her 30 saniyede bir Edge Function'ı tetikleyen schedule (veya Database Webhook). RLS/güvenlik: cron service-role bağlamında çalışır.
- [ ] **Adım 3:** `mcp__supabase__apply_migration` ile uygula; `list_extensions` ile doğrula.
- [ ] **Adım 4:** Commit: `feat: add pgmq queue and pg_cron for export processing`

### Görev 3.2 — Spotify export parser (saf, test-edilebilir)

**Files:** Create: `src/lib/services/spotify/export-parser.ts` · Test: `export-parser.test.ts` · Fixtures: `src/lib/services/spotify/__fixtures__/`

- [ ] **Adım 1 (test):** Gerçekçi fixture JSON'larla:
  - `classifyEvent()` → music/podcast/audiobook/unknown (track_name null + episode dolu = podcast)
  - `isValidPlay()` → `ms_played < 5000` → false
  - `deduplicate()` → aynı `ts`+`uri` → tek kayıt
  - `stripSensitive()` → `ip_addr` çıktıda **yok** (kritik assertion)
- [ ] **Adım 2:** Test'leri fail ettir.
- [ ] **Adım 3:** Saf fonksiyonları implement et (yan etkisiz; DB/Storage bilmez — Edge Function ve route paylaşır). `ip_addr` alanı tip seviyesinde dışlanır.
- [ ] **Adım 4:** Testler geçsin (özellikle `ip_addr` assertion).
- [ ] **Adım 5:** Commit: `feat: add pure Spotify export parser with filtering`

### Görev 3.3 — Track matching servisi

**Files:** Create: `src/lib/services/track-matcher.ts` · Test: `track-matcher.test.ts`

- [ ] **Adım 1 (test):** Eşleştirme önceliği: 1) Spotify URI→spotify_id, 2) ISRC, 3) title+artist fuzzy (pg_trgm), 4) eşleşmezse `track_id=null` + raw saklanır. Batch (1000 event = az sorgu).
- [ ] **Adım 2:** Fail ettir.
- [ ] **Adım 3:** Implement: batch'li sorgu (tek `IN` ile spotify_id/ISRC topla), fuzzy fallback. Eşleşmeyen event **silinmez**.
- [ ] **Adım 4:** Testler geçsin.
- [ ] **Adım 5:** Commit: `feat: add batched ISRC-first track matcher`

### Görev 3.4 — Upload API route

**Files:** Create: `src/app/api/export/upload/route.ts` · Test: `route.test.ts`

- [ ] **Adım 1 (test):** Auth'suz → 401; yanlış mime → 422; geçerli zip → Storage path + `export_jobs` kaydı + pgmq mesajı + jobId döner.
- [ ] **Adım 2:** Fail ettir.
- [ ] **Adım 3:** Implement: Zod validation, dosyayı `{user_id}/{jobId}.zip` Storage path'ine yaz, `export_jobs` insert (status=queued), pgmq'ya `{jobId, userId, path}` mesajı koy. **İşleme yapma** — sadece kuyruğa al.
- [ ] **Adım 4:** Testler geçsin.
- [ ] **Adım 5:** Commit: `feat: add export upload route that enqueues processing`

### Görev 3.5 — Edge Function: export işleyici

**Files:** Create: `supabase/functions/process-export/index.ts`

- [ ] **Adım 1:** pgmq'dan mesaj oku (`pgmq.read`), Storage'dan ZIP indir, `unzipit`/Deno zip ile aç.
- [ ] **Adım 2:** Parser + matcher mantığını uygula (Görev 3.2/3.3 ile **aynı kuralları** Deno'ya taşı; mümkünse paylaşılan modül). `StreamingHistory_Audio_*`, `_Video_*`, `Playlist*`, `YourLibrary.json` işle; `identity.json` **işlenmez, dosya silinir**.
- [ ] **Adım 3:** 1000'erli batch insert `play_events`; her batch sonrası `export_jobs` (processed/matched/skipped/error) güncelle.
- [ ] **Adım 4:** Bitince `status=completed`, `completed_at`, mesajı `pgmq.delete`. Hata batch'inde `error_count++` + devam.
- [ ] **Adım 5:** `mcp__supabase__deploy_edge_function` ile deploy; manuel tetikleyerek fixture ZIP ile test et (`get_logs` ile doğrula).
- [ ] **Adım 6:** Commit: `feat: add process-export edge function`

### Görev 3.6 — İlerleme: Realtime + progress UI

**Files:** Create: `src/app/(dashboard)/settings/spotify-export.tsx`, `src/components/export/progress-ring.tsx`, `src/lib/export/use-export-progress.ts`

- [ ] **Adım 1:** `use-export-progress` hook — `export_jobs` satırına Supabase Realtime subscription (kendi job'u, RLS korumalı).
- [ ] **Adım 2:** Progress Ring (design.md §8): amber ring, %100'de yeşile geçiş (zirve anı). Drag&drop upload.
- [ ] **Adım 3:** Tamamlanma ekranı: "X şarkı · Y podcast · Z bulunamadı" (design.md tonu).
- [ ] **Adım 4:** Commit: `feat: add export upload UI with realtime progress ring`

### Görev 3.7 — Playlist & Library parser

**Files:** Modify: Edge Function (Görev 3.5) · Create: `src/lib/services/spotify/playlist-parser.ts` + test

- [ ] **Adım 1 (test):** `Playlist*.json` → `playlists` + `playlist_tracks`; `YourLibrary.json` → beğeniler metadata. Track'ler matcher'dan geçer.
- [ ] **Adım 2:** Implement + Edge Function'a bağla.
- [ ] **Adım 3:** Commit: `feat: parse playlists and library from export`

### ✅ Faz 3 Doğrulama Kapısı

- [ ] Gerçek Spotify export ZIP'i yüklenip işleniyor, `play_events` doluyor
- [ ] Progress ring realtime güncelleniyor, %100'de yeşile geçiyor
- [ ] **`ip_addr` hiçbir tabloda/log'da yok** (SQL ile doğrula: `play_events`'te böyle kolon yok + parser testi yeşil)
- [ ] Duplicate (`ts`+`uri`) kayıtlar atlanıyor
- [ ] podcast/audiobook doğru sınıflandırılıyor
- [ ] Eşleşmeyen event'ler `track_id=null` + raw ile korunuyor (silinmiyor)
- [ ] Bir batch hatası tüm işi çökertmiyor (error_count artıyor, iş devam)
- [ ] Upload route uzun iş yapmıyor (sadece kuyruğa alıyor — Vercel timeout riski yok)
- [ ] `mcp__supabase__get_advisors` (security) temiz

---
---

# FAZ 4 — Analytics Engine, Recap & Music Identity (/taste)

**Amaç:** Dinleme istatistikleri (recap) + müzikal kimlik analizi (taste). Sorgular <2sn.

**Mimari Kararlar:**
- Tüm hesaplama **server-side** (analytics mantığı reverse-engineering hedefi → client'a gitmez).
- Ağır sorgular için **materialized view** `daily_listening_stats` (düz Postgres; TimescaleDB değil).
- `incognito_mode=true` event'ler analytics'ten **filtrelenir**.
- Chart: Recharts (lightweight); renkler design.md token'ları + platform renkleri.
- **Recap vs Taste ayrımı (sitemap v2):** Recap "ne kadar dinledin" (nicelik, period'lu). Taste "müzikal olarak kimsin" (örüntü, tür dağılımı, sadakat, dönemsel değişim). Ayrı sayfa, ayrı soru — engine fonksiyonları paylaşılır ama UI ve sorular farklı.
- **Tür verisi notu:** Spotify Extended endpoint'leri kapalı (CLAUDE.md). Tür dağılımı `tracks.genres` alanından beslenir; boşsa "tür verisi henüz yok" graceful durumu gösterilir (uydurma veri yok).

### Görev 4.1 — Materialized view + refresh

**Files:** Create: `supabase/migrations/0003_analytics_views.sql`

- [ ] **Adım 1:** `daily_listening_stats` MV: user/gün/content_type bazında toplam ms, count; `WHERE incognito_mode = false`. İndeksli.
- [ ] **Adım 2:** pg_cron ile günlük `REFRESH MATERIALIZED VIEW CONCURRENTLY`.
- [ ] **Adım 3:** Uygula + doğrula.
- [ ] **Adım 4:** Commit: `feat: add daily_listening_stats materialized view`

### Görev 4.2 — Analytics engine (saf SQL fonksiyonları)

**Files:** Create: `src/lib/analytics/engine.ts` · Test: `engine.test.ts` (seed verili)

- [ ] **Adım 1 (test):** Seed `play_events` ile: `getTopTracks`, `getTopArtists`, `getTotalListeningTime`, `getHourlyPattern`, `getWeekdayPattern`, `getMostSkippedTracks`, `getObsessionTracks` (10+), `getPlatformBreakdown`. Hepsi `incognito` hariç tutar; `period` (week/month/year/alltime) destekler.
- [ ] **Adım 2:** Fail ettir.
- [ ] **Adım 3:** Implement (parametreli sorgular; SQL injection'a kapalı — Supabase RPC veya `.rpc`/filtreli query).
- [ ] **Adım 4:** Testler geçsin; her sorgu seed'de <2sn.
- [ ] **Adım 5:** Commit: `feat: add server-side analytics engine`

### Görev 4.3 — Analytics API endpoints

**Files:** Create: `src/app/api/analytics/{recap,top-tracks,top-artists,listening-pattern}/route.ts`

- [ ] **Adım 1:** Her route: `requireAuth`, Zod query validation (`period`), engine çağrısı, JSON dön. RLS + user_id filtresi.
- [ ] **Adım 2:** Test: auth'suz 401; geçerli istek doğru shape.
- [ ] **Adım 3:** Commit: `feat: add analytics API routes`

### Görev 4.4 — Recap sayfası + chart bileşenleri

**Files:** Modify: `src/app/(dashboard)/recap/page.tsx` · Create: `src/components/charts/{bar-chart,donut-chart}.tsx`, `src/components/recap/{period-selector,stat-block,top-list}.tsx`

- [ ] **Adım 1:** Period selector (design.md §9): aktif = amber pill/underline.
- [ ] **Adım 2:** Hero stat (text-5xl bold, **amber değil**); Top 5 şarkı/sanatçı (asimetrik 2 kolon); saatlik bar chart (en yüksek bar amber); platform donut (platform renkleri); obsession kartları.
- [ ] **Adım 3:** Server component'te veri çek (RSC); chart'lar client island.
- [ ] **Adım 4:** Boş veri durumu: export yükle daveti (empty state).
- [ ] **Adım 5:** Commit: `feat: build recap page with charts`

### Görev 4.5 — Music Identity engine (/taste verisi)

**Files:** Create: `src/lib/analytics/identity.ts` · Test: `identity.test.ts` (seed verili)

- [ ] **Adım 1 (test):** Seed `play_events` ile:
  - `getListeningChronotype()` → sabah/akşam örüntüsü (saatlik dağılımdan dominant pencere)
  - `getGenreDistribution()` → `tracks.genres`'ten tür dağılımı; genres boşsa `{available:false}` (uydurma yok)
  - `getLoyalArtists()` → yıllar boyu süreklilik (ilk-son dinleme aralığı + tekrar) ile "en sadık sanatçılar"
  - `getEraShift()` → dönemsel değişim (örn. 2021 ağırlık türü vs 2023) — yıl bazlı tür/sanatçı kayması
  - `getPlatformPreference()` → platform tercih dağılımı
  Hepsi `incognito` hariç.
- [ ] **Adım 2:** Fail ettir.
- [ ] **Adım 3:** Implement (Görev 4.2 engine'ini yeniden kullan; yeni türetmeler server-side). Yetersiz veri durumunda her fonksiyon graceful `{available:false}` döner.
- [ ] **Adım 4:** Testler geçsin; her sorgu <2sn.
- [ ] **Adım 5:** Commit: `feat: add music identity analytics engine`

### Görev 4.6 — /taste sayfası + API

**Files:** Create: `src/app/api/analytics/taste/route.ts` · Modify: `src/app/(dashboard)/taste/page.tsx` · Create: `src/components/taste/{chronotype-panel,genre-map,loyalty-list,era-shift-chart}.tsx`

- [ ] **Adım 1:** `/api/analytics/taste` route — `requireAuth`, Zod, identity engine çağrısı, JSON.
- [ ] **Adım 2:** Sayfa (design-rules §2 anti-grid/asimetrik, design.md token'ları):
  - Chronotype paneli ("Sen bir gece dinleyicisisin" tarzı insani cümle — design.md ton)
  - Tür haritası (genre distribution; veri yoksa empty-state daveti)
  - Sadık sanatçılar listesi (yıl aralığı ile)
  - Dönemsel değişim chart'ı (era shift — yıl ekseni)
- [ ] **Adım 3:** Recap'ten link ile erişim (sidebar şişmez). Boş veri → "Önce Spotify export'unu yükle" daveti.
- [ ] **Adım 4:** Tek amber vurgu kuralı korunur; hero cümle amber değil.
- [ ] **Adım 5:** Commit: `feat: build music identity (/taste) page`

### ✅ Faz 4 Doğrulama Kapısı

- [ ] Export'u olan kullanıcı recap görebiliyor, period seçimi çalışıyor
- [ ] `/taste` sayfası chronotype/tür/sadakat/dönemsel değişimi gösteriyor
- [ ] Tür verisi yoksa uydurma yok — graceful empty-state
- [ ] `incognito` event'ler sayılmıyor (test + manuel)
- [ ] Recap ve Taste farklı sorular soruyor (içerik denetimi)
- [ ] Sorgular <2sn (seed ile ölçüldü)
- [ ] Hero stat/cümle amber değil; sayfa başına amber kuralı korunuyor
- [ ] Analytics + identity mantığı client bundle'ında yok (sadece sonuç JSON'u)
- [ ] `npm run build && type-check && test` temiz

---
---

# FAZ 5 — Platform Bağlantıları (Apple Music & YT Music)

**Amaç:** Apple Music ve YT Music bağlanır; real-time veri gelir; her servis izole.

**Mimari Kararlar:**
- **Token'lar uygulama seviyesinde şifreli** (AES-256-GCM, key `SUPABASE_VAULT` veya env). DB'de plain text yasak.
- Apple: MusicKit JS (web) + ES256 JWT (server-side, private key client'a **asla**).
- YT Music: resmi API yok → `ytmusicapi` izole **Edge Function** veya ayrı küçük servis; **down olursa sistem çökmez** (health check + graceful).
- Her platform servisi bağımsız modül (`spotify`, `apple-music`, `yt-music`).

### Görev 5.1 — Token şifreleme katmanı

**Files:** Create: `src/lib/crypto/token-cipher.ts` · Test: `token-cipher.test.ts`

- [ ] **Adım 1 (test):** `encrypt`/`decrypt` round-trip; aynı plaintext farklı IV → farklı ciphertext; yanlış key → hata.
- [ ] **Adım 2:** Fail ettir.
- [ ] **Adım 3:** Node `crypto` AES-256-GCM implement; key env'den (`server-only`). Tüm platform token yazımları bundan geçer.
- [ ] **Adım 4:** Testler geçsin.
- [ ] **Adım 5:** Commit: `feat: add AES-256-GCM token cipher`

### Görev 5.2 — Apple JWT üretimi

**Files:** Create: `src/lib/services/apple-music/jwt.ts`, `src/app/api/apple-music/token/route.ts` · Test

- [ ] **Adım 1 (test):** ES256 imzalı JWT, `iss`=team, `kid`=key_id, 6 ay exp. Private key client'a sızmaz (route sadece developer token döner).
- [ ] **Adım 2:** Fail ettir → implement (`jose` veya `jsonwebtoken` ES256).
- [ ] **Adım 3:** Token route auth-korumalı.
- [ ] **Adım 4:** Commit: `feat: add Apple Music JWT developer token`

### Görev 5.3 — Apple Music servisi + sync

**Files:** Create: `src/lib/services/apple-music/index.ts`, `src/app/api/apple-music/connect/route.ts` + test

- [ ] **Adım 1:** `getLibrary`, `getRecentPlayed`, `searchCatalog`, `createPlaylist`. musicUserToken şifreli saklanır.
- [ ] **Adım 2:** Recent played → `play_events` normalize (source=`api_realtime`).
- [ ] **Adım 3:** Her çağrı try/catch + rate limit farkındalığı; hata izole.
- [ ] **Adım 4:** Commit: `feat: add Apple Music service and sync`

### Görev 5.4 — YT Music izole servis

**Files:** Create: `supabase/functions/ytmusic/index.ts` (veya `services/ytmusic/`), `src/lib/services/yt-music/index.ts` + test

- [ ] **Adım 1:** `ytmusicapi` wrapper'a HTTP istek atan client. **Health check**: servis down → `{available:false}` döner, exception fırlatmaz.
- [ ] **Adım 2:** `getPlaylists`, `getLibrary`, `searchSong`, `createPlaylist`. Down durumunda UI "YT Music geçici olarak kullanılamıyor" gösterir (sistem çalışır).
- [ ] **Adım 3:** Test: servis 503 verince client graceful döner, çağıran kod patlamaz.
- [ ] **Adım 4:** Commit: `feat: add isolated YT Music service with graceful degradation`

### Görev 5.5 — Settings: platform bağlantıları UI

**Files:** Modify: `src/app/(dashboard)/settings/page.tsx` · Create: `src/components/settings/platform-connection-card.tsx`

- [ ] **Adım 1:** design.md §8 connection badge: bağlı (platform rengi nokta + son sync), bağlı değil (muted + amber "Bağlan"). `design-components/subscription-plan-card.html` yapısı bağlantı kartı için (renk/font uyarlanmış).
- [ ] **Adım 2:** Bağlan/Kes aksiyonları; kesince token derhal temizlenir.
- [ ] **Adım 3:** Commit: `feat: add platform connections settings UI`

### Görev 5.6 — Token yenileme

**Files:** Create: `src/lib/services/token-refresh.ts` + test

- [ ] **Adım 1:** Her platform request'inde expiry kontrol; expire'a yakınsa refresh. Apple JWT 6 ay → otomatik yenileme.
- [ ] **Adım 2:** Test: expire yakınken refresh tetikleniyor.
- [ ] **Adım 3:** Commit: `feat: add token refresh middleware`

### ✅ Faz 5 Doğrulama Kapısı

- [ ] Apple Music bağlanıyor, library çekiliyor
- [ ] YT Music bağlanıyor (servis çalışıyorsa)
- [ ] **YT Music down olduğunda sistem çalışmaya devam ediyor** (izolasyon kanıtlandı)
- [ ] Token'lar DB'de **plain text değil** (SQL ile bak: şifreli blob)
- [ ] Apple private key client bundle'ında yok
- [ ] Bir servis hatası diğerlerini etkilemiyor
- [ ] `get_advisors` temiz

---
---

# FAZ 6 — Migration Engine & Library Sync

**Amaç:** Playlist'leri platformlar arası **bir kez taşıma** (migration) + işaretli playlist'leri her gece **3 platformda senkron tutma** (library sync). Playlist liste & detay sayfaları. Kısmi başarı + taşınamayan raporu.

**Mimari Kararlar:**
- Track matching: ISRC önce, sonra title+artist fuzzy (Faz 3 matcher yeniden kullanılır).
- Her migration bir `migration_jobs` kaydı; kısmi başarı kabul ("127/134").
- Migration ve sync mantığı server-side.
- **Migration ≠ Sync (sitemap v2):** Migration = tek seferlik kopya (kullanıcı tetikler). Sync = sürekli güncel tutma (gece cron, otomatik).
- **Library Sync mimarisi (yeni karar):** `sync_rules` tablosu işaretli playlist'leri tutar. **pg_cron her gece 02:00** `nightly-sync` Edge Function'ını tetikler. Edge Function her aktif kural için **platform diff** hesaplar (kaynak playlist vs hedef platformlar) ve **sadece değişen** track'leri yazar (full rewrite değil — verimli + rate-limit dostu). Conflict politikası kural bazında (`source_wins` / `union` / `manual`).
- **Sync toggle yeri (sitemap v2):** Settings'te DEĞİL — **playlist detay sayfasında** (`/playlists/[id]`) bir switch: "Bu playlist'i tüm platformlarda senkronize et."

### Görev 6.1 — Migration job tablosu

**Files:** Create: `supabase/migrations/0004_migration_jobs.sql`

- [ ] **Adım 1:** `migration_jobs` (user_id, source, target, playlist_id, status, matched, total, unmatched JSONB) + RLS.
- [ ] **Adım 2:** Uygula + doğrula.
- [ ] **Adım 3:** Commit: `feat: add migration_jobs table`

### Görev 6.2 — Migration engine

**Files:** Create: `src/lib/migration/engine.ts` + test

- [ ] **Adım 1 (test):** `migratePlaylist(playlistId, source, target)`: ISRC→title/artist fuzzy; `createOnTarget`; kısmi başarı; unmatched listesi.
- [ ] **Adım 2:** Fail ettir → implement (Faz 5 platform `createPlaylist` çağrılır; Faz 3 matcher kullanılır).
- [ ] **Adım 3:** Testler geçsin.
- [ ] **Adım 4:** Commit: `feat: add migration engine`

### Görev 6.3 — Migration API + UI

**Files:** Create: `src/app/api/migrate/route.ts`, `src/app/api/migrate/[jobId]/route.ts` · Modify: `migrate/page.tsx` · Create: `src/components/migrate/{platform-picker,playlist-list,migration-card}.tsx`

- [ ] **Adım 1:** POST başlat (Zod), GET durum sorgula (Realtime/polling).
- [ ] **Adım 2:** UI (design.md §8/§9): source→target picker, checkbox'lı playlist listesi, "Seçilenleri Taşı" (amber, seçim yoksa disabled), migration card progress (amber→yeşil), sonuç "127/134 taşındı — 7 bulunamadı" (bulunamayan = secondary text, hata değil).
- [ ] **Adım 3:** Unmatched raporu + manuel alternatif arama.
- [ ] **Adım 4:** Commit: `feat: add migration API and UI`

### Görev 6.4 — Playlist liste sayfası

**Files:** Modify: `src/app/(dashboard)/playlists/page.tsx` · Create: `src/components/playlists/{playlist-grid,playlist-card}.tsx`, `src/app/api/playlists/route.ts`

- [ ] **Adım 1:** `/api/playlists` — `requireAuth`, kullanıcının `playlists` kayıtları (RLS). Platform badge + track sayısı.
- [ ] **Adım 2:** Liste/grid (design.md track row + card). Boş → "Henüz playlist yok, export yükle veya platform bağla" daveti.
- [ ] **Adım 3:** Her kart → `/playlists/[id]` detaya link.
- [ ] **Adım 4:** Commit: `feat: add playlists list page`

### Görev 6.5 — sync_rules tablosu

**Files:** Create: `supabase/migrations/0005_sync_rules.sql`

- [ ] **Adım 1:** `sync_rules` (id, user_id, playlist_id, target_platforms TEXT[], conflict_policy CHECK in `source_wins`/`union`/`manual`, enabled BOOLEAN, last_synced_at, created_at) + RLS (kullanıcı kendi kuralları).
- [ ] **Adım 2:** `sync_runs` (id, rule_id, status, added, removed, errors, ran_at) — sync geçmişi/log. RLS.
- [ ] **Adım 3:** Uygula + doğrula.
- [ ] **Adım 4:** Commit: `feat: add sync_rules and sync_runs tables`

### Görev 6.6 — Playlist detay + sync toggle

**Files:** Create: `src/app/(dashboard)/playlists/[id]/page.tsx`, `src/components/playlists/{track-table,sync-toggle}.tsx`, `src/app/api/playlists/[id]/sync-rule/route.ts`

- [ ] **Adım 1:** Detay: playlist meta + track tablosu (design.md track row; sıra no sadece gerçek sıra).
- [ ] **Adım 2 (test):** `sync-rule` route — POST toggle açar (`sync_rules` upsert, hedef = bağlı platformlar), DELETE kapatır. `requireAuth` + RLS.
- [ ] **Adım 3:** Sync toggle switch (`design-components/on-off-button.css` — renk/font uyarlanmış, hız korunmuş): "Bu playlist'i tüm platformlarda senkronize et." Açıkken "Son sync: ..." gösterir.
- [ ] **Adım 4:** Conflict politikası seçimi (varsayılan `source_wins`).
- [ ] **Adım 5:** Commit: `feat: add playlist detail page with sync toggle`

### Görev 6.7 — Library Sync engine + gece cron

**Files:** Create: `src/lib/sync/diff.ts` + test, `supabase/functions/nightly-sync/index.ts`, `supabase/migrations/0006_nightly_sync_cron.sql`

- [ ] **Adım 1 (test):** `computePlaylistDiff(source, target)` → `{toAdd, toRemove}` ISRC bazlı; aynıysa boş diff (no-op). Conflict politikası uygulanır.
- [ ] **Adım 2:** Fail ettir → implement (matcher yeniden kullanılır; sadece fark yazılır).
- [ ] **Adım 3:** `nightly-sync` Edge Function: aktif `sync_rules` üzerinde döner, diff hesaplar, hedef platformlara **sadece değişeni** yazar (Faz 5 servisleri), `sync_runs` log'lar, `last_synced_at` günceller. Servis down → o platform atlanır, diğerleri devam (izolasyon).
- [ ] **Adım 4:** pg_cron migration: **her gece 02:00** `nightly-sync` tetikle.
- [ ] **Adım 5:** Deploy + manuel tetikle, `get_logs` ile diff'in doğru çalıştığını doğrula (değişiklik yoksa no-op).
- [ ] **Adım 6:** Commit: `feat: add nightly library sync with diff engine`

### ✅ Faz 6 Doğrulama Kapısı

- [ ] Spotify→Apple Music playlist taşıma çalışıyor
- [ ] Apple Music→YT Music taşıma çalışıyor
- [ ] ISRC eşleşmesi title+artist'ten önce deneniyor (test)
- [ ] Kısmi başarı doğru gösteriliyor; taşınamayanlar listeleniyor
- [ ] Playlist liste + detay sayfaları çalışıyor
- [ ] Playlist detayında sync toggle açılıp kapanıyor; `sync_rules` güncelleniyor
- [ ] Gece sync **sadece değişeni** yazıyor (no-op test: fark yoksa yazma yok)
- [ ] Bir platform down olunca sync diğerlerinde devam ediyor (izolasyon)
- [ ] Migration + sync mantığı client'ta yok
- [ ] `build && type-check && test` temiz

---
---

# FAZ 7 — Auto-Playlist Engine & /settings/automations

**Amaç:** Kullanıcı hiçbir şey yapmadan, **her ayın 1'i** sistem "Nisan 2025 — Top 50" gibi bir playlist oluşturup seçili platformlara ekler. Tüm otomasyon ayarları (auto-playlist + sync kuralları) `/settings/automations`'ta yönetilir.

**Mimari Kararlar:**
- Faz 4 analytics + Faz 6 migration/createOnTarget'a bağlı.
- **Auto-playlist scheduler (yeni karar):** **pg_cron her ayın 1'i 01:00** `auto-playlist-generator` Edge Function'ını tetikler. (Sync 02:00, auto-playlist 01:00 — çakışmaz.) O aya ait top tracks çekilir, isim formatı **şimdilik sabit** `"<Ay> <Yıl> — Top <N>"` (örn. "Nisan 2025 — Top 50"), seçili platformlara push edilir.
- **`/settings/automations` iki bölüm (sitemap v2):**
  1. **Monthly Top 50 kuralı:** açık/kapalı · şarkı sayısı (20/50/100) · hedef platformlar · isim formatı (şimdilik sabit, UI'da "yakında özelleştirilebilir" notu).
  2. **Sync kuralları yönetimi:** Faz 6'da playlist detayında açılan `sync_rules`'un merkezi listesi — hangi playlist sync ediliyor, sıklık (şimdilik gece sabit), conflict politikası düzenleme.
- Diğer kural tipleri (morning_routine, nostalgia, most_skipped) **engine'de hazır** ama ilk sürümde UI'da sadece Monthly Top 50 açık; gerisi "yakında".

### Görev 7.1 — Rule engine

**Files:** Create: `src/lib/analytics/playlist-rules.ts` + test

- [ ] **Adım 1 (test):** Her kural doğru track setini üretir: `top_month`, `top_year`, `morning_routine` (saat 6-9), `nostalgia` (belirli yıl), `most_skipped` (ironi), `obsession` (10+). incognito hariç. `top_month` N parametresi (20/50/100).
- [ ] **Adım 2:** Fail ettir → implement (Faz 4 engine'i yeniden kullan).
- [ ] **Adım 3:** Commit: `feat: add auto-playlist rule engine`

### Görev 7.2 — Tablo + aylık scheduler

**Files:** Create: `supabase/migrations/0007_auto_playlists.sql`, `supabase/functions/auto-playlist-generator/index.ts`

- [ ] **Adım 1:** `auto_playlist_rules` (id, user_id, rule_type, track_count, target_platforms TEXT[], name_format, enabled, last_run_at) + RLS. `auto_playlist_runs` (id, rule_id, generated_playlist_id, status, ran_at) + RLS.
- [ ] **Adım 2:** Edge Function: aktif kurallar üzerinde dön, rule engine ile track seç, isim formatla ("Nisan 2025 — Top 50"), Rosso playlist oluştur + seçili platformlara `createOnTarget` (Faz 6). Sonuç `auto_playlist_runs`'a log. Platform down → atla, diğerleri devam.
- [ ] **Adım 3:** pg_cron migration: **her ayın 1'i 01:00** tetikle.
- [ ] **Adım 4:** Deploy + manuel tetikle, log ile playlist üretimini doğrula.
- [ ] **Adım 5:** Commit: `feat: add monthly auto-playlist scheduler edge function`

### Görev 7.3 — /settings/automations sayfası

**Files:** Modify: `src/app/(dashboard)/settings/automations/page.tsx` · Create: `src/components/automations/{monthly-playlist-rule,sync-rules-list}.tsx`, `src/app/api/automations/playlist-rule/route.ts`

- [ ] **Adım 1:** `playlist-rule` route — `requireAuth`, Zod; auto_playlist_rules upsert/toggle.
- [ ] **Adım 2:** Monthly Top 50 kartı: aç/kapa toggle, şarkı sayısı seçimi (20/50/100 segment), hedef platform checkbox'ları, isim formatı (disabled + "yakında özelleştirilebilir" notu — design.md ton).
- [ ] **Adım 3:** Sync kuralları listesi: Faz 6 `sync_rules` kayıtlarını listele, conflict politikası düzenle, kuralı kapat. (Açma playlist detayından; burası merkezi yönetim.)
- [ ] **Adım 4:** Geçmiş: son üretilen playlist'ler (`auto_playlist_runs`) + son sync'ler (`sync_runs`).
- [ ] **Adım 5:** Commit: `feat: add settings/automations page`

### Görev 7.4 — Settings ana sayfa: 4 alt bölüm

**Files:** Modify: `src/app/(dashboard)/settings/page.tsx` · Create: `src/app/(dashboard)/settings/{export,account,privacy}/page.tsx` veya sekme yapısı

- [ ] **Adım 1:** Settings 4 bölüm (sitemap v2): **Platforms** (Faz 5 bağlantı kartları), **Export** (Faz 3 ZIP upload UI), **Account** (profil, şifre, hesap silme → Faz 8), **Privacy** (incognito açıklaması, veri politikası linki, "verilerimi indir/sil"). `/settings/automations` ayrı rota (link ile).
- [ ] **Adım 2:** Sekme/alt-nav; her bölüm kendi içeriğini gösterir.
- [ ] **Adım 3:** Commit: `feat: organize settings into Platforms/Export/Account/Privacy`

### ✅ Faz 7 Doğrulama Kapısı

- [ ] Aylık kural açıkken cron playlist üretiyor ("Nisan 2025 — Top 50" formatı doğru)
- [ ] Üretilen playlist seçili platformlara ekleniyor
- [ ] `/settings/automations`'tan Monthly Top 50 açılıp ayarlanıyor (sayı/platform)
- [ ] Sync kuralları merkezi listede görünüp düzenlenebiliyor
- [ ] Auto-playlist (01:00) ve sync (02:00) cron'ları çakışmıyor
- [ ] Settings 4 bölüme ayrılmış (Platforms/Export/Account/Privacy)
- [ ] Bir platform down olunca üretim diğerlerinde devam ediyor
- [ ] Kural/otomasyon mantığı client'ta yok
- [ ] `build && type-check && test` temiz

---
---

# FAZ 8 — Production Hazırlığı, Güvenlik & Anti-Reverse-Engineering

**Amaç:** Güvenli, hızlı, izlenebilir, dengeli korunaklı production.

**Mimari Kararlar (Koruma = dengeli: sunucu-taraflı mantık ana hat + makul frontend sertleştirme):**
- Gerçek koruma server-side'dadır. Frontend obfuscation caydırıcıdır, tek savunma değildir.

### Görev 8.1 — Sunucu-taraflı güvenlik (ana hat)

**Files:** Modify: tüm API route'lar · Create: `src/lib/security/{rate-limit,validate}.ts` + test

- [ ] **Adım 1:** Rate limiting middleware: login brute-force (IP+email bazlı, hafıza/Postgres sayaç), Spotify 429 Retry-After, YouTube quota tracker, Apple per-user limit.
- [ ] **Adım 2:** Tüm route'larda Zod input validation (yoksa ekle) — eksiksiz tarama.
- [ ] **Adım 3:** **Service role key client bundle testi:** build çıktısında `SUPABASE_SERVICE_ROLE_KEY` / Apple private key **aranır, bulunmamalı** (otomatik test).
- [ ] **Adım 4:** Commit: `feat: add server-side rate limiting and input validation`

### Görev 8.2 — Frontend sertleştirme (makul katman)

**Files:** Modify: `next.config.ts`

- [ ] **Adım 1:** Production'da `productionBrowserSourceMaps: false`; build'de `console.*` temizliği (compiler `removeConsole`).
- [ ] **Adım 2:** `next.config.ts` headers: CSP, HSTS, X-Frame-Options=DENY, X-Content-Type-Options=nosniff, Referrer-Policy.
- [ ] **Adım 3:** Hassas client mantığı yok denetimi (analytics/matching server'da — Faz 4/6 garantisi).
- [ ] **Adım 4:** Commit: `feat: add security headers and frontend hardening`

### Görev 8.3 — Hata izleme + structured logging

**Files:** Create: `src/lib/observability/logger.ts` · Modify: route'lar

- [ ] **Adım 1:** Structured logger; **`ip_addr` ve token'lar log'lanmaz** (redaction).
- [ ] **Adım 2:** Sentry (opsiyonel, env varsa) + redaction kuralı (PII maskeleme).
- [ ] **Adım 3:** Commit: `feat: add structured logging with PII redaction`

### Görev 8.4 — GDPR/KVKK uyumluluk

**Files:** Create: `src/app/api/account/delete/route.ts`, `src/app/(legal)/privacy/page.tsx` + test

- [ ] **Adım 1 (test):** Kullanıcı silme → cascade tüm verisi gidiyor (play_events, playlists, connections, storage). Doğrulama sorgusu boş dönüyor.
- [ ] **Adım 2:** Hesap silme route (auth + onay). `ip_addr` hiçbir tabloda yok — otomatik denetim sorgusu.
- [ ] **Adım 3:** Privacy policy sayfası.
- [ ] **Adım 4:** Commit: `feat: add GDPR account deletion and privacy policy`

### Görev 8.5 — Performans + caching + CI

**Files:** Create: `.github/workflows/ci.yml` · Modify: route'lar

- [ ] **Adım 1:** Next.js fetch cache + Supabase query cache stratejisi (recap sonuçları kısa TTL).
- [ ] **Adım 2:** CI: `lint + type-check + test + build` her PR'da. Hata varsa merge bloklu.
- [ ] **Adım 3:** Startup env validation (Görev 0.5 `serverEnv`) production'da fail-fast.
- [ ] **Adım 4:** Commit: `ci: add GitHub Actions pipeline`

### Görev 8.6 — E2E doğrulama (Playwright)

**Files:** Create: `e2e/{auth,export,recap,migrate}.spec.ts`

- [ ] **Adım 1:** Playwright kur; kritik akışlar: kayıt→giriş, export upload→progress, recap görüntüleme, migration.
- [ ] **Adım 2:** CI'a bağla (ayrı job).
- [ ] **Adım 3:** Commit: `test: add Playwright E2E for critical flows`

### ✅ Faz 8 Doğrulama Kapısı

- [ ] Login brute-force rate limit çalışıyor
- [ ] **Build çıktısında service role key / Apple private key YOK** (otomatik test yeşil)
- [ ] Production'da source map kapalı, console temiz
- [ ] Güvenlik header'ları yanıtlarda mevcut (curl ile doğrula)
- [ ] Kullanıcı silme → tüm veri cascade siliniyor (test)
- [ ] **`ip_addr` hiçbir tabloda/log'da yok** (final denetim sorgusu)
- [ ] CI pipeline her PR'da yeşil
- [ ] Playwright E2E geçiyor
- [ ] `mcp__supabase__get_advisors` (security + performance) temiz
- [ ] Lighthouse: performance ≥ 90, a11y ≥ 95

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

| design-components dosyası | Kullanım yeri | Faz |
|---|---|---|
| `sign-in-page.css`, `login-button.css` | Login/Register formları | 1 |
| `input-1.css`, `input-2.css` | Input bileşeni | 2 |
| `light-dark-mode-toggle.css`, `animated-checkbox.css` | Theme toggle, checkbox | 2 |
| `on-off-button.css` | Theme toggle (2) · **playlist sync toggle (6)** · automations toggle (7) | 2/6/7 |
| `navbar.css`, `hamburger-menu-expander-button.css` | Sidebar / mobil nav · marketing nav | 2/2.5 |
| `profile-avatar-page.css` | User profil (sidebar alt) | 2 |
| `404-screen.css` | not-found sayfası | 2 |
| `error-massage-card.html` | Error boundary / toast | 2 |
| `data-loading-screen-like-matrix.css`, `cassette-retro-loading-screen.css` | Skeleton / yükleme | 2/3 |
| `subscription-plan-card.html` | **Pricing kartları (2.5)** · platform connection kartı (5) | 2.5/5 |
| `save-button.css`, `download-button.css`, `delete-button.css`, `copy-button.css` | İlgili aksiyon butonları | 2-7 |
| `like-button.css` | Beğeni / favori | 4 |
| `image-card-hover-effect.css` | Album art / track row / playlist kartı hover | 4/6 |
| `credit-card*.css`, `payment-screen.css`, `unlock-pro-button.css` | İleride (premium/ödeme) | sonra |
| `acceptcookies.html` | Cookie banner (landing) | 2.5/8 |
| `colour-picker.css`, `animated-sphere.css`, `night-moon-background.css` | **Kullanılmaz** — design.md "amber tek accent" + "3D/dekoratif animasyon yasağı" ile çelişir | — |

---

*Rosso Master Production Plan — 2026-06-16*
*Anayasa: `docs/design-rules.md` · Uygulama: `docs/design.md` · Bağlam: `CLAUDE.md`, `docs/architecture.md`*
