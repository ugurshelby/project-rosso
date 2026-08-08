---
name: Playlist UI Redesign
overview: Spotify Kitaplık/playlist referansı ile Rosso'nun mevcut playlist listesi ve detay sayfaları arasındaki layout, yoğunluk ve mobil uyum farklarını teşhis eden; önce veri (P0 parser) engelini, ardından Canvas/Index ayrımına uygun iki yüzeyli UI yeniden tasarımını tanımlayan plan.
todos:
  - id: p0-parser
    content: "P0: Spotify playlist parser düzeltmesi + boş track temizliği (UI önkoşulu)"
    status: pending
  - id: detail-hero
    content: "Faz 1: PlaylistDetailHero + hero-first [id]/page layout + loading skeleton"
    status: pending
  - id: track-index
    content: "Faz 1: TrackTable → 56px Index satırları, sticky header, albüm thumb"
    status: pending
  - id: sync-collapse
    content: "Faz 1: SyncToggle accordion/sheet — varsayılan kapalı, inline style → CSS module"
    status: pending
  - id: library-toolbar
    content: "Faz 2: PlaylistLibraryToolbar (platform chip, arama, sıralama, grid/list toggle)"
    status: pending
  - id: responsive-grid
    content: "Faz 2: Mobil 3 kolon / masaüstü yoğun grid + list view satırları"
    status: pending
  - id: migrate-ux
    content: "Faz 2: Taşı bölümünü collapsible veya sekme ile ayır"
    status: pending
  - id: orphan-css
    content: "Faz 3: Orphan playlists.module.css birleştir veya sil; kapak fallback iyileştir"
    status: pending
  - id: verify-docs
    content: "Faz 4: build/test/lint + görsel QA + ui-improvement-plan ve log güncelle"
    status: pending
isProject: false
---

# Playlist UI Yeniden Tasarım Planı

**Tarih:** 2026-07-03  
**Kapsam:** `/playlists` (liste) ve `/playlists/[id]` (detay)  
**Referans görseller:** Efendim'in paylaştığı Spotify (masaüstü + mobil) ve Rosso (localhost + Vercel) ekran görüntüleri  
**Tasarım otoritesi:** [`docs/design/rosso-design-system.md`](docs/design/rosso-design-system.md) §4.3 (Canvas vs Index yoğunluk modu)

---

## 1. Teşhis Özeti

Rosso playlist sayfaları şu an **yönetim aracı** gibi davranıyor; Spotify ise **kütüphane keşif yüzeyi** gibi. En kritik üç sorun:

| Sorun | Kanıt (görsel) | Kod gerçeği |
|-------|----------------|-------------|
| **Mobilde aşırı büyük kartlar, düşük bilgi yoğunluğu** | Rosso mobil: tek sütun, kart neredeyse tam genişlik; ekranda ~1.5 playlist | [`playlists.module.css`](src/components/playlists/playlists.module.css) `.grid { minmax(220px, 1fr) }` — mobilde tek kolon, breakpoint yok |
| **Detayda müzik içeriği ikinci planda** | Amalfi: senkronizasyon kartı üstte; şarkı listesi altta, çoğu zaman yalnızca sıra numarası | [`[id]/page.tsx`](src/app/(dashboard)/playlists/[id]/page.tsx) sync bölümü hero'dan önce; `cover_url` / `description` çekilip **render edilmiyor** |
| **Liste sayfasında keşif araçları yok** | Spotify: filtre chip'leri, arama, sıralama, grid/liste görünümü | [`page.tsx`](src/app/(dashboard)/playlists/page.tsx) yalnızca alfabetik DB sırası + sabit grid |

**Önemli önkoşul (veri):** Prod ekran görüntülerinde şarkı satırlarında yalnızca `0–10` görünmesi büyük olasılıkla UI değil **P0 parser hatası**. [`2026-07-03-genre-artist-merkezli-bulgular-ve-tasarim.md`](docs/superpowers/plans/2026-07-03-genre-artist-merkezli-bulgular-ve-tasarim.md) Spotify `/playlists/{id}/items` yanıtında `item` anahtarının okunmamasını ve boş track kayıtlarını belgeliyor. **UI yenilemesinden önce bu düzeltme yapılmalı**; aksi halde detay sayfası testi yanıltıcı kalır.

