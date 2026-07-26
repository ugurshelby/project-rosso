# Admin — design.md (★ BAĞLAYICI)

> **Kapsam:** `apps/admin` (ayrı Railway servisi, ayrı deploy).
> **Kimse bu katmanı kullanıcı olarak görmez** — yalnız Efendim ve operasyon.
>
> ★ Bu dosya bağlayıcıdır. Skill kullanılsa bile **skill buna biat eder.**

---

## 1. Katmanın kimliği

Admin bir **kontrol kulesi**. Amaç güzellik değil, **doğru karar verdirmek**.
Efendim buraya bir şey yolunda gitmediğinde bakar; ekran ona *gerçeği* söylemeli.

**Bu katmanın acı dersi (D1-D4 turu, 2026-07-16):**
> **Panelin söylediği ≠ gerçek.** İki ayrı yerde panel yalan söyledi: biri
> olmayan bir "403 erişim reddedildi" uyduruyordu, diğeri biten cezayı hâlâ
> aktif gösteriyordu.

Bu yüzden Admin'in birinci tasarım kuralı estetik değil **dürüstlük**:
her sayı kaynağıyla doğrulanabilir olmalı, belirsizlik gizlenmemeli.

---

## 2. Stil karması

| Stil | Oran | Nerede | Dosya |
|---|---|---|---|
| **Minimalism** | %60 | Genel düzen — süs yok, işlev var | `stiller/minimalism.md` |
| **Card-Based** | %30 | Metrik kartları, iş listeleri | `stiller/card-based.md` |
| **Brutalist** | %10 | Uyarı/alarm blokları — sert, kaçınılmaz | `stiller/brutalist.md` |

**Karma kuralı:** Sakin zemin + net kartlar; **yalnız kritik durumda** brutalist
sertlik (kalın kenarlık, yüksek kontrast, büyük mono). Alarm her yerdeyse alarm
değildir.

---

## 3. Renk — ürün paletinden TAMAMEN ayrı

| Rol | Değer | Not |
|---|---|---|
| Accent | **`#56B6C2` ops-teal** | Ürün amber'i/garnet'i **YASAK** |
| Zemin | Mavi-tonlu soğuk charcoal | Ürünün sıcak charcoal'ından ayrışır |
| Başarı | `#22C55E` | **Gerçek semantik** — dekoratif değil |
| Uyarı | `#F5A524` | |
| Hata | `#FF6B57` | |

**Neden bu kadar keskin ayrım:** Efendim panele baktığında *"yanlışlıkla ürünün
içinde miyim?"* diye bir an bile tereddüt etmemeli. Ayrım **anlık** olmalı.

Kural çift yönlü: **ops-teal üründe kullanılmaz.**

Detay: `apps/admin`'deki `admin-theme.css`.

---

## 4. Tipografi

| Rol | Font |
|---|---|
| Gövde/UI | Sans (sistem grotesk) |
| **Sayı / metrik / ID** | **Mono, `font-variant-numeric: tabular-nums`** |
| Eyebrow / etiket | Mono, uppercase (bu katmanda uppercase serbest) |

**Sayılar mutlaka tabular** — sütun hâlinde alt alta hizalanmalı, göz kayarken
rakam kaymamalı. Bu operasyonel bir gereklilik.

**Ürün display fontları (Bebas, Archivo Black, Bodoni) buraya girmez.**

---

## 5. Layout

- **Index yoğunluk modu** varsayılan: çok bilgi, sıkı satır, az boşluk.
  Dashboard'ın "canvas" ferahlığı burada israftır.
- Tablo/liste öncelikli. Kart yalnız üst düzey metrikler için.
- 8pt ızgara geçerli ama daha sıkı adımlar (space-2/3) kullanılır.
- Geniş tablolar kendi `overflow-x: auto` kabında kayar.

---

## 6. Bileşen temelleri

| Öğe | Değer |
|---|---|
| Kart yarıçapı | `--radius-md` (12px) — ürüne göre daha sert |
| Buton | `--radius-md` |
| Kenarlık | Belirgin: `1px solid` + durum rengiyle sol şerit (3px) |
| Tablo satırı | Zebra yok; hairline ayraç |

---

## 7. Kontrast

- **Ürüne göre daha yüksek.** Bu ekranlara yorgun gözle, gece, panikle bakılır.
- Gövde ≥ 4.5:1, tercihen 7:1'e yakın.
- Durum renkleri (yeşil/sarı/kırmızı) **yalnız durum bildirir** — dekorasyon
  amaçlı kullanılmaz. Bir şey kırmızıysa gerçekten sorunludur.

---

## 8. Motion

- **Minimum.** Admin'de animasyon dikkat dağıtır.
- Yalnız: durum değişimi (renk geçişi 150ms), açılır panel (200ms).
- Sayfa geçişi animasyonu YOK.
- `prefers-reduced-motion` zaten neredeyse fark etmez — o kadar az motion var.

---

## 9. Efekt & gölge

- **Glass YOK.** Bulanıklık okunabilirliği düşürür, burada okunabilirlik kutsal.
- Gölge minimum: yalnız açılır menü/modal.
- Glow YOK.

---

## 10. DO / DON'T

| ✅ DO | ❌ DON'T |
|---|---|
| Her sayının kaynağını doğrula | Panele "muhtemelen doğrudur" diye güven |
| Belirsizliği göster ("veri yok") | Boş veriyi 0 gibi göster |
| Ops-teal kullan | Ürün amber'i/garnet kullan |
| Tabular mono sayı | Orantılı fontla sayı dizisi |
| Sıkı, yoğun düzen | Ferah "canvas" boşluk |
| Alarmı seyrek ve gerçek tut | Her kartı renklendir |

---

## 11. Sızma yasağı

**Buraya GİRMEZ:** ürün amber (`#F59E0B`) · garnet (`#D23B2E`) · Bodoni ·
Bebas · Archivo Black · glassmorphism · ritüel/anlatı dili.
**Buradan ÇIKMAZ:** ops-teal (`#56B6C2`) — üründe asla görünmez.

---

## 12. Denetim

- [ ] Ürün rengi (amber/garnet) sızmış mı?
- [ ] Sayılar tabular mono mu?
- [ ] Panelin gösterdiği değer canlı sorguyla doğrulandı mı? **(en kritik)**
- [ ] Belirsiz/eksik veri gizleniyor mu, gösteriliyor mu?
- [ ] Durum renkleri gerçekten durum mu bildiriyor?
- [ ] Kontrast operasyonel eşiği (≥4.5, tercihen 7) geçiyor mu?
- [ ] Gereksiz animasyon var mı?
