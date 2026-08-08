# Şablon — Loop Engineering (ölç–düzelt döngüsü)

> **Ne:** Aynı hedef için **birden fazla tur**: ölç → karar → minimal düzelt → tekrar ölç.
> **Ne zaman:** Responsive/layout/CSS bir turda oturmuyor; görsel doğrulama şart.
> **Tek tur yeterliyse:** [`sablon-prompt-engineering.md`](sablon-prompt-engineering.md).
>
> **Kullanım:** Aşağıdaki bloğu kopyala, `[...]` doldur. Her tur sonunda agent
> "TUR N/M" özeti verir; matris tamamlanınca veya max tur dolunca durur.

---

## Kopyala-yapıştır şablonu

```
Görev: [KISA BAŞLIK] — RESPONSIVE LOOP (max [5] tur)

═══════════════════════════════════════════════════════
FAZ 1 — SORUN VE KAPSAM (döngü başlamadan bir kez)
═══════════════════════════════════════════════════════

## Sorun
[Örn. Landing responsive kırıkları: mobilde hikâye kaybı, vitrin taşması, auth split yok.]

## Sabit hedef (turlar boyunca değişmez)
- [Örn. Sinematik landing; vibe vitrin estetik; marketing+auth tutarlı dil]
- [Örn. 320 / 768 / 1440 profesyonel; yatay sayfa scroll YASAK]

## Otoriteler
landing-design.md · landing-page-rehberi.md · kural-frontend-akisi.md · uygulamali-vizyon.md
[Diğer: ../rosso-audit/landing-responsive-audit.md]

## Kapsam
✅ Bu loop: [hero | vitrin | auth-shell | marketing-theme — en fazla 2 alan]
❌ Dışarıda: [pricing içerik, worker, yeni özellik]

## Geçiş matrisi (çıkış — hepsi ✓ olunca DUR)

| Kontrol | 320 | 768 | 1440 |
|---------|-----|-----|------|
| [Hero metin + CTA] | | | |
| [floatCards / mobil alternatif] | | | |
| [Vitrin vibe kartları] | | | |
| [login hikâye/önizleme] | | | |
| Yatay sayfa scroll yok | | | |
| faz1-dogrula geçer | | | |

## Durma kuralları
- Matris tamam → DUR → müfettiş + build + lint + type-check → final rapor
- Max [5] tur doldu, matris eksik → DUR → kalan maddeleri listele (tahmin etme)
- Regresyon (önceden ✓ olan bozuldu) → önce geri al, sonra devam

═══════════════════════════════════════════════════════
FAZ 2 — DÜZELT (her turda tekrarla)
═══════════════════════════════════════════════════════

### TUR N — ÖLÇ (tur başı, kod değiştirmeden)
1. node scripts/ui-revision-screenshots.mjs
2. node scripts/faz0-audit-fast.mjs
3. node scripts/faz1-dogrula.mjs
4. İncele: ../rosso-audit/ui-revision/landing-{320,768,1440}.png, login-320 (before/ altından karşılaştır)
5. faz0-overflow.json: home + login @ 320, 768, 1440 kayıt sayısı

### TUR N — KARAR
- Matris satırlarından hangisi ✗? → **EN FAZLA 1 kök neden** seç
- Bu turda **EN FAZLA 1 bileşen ailesi** veya **2 dosya** düzelt
- scale() ile sıkıştırma yasak; display:none ile hikâye gizleme yasak (bilinçli alternatif kullan)

### TUR N — UYGULA
- [Seçilen kök neden ve minimal diff planı — agent doldurur]

### TUR N — DOĞRULA (tur sonu)
1. ui-revision-screenshots tekrar
2. faz1-dogrula tekrar
3. Matrisi güncelle (✓/✗)

### TUR N — ÖZET (zorunlu format)
```
TUR N/[5] — geçen: [madde listesi]
         — kalan: [madde listesi]
         — sonraki tek düzeltme: [1 cümle]
         — regresyon: yok / [açıklama]
```

═══════════════════════════════════════════════════════
FAZ 3 — YAPTıĞIN (loop bitince bir kez)
═══════════════════════════════════════════════════════

## Final doğrulama
- rosso-frontend müfettiş ([katman])
- npm run build && npm run lint && npm run type-check
- [İsteğe bağlı] node scripts/faz0-audit-fast.mjs tam rapor

## Final rapor (zorunlu)
**Ne yaptım:** [kaç tur, hangi alanlar]
**Sonuç:** Matris ✓/✗ — kalan riskler
**Önce / sonra:** [hangi viewport'ta ne değişti — PNG referansı]
**Sıradaki tek adım:** [Faz B prompt veya Efendim görsel onayı]

## Görev sonu
- logs/YYYY-AA-GG.md → 1–2 satır

Dil: Türkçe, Efendim'e hitap.
```

---

## Tur akışı (şema)

```
FAZ 1: Sorun + kapsam + matris + durma kuralları
           │
           ▼
    ┌──► ÖLÇ (screenshots + taşma + faz1)
    │         │
    │         ▼
    │    KARAR (1 kök neden)
    │         │
    │         ▼
    │    DÜZELT (minimal diff)
    │         │
    │         ▼
    │    DOĞRULA + TUR özeti
    │         │
    └──── Matris tamam mı? ──Hayır──┐
              │ Evet                 │
              ▼                      │ (max tur?)
         FAZ 3: Final rapor         └──► tekrar ÖLÇ
```

---

## Görsel doğrulama araçları (loop'ta sıra)

| Adım | Betik | Ne verir |
|---|---|---|
| Hızlı PNG | `scripts/ui-revision-screenshots.mjs` | landing/vitrin/manifesto @ 320·768·1440 |
| Taşma | `scripts/faz0-audit-fast.mjs` | `faz0-overflow.json` + temsili PNG |
| Programatik | `scripts/faz1-dogrula.mjs` | hero kartları, yatay taşma (konsol) |
| Tam baseline | `scripts/faz0-landing-audit.mjs` | 150 PNG — yalnız faz kapanışında |

---

## Landing örneği (doldurulmuş — referans)

<details>
<summary>Örnek: Landing responsive loop (tıkla)</summary>

```
Görev: Landing sinematik yüzey — RESPONSIVE LOOP (max 5 tur)

FAZ 1 — Sorun: hero kartları mobilde gizli; login@320 form-only; vitrin scroll aşırı uzun.
Matris: hero, floatCards, vitrin, login@320, yatay scroll, faz1-dogrula — 320/768/1440.
Kapsam: hero + vitrin + auth-shell. Max 5 tur.

FAZ 2 — Her tur: ui-revision → faz0-audit-fast → faz1-dogrula → 1 kök neden → max 2 dosya.

FAZ 3 — Matris tamam → müfettiş + build → Efendim'e final rapor + ui-revision PNG'ler.
```

</details>

---

## Cursor `/loop` (isteğe bağlı)

Zamanlı tekrar için (deploy izleme tipi işlerde daha uygun):

```
/loop 30m [LOOP BAŞLIĞI] — Tur protokolünü uygula; matris tamamsa dur ve FAZ 3 raporu yaz.
```

UI/CSS iterasyonunda **manuel tur** (her tur sonunda "devam" / "dur") genelde daha verimlidir.
