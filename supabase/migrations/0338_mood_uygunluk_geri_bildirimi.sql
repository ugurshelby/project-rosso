-- ═══════════════════════════════════════════════════════════════════════════
-- 0338 — Mood listelerinde parça UYGUNLUK geri bildirimi (Efendim, 2026-09-22)
--
-- Efendim: *"yalnızca şarkı çıkarma değil, şarkının o listeye uygunluğunu
-- belirtebildiğim bir şey olsun: alakası yok, alakalı ama beğenmedim,
-- kesinlikle beğendim... Bireysel olarak beğenmediğim şarkılar da olabilir
-- ama listede aslında anlamlıdır. DB bunları saklar, eleme sistemi ve AI da
-- ona göre şekillenir."*
--
-- ─── İKİ AYRI SİNYAL ─────────────────────────────────────────────────────
-- Tek bir "çıkar" düğmesi iki farklı cümleyi aynı veriye yazıyordu:
--   (a) "bu parça bu LİSTEYE ait değil"   → katalog bilgisi, herkes için doğru
--   (b) "bu parçayı BEN sevmiyorum"        → kişisel zevk, yalnız bu kullanıcı
-- Etiketler ikisini ayırır:
--
--   etiket            | kişisel liste      | katalog (herkes)
--   ──────────────────┼────────────────────┼──────────────────────────
--   alakasiz          | çıkar (hidden)     | uygunluk −
--   alakali_sevmedim  | çıkar (hidden)     | uygunluk +   ← asıl kazanç
--   uygun             | onayla (approved)  | uygunluk +
--   cok_sevdim        | onayla (approved)  | uygunluk +
--
-- ─── NEDEN `mood_playlist`'E DOKUNULMADI ────────────────────────────────
-- Etiketler sistemin ZATEN okuduğu iki yere yansıtılır (tetikleyiciyle):
--   • kişisel → `mood_workspace.hidden_track_ids / approved_track_ids`
--     (SQL skoru, AI'ın hard-rule doğrulaması, `save_mood_pkg_payload`'ın
--     ikinci bariyeri — üçü de bu dizileri okuyor; hiçbiri değişmedi)
--   • katalog → `mood_kural` parça kuralı (hedef_tur='track'), karar −1/+1
--     (×0,45 / ×1,30). −2 (veto) DEĞİL: tek bir kullanıcının görüşü başka
--     birinin listesinden parçayı kesin silmemeli; yumuşak sinyal yeter.
-- Böylece 9k karakterlik skor fonksiyonu yeniden yazılmadı; risk yüzeyi
-- bir tablo + bir tetikleyici.
--
-- ⚠ Elle yazılmış kural (Efendim'in cümlesi) HER ZAMAN üstündür: aynı parça
--   için `kaynak='human'` satır varsa otomatik kural ona dokunmaz.
--
-- ⚠ "alakali_sevmedim" AI'a NEGATİF ÖRNEK olarak GİTMEZ — o ayrım TS
--   tarafında (`lib/services/mood-pkg.ts`). Gitseydi model "bu türden parça
--   seçme" diye yanlış ders çıkarırdı; etiketin varlık sebebi tam bu.
--
-- Geri alınabilirlik: yeni tablo + mood_kural.kaynak'a CHECK kısıtı +
-- CREATE OR REPLACE fonksiyonlar. Veri silinmiyor.
-- Uygulama: bu makinenin ağı Postgres portlarını engellediği için
-- `db-migration-uygula.mjs` bağlanamadı; dosyanın AYNI içeriği Supabase
-- MCP ile uygulandı (disk = canlı).
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1) Etiket tablosu ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.mood_track_feedback (
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mood_key   text NOT NULL,
  track_id   uuid NOT NULL REFERENCES public.tracks(id) ON DELETE CASCADE,
  etiket     text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, mood_key, track_id),
  CONSTRAINT mood_track_feedback_etiket_gecerli
    CHECK (etiket IN ('alakasiz', 'alakali_sevmedim', 'uygun', 'cok_sevdim')),
  CONSTRAINT mood_track_feedback_key_gecerli
    CHECK (mood_key IN ('quiet_side','full_throttle','locked_in','no_limit','closer','miles_away',
                        'gece_217','your_day','first_light','daylight','dusk','nocturne'))
);

COMMENT ON TABLE public.mood_track_feedback IS
  '0338 — Kullanıcının bir mood listesindeki parçaya verdiği uygunluk etiketi. '
  'Kişisel etki mood_workspace dizilerine, katalog etkisi mood_kural''a '
  'tetikleyiciyle yansır (mood_geri_bildirim_yansit).';

