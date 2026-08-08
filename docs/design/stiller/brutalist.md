# Brutalist — Rosso Uygulama Rehberi

> **Ne zaman:** Admin uyarı/alarm blokları (%10) · kritik hata durumları ·
> Recap'te "neo-brutalist etiket" (tag) öğesi.
> **Katman:** Admin (kritik durum) · Recap (yalnız etiket)
> **Tam güç kuralı:** Brutalizm Rosso'da **baharat**, ana yemek değil.
> Bir ekranda tek brutalist blok; ikisi olursa ikisi de etkisini kaybeder.

---

## Özü — 4 karar

1. **Kaçınılmazlık.** Brutalist öğe göz ardı edilemez — amacı budur.
2. **Sertlik.** Yuvarlaklık yok (0-2px), yumuşak gölge yok, geçiş yok.
3. **Ham dürüstlük.** Süslemez, doğrudan söyler. "Bir şeyler ters gitti" değil,
   "Cron 3 saattir çalışmıyor" der.
4. **Yüksek kontrast.** Zeminle arasında tartışma olmaz.

---

## Somut değerler

| Parametre | Değer |
|---|---|
| Yarıçap | **0–2px** (neredeyse sert köşe) |
| Kenarlık | `2px solid` (kalın) · sol şerit `4px` |
| Tipografi | Mono, `font-weight: 700`, `letter-spacing: 0.06em` |
| Kontrast | ≥7:1 (AAA) — uyarı kaçırılamaz olmalı |
| Gölge | Yok (ya da sert offset: `4px 4px 0 0`) |
| Animasyon | Yok — brutalist öğe belirir, süzülmez |

---

## CSS

```css
/* Admin kritik alarm bloğu */
.brutalAlert {
  background: color-mix(in srgb, var(--error) 12%, var(--color-bg));
  border: 2px solid var(--error);
  border-left-width: 6px;
  border-radius: 2px;
  padding: var(--space-4);
  font-family: var(--font-mono);
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--color-text-primary);
}

/* Recap neo-brutalist etiket — Rosso'da canlı desen */
.tag {
  display: inline-block;
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #08090c;
  background: #fff;
  padding: 3px 7px;
  border-radius: 2px;        /* neredeyse sert köşe — brutalist esinti */
}
```

---

## Varyasyonlar

**Hafif (Recap etiketi):** Yalnız sert köşe + mono + yüksek kontrast. Küçük,
sakin ama net. Rosso'da halihazırda kullanılan desen.

**Orta (Admin uyarı):** Kalın kenarlık + sol şerit + mono metin + durum rengi.

**Tam güç (kritik sistem hatası):**
- Tam genişlik blok, `2px` kenarlık, `6px` sol şerit
- Mono, 700, büyük punto (18-20px)
- Sert offset gölge `4px 4px 0 0 var(--error)`
- Animasyon YOK — anında belirir
- Metin doğrudan ve sayısal: *"nightly_sync 4 saattir başarısız (son: 03:12)"*

---

## DO / DON'T

| ✅ DO | ❌ DON'T |
|---|---|
| Ekranda tek brutalist blok | Her uyarıyı brutalist yap |
| Somut, sayısal metin | "Bir hata oluştu" |
| Sert köşe (0-2px) | Yumuşak 16px yarıçap |
| Mono + 700 | Gövde fontuyla uyarı |
| ≥7:1 kontrast | Soluk pastel uyarı |
| Ürün yüzeyinde kullanma | Dashboard'a brutalist blok koy |

---

## Rosso'da uygulama

- **Admin'in %10'u** — `katmanlar/admin-design.md` stil karmasında tanımlı.
- **Ürün yüzeylerinde (Dashboard/Landing) brutalist blok kullanılmaz** — orada
  hata durumu ürün diliyle, sakin anlatılır.
- Recap'teki `.tag` bileşeni bu stilin Rosso'daki kalıcı izidir.
- `--error: #FF6B57` kasıtlı olarak turuncu-kırmızıdır; garnet accent ile
  karışmaz (design-system §7).
