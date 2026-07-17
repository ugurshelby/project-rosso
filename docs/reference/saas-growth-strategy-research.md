# SaaS Growth Strategy — Araştırma Özeti

> **Durum:** Orijinal İngilizce araştırma dosyası kayboldu. Bu özet, marketing spec
> gereksinimleri ve yaygın SaaS monetizasyon ilkelerinden **yeniden derlendi**.
> Detaylı kaynak makale değildir.
>
> **Son güncelleme:** 2026-06-29

---

## Executive summary

Monetizasyon ve konumlandırma, yalnızca acquisition'dan daha verimli büyüme kaldıraçlarıdır. Rosso için **value-based pricing** (özellik listesi fiyatı değil, kullanıcı değeri) ve **üç katmanlı hibrit model** (Free / Pro / Pro+) önerilir.

---

## Pricing modelleri

| Model | Rosso bağlamı |
|---|---|
| Per-seat | Rosso B2C — doğrudan uygulanmaz |
| Usage-based | Export işleme, enrichment API maliyeti — arka planda maliyet takibi |
| Hybrid tier | Free sınırlı taşıma + recap; Pro tam analitik; Pro+ sosyal (ileride) |

---

## Rosso pricing ilkeleri (marketing spec ile uyumlu)

1. **Value-driven headlines** — "X özellik" yerine "ne kazanırsın" dili.
2. **Trust signals** — veri güvenliği, platform uyumluluğu, şeffaf limitler.
3. **FAQ pricing altında** — conversion ve destek yükünü azaltır.
4. **Net limit ifadeleri** — "3/ay" yerine "ayda 3 playlist taşıma".
5. **Önerilen plan badge** — Pro orta segment için görsel vurgu.

Plan detayları: [`superpowers/specs/2026-06-29-marketing-pages-redesign.md`](../superpowers/specs/2026-06-29-marketing-pages-redesign.md).

---

## Unit economics notları

- Spotify Dev Mode (25 kullanıcı) ticari ölçek öncesi kısıt — pricing sayfası ile API gerçekliği uyumlu olmalı.
- Worker/Railway + enrichment maliyeti Pro marjında hesaba katılmalı.
- Ücretsiz katman: taste/recap teaser; Pro: sınırsız taşıma + tam recap.

---

## About / brand positioning

- Hikaye + misyon → `vision/philosophy/rosso-narrative.md` (taslak) ile senkron.
- Rakip konum: Wrapped anlık, Rosso sürekli derinlik + çok platform.
- Sosyal keşif uzun vadeli Pro+ vaadi — spec'te net ayrım.

---

## Referans

- Marketing UI spec: `superpowers/specs/2026-06-29-marketing-pages-redesign.md`
- Ürün kimliği: `vision/philosophy/rosso-identity.md`
