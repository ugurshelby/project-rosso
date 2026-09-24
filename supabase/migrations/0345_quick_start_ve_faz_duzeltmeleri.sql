-- 0345 — Quick Start durumu, açılış animasyonu kaydı ve faz hesabı düzeltmeleri (2026-09-24)
--
-- Bağlam: yeni kullanıcı deneyimi (docs/plans/yeni-kullanici-deneyimi-quick-start.md).
-- Sıfırdan açılan hesapta tüm sayfa/nav görünür, kartlar faz kilidiyle "mühürlü"
-- gelir; kullanıcı adım tamamladıkça kilit açılış animasyonu oynar ve Quick Start
-- kartları tek tek çözülür. Bunun için üç sunucu tarafı ihtiyaç vardı:
--
--  1) "Bu animasyon bu kullanıcıya oynatıldı mı?" — kalıcı, cihazdan bağımsız kayıt.
--  2) Quick Start adımlarının tek sorguluk gerçek durumu.
--  3) `user_phase` üç yerde YANLIŞ hesaplıyordu (canlı doğrulamada bulundu):
--
--     a. `has_history` = HERHANGİ bir play_events satırı. Spotify'ı bağlayan
--        kullanıcının canlı API dinlemeleri (source='api_realtime') Faz 3'ü
--        açıyordu: ZIP yüklemeden Recap/Taste/Journey/Geçmiş/Mood kilidi
--        kalkıyordu. Faz 3 tanımı "Streaming History ZIP işlendi" (read.ts) —
--        yalnız source='spotify_export' sayılmalı. Efendim'in tasarımı da bu:
--        "Spotify bağlanınca API'li özellikler açılır, ZIP'liler ZIP'i bekler."
--     b. `has_account_data` / `has_technical_log`, ikisi de başka ZIP'ten de
--        dolan tablolara bakıyordu (liked_songs_events ve user_export_signals'ı
--        HEM Hesap Verisi HEM Teknik Günlük yazar) → tek ZIP Faz 4'ü açabilirdi.
--        Artık her ZIP türüne ÖZGÜ kanıt aranıyor (signal_source / özel tablo).
--     c. `processing` yalnız 'pending'/'processing' bakıyordu; 'pending' geçerli
--        bir durum değil (CHECK: uploading|queued|processing|completed|failed).
--        Kuyruktaki iş "işleniyor" bandını hiç göstermiyordu.
--
-- Uygulama: dosyanın AYNI içeriği Supabase MCP ile uygulandı (disk = canlı).

-- ─────────────────────────── 1. Açılış animasyonu kaydı ───────────────────────────

CREATE TABLE IF NOT EXISTS public.kullanici_animasyonlari (
  user_id     uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  anahtar     text        NOT NULL,
  gorulme_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, anahtar),
  -- Anahtar biçimi: küçük harf/rakam/`:`/`-`/`_`, 3–64 karakter. Sunucu ayrıca
  -- ön ek kataloğunu doğrular (`lib/quick-start/anahtarlar.ts`); bu CHECK
  -- yalnız çöp veriye karşı son savunma.
  CONSTRAINT kullanici_animasyonlari_anahtar_bicimi
    CHECK (anahtar ~ '^[a-z0-9][a-z0-9:_-]{2,63}$')
);

ALTER TABLE public.kullanici_animasyonlari ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS kullanici_animasyonlari_oku ON public.kullanici_animasyonlari;
CREATE POLICY kullanici_animasyonlari_oku ON public.kullanici_animasyonlari
  FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS kullanici_animasyonlari_ekle ON public.kullanici_animasyonlari;
CREATE POLICY kullanici_animasyonlari_ekle ON public.kullanici_animasyonlari
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- UPDATE/DELETE politikası YOK: bir kez oynatılan animasyon geri alınmaz.
REVOKE ALL ON public.kullanici_animasyonlari FROM anon;
REVOKE UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.kullanici_animasyonlari FROM authenticated;

-- ─────────────────────────── 2. user_phase düzeltmesi ───────────────────────────
-- İmza (RETURNS TABLE) DEĞİŞMEDİ — çağıranlar etkilenmez.

CREATE OR REPLACE FUNCTION public.user_phase(p_user uuid DEFAULT NULL::uuid)
 RETURNS TABLE(phase smallint, is_override boolean, natural_phase smallint, has_spotify boolean, has_history boolean, has_account_data boolean, has_technical_log boolean, processing boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

  IF auth.role() <> 'service_role' AND v_user <> auth.uid() THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM platform_connections pc
    WHERE pc.user_id = v_user AND pc.platform = 'spotify' AND pc.is_active
  ) INTO v_sp;

  -- Faz 3 = Streaming History ZIP işlendi. Canlı API dinlemeleri
  -- ('api_realtime') Faz 2'nin verisidir ve Faz 3'ü AÇMAZ.
  SELECT EXISTS (
    SELECT 1 FROM play_events pe
    WHERE pe.user_id = v_user AND pe.source = 'spotify_export'
  ) INTO v_hist;

  -- Hesap Verisi ZIP'ine ÖZGÜ kanıt: Inferences / Wrapped / Sound Capsule
  -- sinyalleri veya kayıtlı kitaplık. (liked_songs_events/playlist_track_events
  -- Teknik Günlük'ten de dolar — kanıt sayılmaz.)
  SELECT EXISTS (
           SELECT 1 FROM user_export_signals s
           WHERE s.user_id = v_user
             AND s.signal_source IN ('inferences', 'wrapped_2025', 'sound_capsule')
         )
      OR EXISTS (SELECT 1 FROM user_saved_library l WHERE l.user_id = v_user)
    INTO v_acc;

  -- Teknik Günlük ZIP'ine ÖZGÜ kanıt: daylist/On Repeat/shuffle/ana ekran/
  -- çalma listesi oluşturma sinyalleri veya araba seansları.
  SELECT EXISTS (
           SELECT 1 FROM user_export_signals s
           WHERE s.user_id = v_user
             AND s.signal_source IN ('daylist_aggregate', 'on_repeat', 'shuffle_behavior',
                                     'home_section_categories', 'playlist_created')
         )
      OR EXISTS (SELECT 1 FROM car_sessions c WHERE c.user_id = v_user)
    INTO v_tech;

  -- 'queued' ve 'processing': worker'ın önündeki/işlediği iş. ('uploading'
  -- dosya henüz yüklenmedi — "işleniyor" değil.)
  SELECT EXISTS (
    SELECT 1 FROM export_jobs ej
    WHERE ej.user_id = v_user AND ej.status IN ('queued', 'processing')
  ) INTO v_proc;

  v_nat := CASE
             WHEN v_acc AND v_tech THEN 4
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
$function$;

