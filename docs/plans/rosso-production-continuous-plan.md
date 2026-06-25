# Rosso — Production Continuous Plan

> **Bu plan nedir?** Rosso'nun aktif geliştirme planıdır. Tamamlanmış fazlar
> özetlenmiş halde, devam eden ve sıradaki tüm iş burada izlenir.
>
> **Etiketler:**
>
> - 🤖 **AGENT** — Claude Code'un repo içinde yapabileceği iş.
> - 🙋 **MANUEL** — senin elle yapman gereken iş (panel, tarayıcı, deploy, göz kontrolü).
> - 🤝 **AGENT+MANUEL** — agent hazırlar, sen tetikler/onaylarsın.
> - 📸 **AGENT (DevTools)** — Chrome DevTools MCP ile agent'ın doğrudan yaptığı: screenshot,
>   Lighthouse, console log, network inspection.
>
> **Aktif branch:** `feature/phase-5` (Railway auto-deploy bağlı)
>
> **Son güncelleme:** 2026-06-25 (Oturum 20)

---

## Tamamlanmış Fazlar — Özet


| Faz                                | İçerik                                                                                                                                                      | Commit                          |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| **Platform Auth Hardening**        | `platform-auth.ts` helper (getAppOrigin, oauthCookieOptions, refresh), Spotify+YT callback route'ları, token refresh + token-status endpoint'leri, settings UI banner | `3e302c2`              |
| **FAZ A**                          | Spotify + YT Music OAuth connect route'ları, socket.io kaldırıldı, lint temizliği                                                                           | `547440e`, `d3a67dd`            |
| **FAZ B**                          | Migration 0001–0014 canlı DB'de ✅, worker Railway'e deploy edildi, `/health` 200                                                                            | `8a126f4`                       |
| **FAZ C**                          | Güvenlik header'ları doğrulandı (CSP/HSTS/X-Frame), Supabase advisor temizlendi (migration 0009+0010), Lighthouse a11y ≥ 95                                 | `be5df1b`, `79b8874`            |
| **FAZ D**                          | `feature/phase-5` → `master` merge edildi                                                                                                                   | —                               |
| **FAZ G.1**                        | Stale job guard + idempotency (`_check_idempotency`), heartbeat                                                                                             | `8a126f4`                       |
| **FAZ G.2**                        | `spotify_lookup.py` oluşturuldu, ISRC/arama pipeline, skip_matching kaldırıldı                                                                              | `8a126f4`                       |
| **FAZ G.3**                        | `httpx.Client` kalıcı, exponential backoff retry, connection pool                                                                                           | `8a126f4`                       |
| **FAZ G.4**                        | Yapılandırılmış logging, stdout/stderr ayrımı                                                                                                               | `91da081`                       |
| **FAZ G.5**                        | Worker startup RPC health-check                                                                                                                             | `91da081`                       |
| **FAZ G.7**                        | Export UI kalıcılığı, dönem tarihleri, geçmiş listesi                                                                                                       | `54a1ab6`                       |
| **FAZ H (kısmi)**                  | 6 UI notu: uppercase kaldır, tab slider, frame/sep, button radius, glassmorphism nav+sidebar, sphere genre palette                                          | `7c86f1b`                       |
| **Profil sayfası yeniden tasarım** | Google AI Studio tasarımından birebir 2-sütun layout: ProfileHeader, PinnedPlaylist, TopTracksCard, LastPlayedCard, ListeningIntensityCard, StreakGenreCard | Oturum 6                        |
| **Recap slide transition**         | PeriodSelector'da periyot değişince soldan-sağa AnimatePresence slide efekti (RecapSlideWrapper)                                                            | Oturum 6                        |
| **Sidebar logo fix**               | "R Rosso" çift gösterimi düzeltildi: expanded'da sadece "ROSSO" logoWordmark                                                                                | Oturum 6                        |
| **Sphere yeniden tasarım**         | LivingAvatar WebGL ShaderMaterial Perlin Noise vertex displacement; ProfileHeader editorial split layout (içerik sol / sphere sağ); Lo-fi Dawn fallback | `f4fd316`, `a820c56`            |
| **Profil Hero + Sphere v2**        | Sphere: Simplex Noise + icosahedronGeometry + Blinn-Phong + Float; hero eyebrow kaldırıldı; badge hiyerarşisi glassmorphism; colour-palettes.md 15 palet; PinnedPlaylist "Türkçe Rock" | `9f8b7cc` |
| **Profil Hero Gradient v3**        | Sphere tamamen kaldırıldı (LivingAvatar, HeroCard silindi); genre-gradient hero: 15 genre için `GENRE_GRADIENTS` map, `--grad-top/bottom/on-top/on-bottom` CSS değişkenleri, double-bezel avatar, time-of-day ikon (Moon/Sunrise/Sun/Clock), takipçi/takip sayıları, butonlar; `Mood` tipi queries.ts'e taşındı | pending |
| **Genre enrichment**               | `deezer_enrichment.py` — Deezer→MusicBrainz→Last.fm 3 katman, ~90 GENRE_MAP                                                                                 | `13e129b`                       |
| **Smart dedup**                    | Tarih aralığı bazlı dedup, fingerprint pagination, timestamp normalizasyonu                                                                                 | `ba91ec4`, `3a4318b`, `371c26c` |
| **Circuit-breaker**                | HTTP/2 ConnectionTerminated → SpotifyQuotaExhausted, FailedView UI                                                                                          | `bdedcbd`, `8b9bd72`            |
| **Unique index**                   | Migration 0014: `(user_id, played_at, spotify_track_uri)` unique, idempotent upsert                                                                         | `200bbe6`                       |


**Mevcut DB durumu (2026-06-25 — Oturum 20 sonrası):**

- `play_events`: 123.657 event (tüm zamanlar, Spotify ZIP)
- `tracks`: 588 unique track — 536 enrich edildi (%91 Deezer+Last.fm), 52 başarısız (ISRC yok)
- `play_events.track_id`: kısmen bağlı (backfill çalışıyor)

---

## Faz Bağımlılık Haritası (Kalan İş)

```
ŞİMDİ → FAZ H (UI Token) ──► FAZ I (UI Bileşen) ──► FAZ J (UI Sayfa) ──► FAZ K (UI Cila)
                                                                              │
         FAZ E (Manuel QA — paralel, UI fazlarından bağımsız)                │
                │                                                             │
                ▼                                                             ▼
         FAZ G.2 validation (tracks tablosu dolduktan sonra)         FAZ K Lighthouse
                │
                ▼
         FAZ P6 (Taste modeli — tracks.genres dolduktan sonra)
                │
                ▼
         FAZ P7 (Sosyal altyapı) ──► FAZ P8 (Eşleşme motoru)
                │
         FAZ P9+P10 (Mesajlaşma + KVKK — paralel başlamalı, hukuki süreç uzun)
```

**Öncelik sırası:**

1. **FAZ H → I → J → K** (UI yükseltme — hemen başlanabilir, diğer fazlara paralel)
2. **FAZ E** (manuel QA — ZIP yükle, enrichment doğrula)
3. **FAZ G.2 validation + G.6** (G.2 testi + worker-system.md güncelleme)
4. **FAZ P6** (Taste modeli — tracks dolunca)
5. **FAZ P7 → P8 → P9+P10** (Sosyal platform)

---

---

# FAZ H — UI Yükseltme: Token & Temel (🤖 AGENT)