```mermaid
flowchart TB
  subgraph spotify [Spotify Kitaplık]
    Toolbar[Filtre + Arama + Sırala + Görünüm]
    IndexSurface[Yoğun grid veya liste]
    DetailHero[Kapak + meta + birincil aksiyonlar]
    TrackIndex[56px satırlar + küçük kapak]
    Toolbar --> IndexSurface
    DetailHero --> TrackIndex
  end
  subgraph rosso_now [Rosso Bugün]
    StatBar[Stat bar]
    BigGrid[Seyrek grid]
    SyncFirst[Senkronizasyon kartı önce]
    SparseTracks[Seyrek / boş track satırları]
    StatBar --> BigGrid
    SyncFirst --> SparseTracks
  end
  subgraph rosso_target [Rosso Hedef]
    LibToolbar[Araç çubuğu]
    DenseGrid[2-3 kolon mobil / 4-6 masaüstü]
    Hero[Kapak hero + Rosso aksiyonları]
    CollapsedSync[Sync: katlanır / sheet]
    DenseTracks[Index track list 56px]
    LibToolbar --> DenseGrid
    Hero --> CollapsedSync
    Hero --> DenseTracks
  end
```

---

## 2. Spotify Ne Yapıyor — Rosso İçin Alınacak Dersler

Rosso bir **çalar değil**; Play/Shuffle kopyalanmaz. Aşağıdakiler **layout ve bilgi mimarisi** için referans:

### 2.1 Kitaplık listesi (Your Library)

