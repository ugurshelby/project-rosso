# UI Revision Plan — Açık işler

> **Amaç:** Rosso'nun kullanıcıya görünen yüzeylerinde sinematik dil ve web↔mobil
> parite. Tamamlanan fazların özeti:
> [`archive/planlar/ui-revision-plan-TAMAMLANDI-2026-08-06.md`](../../archive/planlar/ui-revision-plan-TAMAMLANDI-2026-08-06.md)
>
> **Otorite:** `docs/design/katmanlar/landing-design.md` · `dashboard-design.md` ·
> `recap-journey-design.md`
>
> **Durum: ✅ KAPANDI (2026-08-06 gece).** İki açık faz da (A-FAZ 7 carousel,
> H-FAZ 1 manifesto) uygulandı ve doğrulandı; dosya arşive taşındı.
> Geriye yalnız **Efendim'in görsel turu** kaldı — tarayıcıda otomatik ölçülemez.

---

## Kuzey yıldızı (tüm bölümler)

1. **Responsive parity** — cihaza özel layout kabul; kalite düşürülmez.
2. **Sinematik dil** — katmanlı ışık, gradyan, cam; neon **ölçülü**.
3. **Anlatı doğruluğu** — mockup gerçek ürünü yansıtır; vibe kartı profil fotoğrafı değil.
4. **Erişilebilirlik** — kontrast ≥ 4.5:1 · `prefers-reduced-motion` · dokunma ≥ 44pt.

---

## Tamamlanan işler (2026-08-06)

| # | Faz | Durum |
|---|---|---|
| 1 | **A-FAZ 7** — Landing vitrin yatay carousel | ✅ Uygulandı |
| 2 | **H-FAZ 1** — Recap manifesto tek kahraman | ✅ Uygulandı |

---

# ✅ A-FAZ 7 — Vitrin: yatay otomatik carousel

> Scroll scrub kaldırıldı; 5 sn otomatik ilerleme, ok/swipe/klavye, nokta rail.

**Dosyalar:** `RecapJourneyScroll.tsx` · `recap-journey-scroll.module.css` ·
`scrolly-timeline.ts` · `scrolly-timeline.test.ts`

**Görsel doğrulama:** Efendim ekran görüntüsü turu (tarayıcıda otomatik ölçülemez).

---

# ✅ H-FAZ 1 — Recap Kart 2: Manifesto — tek kahraman

> Ortada dakika kahramanı, uydu şerit, dipnotlar; mobil parite.

**Dosyalar:** `manifesto-card.tsx` · `manifesto-card.module.css` ·
`apps/mobile/.../manifesto-card.tsx`

---

# Doğrulama matrisi

| Yüzey | 320px | 768px | 1440px |
|-------|-------|-------|--------|
| Landing (tam sayfa) | ✅ `docs/audit/ui-revision/landing-320.png` | ✅ `landing-768.png` | ✅ `landing-1440.png` |
| Vitrin carousel (A-FAZ 7) | ✅ `vitrin-320.png` | ✅ `vitrin-768.png` | ✅ `vitrin-1440.png` |
| Recap manifesto (H-FAZ 1) | ✅ `manifesto-320.png` | ✅ `manifesto-768.png` | ✅ `manifesto-1440.png` |

Manifesto önizleme: `/preview/manifesto` (auth gerektirmez; canlı kart `/recap/[period]` story 2).

**Otomatik regresyon:** `type-check` · `test` · `build` — commit öncesi doğrula.

---

# Ana plan bağlantısı

`00-rosso-ana-plan.md` → **FAZ UI-REVISION** — tamamlandı.

---

*Son güncelleme: 2026-08-06 — H-FAZ 1 + A-FAZ 7 uygulandı.*
