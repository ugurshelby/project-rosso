# Renk Denetimi — 2026-08-10

> **Kapsam:** Deep Violet token mimarisi, bileşenlerde ad-hoc hex, WCAG 2.1 AA.
> **Tetikleyici:** Sistematik renk çarkı uyumu + erişilebilirlik denetimi talebi.
> **Otomasyon:** `node scripts/audit-color-tokens.mjs` → `renk-denetim-raporu.json`

---

## Özet

| Alan | Durum | Not |
|---|---|---|
| Token mimarisi (primitive → semantic) | ✅ Sağlam | `globals.css` ↔ `tokens.ts` senkron |
| OKLCH kaynak modeli | 🟡 Dokümante | Canlı CSS hâlâ HEX çıktı; OKLCH yorum katmanı eklendi |
| Monokromatik nötr skala | ✅ | Mor-sıcak zemin + v1–v5 rampa |
| Triadik kategori renkleri | ✅ | 6 sabit tür; bilinmeyen → mor rampa |
| WCAG kanonik çiftler | 🟡 1 uyarı | `text/error` dolu zemin — büyük metin kuralı |
| Bileşen hex ihlali (çekirdek) | 🟡 Az | Çoğunluk recap mobil + marketing `color-mix` |
| Döküman drift | 🔴 Düzeltildi | `renk-paleti.md`, `dashboard-design.md` `--on-accent` / `--faint` |

---

## 1. Hardcoded hex envanteri

### 1.1 İzinli kaynaklar (otorite)

| Dosya | Hex sayısı | Rol |
|---|---|---|
| `src/app/globals.css` | 34 | Tek palet tanımı |
| `apps/mobile/src/theme/tokens.ts` | 33 | Mobil aynası |
| `src/lib/genre-colors.ts` | 6 kategori | Veri görselleştirme |
| `src/lib/analytics/mood.ts` + mobil | 5 tint | Mood atmosferi |

### 1.2 Bileşen ihlalleri (çekirdek tarama)

`src/components`, `apps/mobile/src/{components,screens,lib}` — allowlist dışı:

| Dosya | Hex | Önerilen eşleme |
|---|---|---|
| `apps/mobile/.../recap-card-frame.tsx` | `#050506` | `colors.bgSunken` |
| `apps/mobile/.../cover-card.tsx` | `#000` | `colors.canvasBlack` |
| `apps/mobile/.../placard-card.tsx` | `#050506` | `colors.bgSunken` |
| `apps/mobile/.../top-artists-card.tsx` | `#0A0910` | `colors.bg` |
| `apps/mobile/.../manifesto-card.tsx` | `#fff` (shadow) | `colors.litHighlight` veya shadow token |
| `apps/mobile/.../PlaylistsScreen.tsx` | 3 adet | `colors.*` + mood token |
| `src/app/global-error.tsx` | 5 adet | `var(--*)` — Next.js fallback, düşük öncelik |

### 1.3 Kabul edilebilir `color-mix` çapaları

Marketing ve landing CSS'te `#000` / `#fff` çoğunlukla `color-mix(in srgb, var(--token) X%, #000)` içinde — **marka rengi değil**, karışım uç noktası. İhlal sayılmaz; yine de yeni kodda `transparent` veya `oklch(0% 0 0)` tercih edilebilir.

### 1.4 Journey / profil / recap web

- `journey-*.module.css` — dönem paletleri (anlatı katmanı istisnası)
- `ProfileHeader.tsx` — genre gradyan haritası (Bölüm 2, `renk-paleti.md`)
- `showcase-mockups.module.css` — marketing mockup (129 hex) — ayrı katman

---

## 2. Token eşleme tablosu (ad-hoc → semantic)

| Ham değer | Bulunduğu yer | Semantic token |
|---|---|---|
| `#0A0910` | recap mobil, tokens | `colors.bg` / `--bg` |
| `#050506`, `#06050C` | recap frame | `colors.bgSunken` / `--color-bg-sunken` |
| `#16141F` | — | `colors.surface` / `--surface` |
| `#7C5CFF` | — | `colors.accent` / `--accent` |
| `#FCD34D` | PlaylistsScreen mood ikon | mood tint veya `--color-warning` türevi |
| `#2A1F2E`, `#5C3A2E` | PlaylistsScreen kart | özel gradyan → token veya `color-mix` |
| `#5b7ea6` … `#7fd3c4` | mood.ts | `MOOD_TINTS` sabiti (ortak modül hedefi) |

---

## 3. WCAG kontrast doğrulaması

Tam sayılar: `renk-denetim-raporu.json`.

### Geçen çiftler (ürün gövdesi)

- Tüm metin rampası × bg / surface / surface-hi → **AA ✓**
- `on-accent` × accent / accent-hover → **AA ✓** (beyaz metin bilinçli reddedildi)

### Dikkat gerektiren

| Çift | Oran | Öneri |
|---|---|---|
| `#F4F4F5` on `#EF4444` | 3,42:1 | Hata şeridinde koyu metin veya daha koyu error tonu; küçük gövde metni kullanma |
| `#FFFFFF` on `#7C5CFF` | 4,35:1 | **Kullanma** — dokümantasyondaki eski `--on-accent: #FFFFFF` hatası |

### Renk tek başına bilgi taşımıyor

- Hata/uyarı: ikon + metin (`bildirim-severity-rehberi.md`)
- Tür grafikleri: legend zorunlu
- Mood: emoji + başlık + tint (tint yedek kanal)

---

## 4. Yapılan iyileştirmeler (bu tur)

1. **`renk-token-mimari.md`** — OKLCH, uyum modelleri, WCAG matrisi
2. **`scripts/audit-color-tokens.mjs`** — tekrarlanabilir tarama + kontrast
3. **`renk-paleti.md`** — `--on-accent`, `--faint` drift düzeltmesi; mimariye link
4. **`dashboard-design.md` §3** — aynı drift düzeltmesi
5. **`globals.css`** — OKLCH primitive yorum bloğu
6. **`tokens.ts`** — `canvasBlack` + recap mobil token hizalaması
7. **`package.json`** — `audit:colors` komutu

---

## 5. Sıradaki adımlar — tamamlandı (2026-08-10 tur 2)

| Öncelik | İş | Durum |
|---|---|---|
| P2 | `PlaylistsScreen.tsx` → `moodHero` token | ✅ |
| P2 | `--color-error-on` + danger/nav butonları | ✅ |
| P3 | `mood-tints.ts` + senkron testi | ✅ |
| P4 | `globals.css` kanonik token'lar → `oklch()` | ✅ |
| P3 | `global-error.tsx` → Deep Violet fallback | ✅ |

**Kalan (düşük öncelik):** Marketing mockup CSS token geçişi · kategori renklerinin OKLCH'ye taşınması.

---

## 6. Denetim komutları

```bash
# Hex ihlali + kontrast JSON
npm run audit:colors

# Mobil tip/lint (token kullanımı)
npm run mobile:check
```