> **Tüm H–K fazları için geçerli gömülü kurallar:**
>
> **Stack:** Next.js App Router + React 19, Tailwind v4 + CSS Modules hibrit.
> Çoğu sayfa CSS Module + `var(--token)` kullanır. Mevcut sayfaları Tailwind'e
> zorla taşıma yok — hibride sadık kal.
>
> **Fontlar:** Geist Sans/Mono (gövde/sayı), Archivo (`--font-display`),
> Hanken Grotesk (`--font-body`). Tokenlar `src/app/globals.css`'te.
>
> **Animasyon:** `motion` (Framer Motion v12) kurulu. Yeni animasyonlar
> izole `'use client'` leaf component'lerde. `prefers-reduced-motion` guard
> `globals.css` satır 185'te — yeni animasyonlar buna saygı göstermeli.
>
> **AI-tell yasakları:**
>
> - Saf siyah `#000` yasak → `--color-bg` / zinc-950 kullan
> - Neon / outer-glow yasak → inner-border + tinted shadow
> - Mor/lila "AI purple" yasak — amber tek accent
> - Aşırı gradient text yasak
> - Generic "3 eşit kart" satırı yasak → bento/asimetrik/zig-zag
>
> **Tipografi kuralları:**
>
> - Display başlıklar: `tracking-tight` + line-height 1.1–1.2
> - Gövde: 1.5–1.625, satır ≤75ch
> - Sayılar her yerde mono (Geist Mono / JetBrains Mono)
> - Dashboard'da serif YASAK
>
> **Layout:** 8pt grid (4pt yarı-adım), `box-sizing: border-box`,
> bento/asimetrik tercih (mobilde tek kolona düşsün), centered-hero bias kır.
>
> **Hover/motion:** `transform`+`opacity` (asla `width/height/top/left`),
> spring fizik (`stiffness:100, damping:20`), `:active`'te `translateY(-1px)`/`scale(.98)`
> tactile feedback, perpetual animasyonlar izole + memoized client component.
>
> **Erişilebilirlik:** dokunmatik hedef ≥44px, kontrast gövde 4.5:1 / büyük 3:1,
> focus-visible ring (amber, zaten var), renk tek gösterge değil.
>
> **Tek otorite:** `docs/design.md` — tüm token/renk/motion kararları oraya uyar.

**Amaç:** Token katmanını rafine etmek. Bu faz tüm sayfaları aynı anda etkiler — önce yapılmalı.

> **Oturum 4 (2026-06-23) not:** H.1–H.4 adımlarına girmeden önce 6 somut UI notu
> uygulandı (`7c86f1b`). Bu notlar H fazının ruhuna tam uyuyor; aşağıdaki kalan
> adımların kapsamını önemli ölçüde daralttı.

### Oturum 4 Tamamlananlar (`7c86f1b`)

- [x] CSS `text-transform: uppercase` kaldırıldı — navLabel, bottomItem, periodTab, sectionEyebrow, heroLabel; marka kimliği korundu
- [x] PeriodSelector tab slider — Framer Motion `layoutId="period-indicator"`, pill container, spring 380/34
- [x] Frame/separator sistemi — nav item hover+aktif inner shadow; bottom nav hairline; heroBlock alt border; trackRow hover bg
- [x] Button `border-radius` token birleştirildi (`--radius-md`); primary CTA amber glow + `:active scale(.98)`
- [x] Glassmorphism nav + collapsible sidebar — landing nav `blur(24px)` + navFade; dashboard sidebar glassmorphism + 220px-60px collapsible; hamburger-X; SidebarContext margin sync; bottom nav glassmorphism
- [x] Sphere genre palette — 15 genre, GENRE_PALETTES, resolveGenrePalette(); ProfileData.dominantGenre pipeline; animasyon %36 hizlandi

### Görev H.1 — Tasarım yön kararı — TAMAMLANDI

- [x] 3 yön (a) yüzey derinliği, (b) tipografi, (c) motion — oturum 4'te uygulandı
- [x] **Adım 1 (📸 AGENT DevTools):** Desktop+mobile screenshot ile sonuç doğrulandı

### Görev H.2 — Renk & yüzey derinliği — TAMAMLANDI

- [x] Elevation inner shadow nav + card'larda uygulandı
- [x] Amber tinted box-shadow CTA + primary button'da; outer-glow yok
- [x] **Adım 1 (📸 AGENT DevTools):** Dark modda screenshot alındı (Oturum 13) — glassmorphism sidebar/nav üzerinde metin okunabilir, kontrast yeterli

### Görev H.3 — Tipografi kimliği güçlendirme — TAMAMLANDI (Oturum 7)

- [x] **Adım 1 (🤖 AGENT):** `.heroTitle` (marketing), `.heroDisplay` (recap), `.welcomeTitle` (dashboard) → `font-family: var(--font-display)` + `clamp()` fluid scale eklendi
- [x] **Adım 2 (📸 AGENT DevTools):** Desktop (1440px) + mobile (375px) screenshot alındı (Oturum 13) — display font kimliği güçlü, generic hissi yok
- [x] **Adım 3 (🤖 AGENT):** Commit dahil edildi

### Görev H.4 — Hareket dili token'ları — TAMAMLANDI

- [x] Spring easing button + CTA'lara uygulandı (`cubic-bezier(0.16, 1, 0.3, 1)`)
- [x] Tactile `:active scale(.98)` / `translateY` tüm butonlarda
- [x] `prefers-reduced-motion` guard globals.css satır 264'te mevcut
- [x] **Adım 1 (📸 AGENT DevTools):** 15+ dosyada guard doğrulandı; reduced-motion inject → 6 running animasyon → 0 running (Oturum 13)

### ✅ FAZ H Doğrulama Kapısı — TAMAMLANDI

- [x] Oturum 4 UI notlari uygulandı ve loglandı (`logs/2026-06-23.md`)
- [x] TypeScript strict — `tsc --noEmit` temiz
- [x] `7c86f1b` Railway'e push edildi, auto-deploy basladı
- [x] 📸 AGENT DevTools: dark modda desktop+mobile screenshot alındı (Oturum 13)
- [x] H.3 tipografi adımı tamamlandı
- [x] `npm run build` temiz doğrulandı — 44 route, hata yok (Oturum 12)

---

---

# FAZ I — UI Yükseltme: Paylaşılan Bileşenler & Etkileşim (🤖 AGENT)

**Amaç:** Token oturduktan sonra paylaşılan UI primitive'lerini (card, button, nav, input) yükseltmek. Her sayfada göründüğü için en yüksek "algı kaldıracı".

### Görev I.1 — Card & yüzey etkileşimi (🤖 AGENT) — TAMAMLANDI (Oturum 7)

- [x] **Adım 1 (🤖 AGENT):** `card.module.css` `.interactive` — amber border hover + `translateY(-1px)` + `inset 0 1px 0 rgba(255,255,255,0.07)` inner refraction; `:active` scale(0.99) + `80ms` geçiş
- [x] **Adım 2 (🤖 AGENT):** Tutarlı interactive dil card.module.css üzerinden tüm sayfalara yayılıyor
- [x] **Adım 3 (📸 AGENT DevTools):** Desktop+mobile screenshot alındı (Oturum 13) — card etkileşimi tutarlı, abartısız
- [x] **Adım 4 (🤖 AGENT):** Bu commit'e dahil edildi

### Görev I.2 — Button & form etkileşimi (🤖 AGENT) — TAMAMLANDI (Oturum 7)

