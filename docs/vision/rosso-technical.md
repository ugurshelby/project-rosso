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
| Kuyruk | `export_jobs.status` DB poll (pgmq kaldırıldı 2026-06-30) |
| Şifreleme | `jose` — platform token cipher |

### Worker (ağır iş)

| Katman | Teknoloji |
|--------|-----------|
| Runtime | **Python 3.11+** |
| HTTP | **FastAPI** + **uvicorn** (yalnızca health endpoint) |
| DB client | **supabase** Python SDK |
| Streaming JSON | **ijson** (büyük Spotify export) |
| HTTP client | **httpx** (connection pool, retry) |
| Deploy | **Railway** — 3 servis: health-web + export-cron (2dk) + enrichment-cron (15dk) |
| Test | **pytest** (184 test) |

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
| **Admin** | `/admin`, `/admin/verify`, `/admin/users`, `/admin/users/[id]`, `/admin/jobs`, `/admin/system` | Ops & gözlemlenebilirlik (iki kapı: rol + PIN) |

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
| **Admin** | `/api/admin/verify` (POST), `/api/admin/jobs/[id]/retry` (POST), `/api/admin/cooldowns/[provider]` (DELETE) |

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
- **İçerik-tabanlı ZIP tespiti** (`zip_detect.py`): dosya adı sinyal + `message_*`
  anahtar kümesi içerik kanıtı; adı değiştirilmiş ZIP'ler de doğru tanınır.
- **Mixed ZIP desteği:** streaming + account/techlog yan-veri tek ZIP'te karışıksa
  her iki parser da çalışır.
- **Genre enrichment — Deezer + Last.fm** (Spotify terk edildi; Dev Mode 23 saatlik
  429 kotası vardı). `artist+title` ile search; `genre_normalize.py` ~20 kanonik tür.
  15 dk'da 50 track; kota duvarı yok. Key: `LAST_FM_API_KEY`.
- **Stale-job recovery:** export cron başında `processing` + 15 dk → `queued`.
- **Kota yönetimi DB-tabanlı:** 429 → `api_cooldowns.blocked_until = now() + min(Retry-After, 6h)`;
  sleep yok, sonraki cron cooldown'ı görür, API'ye dokunmaz.
- **İki katmanlı loglama:** Railway stdout (kısa, insan) + `pipeline_runs` tablosu (detaylı, sorgulanabilir).
- **Account/Technical Log parser'ları** (gerçek Spotify formatı): `message_item_uri`,
  `timestamp_utc`, `message_is_car_connected`, `message_playlist_title`, `message_daypart`,
  `message_title`, Inferences `Interest | Music |` prefix.
- Nightly sync, auto-playlist generation (tablo hazır; aktif kullanıcı gerektiriyor).

---

## 4. Platformlar & Dış API'ler

### Müzik platformları

| Platform | Entegrasyon | Kısıtlar & notlar |
|----------|-------------|-------------------|
| **Spotify** | OAuth, Extended Streaming History ZIP, playlist API | **Development Mode:** ~5 test kullanıcısı; Audio Features / Recommendations yeni uygulamalara kapalı (Kas 2024+). Genre track seviyesinde yok — enrichment dış kaynak. `localhost` redirect yasak — `127.0.0.1` kullan. |
| **YouTube Music** | `ytmusicapi` (Python worker), OAuth | Resmi YT Music API yok. YouTube Data API **10.000 unit/gün** kota. `prompt: 'consent'` zorunlu (refresh_token). |
| **Apple Music** | MusicKit JS + JWT Developer Token | Append-only (silme API yok). JWT max 6 ay. Aktif abonelik şart. Kurulum ertelenebilir. |

### Genre enrichment (iki katman — 2026-06-30 itibarıyla)

| Sıra | API | Rol |
|------|-----|-----|
| 1 | **Deezer** `api.deezer.com` | Birincil — artist+title search → album genre, API key yok |
| 2 | **Last.fm** | Fallback/TR tamamlama — track.getTopTags → artist fallback, ~%93 coverage |

> **Spotify genre terk edildi (2026-06-30):** Dev Mode kotası `Retry-After=83359s`
> (23 saat) — 11K track için işe yaramaz. MusicBrainz da kaldırıldı (ISRC gerektiriyor,
> elimizde ISRC yok; artist+title ile direkt Deezer+Last.fm daha hızlı).

> **Deezer iki çağrı:** `/search?q=artist:"X" track:"Y"` → `album.id` → `/album/{id}` → `genres.data`.
> Tek çağrıyla genre boş döner.

Sonuç `tracks.genres[]` kolonuna yazılır; `genre_normalize.py` ~20 kanonik türe indirgenir.

### Track matching önceliği

1. `spotify_id` eşleşmesi (INSERT → `tracks` tablosu export sırasında doldurulur)
2. Title + artist fuzzy (`pg_trgm`, ±3 sn süre toleransı)
3. Unmatched → `track_id = null`

### Görsel / metadata kuralları

`docs/research/platform-images-research.md`:
- Cover art URL'leri platform API'den; **kalıcı DB depolama yasak** (geçici cache).
- Görseller kırpılamaz, overlay eklenemez; kaynak atıf + deep link zorunlu.

---

## 5. Renk Sistemi

**Kanonik kaynak:** `src/app/globals.css` · Seçim: `src/components/theme/palette-provider.tsx`

Beş kullanıcı paleti (2026-06-30 itibarıyla); `html` class: `palette-v1` … `palette-v5`

