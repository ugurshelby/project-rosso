-- ============================================================
-- 0149_user_phase.sql  ·  P0.1 — FAZ KİLİDİ (DB katmanı)
--
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md §P0
--
-- AMAÇ: Kullanıcının hangi katmanda (fazda) olduğunu DB'den tek kaynaktan
-- öğrenmek + test için elle sabitleyebilmek.
--
-- FAZLAR (Efendim'in katman dili):
--   1 = kayıt var, bağlantı yok
--   2 = + Spotify OAuth bağlı
--   3 = + Streaming History ZIP işlendi (play_events var)
--   4 = + Account Data ve Technical Log ZIP (ikisi birlikte)
--
-- ⚠ NEDEN BAYRAK DEĞİL, HESAP (canlı ölçüm 2026-07-29 — §1.5):
--   · `platform_connections.export_imported` ÜÇ KULLANICIDA DA false; API'de
--     dönüyor ama hiçbir UI tüketmiyor → ölü alan, güvenilmez.
--   · `export_jobs.export_type` Ferzan ve Uğur'un ESKİ işlerinde NULL (alan
--     sonradan eklenmiş) → birincil ölçüt olamaz.
--   · Dashboard'un bugünkü boş-durum kriteri zaten `uniqueTracks > 0`
--     (doğrudan play_events) → Faz 3 sinyali budur.
-- Bu yüzden faz, KALICI VERİNİN VARLIĞINDAN türetilir. Veri neyse faz odur;
-- bayrak unutulsa/bozulsa bile doğru sonuç verir.
--
-- OVERRIDE: `user_phase_overrides` — test/hata ayıklama için fazı elle sabitler.
-- Efendim'in 4 katman test matrisi bunun için: Ferzan'ın 124.893 play_events'i
-- SİLİNMEDEN Faz 2 olarak gösterilir; kayıt silinince anında Faz 3'e döner.
--
-- §1.8: yalnız CREATE — geri alınamaz işlem (DROP/DELETE/tip daraltma) YOK,
-- idempotent (IF NOT EXISTS / OR REPLACE).
-- §1.66: SET search_path=public + açık GRANT (anon'a AÇILMAZ).
-- ============================================================

-- ── Override tablosu ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_phase_overrides (
  user_id      uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  forced_phase smallint NOT NULL CHECK (forced_phase BETWEEN 1 AND 4),
  reason       text NOT NULL,
  expires_at   timestamptz,            -- NULL = süresiz
  created_at   timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.user_phase_overrides IS
  'Test/hata ayıklama için fazı elle sabitler. Veri SİLMEZ — yalnız görünürlüğü '
  'değiştirir. Kayıt silinince kullanıcı doğal fazına döner.';

ALTER TABLE public.user_phase_overrides ENABLE ROW LEVEL SECURITY;

-- Kullanıcı KENDİ override'ını görebilir (UI "test modundasın" diyebilsin).
-- Yazma yalnız service_role'da (admin/worker) — politika yok = yazma kapalı.
DROP POLICY IF EXISTS user_phase_overrides_select_own ON public.user_phase_overrides;
CREATE POLICY user_phase_overrides_select_own
  ON public.user_phase_overrides FOR SELECT
  USING ((select auth.uid()) = user_id);   -- (select ...) → init-plan uyarısı olmasın

-- ── Faz hesaplama ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.user_phase(p_user uuid DEFAULT NULL)
RETURNS TABLE (
  phase            smallint,
  is_override      boolean,
  natural_phase    smallint,
  has_spotify      boolean,
  has_history      boolean,
  has_account_data boolean,
  has_technical_log boolean,
  processing       boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user  uuid := COALESCE(p_user, auth.uid());
  v_sp    boolean;
  v_hist  boolean;
  v_acc   boolean;
  v_tech  boolean;
  v_proc  boolean;
  v_nat   smallint;
  v_ovr   smallint;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'user_required';
  END IF;

  -- IDOR guard: başkasının fazını yalnız service_role sorabilir.
  IF auth.role() <> 'service_role' AND v_user <> auth.uid() THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM platform_connections pc
    WHERE pc.user_id = v_user AND pc.platform = 'spotify' AND pc.is_active
  ) INTO v_sp;

  -- Faz 3 sinyali: kalıcı dinleme verisi (dashboard'un bugünkü kriteriyle aynı).
  SELECT EXISTS (
    SELECT 1 FROM play_events pe WHERE pe.user_id = v_user
  ) INTO v_hist;

  -- Faz 4 sinyalleri: iki ZIP'in ürettiği kalıcı izler.
  -- Account Data → beğeni/playlist olayları · Technical Log → export sinyalleri.
  SELECT EXISTS (SELECT 1 FROM liked_songs_events l WHERE l.user_id = v_user)
      OR EXISTS (SELECT 1 FROM playlist_track_events p WHERE p.user_id = v_user)
    INTO v_acc;

  SELECT EXISTS (SELECT 1 FROM user_export_signals s WHERE s.user_id = v_user)
    INTO v_tech;

  -- İşlenmekte olan ZIP var mı (UI "işleniyor" bandı için).
  SELECT EXISTS (
    SELECT 1 FROM export_jobs ej
    WHERE ej.user_id = v_user AND ej.status IN ('pending', 'processing')
  ) INTO v_proc;

  v_nat := CASE
             WHEN v_acc AND v_tech THEN 4   -- Faz 4: İKİSİ BİRLİKTE (plan kuralı)
             WHEN v_hist           THEN 3
             WHEN v_sp             THEN 2
             ELSE 1
           END;

  SELECT o.forced_phase INTO v_ovr
  FROM user_phase_overrides o
  WHERE o.user_id = v_user
    AND (o.expires_at IS NULL OR o.expires_at > now());

  RETURN QUERY SELECT
    COALESCE(v_ovr, v_nat)::smallint,
    (v_ovr IS NOT NULL),
    v_nat,
    v_sp, v_hist, v_acc, v_tech, v_proc;
END;
$$;

COMMENT ON FUNCTION public.user_phase(uuid) IS
  'Kullanıcının fazını (1-4) canlı veriden hesaplar. Override varsa onu döner. '
  'natural_phase her zaman gerçek durumu gösterir (override maskelese bile).';

GRANT EXECUTE ON FUNCTION public.user_phase(uuid) TO authenticated, service_role;
