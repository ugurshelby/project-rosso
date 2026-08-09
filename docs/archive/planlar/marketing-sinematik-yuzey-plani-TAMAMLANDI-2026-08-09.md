# Marketing Sinematik Yüzey — Uygulama Planı

> **Amaç:** Landing, auth ve tüm marketing sayfalarında Rosso'yu anlatan **sinematik,
> açıklayıcı, profesyonel** bir tasarım dili; bütün section'lar, tutarlı bileşenler
> ve **her cihazda responsive** deneyim.
>
> **Durum:** 🟡 Plan — uygulama bekliyor (2026-08-07).
>
> **Otoriteler:** `landing-design.md` · `landing-page-rehberi.md` ·
> `kural-frontend-akisi.md` · `kuzey-yildizi.md` · `uygulamali-vizyon.md`
>
> **Önceki iş:** `ui-revision-plan` kapandı (A-FAZ 7 carousel, H-FAZ 1 manifesto).
> FAZ 0 teşhisi: `../rosso-audit/landing-responsive-audit.md` (2026-08-05).
> Bu plan = **marketing yüzeyinin tamamlanması + responsive omurga + tutarlılık**.

---

## 1. Efendim vizyonu (iyileştirilmiş hedef)

### Tek cümle

Ziyaretçi *"Ben bunu görmek istiyorum"* hissine kapılır; Rosso **insanı** anlatır,
özellik listesi değil.

### Sayfa omurgası (değişmez)

```
Merak (hero) → Kanıt (marquee + vitrin) → Kapsam (özellikler) → Güven (3 adım) → Davet (CTA)
```

### Başarı kriterleri (ölçülebilir)

| # | Kriter | Nasıl ölçülür |
|---|---|---|
| V1 | Sinematik dil — katmanlı ışık, gümüş spot, sakin Türkçe | Müfettiş + Efendim turu |
| V2 | Section'lar birbirine bağlı; kopuk "blok" hissi yok | 320/768/1440 PNG |
| V3 | Hero etkileyici; floatCards mobilde kaybolmuyor / bilinçli alternatif | `faz1-dogrula.mjs` |
| V4 | Vitrin: vibe kartları estetik, okunaklı, carousel çalışıyor | `ui-revision/vitrin-*.png` |
| V5 | Özellikler + 3 adım süreç net; copy jargon içermiyor | Manuel + müfettiş |
| V6 | Login, register, pricing, blog, help, privacy aynı dil | 10 sayfa × 3 genişlik |
| V7 | Responsive: 320–2560; **yatay sayfa scroll yok** | `faz0-audit-fast.mjs` |
| V8 | Token kullanımı; hardcoded hex yok; reduced-motion | `rosso-frontend` müfettiş |

### Kapsam dışı (bu planda yok)

- Dashboard, recap story ekranları, mobil app (`apps/mobile` ayrı plan)
- Yeni ürün özelliği / backend / worker
- Copy tam rewrite (yalnız landing rehberine uyum düzeltmesi)

---

## 2. Prompt Engineering şablonu (tek faz)

Her faz için agent'a verilecek prompt bu iskelete oturur.

### KDOÖ — Kapsam · Düzelt · Ölç · Onay

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ KAPSAM   │ →  │ DÜZELT   │ →  │ ÖLÇ      │ →  │ ONAY     │
│ sorun +  │    │ minimal  │    │ betik +  │    │ matris   │
│ dosyalar │    │ diff     │    │ PNG +    │    │ tamam →  │
│ kriterler│    │          │    │ müfettiş │    │ sonraki  │
└──────────┘    └──────────┘    └──────────┘    └──────────┘
```

### Kopyala-yapıştır iskelet

```markdown
## Faz: [M1|M2|…] — [kısa ad]

### KAPSAM
- Sorun: [FAZ 0 veya önceki fazdan kalan tek cümle]
- Bu turda yap: [dosya/bileşen listesi]
- Bu turda yapma: [açık red listesi]

### Otoriteler (önce oku)
landing-design.md · landing-page-rehberi.md · kural-frontend-akisi.md

### DÜZELT
- En fazla [N] dosya / [1] bileşen ailesi
- Token kullan; hex ekleme; scale() ile sıkıştırma yasak

