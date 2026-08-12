# Taste Kademeli Açılım (P6.9/P6.10) — Tasarım

> **Kaynak spesifikasyon:** `docs/reference/sosyal-platform-kararlari.md` §1.14
> (2026-07-05'te kesinleşmiş 6 alt-karar A-F). Bu belge onlardan **A, B, C, F**'yi
> kapsar — kod aşamasına dökmek için somut plan.

## Kapsam dışı bırakılanlar (bilinçli)

- **D (İki şerit yan yana):** Zaten tamamen yapılmış. `src/components/taste/two-strips.tsx`
  yorumunda "FAZ P6.8 — İki şerit gösterimi (§1.9, §1.14-D)" yazıyor, `/taste`
  sayfasında `TwoStrips` bileşeni olarak canlıda kullanılıyor. Bu turda dokunulmaz.
- **E (L3 farkındalığı onboarding'de):** `src/app/onboarding/` **sosyal eşleşme
  profili** akışı (807 satırlık wizard, müzik veri katmanlarıyla alakasız). Efendim
  kararı (2026-08-12): bu turdan çıkarıldı, ayrı küçük bir faz olarak sonra yapılır
  — onboarding wizard'ına dokunmak (yeni STEP, `canAdvance` switch, rail sayacı)
  ayrı bir risk sınıfı.

## Mevcut durum (2026-08-12 ölçümü)

- `/taste` sayfası (`src/app/(dashboard)/taste/page.tsx`) server component, `IdentityHero`/
  `TwoStrips`/`HeatmapChrono`/`GenreDNA`/`LoyalArtistsSection` bileşenlerini besliyor.
- `src/lib/analytics/identity.ts`'de 4 farklı tip **ikili** `available: boolean` deseni
  kullanıyor (`GenreDistribution`, `ChronotypeSummary`, `EraShift`, `ListeningYearRange`) —
  kademeli/yüzdelik olgunluk hesabı yok.
- `GenreDNA` (`src/components/taste/genre-dna.tsx`) `!data.available` durumunda
  `LockedPreview` ile blur/kilit gösteriyor — "hesaplanıyor %X" rozeti yok.
- Worker `zip_detect.py` içerik-tabanlı 4 tip ayırt ediyor (`streaming_history`/
  `account_data`/`technical_log`/`mixed`) — **L1/L2/L3 terminolojisiyle eşleşmiyor**
  (L1 hiç ZIP değil, OAuth-only durumu).
- 🔴 **Bug bulundu:** `export_jobs_export_type_check` CHECK kısıtı yalnız
  `streaming_history/account_data/technical_log/unknown` kabul ediyor — worker'ın
  döndürebildiği `mixed` değeri **canlıda reddediliyor**. Karışık bir ZIP (hem
  streaming hem account/techlog içeren) yüklenirse worker veriyi işler ama son
  DB yazımında hata alıp job "failed" düşer.
- `spotify-export.tsx` (733 satır) tek dropzone, `genre_pending` rozeti yalnız
  ikili ("hazır/hazırlanıyor"), yüzde göstermiyor.
- `tracks.genres` kolonu var; kullanıcı bazında **basit** (ağırlıksız) "türü bulunan
  track oranı" hesaplayan bir RPC yok — mevcut `compute_user_genre_vector`
  (migration 0142) **ağırlıklı** bir coverage hesabı yapıyor, spesifikasyonun
  istediği basit yaklaşıktan farklı, karıştırılmamalı.
- `src/components/ui/toast.tsx` client-side `useToast()` hook'u var, ama L3
  tamamlanma sinyalini tetikleyen bir mekanizma yok. `useExportProgress`
  (realtime Supabase subscription, `spotify-export.tsx` satır ~406) mevcut,
  genişletilebilir.
- `LockedPreview` (`src/components/ui/locked-preview.tsx`) jenerik, `GenreDNA`'da
  zaten kullanılıyor, başka bileşenlerde yeniden kullanılabilir.

## Tasarım

### A) Yükleyici L1/L2/L3 algılama + mixed-CHECK bug düzeltmesi

**DB:** Yeni migration — `export_jobs_export_type_check`'e `'mixed'` eklenir
(forward-fix, append-only kural). Yeni bir "seviye" kolonu **eklenmez** — L1/L2/L3
kalıcı bir şema kavramı değil, UI'da türetilen bir etiket.

**Kod:** `src/lib/analytics/*` içinde yeni bir saf fonksiyon —
`dataLevelFromExportType(exportType: string | null): 'L1' | 'L2' | 'L3'`:
- `null` (hiç export yok) → `L1`
- `streaming_history` | `mixed` → `L2`
- `account_data` | `technical_log` → `L3`

`spotify-export.tsx`'te tamamlanan job listesinden en yüksek seviye hesaplanıp
rozet metninde kullanılır (örn. "Kimlik derinliği: L2 — Taste çekirdeği yüklendi").

### B) L1 kilitli-önizleme + Spotify uzun-vade top

**Yeni veri:** Spotify `/me/top/tracks?time_range=long_term&limit=10` çağrısı
(mevcut Spotify client'a yeni bir fonksiyon, `src/lib/spotify/` altında —
tam dosya adı uygulama planında netleşir).

**UI:** `/taste` sayfasında kullanıcının seviyesi `L1` ise:
- `IdentityHero`/`GenreDNA`/`TwoStrips` bölümleri `LockedPreview` ile sarmalanır
  (mevcut bileşen, yeniden kullanılır — yeni bileşen yazılmaz).
- Üstte gerçek veri: Spotify uzun-vade top-track listesi + net "bu kimlik değil,
  geçmişini yükle" mesajı + `/data`'ya link.

### C) "DNA hesaplanıyor %X" rozeti

**DB:** Yeni RPC — kullanıcı bazında basit (ağırlıksız) tür kapsama oranı:
```sql
-- Taslak, tam SQL uygulama planında yazılır
count(*) filter (where t.genres is not null) / count(*)::float
from tracks t join user_track_weights w on w.track_id = t.id
where w.user_id = p_user_id
```
İsim mevcut `compute_user_genre_vector`/`genre_coverage_pct` ile **karışmayacak**
şekilde seçilir (öneri: `user_genre_coverage_simple` veya benzeri — uygulama
planında kesinleşir).

**Kod:** `GenreDistribution` tipine `maturityPct: number` eklenir.
`GenreDNA` bileşeni `maturityPct < 90` iken "DNA hesaplanıyor %X" rozeti +
o ana kadar bulunan kısmi türleri gösterir (tam kilit yerine kısmi veri).

### F) L3 seviye atlama kutlaması

**Tetikleme:** `/taste` sayfası client tarafında, kullanıcının seviyesi bu
oturumda `L2`'den `L3`'e geçtiyse (örn. `localStorage`/kullanıcı tercihi ile
"son görülen seviye" karşılaştırması — tam mekanizma uygulama planında) bir
kez `useToast()` ile "Kimliğin derinleşti" toast'ı gösterilir.

**Kapsam:** Bu turda yalnız toast. Yeni açılan bileşenlere "yeni" rozeti
(badge/dot) — spesifikasyonda var ama mevcut kodda hiç emsali yok, sıfırdan
tasarım gerektirir; toast yeterli görülüp bu kısım uygulama planında ayrı
bir alt-görev olarak işaretlenip, gerekirse ayrı onayla genişletilir.

## Riskler / dikkat noktaları

- `LockedPreview`'i `IdentityHero` gibi zaten karmaşık bileşenlerin etrafına
  sarmalamak, mevcut server-side veri çekme akışını (Promise.all) bozmamalı —
  veri her zaman çekilir, yalnız görsel olarak kilitlenir (mevcut `GenreDNA`
  deseniyle aynı).
- Yeni basit coverage RPC'si mevcut ağırlıklı `genre_coverage_pct` ile
  **asla karıştırılmamalı** — ikisi farklı amaçlara hizmet ediyor (biri UI
  "ne kadar hazır" göstergesi, diğeri identity/eşleşme skorlaması).
- Spotify uzun-vade top API çağrısı yeni bir dış istek — proje kuralı gereği
  (`docs/reference/kural-veritabani-islemleri.md` §1) rate-limit/cooldown
  davranışına dikkat edilecek, ama bu tekil kullanıcı-tetiklemeli bir çağrı
  (döngü değil), riski düşük.

## Sıradaki adım

Efendim onayı alındı (2026-08-12). Sıradaki adım: `writing-plans` skill'i ile
bu tasarımı adım adım bir uygulama planına dökmek.