-- ─────────────────────────── 3. Quick Start durumu ───────────────────────────
-- Üç adımın GERÇEK durumu tek sorguda. Sayfa/route bunu okur; hesap kurallarını
-- SQL'de tutmak, TS ve mobilin ayrı ayrı yorumlayıp ayrışmasını önler.
--
--   profil    : social_profiles.onboarded_at dolu
--   spotify   : aktif Spotify bağlantısı
--   streaming : Streaming History ZIP'i işlendi (spotify_export dinlemesi var)
--   account   : Hesap Verisi ZIP'ine özgü kanıt
--   technical : Teknik Günlük ZIP'ine özgü kanıt
--   yukleniyor: kuyrukta/işlenen ya da son 3 saatte başlamış yükleme var
--   son_zip_at: en son tamamlanan ZIP işinin zamanı (metin: "genellikle şu kadar sürer")

CREATE OR REPLACE FUNCTION public.quick_start_durumu(p_user uuid DEFAULT NULL::uuid)
 RETURNS TABLE(profil boolean, spotify boolean, streaming boolean, account boolean, technical boolean, yukleniyor boolean, son_zip_at timestamptz)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user uuid := COALESCE(p_user, auth.uid());
  ph     record;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'user_required';
  END IF;
  IF auth.role() <> 'service_role' AND v_user <> auth.uid() THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT * INTO ph FROM public.user_phase(v_user);

  RETURN QUERY SELECT
    COALESCE((SELECT sp.onboarded_at IS NOT NULL FROM social_profiles sp WHERE sp.user_id = v_user), false),
    ph.has_spotify,
    ph.has_history,
    ph.has_account_data,
    ph.has_technical_log,
    EXISTS (
      SELECT 1 FROM export_jobs ej
      WHERE ej.user_id = v_user
        AND (ej.status IN ('queued', 'processing')
             OR (ej.status = 'uploading' AND ej.created_at > now() - interval '3 hours'))
    ),
    (SELECT max(ej.completed_at) FROM export_jobs ej
      WHERE ej.user_id = v_user AND ej.status = 'completed');
END;
$function$;

REVOKE ALL ON FUNCTION public.quick_start_durumu(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.quick_start_durumu(uuid) TO authenticated, service_role;

-- ─────────────────────────── 4. Mevcut kullanıcılar: animasyon tekrarı yok ───────────────────────────
-- Bu özellikten ÖNCE zaten adım tamamlamış/kilit açmış kullanıcı, sanki yeni
-- açılmış gibi kutlama animasyonları görmemeli (Efendim hesabı ve test
-- profilleri). Yalnız BUGÜN itibarıyla gerçekten tamamlanmış olanlar "görüldü"
-- sayılır; sonradan tamamlananlar normal akışla animasyonu oynar.
--
-- Anahtar sözlüğü: `web/src/lib/quick-start/anahtarlar.ts` ile AYNI olmalı.

INSERT INTO public.kullanici_animasyonlari (user_id, anahtar)
SELECT u.id, k.anahtar
FROM auth.users u
CROSS JOIN LATERAL public.user_phase(u.id) ph
CROSS JOIN LATERAL public.quick_start_durumu(u.id) qs
CROSS JOIN LATERAL (
  VALUES
    ('qs:profil',        qs.profil),
    ('qs:spotify',       qs.spotify),
    ('qs:zip',           qs.streaming AND qs.account AND qs.technical),
    ('kilit:playlists',  ph.phase >= 2),
    ('kilit:son-dinlenenler', ph.phase >= 2),
    ('kilit:kisa-istatistik', ph.phase >= 2),
    ('kilit:recap',      ph.phase >= 3),
    ('kilit:taste',      ph.phase >= 3),
    ('kilit:gecmis',     ph.phase >= 3),
    ('kilit:mood',       ph.phase >= 3),
    ('kilit:journey',    ph.phase >= 3),
    ('kilit:begeniler',  ph.phase >= 4),
    ('kilit:playlist-zaman-cizelgesi', ph.phase >= 4),
    ('kilit:araba',      ph.phase >= 4)
) AS k(anahtar, acik)
WHERE k.acik
ON CONFLICT (user_id, anahtar) DO NOTHING;