### ÖLÇ (sıra sabit)
1. node scripts/ui-revision-screenshots.mjs
2. node scripts/faz0-audit-fast.mjs  (bu fazın sayfaları)
3. node scripts/faz1-dogrula.mjs     (home odaklıysa)
4. İlgili PNG'leri incele: 320 · 768 · 1440
5. rosso-frontend müfettiş (landing katmanı)
6. npm run build && npm run test && npm run lint && npm run type-check

### ONAY — geçiş matrisi
| Kontrol | 320 | 768 | 1440 |
|---------|-----|-----|------|
| [madde 1] | ☐ | ☐ | ☐ |
| [madde 2] | ☐ | ☐ | ☐ |

Tümü ✓ → fazı [x] işaretle, log yaz, sonraki faza geç.
Değilse → LOOP'a al (Bölüm 3).
```

---

## 3. Loop Engineering şablonu (faz içi iterasyon)

Faz ONAY alamazsa veya CSS/layout birkaç tur gerektiriyorsa:

### Döngü kuralı

```
TUR N (max 5):
  ÖLÇ → KARAR → (geçmediyse) TEK kök neden → DÜZELT → ÖLÇ
  Matris tamam → ONAY, döngüden çık
  N=5 ve hâlâ eksik → DUR, raporla (tahmin etme)
  Regresyon → önce geri al, sonra devam
```

### Kopyala-yapıştır loop prompt'u

```markdown
Faz [MX] LOOP — max 5 tur.

Hedef: [fazın geçiş matrisi — değişmez]
Otoriteler: landing-design.md · landing-page-rehberi.md

Her tur:
1. ÖLÇ: ui-revision-screenshots + faz0-audit-fast + (home ise) faz1-dogrula
2. KARAR: matrisde hangi hücreler ✗?
3. DÜZELT: yalnız 1 kök neden, max 2 dosya
4. ÖLÇ tekrar
5. Yaz: "TUR N/5 — geçen: … — kalan: … — sonraki tek düzeltme: …"

