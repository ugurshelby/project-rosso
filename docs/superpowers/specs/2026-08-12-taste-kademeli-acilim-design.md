# Taste Kademeli Açılım (P6.9/P6.10) — Tasarım + Uygulama Sonucu

> **Kaynak spesifikasyon:** `docs/reference/sosyal-platform-kararlari.md` §1.14
> (2026-07-05'te kesinleşmiş 6 alt-karar A-F). Bu belge onlardan **A, B, C, F**'yi
> kapsar.
>
> ⚠ **Süreç notu (2026-08-12):** İlk yazılan tasarım (aşağıda "İlk plan"
> bölümünde arşivlendi) "yeni RPC yazılacak" varsayımına dayanıyordu.
> Uygulamaya geçilince kod okundu ve bu varsayımın **yanlış** olduğu ortaya
> çıktı — gereken veri altyapısı (`has_l2`/`has_l3`/`genre_coverage_pct`/
> `is_mature`) zaten `user_taste_profile` tablosunda vardı. Efendim'in kararı:
> ayrıntılı plan yazmak yerine bir **todo listesiyle adım adım, her adımda
> gerçek kodu görerek** ilerlendi ("plan boşa vakit harcatıyor, uygulamaya
> geçince plandakiyle ters durumlar çıkıyor"). Bu belge o sürecin sonucunu
> belgeliyor.

## Kapsam dışı bırakılanlar (bilinçli)

- **D (İki şerit yan yana):** Zaten tamamen yapılmıştı. `src/components/taste/two-strips.tsx`.
- **E (L3 farkındalığı onboarding'de):** Ayrı bir küçük faz olarak sonraya bırakıldı
  — onboarding wizard'ı (807 satır) sosyal eşleşme akışı, müzik veri katmanlarıyla
  alakasız, dokunmak ayrı bir risk sınıfı.

## Kritik keşif — mevcut altyapı beklenenden fazlaydı

`src/lib/analytics/taste-profile.ts::getTasteProfile()` ve `user_taste_profile`
tablosu zaten şu kolonlara sahipti: `has_l2`, `has_l3`, `genre_coverage_pct`,
`is_mature`. `IdentityBadges` bileşeni bunları zaten okuyordu (coverage < %90
iken "Kataloğun işlendikçe kimliğin derinleşiyor" mesajı) — yalnız `GenreDNA`
bileşenine hiç bağlanmamıştı. Bu yüzden C maddesi "yeni RPC yaz" değil,
"mevcut veriyi ikinci bir bileşene bağla" oldu — çok daha küçük bir iş.

`has_l2`'nin hesaplanışı (migration 0034): `play_events` üzerinden davranışsal
sinyal hesaplanabiliyorsa `true`. `has_l3`'ün hesaplanışı (migration 0037):
`user_export_signals`'te `signal_source='wrapped'` bir kayıt varsa `true`.
Bu ikisi A ve B maddeleri için L1/L2/L3 ayrımının doğrudan kaynağı — ayrı bir
"türetme fonksiyonu" yazmaya bile gerek kalmadı.

## Uygulanan (2026-08-12)

### A) mixed-ZIP export_jobs CHECK bug düzeltmesi

**Bulgu:** `worker/app/services/zip_detect.py::detect_zip_type()` `'mixed'`
döndürebiliyor (hem streaming hem account/techlog kanıtı olan ZIP) ama
`export_jobs_export_type_check` CHECK kısıtı bu değeri kabul etmiyordu —
böyle bir ZIP yüklenirse worker veriyi işler, DB yazımında hata alıp job
"failed" düşerdi.

**Migration:** `supabase/migrations/0274_export_jobs_mixed_type.sql` —
CHECK kısıtına `'mixed'` eklendi. Canlıya uygulandı, nöbetçi geçti.

**L1/L2/L3 UI etiketlemesi:** Ayrı bir kod değişikliği gerekmedi —
`has_l2`/`has_l3` zaten B ve F maddelerinde doğrudan kullanılıyor.

### B) L1 kilitli-önizleme + Spotify uzun-vade top

**Yeni dosya:** `src/lib/spotify/long-term-top.ts` —
`getLongTermTopTracks(userId, limit=10)`, `GET /me/top/tracks?time_range=long_term`
çağırır, mevcut `getSpotifyToken`/`fetchWithRetry` altyapısını kullanır
(tekil istek, döngü değil — §4.2 dış API disiplini döngüsel istek atan koda
uygulanır, burada gerekmiyor).

**Yeni bileşen:** `src/components/taste/l1-taste-preview.tsx` +
`l1-taste-preview.module.css` — Spotify top-track listesini gösterir, net
"bu kimlik değil, geçmişini yükle" mesajı + `/data`'ya link. Bilinçli olarak
diğer taste bileşenleriyle aynı görsel dilde değil (spesifikasyonun istediği
"bu farklı bir şey" hissi).

**Mimari kısıt keşfedildi:** `/taste` sayfası `!tastePkg` durumunda (paket
`play_events` gerektirir, L1 kullanıcısında hiç üretilmez) erken "hazırlanıyor"
ekranına dönüyordu — `L1TastePreview`'in gösterileceği asıl yer burasıydı,
`tasteProfile.hasL2` false olduğunda `getLongTermTopTracks` çağrılıp bu
ekranın içine eklendi (`src/app/(dashboard)/taste/page.tsx`).

### C) "DNA hesaplanıyor %X" rozeti

**Kod değişikliği (yeni RPC YOK):** `GenreDNA`'ya `coveragePct`/`isMature`
prop'u eklendi (`src/components/taste/genre-dna.tsx`), `/taste` sayfası
zaten elinde olan `tasteProfile.genreCoveragePct`/`tasteProfile.isMature`'ı
geçiyor. `isMature === false && coveragePct < 90` iken "DNA hesaplanıyor %X"
rozeti gösteriliyor — `IdentityBadges`'teki `.growing` stiliyle aynı görsel
dil (`genre-dna.module.css` `.growing`).

### F) L3 seviye atlama kutlaması

**Yeni bileşen:** `src/components/taste/l3-level-up-toast.tsx` — görsel
çıktısı olmayan, yalnız efekt üreten client component. `IdentityHero`
bilinçli olarak server component (PERF-3b, hydration bundle'ından
çıkarılmıştı) — ona client hook eklemek yerine izole bir bileşen tercih
edildi.

**Mekanizma:** DB'de "L3 az önce işlendi" diye ayrı bir olay sinyali yok.
`localStorage` (`rosso_taste_l3_seen`) ile "bu tarayıcıda daha önce görüldü
mü" izi tutuluyor; `hasL3 === true` VE hiç görülmediyse toast bir kez
tetiklenir. Tarayıcı/cihaz değişince toast tekrar görülebilir — kabul
edilebilir (kritik olmayan bir kutlama).

**Kapsam dışı bırakılan:** Yeni açılan bileşenlere "yeni" rozeti (badge) —
mevcut kodda hiç emsali yok, toast yeterli görüldü.

## Doğrulama

type-check ✅ · lint ✅ · `identity.test.ts` 24/24 ✅ (ilk çalıştırmada
kaynak çakışmasından timeout aldı, izole tekrar çalıştırınca geçti —
`docs/reference/ogrenilen-dersler.md`'deki bilinen flaky pattern) ·
`npm run build` ✅ · migration 0274 canlıda doğrulandı.

## Riskler / bilinçli kararlar

- Yeni basit coverage hesabı **YOK** — mevcut `genre_coverage_pct` (ağırlıklı,
  `compute_user_genre_vector`) doğrudan kullanıldı. İlk tasarımdaki "ayrı,
  basit bir hesap yaz" kararı gereksiz karmaşıklık olurdu; tek kaynak zaten
  `IdentityBadges` ile paylaşılıyor.
- Spotify uzun-vade top çağrısı tekil/döngüsüz — cooldown/is_blocked
  mekanizması gerektirmedi.
- `L1TastePreview` yalnız `!tastePkg` erken-dönüş bloğunda render ediliyor;
  `tastePkg` üretildiği (L2/L3'e geçtiği) an bu blok hiç çalışmaz, otomatik
  kaybolur — ayrı bir "gizle" mantığı gerekmedi.

---

## İlk plan (arşiv — artık geçerli değil)

<details>
<summary>2026-08-12 ilk yazılan, uygulamaya geçince revize edilen tasarım</summary>

İlk taramada `src/lib/analytics/identity.ts`'in 4 farklı tipte ikili
`available: boolean` deseni kullandığı, kademeli/yüzdelik olgunluk hesabının
hiç olmadığı düşünülmüştü. Bu YANLIŞTI — olgunluk hesabı `identity.ts`'de
değil, ayrı bir dosyada (`taste-profile.ts`) zaten vardı. İlk plan C maddesi
için yeni bir RPC (`user_genre_coverage_simple` taslak adı) öneriyordu; bu
gereksiz çıktı, mevcut `genre_coverage_pct` kullanıldı.

</details>
