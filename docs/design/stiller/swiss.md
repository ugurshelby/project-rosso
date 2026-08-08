# Swiss / International Typographic — Rosso Uygulama Rehberi

> **Ne zaman:** Recap story kartları (ızgara disiplini) · veri görselleştirme
> düzeni · Landing bölüm yapısı.
> **Katman:** Recap&Journey · Dashboard (ızgara disiplini olarak)
> **Tam güç kuralı:** Swiss bir "görünüş" değil, bir **disiplin**. Rosso'nun
> 8pt ızgarası ve tipografi hiyerarşisi zaten Swiss temellidir.

---

## Özü — 4 karar

1. **Izgara kutsaldır.** Her öğe ızgaraya oturur; "göze güzel geldiği yer" yok.
2. **Tipografi hiyerarşisi matematikseldir.** Ölçek rastgele değil, oranlı.
3. **Asimetrik denge.** Ortalamak kolaycılık; Swiss ağırlığı dağıtarak dengeler.
4. **Süsleme yok.** İşlevi olmayan çizgi, gölge, ikon eklenmez.

---

## Somut değerler

| Parametre | Değer |
|---|---|
| Izgara birimi | **8px** (Rosso `--space-*` ölçeği) |
| Kolon | 12 kolon, gutter `--space-6` |
| Tipografi ölçeği | 1.25 (majör üçlü) veya 1.333 (mükemmel dörtlü) |
| Hizalama | Sola yaslı (justify **yasak** — nehir oluşur) |
| Satır yüksekliği | Gövde 1.5–1.6 · başlık 1.1–1.2 |
| Baseline hizası | Sütunlar arası taban hizası korunur |

---

## CSS

```css
.swissGrid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: var(--space-6);
  align-items: start;
}

/* Asimetrik ağırlık — 5/7 bölünme, 6/6 değil */
.swissMain { grid-column: span 7; }
.swissAside { grid-column: span 5; }

.swissScale {
  /* 1.25 oranlı ölçek — her adım öncekinin 1.25 katı */
  --step-0: 1rem;       /* 16px gövde */
  --step-1: 1.25rem;    /* 20px */
  --step-2: 1.563rem;   /* 25px */
  --step-3: 1.953rem;   /* 31px */
  --step-4: 2.441rem;   /* 39px */
}

.swissText {
  text-align: left;      /* justify YASAK */
  hyphens: none;
  max-width: 68ch;
}
```

---

## Varyasyonlar

**Hafif (Dashboard ızgara disiplini):** Görünmez Swiss — 8pt hizalama ve
tipografi ölçeği uygulanır ama stil "Swiss görünmez", sadece düzgün durur.

**Orta (Landing bölüm yapısı):** Asimetrik 5/7 bölünme, net tipografi
hiyerarşisi, sola yaslı metin, cömert boşluk.

**Tam güç (Recap story kartı):**
- Devasa display (`clamp(3.2rem, 22cqw, 5.4rem)`), 900 ağırlık
- Negatif harf aralığı `-0.05em`, satır yüksekliği 0.85
- Kenardan taşan tipografi (bilinçli kırpma)
- Yanında minicik mono etiket — uç ölçek kontrastı
- Katı sol hiza, hiç ortalama yok

---

## DO / DON'T

| ✅ DO | ❌ DON'T |
|---|---|
| 8pt ızgarasına oturt | "Göz kararı" 13px boşluk |
| Oranlı tipografi ölçeği | Rastgele font boyutları |
| Sola yasla | `text-align: justify` |
| Asimetrik ağırlık (5/7) | Her şeyi 6/6 böl |
| Boşlukla ayır | Dekoratif ayraç çizgisi |

---

## Rosso'da uygulama

- Rosso'nun **8pt iskeleti** ve tipografi ölçeği zaten Swiss temellidir —
  bu dosya o disiplini açık hâle getirir.
- Recap story kartlarında Swiss + Editorial birlikte çalışır: Swiss ızgarayı,
  Editorial ölçeği verir.
- **`text-transform: uppercase` yasağı** Rosso genelinde geçerli (Swiss
  geleneğinde uppercase yaygındır ama Rosso bunu benimsemedi).
