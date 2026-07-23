# HAM İLHAM — Mobil Menü Kalıpları + Glass Efekt Tarifleri

> **Geliş:** Efendim, 2026-07-20 (sohbete yapıştırdı)
> **Durum:** ✅ SİNDİRİLDİ — aşağıda ne alındığı, neyin alınmadığı ve neden.
> Bu dosya arşivdir, **otorite değildir.**

---

## Ne alındı → nereye

| Kaynak bölüm | Nereye | Nasıl |
|---|---|---|
| §1 Mobile Menu Styles (8 kalıp) | `teknik/mobile-design.md` → *"Navigation Patterns"* | Tablo + "Rosso'da yeri" sütunu (bağlayıcı kısım bu) |
| §1 özeti | `katmanlar/mobil-design.md` §5 | Bottom Nav bölümüne bağlantı + yasaklar |
| §2 Inner shadow deseni | `stiller/glassmorphism.md` → *"Üstten ışık"* | CSS'e çevrildi, `.glassIcon` |
| §3 Çift gölge tekniği | `stiller/glassmorphism.md` → *"NEUMORPHISM SINIRI"* | **Uyarı olarak** — bkz. aşağı |

---

## Ne alınMAdı — ve neden

### 1. Figma cam ayarları (`Refraction: 82`, `Depth: 52`, `Dispersion: 50`)

**Karşılığı yok.** Bunlar Figma'nın kendi cam efekti panelinin ayarları;
CSS'te refraction/dispersion/depth diye bir şey **yok**. Tarayıcıda
elimizdeki tek araç `backdrop-filter: blur() saturate()`.

Alınsaydı: uygulanamayan bir tarif, dosyayı gürültüyle şişirirdi.

### 2. Dört ayrı ikon tarifi (çiçek, grafik, takvim, kamera)

**Dördü de aynı tarif.** Değişen tek şey gradyan renkleri; inner shadow ve
glass ayarları dördünde de birebir aynı. Tek desen olarak yazıldı.

### 3. Frame boyutları (`180 × 200`, `250 × 250`)

Figma tuval ölçüleri — web'de anlamı yok. Bizde boyut `--space-*` ızgarası
ve container query ile belirlenir.

### 4. Hardcoded hex gradyanlar

Referans olarak glassmorphism.md'ye **not düşüldü** ama kullanım için
Rosso token'larından türetilmeleri şart — hardcoded hex yasağı.

---

## ⚠ En önemli tespit: §3 aslında neumorphism

Kaynak belge şunu *"gerçekçi glassmorphism için gölge"* diye sunuyordu:

```
Drop Shadow A:  X: 8,   Y: 8,   Blur: 10, siyah %25
Drop Shadow B:  X: -31, Y: -31, Blur: 43, BEYAZ %100
```

Karşılıklı köşelerden koyu + beyaz gölge çifti = **neumorphism'in
tanımlayıcı imzası.** Glassmorphism değil.

Rosso'da neumorphism **yasak** (`stiller/neumorphism.md`): kontrast ölümü,
WCAG AA geçmiyor, koyu temada tamamen çöküyor.

Olduğu gibi alınsaydı kendi kuralımızı çiğnerdik. Bunun yerine
glassmorphism.md'ye **sınır çizgisi tablosu** olarak eklendi: cam yüzeyde
hangi gölge izinli, hangisi yasak.

**Ders:** Dış kaynak bir tekniği yanlış adlandırabilir. "Glassmorphism"
başlığı altında gelen şey neumorphism'di. Başlığa değil, değerlere bak.
