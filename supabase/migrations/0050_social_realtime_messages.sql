-- ============================================================
-- 0050_social_realtime_messages.sql
-- FAZ SOCIAL S5 — messages tablosunu Supabase Realtime publication'ına ekle.
-- UI (chat-client) yeni mesajları anında görmek için `messages` INSERT dinliyor.
-- RLS zaten katılımcı-filtreli → Realtime yalnız yetkili katılımcıya yayar.
-- conversations'a gerek yok (v1): sohbet listesi sayfa yüklemede tazelenir.
-- ============================================================

ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
