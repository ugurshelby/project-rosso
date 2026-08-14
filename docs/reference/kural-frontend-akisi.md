# Kural — Frontend İş Akışı

> **Ne zaman okunur:** herhangi bir UI işine başlarken (yeni ekran, mevcut UI
> yükseltme, stil değişikliği, bileşen ekleme).
> **Bağlayıcı.** Gerekçeler: `ogrenilen-dersler.md` §7.
>
> Kaynak: `local/project rules` §5'ten taşındı (2026-08-04, sadeleştirme).

---

## 1. Dört adım — atlanmaz

```
1. HANGİ KATMAN?  →  2. design.md OKU (bağlayıcı)
                  →  3. Skill seç ve uygula
                  →  4. rosso-frontend ile DENETLE
                  →  5. GÖZLE BAK (ekran görüntüsü)
```

Frontend işi gelince sorma: katmanı belirle, `design.md`'yi oku, skill'i seç,
uygula, müfettişle denetle, **sonucu gözünle gör.**

### ⚠ Adım 5 neden eklendi (2026-08-13)

Journey/Playlists turunda **build + test + type-check ÜÇÜ DE yeşilken**
üç görsel kusur vardı ve hiçbiri otomatik doğrulamaya takılmadı:

| Kusur | Neden testler yakalayamaz |
|---|---|
| `%95` manşette ve kartta İKİ KEZ | İkisi de doğru veriyi doğru render ediyor |
| `%` işareti tamamen kayboldu | `background-clip: text` + `vertical-align` etkileşimi — DOM'da öğe var, boyası yok |
| Hero dokusu yarım kaldı | Maske açısı yanlıştı; CSS geçerli, sonuç yanlış |

Üçü de yalnız kareler tek tek incelenerek görüldü:

```bash
MSYS_NO_PATHCONV=1 node scripts/sayfa-goruntusu.mjs --rota /journey --cihaz desktop
```

Betik sayfayı **viewport viewport** kaydeder (desktop/tablet/mobil, zoom
%100). Ayrıntı: `skill-haritasi.md` → "Görsel doğrulama".

> **Kural:** görsel bir iş bitti denmeden önce en az bir cihazda kareler
> gözden geçirilir. "Yeşil build" bir tasarımın doğru göründüğünü
> KANITLAMAZ — yalnız çöküp çökmediğini söyler.

## 2. Katman → dosya → skill

| Katman | ★ Bağlayıcı dosya | Skill |
|---|---|---|
| **HER UI İŞİNDE** (katmandan bağımsız) | — | **`apple-design`** ⭐ |
| **Dashboard** (çapa) · sosyal · taste | `docs/design/katmanlar/dashboard-design.md` | `apple-design` + `ui-ux-pro-max` |
| **Recap & Journey** (story ekranları, `/journey`) | `katmanlar/recap-journey-design.md` | `apple-design` + `design-taste-frontend` |
| **Admin** (`apps/admin`) | `katmanlar/admin-design.md` | `ui-ux-pro-max` |
| **Landing** (`/`, pricing, blog, help) | `katmanlar/landing-design.md` | `design-taste-frontend` + `high-end-visual-design` |
| **Mobil** (`apps/mobile`) | `katmanlar/mobil-design.md` | `apple-design` + `react-native-skills` |
| Mevcut UI yükseltme | katmanın design.md'si | `redesign-existing-projects` |
| Motion kurma / denetleme | — | `animate` · `review-animations` · `improve-animations` |
| Erişilebilirlik · React kalite | — | `accesslint-scan` · `web-design-guidelines` · `react-best-practices` |
| **HER İŞİN SONUNDA** | katmanın design.md'si | **`rosso-frontend` (müfettiş)** |

> ⭐ **`apple-design` Rosso'nun frontend varsayılan dilidir** (Efendim,
> 2026-08-13: *"asıl istediğim iOS hissi, apple design language"*).
> Admin ve Landing dışındaki her UI işinde katmanın `design.md`'siyle
> BİRLİKTE yüklenir. Detay: `skill-haritasi.md`.
>
> ⚠ Admin bilinçli olarak dışarıda: operatör paneli, ürün yüzeyi değil —
> kendi `admin-design.md` dili geçerli (ops-teal, yoğun bilgi).

## 3. Otorite ve seçim kuralları

