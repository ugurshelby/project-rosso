-- ═══════════════════════════════════════════════════════════════════════════
-- 0325 — Mood semantik tanımları + enrichment'ın DETERMİNİSTİK skora girmesi
--
-- 🔴 ÖLÇÜM (2026-09-20, Efendim'in elle temizlediği 7 mood = gerçek etiket):
--   mood            seçilen  çıkarılan  oran
--   no_limit           50        48      96%
--   gece_217           50        41      82%
--   quiet_side         50        37      74%
--   miles_away         50        34      68%
--   full_throttle      50        17      34%
--   locked_in          50        11      22%
--   closer             50         5      10%
--   TOPLAM            350       193      55%
--
--   Çıkarma oranı ENERJİYE göre ayrıştırıldığında sebep açıkça görünüyor:
--     full_throttle · energy=medium   → %71 çıkarıldı  (high %23, explosive %11)
--     no_limit      · energy=medium   → %97 çıkarıldı  (33 parçanın 32'si)
--     miles_away    · energy=high/exp → %71-100 çıkarıldı (low %33)
--     quiet_side    · energy=high/exp → %100 çıkarıldı
--   Yani `catalog_ai_enrichment.energy_character` ELİMİZDEYDİ ve kararı
--   DOĞRU AÇIKLIYORDU — ama ne SQL skoru ne de AI context'i onu bir FİLTRE
--   olarak kullanıyordu.
--
--   İkinci ölçüm: enrichment'ı OLMAYAN parçalar %68,5 çıkarıldı; parça
--   seviyesinde enrichment'ı olanlar %50,3. Eksik metaveri tek başına
--   18 puanlık kalite farkı demek.
--
-- BU MİGRATION ÜÇ ŞEY YAPAR:
--   1. Serbest biçimli mood/vibe etiketlerini KANONİK eksenlere indirger
--      (`melancholy`/`melancholic`/`wistful` → `melankoli`). Model her çağrıda
--      eşanlamlı üretiyor; eşleştirme ham dizgide yapılamaz.
--   2. Her mood için SEMANTİK TANIM tablosu: izinli/ideal enerji bandı,
--      pozitif ve negatif kanonik etiketler + modele gidecek düzyazı kimlik
--      (kimlik / neye benzemeli / neye BENZEMEMELİ). Tek kaynak: hem SQL
--      skoru hem AI prompt'u buradan okur.
--   3. `mood_playlist` skoruna enrichment'ı sokar: enerji bandı HARD FİLTRE
--      (yalnız enerji BİLİNİYORSA), pozitif/negatif etiketler ve eksik
--      metaveri yumuşak çarpan.
--
-- AYRICA DÜZELTİLEN İKİ YAPISAL HATA:
--   a) 0272'nin `(tür||sanatçı)` dışlaması fiilen SANATÇI BLACKLIST'iydi:
--      bir parça çıkarılınca o sanatçının aynı türdeki TÜM parçaları havuzdan
--      siliniyordu. Ölçüldü: gece_217 havuzu 203 → 33'e düştü (hedef 50!),
--      miles_away 620 → 230. Havuz hedeften küçük olunca `validateAiSelection`
--      dibi kazıyor. Artık: ÇIKARILAN PARÇA hard dışlanır (id ile), SANATÇI
--      ise yalnız 0311'in kademeli cezasını yer. Efendim'in §14 kuralı:
--      "Artist kötü ≠ artistin bütün şarkıları kötü."
--   b) `locked_in`'in "sözsüz" filtresi `title ~ '[şğıİöüçŞĞÖÜÇ]'` idi —
--      yani enstrümantal tespiti DEĞİL, TÜRKÇE BAŞLIK cezası. Artık
--      `catalog_ai_enrichment.language = 'Instrumental'` kullanılıyor;
--      Türkçe karakter kontrolü tamamen kaldırıldı.
--
-- Geri alınabilirlik: yeni tablolar + `CREATE OR REPLACE` (dönüş tipi aynı).
-- Hiçbir kullanıcı verisi silinmiyor.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1) Kanonik etiket sözlüğü ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.mood_tag_sozlugu (
  ham      text PRIMARY KEY,
  kanonik  text NOT NULL
);

COMMENT ON TABLE public.mood_tag_sozlugu IS
  '0325 — catalog_ai_enrichment.moods/vibe serbest biçimli gelir (melancholy, '
  'melancholic, wistful hepsi aynı ekseni anlatır). Eşleştirme kanonik eksende '
  'yapılır; bu tablo ham etiketi eksene indirger. TABLO ÇÜNKÜ: yeni eşanlamlı '
  'gördüğümüzde kod deploy etmeden tek INSERT ile eklenebilsin.';

ALTER TABLE public.mood_tag_sozlugu ENABLE ROW LEVEL SECURITY;
-- Policy YOK — yalnız service_role (RLS varsayılanı reddeder).

