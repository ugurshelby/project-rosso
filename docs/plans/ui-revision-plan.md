# UI Revision Plan — Landing · Auth · Dashboard · Mesajlaşma · Playlist · Recap · Journey

> **Amaç:** Rosso'nun kullanıcıya görünen yüzeylerinde (landing, auth, taste,
> settings, data, mesajlaşma, playlist, recap story-deck, journey) desktop
> ve bileşen tasarımlarını sinematik dile uyumlu hale getirmek.
>
> **Otorite katmanları:**
> - Landing / Auth → `docs/design/katmanlar/landing-design.md`
> - Dashboard (taste, settings, data) → `docs/design/katmanlar/dashboard-design.md`
>
> **Durum (2026-08-06):** Efendim'in açık kararları KAPANDI — üç madde karara
> bağlandı, biri (avatar) konusuz çıktı.
>
> **Biten:** B-1 · C-1 · D-1 · E-1,2 · F-0,1,2 · G-0,1,2,3,4 · H-0,3,4 ·
> I-0,1,2,3,4 · A-0.2, A-0.3, A-1, A-3, A-5, A-6
>
> **Kalan — kodu yazılacak, karar beklemiyor:**
>
> | # | Faz | Karar (2026-08-06) |
> |---|---|---|
> | 1 | **A-FAZ 7 — Vitrin yatay swipe** | 🔴 YENİ. Efendim: *"vitrin ekranları scroll ile değişme özelliğinden vazgeçelim."* Dikey scroll'a bağlı scrub → **otomatik ilerleyen yatay carousel**. Aşağıda tam tarif. |
> | 2 | **H-FAZ 1** (manifesto kart 2) | ✅ **A — Tek kahraman** seçildi, **ortaya hizalı**. |
> | 3 | **A-FAZ 0.1 · A-2 · A-4** | ✅ Konusuz — avatarlar `test-fixtures/`'ta ZATEN VAR (ölçüldü: 15 erkek + 15 kadın, her birinde 2 fotoğraf). 4'ü `public/`'e kopyalanmış durumda. |
>
> **Görsel doğrulama:** tüm uygulanan yüzeyler Efendim'in ekran
> görüntüsüyle denetlenecek (§5.2 — tarayıcı gözle görülemez).
>
> **Önceki dosya:** `06-landing-vitrin-responsive-plan.md` (bu dosyaya birleştirildi)

---

## Kuzey yıldızı (tüm bölümler)

1. **Responsive parity:** Desktop ne kadar sinematikse mobil/tablet de öyle — cihaza
   özel layout kabul edilir, kalite düşürülmez.
2. **Sinematik dil:** Düz tek renk yerine katmanlı ışık, gradyan, cam yüzey; neon
   vurgu **ölçülü** (dashboard'da kullanıcı paleti, landing'de silver/rose/violet).
3. **Anlatı doğruluğu:** Mockup'lar gerçek ürünü yansıtır; vibe kartı profil fotoğrafı
   olarak kullanılmaz.
4. **İşlev netliği:** Ayarlar kartı gereksiz yönlendirme yapmaz; inline düzenleme
   tercih edilir.
5. **Erişilebilirlik:** Kontrast ≥ 4.5:1 · `prefers-reduced-motion` korunur.

---

# BÖLÜM A — Landing (Vitrin & Hero)

## Teşhis özeti

### Ortak (mobil)

| Kod | Sorun |
|-----|--------|
| O1 | Alt sabit nav içeriği örtüyor |
| O2 | Vitrin `100dvh` içinde mockup + copy sığmıyor |
| O3 | Story rail üstte sıkışık |

### Hero

| Kod | Sorun |
|-----|--------|
| H1 | "ROSSO" sağdan kesiliyor |
| H2 | Sol dikey şerit kopuk |
| H3 | Marquee kenarlardan kesik |
| H4 | Features nav altında kalıyor |
| E6 | Mobilde `floatCards` tamamen gizli |

### Vitrin mockup'ları

| Kod | Sorun |
|-----|--------|
| E3/K1 | Keşfet: devasa profil, vibe kartı, halka bozuk, mobil patlamış |
| E4 | Taste mockup zayıf — gerçek taste zenginliği yok |
| E1/E2 | Profil/Mesajlar mockup: avatar yok, butonlar zayıf |
| E5/J1/J2 | Journey: tür overlap, hayalet metin, niche parçalar |
| L1/L2 | Playlists: boş kapak, grid çakışması |
| E7/E8 | Scroll animasyonu soluk crossfade; vitrin merkez hizası zayıf |

---

## A-FAZ 0 — Landing altyapı

### 0.1 — Avatar varlıkları (`test-fixtures` → `public`) — ✅ KONUSUZ

- [x] `public/marketing/fixtures/avatars/` — selin, emre, deniz, kaan kopyala
- [x] `MOCK_AVATARS` sabiti; vibe URL'lerini profil alanlarından ayır

⚠ **"Repoda gerçek profil fotoğrafı YOK" maddesi BAYATMIŞ** (ölçüldü 2026-08-06,
Efendim uyardı). `test-fixtures/` altında **15 erkek + 15 kadın** profil klasörü
var, her birinde 2 fotoğraf (`<isim>.jpg`, `<isim>-2.jpg`). Dördü zaten
`public/marketing/fixtures/avatars/`'a kopyalanmış (selin, emre, deniz, kaan).

→ A-FAZ 2 (Keşfet) ve A-FAZ 4 (Profil/Mesajlar) için **beklenecek bir şey yok**;
daha fazla yüz gerekirse aynı klasörden kopyalanır.

### 0.2 — Nav offset + vitrin merkezleme

- [x] `--marketing-bottom-nav-offset` token (`marketing.module.css`)
- [x] `.stickyStage` grid merkezleme (`recap-journey-scroll.module.css`)

### 0.3 — Slide+fade scroll animasyonu (E7)

**Dosyalar:** `scrolly-timeline.ts` · `RecapJourneyScroll.tsx`

- [x] `sceneExitY` / `sceneEnterY` / `sceneFade` fonksiyonları
- [x] Mockup yukarı kayarak solar; yenisi alttan girer; copy senkron
- [x] Sahne sızıntısı fix (J2) — sceneLayer/mockupStage overflow + isolation

---

## A-FAZ 1 — Hero responsive (H1–H4, E6)

**Dosya:** `marketing.module.css` · `page.tsx`

- [x] `.heroTitle` mobil clamp + letter-spacing düzelt
- [x] Tablet: `floatCards` ölçekli göster
- [x] Mobil: horizontal scroll-snap mini kart şeridi (önerilen)
- [x] Marquee mask + sol şerit mobil ayarı

---

## A-FAZ 2 — Keşfet mockup sıfırdan (E3, K1)

**Dosyalar:** `showcase-mockups.tsx` · `showcase-mockups.module.css` · `product-showcase.ts`

- [x] Vibe kartı + `discoverAffinityRing` kaldır
- [x] Avatar + kulvar pill'leri + filtre chip şeridi + compact öneri kartları
- [x] Container kuralları sadeleştir; mobil tek sütun

---

## A-FAZ 3 — Taste mockup (E4)

- [x] Kimlik bandı + Şu An / Değişmeyenler + kompakt Tür DNA şeridi
- [x] Gerçek track kapakları; büyük vibe `ArtFrame` kaldır

---

## A-FAZ 4 — Profil + Mesajlar mockup (E1, E2)

- [x] `profileHeroBand` yeniden tasarım; yatay Mesaj/Takip butonları
- [x] Mesajlar: avatar, `%87 uyum` pill, ortak sanatçı kapakları görünür

---

## A-FAZ 5 — Journey + Playlists (E5, J1, L1, L2)

- [x] Popüler parça örnekleri (Blinding Lights, Levitating, vb.)
- [x] Journey tür bar overlap fix
- [x] Playlists boş kapak + transfer queue çakışması

---

## A-FAZ 6 — Tablet + copy cilası

- [x] Vitrin tablet düzeni; copy line-clamp; nav offset tablet=0

---

## 🔴 A-FAZ 7 — Vitrin: dikey scroll scrub → YATAY OTOMATİK CAROUSEL

> **Efendim'in kararı (2026-08-06):** *"Vitrin ekranları scroll ile değişme
> özelliğinden vazgeçelim. Vitrin section'u otomatik, tık tık diye belli bir
> zaman aralığında — birkaç saniyede bir — kendiliğinden sağa kaydırılır.
> İsterse şık butonlar ile kullanıcı sağ veya soldaki page'e geçer. Yani dikey
> scroll'a bağlı değil, yatay swipe ile olur."*

**Neden:** A-FAZ 0–6 boyunca vitrin defalarca elden geçti ama Efendim
istediği kaliteye ulaşamadı. Sorun tek tek mockup'larda değil, **etkileşim
modelinde**: dikey scroll'a bağlı scrub sahneyi kullanıcının kaydırma hızına
teslim ediyor — kompozisyon asla "oturmuş" görünmüyor. Karar: sahneyi
scroll'dan **kopar**, kendi ritmine kavuştur.

### Mevcut mimari (ölçüldü 2026-08-06)

| Dosya | Rol | A-FAZ 7'de |
|---|---|---|
| `RecapJourneyScroll.tsx` | `useScroll` + pin + 8 sahne scrub | 🔴 Etkileşim katmanı **yeniden yazılır** |
| `scrolly-timeline.ts` | saf fonksiyonlar (`canvasBackground`, `accentAtProgress`, `mixHex`, `sceneFade`…) | ✅ **KORUNUR** — renk geçişi ve fade eğrileri aynen kullanılır |
| `scrolly-timeline.test.ts` | mevcut testler | ✅ Korunur; yeni carousel için ayrı test |
| `showcase-mockups.tsx` | 8 mockup | ✅ Dokunulmaz |
| `product-showcase.ts` | sahne verisi (`canvas`, `accent`, `module`, copy) | ✅ Dokunulmaz |

