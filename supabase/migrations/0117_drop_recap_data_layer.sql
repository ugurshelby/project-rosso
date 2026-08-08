-- ============================================================
-- 0117 — Recap veri katmanını DÜŞÜR (2026-07-20, Efendim kararı)
--
-- Efendim: *"Tüm recap ekranlarını sil, hepsini... Veri de silinsin, onu da
-- kurgulayacağım baştan. Tablo da gitsin."*
--
-- NEDEN: Recap mimarisi sıfırdan kurulacak. Üç tur üst üste, katmanın kurucu
-- kuralı ("tam viewport, scroll yok") canlıda ihlal edilmiş halde kaldı;
-- yama üstüne yama biriktiği için temiz sayfa tercih edildi.
--
-- ⚠ MODÜLERLİK NOTU (Efendim: "Recap ile Taste neden birbirine bağlı?
--    Böyle olmamalı, Rosso'nun en büyük özelliği modüler olması"):
--
--   Ölçüm, bağın SAHTE olduğunu gösterdi — yalnız isimlendirmeden doğuyor.
--   Adı `recap_` ile başlayan şu 5 fonksiyonu Recap ekranları HİÇ
--   kullanmıyordu; onlar genel analytics fonksiyonları:
--
--     recap_listening_summary   → analytics motoru + sosyal profil
--     recap_top_tracks          → analytics motoru
--     recap_top_artists         → analytics motoru
--     recap_hourly_pattern      → Dashboard insights
--     recap_platform_breakdown  → Dashboard insights
--
--   Bu yüzden KORUNUYORLAR. Silinseydi Taste ve Dashboard çökerdi.
--   İleride `analytics_` önekiyle yeniden adlandırılmaları önerilir —
--   ad, sahte bir modül bağı yaratıyor.
--
-- DÜŞÜRÜLEN (yalnız Recap'e ait, başka hiçbir yerde kullanılmıyor):
--   · recaps tablosu (CASCADE — bağlı kısıt/indeks/politika dahil)
--   · build_recap, build_yearly_recap_extras
--   · get_recap_by_label, list_recaps, get_latest_monthly_recap,
--     get_latest_yearly_recap, mark_recap_viewed, recap_user_ids
--   · get_yearly_* (6 adet: peak_day, discovery, personality,
--     signature_candidates, monthly_genres, champion_artists)
--   · recap_*_archetype (5 adet: dawn, explorer, loyalist, night, wide)
--   · audit_build_recap_artist_count (0115'te eklendi, konusu kalmadı)
--
-- GERİ ALINABİLİRLİK: recaps.payload TÜRETİLMİŞ veridir — kaynağı
-- play_events, o el değmeden duruyor. Yeni şema kurulunca yeniden üretilir.
-- Ham veri kaybı YOKTUR.
-- ============================================================

-- ── 1) Recap'e özel fonksiyonlar ──
DROP FUNCTION IF EXISTS public.build_recap(uuid, text, date, date, text, text);
DROP FUNCTION IF EXISTS public.build_yearly_recap_extras(uuid, date, date, text);

DROP FUNCTION IF EXISTS public.get_recap_by_label(uuid, text);
DROP FUNCTION IF EXISTS public.list_recaps(uuid, text);
DROP FUNCTION IF EXISTS public.get_latest_monthly_recap(uuid);
DROP FUNCTION IF EXISTS public.get_latest_yearly_recap(uuid);
DROP FUNCTION IF EXISTS public.mark_recap_viewed(uuid, uuid);
DROP FUNCTION IF EXISTS public.recap_user_ids();

DROP FUNCTION IF EXISTS public.get_yearly_peak_day(uuid, date, date);
DROP FUNCTION IF EXISTS public.get_yearly_discovery(uuid, date, date);
DROP FUNCTION IF EXISTS public.get_yearly_personality(uuid, date, date);
DROP FUNCTION IF EXISTS public.get_yearly_signature_candidates(uuid, date, date);
DROP FUNCTION IF EXISTS public.get_yearly_monthly_genres(uuid, date, date);
DROP FUNCTION IF EXISTS public.get_yearly_champion_artists(uuid);

DROP FUNCTION IF EXISTS public.recap_dawn_archetype(text);
DROP FUNCTION IF EXISTS public.recap_explorer_archetype(text);
DROP FUNCTION IF EXISTS public.recap_loyalist_archetype(text);
DROP FUNCTION IF EXISTS public.recap_night_archetype(text);
DROP FUNCTION IF EXISTS public.recap_wide_archetype();

-- 0115'in nöbetçisi: build_recap gittiği için konusu kalmadı.
DROP FUNCTION IF EXISTS public.audit_build_recap_artist_count();

-- ── 2) Tablolar ──
-- recap_views: recaps'e FK ile bağlı (21 satır, "bu recap'i izledim" kaydı).
-- CASCADE onu zaten götürürdü ama SESSİZCE — burada AÇIKÇA düşürüyoruz ki
-- kapsam kayıtta kalsın. Recap'e ait bir tablo, yeni mimaride yeniden kurulur.
DROP TABLE IF EXISTS public.recap_views CASCADE;
DROP TABLE IF EXISTS public.recaps CASCADE;

-- ── 3) DOĞRULAMA — korunması gerekenler yerinde mi? ──
-- "Taste etkilenmesin" şartının ölçülebilir hâli. Bunlar silinmiş olsaydı
-- Zevkin sayfası ve Dashboard insights çökerdi.
DO $verify$
DECLARE
  v_eksik text[] := ARRAY[]::text[];
  v_ad text;
BEGIN
  FOREACH v_ad IN ARRAY ARRAY[
    'recap_listening_summary',
    'recap_top_tracks',
    'recap_top_artists',
    'recap_hourly_pattern',
    'recap_platform_breakdown'
  ] LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = v_ad
    ) THEN
      v_eksik := array_append(v_eksik, v_ad);
    END IF;
  END LOOP;

  IF array_length(v_eksik, 1) > 0 THEN
    RAISE EXCEPTION 'KORUNMASI GEREKEN analytics fonksiyonlari silinmis: %', v_eksik;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables
             WHERE table_schema='public' AND table_name='recaps') THEN
    RAISE EXCEPTION 'recaps tablosu hala duruyor';
  END IF;

  RAISE NOTICE 'DOGRULAMA GECTI — recap katmani dusuruldu, analytics korundu';
END $verify$;
