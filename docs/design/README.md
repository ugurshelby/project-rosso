# README — `docs/design/` Dizini

> **Amaç:** Bu klasörde ne nerede — kaybolmamak. Frontend/UI işi öncesi giriş noktası.
>
> **Rosso'da otorite sırası (kısa):**
> 1. [`rosso-design-system.md`](rosso-design-system.md) — Rosso'ya özgü dil, token, Bento, a11y
> 2. [`foundations/`](foundations/) — web/mobil giriş + mimari özetleri
> 3. [`styles/`](styles/), [`tokens/`](tokens/), [`references/`](references/) — stil / palet / dış referans
> 4. Kökteki evrensel ilkeler (`universal-design-principles.md` vb.) — stilden bağımsız taban
>
> **Son dizin taraması:** 2026-07-16

---

## 1. Klasör ağacı (güncel)

```
design/
├── README.md                          ← bu dosya
├── rosso-design-system.md             ← Rosso ürün tasarım sistemi (proje-özel)
├── universal-design-principles.md     ← evrensel UI ilkeleri
├── ux-laws-reference.md               ← davranışsal UX yasaları
├── premium-design-philosophy.md       ← premium/lüks his dili
├── tasarim-skilleri-rehberi.md        ← hangi tasarım skill'i ne zaman
│
├── colours/                           ← 60-30-10 (references/ ile AYNI kopya)
│   ├── 60-30-10-renk-kurali.md
│   └── best-colour-combos.md          ← ikili/üçlü renk kombo referansı (hex + karakter)
├── tokens/
│   └── colour-palettes.md             ← Rosso palet/token otoritesi (kodla senkron)
├── typography/
│   ├── cinematic-fonts-reference.md
│   └── best-font-pairings.md
├── trends/
│   └── 2026-design-trends-ui-uyarlama.md
├── design-techniques/
│   ├── loading-states-process-feedback.md
│   └── progressive-blur-card-design.md
│
├── foundations/                       ← Rosso giriş noktaları + mimari özet
│   ├── web.md
│   ├── mobile.md
│   ├── mobile-principles.md           ← design.md/Universal… ile AYNI
│   └── master-architecture.md         ← design.md/Master… ile AYNI
│
├── systems/                           ← jenerik web/mobil/kurulum (design.md/ ile AYNI)
│   ├── web-design.md
│   ├── mobile-design.md
│   └── design-system-kurulum-rehberi.md
├── design.md/                         ← systems/ + foundations mimari dosyalarının kopyası
│   ├── web-design.md
│   ├── mobile-design.md
│   ├── design-system-kurulum-rehberi.md
│   ├── Universal Mobile UI_UX … Foundation for `design.md`.md
│   └── Master Design System Architecture (design.md)_ ….md
│
├── styles/                            ← 10 stil rehberi (+ kendi README)
│   ├── README.md
│   └── (10 × *Design System* .md)
│
├── references/                        ← dış ürün / ekran / Spotify referansları
│   ├── 60-30-10-renk-kurali.md        ← colours/ ile AYNI
│   ├── ui-referans-ekran-spec.md
│   ├── spotify-encore-design-system.md
│   └── figma-spotify-kit/
│       ├── album-ekrani.png
│       └── playlist-ekrani.png
│
└── research/
    └── tasarim-ilkeleri-research.md   ← araştırma notu (otorite değil)
```

### Yinelenen içerik (bilinçli not)

| Çift | Durum |
|---|---|
| `colours/60-30-10…` ↔ `references/60-30-10…` | Birebir aynı |
| `systems/*` ↔ `design.md/web|mobile|kurulum` | Birebir aynı |
| `foundations/mobile-principles.md` ↔ `design.md/Universal Mobile…` | Birebir aynı |
| `foundations/master-architecture.md` ↔ `design.md/Master Design…` | Birebir aynı |

**Pratik tercih (Rosso):** `foundations/` + `systems/` + `references/` oku.
`design.md/` ve `colours/` aynı metnin ikinci kopyasıdır — yeni link verirken
birini seçip tutarlı kal.

---

## 2. Ne nerede (dosya özetleri)

### Kök

| Dosya | İçerik |
|---|---|
| `rosso-design-system.md` | Rosso kimliği, token kanonu, Bento, bileşen/a11y özeti — **proje-özel tasarım özeti** |
| `universal-design-principles.md` | Hiyerarşi, bilişsel yük, tutarlılık, a11y, geri bildirim — stil dikte etmez |
| `ux-laws-reference.md` | ~25 davranışsal UX prensibi (karar, dikkat, hafıza, motivasyon, güven) |
| `premium-design-philosophy.md` | Premium/lüks marka dili: az gürültü, boşluk, sınırlı palet |
| `tasarim-skilleri-rehberi.md` | Claude/Cursor tasarım skill seçimi (ne zaman hangisi) |

### `tokens/`

| Dosya | İçerik |
|---|---|
| `colour-palettes.md` | Rosso uygulama paletleri + genre gradyanları; `globals.css` ile senkron |

### `colours/` · `references/` (60-30-10)

