# Palet Denetimi — Green Butter accent sorunu (ölçüm + öneri)

> **FAZ D0 çıktısı.** Efendim (2026-07-20): *"Renk paletlerimizden tam memnun
> değilim, **green-butter için turuncu pek içimi açmadı** mesela, öyle istemiş
> olsam da. Green ve butter ikisi yan yana güzel renkler ama **dashboard
> ekranlarındaki kullanımı iyi değil** istediğim kadar... o yüzden **sana
> bırakıyorum kararları.**"*
>
> ⚠ **Bu rapor KOD DEĞİŞTİRMEZ.** Efendim: *"zaten koda dökmeden ben hepsini
> inceleyeceğim."* Uygulama, onaydan sonra ayrı bir tur.

---

## Teşhis: sorun turuncunun kendisi değil, **tona yakınlık**

Green Butter'ın üç kanalı:

| Rol | Token | Değer | Ton |
|---|---|---|---|
| %60 zemin | `--color-bg` | `#013e37` | 173° (soğuk yeşil) |
| %30 metin | `--color-text-primary` | `#ffefb3` | **47°** (sıcak sarı) |
| %10 vurgu | `--color-accent` | `#FFB020` | **39°** (turuncu) |

**Ölçüm: accent ile metin arasında yalnız 8° ton farkı var.**
Kontrast oranı da 1,59:1 — göz bunları *aynı renk ailesi* olarak okuyor.

Sonuç: 60-30-10'un %30 ve %10 kanalları görsel olarak **tek kanala çöküyor.**
Zemin soğuk yeşil, ama üstündeki her şey aynı sıcak sarı bulanıklıkta.
Efendim'in "içimi açmadı" dediği his tam olarak bu.

### Bu sorun daha önce de yaşandı (ve yarım çözüldü)

`colour-palettes.md` satır 93-101 (2026-07-18 revizyonu) zaten şunu itiraf
ediyor: *"Eski accent butter'dı (#ffefb3) ve `--color-text-primary` ile birebir
AYNIYDI — %30 metin katmanı ile %10 vurgu kanalı aynı renge çöküyor."*

O tur accent'i butter'dan amber'e taşıdı — **kontrast** sorunu çözüldü (AA
geçildi) ama **ton** sorunu çözülmedi: 0° fark yerine 8° fark oldu. Bu, gözün
ayırt edemeyeceği kadar küçük.

### Karşı örnek: Deep Ocean neden çalışıyor?

`palette-jazz`'ta accent (`#D1B28F`) ile metin (`#D1B28F`) **birebir aynı** —
ama orada sorun yok, çünkü palet zaten tek-sıcak-kanal üzerine kurulu ve
ayrışma **parlaklıkla** yapılıyor. Green Butter iki ayrı sıcak ton deniyor ve
ikisi birbirine çok yakın düşüyor.

---

## Çözüm arayışı — ölçülen 3 yol

### ❌ Yol 1: Accent'i altın ailesinde kalıp parlaklıkla ayırmak

| Aday | elevated | metinden ayrışma | AA |
|---|---|---|---|
| `#caa751` (Aged Brass) | 3,82 | 1,99 | ✗ |
| `#DDB966` | 4,67 | 1,63 | ✓ |
| `#E5C478` | 5,21 | 1,46 | ✓ |

**Çıkmaz:** AA için parlaklık artırınca metinden ayrışma düşüyor. İki kriter
birbirini dışlıyor.

### ❌ Yol 2: Mercan tona geçmek (mevcut elevated ile)

| Aday | ton | elevated | metinden ayrışma |
|---|---|---|---|
| `#FF8F6B` | 15° | 3,92 | 1,94 |
| `#FF9575` | 14° | 4,09 | 1,86 |

Ton ayrışması güzel (47° → 15°, tam 32° fark) ama `#025549` elevated yüzeyinde
AA'yı geçemiyor.

### ✅ Yol 3 (ÖNERİLEN): Mercan accent + elevated'ı bir tık koyulaştır

Tek bir token değişikliği üç sorunu birden çözüyor:

| Token | Şu an | Öneri |
|---|---|---|
| `--color-accent` | `#FFB020` | **`#FF8F6B`** (mercan) |
| `--color-bg-elevated` | `#025549` | **`#024a40`** |

**Ölçülen sonuç:**

| Ölçüt | Şu an | Öneri | Değişim |
|---|---|---|---|
| Accent ↔ metin ton farkı | 8° | **32°** | 4× ayrışma |
| Accent kontrast (elevated) | 4,79 | **4,57** | AA ✓ korunuyor |
| Accent ↔ metin ayrışma | 1,59 | **1,94** | belirgin iyileşme |
| Metin kontrast (elevated) | 7,61 | **8,88** | okunabilirlik artıyor |

**Neden mercan?** Rosso'nun ana kimliği zaten garnet/kızıl (`--rosso-500:
#D23B2E`, design-system §2). Mercan o ailenin açık ucu — Green Butter'a *yabancı
bir renk* getirmiyor, markanın kendi rengini yeşil zemine uyarlıyor. Yeşilin
tam karşıtı olduğu için vurgu gerçekten "bağırıyor", ama sıcak olduğu için
butter metinle kavga etmiyor.

**`--color-accent-fg` de güncellenmeli:** `#3D1F00` mercan üzerinde kontrol
edilmeli; muhtemelen daha koyu bir kızıl-kahve gerekir.

---

## Diğer paletler — denetim notu

Efendim: *"Diğer paletler için de geçerli bu."* Aynı ton-yakınlık testi tüm
paletlere uygulanmalı. Green Butter en belirgin vakaydı (8° fark) çünkü tek
"iki ayrı sıcak ton" deneyen palet o. Deep Ocean ve diğerleri tek-kanal
mantığıyla kurulduğu için bu sorunu yaşamıyor — ama **doygunluk/canlılık**
açısından ayrı bir tur gerekebilir.

**Sonraki adım:** Efendim bu öneriyi onaylarsa `colour-palettes.md` + tema CSS
güncellenir, ardından dashboard ekranlarında görsel doğrulama yapılır.
Onaylamazsa alternatif: accent'i tamamen kaldırıp Green Butter'ı **tek-kanal**
palete çevirmek (Deep Ocean modeli) — vurgu parlaklıkla yapılır.
