# Rosso UI Improvement Plan

> Bu plan, asıl üretim planından (`rosso-production-continuous-plan.md`) tüm UI
> görevleri burada toplanmış ve genişletilmiş versiyonudur. Asıl planda UI görevleri
> bu dosyayı referans göstererek "UI-PLAN'a taşındı" olarak işaretlidir.
>
> Bittiğinde: bu dosya `docs/plans/implemented/` klasörüne taşınır,
> asıl plan güncellenir.

---

## 0. Tasarım İlkeleri (Referans)

Bu planın tüm adımlarında geçerli olan üç temel kaynak:

| Kaynak | Ne için |
|---|---|
| `docs/design.md` | Token, renk, layout, motion — nihai otorite |
| `docs/design/Rosso-tasarım-ilkeleri-araştırması.md` | 60-30-10, APCA, Bento, Tipografi derinlemesine araştırma |
| `docs/platform-dev-docs/platforms-image-system.md` | Kapak görseli çekme kuralları (Spotify/Apple/YT) |

### Temel palet (default/dark tema)
| Token | Değer | Rol |
|---|---|---|
| `--color-bg` | `#0A0A0A` | %60 zemin |
| `--color-bg-elevated` | `#111110` | %30 kart/yüzey |
| `--color-text-primary` | `#FAFAF8` | Birincil metin |
| `--color-text-secondary` | `#A0998E` | Yardımcı metin |
| `--color-text-tertiary` | `#6B6560` | Muted/meta |
| `--color-accent` | `#F59E0B` | %10 amber vurgu (CTA, aktif) |
| `--color-border` | `#242420` | Kart/bölücü border |

