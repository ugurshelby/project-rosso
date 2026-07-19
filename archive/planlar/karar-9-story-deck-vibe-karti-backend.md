# Karar #9 — Story-Deck + Vibe Kartı Backend

> **Durum:** ✅ TAMAMLANDI (2026-07-15 doğrulaması — v1 kapsamının tamamı canlı)
> **Kaynak:** `rosso-production-continuous-plan.md` FAZ STORY-DECK, `docs/reference/recap-journey-backend-mimarisi.md`
> **Not:** Bu doküman 2026-07-14'te "kısmen canlı" olarak yazılmıştı; 2026-07-15'te
> Efendim'in isteğiyle kod+DB'den yeniden ölçülüp tamamen güncellendi. Kalan tek
> iş — 14 kart genişlemesinin geri kalanı (Seasons of Your Music + Evergreen) —
> bilinçli olarak v1.1'e ertelendi, açık soru değil.

---

## 1. Modül özeti

| Bileşen | Amaç |
|---|---|
| **Story-Deck (aylık)** | `/recap/[period_label]` — 5 kart (Kapak → Hacim → Top → Tür → Kapanış) |
| **Story-Deck (yıllık)** | `/recap/[period_label]` — 11 kart (Hero → … → Kapanış, spec v1) |
| **Vibe Kartı** | 10 arketip, gerçek sanat eserleri — yalnız Hero/Kapak kartında |
| **build_recap** | Postgres RPC — payload + persona üretir (aylık+yıllık ortak) |
| **build_yearly_recap_extras** | Yıllık-özel alanlar (`year_extras`), `build_recap`'e dokunmadan ekler |
| **get_recap_by_label** | Arşivden belirli dönemi çeker, yıllıksa extras'ı lazy doldurur |

---

## 2. Güncel durum tablosu (kod+DB doğrulaması, 2026-07-15)

| Madde | 2026-07-14'te | Gerçekte (ölçüldü) | Durum |
|---|---|---|---|
| Story-Deck UI (aylık, 5 kart) | UI tamam | `src/components/story-deck/*` canlı | ✅ |
| `get_recap_by_label` RPC | ✅ zaten doğruydu | migration 0062, değişmedi | ✅ |
| Genre geometri | ✅ | `genre-geometry-field.tsx` | ✅ |
| Vibe Kartı veri seti (10) | ✅ | `lib/vibe-cards/data.ts` | ✅ |
| **Vibe eşleştirme + persist** | 🟡 kısmen, karar yok | `matchVibeCard()` dönem-bazlı deterministik seed (`recap.id:periodLabel` yıllık/aylık, `user.id` Taste'te) — DB'ye yazılmıyor ama aynı dönem her zaman aynı kartı üretir (runtime idempotent) | ✅ **Fiilen çözüldü** (bkz. §3.1) |
| **Gerçek sanat eserleri (10)** | ❌ placeholder SVG | `public/vibe-cards/*.webp` — 10 gerçek görsel, `next/image` ile render | ✅ **Tamam** |
| Vibe ataması DB'de saklansın mı | ❌ karar yok | Karar zaten pratikte gereksizleşti — seed deterministik olduğu için runtime hesap = kalıcı sonuç | ✅ **Kapandı** (bkz. §3.1) |
| **Yıllık kart sayısı** | ❌ "5 kart, 14'e büyük iş" | **11 kart canlı** (spec v1 kapsamı tam) — Hero/Yılın Hikâyesi/Listening Journey/Top Songs/Top Artists/Genre Identity/Peak Moments/Discovery/Music Personality/Signature Moment/Closing | ✅ **v1 TAMAM** |
| Milestones 6. kart | 🔄 revizyon bekliyor | Journey'ye taşındı, story-deck'ten tamamen kalktı | ✅ |
| Slayt sayacı dinamik | ❌ bug (`06/05`) | Her deck kendi sabit `total`ını taşıyor (aylık=5, yıllık=12) — ayrı orkestratörler, çakışma yok | ✅ **Düzelmiş** |
| Seasons of Your Music + Evergreen | (14 kartın parçası sayılıyordu) | v1.1'e bilinçli ertelendi (Efendim kararı, 2026-07-14) | ⏸ **Planlı erteleme** |
| 9:16 export | Karar alındı, kod yok | Hâlâ kod yok | ⏸ Ayrı iş, bu kararın kapsamı dışı |

---

## 3. Kararların kapanış notu

### 3.1 Vibe Kartı eşleştirme + persist — KAPANDI

**Karar (2026-07-14, Efendim):** "Her vibe kartı recap dönemine göre seçilir, direkt
taste profilimdekine göre değil... aynı kullanıcı bugün de baksa yarın da baksa
Temmuz 2025 recap'indeki kart aynı kalır."

**Uygulama:** `matchVibeCard(profile, seed)` çağrısı iki yerde farklı girdiyle çalışır:
- **Recap** (`src/app/(dashboard)/recap/[period_label]/page.tsx`): `getPeriodTasteProfile()`
  ile dönem-bazlı sinyaller + seed = `${recap.id}:${periodLabel}` → aynı dönem her
  zaman aynı kartı üretir.
- **Taste** (`src/app/(dashboard)/taste/page.tsx`): global `tasteProfile` + seed =
  `user.id` → güncel/kalıcı kimlik kartı.

**Persist modeli sorusu fiilen kapandı:** DB'ye `vibe_card_id` yazılmıyor (Model A —
runtime only), ama seed+sinyaller dönem bazında sabit olduğu için sonuç pratikte
Model B (payload snapshot) ile aynı davranışı gösteriyor — ekstra migration/kolon
olmadan. Gelecekte performans/audit gerekçesiyle gerçek persist istenirse
`recaps.payload.vibe_card_id` eklenebilir, ama **fonksiyonel olarak gerek yok**.