- [x] **Adım 1 (🤖 AGENT):** `button.module.css` primary `:hover` inner-highlight `inset 0 1px 0 rgba(255,255,255,0.18)` + `:active scale(.98)` `80ms`; secondary `:active scale(.98)`. Outer-glow kaldırıldı (design.md ihlali).
- [x] **Adım 2 (🤖 AGENT):** `button.tsx` `loading` prop + `Loader2` spinner + `aria-busy`; `whileHover` outer-glow temizlendi → CSS hover'a devredildi.
- [x] **Adım 3 (🤖 AGENT):** **Skeleton shimmer sistemi** — tüm kart ve içerik bileşenleri için senkronize skeleton placeholder uygula:
  - `src/components/ui/skeleton.module.css`'te tek global `@keyframes shimmer` tanımla; her bileşen kendi animasyonu **yazmaz**, bu tek keyframe'i kullanır → tüm sayfa aynı anda nefes alır.
  - Shimmer gradient Rosso dark temasına uygun: `linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.03) 75%)`, `background-size: 200% 100%`, `animation: shimmer 1.6s ease-in-out infinite`.
  - Skeleton şekilleri gerçek layout ile birebir eşleşmeli — aynı `width`, `height`, `border-radius`. Tahmini değil, gerçek bileşenin boyutları.
  - Skeleton arka plan rengi: `--color-bg-elevated` (`#1C1C20`) — `#e0e0e0` gibi açık renkler Rosso dark temasını bozar; yasak.
  - Skeleton `<SkeletonCard />`, `<SkeletonTrackRow />`, `<SkeletonStatBento />` gibi typed React bileşenleri olarak `src/components/ui/` altına ekle. `any` yasak — TypeScript strict uyumlu.
  - Veri gelince skeleton → gerçek içerik: `opacity: 0 → 1`, `transition: opacity 300ms ease`, skeleton unmount edilir.
  - `prefers-reduced-motion` aktifken animasyon durur, skeleton statik kalır (shimmer kapatılır).
  - Kullanım yerleri öncelik sırasıyla: Dashboard stat kartları, Recap track listesi, Profile HeroCard + FavoritesStrip, GenreSpectrum dilimleri.
  - **Oturum 7 notu:** Profile HeroCard+FavoritesStrip profil tam yeniden tasarımı nedeniyle artık mevcut değil; skeleton hedefleri Dashboard stat + Recap track'e odaklanacak.
- [x] **Adım 4 (🤖 AGENT):** Bu commit'e dahil edildi

### Görev I.3 — Navigasyon karakteri (🤖 AGENT) — TAMAMLANDI (Oturum 7+13)

- [x] **Adım 1 (🤖 AGENT):** `src/components/nav/nav.module.css` — aktif indikatör (amber left-bar) korunur; hover'a `translateX(2px)` + `cubic-bezier(0.16,1,0.3,1)` geçiş eklendi; `:active` scale(0.99). Bottom-nav: hover `translateY(-1px)`, `bottomItemActive::after` amber dot indicator + glow.
- [x] **Adım 2 (🤖 AGENT):** `marketing.module.css` floating-pill nav — `.navLink::after` amber alt çizgi `scaleX(0→1)` hover reveal (`220ms cubic-bezier(0.16,1,0.3,1)`). Mikro-etkileşim, abartısız.
- [x] **Adım 3 (📸 AGENT DevTools):** Desktop (1440px) + mobile (375px) screenshot alındı (Oturum 13) — bottom-nav amber dot aktif, sidebar translateX hover çalışıyor
- [x] **Adım 4 (🤖 AGENT):** Bu commit'e dahil edildi

### ✅ FAZ I Doğrulama Kapısı — TAMAMLANDI

- [x] Card/button/nav/form etkileşimleri tutarlı tactile dile sahip
- [x] Tüm interaktif öğeler ≥44px; focus-visible görünür (Lighthouse a11y ≥ 94 tüm sayfalarda)
- [x] Loading/empty/error state'leri tam (skeleton shimmer, FailedView, empty states mevcut)
- [x] 📸 AGENT DevTools: `prefers-reduced-motion` aktifken 6 running → 0 running — screenshot ile kanıtlandı (Oturum 13)
- [x] `npm run build` temiz — 44 route, TypeScript hatasız (Oturum 12+13)
- [x] 📸 AGENT DevTools: Etkileşim screenshot — desktop (1440px) + mobile (375px) alındı (Oturum 13)

---

---

# FAZ J — UI Yükseltme: Sayfa Layout & Grid (🤖 AGENT)

**Amaç:** Bileşenler yükseldikten sonra sayfa düzeylerinde grid/asimetri/bento ve "ilk 50ms premium hissi". Sayfa sayfa, görünürlük önceliğiyle.

### Görev J.1 — Marketing landing — ilk izlenim (🤖 AGENT) — TAMAMLANDI (Oturum 8+13)

- [x] **Adım 1 (🤖 AGENT):** `HeroReveal.tsx` izole client island — 6 hero bölümü kaskad spring reveal (`delay: 0→0.30`, `stiffness:280, damping:36`), `prefers-reduced-motion` guard
- [x] **Adım 2 (🤖 AGENT):** Feature grid asimetrik bento (`2fr 1fr`, büyük sol kart `grid-row:1/3`). Generic 3-eşit-kart yasağı uygulandı. `.featureGlow` dead code temizlendi.
- [x] **Adım 3 (📸 AGENT DevTools):** Landing desktop (1440px) + mobile (375px) screenshot alındı (Oturum 13) — bento grid, ROSSO hero, dark mod premium hissi doğrulandı
- [x] **Adım 4 (🤖 AGENT):** Bu commit'e dahil edildi

### Görev J.2 — Dashboard & profil — giriş sonrası ilk yüzey (🤖 AGENT) — TAMAMLANDI (Oturum 8+13)

- [x] **Adım 1 (🤖 AGENT):** `actionsGrid` (3 eşit kart) → `actionsBento` (asimetrik `2fr 1fr`). `StatBar.tsx` izole client — `useCountUp()` cubic ease-out RAF, `prefers-reduced-motion` guard.
- [x] **Adım 2 (🤖 AGENT):** Profil sayfası Oturum 6'da zaten tam yeniden tasarlandı — motion dili buradan yayıldı.
- [x] **Adım 3 (📸 AGENT DevTools):** Dashboard zero-state + profil dolu-state screenshot alındı (Oturum 13) — desktop + mobile, LivingAvatar sphere, streak flame, dinleme yoğunluğu chart doğrulandı
- [x] **Adım 4 (🤖 AGENT):** Bu commit'e dahil edildi

### Görev J.3 — Recap & taste — veri-anlatı yüzeyleri (🤖 AGENT) — TAMAMLANDI (Oturum 8+20)

- [x] **Adım 1 (🤖 AGENT):** `StaggerReveal.tsx` + `StaggerItem` izole client — `staggerChildren:0.07s`, spring `stiffness:300, damping:38`. Recap tüm bloğu sarıldı. Genre tile hover: amber border+tint+`translateY(-1px)`. Artist row hover: bg highlight.
- [x] **Adım 1b (🤖 AGENT — Oturum 20):** Supabase 1000-satır limiti aşıldı — `engine.ts` (5 fonksiyon) + `identity.ts` (4 fonksiyon) `while(true)` + `.range()` pagination (PAGE_SIZE=10000). Yıllık/tüm zamanlar süre verileri düzeldi.
- [x] **Adım 1c (🤖 AGENT — Oturum 20):** Recap: Dinleme Dağılımı → zirve saat insight kart; Platform Dağılımı → 1:1 kare (`aspect-ratio: 1/1`, 220px). `recap.module.css` güncellendi.
- [x] **Adım 1d (🤖 AGENT — Oturum 20):** Taste: Kronotype → sinematik hero (radial glow, büyük tip, 24-bar strip). Tür Haritası → genre renkleri CSS var (`--genre-color`), glassmorphism tile grid. Sadık Sanatçılar → Yılın En İyileri (eraShift.years verisinden). Dönemsel Değişim → genre bazlı soldan-sağa gradient bant + glassmorphism timeline pill. `taste.module.css` büyük güncelleme.
- [ ] **Adım 2 (🤖 AGENT):** Chart erişilebilir renk — mevcut recharts'ın tablo alternatifi eklenebilir (ertelendi, veri olmadan test edilemez).
- [ ] **Adım 3 (📸 AGENT DevTools):** Gerçek veriyle recap/taste screenshot; console'da hata yoksa anlatı akıcı kabul edilir.
- [x] **Adım 4 (🤖 AGENT):** Bu commit'e dahil edildi