-- Katalog toplamı (mood, parça) üzerinden sayılır.
CREATE INDEX IF NOT EXISTS mood_track_feedback_mood_track_idx
  ON public.mood_track_feedback (mood_key, track_id);

ALTER TABLE public.mood_track_feedback ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS mood_track_feedback_okuma ON public.mood_track_feedback;
CREATE POLICY mood_track_feedback_okuma ON public.mood_track_feedback
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS mood_track_feedback_ekleme ON public.mood_track_feedback;
CREATE POLICY mood_track_feedback_ekleme ON public.mood_track_feedback
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS mood_track_feedback_guncelleme ON public.mood_track_feedback;
CREATE POLICY mood_track_feedback_guncelleme ON public.mood_track_feedback
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS mood_track_feedback_silme ON public.mood_track_feedback;
CREATE POLICY mood_track_feedback_silme ON public.mood_track_feedback
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

-- ── 2) mood_kural: kuralın kaynağı ────────────────────────────────────────
-- `kaynak` kolonu 0332'den beri var (varsayılan 'human' = Efendim'in elle
-- yazdığı kural). Yeni değer: 'geri_bildirim'. İlk denemede kolon YOK
-- sanılıp 'elle' ile CHECK eklenmek istendi → 27 'human' satırı kısıtı
-- ihlal etti, işlem bütünüyle geri alındı (canlıda iz yok). Mevcut anlam
-- korunur; kısıt iki değeri de kabul eder.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'mood_kural_kaynak_check') THEN
    ALTER TABLE public.mood_kural
      ADD CONSTRAINT mood_kural_kaynak_check CHECK (kaynak IN ('human', 'geri_bildirim'));
  END IF;
END $$;

COMMENT ON COLUMN public.mood_kural.kaynak IS
  'human: Efendim''in yazılı cümlesi (her zaman üstün). geri_bildirim (0338): '
  'mood_track_feedback toplamından otomatik türetilen parça kuralı.';