### 3.2 Gerçek sanat eserleri (10 adet) — KAPANDI

Efendim 10 gerçek sanat eserini temin etti, `public/vibe-cards/*.webp` altında
(1500×1500, q88, metadata temizlenmiş). `vibe-card-art.tsx` placeholder SVG'den
`next/image` ile gerçek görsele geçti. Ayrıca 11 ekstra görsel
(`public/vibe-cards-extra/`) yıllık recap'in diğer kartlarına dağıtıldı (spec:
"her görsel yalnız tek bir kart ailesine ait").

### 3.3 Yıllık recap kart genişlemesi — v1 KAPANDI, v1.1 PLANLI ERTELEME

**Spec otoritesi:** `docs/archive/yillik-recap-14-kart-spec.md` (bu doküman
`recap-journey-backend-mimarisi.md` §3.1'deki eski 14-kart taslağının yerini aldı — orijinal
spec'te Top Albums/Unveiled Skips/Rank Race/Gizli Hazineler/Milestones kaldırıldı,
gerçek veriyle karşılanamayan kartlar atıldı).

**v1 (canlı, 2026-07-15):** 11 kart — Hero, Yılın Hikâyesi, Listening Journey,
Top Songs, Top Artists, Genre Identity, Peak Moments, Discovery, Music Personality,
Signature Moment, Closing. Hepsi deterministik (AI yok), gerçek RPC'lerden
(migration 0091/0092) besleniyor.

**v1.1 (ertelendi, kod yok):** Seasons of Your Music + Evergreen — Efendim'in
kademeli faz kararı, ayrı bir uygulama oturumu gerektirir.

**v1.2 (ertelendi, kod yok):** Playlist oluşturma entegrasyonu (Seasons'ın "Save
Playlist" aksiyonu).

### 3.4 Bilinen bug'lar — hepsi kapandı

| Bug | 2026-07-14'te | 2026-07-15'te |
|---|---|---|
| Slayt sayacı `06/05` | Açık | Kapandı — aylık/yıllık ayrı orkestratör, ayrı sabit `total` |
| Boş sanatçı daireleri (yıllık top) | Açık | Görsel kalıcı altyapı backfill'i (2026-07-15) ile track/artist görselleri dolduruldu — kalan boşluklar veri eksikliği (dinlenmemiş), bug değil |
| `get_recap_by_label` plan drift | Açık | Zaten 2026-07-14'te doğruydu, yalnız plan metni eskiydi |

---

## 4. Kapsam dışı bırakılan, hâlâ açık işler

Bu karar dosyasının kapsamı **story-deck + vibe kartı backend** ile sınırlı.
Aşağıdakiler ayrı, henüz açılmamış işler:

- **9:16 export/paylaşım mekanizması** — `recap-journey-buyuk-revizyon-plani.md`
  Karar #12'de "bu turda kurulacak" denmişti ama `html2canvas`-benzeri yeni bağımlılık
  gerektirdiği için project rules §5 onay kuralı gereği ayrı bırakılmıştı. Hâlâ kod yok.
- **Seasons of Your Music + Evergreen (v1.1)** — bkz. §3.3.
- **Playlist oluşturma entegrasyonu (v1.2)** — bkz. §3.3.

---

## 5. Teknik referanslar (güncel)

| Dosya | Rol |
|---|---|
| `supabase/migrations/0053_recap_data.sql` | `recaps` + `build_recap` (aylık+yıllık ortak) |
| `supabase/migrations/0054_recap_persona.sql` | Persona bloğu |
| `supabase/migrations/0062_get_recap_by_label.sql` | Arşiv okuma |
| `supabase/migrations/0091_yearly_recap_v2.sql` | Yıllık-özel RPC'ler (peak_day/discovery/personality/signature/monthly_genres) |
| `supabase/migrations/0092_yearly_personality_fix.sql` | `mainstream_ness` ambiguous-column canlı bug fix |
| `src/lib/recap/read.ts` | `RecapPayload` + `RecapYearExtras` sözleşmesi, `getPeriodTasteProfile()` |
| `src/lib/recap/yearly-narratives.ts` | Deterministik TS anlatı motorları (Signature Moment, Yılın Hikâyesi, vb.) |
| `src/lib/vibe-cards/match.ts` | Vibe eşleştirme (`matchVibeCard`) |
| `src/components/story-deck/story-deck.tsx` | Aylık orkestrasyon |
| `src/components/story-deck/yearly-story-deck.tsx` | Yıllık orkestrasyon (11 kart) |
| `docs/archive/yillik-recap-14-kart-spec.md` | Yıllık kart spec'i (güncel otorite — eski `recap-journey-backend-mimarisi.md` §3.1'in yerini aldı) |

---

## 6. Sonuç

**Tek cümle:** Story-Deck + Vibe Kartı backend'i v1 kapsamında tamamen bitti —
vibe persist sorusu fiilen çözüldü (deterministik seed), 10 gerçek sanat eseri
canlı, yıllık recap 11 kartla tam, bilinen bug'ların hepsi kapandı. Kalan
(Seasons/Evergreen v1.1, 9:16 export) bilinçli ertelenmiş, açık soru değil.
