# Şablon — Prompt Engineering (tek tur)

> **Ne:** Agent'a tek mesajda verilecek iş tanımı. Tek turda: ölç → uygula → doğrula → raporla.
> **Ne zaman:** Kapsam net, 1–3 dosya veya tek faz (denetim, hero, auth kabuk vb.).
> **Loop gerekir mi?** Responsive/CSS birkaç turda oturacaksa → [`sablon-loop-engineering.md`](sablon-loop-engineering.md).
>
> **Kullanım:** Aşağıdaki bloğu kopyala, `[...]` alanlarını doldur, agent'a yapıştır.

---

## Kopyala-yapıştır şablonu

```
Görev: [KISA BAŞLIK — örn. Landing Faz A: hero + vibe vitrin]

═══════════════════════════════════════════════════════
FAZ 1 — SORUN VE KAPSAM (önce bunu netleştir, sonra koda geç)
═══════════════════════════════════════════════════════

## Sorun / fırsat
[Ne yanlış veya eksik? Örn: mobilde hero kartları gizli; login'de hikâye bandı kayboluyor; vitrin 10 ekran scroll.]

## Vizyon (başarı tanımı — ölçülebilir)
- [Örn. Sinematik, açıklayıcı landing; section'lar bütün; vibe vitrin estetik]
- [Örn. Marketing + auth aynı sinematik dil]
- [Örn. 320 / 768 / 1440'da yatay scroll yok; hikâye kaybolmuyor]

## Otoriteler (sırayla oku)
1. docs/reference/kural-frontend-akisi.md
2. docs/design/katmanlar/[KATMAN]-design.md
3. [Varsa: landing-page-rehberi.md · uygulamali-vizyon.md · kuzey-yildizi.md]
4. [Varsa mevcut teşhis: ../rosso-audit/landing-responsive-audit.md]

## Kapsam — BU TURDA
✅ Yap: [dosya/bölüm listesi]
❌ Yapma: [dashboard, worker, içerik rewrite, yeni özellik …]

## Geçti sayılma kriterleri (hepsi ✓ olmalı)
- [ ] 320px: [örn. hero CTA + vitrin anlamlı]
- [ ] 768px: [örn. scale sıkıştırma yok]
- [ ] 1440px: [örn. sinematik denge]
- [ ] Auth/marketing tutarlılık: [örn. login@320 hikâye alternatifi]
- [ ] Yatay sayfa scroll yok
- [ ] Token ihlali / hardcoded hex yok (müfettiş)
- [ ] build + lint + type-check geçer

═══════════════════════════════════════════════════════
FAZ 2 — DÜZELT (uygula)
═══════════════════════════════════════════════════════

## Önkoşul
- Dev: npm run dev (3847) — yoksa başlat

## Baseline (kod değiştirmeden önce)
1. node scripts/ui-revision-screenshots.mjs  → ../rosso-audit/ui-revision/
2. [Gerekirse] node scripts/faz0-audit-fast.mjs → taşma envanteri
3. Gap analizi: otoritelere karşı madde madde geçti / kısmen / eksik

## Uygulama kuralları
- Katman design.md bağlayıcı; skill design.md'yi ezemez
- Hardcoded hex ekleme; prefers-reduced-motion koru
- Minimal diff — bu turda en fazla [N] dosya / [1] bileşen ailesi
- Tahminle kod yazma; şüphede canlı ölç (ölçüme güven)

## Muhtemel dosyalar
- [src/app/(marketing)/page.tsx, marketing.module.css, …]
- [src/app/(auth)/auth-shell.tsx, auth.module.css, …]

═══════════════════════════════════════════════════════
FAZ 3 — YAPTıĞIN (doğrula ve raporla)
═══════════════════════════════════════════════════════

## Son kontrol
1. node scripts/ui-revision-screenshots.mjs (sonra)
2. [Gerekirse] node scripts/faz1-dogrula.mjs
3. rosso-frontend müfettiş denetimi ([katman])
4. npm run build && npm run lint && npm run type-check

## Rapor formatı (zorunlu)
**Ne yaptım:** [1–3 cümle]
**Sonuç:** Geçti kriterleri ✓ / Kalan ✗ (madde madde)
**Görsel:** [hangi PNG'ler iyileşti — landing-320, login-768 …]
**Sıradaki tek adım:** [Faz B veya loop önerisi]

## Görev sonu
- logs/YYYY-AA-GG.md → 1–2 satır
- [Kalıcı API/tablo yoksa teknik-mimari güncelleme gerekmez]

Dil: Türkçe, Efendim'e hitap. Ham log yapıştırma.
```

---

## Landing örneği (doldurulmuş — referans)

<details>
<summary>Örnek: Landing Faz A — hero + vitrin (tıkla)</summary>

```
Görev: Landing Faz A — hero + vibe vitrin + auth hikâye bandı

FAZ 1 — Sorun: FAZ 0'da hero kartları <768px gizli; login mobilde yalnız form.
Vizyon: Sinematik landing omurgası (hero → marquee → vitrin → 6 özellik → 3 adım → CTA).
Otoriteler: kural-frontend-akisi · landing-design · landing-page-rehberi · uygulamali-vizyon.
Kapsam ✅: / hero, RecapJourneyScroll, auth-shell. ❌: pricing/blog içerik, dashboard.

FAZ 2 — Baseline: ui-revision-screenshots + faz0-audit-fast. Düzelt: marketing.module.css, auth.module.css.

FAZ 3 — faz1-dogrula + müfettiş + build. Rapor: Ne yaptım → Sonuç → Sıradaki: Faz B (pricing/blog yüzey).
```

</details>

---

## Ne zaman prompt, ne zaman loop?

| Durum | Araç |
|---|---|
| Salt okuma denetim (FAZ 0) | Prompt — kod yok |
| 1–2 net CSS düzeltmesi | Prompt |
| Responsive birkaç turda oturur | Loop şablonu |
| Efendim görsel onayı öncesi tam matris | Prompt (faz0-audit-fast veya tam FAZ 0) |
