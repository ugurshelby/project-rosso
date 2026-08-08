-- ============================================================
-- 0118 — Yanlışlıkla silinen İKİ analytics fonksiyonunu geri yükle (2026-07-20)
--
-- HATA: 0117'de recap katmanını düşürürken bu ikisini de sildim. Adlarında
-- "recap"/"yearly" geçtiği için recap'e ait sanılmışlardı — DEĞİLLER:
--
--   get_yearly_champion_artists → TASTE sayfası "Sadık Sanatçılar" bölümü
--                                 (src/components/taste/loyal-artists-section.tsx)
--   recap_user_ids              → WORKER taste_runner (play_events'i olan
--                                 kullanıcı listesi; recap'e özel değil)
--
-- Efendim'in şartı: "Recap silinsin ama Taste etkilenmesin."
--
-- ⚠ Efendim'in modülerlik tespitinin kanıtı (2026-07-20):
--     *"Recap ile Taste neden birbirine bağlı? Böyle olmamalı,
--       Rosso'nun en büyük özelliği modüler olması."*
--   Ölçüm gösterdi ki bağ GERÇEK DEĞİL — İSİMDEN doğuyor. Adı yanlış olan
--   fonksiyon yanlış modüle aitmiş gibi görünüp silinme riskine giriyor.
--   → `analytics_` önekiyle yeniden adlandırma önerisi plana yazıldı.
-- ============================================================

-- ── 1) Taste: her yılın en çok dinlenen sanatçısı (orijinali 0057) ──
CREATE OR REPLACE FUNCTION public.get_yearly_champion_artists(p_user_id uuid)
RETURNS TABLE (
  year        int,
  artist_name text,
  play_count  bigint,
  total_ms    bigint
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  WITH per_year AS (
    SELECT
      extract(year FROM pe.played_at AT TIME ZONE 'Europe/Istanbul')::int AS yr,
      tr.artists[1] AS artist,
      sum(pe.ms_played) AS total_ms,
      count(*) AS play_count,
      row_number() OVER (
        PARTITION BY extract(year FROM pe.played_at AT TIME ZONE 'Europe/Istanbul')::int
        ORDER BY sum(pe.ms_played) DESC
      ) AS rn
    FROM public.play_events pe
    JOIN public.tracks tr ON tr.id = pe.track_id
    WHERE pe.user_id = p_user_id
      AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
      AND pe.incognito_mode = false
      AND array_length(tr.artists, 1) > 0
    GROUP BY 1, tr.artists[1]
  )
  SELECT yr AS year, artist AS artist_name, play_count, total_ms
  FROM per_year
  WHERE rn = 1
  ORDER BY yr ASC;
$$;

GRANT EXECUTE ON FUNCTION public.get_yearly_champion_artists(uuid) TO authenticated, service_role;

-- ── 2) Worker: play_events'i olan tekil kullanıcı listesi (orijinali 0102) ──
-- ⚠ Bu fonksiyon CLAUDE.md §1.65'in çözümüdür: Supabase REST ~1000 satır
--   kırpması yüzünden Ferzan sessizce atlanıyordu. Silinmesi o bug'ı geri
--   getirirdi — taste_runner yine yalnız en eski kullanıcıları görürdü.
CREATE OR REPLACE FUNCTION public.recap_user_ids()
RETURNS setof uuid
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT DISTINCT user_id FROM public.play_events WHERE user_id IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.recap_user_ids() FROM public;
REVOKE ALL ON FUNCTION public.recap_user_ids() FROM anon;
REVOKE ALL ON FUNCTION public.recap_user_ids() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.recap_user_ids() TO service_role;

COMMENT ON FUNCTION public.recap_user_ids IS
  'play_events''i olan tekil kullanıcı listesi. Adında "recap" geçse de recap''e özel DEĞİLDİR — taste_runner da kullanır (2026-07-20 tespiti). Yeni adı analytics_active_user_ids olmalı.';

-- ── DOĞRULAMA ──
DO $verify$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
                 WHERE n.nspname='public' AND p.proname='get_yearly_champion_artists') THEN
    RAISE EXCEPTION 'get_yearly_champion_artists geri yuklenemedi — Taste kirik kalir';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
                 WHERE n.nspname='public' AND p.proname='recap_user_ids') THEN
    RAISE EXCEPTION 'recap_user_ids geri yuklenemedi — taste_runner kirik kalir';
  END IF;
  RAISE NOTICE 'DOGRULAMA GECTI — iki analytics fonksiyonu geri yuklendi';
END $verify$;
