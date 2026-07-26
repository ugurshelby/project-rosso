# Editorial — Rosso Uygulama Rehberi

> **Ne zaman:** Recap story kartları · Journey yıl kapakları · Landing hero ve
> bölüm başlıkları · blog yazıları.
> **Katman:** Recap&Journey (%50 — bu katmanın ana dili) · Landing (%50)
> **Tam güç kuralı:** Editorial "büyük tipografi" demek değil, **kompozisyon**
> demek. Sulandırma — dozu Efendim seçer.

---

## Özü — 4 karar

1. **Tipografi görseldir.** Metin bilgi taşımaz sadece; ekranın *şeklini* kurar.
   Başlık bir görsel öğedir.
2. **Ölçek kontrastı uçtur.** 4rem başlık ile 0.75rem etiket yan yana durur.
   Ortada güvenli bir 1.2rem yoktur — o dergi değil, rapor olur.
3. **Boşluk lükstür.** Editorial'da boş alan doldurulmaz; bilinçli bırakılır.
4. **Asimetri ritim kurar.** Her şey ortalanmışsa kompozisyon değil, form olur.

---

## Somut değerler

| Rol | Ölçek | Ağırlık | Satır yüksekliği |
|---|---|---|---|
| Poster display | `clamp(2.8rem, 15cqw, 4.4rem)` | 900 | 0.88–1.0 |
| Bölüm başlığı | `clamp(1.8rem, 8cqw, 2.6rem)` | 800 | 1.1 |
| Alt başlık | `clamp(1.1rem, 4cqw, 1.35rem)` | 600 | 1.35 |
| Gövde | 16px / 1.5–1.6 | 400 | — |
| Eyebrow / etiket | 9–11px | 700 | 1 |

| Parametre | Değer |
|---|---|
| Harf aralığı (display) | `-0.03em` … `-0.05em` (büyük metinde negatif şart) |
| Harf aralığı (eyebrow) | `+0.14em` … `+0.2em` |
| Okuma genişliği (gövde) | **max 65-70ch** |
| Display genişliği | max 20-26ch (başlık sarmalı kontrollü olmalı) |
| Bölümler arası boşluk | `--space-12` … `--space-16` |
| `text-wrap` | `balance` (başlık) · `pretty` (gövde) |

---

## CSS (Rosso token'larıyla)

```css
.editorialTitle {
  font-family: var(--font-display);       /* Archivo Black / Bodoni (katmana göre) */
  font-weight: 900;
  font-size: clamp(2.8rem, 15cqw, 4.4rem);
  line-height: 0.9;
  letter-spacing: -0.035em;
  color: var(--color-text-primary);
  text-wrap: balance;
  max-width: 22ch;
  text-shadow: 0 6px 30px rgba(0, 0, 0, 0.5);   /* görsel üstündeyse */
}

.editorialEyebrow {
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;               /* eyebrow — uppercase istisnası */
  color: var(--color-accent);
}

.editorialBody {
  font-size: 1rem;
  line-height: 1.6;
  max-width: 68ch;
  color: var(--color-text-secondary);
  text-wrap: pretty;
}

/* Asimetrik kompozisyon — ortalamaya karşı */
.editorialLayout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-8);
  align-items: end;                        /* taban hizası — dergi düzeni */
}
```

---

## Varyasyonlar

**Hafif (blog yazısı, yardım sayfası):**
Gövde odaklı. Başlık 2rem civarı, bol boşluk, tek kolon, 68ch okuma genişliği.
Editorial burada *okunabilirlik* demek.

**Orta (Landing bölüm başlıkları):**
Başlık 2.6rem, eyebrow + başlık + kısa açıklama üçlüsü. Asimetrik yerleşim
(metin solda, görsel sağda — ya da tersi, bölüm bölüm değişir).

**Tam güç (Recap story kartı, Journey yıl kapağı):**
- Display `clamp(2.8rem, 15cqw, 4.4rem)`, ağırlık 900
- Ekranın %40'ını kaplayan başlık
- Negatif harf aralığı, 0.88 satır yüksekliği (harfler birbirine değecek kadar)
- Görsel üstünde, scrim ile
- Yanında minicik mono etiket (ölçek kontrastı: 4.4rem vs 9px)
- Boşluk cömert — kart içinde sadece 3-4 öğe

---

## DO / DON'T

| ✅ DO | ❌ DON'T |
|---|---|
| Uç ölçek kontrastı (4rem + 9px) | Her şeyi 1.2-1.5rem arasında tut |
| Display'de negatif letter-spacing | Büyük metni varsayılan aralıkla bırak |
| `text-wrap: balance` başlıkta | Başlığın tek kelimeyle sarmasına izin ver |
| Gövdeyi 70ch'de kes | Ekran genişliğinde metin duvarı |
| Asimetrik yerleşim | Her şeyi ortala |
| Boşluğu koru | Boşluğu "boş" sayıp doldur |

---

## Rosso'da uygulama

- **Katman fontu değişir, ilke aynı:**
  - Recap story → **Archivo Black** (poster)
  - Journey → **Bodoni Moda Italic** + Barlow SC 900
  - Landing → **Archivo Black** + tek italik imza kelime (`.leadEmphasis`)
- **`cqw` birimi** story kartlarında kullanılır (container query) — kart kendi
  genişliğine göre ölçeklenir. `.cardShell`'de `container-type: inline-size` var.
- Her `clamp()` **üst sınır taşımalı** — aşırı geniş ekranda başlık taşmasın.
- **Uppercase yasağı** Rosso genelinde geçerli; editorial'da yalnız mono
  eyebrow istisnadır.
- Görsel üstündeki her display metin **scrim/text-shadow** ister.