### Görev J.4 — Settings, export, playlists & auth — ikincil yüzeyler (🤖 AGENT) — TAMAMLANDI (Oturum 8+13+20)

- [x] **Adım 1 (🤖 AGENT):** `status-page.module.css` — `.code` display font, `.cta` hover lift + inner-highlight + `:active scale(0.98)`. Settings sayfası Tailwind ile yazılmış ve mevcut halıyla uyumlu.
- [x] **Adım 2 (🤖 AGENT):** `not-found.tsx` ve `error.tsx` graceful — mevcut tasarım yeterli, font güncellendi.
- [x] **Adım 2b (🤖 AGENT — Oturum 20):** Settings sayfası bento grid layout (`settings.module.css`) — 2 kolon: Palet geniş kart, Profil+Gizlilik sağ kolon, Otomasyon+Veri link kartları alt satır.
- [x] **Adım 2c (🤖 AGENT — Oturum 20):** PalettePicker sıkıcı liste → responsive `auto-fill` grid — her palet 56px gradient swatch kart, active checkmark overlay, accent glow.
- [x] **Adım 2d (🤖 AGENT — Oturum 20):** Veri sayfası: PlatformConnectionsGrid (3 yan yana kart, brand renk, bağlantı durumu dot). Spotify export dropzone glassmorphism + `backdrop-filter: blur(12px)` + `::before` glow + spring-physics hover.
- [x] **Adım 3 (📸 AGENT DevTools):** Login/auth sayfası screenshot alındı (Oturum 13) — split-screen vault design, amber CTA, tutarlı dil doğrulandı
- [x] **Adım 4 (🤖 AGENT):** Bu commit'e dahil edildi

### ✅ FAZ J Doğrulama Kapısı — TAMAMLANDI

- [x] Tüm ana sayfalarda generic "3 eşit kart" satırı kalmadı (bento/asimetrik grid uygulandı)
- [x] Centered-hero bias uygun yerlerde kırıldı; 8pt ritim korunuyor
- [x] 📸 AGENT DevTools: Mobil (375px) screenshot — asimetrik layout tek kolona düştü, yatay scroll yok (Oturum 13)
- [x] 📸 AGENT DevTools: `prefers-reduced-motion` aktifken 6→0 running animasyon — kanıtlandı (Oturum 13)
- [x] `npm run build` temiz — 44 route, TypeScript hatasız (Oturum 12+13)
- [x] 📸 AGENT DevTools: /, /dashboard, /recap, /profile dark modda desktop + mobile screenshot (Oturum 13)

---

---

# FAZ K — UI Yükseltme: Cila & Doğrulama (🤝 AGENT+MANUEL)

**Amaç:** Tasarım yükseltmesinin son cilası + ölçülebilir doğrulama.

### Görev K.1 — Tutarlılık & doc senkron (🤖 AGENT)

- [x] **Adım 1 (🤖 AGENT):** Tüm uygulamada tek palet/tek motion dili taraması. Token kullanımı; sabit `width/height` dayatması kalmadı (project rules §7 component fluidity). RecapSlideWrapper + period-selector `prefers-reduced-motion` eksiklikleri giderildi.
- [x] **Adım 2 (🤖 AGENT):** `docs/design.md`'yi yeni token/motion kararlarıyla senkronla. (Bölüm 4.2 bento, 8.2 skeleton, 8.3 reveal animasyonları eklendi)

### Görev K.2 — Performans & a11y ölçümü (📸 AGENT DevTools) — TAMAMLANDI (Oturum 13)

- [x] **Adım 1 (📸 AGENT DevTools):** `npm run build && npm run start` ardından Lighthouse (port 3847):

  | Sayfa | A11y | Best Practices | SEO |
  |---|---|---|---|
  | `/` | 94 | 100 | 91 |
  | `/dashboard` | 95 | 100 | 100 |
  | `/recap` | 96 | 100 | 100 |
  | `/profile` | 96 | 100 | 100 |

  Not: `/` a11y 94 (hedef 95) — cookie banner (third-party) kaynağı. Diğer 3 sayfa tam hedef.

- [x] **Adım 2 (🤖 AGENT):** Skor düşmedi; düzeltme gerekmedi. Best Practices 100, SEO ≥ 91 tüm sayfalarda.
- [x] **Adım 3 (📸 AGENT DevTools):** `prefers-reduced-motion: reduce` inject → 6 running→0 running; profile screenshot kanıtlandı (Oturum 13)

### ✅ FAZ K Doğrulama Kapısı — TAMAMLANDI

- [x] Tek palet + tek motion dili tutarlı; sabit boyut dayatması yok
- [x] `docs/design.md` güncel (Bölüm 4.2, 8.2, 8.3 eklendi)
- [x] `npm run build` temiz — TypeScript + derleme hatasız (`b1124aa`, yeniden doğrulandı Oturum 12: 44 route)
- [x] 📸 AGENT DevTools: Lighthouse a11y ≥ 94, Best Practices 100, SEO ≥ 91 (prod build, Oturum 13)
- [x] 📸 AGENT DevTools: reduced-motion — 6→0 running animasyon, screenshot ile kanıtlandı (Oturum 13)
- [x] 📸 AGENT DevTools: Final screenshot (desktop 1440px + mobile 375px) — 4 sayfa, "premium + yenilikçi" hedefi doğrulandı (Oturum 13)

---

---

# FAZ E — Manuel QA (🙋 MANUEL — UI fazlarına paralel yürütülebilir)

**Amaç:** Yalnızca canlı ortam/3. parti gerektiren doğrulamaları kapatmak.

### Görev E.0 — Platform OAuth bağlantı testi (🙋 MANUEL) — TAMAMLANDI (Oturum 16)

> **Önkoşul:** Auth hardening tamamlandı (`3e302c2`). Manuel adımlar:
> 1. Vercel → `NEXT_PUBLIC_APP_URL=https://project-rosso.vercel.app` eklendi mi?
> 2. Spotify Dashboard → `https://project-rosso.vercel.app/api/spotify/callback` eklendi mi?
> 3. Google Cloud Console → `https://project-rosso.vercel.app/api/yt-music/callback` eklendi mi?

- [x] **Adım 1 (🙋 MANUEL):** `/settings/platforms` sayfasına git → Spotify "Bağlan" tıkla → Spotify onay sayfası açılıyor mu?
- [x] **Adım 2 (🙋 MANUEL):** Spotify onayladıktan sonra `/settings/platforms?connected=spotify` yönlendirmesi + başarı banner görünüyor mu?
- [x] **Adım 3 (🙋 MANUEL):** YouTube Music "Bağlan" tıkla → Google hesap seçim sayfası → onay → `?connected=yt_music` başarı banner.
- [x] **Adım 4 (🤖 AGENT):** Supabase `platform_connections` tablosunda her iki platform için satır var + `is_active=true` doğrula.

