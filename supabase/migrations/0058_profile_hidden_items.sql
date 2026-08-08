-- ============================================================
-- 0058 — Profil Top Gizleme (FAZ PROFİL P2)
--
-- Kullanıcı kendi profilindeki Top-5 şarkı/sanatçı listesinden belirli öğeleri
-- gizleyebilir → 6. sıra yukarı kayar. Gizleme KALICI ve HERKESE gizli (başkası
-- da göremez). Ayrı hafif tablo (user_top_strips'ten bağımsız — profil top'u
-- all-time en çok dinlenen; strip'ler decay'li "now/evergreen" farklı kavram).
--
-- Efektin herkese uygulanması: top okuma katmanı (getProfileData/getPublicProfile)
-- bakılan profilin gizli anahtarlarını dışlar. RLS: kullanıcı yalnız KENDİ gizli
-- listesini okur/yazar; efekt ise okuma katmanında bakılan profile göre uygulanır.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.profile_hidden_items (
  user_id    UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  item_type  TEXT NOT NULL CHECK (item_type IN ('track', 'artist')),
  item_key   TEXT NOT NULL,   -- track: track_id (uuid metni); artist: sanatçı adı
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_type, item_key)
);

ALTER TABLE public.profile_hidden_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Kullanici kendi hidden_items gorebilir" ON public.profile_hidden_items;
CREATE POLICY "Kullanici kendi hidden_items gorebilir"
  ON public.profile_hidden_items FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanici kendi hidden_items ekler" ON public.profile_hidden_items;
CREATE POLICY "Kullanici kendi hidden_items ekler"
  ON public.profile_hidden_items FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Kullanici kendi hidden_items siler" ON public.profile_hidden_items;
CREATE POLICY "Kullanici kendi hidden_items siler"
  ON public.profile_hidden_items FOR DELETE USING (auth.uid() = user_id);

-- Başkasının profiline bakarken de gizli öğeleri dışlamak için okuma katmanı
-- bu tabloyu bakılan profilin user_id'siyle sorgular. Herkesin görebilmesi için
-- SECURITY DEFINER yardımcı: bir kullanıcının gizli anahtar listesini döndürür.
CREATE OR REPLACE FUNCTION public.get_hidden_items(p_user_id uuid)
RETURNS TABLE (item_type text, item_key text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT item_type, item_key
  FROM public.profile_hidden_items
  WHERE user_id = p_user_id;
$$;

GRANT EXECUTE ON FUNCTION public.get_hidden_items(uuid) TO authenticated, service_role;
