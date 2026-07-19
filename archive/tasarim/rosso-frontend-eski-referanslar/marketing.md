# Rosso — Marketing Katmanı

> **Kapsam:** landing, pricing, blog, help.
> **Kimlik (§1.5, birebir):**
> Tipografi imzası → *Archivo display + **tek** serif-italik imza kelime (`.leadEmphasis`)*.
> Renk kimliği → *Amber accent, sıcak charcoal — davetkâr*.
> **Önce oku:** `shared-foundations.md` (token, tipografi rolleri, buton, a11y, motion tabanı).

Marketing'in `rosso-design-system.md` içinde **katman-özel ayrı bölümü yoktur**;
kimliği §1.5 satırı + aşağıdaki çapraz-referanslarla kurulur. Kural değişmeden
şu ortak/dashboard bölümlerine yaslanır:

## Katman-özel kurallar

- **Tek imza kelime (`.leadEmphasis`):** Marketing yüzeyinde Fraunces serif-italik
  **yalnızca tek bir vurgu kelimesinde** kullanılır. Yaygınlaştırma = vurgu enflasyonu
  (§1.5 kural 1). Font rolleri ve Fraunces tanımı → `shared-foundations.md` §3.
- **Amber accent + sıcak charcoal, davetkâr ton** — ama 60:30:10 disiplini aynen geçerli
  (bir viewport'ta tek "bağıran" birincil vurgu). Token/oran → `shared-foundations.md` §2.

## Çapraz referanslar (marketing'in yaslandığı bloklar)

| Marketing ihtiyacı | Nerede |
|---|---|
| Landing/pricing hero + Bento (3 eşit kart yasağı) | `dashboard.md` §4.2, §4.3 |
| **Landing Navbar** (pill glassmorphism, `navFade`, mobil alt nav) | `dashboard.md` §5.1 |
| **Hero Reveal** (landing kaskad, `{ stiffness: 280, damping: 36 }`) | `recap-journey.md` §8.3 (paylaşımlı blok) |
| Buton hiyerarşisi / Primary CTA | `shared-foundations.md` §6.1 |
| Renk, tipografi rolleri, a11y, motion tabanı | `shared-foundations.md` §2, §3, §7, §8 |

> Son söz her zaman canlı `docs/design/rosso-design-system.md`'dir.
