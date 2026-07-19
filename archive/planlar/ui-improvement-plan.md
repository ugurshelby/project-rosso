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
| `docs/design/rosso-design-system.md` | Token, renk, layout, motion — Rosso özgü otorite |
| `docs/design/research/tasarim-ilkeleri-research.md` | 60-30-10, APCA, Bento, Tipografi derinlemesine araştırma |
| `docs/research/platform-images-research.md` | Kapak görseli çekme kuralları (Spotify/Apple/YT) |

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

## FAZ UI-B — Recap Sayfası Tamamlama ✅ TAMAMLANDI (Kısmi)

> **Durum (2026-06-26):** B.1 (toggle) ve B.2 (kapak görseli altyapısı) tamamlandı.
> B.3 (top albüm) ve B.4 (screenshot) **ertelendi** — Oturum 22'deki page
> reorganizasyonu sonrası recap sayfası mimarisi değişti, bu görevler yeni
> mimariye uyarlanarak `recap-journey-backend-mimarisi.md` planına taşındı.

### ✅ Görev B.1 — Top list: şarkı/sanatçı toggle — TAMAMLANDI

- [x] `TopList` bileşenine `mode: 'tracks' | 'artists'` toggle eklendi
- [x] `getTopArtists` RPC bağlandı (`recap_top_artists`)
- [x] `role="tablist"`, `aria-selected`, `prefers-reduced-motion` guard

### ✅ Görev B.2 — Kapak görseli altyapısı — TAMAMLANDI

- [x] `tracks.album_image_url` kolonu eklendi (migration 0022)
- [x] `recap_top_tracks` RPC güncellendi: tracks JOIN → `album_image_url`
- [x] `TopList`: görsel varsa `<img>`, yoksa placeholder

### ⏸ Görev B.3 — Top Albüm/EP — ERTELENDI