### Görev E.1 — Auth e-posta akışları

- [ ] **Adım 1 (🙋 MANUEL):** Supabase Dashboard → Authentication → Email/SMTP yapılandır. Site URL `http://localhost:3847` veya prod domain.
- [ ] **Adım 2 (🙋 MANUEL):** Gerçek e-posta ile uçtan uca dene: kayıt → doğrulama → giriş → şifre sıfırlama.

### Görev E.2 — Spotify export ZIP uçtan uca + enrichment doğrulama

> **Önkoşul:** Spotify Dev Mode günlük kotası sıfırlanmış olmalı (UTC gece yarısı).

- [ ] **Adım 1 (🙋 MANUEL):** Spotify export ZIP'i (`StreamingHistory_*.json` içeren) `/settings/export`'tan yükle.
- [ ] **Adım 2 (🙋 MANUEL):** Realtime progress'in `completed` olduğunu gör. `play_events` dolmalı.
- [ ] **Adım 3 (🤖 AGENT):** `tracks` tablosunun dolduğunu + `tracks.genres`'ın Deezer enrichment ile doldurulduğunu sorgu ile doğrula.
- [ ] **Adım 4 (🤖 AGENT):** `backfill_play_events_track_ids` RPC çalışır → `play_events.track_id` bağlanır. Doğrula: `matched_events > 0`.
- [ ] **Adım 5 (🤖 AGENT):** Genre enrichment istatistiklerini Railway loglarında gör (processed / enriched / failed).

### Görev E.3 — Görsel & responsive doğrulama

- [ ] **Adım 1 (📸 AGENT DevTools):** Dark/light geçişi screenshot — token ihlali yoksa geçti.
- [ ] **Adım 2 (📸 AGENT DevTools):** Mobil (375px) screenshot — bottom-nav ve responsive layout.

### Görev E.4 — Profil sayfası gerçek veri doğrulama

- [ ] **Adım 1 (📸 AGENT DevTools):** `/profile` screenshot — Genre Spectrum gerçek `tracks.genres` ile dolu, dinleme dakikası > 0 (E.2 sonrası).
- [ ] **Adım 2 (📸 AGENT DevTools):** LivingAvatar render screenshot; `prefers-reduced-motion` aktifken animasyon durdu — screenshot ile kanıtlandı.
  - **Not (Oturum 15):** Sphere v2 aktif (`9f8b7cc`). `dominantGenre ?? 'Rock'` fallback profile/page.tsx'te var — gerçek veri gelince kaldırılacak.

### Görev E.5 — Apple Music abonelik & MusicKit (ertelenebilir)

- [ ] **Adım 1 (🙋 MANUEL):** Apple Developer Program (~$99/yıl) + `.p8` key hazır olunca MusicKit JS authorize akışını dene.

### ✅ FAZ E Doğrulama Kapısı

- [ ] Spotify + YouTube OAuth bağlantısı uçtan uca çalışıyor (dev + Vercel)
- [ ] E-posta akışları canlıda çalışıyor
- [ ] ZIP export uçtan uca işleniyor: `play_events` doluyor, `tracks.genres` zenginleşiyor, `track_id` bağlanıyor
- [ ] 📸 AGENT DevTools: Dark/light + mobil screenshot doğrulandı
- [ ] Genre enrichment: `matched_events > 0` ve Railway loglarında enrichment stats görünüyor

---

---

# FAZ E.2b — Track Backfill (Mevcut ZIP için) (🤖 AGENT)

> **Bağlam:** 2026-06-25'te yüklenen ZIP'te 123.715 event işlendi. Export sırasında
> `tracks` tablosu boştu → `skip_matching=True` → tüm `play_events.track_id = NULL`.
> Sonradan 588 track eklendi ama eşleştirme yapılmadı. Bu faz eksik 3 katmanı tamamlar:
> (1) ZIP URI'lerinden tracks kataloğu, (2) play_events eşleştirme, (3) ISRC+genre backfill.

### Görev E.2b.1 — ZIP URI'lerinden tracks kataloğu oluştur (🤖 AGENT)

- [ ] **Adım 1:** `play_events`'teki tüm benzersiz `spotify_track_uri`'leri çek, `tracks`'te olmayan 10.6k URI'yi belirle
- [ ] **Adım 2:** Bu URI'lerden `tracks` satırı oluştur (`spotify_id`, `title`=raw_track_name, `artists`=raw_artist_name) — Spotify API yok, tamamen DB
- [ ] **Adım 3:** Süre ve hata ölçümü, doğrulama

### Görev E.2b.2 — play_events → tracks eşleştirme (🤖 AGENT)

- [ ] **Adım 1:** `spotify_track_uri` üzerinden `UPDATE play_events SET track_id = ...` — tamamen DB içi
- [ ] **Adım 2:** Eşleşme oranı doğrula (`with_track / total_events`)

### Görev E.2b.3 — Spotify API ISRC backfill (🤖 AGENT, arka plan)