-- ── 3) Katalog kuralını yeniden hesapla (mood, parça) ─────────────────────
CREATE OR REPLACE FUNCTION public.mood_katalog_uygunluk_hesapla(p_mood_key text, p_track_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_pozitif int;
  v_negatif int;
  v_karar   int;
BEGIN
  SELECT count(*) FILTER (WHERE etiket IN ('alakali_sevmedim', 'uygun', 'cok_sevdim')),
         count(*) FILTER (WHERE etiket = 'alakasiz')
    INTO v_pozitif, v_negatif
  FROM public.mood_track_feedback
  WHERE mood_key = p_mood_key AND track_id = p_track_id;

  v_karar := CASE
    WHEN v_negatif > v_pozitif THEN -1
    WHEN v_pozitif > v_negatif THEN 1
    ELSE NULL
  END;

  IF v_karar IS NULL THEN
    DELETE FROM public.mood_kural
    WHERE mood_key = p_mood_key AND hedef_tur = 'track'
      AND hedef = p_track_id::text AND kaynak = 'geri_bildirim';
    RETURN;
  END IF;

  INSERT INTO public.mood_kural (mood_key, hedef_tur, hedef, karar, aciklama, kaynak)
  VALUES (p_mood_key, 'track', p_track_id::text, v_karar,
          format('Uygunluk geri bildirimi: %s uygun / %s alakasız', v_pozitif, v_negatif),
          'geri_bildirim')
  ON CONFLICT (mood_key, hedef_tur, hedef) DO UPDATE
    SET karar = excluded.karar, aciklama = excluded.aciklama
    -- Elle yazılmış kural EZİLMEZ.
    WHERE public.mood_kural.kaynak = 'geri_bildirim';
END;
$function$;

REVOKE ALL ON FUNCTION public.mood_katalog_uygunluk_hesapla(text, uuid) FROM PUBLIC, anon, authenticated;

-- ── 4) Tetikleyici: etiketi kişisel ve katalog tarafına yansıt ────────────
CREATE OR REPLACE FUNCTION public.mood_geri_bildirim_yansit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Eski durumun kişisel etkisini geri al (silme ya da etiket/parça değişimi).
  -- Yalnız OLUMSUZ etiketin gizlemesi geri alınır. Olumlu etiketin onayı
  -- KORUNUR: ölçüldü (0338 testi) — onayı geri almak, etiketten ÖNCE zaten
  -- onaylı olan parçayı (set_mood_hidden_tracks'in örtük onayı) etiketten
  -- öncesinden daha korumasız bırakıyordu. Olumsuz etikete geçişte onay
  -- aşağıdaki NEW dalında zaten düşürülür.
  IF TG_OP IN ('UPDATE', 'DELETE') AND OLD.etiket IN ('alakasiz', 'alakali_sevmedim') THEN
    UPDATE public.mood_workspace
       SET hidden_track_ids = array_remove(hidden_track_ids, OLD.track_id),
           updated_at = now()
     WHERE user_id = OLD.user_id AND mood_key = OLD.mood_key;
  END IF;

  -- Yeni durumun kişisel etkisini uygula.
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    INSERT INTO public.mood_workspace (user_id, mood_key, hidden_track_ids, approved_track_ids, updated_at)
    VALUES (NEW.user_id, NEW.mood_key, '{}', '{}', now())
    ON CONFLICT (user_id, mood_key) DO NOTHING;

    IF NEW.etiket IN ('alakasiz', 'alakali_sevmedim') THEN
      UPDATE public.mood_workspace
         SET hidden_track_ids = CASE WHEN NEW.track_id = ANY(hidden_track_ids) THEN hidden_track_ids
                                     ELSE array_append(hidden_track_ids, NEW.track_id) END,
             approved_track_ids = array_remove(approved_track_ids, NEW.track_id),
             updated_at = now()
       WHERE user_id = NEW.user_id AND mood_key = NEW.mood_key;
    ELSE
      UPDATE public.mood_workspace
         SET approved_track_ids = CASE WHEN NEW.track_id = ANY(approved_track_ids) THEN approved_track_ids
                                       ELSE array_append(approved_track_ids, NEW.track_id) END,
             hidden_track_ids = array_remove(hidden_track_ids, NEW.track_id),
             updated_at = now()
       WHERE user_id = NEW.user_id AND mood_key = NEW.mood_key;
    END IF;
  END IF;

  -- Katalog kuralı: etkilenen her (mood, parça) için yeniden hesap.
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    PERFORM public.mood_katalog_uygunluk_hesapla(OLD.mood_key, OLD.track_id);
  END IF;
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    PERFORM public.mood_katalog_uygunluk_hesapla(NEW.mood_key, NEW.track_id);
  END IF;

  RETURN NULL;
END;
$function$;

REVOKE ALL ON FUNCTION public.mood_geri_bildirim_yansit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS mood_track_feedback_yansit ON public.mood_track_feedback;
CREATE TRIGGER mood_track_feedback_yansit
  AFTER INSERT OR UPDATE OR DELETE ON public.mood_track_feedback
  FOR EACH ROW EXECUTE FUNCTION public.mood_geri_bildirim_yansit();

-- ── 5) Yazma ucu (istemci) ────────────────────────────────────────────────
-- SECURITY INVOKER: kimlik auth.uid(), RLS tabloda uygulanır. p_etiket NULL
-- → etiket kaldırılır (kişisel etkisi de tetikleyiciyle geri alınır).
CREATE OR REPLACE FUNCTION public.set_mood_track_feedback(
  p_mood_key text, p_track_id uuid, p_etiket text
)
RETURNS void
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  v_user uuid := (SELECT auth.uid());
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF p_etiket IS NULL THEN
    DELETE FROM public.mood_track_feedback
    WHERE user_id = v_user AND mood_key = p_mood_key AND track_id = p_track_id;
    RETURN;
  END IF;

  INSERT INTO public.mood_track_feedback (user_id, mood_key, track_id, etiket)
  VALUES (v_user, p_mood_key, p_track_id, p_etiket)
  ON CONFLICT (user_id, mood_key, track_id) DO UPDATE
    SET etiket = excluded.etiket, updated_at = now()
    WHERE public.mood_track_feedback.etiket IS DISTINCT FROM excluded.etiket;
END;
$function$;

