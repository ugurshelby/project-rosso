-- ============================================================
-- 0059 — Kişisel Bilgiler + Prompt + Featured Playlist (FAZ PROFİL P3)
--
-- Rosso müzik-odaklı kalır; hafif kişisel bilgi eklenir. Karar (2026-07-09):
-- konum (şehir/ülke + koordinat), üniversite/meslek, ilgi/hobi (etiket havuzu),
-- burç (birth_date'ten hesaplı), müzik prompt'ları. ALINMAZ: boy/sigara/alkol.
--
-- Gizlilik: city/country/university/occupation/zodiac/age → public view'da.
--   lat/lon (mesafe için) + ham birth_date + gender_pref → ASLA client'a gitmez.
-- ============================================================

-- ── social_profiles yeni kolonlar ──────────────────────────────────────────
ALTER TABLE public.social_profiles
  ADD COLUMN IF NOT EXISTS city                 TEXT,
  ADD COLUMN IF NOT EXISTS country              TEXT,
  ADD COLUMN IF NOT EXISTS lat                  NUMERIC,   -- şehir koordinatı (client'a gitmez)
  ADD COLUMN IF NOT EXISTS lon                  NUMERIC,
  ADD COLUMN IF NOT EXISTS university           TEXT,
  ADD COLUMN IF NOT EXISTS occupation           TEXT,
  ADD COLUMN IF NOT EXISTS featured_playlist_id UUID;      -- tam-ayna: başkası da görebilsin

-- ── İlgi alanları (çoktan-çoğa, hazır havuzdan) ────────────────────────────
CREATE TABLE IF NOT EXISTS public.profile_interests (
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  interest_key TEXT NOT NULL,
  PRIMARY KEY (user_id, interest_key)
);
ALTER TABLE public.profile_interests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Herkes profile_interests okur" ON public.profile_interests;
CREATE POLICY "Herkes profile_interests okur"
  ON public.profile_interests FOR SELECT USING (true);

DROP POLICY IF EXISTS "Kullanici kendi interests yazar" ON public.profile_interests;
CREATE POLICY "Kullanici kendi interests yazar"
  ON public.profile_interests FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── Müzik-odaklı profil prompt'ları ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profile_prompts (
  user_id    UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  prompt_key TEXT NOT NULL,
  answer     TEXT NOT NULL CHECK (char_length(answer) <= 200),
  position   INT NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, prompt_key)
);
ALTER TABLE public.profile_prompts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Herkes profile_prompts okur" ON public.profile_prompts;
CREATE POLICY "Herkes profile_prompts okur"
  ON public.profile_prompts FOR SELECT USING (true);

DROP POLICY IF EXISTS "Kullanici kendi prompts yazar" ON public.profile_prompts;
CREATE POLICY "Kullanici kendi prompts yazar"
  ON public.profile_prompts FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── Burç hesabı (ay+gün → 12 burç, deterministik, İngilizce anahtar) ────────
CREATE OR REPLACE FUNCTION public.zodiac_sign(p_birth date)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_birth IS NULL THEN NULL
    ELSE (
      WITH md AS (SELECT extract(month FROM p_birth)::int AS m, extract(day FROM p_birth)::int AS d)
      SELECT CASE
        WHEN (m=3 AND d>=21) OR (m=4 AND d<=19) THEN 'aries'
        WHEN (m=4 AND d>=20) OR (m=5 AND d<=20) THEN 'taurus'
        WHEN (m=5 AND d>=21) OR (m=6 AND d<=20) THEN 'gemini'
        WHEN (m=6 AND d>=21) OR (m=7 AND d<=22) THEN 'cancer'
        WHEN (m=7 AND d>=23) OR (m=8 AND d<=22) THEN 'leo'
        WHEN (m=8 AND d>=23) OR (m=9 AND d<=22) THEN 'virgo'
        WHEN (m=9 AND d>=23) OR (m=10 AND d<=22) THEN 'libra'
        WHEN (m=10 AND d>=23) OR (m=11 AND d<=21) THEN 'scorpio'
        WHEN (m=11 AND d>=22) OR (m=12 AND d<=21) THEN 'sagittarius'
        WHEN (m=12 AND d>=22) OR (m=1 AND d<=19) THEN 'capricorn'
        WHEN (m=1 AND d>=20) OR (m=2 AND d<=18) THEN 'aquarius'
        ELSE 'pisces'
      END FROM md
    )
  END;
$$;

-- ── social_profiles_public view: KB alanları eklendi (lat/lon HARİÇ) ────────
-- Kolon sırası değiştiği için REPLACE değil DROP+CREATE (CREATE OR REPLACE
-- kolon adı/sırası değiştiremez). security_invoker=false KORUNUR (kritik).
DROP VIEW IF EXISTS public.social_profiles_public;
CREATE VIEW public.social_profiles_public
WITH (security_invoker = false) AS
SELECT
  sp.user_id,
  sp.username,
  sp.display_name,
  sp.bio,
  sp.gender,
  date_part('year', age(sp.birth_date::timestamptz))::int AS age,
  public.zodiac_sign(sp.birth_date) AS zodiac,
  sp.city,
  sp.country,
  sp.university,
  sp.occupation,
  sp.featured_playlist_id,
  sp.is_discoverable,
  sp.created_at
FROM public.social_profiles sp
WHERE NOT public.are_blocked(auth.uid(), sp.user_id);

-- ── Mesafe (Haversine, km) — iki kullanıcı arası. lat/lon client'a gitmez;
--    yalnız bu SECURITY DEFINER RPC hesaplı mesafeyi döndürür. ──────────────
CREATE OR REPLACE FUNCTION public.distance_between_users(p_a uuid, p_b uuid)
RETURNS numeric
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  WITH a AS (SELECT lat, lon FROM public.social_profiles WHERE user_id = p_a),
       b AS (SELECT lat, lon FROM public.social_profiles WHERE user_id = p_b)
  SELECT CASE
    WHEN a.lat IS NULL OR a.lon IS NULL OR b.lat IS NULL OR b.lon IS NULL THEN NULL
    ELSE round(
      6371 * 2 * asin(sqrt(
        power(sin(radians(b.lat - a.lat) / 2), 2) +
        cos(radians(a.lat)) * cos(radians(b.lat)) *
        power(sin(radians(b.lon - a.lon) / 2), 2)
      ))
    )
  END
  FROM a, b;
$$;

GRANT EXECUTE ON FUNCTION public.distance_between_users(uuid, uuid) TO authenticated, service_role;
