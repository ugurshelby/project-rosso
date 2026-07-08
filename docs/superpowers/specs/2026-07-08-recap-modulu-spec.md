# Rosso Recap & Musical Journey Modülü — Uygulama Spec'i (2026-07-08)

> **Durum:** KAYDEDİLDİ, beklemede. Social media modülü bitince ele alınacak (Efendim kararı).
> **Otorite:** Kararlar `docs/vision/rosso-recap-module.md`. UI `docs/design/`. Bu spec
> o kararları somut şema/RPC/route/bileşene çevirir.
>
> **Kapsam gerçeği:** Sayfa mimarisi (dashboard/recap/playlists) FAZ DASHBOARD +
> RECAP-ARCH'ta CANLIDA (2026-06-26). Anlatı motoru (`assembleJourneyNarrative`,
> 256 kombinasyon) FAZ JOURNEY'de HAZIR. Bu spec **RECAP-DATA → WORKER → STORY-DECK →
> PERSONA → EXPORT → JOURNEY** fazlarını (veri altyapısı + hesaplama + UI) tanımlar.
> Artık genre/taste verisi (P6) mevcut olduğu için recap hesaplaması besleneBİLİR.

---

## 0. İlkeler (recap-module §0)

- Motto: "Wrapped bir parti, Rosso bir günlük." Lehine çerçeveleme; hiçbir metrik
  olumsuz değil. Klinik metrik YOK (İlke 1): "Gece Melankolisti" estetik persona
  kalır; "Sad %X" yüzde kartı YOK.
- Tasarım bağımsızlığı: `/recap` görsel olarak ana app'ten ayrı (dinamik tipografi,
  gradient, animasyon). Yan kaydırma yasağı (dikey bento).
- Otomatik varsayılan + opt-in sahiplenme (İlke 2): persona/anlatı otomatik; kullanıcı
  isterse persona kelimesi değiştirir, tek satır anı ekler — zorunlu değil.

---

## 1. VERİTABANI (FAZ RECAP-DATA)

```sql
CREATE TABLE public.recaps (              -- recap-module §9
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  period_type VARCHAR(10) CHECK (period_type IN ('month','year')),
  period_label VARCHAR(50), period_start DATE, period_end DATE,
  status VARCHAR(10) DEFAULT 'live' CHECK (status IN ('live','frozen')),
  payload JSONB NOT NULL, schema_version INT DEFAULT 1,
  generated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, period_type, period_label)
);
-- live = içinde bulunulan dönem (incremental); frozen = geçmiş (kalıcı)

CREATE TABLE public.user_identity_signals (  -- export sinyalleri (persona motoru besler)
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  signal_type TEXT NOT NULL,   -- first_to_discover|unlike_combination|spotify_inferred_genres|
                               -- daylist_mood_aggregate|search_metrics|wrapped_bootstrap
  signal_value JSONB NOT NULL, source TEXT, created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE public.user_library_gap (       -- "beğendin ama dinlemedin" (Kart 12)
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  track_uri TEXT, track_name TEXT, artist_name TEXT, liked_at TIMESTAMPTZ,
  gap_type TEXT  -- liked_never_played | liked_rarely_played
);
-- playlist_track_events ZATEN var (0025). journey_* tabloları FAZ JOURNEY'de.
-- RLS hepsinde auth.uid() = user_id.
```

## 2. WORKER (FAZ RECAP-WORKER + export parser)

- ZIP parser genişletmesi (recap-module FAZ RECAP-DATA):
  `Wrapped2025.json` → wrapped_bootstrap + topArtistRace; `YourSoundCapsule.json` →
  FIRST_TO_DISCOVER; `Inferences.json` → spotify_inferred_genres; `YourLibrary.json` ×
  streaming history → user_library_gap; `SearchQueries.json` → search_metrics (aggregate,
  ham log SAKLAMA); `DaylistGenerated.json` → daylist_mood_aggregate.
  Güvenlik kapısı: `Identifiers/UserAttributes/DeviceIdentifier/AdsIdentity*.json` → hard-discard.
- Hesaplama pipeline: dinleme aggregation (P6 track weights + genre vector kullanır) →
  payload jsonb → `recaps` upsert. Cron: aylık (ayın 1'i) + export-sonrası batch (geçmiş).
- Persona (§4): deterministik kural tablosu (baskın tür/entropi/temporal/sadakat/küratör/
  erken-keşif/sürpriz) → füzyon başlık `{Temporal}{Tür} {Dönem}`.

## 3. RPC + UI

```
get_latest_monthly_recap(p_user_id) / get_latest_yearly_recap(p_user_id)
list_recaps(p_user_id, period_type)  / get_user_identity_signals(p_user_id)
```
- Dashboard "Your Recaps" + recap arşiv kartları gerçek veriye bağlanır.
- Story-deck (`/recap/[period_label]`): aylık 6 kart (§2.1), yıllık 14 kart (§3.1).
  Spring `{stiffness:380, damping:34}`; story bar; reduced-motion statik fallback.
- Export kartları (10-12): wrapped_bootstrap doluysa göster, boşsa atla (graceful).
- Story export (FAZ EXPORT): client-side Canvas, 3-kart (Identity/Top Matrix/Journey),
  1080×1920, Rosso watermark.

## 4. MUSICAL JOURNEY (FAZ JOURNEY, v1.1)

- Anlatı motoru HAZIR (`src/lib/journey/narratives.ts`, 256 kombinasyon).
- Kalan: `journey_snapshots/arc/milestones` migration; `/journey` rotası; worker
  pipeline; kilit (tüm yıllık recap izlendi + 4 anket → `assembleJourneyNarrative`);
  dönem isimlendirme (§10.5); dikey zaman çizelgesi UI; drift görselleştirme.

## 5. AÇIK TERCİHLER (Efendim kararı bekler — recap-module "AÇIK TERCİH NOKTALARI")

#4 çerçeve cümleleri deterministik/LLM · #5 export render · #7 journey metafor ·
#8 tür evrimi grafiği (streamgraph/alan) · #9 journey rota · #11 milestone v1 mi ·
#13 export kartı fallback (atla/placeholder) · #14 liked_weight değeri ·
#15 "Spotify vs Rosso" nerede · #16 topArtistRace URI→ISRC çözümü.
→ Bu spec uygulanırken bu noktalarda Efendim'e sorulacak (social'daki gibi
  önden onay YOK; recap ayrı ele alınacak).

## 6. İNŞA SIRASI (social bitince plana işlenir)

R1 RECAP-DATA (şema+parser) → R2 RECAP-WORKER (hesaplama+persona) → R3 RPC+bağlama →
R4 STORY-DECK UI → R5 EXPORT → R6 JOURNEY. P6 taste verisi temel besleyici.