INSERT INTO public.mood_tag_sozlugu (ham, kanonik) VALUES
  -- sakin
  ('calm','sakin'),('peaceful','sakin'),('serene','sakin'),('relaxed','sakin'),
  ('relaxing','sakin'),('laid-back','sakin'),('laidback','sakin'),('mellow','sakin'),
  ('chill','sakin'),('soothing','sakin'),('gentle','sakin'),('tranquil','sakin'),
  ('soft','sakin'),('quiet','sakin'),('warm','sakin'),('smooth','sakin'),
  -- melankoli
  ('melancholy','melankoli'),('melancholic','melankoli'),('sad','melankoli'),
  ('somber','melankoli'),('wistful','melankoli'),('yearning','melankoli'),
  ('sorrowful','melankoli'),('bittersweet','melankoli'),('heartbroken','melankoli'),
  ('mournful','melankoli'),('longing','melankoli'),('emotional','melankoli'),
  ('sentimental','melankoli'),('heartfelt','melankoli'),('cathartic','melankoli'),
  -- ruya
  ('dreamy','ruya'),('ethereal','ruya'),('hypnotic','ruya'),('trippy','ruya'),
  ('hazy','ruya'),('psychedelic','ruya'),('floaty','ruya'),('shimmering','ruya'),
  -- icedonuk
  ('introspective','icedonuk'),('reflective','icedonuk'),('contemplative','icedonuk'),
  ('thoughtful','icedonuk'),('thought-provoking','icedonuk'),('brooding','icedonuk'),
  ('pensive','icedonuk'),('philosophical','icedonuk'),('storytelling','icedonuk'),
  ('serious','icedonuk'),
  -- atmosferik
  ('atmospheric','atmosferik'),('cinematic','atmosferik'),('expansive','atmosferik'),
  ('ambient','atmosferik'),('spacious','atmosferik'),('immersive','atmosferik'),
  ('meditative','atmosferik'),('minimal','atmosferik'),('textural','atmosferik'),
  -- romantik
  ('romantic','romantik'),('sensual','romantik'),('sultry','romantik'),
  ('seductive','romantik'),('intimate','romantik'),('flirty','romantik'),
  ('tender','romantik'),('loving','romantik'),('affectionate','romantik'),
  -- karanlik
  ('dark','karanlik'),('menacing','karanlik'),('ominous','karanlik'),
  ('sinister','karanlik'),('eerie','karanlik'),('mysterious','karanlik'),
  ('enigmatic','karanlik'),('haunting','karanlik'),('moody','karanlik'),
  -- agresif
  ('aggressive','agresif'),('angry','agresif'),('furious','agresif'),
  ('violent','agresif'),('raw','agresif'),('intense','agresif'),('heavy','agresif'),
  ('ferocious','agresif'),('brutal','agresif'),('angsty','agresif'),('harsh','agresif'),
  -- enerjik
  ('energetic','enerjik'),('upbeat','enerjik'),('hype','enerjik'),('driving','enerjik'),
  ('anthemic','enerjik'),('powerful','enerjik'),('explosive','enerjik'),
  ('euphoric','enerjik'),('relentless','enerjik'),('pumping','enerjik'),('fast','enerjik'),
  -- ozguven
  ('confident','ozguven'),('boastful','ozguven'),('braggadocious','ozguven'),
  ('swagger','ozguven'),('assertive','ozguven'),('cocky','ozguven'),
  ('empowering','ozguven'),('defiant','ozguven'),('rebellious','ozguven'),
  ('bold','ozguven'),('triumphant','ozguven'),
  -- parti
  ('party','parti'),('club','parti'),('danceable','parti'),('dance','parti'),
  ('festival','parti'),('nightlife','parti'),('groovy','parti'),('summery','parti'),
  ('summer','parti'),('feel-good','parti'),('playful','parti'),('catchy','parti'),
  ('fun','parti'),('celebratory','parti'),('glamorous','parti'),
  -- nostalji
  ('nostalgic','nostalji'),('retro','nostalji'),('timeless','nostalji'),
  ('vintage','nostalji'),('classic','nostalji'),
  -- epik
  ('epic','epik'),('grand','epik'),('majestic','epik'),('solemn','epik'),
  ('dramatic','epik'),('theatrical','epik'),('heroic','epik'),('orchestral','epik'),
  ('ritualistic','epik'),('pagan','epik'),('monumental','epik'),
  -- sert
  ('gritty','sert'),('street','sert'),('urban','sert'),('rough','sert'),
  ('hard','sert'),('edgy','sert'),('underground','sert'),('authentic','sert'),
  -- gece
  ('nocturnal','gece'),('night-time','gece'),('late-night','gece'),
  ('nighttime','gece'),('midnight','gece'),
  -- umutlu
  ('hopeful','umutlu'),('optimistic','umutlu'),('uplifting','umutlu'),
  ('joyful','umutlu'),('bright','umutlu'),('cheerful','umutlu'),
  ('inspiring','umutlu'),('sunny','umutlu')
ON CONFLICT (ham) DO UPDATE SET kanonik = excluded.kanonik;

/**
 * Ham etiket dizisini kanonik eksenlere indirger. Sözlükte olmayan etiket
 * ATILIR — bilinmeyen bir kelimeyi kendi başına eksen saymak eşleştirmeyi
 * gürültüyle doldururdu.
 */