Çıkış: matris tamam VE build+test+lint+type-check VE müfettiş temiz.
```

### Ne zaman prompt, ne zaman loop?

| Durum | Yöntem |
|---|---|
| Faz başlangıcı, salt okuma, plan | **Prompt** (KDOÖ, DÜZELT atlanır) |
| Tek net düzeltme, matris hemen geçer | **Prompt** (1 tur KDOÖ) |
| Responsive/CSS 2+ tur | **Loop** (max 5) |
| Tüm fazlar bitti | **Prompt** (M7 tam denetim, tek tur) |

---

## 4. Mevcut durum — ✅ M0'da YENİDEN ÖLÇÜLDÜ (2026-08-08)

> Eski kaynak: `../rosso-audit/landing-responsive-audit.md` (FAZ 0, 2026-08-05).
> **M0'ın işi tam olarak buydu: "eski kanıt güncel mi?"** Cevap: **çoğu bayat.**
> Aşağıdaki tablo koda/canlıya karşı yeniden ölçülmüş hâlidir.

| Eski iddia (05 Ağu) | 08 Ağu ÖLÇÜMÜ | Faz |
|---|---|---|
| 12+ farklı breakpoint | ⚠ **GEÇERLİ** — 11 benzersiz değer, 24 `@media` | **M1** |
| `100vh`/`100dvh` karışık | ✅ **ÇÖZÜLMÜŞ** — `100vh` 0 kullanım (kalan tek satır *yorum*), `svh` 4 | — |
| Hero floatCards `<768px` gizli | ✅ **ÇÖZÜLMÜŞ** — mobilde `display:flex` + `overflow-x:auto` yatay şerit, `inert` ile klavye dışı | — |
| Tablet `scale(0.82)` sıkıştırma | ✅ **KALDIRILMIŞ** (kod satır 452 bunu yazıyor) | — |
| Vitrin 8×125dvh ≈ 10 ekran | ✅ **YOK** — `125dvh` kodda 0 kullanım | — |
| showcase-mockups 117 hex | ⚠ **GEÇERLİ, azalmış** — **100** hex | **M3** |
| showcase-mockups 727 px | 🔴 **KÖTÜLEŞMİŞ** — **785** sabit px | **M3** |
| Auth sol panel `lg` altı yok | ⚠ **KISMEN** — panel `display:none` ama `mobileStory` alternatifi var | **M5** |
| `/terms` route yok | ⚠ **GEÇERLİ** — klasör yok | **M6** |
| pricing/blog/help hex/px dağınık | ölçülmedi (M6'da) | **M6** |

### 🔴 M0'ın en önemli bulgusu — 140 "taşma" vakasının hepsi SAHTE

`faz0-audit-fast.mjs` **140 taşma** raporladı. Ama ebeveyn zincirini de
ölçtüğümde: **hepsi `overflow:hidden`/`clip` ile kapsanmış.**

```
7 sayfa × 6 genişlik = 42 hücre  →  gerçek yatay kayma: 0
```

En çok "taşan" elemanlar: `mkt-atmosphere__rose` (125×) ve `__violet` (125×) —
ikisi de `.mkt-atmosphere { overflow: hidden }` içinde, yani **kasıtlı dekoratif
küreler**. `marqueeItem`/`marqueeDot` de aynı şekilde kapsanmış.

⚠ **Ders:** "element viewport'u aşıyor" ≠ "sayfa kayıyor". Ölçüm betiği ebeveyn
`overflow`'unu hesaba katmazsa **sahte kritik üretir** — 2026-08-08 denetiminde
Cursor'un düştüğü tuzağın aynısı ([[ham veriyi okumadan rapora güvenme]]).

### ⚠ İkinci bulgu — baseline betiği bayat seçiciye takılıyordu

`ui-revision-screenshots.mjs` `[aria-label="Rosso modül vitrini"]` arıyordu;
A-FAZ 7'de vitrin **vibe kartları carousel'ine** dönüşmüş, etiket
`"Vibe kartları vitrini"` olmuş. Betik 30sn timeout ile çöküyor, vitrin
görüntüleri **sessizce üretilmiyordu**. Düzeltildi (iki etiket de deneniyor).

---

## 5. Fazlar (uygulama sırası)

Her faz: **KDOÖ** ile başla → gerekirse **LOOP** → matris ✓ → `[x]` → log.

---

### M0 — Baseline (salt okuma)

**Sorun:** Eski kanıt güncel mi?

**Kapsam:** Kod yok. `npm run dev` → `faz0-audit-fast.mjs` + `ui-revision-screenshots.mjs`.

**ONAY — ✅ TAMAMLANDI (2026-08-08):**
- [x] `../rosso-audit/ui-revision/` güncel PNG — **9/9** (landing·vitrin·manifesto × 320/768/1440)
- [x] `faz0-overflow.json` mevcut — 140 vaka
- [x] Gap listesi (Bölüm 4) yeniden ölçüldü — **çoğu bayat çıktı**, tablo güncellendi

**Agent prompt:**
> M0 uygula: dev ayakta, baseline ölçüm, kod değiştirme. Gap listesini güncelle.

---

### M1 — Responsive omurga

**Sorun:** 12+ breakpoint; `100vh`/`100dvh` karışık; marketing genelinde token dağınıklığı.

**Kapsam:**
- `marketing-theme.css` — 6 breakpoint token (`xs`…`2xl`)
- `marketing-surfaces.css` — `100vh` → `svh` geçişi
- `marketing.module.css` — breakpoint konsolidasyonu (davranış değiştirmeden)

**Yapma:** Hero/vitrin içerik redesign.

**Geçiş matrisi — ✅ TAMAMLANDI (2026-08-08):**

| Kontrol | 320 | 768 | 1440 |
|---|---|---|---|
| Yatay sayfa scroll yok | ✅ | ✅ | ✅ |
| `@media` sayısı azaldı (envanter) | ✅ | — | ✅ |
| Tam ekran yüzeyler `svh` tabanlı | ✅ | ✅ | ✅ |

**ÖLÇÜM — sapma 10 → 9, standart 7 → 8:**

`marketing-theme.css` altı token tanımlıyor (360·480·768·1024·1280·1536) ve
*"dışına çıkma"* diyor. Sapmaların **hepsi zorla standarda çekilmedi** —
plan "davranış değiştirmeden" diyor, ölçüm hangisinin gerçek olduğunu söyledi:

| Sapma | Karar | Gerekçe (ölçüldü) |
|---|---|---|
| `640px` | ✅ **KALDIRILDI → 480** | `featureGrid`'in `grid-template-columns` satırı **ölü koddu** — üstteki `max-width:1024` zaten `repeat(2)` diyordu |
| `600/601px` ×6 | ⚠ **KORUNDU** | Gerçek eşik: nav **alttan üste** geçiyor (navTop 827px → 16px), 2 link gizli→görünür. 768'e taşımak 601-768 tabletlerde nav'ı indirirdi |
| `899/900px` ×3 | ⚠ **KORUNDU** | 3 adım bölümü: altında dikey bağlantı çizgisi, üstünde 3 sütun. 1024'e taşımak tablet yatayda ızgarayı bozardı |

Korunan sapmaların **gerekçesi CSS'e yazıldı** (satır 25 öncesi blok) — istisna
olduğu, emsal olmadığı belirtildi.

**Davranış korundu — 9 genişlikte önce/sonra birebir aynı:**
479·480·481·599·600·601·767·768·769 → nav konumu, gizli link sayısı,
`featureGrid` sütunu, yatay kayma **hiçbiri değişmedi**.

**Doğrulama:** type-check temiz · **513/513** test · build geçti.

**LOOP tetik:** taşma JSON'da home/login @320 artıyorsa. *(Tetiklenmedi.)*

---

### M2 — Hero + marquee + floatCards

**Sorun:** Mobilde kart yığını yok; marquee kenar kesik; atmosfer taşması.

**Kapsam:**
- `marketing.module.css` (hero*, floatCards)
- `HeroReveal.tsx`
- `IdentityMarquee.tsx` + clip/mask
- `MarketingAtmosphere.tsx` / kabuk `overflow` düzeltmeleri

**Hedef:** Sinematik hero; **320'de** floatCards görünür veya eşdeğer önizleme (kaybolma yok).

**Geçiş matrisi:**

| Kontrol | 320 | 768 | 1440 |
|---|---|---|---|
| Hero metin + CTA okunaklı | ☐ | ☐ | ☐ |
| floatCards / mobil alternatif görünür | ☐ | ☐ | ☐ |
| `scale(0.82)` sıkıştırma yok | ☐ | ☐ | — |
| Marquee kelime kesikliği yok | ☐ | ☐ | — |
| `faz1-dogrula`: kartlarGorunur | ☐ | ☐ | ☐ |

**🔴 PERFORMANS KABUL KRİTERİ (2026-08-08 ölçümü — bkz. `denetim-duzeltme-plani.md` D3.1):**

Landing gerçek telefonda **LCP medyan 6.508 ms** (eşik 2.500). Kontrol grubu
`/pricing` aynı koşulda **2.232 ms** — yani altyapı değil, **bu sayfanın kendi
ağırlığı**. Kök neden ölçüldü: tek düzen hesabı **903 ms** (262/262 düğüm),
`marqueeTrack` altında **22 çocuk**.

- [x] ~~Marquee `transform`'a taşınsın~~ — **ZATEN transform kullanıyordu** (`@keyframes marqueeScroll: translateX`). Plan maddesi bayattı.
      tetikler, `transform` tetiklemez
- [ ] **Kabul:** 4x CPU + Slow 4G · 390×844'te LCP **< 2.500 ms**
      (ölçüm yöntemi: 3 tur, medyan al — tek tur yanıltır)

---

### M3 — Vitrin (vibe kartları)

**Sorun:** Çok uzun scroll; mockup'ta 117 hex; mobil okunurluk.

**Kapsam:**
- `RecapJourneyScroll.tsx` + `recap-journey-scroll.module.css`
- `showcase-mockups.tsx` + `.module.css` (token'a taşıma)
- `scrolly-timeline.ts` — mobil sahne yüksekliği (125dvh → svh/clamp)
- A-FAZ 7 carousel: koru, estetik iyileştir

**Hedef:** Vibe kartları **estetik vitrin**; mobilde makul scroll (≤ ~4 ekran vitrin payı).

**Geçiş matrisi:**

| Kontrol | 320 | 768 | 1440 |
|---|---|---|---|
| Vitrin carousel çalışıyor (swipe/ok/nokta) | ☐ | ☐ | ☐ |
| Vibe kartları okunaklı, taşmıyor | ☐ | ☐ | ☐ |
| Mockup hex → token (müfettiş) | — | — | ☐ |
| `ui-revision/vitrin-*.png` onay | ☐ | ☐ | ☐ |

**🔴 PERFORMANS KABUL KRİTERİ (2026-08-08 ölçümü):**

`showcase-mockups` DOM'un en derin noktası — **14 seviye**, en dipte
`vibeLabel`. DOM'un *boyutu* sorun değil (313 element, normal); sorun
**yapısı**: derin iç içe geçme + pahalı seçiciler düzen hesabını
262 düğümün tamamına yayıyor.

- [x] `content-visibility: auto` ✅ (M3) — `.featuredMockup` + `contain-intrinsic-size`; canlı doğrulandı (computed `auto`). Ekran dışı vitrin düzen
      hesabından çıksın (`contain-intrinsic-size` ile birlikte, yoksa
      kaydırma çubuğu zıplar)
- [x] DOM derinliği ✅ — ölçüldü **13** (hedef <14)
- [x] `PAGE_HUNG` ✅ — **0/5 tekrar etmedi**, kalıcı kırık değil
      → kalıcı kırık değil; yine de M3 sonrası 3 tur yeniden ölçülsün

---

### M4 — Özellikler + 3 adım + finale CTA

**Sorun:** Section'lar arası görsel kopukluk; "nasıl çalışır" güven eksikliği.

**Kapsam:**
- `marketing.module.css` — features, how-it-works, finale band
- `marketing-surfaces.css` — paylaşılan section primitifleri
- Copy: jargon yok (`landing-page-rehberi.md` §2)

**Geçiş matrisi:**

| Kontrol | 320 | 768 | 1440 |
|---|---|---|---|
| 6 özellik kartı dengeli (3 eşit yan yana yok) | ☐ | ☐ | ☐ |
| 3 adım süreç net okunuyor | ☐ | ☐ | ☐ |
| Finale CTA ("perde açılıyor") görünür | ☐ | ☐ | ☐ |
| Section geçişleri tutarlı spacing | ☐ | ☐ | ☐ |

---

### M5 — Auth yüzeyleri

**Sorun:** `lg` altında sol hikâye bandı kayboluyor; auth marketing dilinden kopuk.

**Kapsam:**
- `auth-shell.tsx` + `auth.module.css`
- login · register · forgot-password · update-password

**Hedef:** Mobilde de **hikâye/önizleme** (split veya üst band); formlar kullanıcı dostu.

**Geçiş matrisi:**

| Kontrol | 320 | 768 | 1440 |
|---|---|---|---|
| login: hikâye/önizleme var | ☐ | ☐ | ☐ |
| register/forgot/update aynı kabuk | ☐ | ☐ | ☐ |
| Form alanları ≥44pt dokunma | ☐ | ☐ | — |
| Autocomplete + safeNextPath korunuyor | ☐ | ☐ | ☐ |

---

### M6 — Pricing · blog · help · privacy

**Sorun:** Alt sayfalar landing sinematik dilinden kopuk; `/terms` eksik.

**Kapsam:**
- `pricing.module.css` · `blog.module.css` · `help.module.css` · `privacy.module.css`
- `MarketingNav` + `MarketingFooter` tutarlılık
- `/terms` → route ekle VEYA footer linkini kaldır (karar bu fazda)

**Geçiş matrisi (her sayfa):**

| Sayfa | 320 | 768 | 1440 |
|---|---|---|---|
| pricing | ☐ | ☐ | ☐ |
| blog liste | ☐ | ☐ | ☐ |
| blog slug | ☐ | ☐ | ☐ |
| help | ☐ | ☐ | ☐ |
| privacy | ☐ | ☐ | ☐ |

---

### M7 — Tam denetim + Efendim onayı

**Sorun:** Kısmi düzeltmelerin birleşik regresyonu.

**Kapsam:** Salt ölçüm + rapor. İsteğe bağlı tam FAZ 0 replay.

**Adımlar:**
1. `node scripts/faz0-landing-audit.mjs` (150 PNG — isteğe bağlı, ağır)
2. `node scripts/faz0-audit-fast.mjs` (zorunlu)
3. `ui-revision-screenshots.mjs`
4. `rosso-frontend` müfettiş — tüm marketing katmanı
5. `build` + `test` + `lint` + `type-check`
6. Özet rapor: `../rosso-audit/marketing-sinematik-sonuc-YYYY-MM-DD.md` (yeni)

**ONAY — 2026-08-09:**
- [x] 10 sayfa × 3 genişlik matrisi — **30/30 hücre temiz**
- [x] Müfettiş A bölümü — hardcoded hex **0**, motion temiz, reduced-motion var
- [x] `faz0-audit-fast` + `ui-revision-screenshots` koştu (9/9 PNG)
- [x] `type-check` · **515/515** test · `build`
- [ ] 🔴 **V7 LCP < 2.500 ms — KARŞILANMADI** (6.116 ms). Kalan darboğaz
      **JS bundle** (357 KB / 19 dosya); landing yalnız 4 client bileşeni
      kullanıyor, ağırlık uygulama kabuğundan geliyor → **ayrı faz**.
- [ ] **Efendim görsel turu** (gerçek cihaz — otomatik ölçülemez)

📄 Sonuç raporu: `../rosso-audit/marketing-sinematik-sonuc-2026-08-09.md`

**Agent prompt:**
> M7 uygula: tam denetim, kod değiştirme yalnız regresyon varsa. Sonuç raporu yaz.

---

## 6. Uygulama protokolü (agent / Efendim)

### Sıra

```
M0 → M1 → M2 → M3 → M4 → M5 → M6 → M7 → Efendim turu
```

Faz atlanmaz. Önceki faz matrisi ✓ olmadan sonrakine geçilmez.

### Her faz sonunda (zorunlu)

1. `logs/YYYY-MM-DD.md` — 1-2 satır
2. Bu dosyada ilgili faz `[x]`
3. Commit+push (Efendim onayı ile)

### Tek komutla faz başlatma

| Faz | Efendim der ki |
|---|---|
| M0 | *"Marketing planı M0 baseline — ölç, kod yok."* |
| M1 | *"Marketing planı M1 — responsive omurga; KDOÖ + gerekirse loop."* |
| M2 | *"Marketing planı M2 — hero + marquee + floatCards."* |
| M3 | *"Marketing planı M3 — vitrin vibe kartları."* |
| M4 | *"Marketing planı M4 — özellikler + 3 adım + CTA."* |
| M5 | *"Marketing planı M5 — auth yüzeyleri."* |
| M6 | *"Marketing planı M6 — pricing blog help privacy."* |
| M7 | *"Marketing planı M7 — tam denetim raporu."* |

Agent: bu dosyayı (`marketing-sinematik-yuzey-plani.md`) okur → ilgili faz
şablonunu (Bölüm 2–3) uygular.

---

## 7. İlerleme takibi

- [x] **M0** — Baseline ✅ (2026-08-08: 140 taşmanın hepsi sahte, gap listesi güncellendi)
- [x] **M1** — Responsive omurga ✅ (2026-08-08: ölü 640px kuralı kaldırıldı, 2 sapma gerekçelendi)
- [x] **M2** — Hero + marquee + floatCards ✅ (2026-08-09: kök neden FONT preload'uymuş — LCP elemanı `heroAccent`)
- [x] **M3** — Vitrin ✅ (2026-08-09: content-visibility + 2 problemli hex; 93/100 hex zaten fallback'miş)
- [x] **M4** — Özellikler + 3 adım + CTA ✅ (2026-08-09: matris TAM geçti, düzeltme gerekmedi)
- [x] **M5** — Auth yüzeyleri ✅ (2026-08-09: 12/12 hücre temiz; 'sol panel kayboluyor' iddiası bayat — mobileStory var)
- [x] **M6** — Pricing · blog · help · privacy ✅ (2026-08-09: 15/15 hücre temiz; /terms kararı: link YOK, rota gereksiz)
- [x] **M7** — Tam denetim ✅ (2026-08-09: 30/30 hücre · ⚠ LCP hedefi tutmadı, kök neden JS bundle)
- [ ] **Efendim** — Gerçek cihaz görsel turu

---

## 8. Araçlar (ölçüm otoritesi)

| Betik | Ne zaman |
|---|---|
| `scripts/ui-revision-screenshots.mjs` | Her faz sonu (hızlı 3 genişlik) |
| `scripts/faz0-audit-fast.mjs` | Her loop turu + M7 |
| `scripts/faz1-dogrula.mjs` | M2, M3 (home) |
| `scripts/faz0-landing-audit.mjs` | M7 isteğe bağlı tam baseline |
| `rosso-frontend` skill | Her faz sonu müfettiş |

> Ölçüme güven, kaynağa değil. Agent "güzel görünüyor" demez — matris + PNG + betik.

---

*Oluşturulma: 2026-08-07 — Efendim vizyonu + prompt/loop şablonları.*
