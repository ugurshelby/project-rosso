# Rosso — Teknik Referans

> **Kitle:** Agent ve geliştiriciler.
> **Otorite:** Bu dosya projenin stack, mimari, API yüzeyi, veri modeli ve
> teknik kısıtlarını belgeler.
>
> **Güncellenme kuralı:** Yeni bir platform entegrasyonu, kalıcı API endpoint,
> DB tablosu veya stack değişikliği yapıldığında ilgili bölüm güncellenir.
> Detay otoriteleri değişmez — bu dosya özetler, onlar tanımlar.
>
> **Detay otoriteleri:**
> Tasarım → `docs/design.md` · Worker → `docs/engineering/export-system.md` ·
> Sosyal mimari → `docs/vision/rosso-social-media.md` ·
> Platform kısıtları → `docs/platform-dev-docs/`

---

## 1. Teknoloji Yığını (Stack)

### Frontend (web)

| Katman | Teknoloji | Not |
|--------|-----------|-----|
| Framework | **Next.js 16** (App Router) | React 19, port `3847` |
| Stil | **Tailwind CSS v4** + **CSS Modules** | Hibrit; token'lar `globals.css` |
| Animasyon | **motion** (Framer Motion v12) | Spring spec: `stiffness:380, damping:34` |
| Grafik | **recharts** | Recap / taste data-viz |
| 3D (seçili) | **three** + **@react-three/fiber** | Profil / dekoratif kullanım |
| UI ikon | **lucide-react** | |
| Styled (legacy) | **styled-components** | Registry ile SSR |
| Fontlar | Geist, **Archivo** (display), **Hanken Grotesk** (body), Geist/JetBrains Mono | `layout.tsx` |
| Doğrulama | **zod** v4 | API input |
| Test | **Vitest** + Testing Library | `npm run test` |
| E2E | **Playwright** | `npm run e2e` |

### Backend (uygulama sunucusu)

| Katman | Teknoloji |
|--------|-----------|
| API | Next.js Route Handlers (`src/app/api/`) |
| Auth | **Supabase Auth** (SSR: `@supabase/ssr`) |
| DB | **Supabase Postgres** + RLS |
| Kuyruk | **pgmq** (export / metadata işleri) |
| Şifreleme | `jose` — platform token cipher |
| Cron | Supabase `pg_cron` migration'ları |

### Worker (ağır iş)

| Katman | Teknoloji |
|--------|-----------|
| Runtime | **Python 3.11+** |
| HTTP | **FastAPI** + **uvicorn** |
| DB client | **supabase** Python SDK |
| Streaming JSON | **ijson** (büyük Spotify export) |
| HTTP client | **httpx** (connection pool, retry) |
| Deploy | **Railway** — Root `/worker`, Dockerfile |
| Test | **pytest** |

### Altyapı & CI

| Servis | Rol |
|--------|-----|
| **Vercel** | Next.js frontend deploy |
| **Railway** | Python worker 7/24, `GET /health` |
| **Supabase** | Postgres, Auth, Storage, Realtime |
| **GitHub Actions** | lint · type-check · test · build · pytest · e2e (`master` branch) |

---

## 2. Mimari Genel Bakış

```
┌─────────────────────────────────────────────────────────────┐
│  Kullanıcı (tarayıcı)                                        │
│  Next.js App Router — marketing / auth / dashboard          │
└───────────────┬─────────────────────────────┬───────────────┘
                │                             │
        Route Handlers                  Supabase Realtime
        (src/app/api/*)                 (export progress UI)
                │                             │
                ▼                             ▼
┌───────────────────────────┐   ┌─────────────────────────────┐
│  Supabase Postgres + RLS   │◄──│  Python Worker (Railway)    │
│  pgmq kuyrukları           │   │  ZIP parse · match · enrich │
│  cron jobs                 │   │  sync · auto-playlist       │
└───────────────────────────┘   └──────────────┬──────────────┘
                                               │
                    ┌──────────────────────────┼──────────────────┐
                    ▼                          ▼                  ▼
              Spotify API              YouTube Data API      Apple Music API
              (OAuth + export)         (ytmusicapi)          (MusicKit JWT)
                    │                          │                  │
                    └──────── Deezer · MusicBrainz · Last.fm (genre enrichment)
```