CREATE OR REPLACE FUNCTION public.mood_kanonik_etiketler(p_etiketler text[])
RETURNS text[]
LANGUAGE sql
STABLE
AS $$
  SELECT coalesce(array_agg(DISTINCT s.kanonik), '{}'::text[])
  FROM unnest(coalesce(p_etiketler, '{}'::text[])) AS e(ham)
  JOIN public.mood_tag_sozlugu s ON s.ham = lower(btrim(e.ham));
$$;

-- ── 2) Mood semantik tanımları ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.mood_definitions (
  mood_key       text PRIMARY KEY,
  -- Enerji bandı. `energy_allow` boşsa enerji kısıtı YOKTUR.
  energy_allow   text[] NOT NULL DEFAULT '{}',
  energy_ideal   text[] NOT NULL DEFAULT '{}',
  -- Kanonik etiketler (bkz. mood_tag_sozlugu).
  pozitif_tags   text[] NOT NULL DEFAULT '{}',
  negatif_tags   text[] NOT NULL DEFAULT '{}',
  -- Enstrümantal tercihi: 'require' | 'prefer' | 'none'
  enstrumantal   text NOT NULL DEFAULT 'none' CHECK (enstrumantal IN ('require','prefer','none')),
  -- Modele gidecek düzyazı (İngilizce — prompt dili).
  kimlik         text NOT NULL,
  olmali         text NOT NULL,
  olmamali       text NOT NULL,
  updated_at     timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.mood_definitions IS
  '0325 — Her mood''un semantik tanımı. TEK KAYNAK: mood_playlist SQL skoru ve '
  'AI prompt''u (mood-ai-context.ts) aynı satırı okur. Önceden playlist tanımı '
  'yalnız başlık + tek cümlelik tagline''dı; modelin "Dusk" ile "Nocturne"ü '
  'ayırt etmesini isteyip ona farkı hiç söylememiştik.';

ALTER TABLE public.mood_definitions ENABLE ROW LEVEL SECURITY;
-- Policy YOK — yalnız service_role.

INSERT INTO public.mood_definitions
  (mood_key, energy_allow, energy_ideal, pozitif_tags, negatif_tags, enstrumantal, kimlik, olmali, olmamali)
VALUES
  ('quiet_side',
   array['low','medium'], array['low'],
   array['sakin','melankoli','icedonuk','atmosferik','ruya'],
   array['parti','agresif','ozguven','epik','enerjik'],
   'none',
   'The private, inward playlist for the moments when something tightens inside. Sadness that is sat with, not performed.',
   'Quiet, unhurried, emotionally honest. Room to breathe between the notes. A song you would play alone with the lights low.',
   'Loud, triumphant, danceable, boastful or cinematic-grand. Nothing that demands attention or celebrates.'),

  ('full_throttle',
   array['high','explosive'], array['explosive','high'],
   array['agresif','enerjik','sert','ozguven'],
   array['sakin','romantik','ruya','melankoli','atmosferik'],
   'none',
   'Pure adrenaline. Volume, distortion, speed. The sound of something about to break.',
   'Relentless, loud, physically forceful from the first bar.',
   'Mid-tempo, moody, romantic, introspective or ambient. A slow-building song does not belong here even if the artist is heavy.'),

  ('locked_in',
   array['low','medium'], array['low','medium'],
   array['atmosferik','sakin','ruya','icedonuk'],
   array['agresif','parti','ozguven','epik','enerjik'],
   'prefer',
   'Deep-work background. Music that occupies the room without occupying attention. Ideally wordless.',
   'Repetitive, steady, low-contrast. Instrumental or near-wordless. Nothing that makes you look up.',
   'Vocal hooks, sudden dynamics, aggression, drops, sing-along choruses. Anything you would catch yourself listening TO instead of working through.'),

  ('no_limit',
   array['high','explosive'], array['explosive','high'],
   array['enerjik','agresif','ozguven','sert'],
   array['sakin','melankoli','romantik','ruya','icedonuk','atmosferik'],
   'none',
   'Physical effort. The set you are already failing, one more rep. The body needs push, not company.',
   'Hard hitting, high tempo, aggressive or boastful. A track that raises heart rate on its own.',
   'Melancholic, romantic, chill, lo-fi or reflective — EVEN IF the genre is hip-hop or trap. A sad rap song is the single most common mistake in this playlist: the genre is right and the function is completely wrong.'),

  ('closer',
   array['low','medium'], array['low','medium'],
   array['romantik','sakin','ruya','atmosferik'],
   array['agresif','parti','sert','epik','enerjik'],
   'none',
   'The space between two people. Warm, close, unhurried.',
   'Intimate, tender, sensual. A voice close to the microphone. Something you would play with someone else in the room.',
   'Aggressive, boastful, club-facing or grand. Nothing designed for a crowd.'),

  ('miles_away',
   array['low','medium','high'], array['low','medium'],
   array['atmosferik','ruya','melankoli','icedonuk','nostalji'],
   array['parti','agresif','sert','ozguven'],
   'none',
   'The window seat and the road that keeps unfolding. Motion without urgency; the landscape doing the work.',
   'Wide, spacious, forward-moving. Long builds, horizon-shaped. Melancholy is welcome; restlessness is not.',
   'Club, party, street-boastful or aggressive. Short punchy tracks that reset every two minutes.'),

  ('gece_217',
   array['low','medium'], array['low'],
   array['sakin','melankoli','icedonuk','ruya','karanlik','gece','atmosferik'],
   array['parti','enerjik','agresif','epik','ozguven','umutlu'],
   'none',
   'The exact hour when sleep will not come and the world has gone quiet. Not "night music" in general, but the narrow, sleepless, slightly unwell version of it.',
   'Hushed, unresolved, close to silence. Something that keeps you company without waking you further.',
   'Grand, orchestral, ritual, triumphant, folk-ceremonial or metal. A majestic symphony and a viking chant are both NIGHT-COLOURED and both completely wrong here: they fill the room instead of thinning it.'),

  ('your_day',
   '{}', '{}',
   array['sakin','melankoli','icedonuk','enerjik','umutlu','nostalji','romantik','ruya','atmosferik','ozguven','parti','sert','karanlik','gece'],
   '{}',
   'none',
   'What Rosso would put on for this listener today: their centre of gravity, plus a little of what they have been circling lately.',
   'Recognisably theirs. A mix of what they keep returning to and a few things they only recently found.',
   'Nothing is structurally excluded here: this playlist is defined by the listener, not by a mood.'),

  ('first_light',
   array['low','medium'], array['low','medium'],
   array['sakin','umutlu','ruya','atmosferik','nostalji'],
   array['agresif','parti','karanlik','epik'],
   'none',
   'Beside the first coffee. A soft entry into a day that has not started yet.',
   'Gentle, clear, slightly hopeful. Nothing that demands a decision.',
   'Dark, aggressive, club-facing or heavy. Nothing left over from last night.'),

  ('daylight',
   array['medium','high'], array['medium','high'],
   array['enerjik','umutlu','parti','ozguven','sert'],
   array['melankoli','karanlik','atmosferik'],
   'none',
   'The active hours, when the day is moving with you. Daytime momentum, not a workout.',
   'Bright, moving, sociable. Music that fits a day with things in it.',
   'Heavy melancholy, ambient drift or 3 a.m. darkness.'),

  ('dusk',
   array['low','medium'], array['low','medium'],
   array['atmosferik','melankoli','nostalji','ruya','sakin','romantik'],
   array['agresif','parti','epik','enerjik'],
   'none',
   'The hour when the day starts letting go. The light is going but the night has not begun.',
   'Golden, slowing, slightly nostalgic. A transition, not a destination.',
   'Aggressive or club-facing, which belongs to the NIGHT; and not fully hushed either, which belongs to 2:17 AM.'),

  ('nocturne',
   array['low','medium','high'], array['low','medium'],
   array['gece','karanlik','ruya','atmosferik','melankoli','icedonuk'],
   array['parti','umutlu','epik'],
   'none',
   'The wider sound of this listener''s nights: the whole night, not only the sleepless hour.',
   'Night-coloured in any register: dark, dreamy, slow-burning, occasionally driving. Broader and more awake than 2:17 AM.',
   'Bright morning optimism, party euphoria or ceremonial grandeur.')
ON CONFLICT (mood_key) DO UPDATE SET
  energy_allow = excluded.energy_allow,
  energy_ideal = excluded.energy_ideal,
  pozitif_tags = excluded.pozitif_tags,
  negatif_tags = excluded.negatif_tags,
  enstrumantal = excluded.enstrumantal,
  kimlik       = excluded.kimlik,
  olmali       = excluded.olmali,
  olmamali     = excluded.olmamali,
  updated_at   = now();

-- ── 3) Enrichment okuma ucu — vibe/dil/güven/kanonik de dönüyor ───────────
-- Dönüş tipi genişledi: CREATE OR REPLACE yetmez.
DROP FUNCTION IF EXISTS public.catalog_enrichment_for_tracks(uuid[]);