| Dosya | İçerik |
|---|---|
| `60-30-10-renk-kurali.md` | %60/%30/%10 kuralı + Samurai Jack örnekleri + Rosso token eşlemesi |
| `best-colour-combos.md` | 16 üçlü + 33 ikili renk kombosu — hex kod + karakteristik tanım, yeni palet/vurgu rengi ararken referans |

### `typography/`

| Dosya | İçerik |
|---|---|
| `cinematic-fonts-reference.md` | Editorial/cinematic display font koleksiyonu |
| `best-font-pairings.md` | Başlık+gövde font ikilileri |

### `trends/`

| Dosya | İçerik |
|---|---|
| `2026-design-trends-ui-uyarlama.md` | 2026 poster/grafik trendlerinin UI'a uyarlanması |

### `design-techniques/`

| Dosya | İçerik |
|---|---|
| `loading-states-process-feedback.md` | Skeleton, progress, işlem geri bildirimi |
| `progressive-blur-card-design.md` | Görsel üstü metin: blur + gradient kontrast |

### `foundations/` (Rosso giriş)

| Dosya | İçerik |
|---|---|
| `web.md` | Web UI giriş + otorite sırası (rosso-design-system → master → tokens → systems) |
| `mobile.md` | Mobil UI giriş + otorite sırası |
| `mobile-principles.md` | Mobil ownership modeli, token katmanları, a11y (uzun sentez) |
| `master-architecture.md` | Web design-system mimarisi: ownership, token naming, pipeline |

### `systems/` (jenerik UX kaynakları)

| Dosya | İçerik |
|---|---|
| `web-design.md` | Web UX DO/DON'T: yoğunluk, 12 kolon, hover/focus |
| `mobile-design.md` | Mobil UX DO/DON'T: thumb zone, 4 kolon, touch |
| `design-system-kurulum-rehberi.md` | Sıfırdan / retrofit design system kurulum adımları |

### `design.md/`

`systems/` + `foundations` mimari dosyalarının **kopyası** (yukarıdaki tabloya bak).
Ayrı içerik yok.

### `styles/`

On stil spesifikasyonu. İndeks: [`styles/README.md`](styles/README.md).

| Stil | Dosya (kısaltılmış) |
|---|---|
| Bento Grid | `Bento Grid Design System_ ….md` |
| Brutalist | `Brutalist UI Design System_ ….md` |
| Card-Based | `Card-Based UI System_ ….md` |
| Dark Mode First | `Dark Mode First Design_ ….md` |
| Editorial | `Editorial UI Design System_ ….md` |
| Glassmorphism | `Glassmorphism Design System_ ….md` |
| Minimalism | `Minimalism Design System_ ….md` |
| Neo-Brutalism | `Neo-Brutalism Design System_ ….md` |
| Neumorphism | `Neumorphism_ ….md` |
| Swiss | `Swiss Design System (International Typographic Style).md` |

### `references/`

| Dosya / klasör | İçerik |
|---|---|
| `ui-referans-ekran-spec.md` | stats.fm / makromusic / Spotify ekran analizi (ilham, kopya değil) |
| `spotify-encore-design-system.md` | Spotify Encore renk token arşivi (entegrasyon yüzeyi için) |
| `60-30-10-renk-kurali.md` | `colours/` ile aynı |
| `figma-spotify-kit/` | Figma kit ekran görüntüleri (album, playlist PNG) |

### `research/`

| Dosya | İçerik |
|---|---|
| `tasarim-ilkeleri-research.md` | Renk/tipografi/Bento araştırma derlemesi — **otorite değil**, arka plan |

---

## 3. Hızlı “nereye bakayım?” tablosu

| İhtiyacın | Bak |
|---|---|
| Rosso'ya özgü kural / token / Bento | `rosso-design-system.md` |
| Web değişikliği öncesi giriş | `foundations/web.md` |
| Mobil değişikliği öncesi giriş | `foundations/mobile.md` |
| Palet / genre gradyanı (kodla uyumlu) | `tokens/colour-palettes.md` |
| Renk oranı (60-30-10) | `references/60-30-10-renk-kurali.md` (veya `colours/`) |
| Yeni palet/vurgu rengi ararken ilham | `colours/best-colour-combos.md` |
| Stil seçimi (brutalist, bento, editorial…) | `styles/README.md` → ilgili stil dosyası |
| Loading / blur kart tekniği | `design-techniques/` |
| Font seçimi | `typography/` |
| Rakip/ürün ekran ilhamı | `references/ui-referans-ekran-spec.md` |
| Spotify renk referansı | `references/spotify-encore-design-system.md` |
| Evrensel ilkeler / UX yasası | `universal-design-principles.md` · `ux-laws-reference.md` |
| Skill hangisi? | `tasarim-skilleri-rehberi.md` |
| Trend ilhamı (commit etme) | `trends/2026-design-trends-ui-uyarlama.md` |

---

## 4. README güncelleme kuralı

Klasöre dosya eklenince / taşınınca:

1. **§1 ağaç** güncellenir  
2. **§2 özet tablosu**na satır eklenir  
3. **§3 hızlı tablo** gerekirse güncellenir  
4. `styles/` değişirse [`styles/README.md`](styles/README.md) da güncellenir  

Yinelenen kopya ekleme — mümkünse tek konuma yaz, diğerini sil veya bu README'de “AYNI” diye işaretle.