### Frontend route grupları

| Grup | Yollar | Amaç |
|------|--------|------|
| **Marketing** | `/`, `/pricing`, `/blog`, `/privacy` | Landing, fiyatlandırma, blog |
| **Auth** | `/login`, `/register`, `/forgot-password`, `/update-password` | Supabase Auth |
| **Dashboard** | `/dashboard`, `/recap`, `/taste`, `/profile`, `/playlists`, `/migrate`, `/settings/*` | Giriş sonrası ürün |

### API yüzeyi

| Alan | Endpoint örnekleri |
|------|-------------------|
| Auth | `/api/auth/callback`, `/api/auth/logout`, `/api/auth/login-guard` |
| Export | `/api/export/upload`, `/api/export/delete` |
| Analytics | `/api/analytics/recap`, `/api/analytics/taste`, `/api/analytics/top-*`, `/api/analytics/listening-pattern` |
| Platform | `/api/spotify/connect`, `/api/spotify/callback`, `/api/spotify/refresh`, `/api/yt-music/connect`, `/api/yt-music/callback`, `/api/yt-music/refresh`, `/api/apple-music/connect`, `/api/apple-music/token` |
| Token | `/api/auth/token-status` |
| Playlists | `/api/playlists`, `/api/playlists/[id]`, `/api/playlists/[id]/sync-rule` |
| Migrate | `/api/migrate`, `/api/migrate/job/[jobId]` |
| Profil | `/api/profile/[userId]` |
| Ayarlar | `/api/settings/preferences`, `/api/account/delete` |
| Otomasyon | `/api/automations/playlist-rule` |

---

## 3. Mevcut Özellikler

### Veri & analitik

- **Spotify Extended Streaming History** ZIP yükleme ve işleme (pgmq + worker).
- **Play events** saklama: `music` / `podcast` / `audiobook` / `unknown` sınıflandırması.
- **Recap** — dönemsel dinleme özeti, top artist/track, saatlik dağılım grafikleri.
- **Taste** — tür dağılımı ve dinleme profili (enrichment tamamlanınca tam güç).
- **Profil** — Living Avatar (genre→palet), dinleme imzası, streak, yoğunluk kartları.
- **Dashboard** — hızlı başlangıç, stat bar, bento aksiyon grid.

### Platform & kütüphane

- **OAuth bağlantıları:** Spotify, YouTube Music (tam); Apple Music (kısmi — kurulum ertelenebilir).
- **Token yönetimi:** `platform-auth.ts` — `getAppOrigin()`, `oauthCookieOptions()`, refresh helpers.
- **Kütüphane migrasyonu** — platformlar arası playlist/track taşıma UI + job takibi.
- **Playlist yönetimi** — liste, detay, sync toggle, sync kuralları.
- **Otomasyonlar** — aylık auto-playlist kuralları (`/settings/automations`).
- **Spotify export** ayarları — dönem seçimi, geçmiş, silme.

### UX & kişiselleştirme

- **3 renk paleti** — V1 Amber Dark (varsayılan), V2 Green Butter, V3 Cherry Cola.
- **Glassmorphism nav** — landing pill nav + collapsible dashboard sidebar.
- **Skeleton shimmer**, stagger reveal, reduced-motion desteği.
- **Marketing landing** — hero reveal, asimetrik bento feature grid.

### Worker yetenekleri

- ZIP stream parse, dedup, fingerprint filtreleri.
- **İçerik-tabanlı ZIP tespiti** (`zip_detect.py`): dosya adı sinyal + içerik kanıtı,
  güven skoru ≥3; adı değiştirilmiş ZIP'ler de doğru tanınır.