| Palet | Ad | Zemin | Vurgu |
|-------|-----|-------|-------|
| **V2** (varsayılan) | Green Butter | `#013e37` | `#ffefb3` butter |
| **V1** | Amber Dark | `#0A0A0A` | `#F59E0B` amber |
| **V3** | Monochrome | `#0a0a0a` | `#e8e8e8` |
| **V4** | Sweet Cream | açık zemin | sıcak |
| **V5** | Frozen Mist | soğuk açık | mavi-gri |

**Admin paneli** kendi monokrom CSS değişkenlerini kullanır (`admin-theme.css`); palet sistemiyle çakışmaz.

**Platform renkleri** (yalnızca rozet/chart): Spotify `#1DB954` · Apple `#FC3C44` · YouTube Music `#FF0000`

**Semantik:** success `#10B981` · error `#EF4444` · info `#3B82F6`

**Living Avatar:** Dominant genre → 15 palet mapping (`GENRE_PALETTES`); sphere animasyon hızları tasarım kimliği (yavaşlatılmaz).

---

## 6. Veri Modeli (Özet)

Kaynak: `supabase/migrations/0001_initial_schema.sql` ve sonraki migration'lar

| Tablo | Amaç |
|-------|------|
| `platform_connections` | OAuth token'ları (şifreli), export durumu |
| `tracks` | Normalize **global** katalog (user_id YOK): `spotify_id`, `genres[]`, `artists`, `spotify_artist_ids` (dolduruluyor — genre artık buradan değil) |
| `play_events` | Dinleme olayları; `track_id NOT NULL`, `skipped`, `ms_played`. Yalnızca müzik. |
| `podcast_events` | Podcast dinlemeleri (play_events'ten ayrı) |
| `playlists` / `playlist_tracks` | Çok platformlu playlist mirror |
| `export_jobs` | ZIP işleme durumu; `export_type`, `genre_pending` (UI rozeti), stale recovery kodu export cron başında |
| `migration_jobs` | Kütüphane taşıma işleri |
| `sync_rules` / `sync_runs` | Playlist senkron kuralları |
| `auto_playlist_rules` / `auto_playlist_runs` | Otomatik playlist |
| `user_preferences` | Kullanıcı ayarları |
| `api_cooldowns` | Deezer/Last.fm kota durumu; `blocked_until`, sleep yoktur |
| `pipeline_runs` | Her cron çalıştırması = 1 satır JSONB (outcome, processed, error, details) |
| `liked_songs_events` | AddedToCollection / RemovedFromCollection |
| `playlist_track_events` | AddedToPlaylist / AddToPlaylist |
| `car_sessions` | CarDetectionEvent connect/disconnect çifti |
| `user_export_signals` | Wrapped2025, SoundCapsule, Inferences, DaylistGenerated, HomeSectionResponse |

**Export filtreleri (worker):**
- `ms_played < 5000` → discard
- Aynı timestamp + URI → dedup
- `identity.json` → hard-discard (içerik okunmaz)

**Not:** `enrichment_cache`, `enrichment_checkpoints` tabloları eski mimariye aitti — yeni cron-tabanlı sistemde kullanılmıyor. Genre enrichment artık `genres IS NULL` filtresiyle idempotent; cursor gerekmez.

---

## 7. AI Özellik Referansları (İleride)

> Henüz uygulanmadı. Mimari referans olarak tutuluyor.

### Spotify Campfire Agent — Eylem Taksonomisi

**Kaynak:** Spotify APK analizi, 2026-07-01.

Spotify'ın AI asistanı (kod adı "Campfire") şu eylem kategorilerini yönetiyor:
- **Profil:** taste profili analizi, top track'lere bakma, yakın geçmişe bakma
- **Playback:** müzik çalma, durdurma, sıradaki şarkıya geçme, tekrar modu
- **Library:** playlist oluşturma/yönetme, kuyruğa ekleme, klasör yönetimi
- **Social:** Jam oturumu başlatma/bitirme/yönetme, üye kontrolü
- **Discovery:** öneri bulma, albüm/sanatçı/şarkı detayı arama
- **Device:** cihaz listesi, ses seviyesi, bağlantı yönetimi

**Rosso için uygulama zamanı:** AI özet veya sohbet özelliği eklenecekse bu taksonomi
`system_prompt` bağlamı ve eylem sınıflandırması için referans alınabilir.
Özellikle "taste profili analizi" + "top track'lere bakma" Rosso'nun
recap/taste modülüyle doğrudan örtüşüyor.

**Bağlantılı:** `docs/vision/feature-ideas-backlog.md` — Zevk Profili Notları

---

## 8. Güvenlik & Uyumluluk

- **RLS** tüm kullanıcı tablolarında; `auth.uid()` wrap'li politikalar.
- **CSP / HSTS / X-Frame** güvenlik header'ları (Faz C doğrulandı).
- Client bundle secret-leak guard (CI: `bundle-secrets.test.ts`).
- Service role key ve Apple JWT private key yalnızca server-side; client'ta `anon` key.
- Spotify export'tan `ip_addr` gibi hassas alanlar DB'ye yazılmaz.
- **Admin paneli:** İki katmanlı kapı — Supabase `role=admin` metadata + 6 haneli PIN → HMAC-imzalı
  httpOnly cookie (8 saat TTL, SameSite=Strict). PIN ve session secret client'a sızmaz.
  `src/lib/admin/auth.ts` · Env: `ADMIN_PIN`, `ADMIN_SESSION_SECRET`.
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