Page reorganizasyonu ile recap sayfası tamamen değişiyor.
Top Albüm özelliği `recap-journey-backend-mimarisi.md` FAZ 4 kapsamında ele alınacak
(sadece yıllık recap story-deck'inde yer alacak).

### ⏸ Görev B.4 — Screenshot doğrulama — ERTELENDI

Reorganizasyon sonrası FAZ UI-E ile birlikte yapılacak.

---

## FAZ UI-C — Layout & Sayfa Denetimleri

> **Amaç:** Recap + Profile dışındaki sayfaların layout'unu incele; bento grid
> tutarlılığı, responsive davranış, boşluk sistemi.

### Görev C.1 — Dashboard layout denetimi (🤖 + 📸)

- [ ] `ui-ux-pro-max` skill çağır — dashboard için denetim
- [ ] Stat kartları bento grid mi, Bootstrap-style eşit sütun mu?
- [ ] Hero stats (stat-block) responsive: clamp() kullanılıyor mu?
- [ ] Son aktivite / quick-start alt bölgesi: boşluk sistemi tutarlı mı?
- [ ] Düzeltmeler: FAZ UI-1.2 görevleri ile birleştir (gerçek veri)

### Görev C.2 — Marketing/Landing layout denetimi (🤖 + 📸)

- [ ] `ui-ux-pro-max` skill çağır — landing için denetim
- [ ] Feature grid asimetrisi korunmuş mu? (J.1'de yapılmıştı)
- [ ] Hero section clamp() font-size tutarlı mı?
- [ ] CTA butonları "button-in-button" trailing icon pattern uyguluyor mu?
- [ ] Floating nav pill hâlâ çalışıyor mu? (glassmorphism, detach from top)
- [ ] Mobile hero: `min-h-[100dvh]` kullanılıyor mu, `h-screen` değil

### Görev C.3 — Taste sayfası denetimi (🤖 + 📸)

- [ ] Kronotype hero section: radial glow, büyük tipografi → hâlâ premium mi?
- [ ] Tür Haritası: genre tile glassmorphism, `--genre-color` token çalışıyor mu?
- [ ] Sadık Sanatçılar / Dönemsel Değişim bölgeleri layout bozulmamış mı?
- [ ] Renk token'ları: taste.module.css'de hardcoded değer var mı?

### Görev C.4 — Settings & Veri sayfası denetimi (🤖 + 📸)

- [ ] Settings bento: PalettePicker, Profil, Gizlilik, Otomasyon kartları yerli yerinde
- [ ] PalettePicker swatch'lar tıklanabilir, active state amber glow var
- [ ] Veri sayfası: PlatformConnectionsGrid brand renk brand renk badge'leri doğru
- [ ] Spotify export dropzone glassmorphism çalışıyor

### Görev C.5 — Navigasyon & Sidebar denetimi (📸)

- [ ] Sidebar genişletilmiş/daraltılmış: margin sync doğru çalışıyor
- [ ] Active link: amber left-bar indicator görünür
- [ ] Bottom nav (mobile): amber dot aktif indicator, `translateY(-1px)` hover
- [ ] Hamburger → X morph animasyonu çalışıyor

---

## FAZ UI-D — Bekleyen FAZ UI-1 Görevleri (Asıl Plandan Taşınan)

> Bu görevler asıl plandaki FAZ UI-1'den buraya taşındı.
> Asıl planda FAZ UI-1 → "UI-PLAN'a taşındı, bkz. `docs/plans/ui-improvement-plan.md`"

### Görev D.1 — Navigasyon yeniden yapılanması (🤖 AGENT)
*(asıl plan: UI-1.1)*

- [x] `nav-config.ts`: Taste eklendi, Veri sayfası eklendi (2026-07-15 doğrulandı — `src/components/nav/nav-config.ts` sırasında Taste var, `src/app/(dashboard)/data/` sayfası mevcut)
- [ ] `/data` yeni sayfası: export + platform bağlantıları birlikte (settings'ten taşındı)
- [ ] `settings/page.tsx`: export ve platform bağlantıları section'ları kaldırıldı

### ✅ Görev D.2 — Dashboard gerçek istatistikler — TAMAMLANDI
*(asıl plan: UI-1.2)*

- [x] `dashboard_stats` RPC oluşturuldu (migration 0025) — gerçek veriler
- [x] `dashboard/page.tsx`: 4 gerçek stat kartı bağlandı
- [x] **NOT:** Dashboard sayfası Oturum 22'de kapsamlı yeniden yapılandı.
  Yeni mimari `recap-journey-backend-mimarisi.md` FAZ-Dashboard bölümünde tanımlı.

### ✅ Görev D.3 — Period selector tarih formatı — TAMAMLANDI
*(asıl plan: UI-1.3 kısmi)*

- [x] `PeriodSelector`: "Aylık" → "Mayıs 2026", "Yıllık" → "2026", "Haftalık" → "23 Haz – 29 Haz"

### Görev D.4 — Profil fotoğrafı (🤖 AGENT)
*(asıl plan: UI-1.4)*

- [ ] Supabase Storage bucket: profil fotoğrafları
- [ ] Profil sayfası: hover edit button, yükleme
- [ ] Sidebar avatar: gerçek fotoğraf (varsa)

### Görev D.5 — Playlist sayfası (🤖 AGENT)
*(asıl plan: UI-1.6 · Playlist UI redesign Faz 1–4 tamamlandı 2026-07-03)*

- [x] Empty state: drag & drop görseli ile
- [x] Loading skeleton (`[id]/loading.tsx`)
- [x] Platform micro logo kart üzerinde
- [x] Mismatch (!) uyarısı + tooltip
- [x] Kapak fallback: platform gradient + Music ikon (`PlaylistCoverFallback`)
- [x] Detay track listesi: `album_image_url` thumb (Recap TopList pattern)
- [x] Orphan `app/.../playlists.module.css` silindi; legacy migrate CSS temizlendi
- [x] **Faz 4 doğrulama:** build/type-check/test yeşil; lint playlist dışı önceden var; görsel QA 390px+1280px; a11y toolbar/focus/reduced-motion OK; `aria-sort` eksik (düşük öncelik)

### ⏸ Görev D.6 — Taşı sayfası — MİMARİ DEĞİŞTİ (henüz kod yok)
*(asıl plan: UI-1.7)*

Taşı sayfası artık bağımsız `/migrate` rotası değil — Playlists sayfası içine
section olarak entegre edilecek. Bkz. `recap-journey-backend-mimarisi.md` FAZ-Navigation bölümü.

⚠ **2026-07-15 senkron notu:** Master plandaki `FAZ UI-4` (2026-07-12,
`rosso-production-continuous-plan.md`) bu fikri biraz farklı somutlaştırıyor —
"Seç ve taşı" panelini üstten kaldırıp **Araçlar bölümüne kart** olarak
taşımayı öneriyor (bu dosyanın "section" ifadesinden biraz daha spesifik).
İki dosya aynı yönde ama farklı ayrıntı seviyesinde — çelişki değil, FAZ UI-4
daha güncel/detaylı versiyon sayılmalı. **Kod tarafında ikisi de henüz
uygulanmadı** — `/migrate` hâlâ bağımsız route (`src/app/(dashboard)/migrate/page.tsx`),
redirect'e çevrilmedi (2026-07-15 doğrulandı).

- [ ] `src/app/(dashboard)/playlists/page.tsx`: Taşı section'ı ekle
- [ ] `/migrate` rotası: yönlendirme (redirect) → `/playlists#tasi`
- [ ] Nav'dan "Taşı" kaldır, "Playlists" altında (sidebar'da alt-item veya badge)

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
- [ ] Bu dosya `docs/plans/implemented/ui-improvement-plan.md`'ye taşındı

---

## Sıralama & Öncelik

```
A (Token denetim) → B (Recap geliştirme) → D (bekleyen UI-1) → C (layout denetim) → E (kapanış)
```

B.2 (kapak görseli) önce migration gerektirdiği için B.1 ile paralel başlatılabilir.
D görevleri bağımsız; D.2 (dashboard istatistik) en yüksek öncelikli.

---

*Oluşturuldu: 2026-06-26 | Kaynak: oturum 21*