⚠ **`scrolly-timeline.ts` SİLİNMEZ.** İçindeki `mixHex` / `canvasBackground` /
`accentAtProgress` tam da Efendim'in istediği *"arka plan zarif bir şekilde
geçişli biçimde değişmeli"* işini yapıyor. Girdisi `progress` (0→1) — bu değer
artık scroll'dan değil, **aktif sahne indeksinden** türetilir. Fonksiyonlar saf
olduğu için değişiklik gerekmez; yalnız çağıran taraf değişir.

### 7.1 — Etkileşim modeli

- [ ] `pinSection` (sticky + `--scene-count` yüksekliği) **kaldırılır** — bölüm
      artık normal akışta, tek viewport yüksekliğinde
- [ ] Aktif sahne `useState<number>` ile tutulur (0…7)
- [ ] **Otomatik ilerleme:** her **5 sn**'de bir sağa geçer, sona gelince başa
      döner (döngüsel)
- [ ] Sonsuz döngü: sahne 7 → sahne 0 (kullanıcı "bitti" hissi almasın)

### 7.2 — Otomatik ilerlemenin durma kuralları (zorunlu)

Karusel kullanıcıyı **kovalamaz**. Şu hâllerde timer durur:

- [ ] Kullanıcı ok butonuna basınca veya swipe yapınca → timer **sıfırlanır**
      (hemen kaymasın, tam 5 sn daha dursun)
- [ ] Bölüm viewport dışındayken → timer **hiç çalışmaz** (`IntersectionObserver`;
      mevcut `preloadShowcaseImages` gözlemcisi zaten var, genişletilir)
- [ ] Sekme arka plandayken → timer durur (`document.visibilitychange`)
- [ ] `prefers-reduced-motion` → **otomatik ilerleme YOK**; yalnız butonlar
      çalışır, geçişler anlık (mevcut `reduced` dalı bu davranışa uyarlanır)
- [ ] Fare bölümün üstündeyken (`pointer: fine`) → timer duraklar
- [ ] Klavye odağı bölüm içindeyken → timer duraklar (okuyan kullanıcıyı kesme)

### 7.3 — Geçiş animasyonu (Efendim'in tarifi)

> *"Mockup ekranı, yanındaki yazılar vs hep birlikte uyum içinde diğer sayfaya
> geçiş için uygun animasyonla değişmeli. Smooth ve akıcı."*

- [ ] **Yön duyarlı:** sağa geçişte yeni sahne SAĞDAN girer, eski SOLA çıkar;
      geriye geçişte tersi. (Mevcut `sceneExitY`/`sceneEnterY` dikey mantığının
      yatay kardeşi: `sceneExitX` / `sceneEnterX` — aynı dosyaya eklenir, aynı
      saf fonksiyon deseniyle, testli.)
- [ ] **Mockup + copy TEK KOMPOZİSYON** hareket eder — ikisi aynı yönde, copy
      biraz daha kısa mesafe (parallax derinliği; `SCRUB_DEPTH` korunur)
- [ ] Spring: mevcut dil (`380/34`) korunur — Rosso'nun her yerinde aynı yay
- [ ] Geçiş süresi ~600–700ms; 5 sn'lik bekleme buna dahil değil
- [ ] Aynı anda yalnız 2 sahne görünür (giden + gelen) — `sceneMountWindow`
      mantığı indeks tabanlı hâle gelir

### 7.4 — Arka plan geçişi

> *"Arka plan rengi vs her ekran farklı olacağından bir sayfadan diğerine
> geçerken arka plan zarif bir şekilde geçişli biçimde değişmeli."*

- [ ] `canvasBackground` + `accentAtProgress` **aynen kullanılır**; girdi
      `progress` artık `useSpring`/`useMotionValue` ile aktif indekse yumuşatılır
      (`index / (SCENE_COUNT - 1)`)
- [ ] Renk geçişi mockup geçişiyle **aynı süreyi** paylaşır (senkron)
- [ ] `canvasVignette` · `canvasGrain` · `sharedOrb` korunur — orb artık
      indeks tabanlı sürüklenir

### 7.5 — Butonlar (her cihaz tipi için özel)

> *"Butonlar her cihaz tipi için özel olmalı, yatay kaydırmaya uygun olmalı."*

| Cihaz | Kontrol |
|---|---|
| **Desktop** (`pointer: fine`) | Sahnenin sol/sağ **dışında** dikey ortalanmış yuvarlak cam butonlar (`‹` `›`). Hover'da accent glow. Sahneyi örtmez. |
| **Tablet** | Aynı butonlar, sahneye daha yakın; dokunma hedefi **min 44×44px** |
| **Mobil** | Ok butonları sahnenin **altında**, nokta göstergesiyle aynı satırda — yanlarda yer yok. Asıl etkileşim **swipe**. |

- [ ] **Swipe:** tüm dokunmatik cihazlarda yatay sürükleme (mevcut `motion/react`
      `drag="x"` + `dragConstraints`); eşik aşılırsa geçer, aşılmazsa geri yaylanır
- [ ] ⚠ **Dikey scroll'u ÇALMAZ:** yatay sürükleme yalnız yatay niyet belirginse
      yakalanır (`dragDirectionLock`) — kullanıcı sayfayı aşağı kaydırabilmeli
- [ ] **Klavye:** bölüm odaktayken `←` / `→` sahne değiştirir
- [ ] İlk sahnede `‹` ve son sahnede `›` **devre dışı değil** — döngüsel

### 7.6 — Gösterge (mevcut `storyRail` yerine)