### Renk uyum kontrol listesi (her görev sonrası)
- [ ] 60-30-10 dağılımı bozulmadı mı?
- [ ] Accent (#F59E0B amber) yalnızca CTA/aktif/vurgu için mi kullanıldı?
- [ ] Zemin/yüzey/kart sıralaması korundu mu (`bg < bg-elevated`)?
- [ ] Farklı paletteki sayfalar (Cherry-Cola, Lo-fi Dawn...) kendi token'larıyla tutarlı mı?
- [ ] Hiçbir sabit renk (hardcoded hex) CSS token'ı bypass etmiyor mu?

### Tipografi kontrol listesi
- [ ] Display font (`--font-display` = Archivo) yalnızca başlıklarda/hero metriklerde
- [ ] Body font (`--font-body` / `--font-sans` = Hanken Grotesk / Geist Sans) UI metni
- [ ] Mono font (`--font-mono` = Geist Mono) sayılar, ISRC, süreler, meta veri
- [ ] `font-variant-numeric: tabular-nums` aktif mi dinamik sayaçlarda?
- [ ] Hiçbir sabit `font-family` string'i token'ı bypass etmiyor mu?

### Kapak görseli kuralları (platforms-image-system.md özeti)
- Görseller **crop edilmez**, üstüne overlay/text/logo konulmaz, blur uygulanmaz
- Spotify albüm kapakları: küçük/orta ekranda `border-radius: 4px`, büyükte `8px`
- Görsel yanında platform attribution (Spotify logosu/ikonu) zorunlu
- Görseller kendi sunucuda **kalıcı depolanmaz** — API URL'leri doğrudan kullanılır

---

## FAZ UI-A — Renk & Tipografi Token Denetimi

> **Amaç:** Tüm sayfalarda token tutarlılığını sağla; hardcoded değerleri bul ve temizle;
> araştırma dokümanındaki APCA kontrast hedeflerine göre herhangi bir ton sapması varsa düzelt.

### Görev A.1 — Global token taraması (🤖 AGENT)

- [ ] `src/app/globals.css` — tüm CSS custom property tanımlarını listele
- [ ] Tüm `.module.css` ve `*.tsx` inline style'larında hardcoded hex/rgb tara
- [ ] `--color-accent` dışı vurgu rengi kullanımı var mı? (garnet/red/hardcoded amber)
- [ ] Farklı palet temalarında (`cherry-cola`, `lo-fi-dawn`, `midnight-ocean`, `crimson-dark`)
  token tutarlılığını doğrula — her tema kendi token setini mi kullanıyor?
- [ ] Sonuç: düzeltme listesi → A.2'ye aktar

### Görev A.2 — Token düzeltme uygulaması (🤖 AGENT)

- [ ] Hardcoded renk değerlerini CSS token'larıyla değiştir
- [ ] Palet temalarında eksik/tutarsız token varsa tamamla
- [ ] `--color-accent-garnet` (#733635) gereksiz yerde kullanılmışsa amber ile değiştir
  (araştırma: garnet = birincil CTA; Rosso pratikte amber = birincil CTA — uyumlu tut)

### Görev A.3 — Tipografi token taraması & düzeltme (🤖 AGENT)

- [ ] `font-family` hardcoded string tara — `var(--font-*)` token'a çevir
- [ ] Sayısal değer gösteren tüm `<span>` / `<p>` — `font-variant-numeric: tabular-nums` ekli mi?
  Özellikle: stat-block hero, recap metrikler, dashboard sayaçlar, top list play_count
- [ ] Display font kullanımı doğru yerlerde mi? Body text'te Archivo kullanımı var mı?
- [ ] Geist Sans ile Hanken Grotesk token çakışması var mı? (`--font-sans` vs `--font-body`)
  Mevcut: `--font-body: var(--font-geist-sans)` — Hanken Grotesk ya da Geist, ikisi de geçerli;
  ancak her ikisi de kullanılıyorsa tek token'a bağla

### Görev A.4 — APCA kontrast doğrulaması (📸 AGENT DevTools)

- [ ] Default tema: `--color-text-secondary` (#A0998E) üzerinde APCA Lc ≥ 60 var mı?
- [ ] Default tema: `--color-text-tertiary` (#6B6560) — yalnızca ≥ 16px ve meta için kullanılıyor mu?
- [ ] Cherry-Cola teması: kırmızı-kırmızı kontrastı yeterli mi?
- [ ] Tüm aktif palet temalarında birincil metin APCA Lc ≥ 75 hedefini karşılıyor mu?
- [ ] Screenshot: her tema için `/settings` sayfası (palet görünür)

---

## FAZ UI-B — Recap Sayfası Tamamlama

> **Amaç:** Recap'a kapak görseli getir, şarkı/sanatçı toggle ekle, top albüm araştır.

### Görev B.1 — Top list: şarkı/sanatçı toggle (🤖 AGENT)

**Referans:** `src/components/recap/top-list.tsx`, `src/app/(dashboard)/recap/page.tsx`

- [ ] `TopList` bileşenine `mode: 'tracks' | 'artists'` prop'u ekle
- [ ] Profil sayfasındaki toggle pattern'ine benzer pill toggle (SONG / ARTIST)
- [ ] `getTopArtists` RPC zaten mevcut (`recap_top_artists`) — data bağla
- [ ] Toggle animasyonu: amber underline slide, `prefers-reduced-motion` guard
- [ ] A11y: `role="tablist"`, `aria-selected`, klavye navigasyonu

### Görev B.2 — Kapak görseli: tracks tablosu JOIN (🤖 AGENT)

**Durum analizi:**
- `play_events` tablosunda `spotify_track_uri` var — Spotify URI'sinden `spotify_id` çıkarılabilir
- `tracks` tablosunda `spotify_id` var — ama `album_image_url` kolonu yok
- `tracks.album` (text) var — albüm adı var, görsel yok

**Çözüm yolu A (öncelikli):** Spotify `/tracks/{id}` endpoint'i ile `album.images[0].url` çek,
`tracks` tablosuna `album_image_url` kolonu ekle, match sırasında doldur

**Çözüm yolu B (fallback):** track_id üzerinden tracks tablosuna JOIN → spotify_id al →
client-side Spotify API çağrısı ile görsel getir (caching kısıtı: geçici önbellek yeterli)

- [ ] Karar: **Çözüm A** — migration ile `tracks` tablosuna `album_image_url text` ekle
- [ ] Migration: `0022_tracks_album_image_url.sql`
- [ ] `recap_top_tracks` RPC güncelle: tracks tablosuyla JOIN, `album_image_url` döndür
  (play_events → track_id → tracks.album_image_url)
- [ ] `src/types/database.ts` güncelle — yeni kolon + RPC return type
- [ ] `TopList` bileşeni: `album_image_url` varsa `<img>` göster (4px border-radius, Spotify kuralı)
  yoksa renkli placeholder `div` (mevcut davranış korun)
- [ ] Platform attribution: Spotify logosu/ikonu, görsel yanında küçük badge
- [ ] Görsel `loading="lazy"`, `alt` text zorunlu (track + artist adı)
- [ ] `engine.ts` → `getTopTracks`: RPC return'ü `album_image_url` dahil etsin

### Görev B.3 — Top Albüm/EP araştırması (🤖 AGENT)

**Durum:**
- Spotify Extended Streaming History (ZIP) formatında `album` alanı yok —
  yalnızca `master_metadata_track_name`, `master_metadata_album_artist_name` var
- `tracks` tablosunda `album` (text) kolonu var — enrichment sırasında doldurulabilir

**Plan:**
- [ ] Spotify `/tracks/{id}` response'unda `album.name` + `album.images` var
- [ ] Enrichment sırasında `tracks.album` zaten doldurulabilir — durum kontrol et
- [ ] `recap_top_albums` RPC yaz: play_events → tracks JOIN → `album` GROUP BY →
  play_count DESC LIMIT 5 + `album_image_url`
- [ ] Sadece `track_id IS NOT NULL` olan eventler (enriched data) katılır
- [ ] Recap sayfasına "Top Albümler" section'ı: Top Tracks ile aynı list stili,
  albüm adı + sanatçı + play_count, kapak görseli

### Görev B.4 — Screenshot doğrulama (📸 AGENT DevTools)

- [ ] Desktop (1440px): toggle çalışıyor, kapak görseli var/yok graceful fallback
- [ ] Mobile (375px): görseller kırılmıyor, toggle dokunulabilir (44px min)
- [ ] Console: API hataları yok, Spotify ToS ihlali yok (depolama değil URL kullanımı)

---

## FAZ UI-C — Layout & Sayfa Denetimleri

> **Amaç:** Recap + Profile dışındaki sayfaların layout'unu incele; bento grid
> tutarlılığı, responsive davranış, boşluk sistemi.

### Görev C.1 — Dashboard layout denetimi (🤖 + 📸)

- [x] `ui-ux-pro-max` skill çağır — dashboard için denetim
- [x] Stat kartları bento grid mi, Bootstrap-style eşit sütun mu? → Quick-start 2fr/1fr asimetrik bento ✓
- [x] Hero stats (stat-block) responsive: clamp() kullanılıyor mu? → clamp(1.75rem,3vw,2.25rem) ✓
- [x] Son aktivite / quick-start alt bölgesi: boşluk sistemi tutarlı mı? → token tabanlı ✓
- [x] Düzeltme yok — dashboard temiz

### Görev C.2 — Marketing/Landing layout denetimi (🤖 + 📸)

- [x] `ui-ux-pro-max` skill çağır — landing için denetim
- [x] Feature grid asimetrisi korunmuş mu? → 2fr/1fr, featureLarge grid-row:1/3 ✓
- [x] Hero section clamp() font-size tutarlı mı? → clamp(4.5rem,14vw,9rem) ✓
- [x] CTA butonları amber primary + secondary ghost uyguluyor ✓
- [x] Floating nav pill hâlâ çalışıyor mu? → top:var(--space-4) detach, glassmorphism ✓
- [x] Mobile hero: `min-height: 100dvh` düzeltildi (100vh → 100dvh)
- [x] Düzeltmeler: 100vh→100dvh, hardcoded rgba(mavi)→token, rgba(yeşil)→color-mix token

### Görev C.3 — Taste sayfası denetimi (🤖 + 📸)

- [x] Kronotype hero section: radial glow ::before, clamp(2rem,4vw,3.5rem) premium ✓
- [x] Tür Haritası: --genre-color token çalışıyor, ::before renk çubuk, ::after radyal glow ✓
- [x] Yılın En İyileri + Dönemsel Değişim bölgeleri layout sağlam ✓
- [x] Renk token'ları: shadow rgba dışında hardcoded yok (glassmorphism kabul edilebilir) ✓

### Görev C.4 — Settings & Veri sayfası denetimi (🤖 + 📸)

- [x] Settings bento: PalettePicker grid-column:1/2 grid-row:1/3, Hesap+Gizlilik sağ kolon ✓
- [x] PalettePicker geniş kart bento'nun 2fr sol kolonu dolduruyor ✓
- [x] Link kartlar (Otomasyon, Veri) nth-child(4/5) ile doğru konumlandırılıyor ✓
- [x] settings.module.css'de hardcoded renk yok ✓

### Görev C.5 — Navigasyon & Sidebar denetimi (📸)

- [x] Sidebar genişletilmiş/daraltılmış: 220px ↔ margin-left 220px, 60px ↔ mainCollapsed ✓
- [x] Active link: amber ::before left-bar indicator 3px görünür ✓
- [x] Bottom nav (mobile): amber dot aktif indicator ::after, translateY(-1px) hover ✓
- [x] Hamburger → X morph animasyonu: hLine1/2/3Open class'ları çalışıyor ✓

---

## FAZ UI-D — Bekleyen FAZ UI-1 Görevleri (Asıl Plandan Taşınan)

> Bu görevler asıl plandaki FAZ UI-1'den buraya taşındı.
> Asıl planda FAZ UI-1 → "UI-PLAN'a taşındı, bkz. `docs/plans/rosso-ui-improvement-plan.md`"

### Görev D.1 — Navigasyon yeniden yapılanması (🤖 AGENT)
*(asıl plan: UI-1.1)*

- [ ] `nav-config.ts`: Taste eklendi, Veri sayfası eklendi (doğrula)
- [ ] `/data` yeni sayfası: export + platform bağlantıları birlikte (settings'ten taşındı)
- [ ] `settings/page.tsx`: export ve platform bağlantıları section'ları kaldırıldı

### Görev D.2 — Dashboard gerçek istatistikler (🤖 AGENT)
*(asıl plan: UI-1.2)*

- [ ] `/api/dashboard/stats` route: unique tracks, unique artists, favori genre, toplam dakika
- [ ] `dashboard/page.tsx`: 4 gerçek stat kartı, son 3 şarkı, quick-start alta taşındı
- [ ] `StatBar.tsx`: yeni stat yapısına uyarlandı

### Görev D.3 — Period selector tarih formatı (🤖 AGENT)
*(asıl plan: UI-1.3 kısmi)*

- [ ] `PeriodSelector`: "Aylık" seçilince "Mayıs 2026", "Yıllık" seçilince "2025" formatı göster

### Görev D.4 — Profil fotoğrafı (🤖 AGENT)
*(asıl plan: UI-1.4)*

- [ ] Supabase Storage bucket: profil fotoğrafları
- [ ] Profil sayfası: hover edit button, yükleme
- [ ] Sidebar avatar: gerçek fotoğraf (varsa)

### Görev D.5 — Playlist sayfası (🤖 AGENT)
*(asıl plan: UI-1.6)*

- [ ] Empty state: drag & drop görseli ile
- [ ] Loading skeleton
- [ ] Platform micro logo kart üzerinde
- [ ] Mismatch (!) uyarısı + tooltip

### Görev D.6 — Taşı sayfası (🤖 AGENT)
*(asıl plan: UI-1.7)*

- [ ] Adım adım flow: kaynak → playlist seç → hedef → onay modal
- [ ] Kaynak, hedef'te devre dışı
- [ ] Sync On/Off toggle
- [ ] Gece yarısı otomatik sync, conflict resolution

---

## FAZ UI-E — Son Doğrulama & Kapatma

### Görev E.1 — Kapsamlı Lighthouse (📸 AGENT DevTools)

Production build üzerinde:
```
npm run build && npm run start
```

Sayfalar: `/`, `/dashboard`, `/recap`, `/profile`, `/taste`, `/settings`

Hedefler: **performance ≥ 90 · a11y ≥ 95 · best-practices ≥ 90**

- [ ] `/` — Lighthouse raporu
- [ ] `/dashboard` — Lighthouse raporu
- [ ] `/recap` — Lighthouse raporu
- [ ] `/profile` — Lighthouse raporu
- [ ] `/taste` — Lighthouse raporu
- [ ] `/settings` — Lighthouse raporu
- [ ] Düşen skorlar: darboğaz tespiti → düzelt → tekrar ölç

### Görev E.2 — prefers-reduced-motion doğrulaması (📸 AGENT DevTools)

- [ ] DevTools üzerinden `prefers-reduced-motion: reduce` aktif et
- [ ] Tüm yeni animasyonların durduğu screenshot ile kanıtla

### Görev E.3 — Mobile responsive (📸 AGENT DevTools)

375px viewport'ta kritik sayfalar:
- [ ] `/recap` — toggle, kapak görseli, stat block
- [ ] `/dashboard` — stat grid
- [ ] `/` landing — hero, feature grid

### Görev E.4 — Plan kapanışı

- [ ] `logs/` güncel
- [ ] `docs/plans/rosso-production-continuous-plan.md` FAZ UI-1 "UI-PLAN'a taşındı" güncellendi
- [ ] Bu dosya `docs/plans/implemented/rosso-ui-improvement-plan.md`'ye taşındı

---

## Sıralama & Öncelik

```
A (Token denetim) → B (Recap geliştirme) → D (bekleyen UI-1) → C (layout denetim) → E (kapanış)
```

B.2 (kapak görseli) önce migration gerektirdiği için B.1 ile paralel başlatılabilir.
D görevleri bağımsız; D.2 (dashboard istatistik) en yüksek öncelikli.

---

*Oluşturuldu: 2026-06-26 | Kaynak: oturum 21*