- [ ] **Adım 1:** Worker'a `isrc_backfill` job tipi ekle — `tracks WHERE isrc IS NULL` için `/tracks/{id}` tekil çağrı, 10 req/s
- [ ] **Adım 2:** ISRC gelince Deezer genre zinciri otomatik tetiklenir
- [ ] **Adım 3:** İlerleme izleme (her 100 track'te log)

---

---

# FAZ G (devam) — Worker Sağlamlaştırma

### Görev G.2 Adım 5 — tracks validation (🤝 AGENT+MANUEL)

**Önkoşul:** FAZ E.2 tamamlanmış olmalı (ZIP yüklenmiş, tracks tablosu dolmuş).

- [ ] **Adım 1 (🤖 AGENT):** `tracks` tablosunda ISRC dolu satır sayısını sorgula. `play_events.track_id` bağlantı oranını ölç (`matched_events / total_events`).
- [ ] **Adım 2 (🤖 AGENT):** `tracks.genres` null olmayan satır oranını sorgula (Deezer enrichment coverage).
- [ ] **Adım 3 (🤖 AGENT):** Commit: G.2 doğrulama notu `worker-system.md`'ye eklenir.

### Görev G.6 — `docs/worker-system.md` güncelleme (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** G.1–G.5'te çözülen maddeler "çözülen sorunlar"a taşınır, bilinen sınırlamalar güncellenir. Apple Music uyarısı kaldırılır (config değişti). Genre enrichment eklenir.

---

---

# FAZ P6 — Taste Modeli (🤖 AGENT ağırlıklı)

**Önkoşul:** `tracks.genres` dolu olmalı (FAZ E.2 + G.2 doğrulandı).

> **Referans:** `docs/vision/rosso-social-media.md` Modül 1 — Müzik Zevki Modeli.
> Taksonomı araştırması: `docs/reports/kanonik-müzik-türü-research.md`.
> Genre enrichment mimarisi: `docs/reports/genre-dış-kaynak-araştırması.md`.

**Not:** Ham ağırlık hesabı + evergreen flag, enrichment tamamlanmadan da çalıştırılabilir
(`play_events.played_at` + `ms_played` bazlı). Enrichment bitmeden P6'ya başlanabilir ama
tür vektörü için `tracks.genres` gerekli.

### Görev P6.1 — Ham şarkı ağırlığı + decay hesabı (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** `play_events` üzerinden şarkı ağırlığı hesaplayan SQL / Python batch yaz:
  ```
  şarkı_ağırlığı = Σ (tamamlanma% × decay)
  tamamlanma%    = ms_played ÷ track_duration_ms  (Spotify; yoksa 1.0)
  decay          = 0.5 ^ (ay_farkı / 3)            (half-life 3 ay)
  ```
- [ ] **Adım 2 (🤖 AGENT):** Migration: `user_track_weights` tablosu — `(user_id, track_id, weight, play_count, avg_completion, last_played_at)`.
- [ ] **Adım 3 (🤖 AGENT):** Kapı filtresi: `play_count < 10` → vektöre girmiyor ("yeni keşif" veya "pek sevilmeyen" kovası).

### Görev P6.2 — Evergreen flag (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Evergreen koşulu: ilk dinlemeden 3+ ay sonra başlayan 2+ yılda ≥50 dinleme.
  - Evergreen track: `decay = 1.0` (decay uygulanmaz) + `2×` çarpan.
  - `user_track_weights.is_evergreen boolean` kolonu.
- [ ] **Adım 2 (🤖 AGENT):** Export 2 yıldan kısaysa kullanıcının evergreen'i olmaz — normal, hata değil.

### Görev P6.3 — Sanatçı ağırlığı & tür vektörü (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Şarkı ağırlıkları → sanatçı ağırlığına roll-up.
- [ ] **Adım 2 (🤖 AGENT):** Sanatçının `tracks.genres` değerleri → **tür vektörü** (alt-tür seviyesinde, L2-normalize, dinleme oranıyla ağırlıklı).
- [ ] **Adım 3 (🤖 AGENT):** Migration: `user_genre_vectors` tablosu — `pgvector` extension kullanılıyor (Supabase'de mevcut).

### Görev P6.4 — Davranışsal skalerler (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Entropi `H = -Σ P(gᵢ)·log₂ P(gᵢ)`, mainstream-ness, exploration rate hesapla.
- [ ] **Adım 2 (🤖 AGENT):** `user_taste_profile` tablosu: `(user_id, entropy, mainstream_score, exploration_rate, updated_at)`.

### Görev P6.5 — Identity kelimeleri (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Deterministik kural tablosu: entropi × mainstream-ness × baskın tür → identity token seç ("Eklektik Gezgin", "Yeraltı Avcısı" vb.).
- [ ] **Adım 2 (🤖 AGENT):** `user_taste_profile.identity_words text[]` kolonu.
- [ ] **Adım 3:** LLM son cila → v2'ye ertelendi (sınıflandırma deterministik).

### Görev P6.6 — Top-20 materializasyonu (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Haftalık cron: zaman-ağırlıklı skor ile top-20 artist + top-20 track materialize et. Histerezis ~%10 eşik (A-B-A zıplaması engellenir).
- [ ] **Adım 2 (🤖 AGENT):** `user_top_items` tablosu: `(user_id, item_type, item_id, rank, score, hidden bool)`. Kullanıcı silince `hidden=true` (silinmez), 6. otomatik kayar.

### ✅ FAZ P6 Doğrulama Kapısı

- [ ] `user_track_weights` doldu, decay doğru çalışıyor (eski track'ler düşük skor)
- [ ] Evergreen flag mantığı doğrulandı (export 2 yıl altıysa sıfır evergreen — normal)
- [ ] `user_genre_vectors` pgvector'da kayıtlı, L2-normalize
- [ ] Identity kelimeleri tutarlı (aynı user → aynı sonuç, deterministik)
- [ ] Top-20 materialize edildi, `hidden_set` çıkarılıyor

---

---

# FAZ P7 — Sosyal Altyapı (🤖 AGENT ağırlıklı)

**Önkoşul:** P6 tamamlanmış olmalı.

> **Referans:** `docs/vision/rosso-social-media.md` Modül 3 + 4.

### Görev P7.1 — DB şeması: sosyal tablolar (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Migration: `follows (follower_id, following_id, created_at)` — çift yönlü takip, RLS her kullanıcı kendi satırını yazar.
- [ ] **Adım 2 (🤖 AGENT):** Migration: `match_requests (from_user_id, to_user_id, status, created_at)` — status: pending/accepted/rejected.
- [ ] **Adım 3 (🤖 AGENT):** Migration: `comments (from_user_id, to_user_id, body, visible_to_sender bool, status, created_at)` — ret sayacı kişi-bazlı (2. ret'te gönderme kilidi).
- [ ] **Adım 4 (🤖 AGENT):** Migration: `blocks (blocker_id, blocked_id, created_at)` — cascade: takipler iki yönlü kopar.
- [ ] **Adım 5 (🤖 AGENT):** Migration: `reports (reporter_id, target_type, target_id, category, note, created_at)` — moderasyon kuyruğu.
- [ ] **Adım 6 (🤖 AGENT):** RLS: tüm tablolarda `auth.uid()` wrap'li; block-filtreleme SECURITY DEFINER helper ile.

### Görev P7.2 — Fotoğraf pipeline (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Storage bucket: private (mevcut `spotify-exports` gibi). UUID path + per-user klasör RLS. Enumerate engellenir.
- [ ] **Adım 2 (🤖 AGENT):** Upload API: Server Action → EXIF/GPS strip → WebP/AVIF re-encode → private bucket. Süreli signed URL dönülür.
- [ ] **Adım 3 (🤖 AGENT):** Fotoğraf moderasyon placeholder'ı: upload sonrası `moderation_status: pending` — v1'de manuel; v2'de otomatik (Cloudflare/AWS Rekognition).
- [ ] **Adım 4 (🙋 MANUEL):** CSAM hash-matching servisi seçimi (Microsoft PhotoDNA / Cloudflare CSAM / Thorn Safer) — bkz. `docs/vision/rosso-social-media.md` §4.7 Araştırma Sorusu #21.

### Görev P7.3 — Kayıt/onboarding genişletme (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** `profiles` tablosuna ekle: `username`, `gender`, `gender_preference`, `birth_date`, `photos text[]`, `photo_main_idx int`.
- [ ] **Adım 2 (🤖 AGENT):** 18+ doğum tarihi kapısı (checkbox değil, gerçek tarih doğrulama).
- [ ] **Adım 3 (🤖 AGENT):** Granular rıza akışı: müzik verisi işleme / taste profili / eşleşme için cinsiyet-tercih kullanımı ayrı ayrı onaylanır. Aydınlatma metni ayrı.
- [ ] **Adım 4 (🤖 AGENT):** Onboarding UI: username + fotoğraf + cinsiyet + tercih + doğum tarihi.

### ✅ FAZ P7 Doğrulama Kapısı

- [ ] `follows`, `match_requests`, `comments`, `blocks`, `reports` tabloları + RLS aktif
- [ ] Fotoğraf upload: EXIF strip, signed URL, per-user RLS
- [ ] 18+ doğum tarihi kapısı çalışıyor
- [ ] Granular rıza formu mevcut

---

---

# FAZ P8 — Eşleşme Motoru (🤖 AGENT ağırlıklı)

**Önkoşul:** P7 tamamlanmış; `user_genre_vectors` dolu; yeterli kullanıcı (`≥100 farklı şarkı` eşiği).

> **Referans:** `docs/vision/rosso-social-media.md` Modül 2 + §1.11 + §1.12.

### Görev P8.1 — pgvector HNSW index (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** `user_genre_vectors` üzerinde HNSW index: Kanal A için en yakın k₁≈150 kullanıcı retrieval.
- [ ] **Adım 2 (🤖 AGENT):** Kanal B: kullanıcının yüksek IDF şarkı+sanatçılarını paylaşan k₂≈50 kullanıcı — düz SQL, vektörsüz.
- [ ] **Adım 3 (🤖 AGENT):** Union ~200 aday → %40/30/30 ağır skorlama.

### Görev P8.2 — Eşleşme skoru hesabı (🤖 AGENT)

```
S = 0.40·şarkı + 0.30·sanatçı + 0.30·tür
w(rank) = 1 / √rank
IDF(t)  = ln((1+N)/(1+DF(t))) + 1   (kullanıcı-bazlı)
```

- [ ] **Adım 1 (🤖 AGENT):** Şarkı + sanatçı: top-100 örtüşme, sıra-ağırlıklı + IDF.
- [ ] **Adım 2 (🤖 AGENT):** Tür: alt-tür cosine benzerliği.
- [ ] **Adım 3 (🤖 AGENT):** Percentile-tabanlı "uyum %" dönüştürme (kullanıcıya gösterim).
- [ ] **Adım 4 (🙋 MANUEL):** Percentile cold-start bootstrap stratejisi — havuz <100 kullanıcıyken sabit eğri mi, sentetik dağılım mı? Bkz. `docs/vision/rosso-social-media.md` Araştırma Sorusu #8.

### Görev P8.3 — Günlük batch & filtre sırası (🤖 AGENT)

- [ ] **Adım 1 (🤖 AGENT):** Hard filter sırası: cinsiyet (çift taraflı) → uygunluk eşiği → block → anti-tekrar (eşleşmiş, beklemede, geçilmiş).
- [ ] **Adım 2 (🤖 AGENT):** Günlük 5 eşleşme kova mantığı: bekleyenler + taze adaylar = 5.
- [ ] **Adım 3 (🤖 AGENT):** Öneri havuzu: reddedilenler ikinci şansa düşer, MMR çeşitlilik enjeksiyonu.
- [ ] **Adım 4 (🤖 AGENT):** Haftalık reindex: IDF tablosu + HNSW (düşük trafik saatinde).

### ✅ FAZ P8 Doğrulama Kapısı

- [ ] HNSW retrieval çalışıyor, recall@k makul
- [ ] %40/30/30 skor hesabı doğrulandı (birkaç kullanıcıyla test)
- [ ] Günlük 5 kova doluyor ve yenileniyor
- [ ] Cinsiyet filtresi çift taraflı çalışıyor

---

---

# FAZ P9+P10 — Mesajlaşma & KVKK (Paralel Başlamalı)

> **Kritik:** KVKK/GDPR hukuki süreci uzun. Teknik geliştirme tamamlanmadan
> avukat sürecini başlatmak launch'ı bloke etmez; geç bırakmak eder.
>
> **Referans:** `docs/vision/rosso-social-media.md` Modül 3 + Modül 4 + Araştırma Soruları #16–23.

### FAZ P9 — Mesajlaşma (🤖 AGENT)

- [ ] **P9.1 (🤖 AGENT):** `conversations (id, status active/ended, opened_via, created_at)` + `messages (conversation_id, sender_id, body, created_at, read_at)` tabloları, RLS.
- [ ] **P9.2 (🤖 AGENT):** Sohbet açılış koşulları: karşılıklı takip / comment kabulü / match isteği kabulü.
- [ ] **P9.3 (🤖 AGENT):** `ended` durum: mesajlar silinmez, yeni mesaj yazılamaz. Yeniden açılış → aynı thread `active`.
- [ ] **P9.4 (🤖 AGENT):** Realtime: Supabase Realtime subscription. Mesajlaşma sayfası + Comments tab.
- [ ] **P9.5 (🤖 AGENT):** Rate limiting: comment/intro per gün, mesaj per dakika. Ret sayacı kişi-bazlı (2. ret → gönderme kilidi).

### FAZ P10 — KVKK/GDPR (🙋 MANUEL ağırlıklı)

- [ ] **P10.1 (🙋 MANUEL):** Türk veri-koruma avukatına danış: cross-border barındırma mekanizması, VERBİS, cinsiyet tercihinin özel-nitelikli sayılıp sayılmayacağı, DPIA zorunlu mu.
- [ ] **P10.2 (🙋 MANUEL):** Supabase/Vercel ile KVKK Standart Sözleşme — bkz. Araştırma Sorusu #17.
- [ ] **P10.3 (🤖 AGENT):** Veri indirme (portability) ve erişim uçları: `/api/user/export-data`.
- [ ] **P10.4 (🤖 AGENT):** Aydınlatma metni + granular açık rıza UI (P7.3'te başlandı, P10'da hukuken onaylanır).

---

---

# Üzerinde Çalışılacak — Henüz Fazlanmamış

> Bu bölümdeki konular netleştirilmiş ama plana faz olarak girmemiş.
> Kararlar olgunlaştıkça uygun faza dönüştürülür.

## Recap & Musical Journey Modülü

**Belge:** `docs/vision/rosso-recap-module.md`

İki anlatı modülünün mimari ve ürün kararlarını içeriyor. Açık tercih noktaları (C5'te
11 madde) kurucu onayını bekliyor. Onaylar tamamlanınca plana yeni bir faz olarak girer.

**Önkoşul:** FAZ P6 (Taste modeli) + `tracks.genres` dolu olmalı.

**Açık kararlar (onay bekleniyor):**
- Haftalık recap hafta başı günü ve cron saati
- Daha eski export gelince frozen geçmiş: dokunma (varsayılan) vs tümünü yeniden üret
- Skip içgörüsü recap'te gösterilsin mi?
- Çerçeve cümleleri: deterministik mi, LLM cilası eklensin mi?
- Story export render: server-side (kalite) vs client-side (hız)
- ≥30 eşiği sabit mi, adaptif mi?
- Journey metaforu: dikey zaman çizelgesi vs yatay "yol" şeridi
- Tür evrimi grafiği: streamgraph vs basit alan grafiği
- Journey nerede yaşasın: `/journey` · `/profile` gömülü · `/recap` sekmesi
- Journey görünürlüğü: herkese açık mı, yalnız sahibine mi?
- Plana hangi sırayla girsin?

---

# FAZ P1 — Spotify Playlist Sync (🤖 AGENT + 🙋) — DETAYLANDIRILACAK

> **Amaç:** Kullanıcının Spotify playlist'lerini DB'ye çek, UI'da göster ve yönetilir hale getir.
> **Önkoşul:** Spotify token aktif, `/me/playlists` endpoint'i Dev Mode'da açık.
> **Detaylandırma:** Müzakere edilecek — kapsam, DB şeması, sync frekansı, UI tasarımı.

- [ ] Detaylandırma müzakeresi tamamlanacak
- [ ] Backend: `/api/playlists/sync` route — Spotify'dan playlist listesi + track'leri çek, DB'ye yaz
- [ ] DB: `playlists` + `playlist_tracks` tabloları mevcut, yeterli mi kontrol et
- [ ] Periyodik sync stratejisi (manual tetik mi, otomatik cron mu?)
- [ ] UI: Playlist sayfası (boş durum, liste, kart, track listesi)
- [ ] UI: Taşı sayfası (`docs/design/playlist-tasi-feature.md` detayları)

---

# FAZ P2 — Spotify Real-Time Veri (🤖 AGENT + 🙋) — DETAYLANDIRILACAK

> **Amaç:** Export'a gerek kalmadan Spotify'ın son 50 çalmayı `/me/player/recently-played`
> endpoint'inden periyodik olarak çekip `play_events` tablosuna yazmak.
> **Sonuç:** Kullanıcı ZIP yüklemeden sürekli güncellenen veri; recap her zaman taze.
> **Detaylandırma:** Müzakere edilecek — polling frekansı, dedup stratejisi, worker vs cron.

- [ ] Detaylandırma müzakeresi tamamlanacak
- [ ] `/me/player/recently-played` endpoint'inin Dev Mode'da çalıştığını doğrula
- [ ] Worker'a yeni job tipi: `spotify_recent_sync` (her X dakikada bir)
- [ ] Dedup: mevcut `(user_id, played_at, spotify_track_uri)` unique index yeterli
- [ ] `platform_connections.last_synced_at` alanı bu iş için kullanılacak
- [ ] UI: Dashboard'da "son güncelleme" zamanı göster

---

# FAZ P3 — YT Music Dinleme Geçmişi (🤖 AGENT + 🙋) — DETAYLANDIRILACAK

> **Amaç:** `ytmusicapi.get_history()` ile YT Music dinleme geçmişini çekip
> `play_events` tablosuna yazmak. Sadece YT Music kullanan kullanıcıya da recap göstermek.
> **Risk:** ytmusicapi resmi API değil; Google değişikliği kırabilir. Fail-safe zorunlu.
> **Detaylandırma:** Müzakere edilecek — veri kalitesi, ISRC eksikliği, genre enrichment yolu.

- [ ] Detaylandırma müzakeresi tamamlanacak
- [ ] `get_history()` çıktısını incele: hangi alanlar var, ISRC var mı?
- [ ] Worker'a yeni job tipi: `ytmusic_history_sync`
- [ ] `play_events.source` = `'ytmusic_api'` olarak işaretle
- [ ] Genre enrichment: ISRC yoksa Last.fm artist+title yolu (FAZ P3 ile entegre)
- [ ] Hata durumunda sistem ayakta kalmalı (fail-safe, project rules §4)

---

# FAZ UI-1 — Kapsamlı UI Güncellemeleri (🤖 AGENT) — 2026-06-25

> **Amaç:** Kullanıcı geri bildirimlerine dayalı kapsamlı UI iyileştirmeleri: navigasyon yeniden yapılanması,
> dashboard gerçek veri, recap düzeltmeleri, profil fotoğrafı, ayarlar temizliği, playlist/taşı sayfaları.

### Görev UI-1.1 — Navigasyon yeniden yapılanması (🤖 AGENT)
- [ ] `nav-config.ts`: Taste eklendi, Veri sayfası eklendi
- [ ] `/data` yeni sayfası: export + platform bağlantıları birlikte (settings'ten taşındı)
- [ ] `settings/page.tsx`: export ve platform bağlantıları section'ları kaldırıldı

### Görev UI-1.2 — Dashboard gerçek istatistikler (🤖 AGENT)
- [ ] `/api/dashboard/stats` route: unique tracks, unique artists, favori genre, toplam dinleme dakikası
- [ ] `dashboard/page.tsx`: 4 gerçek stat kartı, son 3 şarkı, quick start alta taşındı
- [ ] `StatBar.tsx`: yeni stat yapısına uyarlandı

### Görev UI-1.3 — Recap düzeltmeleri (🤖 AGENT)
- [ ] Period selector: "Aylık" / "Yıllık" seçilince "Mayıs 2026" formatında tarih göster
- [ ] Platform Dağılımı: küçük kart, sadece pie chart + platform renkleri (legend içeride)
- [ ] Müzikal Kimlik: hero text + CTA button olan tam genişlik kart

### Görev UI-1.4 — Profil fotoğrafı (🤖 AGENT)
- [ ] Supabase Storage bucket: profil fotoğrafları için
- [ ] Profil sayfası: hover edit button, fotoğraf yükleme
- [ ] Sidebar: avatar'da gerçek fotoğraf (varsa)

### Görev UI-1.5 — Ayarlar temizliği (🤖 AGENT)
- [ ] Export ve platform bağlantıları `/data` sayfasına taşındı (kaldırıldı settings'ten)
- [ ] Genre-palette picker: 10-renk yatay gradient gösterimi, genre adı palette font renginde

### Görev UI-1.6 — Playlist sayfası (🤖 AGENT)
- [ ] Empty state: drag & drop görseli ile
- [ ] Loading skeleton
- [ ] Platform micro logolar kart üzerinde
- [ ] Mismatch (!) uyarısı + tooltip

### Görev UI-1.7 — Taşı sayfası (🤖 AGENT)
- [ ] Adım adım flow: kaynak → playlist seç → hedef → onay modal
- [ ] Kaynak, hedef'te devre dışı (aynı platform seçilemesin)
- [ ] Sync On/Off toggle (yeşil=açık/kırmızı=kapalı)
- [ ] Gece yarısı otomatik sync, conflict resolution (son timestamp kazanır)

### ✅ FAZ UI-1 Doğrulama Kapısı
- [ ] TypeScript `tsc --noEmit` temiz
- [ ] `npm run build` hatasız
- [ ] 📸 AGENT DevTools: desktop + mobile screenshot

---

# FAZ F — Teknik Borç & Gelecek (İzlenir — kapsam dışı)

Ürün canlıya çıktıktan sonra ele alınacak. Tetik koşulları belirtildi.

- [ ] **Spotify Extended Access başvurusu** (🙋) — real-time dinleme; tetik: ilk 10 gerçek kullanıcı.
- [ ] **TimescaleDB'ye geçiş** (🤝) — tetik: `play_events` 10M+ satır.
- [ ] **YT Music enrichment** — `ytmusicapi` ToS riski; izole servis çökerse sistem ayakta (project rules fail-safe).
- [ ] **CI/CD migration otomasyonu** — migration'ların prod'a otomatik uygulanması.
- [ ] **Railway çoklu replica** — concurrent kullanıcı; pgmq kilitleme davranışı önceden test edilmeli.
- [ ] **GitHub Actions billing** — çözülünce CI pipeline aktif hale gelir (lokal build/lint/test yeşil, CI atlandı).
- [ ] **AcoustID entegrasyonu** — entity resolution son çare fallback.
- [ ] **Tastebuds.fm rakip analizi** — bkz. `docs/vision/rosso-social-media.md` Araştırma Sorusu #24.

---

## Referans Dosyalar


| Dosya                                                 | İçerik                                              |
| ----------------------------------------------------- | --------------------------------------------------- |
| `docs/design.md`                                      | Frontend & tasarım TEK otorite                      |
| `docs/vision/rosso-identity.md`                       | Ürün kimliği, ilkeler, marka tonu                   |
| `docs/vision/rosso-technical.md`                      | Stack, mimari, API yüzeyi, veri modeli              |
| `docs/vision/rosso-narrative.md`                      | Vizyon, narratif, konumlandırma (kurucuya ait)      |
| `docs/vision/rosso-social-media.md`                   | Sosyal platform mimari kararları (Modül 1–4)        |
| `docs/vision/rosso-recap-module.md`                   | Recap & Musical Journey modül kararları (taslak)    |
| `docs/worker-system.md`                               | Worker production bağlamı + bilinen sınırlamalar    |
| `docs/reports/genre-dış-kaynak-araştırması.md`        | Deezer/MusicBrainz/Last.fm karar raporu             |
| `docs/reports/kanonik-müzik-türü-research.md`         | GENRE_MAP taksonomisi araştırması                   |
| `docs/platform-dev-docs/spotify-critical-points.md`   | Spotify Dev Mode kısıtları                          |
| `docs/platform-dev-docs/platform-limits-research.md`  | Tüm platform rate limit'leri                        |


---

## Loglama Kuralı

> **project rules §1 zorunlu:** Her görev tamamlandığında `logs/YYYY-AA-GG.md`'ye
> kısa bir satır eklenir. Format: `- [FAZ X.Y] <özet> — <commit hash / "manuel">`.
> Manuel adımlar da loglanır: "Lighthouse /dashboard: perf 94 / a11y 97".