- [ ] Mevcut `storyRailFill` (scroll'a bağlı ilerleme çubuğu) → **nokta dizisi**
      (8 nokta; aktif olan accent renginde ve geniş)
- [ ] Noktalar **tıklanabilir** — doğrudan o sahneye atlar
- [ ] `stepCounter` (`03/08`) korunabilir, noktaların yanında mono
- [ ] Otomatik ilerleme açıkken aktif nokta **5 sn'lik ilerleme halkası** çizer
      (kullanıcı ne zaman geçeceğini bilsin; `reduced-motion`'da halka yok)

### 7.7 — Erişilebilirlik (yeni yüzey — 4 boşluk denetimi)

- [ ] `role="region"` + `aria-roledescription="carousel"` + `aria-label`
- [ ] Ok butonları ve noktalar gerçek `<button>` — `aria-label` Türkçe
      ("Sonraki modül", "3. modüle git")
- [ ] Aktif sahne `aria-hidden={false}`, diğerleri `true` — ⚠ mevcut kodda bu
      dinamik bağlanmıştı (2026-07-31 düzeltmesi), **korunmalı**
- [ ] `aria-live="polite"` yalnız modül etiketinde (mevcut `scrubBadge` deseni)
- [ ] **Focus ring:** ok butonları ve noktalarda görünür (§ 4 boşluk dersi)
- [ ] Otomatik ilerleme kullanıcı odaktayken durur → WCAG 2.2.2 (Pause/Stop)

### 7.8 — Temizlik

- [ ] `pinSection` yüksekliği (`--scene-count` × 100vh) kalkınca **sayfa
      belirgin kısalır** — sonraki bölümle arası boşluk yeniden ölçülür
- [ ] `recap-journey-scroll.module.css`: `stickyStage` / `storyRail*` /
      `scrollCue` ("Kaydır" ipucu) **kaldırılır** — artık yanlış yönlendirme
- [ ] `bridgeHead` metni güncellenir: *"Aşağı kaydır"* → yatay dile uygun
      (ör. *"Sekiz modül, tek hikâye"* başlığı kalır; alt satır değişir)
- [ ] `preload-showcase-images.ts` korunur — komşu sahne önden yüklenir

### 7.9 — Doğrulama

| Adım | Beklenen |
|---|---|
| Sayfa açılır, vitrine gelinir | 5 sn sonra kendiliğinden 2. sahneye geçer |
| Sağ oka basılır | Anında geçer, timer sıfırlanır |
| Mobilde sola swipe | Sahne değişir; dikey scroll bozulmaz |
| Bölüm ekrandan çıkar | Otomatik ilerleme durur (arka planda dönmez) |
| `prefers-reduced-motion` | Otomatik ilerleme yok, butonlar çalışır |
| Klavye `→` | Sahne değişir, focus ring görünür |
| 8. sahnede `›` | 1. sahneye döner |
| Arka plan | Her geçişte mockup'la senkron, zarif renk geçişi |

**Regresyon:** `scrolly-timeline.test.ts` geçer · yatay scroll YASAK (§ feedback)
· `npm run type-check` · `lint` · `build`.

---

# BÖLÜM B — Auth (Login)

## Teşhis

| Kod | Sorun | Kök neden |
|-----|--------|-----------|
| AU1 | `leftPanelPreview` kolaj kutuları boş | `previewTile` yalnızca CSS gradient `<span>` — **gerçek görsel yok** |
| AU2 | Kolaj "recap hissi" vermiyor | Albüm kapağı URL'leri bağlanmamış |

**Etkilenen DOM:** `auth-shell.tsx` → `.leftPanelPreview` → `.previewCollage` →
`.previewTile[0–3]`

---

## B-FAZ 1 — Login sol panel recap kolajı (AU1, AU2)

**Dosyalar:** `auth-shell.tsx` · `auth.module.css` · (yeni) `src/lib/marketing/auth-preview.ts`

### 1.1 — Görsel veri

- [x] `AUTH_PREVIEW_COVERS` sabiti — 4 gerçek albüm kapağı (Spotify CDN veya
      `public/marketing/fixtures/recap-covers/`):
  - Öneri: Mac DeMarco, Tame Impala, M83, Radiohead (mevcut vitrin CDN'leriyle uyumlu)
- [x] `previewTile` → `<img>` veya `background-image` ile kapak; `alt=""` dekoratif

### 1.2 — Markup

```tsx
{AUTH_PREVIEW_COVERS.map((src) => (
  <span key={src} className={styles.previewTile}>
    <img src={src} alt="" decoding="async" draggable={false} />
  </span>
))}
```

### 1.3 — CSS

**Dosya:** `auth.module.css`

- [x] `.previewTile img`: `width/height 100%`, `object-fit: cover`, `border-radius` inherit
- [x] Gradient fallback yalnızca img yüklenene kadar (`background` korunur)
- [x] `previewPulse` animasyonu korunur (opacity tile üzerinde, img'de değil)
- [x] Kontrast: meta metin (`Uykusuz Indie Ayı`) kolaj üstünde okunaklı kalır

### 1.4 — Doğrulama

- [x] `/login` desktop: 4 kapak görünür
- [x] `/register` aynı shell — kolaj tutarlı
- [x] Mobil (lg altı sol panel gizliyse): form tarafı etkilenmez

---

# BÖLÜM C — Dashboard Taste (Genre DNA)

## Teşhis

| Kod | Sorun |
|-----|--------|
| GD1 | Kartlar düz `color-mix` tint — sinematik değil |
| GD2 | Renkler neon/gradyan değil; derinlik yok |
| GD3 | Açık (expanded) panel: rakamlar küçük (`accordionVal` ~xs), tipografi zayıf |
| GD4 | `tapHint` 9px — okunaksız |
| GD5 | Mobil: #1 kart genişlerken accordion sıkışık |

**Referans ekran:** Efendim `/taste` Genre DNA mobil + desktop screenshot'ları.

**Otorite:** `dashboard-design.md` — glass yalnız yükselen yüzeylerde; Genre DNA
**yükselen kart** sayılır → cam + neon glow uygun.

---

## C-FAZ 1 — Genre DNA sinematik yenileme (GD1–GD5)

**Dosyalar:** `genre-dna.tsx` · `genre-dna.module.css`

### 1.1 — Kart yüzeyi (kapalı)

Her tile `--genre-color` ile:

- [x] Arka plan: çok katmanlı radial gradient
  ```css
  background:
    radial-gradient(ellipse 80% 60% at 20% 0%,
      color-mix(in srgb, var(--genre-color) 28%, transparent), transparent 55%),
    radial-gradient(ellipse 60% 50% at 100% 100%,
      color-mix(in srgb, var(--genre-color) 12%, transparent), transparent 50%),
    color-mix(in srgb, var(--genre-color) 8%, var(--color-bg-elevated));
  ```
- [x] `backdrop-filter: blur(12px)` + ince border `color-mix(genre, white 12%)`
- [x] Üst kenar: 2px neon çizgi → `box-shadow: 0 0 20px color-mix(genre 35%)`
- [x] Hover: `translateY(-2px)` + glow güçlenir

### 1.2 — Tipografi (kapalı)

- [x] `.genrePercent`: `font-size: var(--text-sm)` → mobilde `var(--text-base)`;
      `#1` kartta `clamp(1.25rem, 4vw, 1.75rem)` (Bebas veya display mono)
- [x] `.genreName`: semibold korunur; `#1` büyük kalır
- [x] `.genreRank`: min 11px

### 1.3 — Açık panel (accordion)

- [x] `.accordionPanel`: cam katman — `background` genre glow + `border-top` neon
- [x] `.accordionVal`: `font-size: var(--text-base)` · `font-weight: 700` ·
      `font-variant-numeric: tabular-nums` · genre rengi
- [x] `.accordionKey`: `var(--text-sm)` · kontrast artır
- [x] Grid: 3 satır → mobilde 2+1 veya stack; padding `var(--space-5)`
- [x] Açılış animasyonu: `grid-template-rows: 0fr → 1fr` veya `max-height` transition
      (`prefers-reduced-motion`: anında)

### 1.4 — Layout

- [x] Mobil grid: tek sütun stack (3-col desktop korunur)
- [x] `#1` span-2 mobilde kaldırılabilir — tüm kartlar eşit genişlik, sıra korunur
- [x] `tapHint` → `var(--text-xs)` min 12px; "detay" yerine ikon + metin opsiyonel

### 1.5 — Doğrulama

- [x] 6 tür kartı — her biri kendi renginde neon hissi
- [x] Expanded hip-hop: 50.530 sayısı bir bakışta okunur
- [x] Kontrast WCAG spot-check (en açık genre: pop/amber)

---

# BÖLÜM D — Dashboard Settings (Hesap kartı)

## Teşhis

| Kod | Sorun |
|-----|--------|
| ST1 | `heroBand` içinde isim/handle koyu zemin üstünde kontrast düşük (mobil screenshot) |
| ST2 | `bio` gereksiz — kart amacı dışı |
| ST3 | "Fotoğraf ve adı profilde düzenle" → `/profile` yönlendirmesi gereksiz |
| ST4 | Kart işlevi belirsiz — hedef: **görünen ad**, **şifre**, **çıkış** |

**Mevcut:** `account-summary.tsx` — heroBand + bio + editLink + SignOutButton

---

## D-FAZ 1 — Hesap kartı yeniden kurgu (ST1–ST4)

**Dosyalar:** `account-summary.tsx` · `account-summary.module.css` ·
`settings/page.tsx` · (yeni) `display-name-field.tsx` · mevcut `/update-password` veya inline form

### 1.1 — Kaldır

- [x] `bio` prop ve `<p className={styles.bio}>` render'ı
- [x] `editLink` → `/profile` linki ve Pencil ikonu
- [x] `settings/page.tsx`'ten `bio` fetch'i karttan kopar (profil sayfasında kalır)

### 1.2 — Hero band sadeleştirme

- [x] Avatar: salt okunur (fotoğraf düzenleme **profil sayfasında** — küçük not:
      "Fotoğrafını profilinden değiştirebilirsin" `var(--text-tertiary)` tek satır, link değil)
- [x] `heroBand`: progressive blur korunur ama metin kontrastı fix:
      - `.name` → `#fff` veya `var(--color-text-primary)` + `text-shadow`
      - `.username` → `var(--color-text-secondary)` min 4.5:1
- [x] Avatar + kimlik yatay hizalı; gereksiz yükseklik azalt

### 1.3 — Görünen ad — inline düzenleme

- [x] `DisplayNameField` client bileşeni:
      - Varsayılan: isim + küçük "Düzenle" text button
      - Tıklanınca: input + Kaydet / İptal
      - API: mevcut profil güncelleme yolu (`social_profiles.display_name` veya
        `user_metadata` — kodda hangi otorite varsa onu kullan, yeni endpoint açma)
- [x] `@username` salt okunur (bu kartta değişmez)

### 1.4 — Şifre güncelleme

- [x] Kart içinde satır: "Şifre" → link/button → `/update-password` **veya** inline
      expand (mevcut auth akışıyla uyumlu — tercih: `/update-password` tek satır link,
      yeni form icat etme)
- [x] Copy: "Şifreni güncelle" — ghost button stili

### 1.5 — Çıkış

- [x] `SignOutButton` en altta; üstünde ince divider

### 1.6 — Kart yapısı (hedef)

```
┌─ HESAP / Profil ─────────────────────┐
│ [avatar]  Uğur Acıelma               │
│           @ugur                      │
│ Fotoğrafını profilinden değiştir.   │  ← bilgi, link değil
├──────────────────────────────────────┤
│ Görünen ad    [Uğur Acıelma] [Düzenle]│
│ Şifre         [Güncelle →]           │
├──────────────────────────────────────┤
│ Çıkış yap                            │
└──────────────────────────────────────┘
```

### 1.7 — Doğrulama

- [x] Desktop + mobil settings: isim okunur, bio yok, profile link yok
- [x] Display name kaydet → sayfa refresh'te kalıcı
- [x] Şifre linki `/update-password` açıyor

---

# BÖLÜM E — Dashboard Data (Platform bağlantıları)

## Teşhis

| Kod | Sorun |
|-----|--------|
| DT1 | Desktop: tek Spotify kartı `grid 3-col` içinde solda — sağda boş alan |
| DT2 | Spotify yeşili (`#1DB954`) çok soluk — marka tanınmıyor |
| DT3 | Kart sinematik glass değil — düz elevated yüzey |

**Etkilenen:** `platform-connections-grid.tsx` · `platform-connections-grid.module.css` ·
`platform-connection-card.tsx`

---

## E-FAZ 1 — Platform grid responsive (DT1)

**Dosya:** `platform-connections-grid.module.css`

- [x] `.grid` → `grid-template-columns: repeat(auto-fit, minmax(280px, 1fr))`
      (3 sabit kolon yerine)
- [x] Tek platform (şu an yalnız Spotify): kart **tam genişlik** veya `max-width: 480px`
      + `justify-self: start` — boş alan bilinçli
- [x] Alternatif (Efendim tercihine bağlı): tek kart ortada `max-width: 560px; margin: 0 auto`
- [x] Mobil: `1fr` (mevcut) — değişiklik yok

---

## E-FAZ 2 — Spotify kartı sinematik glass (DT2, DT3)

**Dosyalar:** `platform-connections-grid.module.css` · `platform-connection-card.tsx`

### 2.1 — Spotify-specific connected stili

`.cardConnected` Spotify için güçlendir:

- [x] `--platform-color: #1DB954` korunur
- [x] Arka plan:
  ```css
  background:
    radial-gradient(ellipse 90% 70% at 0% 0%,
      rgba(29, 185, 84, 0.22), transparent 55%),
    radial-gradient(ellipse 60% 50% at 100% 100%,
      rgba(29, 185, 84, 0.08), transparent 50%),
    color-mix(in srgb, #1DB954 6%, var(--color-bg-elevated));
  ```
- [x] `backdrop-filter: blur(16px) saturate(1.2)`
- [x] Border: `1px solid color-mix(#1DB954 35%, transparent)`
- [x] `cardGlow`: sağ üst yeşil orb büyüt (`120px`), opacity artır
- [x] İkon kutusu: Spotify yeşili arka plan `%18`, nota yeşil

### 2.2 — Tanınabilirlik testi

- [x] Ekran görüntüsünde 2 saniyede "Spotify" algısı — yeşil dominant ama göz yormayan
- [x] Bağlı değilken nötr kart; bağlıyken yeşil glow (durum ayrımı)

### 2.3 — Doğrulama

- [x] Desktop 1280px: grid boşluksuz veya bilinçli ortalanmış
- [x] Mobil: kart tam genişlik, buton erişilebilir

---

# BÖLÜM F — Mesajlaşma (Mobil Sohbet / Instagram DM)

> **Kuzey yıldızı:** Instagram DM — tek ekran, tek üst bar, klavye açılınca
> mesajlar kaybolmaz; composer klavyenin hemen üstünde kalır.
>
> **Otorite:** `docs/design/katmanlar/mobil-design.md` (Instagram referansı) ·
> `docs/design/katmanlar/dashboard-design.md` § sosyal katman

## Teşhis özeti (Efendim ekran görüntüsü + DOM, 2026-08-02)

| Kod | Sorun | Kanıt |
|-----|--------|--------|
| M1 | Klavye açılınca üst kısım (header + mesajlar) kayboluyor; düz siyah boşluk | Screenshot: input focus sonrası thread alanı tamamen boş |
| M2 | `dashboard-shell` `topBar` (mode toggle + ⚙) sohbet header'ının **üstünde** ayrı satır — dikey alan israfı | DOM: `topBar` top≈40px, `chat.header` top≈96px |
| M3 | Shell `.content` padding + `topBar` margin → sohbet viewport'u küçülüyor | `dashboard-shell.module.css` mobil padding + `topBar` 40px |
| M4 | `.page` yüksekliği shell içinde `min-height: calc(100dvh - …)` — klavye ile `dvh` küçülünce flex thread çöküyor | `chat.module.css` `.page` / `.thread` flex:1 ebeveyn yüksekliği belirsiz |
| M5 | Composer `sticky` + `bottom: var(--bottom-nav-height)` — klavye + bottom-nav çift offset çakışması | `chat.module.css` satır 337–341 |
| M6 | **Genel desen:** `topBar` her sayfada ayrı şerit; aksiyonlar sayfa header'ına taşınabilir | Tüm dashboard mobil sayfaları ~40px aşağı kayıyor |

### Instagram DM referans davranışı

1. Sohbet ekranı **tam yükseklik** — shell padding yok, global üst şerit yok.
2. Tek sticky header: geri · avatar+isim · sağda aksiyonlar (⋮ menü).
3. Mesaj listesi ortada scroll; composer altta; klavye açılınca composer klavyeye yapışır.
4. (Opsiyonel) Input focus → bottom nav gizlenir veya composer nav'ın üstüne çıkar.

---

## F-FAZ 0 — Rota bazlı shell muafiyeti (M2, M3)

**Dosyalar:** `dashboard-shell.tsx` · `dashboard-shell.module.css`

### 0.1 — Chat thread rotasını tanı

- [x] `isChatThreadRoute(pathname)` → `/messages/[id]` (liste `/messages` hariç)
- [x] `isImmersiveRoute` ile birleştirme **veya** ayrı `chatImmersive` flag
- [x] Chat thread'te `topBar` **render edilmez** (`!immersive && !chatThread`)

### 0.2 — İçerik alanı tam yükseklik

- [x] Yeni `.contentChat` (veya mevcut `.contentImmersive` genişletmesi):
  - `padding: 0` (mobil)
  - `max-width: none`
  - `min-height: 100dvh` / `100dvh` sabit yükseklik
- [x] Chat thread sayfasında shell children doğrudan viewport'a oturur

### 0.3 — Body sınıfı (bottom nav)

- [x] `body.chat-thread-open` veya input-focus hook ile bottom nav gizleme
      (Instagram: klavye açıkken nav yok) — **tercih Efendim onayı**
- [x] Alternatif (daha az invaziv): composer `bottom: 0` when focused;
      nav geçici `visibility: hidden` + `pointer-events: none`

**Doğrulama:** `/messages/[id]` açık, klavye kapalı → yalnızca **bir** üst bar
(sohbet header); `topBar` görünmez.

---

## F-FAZ 1 — Klavye / viewport düzeni (M1, M4, M5)

**Dosyalar:** `chat.module.css` · `chat-client.tsx` (gerekirse küçük hook)

### 1.1 — Sabit üç bölgeli layout

`.page` yapısı Instagram DM:

```
┌─ header (flex-shrink: 0, sticky/fixed top:0) ─┐
├─ thread   (flex: 1, min-height: 0, overflow-y: auto) ─┤
└─ composer (flex-shrink: 0, sticky/fixed bottom) ─┘
```

- [x] `.page` → `display: flex; flex-direction: column; height: 100dvh;`
      (mobil chat thread; `min-height` yerine **sabit height**)
- [x] `.thread` → `flex: 1; min-height: 0; overflow-y: auto;`
- [x] Shell padding telafisi kalkar (F-FAZ 0 sonrası `height: 100dvh` yeterli)

### 1.2 — Klavye açılınca viewport

- [x] `visualViewport` listener (`chat-client.tsx` veya `useKeyboardInset` hook):
  - `window.visualViewport.height` → CSS custom property `--vv-height`
  - `visualViewport.offsetTop` → `--vv-offset-top` (iOS adres çubuğu)
- [x] `.page` mobil: `height: var(--vv-height, 100dvh);` + `padding-top: var(--vv-offset-top, 0)`
- [x] Input `focus` → `listEndRef.scrollIntoView({ block: 'end' })` (mevcut effect güçlendir)

### 1.3 — Composer konumu

- [x] Klavye kapalı: `bottom: env(safe-area-inset-bottom)` veya bottom-nav üstü
- [x] Klavye açık: `bottom: 0` (nav gizliyse) — F-FAZ 0.3 ile uyumlu
- [x] `position: sticky` yerine mobilde `position: fixed; left: 0; right: 0;`
      + thread `padding-bottom: composer-height` (sticky + keyboard bilinen bug)

### 1.4 — `interactive-widget` meta (Android Chrome)

- [x] `layout.tsx` veya dashboard layout: viewport meta
      `interactive-widget=resizes-content` (destekleyen tarayıcılarda
      `visualViewport` ile birlikte test)

**Doğrulama (kritik):**

| Adım | Beklenen |
|------|----------|
| Sohbet aç | Header + mesajlar + composer görünür |
| Input'a dokun | Klavye açılır; header kaybolmaz; son mesajlar görünür |
| Mesaj yaz + gönder | Balon eklenir; scroll altta kalır |
| Klavye kapat | Bottom nav geri gelir; layout bozulmaz |
| iPhone Safari + Android Chrome | Her ikisinde test |

---

## F-FAZ 2 — Üst bar birleştirme: toggle + ayarlar → sohbet header (M2, M6)

**Dosyalar:** `dashboard-shell.tsx` · `chat-client.tsx` · `chat.module.css` ·
(yeni) `src/components/dashboard/dashboard-top-actions.tsx`

### 2.1 — Paylaşılan aksiyon bileşeni

- [x] `DashboardTopActions` — mode switch + settings link (mevcut `topBar` içeriği)
- [x] Props: `compact?: boolean` (header içi sıkışık düzen)
- [x] `useNavMode` + `Link /settings` shell'den buraya taşınır

### 2.2 — Sohbet header düzeni

Mevcut: `← | avatar+isim | ⋮`

Hedef (mobil):

```
← | avatar+isim (flex:1) | [♥/♪ toggle] | ⚙ | ⋮
```

- [x] `chat-client.tsx` header sağ tarafına `DashboardTopActions` (compact)
- [x] 3-nokta menü en sağda kalır
- [x] Desktop (≥768px): toggle zaten sidebar'da — yalnız ⚙ veya tamamen gizle

### 2.3 — Genel `topBar` stratejisi (tüm dashboard mobil)

Kısa vadede:

- [x] Chat thread: `topBar` kapalı (F-FAZ 0)
- [x] `/messages` liste: `topBar` kalabilir veya liste header'ına taşınır

Orta vadede (plan notu, bu sprint zorunlu değil):

- [x] Keşif, profil, taste vb. sayfa başlıklarına `DashboardTopActions` slot
- [x] `topBar` şeridi kaldırılır → ~40px dikey kazanç tüm mobil dashboard

**Doğrulama:** Mobilde sohbet header tek satır; toggle ve ayarlar profile
tıklanabilir alanın yanında; üstte boş şerit yok.

---

## F-FAZ 3 — Vitrin mockup uyumu (A-FAZ 4 ile örtüşür)

**Dosya:** `showcase-mockups.tsx` · `showcase-mockups.module.css`

- [x] Landing vitrin Mesajlar mockup'ı gerçek sohbet header düzenini yansıtsın
      (F-FAZ 2 sonrası)
- [x] Klavye açık durum mockup'ı **yok** — yalnızca kapalı tam ekran yeterli

---

# BÖLÜM G — Playlist Sayfası (Kütüphane Düzeni)

> **Kuzey yıldızı:** Spotify kütüphanesi sadeliği — sayfa açılışında playlist'ler
> görünür; araçlar hero'da kompakt yönlendirme; çalışmayan toggle yok.
>
> **Otorite:** `docs/design/katmanlar/dashboard-design.md` ·
> `playlist-hero.module.css` (FAZ UI-4 "Sakin Dev")

## Teşhis özeti (Efendim ekran görüntüsü + DOM, 2026-08-02)

| Kod | Sorun | Kanıt / kök neden |
|-----|--------|-------------------|
| P1 | `PlaylistToolsSection` ayrı bölüm — iki büyük kart (~209px) kütüphaneyi aşağı itiyor | DOM: `section.playlist-tools` top≈275px, toolbar top≈484px |
| P2 | "Playlist oluştur" accordion — sayfada `ManualPlaylistCreator` paneli açılıyor; karmaşık | `playlist-tools-section.tsx` `openTool === 'create'` |
| P3 | Araçlar hero'ya taşınabilir — kompakt buton olarak kalabalık yapmaz | Efendim: hero'da yönlendirme yeterli |
| P4 | Grid / Liste toggle çalışmıyor (mobil + masaüstü) | `viewBtn` tıklanıyor ama görünüm değişmiyor veya algılanmıyor |
| P5 | Toolbar araçlar bölümüne yapışık — üst boşluk yok | `playlist-tools` `margin-top` + toolbar `margin-bottom` yetersiz |
| P6 | Klasörler normal playlist'lerden **önce** geliyor | `playlist-year-folders.tsx`: yıl klasörleri → sonra "Klasörsüz" |
| P7 | Sayfa genelinde en karışık yüzey — hero + araçlar + toolbar üç katman | Üst kısım ~388px playlist'lerden önce |

### Mevcut kod notları (ölçüm)

- **Görünüm toggle:** `playlist-library.tsx` state doğru bağlı (`viewMode` → grid/list).
  Klasör modu varsayılan `folder` + `hasFoldablePlaylists` → çoğu kullanıcıda
  `PlaylistYearFolders` render edilir. Olası kök nedenler:
  1. Klasör içi grid/list CSS farkı mobilde zayıf (2 sütun grid ≈ sıkışık liste)
  2. `useIncrementalReveal` viewMode değişince yeniden hesaplanmıyor olabilir
  3. Klasör modu açıkken toggle'ın etkisi yalnız klasör **içinde** — sayfa düzeyinde
     beklenen davranış farklı
- **Sıra:** `groupByYear()` → `folders` (yıllar) önce, `unfoldered` sonda.
- **Otomasyonlar:** Zaten `/settings/automations`'a link; `ManualPlaylistCreator`
  yalnız playlist sayfasında inline.

---

## G-FAZ 0 — Hero'ya kompakt aksiyonlar (P1, P2, P3)

**Dosyalar:** `playlist-hero.tsx` · `playlist-hero.module.css` ·
`playlist-workspace.tsx` · `page.tsx`

### 0.1 — Hero aksiyon şeridi

Hero'nun altına (stats'ın yanında/altında) iki kompakt link buton:

```
[ + Playlist oluştur ]   [ ⚡ Otomasyonlar ]
```

- [x] `PlaylistHero` props: `showActions?: boolean`, `autoPlaylistEnabled`, `hasConnections`
- [x] Mobil: butonlar yan yana veya alt alta, **max 44px** yükseklik, kısa etiket
- [x] Masaüstü: stats'ın altında veya `headRow` içinde sağ hizalı
- [x] Stil: ghost/outline — hero'yu boğmaz; mevcut "Sakin Dev" tipografi korunur

### 0.2 — Yönlendirme (panel yok)

- [x] "Playlist oluştur" → `/settings/automations#create` (anchor) veya
      `/settings/automations` içinde ayrı "Manuel oluştur" bölümü
- [x] "Otomasyonlar" → `/settings/automations`
- [x] **Accordion / inline panel kaldır** — `PlaylistToolsSection` artık render edilmez
      veya yalnızca bağlantı yoksa gizli kalır

### 0.3 — `PlaylistWorkspace` sırası

Yeni sıra:

```
Hero (başlık + stats + aksiyonlar)
  → Library toolbar (arama + sırala + görünüm)
  → Playlist listesi / klasörler
```

- [x] `PlaylistToolsSection` import'u kaldır
- [x] `playlist-workspace.tsx` yalnızca `PlaylistLibrary` sarmalar

**Doğrulama:** Sayfa açılışında ilk playlist satırı/ızgarası toolbar'ın hemen
altında; "Araçlar" başlığı ve büyük kartlar yok.

---

## G-FAZ 1 — Otomasyonlar sayfasına taşıma (P2)

**Dosyalar:** `settings/automations/page.tsx` · `automations.module.css` ·
`manual-playlist-creator.tsx`

- [x] `ManualPlaylistCreator` → `/settings/automations` sayfasına yeni bölüm:
      "Manuel playlist oluştur" (`id="create"` anchor)
- [x] Bölüm tasarımı: mevcut `AutoPlaylistRule` kartlarıyla uyumlu dil
- [x] Otomasyonlar sayfası: otomatik kurallar + manuel oluştur + senkron kuralları
      tek yerde, iyi hiyerarşi
- [x] Playlist sayfasından `manual-playlist-creator` import'u tamamen kalkar

**Doğrulama:** Playlist sayfasında form yok; oluşturma akışı automations'ta tam.

---

## G-FAZ 2 — Grid / Liste toggle düzeltmesi (P4)

**Dosyalar:** `playlist-library.tsx` · `playlist-library-toolbar.tsx` ·
`playlist-year-folders.tsx` · `playlists.module.css`

### 2.1 — Kök nedeni bul ve düzelt

- [x] Toggle tıklandığında `viewMode` state + `localStorage` güncelleniyor mu — console/ test
- [x] Klasör modunda `PlaylistYearFolders` `viewMode` prop'unu gerçekten kullanıyor mu — evet,
      ama görsel fark yeterli mi kontrol et
- [x] `useIncrementalReveal`: `viewMode` veya `folderMode` değişince `count` sıfırlansın
- [x] Flat modda grid/list net ayrılsın; klasör modunda da klasör paneli içinde aynı

### 2.2 — Görsel ayrım güçlendir

- [x] Liste görünümü: satır yüksekliği 56px, tek sütun, kapak solda — grid'den bariz fark
- [x] Izgara: 2 sütun mobil, kapak dominant
- [x] Toggle `aria-pressed` + aktif stil her iki modda belirgin

### 2.3 — Test

- [x] Yeni test: `playlist-library-toolbar.test.tsx` — grid/list tıklama state
- [x] Manuel: klasör açık + kapalı, arama açık, mobil + desktop

**Kural:** Çalışmayan buton kalmasın — toggle etkisizse butonu gizle veya düzelt.

---

## G-FAZ 3 — Toolbar boşluk + üst hiyerarşi (P5, P7)

**Dosyalar:** `playlists.module.css` · `playlist-hero.module.css` ·
`playlist-tools.module.css` (silinecekse temizlik)

- [x] Hero `margin-bottom` → `var(--space-6)` (araçlar bölümü kalkınca fazla boşluk azalt)
- [x] `.libraryToolbar` → `margin-top: var(--space-4)` (hero ile toolbar arası nefes)
- [x] `.libraryToolbar` → `margin-bottom: var(--space-6)` korunur
- [x] Mobilde toolbar satırları: arama tam genişlik, sırala + toggle ikinci satır
      (mevcut wrap korunur, gap artırılır)

**Doğrulama:** Otomasyonlar kartı kalktıktan sonra toolbar "yapışık" hissi yok.

---

## G-FAZ 4 — Sıralama: normal playlist'ler önce, klasörler sonra (P6)

**Dosyalar:** `playlist-year-folders.tsx` · `group-by-year.ts` · `playlist-library.tsx`

### 4.1 — Görünüm sırası

Hedef sıra (klasör modu açık):

```
1. Klasörsüz playlist'ler (normal isimli — "Nowadays", "Summer Hits" vb.)
   → grid veya list (viewMode)
2. Yıl klasörleri (2026, 2025, …) — accordion
```

- [x] `PlaylistYearFolders`: önce `unfoldered` bölümü render et (başlık opsiyonel:
      "Playlist'lerin" veya başlıksız düz liste)
- [x] Sonra `folders.map()` yıl accordion'ları
- [x] `unfoldered` boşsa yalnız klasörler göster (mevcut davranış)

### 4.2 — Flat mod

- [x] `folderMode === 'flat'` → tüm playlist'ler tek düz liste/grid (değişiklik yok)
- [x] Klasör toggle'ı: yalnız `hasFoldablePlaylists` true iken

**Doğrulama:** Spotify tarzı — günlük playlist'ler üstte, otomatik ay/yıl
klasörleri altta.

---

## G-FAZ 5 — İsteğe bağlı: hero istatistik + aksiyon yoğunluğu

Efendim onayı sonrası:

- [x] Stats + aksiyonlar tek satırda sığmazsa mobilde stats üstte, aksiyonlar altta
- [x] `autoPlaylistEnabled` durumu otomasyonlar butonunda küçük badge (nokta/etiket)

---

# BÖLÜM H — Recap Story-Deck (Kart Kart İyileştirme)

> **Kuzey yıldızı:** Spotify Wrapped / Instagram Stories ritmi — her kart tam
> viewport, scroll yok; veri **yaşanır**, okunmaz. Algoritmik yorum cümlesi YOK
> (`recap-journey-design.md` §1).
>
> **Kapsam:** `/recap/[period_label]` — `RecapDeck` + kart bileşenleri.
> Liste sayfası (`/recap`) bu bölüme dahil değil.

## Kart haritası (Temmuz 2026 örneği — 9 kart)

| # | Bileşen | Efendim değerlendirmesi |
|---|---------|-------------------------|
| 1 | `CoverCard` | ✅ Kusursuz — dokunma |
| 2 | `ManifestoCard` | ❌ Anlamsız — 4 veri, siyah ekran |
| 3 | `TopArtistsCard` | ⚠️ İçerik güzel; footer alttaki satırı örtüyor |
| 4 | `TopTracksCard` | ⚠️ Aynı footer çakışması |
| 5 | `DiscoveryCard` | 💡 Fikir iyi; sinematik anlatım zayıf |
| 6 | `StreakCard` | ⚠️ Boş / eksik his |
| 7 | `PeakDayCard` | ⚠️ Boş / eksik his |
| 8 | `SoundscapeCard` | ⚠️ Boş / eksik his |
| 9 | `PlacardCard` | ⚠️ İyileştirilmeli (kapanış yeterince güçlü değil) |

Yıllık recap'te 10+ kart olabilir (`MoodCard`, `ObsessionCard`, `TopAlbumsCard`,
`YearMatrixCard` araya girer) — H-FAZ 3–4 kuralları onlara da uygulanır.

## Teşhis özeti

| Kod | Sorun |
|-----|--------|
| R1 | Kart 2: dört sayı zikzak — poster değil, dashboard istatistiği gibi |
| R2 | Kart 3–4 mobil: `recap-deck` footer (ROSSO + `3/9`) 5. satırı örtüyor |
| R3 | Kart 5–8: çok fazla negatif alan; sinematik katman yok |
| R4 | Kart 9/10: plaket kapanışı zayıf; export etiketi işlevsiz his |
| R5 | Footer tüm kartlarda sabit overlay — liste kartları safe-area almıyor |

---

## H-FAZ 0 — Footer safe-zone (R2, R5) — hızlı kazanım

**Dosyalar:** `recap-deck.module.css` · `recap-stage.module.css` ·
liste kartları (`top-artists-card.module.css`, `top-tracks-card.module.css`, …)

### 0.1 — Chrome yüksekliği token'ı

- [x] `--recap-chrome-bottom: calc(56px + env(safe-area-inset-bottom, 0px))`
      (`recap-deck.module.css` veya `:root` story scope)
- [x] `.cardShell` veya kart `.frame` → `padding-bottom: var(--recap-chrome-bottom)`
      **liste yoğun kartlarda** (3, 4, 7, 8)

### 0.2 — Footer görünürlüğü

- [x] Footer gradient opaklığı artırılmadan önce kart içeriği yukarı çekilsin
      (içerik örtülmesin)
- [x] 5. satır (son liste öğesi) tam görünür — mobil 390px test

### 0.3 — Alternatif (Efendim tercihine bağlı)

- [x] Footer yalnız kapak + plaket kartlarında tam şerit; liste kartlarında
      yalnızca sağ üst mini sayaç (`3/9`) — Instagram Stories deseni

**Doğrulama:** Kart 3 ve 4'te "05 Sade" / son şarkı satırı footer altında kalmaz.

---

## H-FAZ 1 — Kart 2 yeniden tasarım: Manifesto (R1) — ✅ KARAR VERİLDİ

**Dosyalar:** `manifesto-card.tsx` · `manifesto-card.module.css`

Mevcut: 4 dev sayı zikzak — Efendim *"ekrana 4 veri koymaktan başka bir şey değil"*.

### ✅ Seçim: **A — Tek kahraman**, ORTAYA HİZALI (Efendim, 2026-08-06)

> *"A — Tek kahraman seçelim, ortaya hizalanmış olur iyi durur."*

Kararın özü: sorun "4 veri" değil, **4 veriye eşit ağırlık vermek**. Poster tek
bir şey söyler. Dakika kahraman olur; diğer üçü uyduya iner.

⚠ **Zikzak KALDIRILIR.** Mevcut `lineLeft`/`lineRight` düzeni (R1.2 "Balanced
Brutalism") Efendim'in kararıyla geçersiz — yeni düzen **merkez hizalı**.

### 1.1 — Hedef kompozisyon

```
        ┌──────────────────────────┐
        │       TEMMUZ 2026        │  ← ince eyebrow, mono, letter-spacing
        │                          │
        │                          │
        │        12.847            │  ← KAHRAMAN, viewport'un %35–45'i
        │        DAKİKA            │  ← birim, sayının %50 opaklığı
        │                          │
        │  418 şarkı · 197 sanatçı │  ← uydu şerit, tek satır
        │       · indie rock       │
        │                          │
        │  Bunun 31 saatini        │  ← dipnotlar (mevcut, korunur)
        │  arabada dinledin.       │
        └──────────────────────────┘
```

- [ ] Dakika: `clamp()` ile viewport'un %35–45'i; `font-variant-numeric: tabular-nums`
- [ ] Birim (`DAKİKA`): sayının altında, %50 opaklık — mevcut `.unit` hiyerarşisi korunur
- [ ] Şarkı / sanatçı / baskın tür → **tek satırlık uydu şeridi** (`·` ayraçlı)
- [ ] Dar ekranda uydu şeridi 2 satıra sarar — yatay scroll YASAK (§ feedback)
- [ ] Eyebrow: dönem etiketi (`cover.period_label` payload'da mevcut)
- [ ] Tüm blok merkez hizalı (`text-align: center`), dikey olarak da ortalanmış

### 1.2 — Motion

- [ ] Dakika sayacı **0 → N** sayar (spring 380/34, mevcut dil)
- [ ] Uydu şeridi + dipnotlar 200ms gecikmeyle belirir (mevcut stagger korunur)
- [ ] `prefers-reduced-motion`: sayaç yok, doğrudan son değer

### 1.3 — Kurallar (design.md §1 — değişmedi)

- [ ] Algoritmik yorum cümlesi **eklenmez** ("sen bir X'sin" vb.)
- [ ] Kutucuk/border/radius yok — editorial poster
- [ ] Mevcut dipnotlar (araba, tür çeşitliliği, keşif) **korunur**
- [ ] Baskın tür yoksa uydu şeridinden düşer, satır boş basılmaz (mevcut kural)

### 1.4 — Veri notu (ölçüldü 2026-08-06)

`build_manifesto_payload` (`worker/app/pipeline/recap_runner.py`) zaten
`minutes` / `tracks` / `artists` / `dominant_genre` üretiyor. **Yeni alan
gerekmez** — bu tamamen bir sunum değişikliği, worker'a dokunulmaz.

**Doğrulama:** iPhone SE'de dakika taşmaz · uydu şeridi yatay scroll yapmaz ·
dipnotlar footer safe-zone'un (H-FAZ 0) üstünde kalır.

---

## H-FAZ 2 — Kart 3–4 ince ayar (footer sonrası)

**Dosyalar:** `top-artists-card.module.css` · `top-tracks-card.module.css`

Kart içeriği Efendim'e göre güzel — yalnız H-FAZ 0 sonrası:

- [x] 5 satır mobilde eşit yükseklik paylaşımı footer safe-zone ile yeniden ölç
- [x] Son satırda metin/footer çakışması yok
- [x] (Opsiyonel) #1 satırına hafif accent glow — vurgu zaten var (`hours`)

---

## H-FAZ 3 — Sinematik geçiş: Kart 5–8 (R3)

**Dosyalar:** `discovery-card.*` · `streak-card.*` · `peak-day-card.*` ·
`soundscape-card.*` · (yıllık) `mood-card.*` · `obsession-card.*`

Ortak eksiklik: düz siyah zemin + tipografi; boşluk "nefes" değil "eksik" hissi.

### 3.1 — Ortak sinematik katman (tüm kartlara)

- [x] `recap-card-atmosphere.css` veya paylaşılan mixin:
  - Radial gradient (kart verisinden türetilmiş renk veya nötr)
  - Çok hafif film grain (`opacity: 0.04`)
  - Vignette kenarları
- [x] Kartlar arası görsel motif: dönem rengi / accent tutarlılığı

### 3.2 — Kart bazlı yönelim

| Kart | Mevcut | Hedef |
|------|--------|-------|
| **5 Discovery** | Ay adı + 2 kare | Ay adı daha dominant; polaroid/bindirmeli kapaklar; keşif sayıları ay adının altında tek blok; hafif parallax |
| **6 Streak** | Outline "30" | Nokta takımyıldızı sayıyı çizsin; amber glow güçlendir; tarih aralığı alt bantta |
| **7 Peak Day** | Devasa tarih + 3 küçük pul | Takvim yırtma / gün vurgusu; 3 şarkı daha büyük ama tarihi ezmesin; alt boşluk doldurulsun |
| **8 Soundscape** | Bar chart | Horizon glow peak saatte; "MORNING STATIC" etiketi grafikle birleşik; bar'lar ambient ışık alsın |

### 3.3 — Anlatı akışı (görsel, metinsiz)

Kart 5→8 arası tek hikâye hissi:

```
Keşif ayı → süreklilik (streak) → o günün zirvesi → o günün saati
```

- [x] Ortak eyebrow stili (`font-mono`, letter-spacing)
- [x] Geçişlerde aynı spring (`380/34`) korunur

**Doğrulama:** Her kart mobilde %30'dan fazla boş siyah alan bırakmamalı
(anlatıcı boşluk hariç).

---

## H-FAZ 4 — Kapanış plaketi: Kart 9/10 (R4)

**Dosyalar:** `placard-card.tsx` · `placard-card.module.css` · `recap-deck.tsx`

### 4.1 — Görsel güç

- [x] Blur bulutu daha dramatik (mevcut `cloud` opacity/scale artır)
- [x] İsim tipografisi büyüt; dakika ikincil ama okunur
- [x] Plaket cam yüzeyi: `backdrop-filter` + ince border (glassmorphism §20)

### 4.2 — Export / çıkış

- [x] `TAP TO EXPORT CANVAS` — ya gerçek export (Faz R4) ya da
      `Paylaş` / `Arşive dön` anlamlı CTA'ya dönüş
- [x] Son kartta footer: `· sağa dokun, arşive dön` mobilde gizli — plaket CTA yeterli

### 4.3 — Yıllık recap

- [x] `YearMatrixCard` (varsa) plaketten önce — sinematik geçiş H-FAZ 3 ile uyumlu
- [x] 10. kart plaket her zaman son

---

## H-FAZ 5 — Doğrulama matrisi (recap)

| Kart | iPhone SE | iPhone 15 | Desktop |
|------|-----------|-----------|---------|
| 1 Kapak | ☐ | ☐ | ☐ |
| 2 Manifesto (yeni) | ☐ | ☐ | ☐ |
| 3 Sanatçılar (footer) | ☐ | ☐ | ☐ |
| 4 Şarkılar (footer) | ☐ | ☐ | ☐ |
| 5–8 Sinematik | ☐ | ☐ | ☐ |
| 9/10 Plaket | ☐ | ☐ | ☐ |

**Regresyon:** `100dvh` scroll yok · `body.recap-stage-open` temizlenir ·
`prefers-reduced-motion` korunur · sidebar/bottom-nav gizli kalır.

---

# BÖLÜM I — Journey (`/journey`)

> **Kuzey yıldızı:** Hero ve `JourneyOrigin` seviyesinde sinematik anlatı —
> veri yorum cümlesi yok (`recap-journey-design.md` §1). Journey tam viewport
> dikey akış; scroll bilinçli.
>
> **Referans kalite çubuğu:** `journey-origin.tsx` — Efendim *"mükemmel"*.

## Teşhis özeti (Efendim ekran görüntüsü + DOM, 2026-08-02)

| Kod | Bölüm | Sorun |
|-----|--------|--------|
| J0 | Hero | ✅ Mükemmel — dokunma |
| J1 | `JourneyOrigin` | ✅ Referans kalite — shift/today/finale bunu örnek alsın |
| J2 | O yılın yüzleri — podyum | Uzun şarkı adı podyumu bozuyor; mobilde #2 yukarıda, #1 altta |
| J3 | Podyum tasarım | Hiyerarşik 1-2-3 ve sinematik değil; desktop daha iyi ama yetersiz |
| J4 | Mosaic marquee (slider) | ✅ Endless loop güzel — dokunma |
| J5 | En büyük kırılma (`.shift`) | Düz kart; `JourneyOrigin` kadar etkileyici değil |
| J6 | Şu an (`.today`) | "Şu an" → **"Bugün"** olmalı; tasarım iyileştirilmeli |
| J7 | Finale (`.finale`) | Şiirsel değil; üçlemenin ilk film kapanışı hissi yok |

### Kök neden — uzun şarkı adı (J2)

Örnek: *"Mevsim Olmayan Mekanlar V: Unutulanlar (feat. …)"* — gerçek parça adı
**"Unutulanlar"**. Podyumda ham `title` basılıyor; `cleanTrackTitle` yalnız
`(feat.)` temizler, seri/albüm önekini kesmez.

Mobilde: `#2` slot metin yüksekliği büyüyor → `align-items: end` grid'de #1
görsel olarak alta iniyor — podyum hiyerarşisi çöküyor.

**Mevcut kod:** `journey-view.tsx` satır 371–404 — `yearCovers[n].title` doğrudan.
**Mevcut temizlik:** `src/lib/recap/clean-title.ts` — recap'te kullanılıyor,
journey'de **değil**.

---

## I-FAZ 0 — Şarkı adı kısaltma (J2) — hızlı kazanım

**Dosyalar:** `src/lib/recap/clean-title.ts` (genişlet) veya
`src/lib/journey/display-title.ts` (yeni) · `journey-view.tsx` · test

### 0.1 — `displayTrackTitle` fonksiyonu

Sıra:

1. `cleanTrackTitle(raw)` — feat/remix/soundtrack temizliği
2. Seri önek kesimi: `… V: Unutulanlar` / `… VI: Kar` → son `:` sonrası
   (Roman rakam + iki nokta üst üste kalıbı)
3. Hâlâ > N karakter (ör. 28) → `line-clamp` yedek; tam başlık `title` attr

```ts
// Örnek
displayTrackTitle('Mevsim Olmayan Mekanlar V: Unutulanlar (feat. …)')
// → 'Unutulanlar'
```

- [x] `clean-title.test.ts` veya `display-title.test.ts` — Farazi örneği + edge case
- [x] Podyum + mosaic marquee + today bölümünde aynı fonksiyon

### 0.2 — Podyum metin alanı sabit yükseklik

**Dosya:** `journey-view.module.css`

- [x] `.podiumTitle` / `.podiumTitleCenter` → `display: -webkit-box;
      -webkit-line-clamp: 2; overflow: hidden` (mobil)
- [x] `.podiumSlot` → `align-self: end` korunur; metin alanı `min-height` sabit
- [x] #1 her zaman en yüksek slot (görsel + padding), uzun metin yan slotları
      büyütemez

**Doğrulama:** "Unutulanlar" görünür; mobilde #1 ortada en yüksek, #2/#3 yanlarda
alçak.

---

## I-FAZ 1 — Podyum yeniden tasarım: heroic 1-2-3 (J3)

**Dosyalar:** `journey-view.tsx` · `journey-view.module.css`

**Referans:** Olimpiyat podyumu + editorial poster — #1 merkez kahraman.

### 1.1 — Görsel hiyerarşi

- [x] #1: kapak %30 daha büyük, altında pedestal/ışık huzmesi (`box-shadow` +
      gradient zemin)
- [x] #2 / #3: yan slotlar daha koyu, daha küçük kapak, alçak platform
      (`transform: translateY(12px)`)
- [x] Rank rozeti (#1/#2/#3) kapak üstü köşede badge — metin bloğundan ayrı
- [x] Yıl accent (`--y-accent`) #1 slotunda güçlü glow

### 1.2 — Tipografi

- [x] #1 şarkı adı: büyük serif veya bold display (origin'deki `storyArtist` diline
      yakın)
- [x] Sanatçı adı ikincil, tek satır
- [x] Yan slotlar: daha küçük, mono rank + kısa başlık

### 1.3 — Mobil

- [x] 3 sütun korunur; metin clamp ile podyum yüksekliği sabit
- [x] Marquee slider (I-FAZ 0 sonrası) dokunulmaz

**Doğrulama:** Desktop + mobil — bir bakışta #1 kazanan, #2/#3 ikincil.

---

## I-FAZ 2 — En büyük kırılma: sinematik shift kartı (J5)

**Dosyalar:** `journey-view.tsx` (`.shift` bölümü) · `journey-view.module.css` ·
(yeni) `journey-shift.tsx` (opsiyonel extract)

**Referans:** `journey-origin.module.css` — tam viewport hissi, scroll parallax,
editorial tipografi, accent glow.

### 2.1 — Layout

Mevcut: düz diptych + sinyal listesi.

Hedef:

```
┌─ eyebrow: EN BÜYÜK KIRILMA ─────────────────┐
│  Hip-Hop  ────→  Pop   (büyük, sinematik)    │
├─ ÖNCE (2024) ─── fault line ─── SONRA (2025) ─┤
│  keşif / dinleme sinyalleri (ince, alt bant)   │
└─ ambient gradient (--shift-from / --shift-to) ─┘
```

- [x] Tam genişlik sahne; `min-height` artır (origin yoğunluğu)
- [x] Tür geçişi (`Hip-Hop→Pop`) dev display tipografi — ok animasyonlu veya
      gradient fault
- [x] Önce/Sonra panelleri: origin'deki tarih bloğu gibi büyük yıl rakamları
- [x] `useSectionScrollProgress` ile hafif parallax (origin pattern)

### 2.2 — Işık ve renk

- [x] Mevcut `--shift-from-accent` / `--shift-to-accent` korunur
- [x] Arka plan: çift radial glow (önceki tür / sonraki tür renkleri)
- [x] Fault çizgisi: animasyonlu gradient (reduced-motion'da statik)

**Doğrulama:** Shift kartı origin ile yan yana aynı "sahne" ağırlığında hissedilir.

---

## I-FAZ 3 — Bugün bölümü (J6)

**Dosyalar:** `journey-view.tsx` · `journey-view.module.css`

### 3.1 — Copy

- [x] `Şu an` → **`Bugün`** (eyebrow, `aria-label`, tüm metinler)
- [x] `aria-label="Şu an"` → `aria-label="Bugün"`

### 3.2 — Tasarım

Origin/today tutarlılığı:

- [x] Kapak + metin iki sütun (mobilde üst-alt) — origin layout DNA'sı
- [x] Sanatçı büyük display; şarkı adı `displayTrackTitle` ile kısa
- [x] Tarih damgası mono küçük; accent çizgi (mevcut `todayEyebrow::after` güçlendir)
- [x] Hafif scroll-reveal veya glow (origin kadar ağır değil — "şimdiki an")

**Doğrulama:** "Bugün" etiketi; Palaye Royale örneğinde okunaklı kompakt blok.

---

## I-FAZ 4 — Finale: üçleme kapanışı (J7)

**Dosyalar:** `journey-view.tsx` · `journey-view.module.css`

Mevcut: düz metin + CTA butonu.

Hedef his: *"Hikâye burada bitmiyor ama bir perde iniyor — devam sinyali var."*

### 4.1 — Anlatı (şiirsel, yorum değil)

- [x] Eyebrow: `YOLCULUK DEVAM EDİYOR` (mevcut) veya `PERDE İNMİYOR`
- [x] Ana satır: mevcut *"Her dinleme yeni bir satır…"* korunabilir veya
      alternatif (Efendim onayı):
      - *"Bu bir son değil — bir ara."*
      - *"Arşiv açık. Hikâye seninle devam eder."*
- [x] Algoritmik kişilik yorumu **yok** (design.md)

### 4.2 — Sinematik efekt

- [x] `finaleHorizon` güçlendir: ufuk çizgisi + vignette + grain
- [x] Metin fade-in scroll ile (origin parallax hafif versiyonu)
- [x] CTA: cam buton, hover glow — "Recap arşivine dön" korunur
- [x] Üstte ince ayırıcı yerine geniş boşluk + ışık süzülmesi

### 4.3 — Opsiyonel

- [x] Scroll sonunda hafif "to be continued" nokta animasyonu (çok ölçülü)

**Doğrulama:** Finale scroll sonunda duygusal kapanış + recap'e davet net.

---

## I-FAZ 5 — Doğrulama matrisi (journey)

| Bölüm | Mobil | Desktop |
|-------|-------|---------|
| Podyum uzun isim | ☐ | ☐ |
| Podyum hiyerarşi | ☐ | ☐ |
| Shift sinematik | ☐ | ☐ |
| Bugün copy+tasarım | ☐ | ☐ |
| Finale şiirsel | ☐ | ☐ |
| Hero + Origin (regresyon) | ☐ | ☐ |

**Regresyon:** `body.journey-immersive` · marquee loop · yıl timeline scroll ·
`prefers-reduced-motion`.

---

# Uygulama sırası — KALAN İŞ (2026-08-06 güncellendi)

Yukarıdaki fazların çoğu bitti. **Kalan yalnız iki iş var**, ikisi de
Efendim'in kararına bağlanmış durumda — beklenen onay YOK:

```
1. A-FAZ 7 → Vitrin yatay carousel        (büyük; etkileşim modeli değişiyor)
2. H-FAZ 1 → Manifesto kart 2 "tek kahraman"  (küçük; tek bileşen + CSS)
```

**Sıra önerisi:** önce **H-FAZ 1** (küçük, kapalı devre, tek kart), sonra
**A-FAZ 7** (geniş yüzey, testli). İkisi farklı dosyalarda — çakışmaz, ama
A-FAZ 7 `scrolly-timeline.ts`'e yeni fonksiyon ekleyeceği için o dosyaya
paralel dokunulmamalı.

<details>
<summary>Biten fazların özgün sırası (referans)</summary>

```
Öncelik 0: F-FAZ 0–1 · F-FAZ 2 · G-FAZ 2 · H-FAZ 0
Öncelik 1: I-FAZ 0 · H-FAZ 3–4 · I-FAZ 1–4 · G-FAZ 0–1 · G-FAZ 3–4 ·
           B-FAZ 1 · D-FAZ 1 · E-FAZ 1–2
Öncelik 2: C-FAZ 1 · A-FAZ 0 · A-FAZ 1
Öncelik 3: A-FAZ 2 · A-FAZ 3–6 · F-FAZ 3
```

</details>

---

# Dokunulacak dosyalar (master checklist)

| Dosya | Bölüm |
|-------|--------|
| `public/marketing/fixtures/**` | A-0, B-1 |
| `src/lib/marketing/auth-preview.ts` | B-1 (yeni) |
| `src/app/(auth)/auth-shell.tsx` | B-1 |
| `src/app/(auth)/auth.module.css` | B-1 |
| `src/components/taste/genre-dna.tsx` | C-1 |
| `src/components/taste/genre-dna.module.css` | C-1 |
| `src/components/settings/account-summary.tsx` | D-1 |
| `src/components/settings/account-summary.module.css` | D-1 |
| `src/components/settings/display-name-field.tsx` | D-1 (yeni) |
| `src/app/(dashboard)/settings/page.tsx` | D-1 |
| `src/components/settings/platform-connections-grid.module.css` | E-1, E-2 |
| `src/components/settings/platform-connections-grid.tsx` | E-1 |
| `src/lib/marketing/product-showcase.ts` | A-0, A-2–5 |
| `src/lib/marketing/scrolly-timeline.ts` | A-0 |
| `src/components/marketing/**` | A-0–6 |
| `src/app/(marketing)/marketing.module.css` | A-0, A-1 |
| `src/app/(dashboard)/dashboard-shell.tsx` | F-0, F-2 |
| `src/app/(dashboard)/dashboard-shell.module.css` | F-0, F-2 |
| `src/app/(dashboard)/messages/[id]/chat-client.tsx` | F-1, F-2 |
| `src/app/(dashboard)/messages/[id]/chat.module.css` | F-1 |
| `src/components/dashboard/dashboard-top-actions.tsx` | F-2 (yeni) |
| `src/app/(dashboard)/messages/[id]/page.tsx` | F-0 (layout sınıfı) |
| `src/components/playlists/playlist-hero.tsx` | G-0 |
| `src/components/playlists/playlist-hero.module.css` | G-0, G-3 |
| `src/components/playlists/playlist-workspace.tsx` | G-0 |
| `src/components/playlists/playlist-tools-section.tsx` | G-0 (kaldır/sadeleştir) |
| `src/components/playlists/playlist-library.tsx` | G-2, G-4 |
| `src/components/playlists/playlist-library-toolbar.tsx` | G-2 |
| `src/components/playlists/playlist-year-folders.tsx` | G-2, G-4 |
| `src/components/playlists/group-by-year.ts` | G-4 |
| `src/components/playlists/playlists.module.css` | G-2, G-3 |
| `src/components/playlists/manual-playlist-creator.tsx` | G-1 |
| `src/app/(dashboard)/settings/automations/page.tsx` | G-1 |
| `src/app/(dashboard)/settings/automations/automations.module.css` | G-1 |
| `src/app/(dashboard)/playlists/page.tsx` | G-0 |
| `src/components/recap/recap-deck.module.css` | H-0, H-4 |
| `src/components/recap/cards/manifesto-card.tsx` | H-1 |
| `src/components/recap/cards/manifesto-card.module.css` | H-1 |
| `src/components/recap/cards/top-artists-card.module.css` | H-0, H-2 |
| `src/components/recap/cards/top-tracks-card.module.css` | H-0, H-2 |
| `src/components/recap/cards/discovery-card.*` | H-3 |
| `src/components/recap/cards/streak-card.*` | H-3 |
| `src/components/recap/cards/peak-day-card.*` | H-3 |
| `src/components/recap/cards/soundscape-card.*` | H-3 |
| `src/components/recap/cards/placard-card.*` | H-4 |
| `src/components/journey/journey-view.tsx` | I-0–4 |
| `src/components/journey/journey-view.module.css` | I-0–4 |
| `src/lib/recap/clean-title.ts` veya `src/lib/journey/display-title.ts` | I-0 |
| `src/lib/recap/clean-title.test.ts` | I-0 |
| `src/components/journey/journey-origin.tsx` | I-2 (referans, dokunma minimal) |

---

# Doğrulama matrisi

| Yüzey | iPhone | iPad | Desktop |
|-------|--------|------|---------|
| Login kolaj | ☐ | ☐ | ☐ |
| Hero | ☐ | ☐ | ☐ |
| Vitrin pin | ☐ | ☐ | ☐ |
| Genre DNA | ☐ | ☐ | ☐ |
| Settings hesap | ☐ | ☐ | ☐ |
| Data Spotify | ☐ | ☐ | ☐ |
| Mesajlaşma klavye | ☐ | ☐ | — |
| Mesajlaşma header | ☐ | ☐ | ☐ |
| Playlist hero aksiyonlar | ☐ | ☐ | ☐ |
| Playlist grid/list | ☐ | ☐ | ☐ |
| Playlist klasör sırası | ☐ | ☐ | ☐ |
| Recap footer (kart 3–4) | ☐ | ☐ | ☐ |
| Recap manifesto (kart 2) | ☐ | ☐ | ☐ |
| Recap sinematik (5–9) | ☐ | ☐ | ☐ |
| Journey podyum | ☐ | ☐ | ☐ |
| Journey shift/finale | ☐ | ☐ | ☐ |

**Regresyon:** `npm run type-check` · `npm run lint` · `npm run test` ·
`scrolly-timeline.test.ts` (A-0 sonrası).

---

# Ana plana bağlantı

`00-rosso-ana-plan.md` altına eklenecek madde:

> **UI-REVISION** — `docs/plans/ui-revision-plan.md` (landing vitrin + auth + taste
> genre DNA + settings hesap + data spotify + mesajlaşma mobil + playlist kütüphane
> + recap story-deck + journey podyum/shift/finale)

Biten fazlar `[x]` işaretlenir; tamamlanınca `archive/planlar/`'a taşınır.

---

# Log

Uygulama: `logs/YYYY-MM-DD.md` — bölüm + faz + kısa sonuç.
