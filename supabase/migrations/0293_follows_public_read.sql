-- 0293_follows_public_read.sql
-- FAZ SOCIAL RESTORASYONU: Takipçi/Takip listelerinin başkaları tarafından okunabilmesi.
-- Eski RLS (auth.uid() IN (follower_id, followee_id)) profil sayfasında başkasının listesine
-- tıklandığında boş dönmesine sebep oluyordu.

DROP POLICY IF EXISTS fl_select ON public.follows;
CREATE POLICY fl_select ON public.follows
  FOR SELECT TO authenticated USING (true);
