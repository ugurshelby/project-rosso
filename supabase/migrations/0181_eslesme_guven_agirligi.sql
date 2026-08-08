-- ============================================================================
-- 0181 — P5 ön koşulu: eşleşme motoru küçük kütüphaneleri ödüllendiriyordu
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P5
-- Plan uyarısı: *"motor bugün gerçek kullanıcıyı atlıyor — Yankı'nın 5 slotunun
-- HEPSİ test profili, oysa Ferzan'la 224 ortak şarkısı var. Bu kalibrasyon
-- sorunu çözülmeden yeni sinyal eklemek bozuk motoru besler."*
--
-- ── ÖLÇÜM (2026-08-02) — plan DOĞRULANDI ───────────────────────────────────
-- Yankı'nın 5 slotu: Pelin, Gizem, Melis, Zeynep, Selin — hepsi test profili.
-- Ferzan listede YOK. Gerçek çift skorları:
--
--   Yankı × Ferzan      : raw 0,345 · 225 ortak şarkı · 211 ortak sanatçı
--   Yankı × Gizem(test) : raw 1,000 ·   4 ortak şarkı
--   Yankı × Pelin(test) : raw 1,000 ·   2 ortak şarkı
--
-- ── KÖK NEDEN ──────────────────────────────────────────────────────────────
-- Skor tamamen KOSİNÜS benzerliği: büyüklükten bağımsız, oransal. Matematiksel
-- olarak doğru ama sosyal olarak yanlış — kütüphane boyutları:
--
--   Ferzan 3.170 · Uğur 2.583 · Yankı 817 · test profilleri 3-6 şarkı
--
-- 5 şarkılık profilin 3'ü örtüşürse oran %60; Ferzan'ın 3.170'inde 225 örtüşse
-- %7. Motor oranı ödüllendirdiği için sahte profil gerçek yakınlığı eziyor.
-- Bu bir veri sorunu DEĞİL, kalibrasyon sorunu.
--
-- ── ÇÖZÜM: güven ağırlığı (confidence weighting) ───────────────────────────
--   çarpan = n / (n + K)      n = ortak şarkı sayısı, K = 50
--
-- Klasik Bayesçi kısma: az kanıt varsa skoru kendine çeker. K=50 seçimi —
-- 50 ortak şarkıda çarpan 0,5; 225'te 0,82; 4'te 0,07. "Kaç ortak şarkı bir
-- yakınlığı ciddiye almaya yeter?" sorusunun cevabı; simülasyonla seçildi:
--
--   Yankı × Ferzan      : 0,345 → **0,282**  ← artık BİRİNCİ
--   Yankı × Gizem(test) : 1,000 → 0,074
--   Yankı × Pelin(test) : 1,000 → 0,038
--
-- ⚠ K bir SABİT DEĞİL, kalibrasyon parametresi. Gerçek kullanıcı sayısı
-- artınca YENİDEN ÖLÇÜLMELİ — bugün 3 gerçek kullanıcıdan türetildi.
-- Değeri değiştirmeden önce yukarıdaki simülasyonu tekrarla.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION. Skorlar bir sonraki
-- `match_batch` cron turunda yeniden hesaplanır; veri silinmez.

create or replace function public.pair_match_score(a uuid, b uuid)
returns table(
  raw_score real,
  now_overlap real,
  evergreen_overlap real,
  shared_rare jsonb,
  shared_artist_count integer,
  shared_track_count integer
)
language plpgsql
stable
set search_path to 'public'
as $function$
DECLARE
  s_now      REAL;
  s_ever     REAL;
  s_song     REAL;
  s_artist   REAL;
  s_genre    REAL;
  s_behav    REAL;
  s_core     REAL;
  rare       JSONB;
  n_artists  INT;
  n_tracks   INT;
  confidence REAL;
  -- Güven yarı-noktası: bu kadar ortak şarkıda çarpan 0,5 olur.
  k_conf CONSTANT REAL := 50.0;
BEGIN
  s_now  := public.strip_overlap(a, b, false);
  s_ever := public.strip_overlap(a, b, true);
  s_song := (s_now + s_ever) / 2.0;

  SELECT COALESCE(
    (SELECT sqrt(sum(wa.w * wb.w)) FROM
       (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=a GROUP BY artist) wa
       JOIN
       (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=b GROUP BY artist) wb
       USING (artist))
    / NULLIF(sqrt(
        (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id=a) *
        (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id=b)), 0),
  0)::real INTO s_artist;

  SELECT public.genre_cosine(ga.vector, gb.vector)
  INTO s_genre
  FROM public.user_genre_vectors ga, public.user_genre_vectors gb
  WHERE ga.user_id=a AND gb.user_id=b;
  s_genre := COALESCE(s_genre, 0);

  s_behav := public.behavior_similarity(a, b);
  s_core  := 0.40*s_song + 0.30*s_artist + 0.30*s_genre;

  SELECT jsonb_agg(artist ORDER BY combined DESC)
  INTO rare
  FROM (
    SELECT wa.artist, (wa.w + wb.w) AS combined
    FROM (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=a GROUP BY artist) wa
    JOIN (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=b GROUP BY artist) wb
      USING (artist)
    ORDER BY combined ASC
    LIMIT 3
  ) q;

  SELECT count(*) INTO n_artists
  FROM (SELECT DISTINCT artist FROM public.user_track_weights WHERE user_id=a) wa
  JOIN (SELECT DISTINCT artist FROM public.user_track_weights WHERE user_id=b) wb
    USING (artist);

  SELECT count(*) INTO n_tracks
  FROM (SELECT DISTINCT merge_key FROM public.user_track_weights WHERE user_id=a) ta
  JOIN (SELECT DISTINCT merge_key FROM public.user_track_weights WHERE user_id=b) tb
    USING (merge_key);

  -- ⚠ GÜVEN AĞIRLIĞI (0181): iki kişi arasındaki oransal benzerlik, KAÇ ortak
  -- şarkıya dayandığıyla ölçülür. 4 şarkıda %100 örtüşme bir tesadüftür;
  -- 225 şarkıda %35 örtüşme bir gerçektir.
  confidence := COALESCE(n_tracks, 0)::real / (COALESCE(n_tracks, 0)::real + k_conf);

  raw_score           := ((0.85*s_core + 0.15*s_behav) * confidence)::real;
  now_overlap          := s_now;
  evergreen_overlap    := s_ever;
  shared_rare          := COALESCE(rare, '[]'::jsonb);
  shared_artist_count  := COALESCE(n_artists, 0);
  shared_track_count   := COALESCE(n_tracks, 0);
  RETURN NEXT;
END;
$function$;

comment on function public.pair_match_score(uuid, uuid) is
  'Eşleşme skoru + GÜVEN AĞIRLIĞI (0181): n/(n+50). Kosinüs benzerliği tek '
  'başına küçük kütüphaneleri ödüllendiriyordu — 4 ortak şarkılık test profili '
  '225 ortak şarkılı gerçek kullanıcıyı eziyordu. K=50 kalibrasyon parametresi, '
  'gerçek kullanıcı sayısı artınca YENİDEN ÖLÇ.';

grant execute on function public.pair_match_score(uuid, uuid) to authenticated, service_role;