| Spotify doğru yaptığı | Rosso'ya uyarlanması |
|----------------------|----------------------|
| **Filtre chip'leri** (Çalma Listeleri, Albümler…) | Platform chip'leri: Tümü · Spotify · YouTube Music · Apple Music (Rosso'nun gerçek verisi) |
| **Kitaplık içi arama** | İstemci tarafı `name` filtresi (başlangıç); ileride sunucu arama |
| **Sıralama menüsü** (Yakın tarihli, Alfabetik, Oluşturan) | `synced_at` desc (varsayılan), `name` asc, `track_count` desc |
| **4 görünüm modu** (kompakt liste, liste, grid, büyük grid) | **Faz 1:** Liste + grid. **Faz 2:** yoğunluk toggle (kompakt / rahat) |
| **Mobil 3 kolon grid** | `repeat(3, 1fr)` @ `<768px`; gap `8–12px` |
| **Masaüstü 6–9 kolon yoğun grid** | `repeat(auto-fill, minmax(140px, 1fr))` @ `≥1024px` |
| **Liste satırı:** 40px kapak + başlık + "Çalma listesi • Sahip" + tarih kolonu | 40px kapak + ad + `{n} şarkı • {platform}` + son sync |
| **Hover'da kapak üstü play** | Rosso: hover'da **platformda aç** veya **detaya git** (çalar yok) |
| **Pin / indirme ikonları** | Rosso: sync aktif rozeti, platform bağlantısı eksik uyarısı (mevcut `mismatchBadge` korunur) |

### 2.2 Playlist detay (Nowadays örneği)

| Spotify | Rosso hedefi |
|---------|--------------|
| Büyük kapak + kapaktan türetilen gradient header | `cover_url` hero; gradient `color-mix` ile Rosso token'larından |
| Başlık, açıklama, süre, oluşturan | `name`, `description`, `track_count`, `platform` badge |
| Birincil CTA satırı (Play, Shuffle) | **Rosso birincil:** "Platformda aç" + "Senkronize et" / sync durumu |
| İkincil pill'ler (Add, Edit…) | Sync ayarları **⋯ menü veya katlanır panel** — sayfanın gövdesini işgal etmez |
| Yoğun track listesi: küçük albüm kapağı + başlık + sanatçı | [`rosso-design-system.md`](docs/design/rosso-design-system.md) Index: **56px satır**, albüm thumb (varsa), başlık, sanatçı, süre |
| Mobilde header kompakt, liste hemen altında | Sync kartı mobilde **bottom sheet** veya accordion |

### 2.3 Responsive ilkeler

[`docs/design/foundations/mobile.md`](docs/design/foundations/mobile.md) + Spotify referansı:

- **Mobil liste:** 2–3 kolon grid veya tek kolon kompakt liste; kart yüksekliği ekranın %40'ını geçmemeli
- **Touch hedef:** min 44×44px (toolbar ikonları, satır menüleri)
- **Safe area:** mevcut [`dashboard-shell.module.css`](src/app/(dashboard)/dashboard-shell.module.css) alt nav boşluğu korunur
- **max-width:** shell `1100px` kalabilir; yoğunluk artışı kolon sayısıyla sağlanır, kart şişirilerek değil

---

## 3. Rosso'da Bugünkü Boşluklar (Kod Bazlı)

### Liste sayfası [`page.tsx`](src/app/(dashboard)/playlists/page.tsx)

- Sabit grid, görünüm değiştirme yok
- Platform filtresi / arama / sıralama UI yok (DB: `order('name')` only)
- **Kullanılmayan tasarım:** [`src/app/(dashboard)/playlists/playlists.module.css`](src/app/(dashboard)/playlists/playlists.module.css) (editorial stat bar, `platformStrip`, 2 kolon `playlistGrid` + `@640px` breakpoint) hiç import edilmiyor — ya entegre edilecek ya silinecek
- **Taşı bölümü** (`#tasi`) listenin altında tam genişlik; Spotify'da böyle bir blok kütüphaneyi böler → ayrı sekme veya collapsible section

### Detay sayfası [`[id]/page.tsx`](src/app/(dashboard)/playlists/[id]/page.tsx)

- `cover_url`, `description` SELECT'te var, UI'da yok
- SyncToggle tüm genişlikte, inline style ağırlıklı
- [`TrackTable`](src/components/playlists/track-table.tsx): albüm kapağı yok; satır yüksekliği design system 56px hedefinin altında; `album` alanı kullanılmıyor
- `[id]/loading.tsx` yok

### Tasarım sistemi uyumsuzluğu

Design system §4.3: **Canvas (özet) üstte, Index (liste) altta** — aynı ekranda karıştırma. Detay sayfası bugün Canvas sync kartını Index track listesinin üstüne bindiriyor; bu Spotify'ın playlist detayından da sapma.

---

## 4. Hedef Bilgi Mimarisi

```mermaid
flowchart TB
  subgraph listPage ["/playlists"]
    L1[PageHeader — Canvas]
    L2[LibraryToolbar — filtre arama sırala görünüm]
    L3[PlaylistGrid veya PlaylistList — Index]
    L4[MigrateSection — collapsible / sekme]
    L1 --> L2 --> L3 --> L4
  end
  subgraph detailPage ["/playlists/id"]
    D1[PlaylistHero — kapak meta aksiyonlar Canvas]
    D2[TrackList — Index 56px sticky header]
    D3[SyncDrawer — katlanır veya sheet]
    D1 --> D2
    D1 -.-> D3
  end
```

**Rosso'ya özgü korunacaklar:** platform micro-logo, mismatch badge, MigrateClient, SyncToggle mantığı — yalnızca **yerleşim ve yoğunluk** değişir.

---

## 5. Uygulama Fazları

### Faz 0 — Veri engeli (P0, worker)

UI'dan bağımsız ama **bloklayıcı**:

- `worker/app/services/spotify_playlists.py`: `item.get("item") or item.get("track")`
- Boş track insert guard + çöp veri migration
- Referans: genre planı Bölüm P0

### Faz 1 — Detay sayfası (en görünür sorun)

**Yeni / güncellenecek bileşenler:**

| Bileşen | Dosya | İş |
|---------|-------|-----|
| `PlaylistDetailHero` | `src/components/playlists/playlist-detail-hero.tsx` | Kapak, başlık, açıklama, platform badge, track sayısı, "Platformda aç" linki |
| `PlaylistTrackList` | `track-table.tsx` genişletme veya yeniden ad | 56px satır, sticky `# / Başlık / Süre` header, albüm thumb placeholder |
| `SyncPanel` | `sync-toggle.tsx` sarmalayıcı | Varsayılan **kapalı** accordion; mobilde sheet trigger |
| Detay layout | `[id]/page.tsx` | Hero → TrackList → Sync (altta veya yan panel) |
| Stil | `playlist-detail.module.css` | Inline style'ları kaldır |
| Loading | `[id]/loading.tsx` | Hero + 8 skeleton satır |

**Track satırı hedef kolonları (masaüstü):**

`40px thumb | 32px # | 1fr başlık+sanatçı | 1fr albüm (opsiyonel) | 48px süre`

Mobil: albüm kolonu gizlenir; süre sağda kalır.

### Faz 2 — Liste sayfası toolbar + responsive grid

**Yeni bileşen:** `PlaylistLibraryToolbar` (`src/components/playlists/playlist-library-toolbar.tsx`)

- Platform chip'leri (client state)
- Arama input (debounced filter)
- Sıralama dropdown
- Görünüm toggle: grid | list
- Tercih: `localStorage` `rosso:playlist-view`

**Grid breakpoint'leri** — [`playlists.module.css`](src/components/playlists/playlists.module.css) güncelleme:

```css
/* hedef özet */
.gridCompact { repeat(3, 1fr); gap: 8px; }        /* mobil */
@media (min-width: 640px)  { repeat(4, 1fr); }
@media (min-width: 1024px) { repeat(auto-fill, minmax(140px, 1fr)); }
.listView    { flex column; gap: 0; }             /* 56px satırlar */
```

**Liste görünümü satırı:** Spotify list view ile aynı bilgi yoğunluğu — küçük kapak, iki satır metin, sağda sync tarihi.

**Migrate bölümü:** `details/summary` veya sekme ("Kütüphane" | "Taşı"); varsayılan Kütüphane açık.

### Faz 3 — Görsel kalite ve etkileşim

- Kapak fallback: platform renkli gradient + Music ikon (placeholder sayı yerine)
- Kart hover: `prefers-reduced-motion` guard'lı hafif lift (mevcut motion korunur)
- Orphan [`app/.../playlists.module.css`](src/app/(dashboard)/playlists/playlists.module.css): editorial stat bar **birleştir** veya **sil** (drift önleme)
- Albüm kapağı: `tracks.album_image_url` varsa detay listesinde göster (Recap TopList pattern'i)
- `ui-improvement-plan.md` D.5 maddelerini tamamlandı olarak işaretle

### Faz 4 — Doğrulama

- `npm run build` · `type-check` · `test` · `lint`
- Görsel kontrol: iPhone 14 Pro Max + 1280px masaüstü (Efendim'in referans cihazları)
- Erişilebilirlik: toolbar `role="toolbar"`, görünüm toggle `aria-pressed`, liste `aria-sort`
- [`ui-improvement-plan.md`](docs/plans/active/ui-improvement-plan.md) ve [`rosso-production-continuous-plan.md`](docs/plans/active/rosso-production-continuous-plan.md) güncelle

---

## 6. Dokunulacak Dosyalar (özet)

| Dosya | Değişiklik |
|-------|------------|
| [`src/app/(dashboard)/playlists/page.tsx`](src/app/(dashboard)/playlists/page.tsx) | Toolbar, view state, migrate collapsible |
| [`src/app/(dashboard)/playlists/[id]/page.tsx`](src/app/(dashboard)/playlists/[id]/page.tsx) | Hero-first layout |
| [`src/components/playlists/playlists.module.css`](src/components/playlists/playlists.module.css) | Breakpoints, list view, 56px track rows |
| [`src/components/playlists/playlist-card.tsx`](src/components/playlists/playlist-card.tsx) | Kompakt kart varyantı (grid yoğun mod) |
| [`src/components/playlists/track-table.tsx`](src/components/playlists/track-table.tsx) | Index satır sistemi |
| **Yeni:** `playlist-library-toolbar.tsx`, `playlist-detail-hero.tsx`, `playlist-detail.module.css` | |
| [`src/app/(dashboard)/playlists/[id]/loading.tsx`](src/app/(dashboard)/playlists/[id]/loading.tsx) | Yeni |
| [`docs/plans/active/ui-improvement-plan.md`](docs/plans/active/ui-improvement-plan.md) | Playlist UI fazı ekle |
| [`logs/2026-07-03.md`](logs/2026-07-03.md) | Uygulama sonrası log |

**Dokunulmayacak:** `docs/platform-dev-docs/spotify zip/` arşivi, playback/mini-player (Rosso kapsamı dışı).

---

## 7. Başarı Kriterleri

1. **Mobil:** 390px genişlikte en az **6 playlist** grid modunda görünür (3×2)
2. **Masaüstü:** 1280px'de en az **4 kolon** yoğun grid veya liste modunda 10+ satır fold üstünde
3. **Detay:** Kapak hero + şarkı listesi fold üstünde; sync ayarları tek tıkla açılır, varsayılan kapalı
4. **Track satırı:** Başlık + sanatçı + süre görünür (P0 sonrası gerçek veriyle)
5. **Design system:** Index satırları 56px; Canvas/Index ayrımı korunur
6. **Sıfır regresyon:** migrate, sync-toggle API, mevcut testler yeşil

---

## 8. Bilinçli Spotify'dan Sapmalar

| Spotify özelliği | Rosso kararı |
|------------------|--------------|
| Play / Shuffle / mini-player | Yok — Rosso analitik + sync aracı |
| Podcast / Album filtreleri | Yok — yalnızca playlist + platform |
| Klasör (folder) grid kutusu | Sonraki iterasyon (DB'de folder yok) |
| Yeşil accent | Rosso amber accent (`--color-accent`) korunur |
| Sidebar kitaplık | Rosso dashboard sidebar + mobil bottom nav mevcut yapı |

---

## 9. Riskler

- **P0 parser gecikirse:** UI yenilense bile detay boş görünür — Faz 0 paralel veya önce
- **Orphan CSS birleştirme:** Editorial stat bar ile mevcut stat bar çakışabilir; tek stat bar tasarımı seçilmeli
- **Client toolbar + server list:** İlk aşamada tüm playlist'ler SSR, filtre/sıralama client-side; 500+ playlist'te sanal liste (Faz 2+)

**Önerilen uygulama sırası:** Faz 0 → Faz 1 (detay) → Faz 2 (liste) → Faz 3 → Faz 4