1. **Skill design.md'yi ezemez.** Sıra: **kod > katman design.md >
   `rosso-kimligi/` > `stiller/` > skiller**
2. Stil adı geçen her işte (bento, glassmorphism, swiss, editorial, brutalist…)
   `docs/design/stiller/<stil>.md` okunur
3. Katman belirsizse **Dashboard** varsayılır.
   ⚠ `/recap` **liste** sayfası Dashboard'dur; yalnız `/recap/[period]` +
   `/journey` anlatı katmanıdır
4. Genel skiller serbest — bir işte birden fazlası kullanılabilir

## 4. Her UI işinde geçerli sınırlar

AI slop yok · WCAG kontrast · `prefers-reduced-motion` · token kullan
(hardcoded hex yasak) · 8pt ızgara · **3 eşit kart yan yana yasak** ·
neumorphism yasak · **yatay scroll yasak** (geniş içerik kendi kabında kayar).

**Touch/hover:** `docs/design/teknik/touch-hover-capability.md` — dekoratif `:hover`
yalnız `@media (hover: hover) and (pointer: fine)`; birincil aksiyon mobilde
gizlenmez; dokunma hedefi ≥44px.

**Bildirimler:** `docs/design/teknik/bildirim-severity-rehberi.md` — toast /
banner / modal / badge eşlemesi.

**Yükleme & optimistic:** `docs/design/teknik/loading-states-process-feedback.md`
§3 — düşük risk optimistic; taşıma/silme yasak.

⚠ Yeni yüzeylerde tekrar eden 4 boşluk (build/lint/test hiçbirini yakalamaz):
focus ring · taşan sekme şeridi · sessiz hata · accent'i uyarı sanmak.
**Hata/uyarı accent DEĞİLDİR** — accent yalnız durum ve aksiyon işaretler.

## 5. Görsel doğrulama ve testler

**Agent iş şablonları (landing / responsive):**
[`sablon-prompt-engineering.md`](sablon-prompt-engineering.md) (tek tur) ·
[`sablon-loop-engineering.md`](sablon-loop-engineering.md) (ölç–düzelt döngüsü).
Betikler: `scripts/ui-revision-screenshots.mjs`, `faz0-audit-fast.mjs`, `faz1-dogrula.mjs`.

Tarayıcı görülemez. Görsel doğrulama gerekiyorsa **Efendim'den ekran görüntüsü
veya Lighthouse raporu istenir**; kendi başına tarayıcı açılmaz.

Testler **kendiliğinden koşturulmaz** — Efendim "frontend testi yap" dediğinde
ya da büyük bir UI işinin teslim öncesi son adımı olarak:

| Katman | Komut | Ne yakalar | Baseline |
|---|---|---|---|
| Layout audit | `npm run e2e` | Taşma, üst üste binme, ekran-dışı buton, çökmüş kart, yatay scroll | Gerekmez |
| Görsel regresyon | `npm run e2e:visual` | Piksel kıyası (renk/font/ince kayma) | **Efendim onaylı olmalı** |

**Baseline kuralı:** Baseline onaylanamaz. `npm run e2e:visual:update` ile
üretilir → Efendim'e sunulur → "doğru" derse commit'lenir. Onaysız baseline
yalancı geçer.

Yeni public sayfa → `layout-audit.spec.ts`'teki `PUBLIC_PAGES`'e ekle.

## 6. Tasarım fikirlerinin sindirimi

Efendim Instagram/X'ten derlediği UI/UX fikirlerini `docs/design/`'a md olarak
atıyor. Birikmeden işle:

**OKU → yeni dosya mı bölüm mü karar ver → yeniden yaz → adlandır → haritaya
bağla → hamı `archive/tasarim/ham-ilham/`'a taşı → logla**

- **Varsayılan: mevcut dosyaya BÖLÜM ekle.** Yeni dosya yalnız konu gerçekten
  bağımsızsa (yeni stil → `stiller/`, yeni teknik → `teknik/`)
- Renk kombinasyonu → `rosso-kimligi/renk-paleti.md` ·
  Font eşleşmesi → `rosso-kimligi/tipografi.md`
- **Tam güç kuralı:** stil dosyası stili tam gücüyle uygulatabilmeli; bugün
  projede kullanılmıyor olması dosyayı kısıtlamaz
