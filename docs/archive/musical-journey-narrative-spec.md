# Musical Journey — Modular Narrative Architecture

## Overview

Kullanıcı her yıl için 4 preset seçer → **256 kombinasyon** (4×4×4×4).

256 ayrı monolitik metin yerine **24 el yazımı modül** birleştirilir:

```
finalNarrative = intro[vibe] + core[career_love] + ending[social]
```

| Modül | Boyut | Adet |
|-------|-------|------|
| **Intro** | Overall Vibe | 4 |
| **Core** | Career × Love | 16 |
| **Ending** | Family & Friends | 4 |
| **Toplam** | | **24** |

---

## Modül Sorumlulukları

### Intro (vibe only)

Yılın genel atmosferi. Yaşam alanı adı geçmez. Örnek tonlar:

- **Transformation** — tanıdığın şeylerin yavaşça tanıdık hissettirmemesi
- **Struggle** — dramatik anılar değil, devam etmenin ağırlığı
- **Pause** — görünür ivme yok; yavaşlama anlamlı
- **Discovery** — sorular cevaplardan ağır basıyor

### Core (career × love)

Paragrafın kalbi. 50–85 kelime. İki boyutun duygusal kesişimi; preset isimleri metinde geçmez.

### Ending (social only)

Özet değil; son duygusal iz. ~25–45 kelime.

---

## Yazım Kuralları

- Anlatıcı: roman bölüm girişi — psikolog/koç/astrolog/motivasyon konuşmacısı değil
- His anlat; olay uydurma (ayrılık, sınav, taşınma, iş değişikliği vb.)
- Müzik/şarkı/playlist/ses kelimeleri yasak
- AI klişeleri yasak (kendini bul, yolculuk, evren, kader, konfor alanı…)
- Kategorileri tek tek listeleme yasak
- Son cümle ders vermez

Birleşik paragraf **110–175 kelime** hedeflenir; modüller arasında kesinti hissedilmemeli.

---

## Veri Dosyası

```
data/narrative-modules.json
```

```json
{
  "intro": {
    "transformation": "...",
    "struggle": "...",
    "pause": "...",
    "discovery": "..."
  },
  "core": {
    "focused_peaceful": "...",
    "searching_stormy": "...",
    ...
  },
  "ending": {
    "lone_ranger": "...",
    "crowded": "...",
    "safe_harbor": "...",
    "selective": "..."
  }
}
```

Core anahtar formatı: `{career}_{love}` (snake_case).

---

## Kod

```ts
import { assembleJourneyNarrative } from '@/lib/journey/narratives'

const { narrative, parts } = assembleJourneyNarrative(
  'searching', 'stormy', 'selective', 'transformation'
)
```

---

## Doğrulama

```bash
python scripts/validate_narratives.py
```

- 4 + 16 + 4 modül mevcut
- Kelime aralıkları
- 256 birleşik metin benzersiz
- Yasak kelime / klişe taraması

---

## PostgreSQL Seed (ileride)

Modüller `journey_narrative_modules` tablosuna veya JSONB kolon olarak seed edilebilir.
Runtime'da birleştirme backend'de aynı mantıkla yapılır.
