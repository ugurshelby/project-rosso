# Fable 5 — Gece Oturumu Görev Dosyası (TAMAMLANAN — arşiv)

> Bu dosya `docs/plans/fable-5-gece-oturumu.md`'nin 2026-07-19'da
> arşivlenen tam hâlidir — kalan işler için aktif dosyaya bakın. Aşağıdaki
> tüm maddeler kod tabanında doğrulandı (migration 0107-0113, `insights-row.tsx`,
> `api/images/tracks/route.ts`, `db-types-safe.mjs`, styled-components sökümü).

## Bölüm 1 — Sistemik / Yüksek Kaldıraç (tamamlanan maddeler)

1. **REVOKE önleyici** (6+ kez tekrarlayan `PUBLIC`'e varsayılan EXECUTE açığı)
   → migration 0107-0109: global + şema default-privilege söküldü, yeni
   fonksiyonlar artık `{postgres, authenticated, service_role}` ile doğuyor.
2. **1000-satır REST kırpması / sayfalama sınıf hatası** (web tarafı)
   → migration 0110: `user_most_skipped` RPC'si DB-taraflı toplama yapıyor,
   PostgREST'in ~1000 satır tavanına takılmıyor.
5. **`npm run db:types` sessiz bozulma** → `scripts/db-types-safe.mjs`:
   çıktıyı önce belleğe alır, yalnız geçerliyse dosyaya yazar, `Platform`
   alias'ını otomatik yeniden enjekte eder.
7. **`gender`/`gender_pref` TR-EN karışıklığı** (🔴 en yüksek öncelikti)
   → migration 0111: kanonik CHECK constraint'leri (`male/female/non-binary/unspecified`).
9. **RLS #10 — 72→77 policy `auth.uid()` sarmalama** → migration 0112:
   tüm çıplak `auth.uid()` çağrıları `(select auth.uid())`'e sarıldı
   (per-row yeniden değerlendirme yerine InitPlan, performans kazancı).
10. **SECURITY DEFINER / advisor sınıflandırması** → `audit_secdef_anon_exec()`
    fonksiyonu (migration 0107) — anon'un çalıştırabildiği SECDEF fonksiyonları
    listeler, gerçek açık ile bilinçli tasarım ayrımını otomatikleştirir.

**Kısmen/hiç yapılmayan maddeler** (aktif dosyaya taşındı): #3 (sessiz hata
yutma — yalnız kısmi), #4 (rate-limit dayanıklılık — analiz-only kaldı),
#6 (ZIP çift-sayım — yalnız Ferzan'da ölçüldü), #8 (export_jobs karnesi).

## Bölüm 2 — Frontend Hız (tamamı bitti)

1. Font bütçesi 9→5 aile.
2. `getCurrentUser` React `cache()` sarması (`src/lib/auth/index.ts`).
3. CoverArt toplu endpoint — `/api/images/tracks?ids=` + 40ms istek birleştirici
   (`cover-art.tsx`). Ölçüm: top-200 track %69 cache'li.
4. Suspense streaming — Dashboard (`insights-row.tsx`) + Taste
   (`loyal-artists-section.tsx`) en ağır sorgularını ayırdı.
5. Kod bölme — story-deck/yearly-story-deck/journey-view/journey-ritual/
   onboarding-wizard `next/dynamic` ile kendi chunk'larına ayrıldı.
6. Ölü `three`/`@react-three/*` bağımlılıkları kaldırıldı (57 paket).
7. styled-components tamamen söküldü — kullanılan tek bileşen (WaveInput)
   CSS module'e taşındı, `StyledRegistry` kaldırıldı.
8. `/api/images` görsel boyutu — yalnız ölçüldü (36px avatar için 640px
   dönüyor), çözüm Supabase render/image transformu = maliyet kararı,
   Efendim'e bırakıldı.