- Track matching: ISRC → fuzzy (`pg_trgm`).
- **ISRC backfill (cursor'lı):** `enrichment_checkpoints` global cursor'undan devam eder,
  hep baştan çekmez; bulunamayan track `isrc_lookup_failed_at` ile işaretlenir.
- **Genre enrichment:** Deezer → MusicBrainz → Last.fm fallback zinciri. ISRC'den
  **bağımsız** ayrı `enrich_genres` mesajıyla tetiklenir (Spotify kotası bitse de çalışır).
- Spotify lookup / batch enrichment (kotaya duyarlı; açık `quota_hit` sinyali, 404 ≠ kota).
- Nightly sync, auto-playlist generation, stale job guard, recovery idempotency
  (`recovery_queued_at`, 30 dk pencere).
- Yapılandırılmış logging (`system_logs`).

---

## 4. Platformlar & Dış API'ler

### Müzik platformları

| Platform | Entegrasyon | Kısıtlar & notlar |
|----------|-------------|-------------------|
| **Spotify** | OAuth, Extended Streaming History ZIP, playlist API | **Development Mode:** ~5 test kullanıcısı; Audio Features / Recommendations yeni uygulamalara kapalı (Kas 2024+). Genre track seviyesinde yok — enrichment dış kaynak. `localhost` redirect yasak — `127.0.0.1` kullan. |
| **YouTube Music** | `ytmusicapi` (Python worker), OAuth | Resmi YT Music API yok. YouTube Data API **10.000 unit/gün** kota. `prompt: 'consent'` zorunlu (refresh_token). |
| **Apple Music** | MusicKit JS + JWT Developer Token | Append-only (silme API yok). JWT max 6 ay. Aktif abonelik şart. Kurulum ertelenebilir. |

### Genre enrichment (üç katman)

| Sıra | API | Rol |
|------|-----|-----|
| 1 | **Deezer** `api.deezer.com` | Birincil — ISRC lookup, API key yok, ~10 req/s |
| 2 | **MusicBrainz** | Fallback — MBID + genre/tag, 1 req/s |
| 3 | **Last.fm** | Kültürel tag — artist+title ile, ~%93 coverage |

> **Deezer iki çağrı zorunlu:** `GET /track/isrc:{isrc}` yanıtı `album.id` içerir ama
> `album.genres` içermez. Genre almak için `GET /album/{album_id}` ikinci çağrısı gerekir.
> Tek çağrıyla genre her zaman boş döner.

Sonuç `enrichment_cache` tablosunda önbelleklenir.

### Track matching önceliği

1. ISRC (yüksek güven)
2. Title + artist fuzzy (`pg_trgm`, ±3 sn süre toleransı)
3. Unmatched → `track_id = null`, raw alanlar saklanır

### Görsel / metadata kuralları

`docs/research/platform-images-research.md`:
- Cover art URL'leri platform API'den; **kalıcı DB depolama yasak** (geçici cache).
- Görseller kırpılamaz, overlay eklenemez; kaynak atıf + deep link zorunlu.

---

## 5. Renk Sistemi

**Kanonik kaynak:** `src/app/globals.css` · Seçim: `src/components/theme/palette-provider.tsx`

Üç uygulama paleti; `html` class: `palette-v1` | `palette-v2` | `palette-v3`

| Palet | Ad | Zemin | Vurgu | Metin |
|-------|-----|-------|-------|-------|
| **V1** (varsayılan) | Amber Dark | `#0A0A0A` | `#F59E0B` amber | `#FAFAF8` |
| **V2** | Green Butter | `#013e37` | `#ffefb3` butter | `#ffefb3` / sage tonları |
| **V3** | Cherry Cola | `#1A0008` | `#FAF0E6` vanilla | `#FAF0E6` / rose tonları |

**Platform renkleri** (yalnızca rozet/chart): Spotify `#1DB954` · Apple `#FC3C44` · YouTube Music `#FF0000`

**Semantik:** success `#10B981` · error `#EF4444` · info `#3B82F6`

**Living Avatar:** Dominant genre → 15 palet mapping (`GENRE_PALETTES`); sphere animasyon hızları tasarım kimliği (yavaşlatılmaz).

---

## 6. Veri Modeli (Özet)

Kaynak: `supabase/migrations/0001_initial_schema.sql` ve sonraki migration'lar

| Tablo | Amaç |
|-------|------|
| `platform_connections` | OAuth token'ları (şifreli), export durumu |
| `tracks` | Normalize **global** katalog (user_id YOK): ISRC, platform ID'leri, `genres[]`, `isrc_lookup_failed_at` (kalıcı ISRC başarısız işareti) |
| `play_events` | Dinleme olayları; `content_type`, `skipped`, `ms_played` |
| `playlists` / `playlist_tracks` | Çok platformlu playlist mirror |
| `export_jobs` | ZIP işleme durumu; `export_type`, `recovery_queued_at` (recovery idempotency) |
| `migration_jobs` | Kütüphane taşıma işleri |
| `sync_rules` / `sync_runs` | Playlist senkron kuralları |
| `auto_playlist_rules` / `auto_playlist_runs` | Otomatik playlist |
| `user_preferences` | Kullanıcı ayarları |
| `system_logs` | Yapılandırılmış hata/olay logları |
| `enrichment_cache` | ISRC → genre önbellek |
| `enrichment_checkpoints` | **GLOBAL** ISRC/genre backfill cursor'u (PK `checkpoint_type`); worker restart'ta kaldığı yerden devam (0025) |

**Export filtreleri (worker):**
- `ms_played < 5000` → discard
- Aynı timestamp + URI → dedup
- `identity.json` → işlenir, kalıcı saklanmaz

---

## 7. Güvenlik & Uyumluluk

- **RLS** tüm kullanıcı tablolarında; `auth.uid()` wrap'li politikalar.
- **CSP / HSTS / X-Frame** güvenlik header'ları (Faz C doğrulandı).
- Client bundle secret-leak guard (CI: `bundle-secrets.test.ts`).
- Service role key ve Apple JWT private key yalnızca server-side; client'ta `anon` key.
- Spotify export'tan `ip_addr` gibi hassas alanlar DB'ye yazılmaz.
- **KVKK/GDPR:** Sosyal modül öncesi avukat danışmanlığı planlı.

---

## 8. Proje Yapısı

```
project-rosso/
├── src/                    # Next.js uygulaması
│   ├── app/                # App Router sayfaları + API route handlers
│   ├── components/         # UI, nav, profile, charts, theme
│   └── lib/                # Servisler, crypto, platform-auth helpers
├── worker/                 # Python FastAPI worker (Railway)
├── supabase/migrations/    # Postgres şema (tek kaynak)
├── design-components/      # Ham HTML/CSS referans bileşenleri
├── docs/
│   ├── README.md           # Docs haritası
│   ├── design.md           # Tasarım giriş
│   ├── design/             # Tasarım otoritesi
│   ├── vision/             # Kimlik, narratif, teknik referans
│   ├── specs/              # Teknik / ürün spec'leri
│   ├── engineering/        # Export, worker, pipeline
│   ├── platform-dev-docs/  # Platform kısıtları + spotify zip arşivi
│   ├── plans/active/       # Aktif geliştirme planı
│   ├── research/           # Araştırma notları
│   ├── audits/             # Tarihli denetimler
│   └── workflows/          # Agent plan/spec
├── local/project rules       # Agent operasyon kuralları
├── e2e/                    # Playwright testleri
└── logs/                   # Günlük geliştirme logları
```

### Hangi dosyaya ne zaman bakılır?

| Soru | Dosya |
|------|-------|
| Buton radius, motion, Bento kuralları? | `docs/design/rosso-design-system.md` |
| Stack, mimari, API, veri modeli? | `docs/vision/rosso-technical.md` (bu dosya) |
| Eşleşme skoru formülü, sosyal modül? | `docs/vision/rosso-social-media.md` |
| Worker Railway deploy / bilinen limitler? | `docs/engineering/export-system.md` |
| Sıradaki görevler, aktif adımlar? | `docs/plans/active/rosso-production-continuous-plan.md` |
| Spotify 5 kullanıcı limiti? | `docs/platform-dev-docs/spotify/critical-points.md` |
| Agent günlük log + plan kuralları? | `local/project rules` |
| Ürün kimliği, ilkeler, marka tonu? | `docs/vision/rosso-identity.md` |
| Vizyon, narratif, konumlandırma? | `docs/vision/rosso-narrative.md` |

---

## 9. Hızlı Komutlar

```bash
npm run dev          # http://localhost:3847 (veya 127.0.0.1:3847)
npm run build        # production build
npm run test         # Vitest
npm run e2e          # Playwright
npm run db:types     # Supabase → src/types/database.ts

cd worker && pytest  # Worker testleri
```
