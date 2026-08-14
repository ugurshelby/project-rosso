-- 0280 — `messages_body_check`'i geri alma farkındalıklı yap
--
-- 🔴 0277 CANLIDA KIRIKTI: `mesaji_geri_al` body'yi boşaltmaya çalışınca
--    `messages_body_check` (char_length(body) >= 1) reddediyordu:
--      ERROR 23514: new row for relation "messages" violates check constraint
--    Arayüz "Mesaj geri alınamadı, tekrar dene." gösteriyordu.
--
--    Ölçüldü (2026-08-15): tarayıcıda gerçek mesajla denendi, hata alındı;
--    sonra RPC doğrudan çağrılıp kısıt ihlali görüldü. Migration "success"
--    dönmüştü ama ÇALIŞMIYORDU — fonksiyonun varlığı işlevin çalıştığını
--    kanıtlamaz (ders: "success kanıt değildir").
--
-- Kısıtın kendisi DOĞRU: boş mesaj gönderilememeli. Eksik olan, geri alınmış
-- mesajın istisna olduğunu söylemekti.
--   • deleted_at NULL  → body 1..2000 (eskisiyle birebir aynı kural)
--   • deleted_at DOLU  → body boş olabilir (içerik geri çekildi)

alter table public.messages
  drop constraint if exists messages_body_check;

alter table public.messages
  add constraint messages_body_check check (
    (deleted_at is null and char_length(body) between 1 and 2000)
    or
    (deleted_at is not null and char_length(body) <= 2000)
  );

comment on constraint messages_body_check on public.messages is
  'Boş mesaj gönderilemez; ancak GERİ ALINMIŞ mesajın (deleted_at dolu) body''si '
  'boştur — içerik sunucuda silinir, satır sohbetin akışı için kalır (0277).';