REVOKE ALL ON FUNCTION public.set_mood_track_feedback(text, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_mood_track_feedback(text, uuid, text) TO authenticated;

-- ── 6) Parça birleştirme: etiketler ve parça kuralları kanoniğe taşınır ───
-- 0335 sürümü + iki yeni blok (işaretli). Eklenmeseydi, bir parça
-- birleştirildiğinde etiketi FK CASCADE ile SESSİZCE silinirdi.
CREATE OR REPLACE FUNCTION public.merge_track_into(p_loser_id uuid, p_canonical_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF p_loser_id = p_canonical_id THEN
    RETURN;
  END IF;

  -- play_events: UNIQUE(user_id, played_at, track_id) — aynı an için hem
  -- kaybeden hem kanonik satırı varsa (aynı çalma iki kez yazılmış) kaybeden
  -- silinir, aksi halde taşınır.
  DELETE FROM public.play_events pe_loser
   WHERE pe_loser.track_id = p_loser_id
     AND EXISTS (
       SELECT 1 FROM public.play_events pe_win
       WHERE pe_win.user_id    = pe_loser.user_id
         AND pe_win.played_at  = pe_loser.played_at
         AND pe_win.track_id   = p_canonical_id
     );

  UPDATE public.play_events
     SET track_id = p_canonical_id
   WHERE track_id = p_loser_id;

  DELETE FROM public.playlist_tracks pt_loser
   WHERE pt_loser.track_id = p_loser_id
     AND EXISTS (
       SELECT 1 FROM public.playlist_tracks pt_win
       WHERE pt_win.playlist_id = pt_loser.playlist_id
         AND pt_win.track_id = p_canonical_id
     );

  UPDATE public.playlist_tracks
     SET track_id = p_canonical_id
   WHERE track_id = p_loser_id;

  -- 0304'ten sonra eklenen referanslar (FK ON DELETE SET NULL). Üçünde de
  -- track kolonu üzerinde benzersizlik kısıtı yok — düz UPDATE güvenli.
  UPDATE public.user_top_strips    SET track_id = p_canonical_id                WHERE track_id = p_loser_id;
  UPDATE public.profile_prompts    SET track_id = p_canonical_id                WHERE track_id = p_loser_id;
  UPDATE public.user_track_weights SET representative_track_id = p_canonical_id WHERE representative_track_id = p_loser_id;

  -- ▶ 0338: mood uygunluk etiketleri. PK (user, mood, track): kullanıcı iki
  -- kimliği de etiketlediyse kanoniğinki kalır (daha yeni kimlik), kaybeden
  -- silinir; yoksa taşınır. Tetikleyici her iki kimlik için kişisel diziyi
  -- ve katalog kuralını yeniden hesaplar.
  DELETE FROM public.mood_track_feedback f_loser
   WHERE f_loser.track_id = p_loser_id
     AND EXISTS (
       SELECT 1 FROM public.mood_track_feedback f_win
       WHERE f_win.user_id  = f_loser.user_id
         AND f_win.mood_key = f_loser.mood_key
         AND f_win.track_id = p_canonical_id
     );

  UPDATE public.mood_track_feedback
     SET track_id = p_canonical_id, updated_at = now()
   WHERE track_id = p_loser_id;

  -- ▶ 0338: ELLE (human) yazılmış parça kuralları kanoniğe taşınır (çakışırsa
  -- kanoniğinki kalır). Otomatik kurallar yukarıdaki tetikleyiciyle zaten
  -- yeniden hesaplandı; kaybedenin artığı silinir.
  DELETE FROM public.mood_kural k_loser
   WHERE k_loser.hedef_tur = 'track' AND k_loser.hedef = p_loser_id::text
     AND (k_loser.kaynak = 'geri_bildirim'
          OR EXISTS (
            SELECT 1 FROM public.mood_kural k_win
            WHERE k_win.mood_key = k_loser.mood_key
              AND k_win.hedef_tur = 'track'
              AND k_win.hedef = p_canonical_id::text));

  UPDATE public.mood_kural
     SET hedef = p_canonical_id::text
   WHERE hedef_tur = 'track' AND hedef = p_loser_id::text;

  UPDATE public.tracks c
     SET image_url    = COALESCE(c.image_url, l.image_url),
         album        = COALESCE(c.album, l.album),
         genres       = COALESCE(c.genres, l.genres),
         release_year = COALESCE(c.release_year, l.release_year)
    FROM public.tracks l
   WHERE c.id = p_canonical_id AND l.id = p_loser_id;

  -- "B aslında A'dır" notu. Önce kaybedene işaret eden eski alias'lar
  -- kanoniğe taşınır (C→B varsa C→A olur), sonra kaybedenin kendi ID'si.
  UPDATE public.track_spotify_alias
     SET track_id = p_canonical_id
   WHERE track_id = p_loser_id;

  INSERT INTO public.track_spotify_alias (spotify_id, track_id, kaynak)
  SELECT l.spotify_id, p_canonical_id, 'merge'
    FROM public.tracks l
    JOIN public.tracks c ON c.id = p_canonical_id
   WHERE l.id = p_loser_id
     AND l.spotify_id IS NOT NULL
     AND l.spotify_id IS DISTINCT FROM c.spotify_id
  ON CONFLICT (spotify_id) DO UPDATE SET track_id = EXCLUDED.track_id;

  DELETE FROM public.tracks WHERE id = p_loser_id;
END;
$function$;