CREATE FUNCTION public.catalog_enrichment_for_tracks(p_track_ids uuid[])
RETURNS TABLE (
  track_id         uuid,
  primary_genre    text,
  energy_character text,
  tempo_character  text,
  moods            text[],
  vibe             text[],
  kanonik          text[],
  language         text,
  confidence       real,
  kaynak           text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    t.id,
    coalesce(pe.primary_genre, ae.primary_genre),
    coalesce(pe.energy_character, ae.energy_character),
    coalesce(pe.tempo_character, ae.tempo_character),
    coalesce(pe.moods, ae.moods),
    coalesce(pe.vibe, ae.vibe),
    public.mood_kanonik_etiketler(
      coalesce(pe.moods, ae.moods, '{}') || coalesce(pe.vibe, ae.vibe, '{}')),
    coalesce(pe.language, ae.language),
    coalesce(pe.confidence_score, ae.confidence_score),
    CASE WHEN pe.item_id IS NOT NULL THEN 'track' ELSE 'artist' END
  FROM unnest(p_track_ids) AS ids(tid)
  JOIN public.tracks t ON t.id = ids.tid
  LEFT JOIN public.catalog_ai_enrichment pe
    ON pe.item_type = 'track' AND pe.item_id = public.catalog_item_id('track', t.spotify_id)
  LEFT JOIN public.catalog_ai_enrichment ae
    ON ae.item_type = 'artist' AND array_length(t.artists, 1) > 0
   AND ae.item_id = public.catalog_item_id('artist', t.artists[1])
  WHERE pe.item_id IS NOT NULL OR ae.item_id IS NOT NULL;
$$;

REVOKE EXECUTE ON FUNCTION public.catalog_enrichment_for_tracks(uuid[]) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.catalog_enrichment_for_tracks(uuid[]) TO service_role;

COMMENT ON FUNCTION public.catalog_enrichment_for_tracks(uuid[]) IS
  '0325 — 0319''un genişletilmiş hali: vibe, dil, güven skoru ve KANONİK etiket '
  'dizisi de dönüyor. Önceden moods zaten dönüyordu ama mood-ai-context.ts onu '
  'okuyup ATIYORDU (modele yalnız primary_genre + energy gidiyordu).';

-- ── 4) Mood tanımını okuma ucu (TS prompt'u için) ─────────────────────────
CREATE OR REPLACE FUNCTION public.mood_definition_for_key(p_mood_key text)
RETURNS TABLE (
  mood_key     text,
  energy_allow text[],
  energy_ideal text[],
  pozitif_tags text[],
  negatif_tags text[],
  enstrumantal text,
  kimlik       text,
  olmali       text,
  olmamali     text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT d.mood_key, d.energy_allow, d.energy_ideal, d.pozitif_tags,
         d.negatif_tags, d.enstrumantal, d.kimlik, d.olmali, d.olmamali
  FROM public.mood_definitions d WHERE d.mood_key = p_mood_key;
$$;

REVOKE EXECUTE ON FUNCTION public.mood_definition_for_key(text) FROM PUBLIC, authenticated, anon;
GRANT  EXECUTE ON FUNCTION public.mood_definition_for_key(text) TO service_role;

-- ── 5) mood_playlist — enrichment skora giriyor ───────────────────────────
CREATE OR REPLACE FUNCTION public.mood_playlist(
  p_user_id  uuid,
  p_mood_key text,
  p_limit    integer DEFAULT 30
)
RETURNS TABLE (
  track_id    uuid,
  title       text,
  artist_name text,
  album       text,
  image_url   text,
  play_count  bigint,
  score       numeric,
  spotify_id  text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_saat_min int; v_saat_max int; v_wrap boolean := false;
  v_genres text[]; v_min_sure int := 0;
  v_sad boolean := false; v_love boolean := false; v_no_limit boolean := false;
  v_your_day boolean := false;
  v_gizli uuid[];
  v_tanim public.mood_definitions%ROWTYPE;
  v_enerji_kisit boolean;
BEGIN
  IF p_user_id IS DISTINCT FROM auth.uid() AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT * INTO v_tanim FROM public.mood_definitions WHERE mood_key = p_mood_key;
  v_enerji_kisit := v_tanim.mood_key IS NOT NULL AND array_length(v_tanim.energy_allow, 1) > 0;

  /*
   * 🔴 0272'NİN (tür||sanatçı) DIŞLAMASI KALDIRILDI — bkz. başlık notu (a).
   * Yerine: çıkarılan PARÇANIN KENDİSİ hard dışlanır. Sanatçı cezası
   * (0311, kademeli çarpan) aşağıda aynen duruyor.
   */
  SELECT coalesce(hidden_track_ids, '{}'::uuid[]) INTO v_gizli
  FROM public.mood_workspace WHERE user_id = p_user_id AND mood_key = p_mood_key;
  v_gizli := coalesce(v_gizli, '{}'::uuid[]);

  IF p_mood_key = 'quiet_side' THEN
    v_saat_min := 0; v_saat_max := 23; v_sad := true;
  ELSIF p_mood_key = 'full_throttle' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['rock','metal','metalcore','hard rock','punk','pop punk','trap','drill','rap','hip-hop','industrial metal'];
  ELSIF p_mood_key = 'locked_in' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['instrumental','ambient','post-rock','klasik','downtempo','lo-fi hip-hop'];
  ELSIF p_mood_key = 'no_limit' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['trap','drill','hip-hop','edm','dance','house','hardstyle','dubstep','pop rap'];
    v_no_limit := true;
  ELSIF p_mood_key = 'closer' THEN
    v_saat_min := 0; v_saat_max := 23; v_love := true;
  ELSIF p_mood_key = 'miles_away' THEN
    v_saat_min := 0; v_saat_max := 23;
    v_genres := array['cinematic','atmospheric','post-rock','synthwave','indie rock','alternative rock','downtempo','ambient'];
    v_min_sure := 240000;
  ELSIF p_mood_key = 'gece_217' THEN
    v_saat_min := 1; v_saat_max := 4;
    v_genres := array['ambient','post-rock','downtempo','instrumental','singer-songwriter','folk'];
    v_min_sure := 240000;
  ELSIF p_mood_key = 'first_light' THEN
    v_saat_min := 5; v_saat_max := 11;
    v_genres := array['indie pop','synthwave','r&b','soul','indie folk','reggae'];
  ELSIF p_mood_key = 'daylight' THEN
    v_saat_min := 11; v_saat_max := 17;
    v_genres := array['pop','indie pop','dance','funk','disco','r&b','indie rock'];
  ELSIF p_mood_key = 'dusk' THEN
    v_saat_min := 17; v_saat_max := 21;
    v_genres := array['synthwave','indie rock','r&b','melodic','downtempo','soul'];
  ELSIF p_mood_key = 'nocturne' THEN
    v_saat_min := 21; v_saat_max := 5; v_wrap := true;
    v_genres := array['ambient','synthwave','indie rock','r&b','dream pop','downtempo','electronic','alternative'];
  ELSIF p_mood_key = 'your_day' THEN
    v_your_day := true;
  ELSE
    RETURN;
  END IF;

  -- ── `your_day` — enerji/etiket kısıtı YOK (tanımı gereği) ───────────────
  IF v_your_day THEN
    RETURN QUERY
    WITH v_ads AS (
      SELECT t.artists[1] AS sanatci, count(*)::int AS cikarma_sayisi
      FROM public.mood_workspace w
      JOIN public.tracks t ON t.id = ANY(w.hidden_track_ids)
      WHERE w.user_id = p_user_id AND w.mood_key = p_mood_key
        AND array_length(t.artists, 1) > 0
      GROUP BY t.artists[1]
    ),
    recent_30gun AS (
      SELECT pe.track_id, count(*)::bigint AS calma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
        AND pe.played_at >= now() - interval '30 days'
      GROUP BY pe.track_id
    ),
    core_taste AS (
      SELECT pe.track_id, count(*)::bigint AS calma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id HAVING count(*) >= 8
    ),
    eskiden_sevilen AS (
      SELECT pe.track_id, count(*)::bigint AS calma
      FROM play_events pe
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
      HAVING count(*) >= 5 AND max(pe.played_at) < now() - interval '90 days'
    ),
    kontrollu_kesif AS (
      SELECT t.artists[1] AS sanatci
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
        AND array_length(t.artists, 1) > 0
      GROUP BY t.artists[1]
      HAVING min(pe.played_at) >= now() - interval '60 days'
    ),
    havuz AS (
      SELECT r.track_id, 3.0 AS agirlik, r.calma FROM recent_30gun r
      UNION ALL SELECT c.track_id, 2.0, c.calma FROM core_taste c
      UNION ALL SELECT e.track_id, 1.2, e.calma FROM eskiden_sevilen e
      UNION ALL
      SELECT pe.track_id, 0.8, count(*)::bigint
      FROM play_events pe JOIN tracks t ON t.id = pe.track_id
      JOIN kontrollu_kesif kk ON kk.sanatci = t.artists[1]
      WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
        AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
      GROUP BY pe.track_id
    ),
    birlesik AS (
      SELECT h.track_id, sum(h.agirlik * ln(1 + h.calma)) AS toplam_skor
      FROM havuz h GROUP BY h.track_id
    ),
    puanli AS (
      SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id,
        b.toplam_skor * public.mood_artist_penalty_carpan(v_ads.cikarma_sayisi) AS toplam_skor,
        row_number() OVER (PARTITION BY t.artists[1] ORDER BY b.toplam_skor DESC) AS artist_rn
      FROM birlesik b
      JOIN tracks t ON t.id = b.track_id
      LEFT JOIN v_ads ON v_ads.sanatci = t.artists[1]
      WHERE NOT (t.id = ANY(v_gizli))
    )
    SELECT p.id, p.title, p.sanatci, p.album, p.image_url, 0::bigint,
           round(p.toplam_skor::numeric, 2), p.spotify_id
    FROM puanli p
    WHERE p.artist_rn <= 3
    ORDER BY p.toplam_skor DESC
    LIMIT GREATEST(p_limit, 1);
    RETURN;
  END IF;

  -- ── Genel dal (saat/tür + enrichment) ───────────────────────────────────
  RETURN QUERY
  WITH v_ads AS (
    SELECT t.artists[1] AS sanatci, count(*)::int AS cikarma_sayisi
    FROM public.mood_workspace w
    JOIN public.tracks t ON t.id = ANY(w.hidden_track_ids)
    WHERE w.user_id = p_user_id AND w.mood_key = p_mood_key
      AND array_length(t.artists, 1) > 0
    GROUP BY t.artists[1]
  ),
  mood_plays AS (
    SELECT pe.track_id,
      COUNT(*) FILTER (WHERE
        CASE WHEN v_wrap
          THEN extract(hour from pe.played_at at time zone 'Europe/Istanbul') >= v_saat_min
            OR extract(hour from pe.played_at at time zone 'Europe/Istanbul') <= v_saat_max
          ELSE extract(hour from pe.played_at at time zone 'Europe/Istanbul') BETWEEN v_saat_min AND v_saat_max
        END
      )::bigint AS mood_calma,
      avg(CASE WHEN pe.ms_played > 0 THEN least(pe.ms_played::numeric/nullif(t.duration_ms,0),1.0) ELSE 0.7 END) AS tamamlanma
    FROM play_events pe JOIN tracks t ON t.id = pe.track_id
    WHERE pe.user_id = p_user_id AND pe.incognito_mode = false
      AND pe.skipped IS DISTINCT FROM true AND pe.ms_played >= 30000
    GROUP BY pe.track_id
  ),
  -- Enrichment tek seferde: parçanın kendi etiketi yoksa sanatçınınki.
  zengin AS (
    SELECT mp.track_id,
      coalesce(pe.energy_character, ae.energy_character) AS enerji,
      public.mood_kanonik_etiketler(
        coalesce(pe.moods, ae.moods, '{}') || coalesce(pe.vibe, ae.vibe, '{}')) AS kanonik,
      coalesce(pe.language, ae.language) AS dil,
      coalesce(pe.confidence_score, ae.confidence_score) AS guven,
      (pe.item_id IS NOT NULL OR ae.item_id IS NOT NULL) AS var
    FROM mood_plays mp
    JOIN tracks t ON t.id = mp.track_id
    LEFT JOIN public.catalog_ai_enrichment pe
      ON pe.item_type = 'track' AND pe.item_id = public.catalog_item_id('track', t.spotify_id)
    LEFT JOIN public.catalog_ai_enrichment ae
      ON ae.item_type = 'artist' AND array_length(t.artists, 1) > 0
     AND ae.item_id = public.catalog_item_id('artist', t.artists[1])
  ),
  puanli AS (
    SELECT t.id, t.title, t.artists[1] AS sanatci, t.album, t.image_url, t.spotify_id, mp.mood_calma,
      round((
        ln(1 + mp.mood_calma)
        -- (1) Tür sinyali — eskisi gibi, ama artık tek kapı değil.
        * (CASE
             WHEN v_sad THEN 0.4 + 1.6 * coalesce(
               (SELECT max(public.genre_mood_weight(g, 'sad')) FROM unnest(t.genres) AS g), 0)
             WHEN v_love THEN 0.4 + 1.6 * coalesce(
               (SELECT max(public.genre_mood_weight(g, 'love')) FROM unnest(t.genres) AS g), 0)
             WHEN t.genres && v_genres THEN 2.0
             ELSE 0.8
           END)
        * (CASE WHEN v_min_sure > 0 AND t.duration_ms >= v_min_sure THEN 1.4 ELSE 1.0 END)
        * (CASE WHEN v_no_limit THEN 1.0 + least(mp.mood_calma::numeric / 10.0, 1.0) ELSE 1.0 END)
        * coalesce(mp.tamamlanma, 0.7)
        * public.mood_artist_penalty_carpan(v_ads.cikarma_sayisi)
        -- (2) 🔴 ENERJİ UYUMU — ölçülen en güçlü sinyal (bkz. başlık tablosu).
        * (CASE
             WHEN z.enerji IS NULL THEN 1.0
             WHEN z.enerji = ANY(v_tanim.energy_ideal) THEN 1.35
             ELSE 1.0
           END)
        -- (3) Kanonik etiket uyumu: pozitif ödül, negatif ceza (taban 0.25).
        * (1.0 + 0.18 * least(coalesce(
            array_length(ARRAY(SELECT unnest(z.kanonik) INTERSECT SELECT unnest(v_tanim.pozitif_tags)), 1), 0), 3))
        * greatest(0.25, 1.0 - 0.28 * least(coalesce(
            array_length(ARRAY(SELECT unnest(z.kanonik) INTERSECT SELECT unnest(v_tanim.negatif_tags)), 1), 0), 3))
        -- (4) Metaverisi olmayan parça geri çekilir (ölçüm: %68,5 vs %50,3).
        * (CASE WHEN coalesce(z.var, false) THEN 1.0 ELSE 0.6 END)
        -- (5) Modelin kendi güveni düşükse etiketlere az yaslan.
        * (CASE WHEN z.guven IS NOT NULL AND z.guven < 0.5 THEN 0.85 ELSE 1.0 END)
        -- (6) Enstrümantal tercihi (locked_in) — Türkçe-karakter hack'inin yerine.
        * (CASE
             WHEN v_tanim.enstrumantal = 'none' THEN 1.0
             WHEN z.dil IS NULL THEN 1.0
             WHEN lower(z.dil) LIKE 'instrumental%' THEN 1.5
             ELSE 0.55
           END)
      )::numeric, 2) AS score,
      row_number() OVER (PARTITION BY t.artists[1] ORDER BY mp.mood_calma DESC) AS artist_rn
    FROM mood_plays mp
    JOIN tracks t ON t.id = mp.track_id
    LEFT JOIN zengin z ON z.track_id = mp.track_id
    LEFT JOIN v_ads ON v_ads.sanatci = t.artists[1]
    WHERE mp.mood_calma > 0
      -- Hard: kullanıcının çıkardığı parça asla dönmez.
      AND NOT (t.id = ANY(v_gizli))
      -- Hard: enerji BİLİNİYORSA ve bandın dışındaysa eler. Bilinmiyorsa eleme
      -- YOK — eksik metaveri yüzünden iyi parça kaybetmeyelim (yalnız (4) ile
      -- geri çekilir).
      AND (NOT v_enerji_kisit OR z.enerji IS NULL OR z.enerji = ANY(v_tanim.energy_allow))
      -- Kapı: ya tür sepeti tutuyor, YA DA enrichment bu mood'un pozitif
      -- eksenlerinden en az birini söylüyor. İkincisi olmadan gece_217 gibi
      -- dar sepetli mood'lar hedefin ALTINDA havuzla kalıyordu (ölçüldü: 33).
      AND (
        (v_sad AND EXISTS (SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'sad') > 0))
        OR (v_love AND EXISTS (SELECT 1 FROM unnest(t.genres) AS g WHERE public.genre_mood_weight(g, 'love') > 0))
        OR (NOT v_sad AND NOT v_love AND t.genres && v_genres)
        OR (z.kanonik && v_tanim.pozitif_tags)
      )
  )
  SELECT p.id, p.title, p.sanatci, p.album, p.image_url, p.mood_calma, p.score, p.spotify_id
  FROM puanli p
  WHERE p.artist_rn <= 3
  ORDER BY p.score DESC
  LIMIT GREATEST(p_limit, 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.mood_playlist(uuid, text, integer) TO authenticated, service_role;

COMMENT ON FUNCTION public.mood_playlist(uuid, text, integer) IS
  '0325 — Enrichment (enerji + kanonik mood/vibe etiketleri + dil) skora ve '
  'hard filtreye girdi. (tür||sanatçı) blacklist''i kaldırıldı: çıkarılan PARÇA '
  'hard dışlanır, SANATÇI yalnız kademeli ceza yer. Sanatçı başına tavan 2→3.';

-- ═══════════════════════════════════════════════════════════════════
-- NÖBETÇİ — üç şey ÖLÇÜLEREK doğrulanır, iddia edilmez:
--   1. 12 tanımın hepsi yazıldı mı?
--   2. Kanonik indirgeme gerçekten eşleşiyor mu?
--   3. Çıkarılan parçalar havuzdan ÇIKTI mı ve havuz hedefin ALTINA düşmedi mi?
-- ═══════════════════════════════════════════════════════════════════
DO $$
DECLARE
  v_user uuid;
  v_key text;
  v_keys text[] := ARRAY['quiet_side','full_throttle','locked_in','no_limit','closer',
    'miles_away','gece_217','your_day','first_light','daylight','dusk','nocturne'];
  v_n int;
  v_gizli_sizinti int;
  v_kucuk text[] := '{}';
BEGIN
  SELECT count(*) INTO v_n FROM public.mood_definitions;
  IF v_n <> 12 THEN
    RAISE EXCEPTION '0325 KIRIK: mood_definitions % satir (12 bekleniyordu)', v_n;
  END IF;

  IF public.mood_kanonik_etiketler(ARRAY['Melancholic','WISTFUL','bilinmeyen-etiket'])
     <> ARRAY['melankoli'] THEN
    RAISE EXCEPTION '0325 KIRIK: kanonik indirgeme beklenen sonucu vermedi (%)',
      public.mood_kanonik_etiketler(ARRAY['Melancholic','WISTFUL','bilinmeyen-etiket']);
  END IF;

  SELECT pe.user_id INTO v_user
  FROM play_events pe
  WHERE pe.user_id IN (SELECT * FROM public.recap_real_user_ids())
  GROUP BY pe.user_id ORDER BY count(*) DESC LIMIT 1;

  IF v_user IS NULL THEN
    RAISE NOTICE '0325 nobetci ATLANDI: play_events tasiyan gercek kullanici yok';
    RETURN;
  END IF;

  FOREACH v_key IN ARRAY v_keys LOOP
    SELECT count(*) INTO v_n FROM public.mood_playlist(v_user, v_key, 400);

    SELECT count(*) INTO v_gizli_sizinti
    FROM public.mood_playlist(v_user, v_key, 400) m
    WHERE m.track_id = ANY(
      coalesce((SELECT w.hidden_track_ids FROM public.mood_workspace w
                WHERE w.user_id = v_user AND w.mood_key = v_key), '{}'::uuid[]));

    IF v_gizli_sizinti > 0 THEN
      RAISE EXCEPTION '0325 KIRIK: mood=% cikarilan % parca havuzda geri geldi', v_key, v_gizli_sizinti;
    END IF;

    IF v_n < 50 THEN
      v_kucuk := v_kucuk || format('%s=%s', v_key, v_n);
    END IF;

    RAISE NOTICE '0325 nobetci: mood=% -> % aday', v_key, v_n;
  END LOOP;

  IF array_length(v_kucuk, 1) > 0 THEN
    RAISE NOTICE '0325 UYARI: 50 hedefinin altinda havuzu olan mood(lar): %',
      array_to_string(v_kucuk, ', ');
  END IF;

  RAISE NOTICE '0325 nobetci gecti (test_user=%)', v_user;
END;
$$;
