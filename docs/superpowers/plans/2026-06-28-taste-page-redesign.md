# Taste Sayfası Yeniden Tasarımı — Workflow Planı

**Tarih:** 2026-06-28  
**Durum:** Orijinal plan kayboldu; bu dosya mevcut kod ve üretim planından **yeniden çıkarıldı**.

---

## Kapsam

`/taste` — müzik kimliği yüzeyi: IdentityHero, GenreDNA, HeatmapChrono, EraTimeline, LoyalArtists.

Kaynak bileşenler: `src/app/(dashboard)/taste/page.tsx`, `src/components/taste/*`.

---

## Hedefler

1. Aşama 1+ veri ile tüm panellerin tutarlı boş/dolu durumları
2. Genre DNA — enrichment (`tracks.genres`) sonrası açılma; öncesi net CTA
3. Görsel dil — `design/rosso-design-system.md` token/motion ile uyum
4. Kapak görselleri — `research/platform-images-research.md` kısıtlarına uygun proxy

---

## Fazlar

### Faz 1 — Veri bağlamı

- [ ] `data-feature-relations-spec` aşama kilidi UI'da yansıtıldı mı?
- [ ] Enrichment beklerken Genre DNA skeleton + mesaj
- [ ] Platform dağılımı / identity kelimesi export+API birleşimi

### Faz 2 — Layout & bileşenler

- [ ] IdentityHero tipografi matrisi (recap ile tutarlı)
- [ ] HeatmapChrono responsive grid
- [ ] EraTimeline + LoyalArtists kart hiyerarşisi (Bento)

### Faz 3 — Motion & a11y

- [ ] Spring spec: stiffness 380, damping 34
- [ ] `prefers-reduced-motion` guard
- [ ] APCA kontrast denetimi (ui-improvement-plan FAZ UI-A)

### Faz 4 — Doğrulama

- [ ] Aşama 0/1/2 fixture kullanıcıları ile manuel tur
- [ ] Lighthouse a11y ≥ 94

---

## Bağımlılıklar

- FAZ P6 Taste modeli: `plans/active/rosso-production-continuous-plan.md`
- UI token denetimi: `plans/active/ui-improvement-plan.md`
- Taste modül vizyonu: `reference/rosso-recap-module.md` (Musical Journey ilişkisi)

---

## Not

Orijinal superpowers planındaki maddeler burada yoksa, Oturum logları ve PR diff'lerinden tek tek eklenmeli.
