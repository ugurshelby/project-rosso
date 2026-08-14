-- 0277 — Mesaj silme / gönderimi geri alma (Instagram deseni)
--
-- Efendim'in kararı (2026-08-14, kullanıcı testi Ş-27):
--   "Gönderilen mesaja web, mobil ve tablette basılı tutunca, desktop'ta da
--    sağ tıklayınca 'mesajı sil / gönderimi geri al' çıkmalı."
--
-- 🔴 TASARIM KARARI: SERT SİLME DEĞİL, İZ BIRAKAN SİLME (`deleted_at`).
--    Instagram/WhatsApp deseni: mesaj kaybolmaz, yerinde "Bu mesaj silindi"
--    kalır. Gerekçe: sohbet iki kişinin ORTAK kaydı. Satırı tamamen silmek
--    karşı tarafın okuduğu akışı geçmişe dönük değiştirir — cevap verdiği
--    mesaj yok olur, konuşma anlamsızlaşır. `deleted_at` ile gönderen
--    içeriği geri çeker ama akışın bütünlüğü korunur.
--
-- 🔴 GÜVENLİK: `body` sunucuda BOŞALTILIR (RPC), yalnız damga bırakılmaz.
--    Sadece istemcide gizlemek yetmez — RLS `mg_select` sohbetin iki tarafına
--    da tüm satırı veriyor; metni tabloda bırakmak "sildim" sözünü yalan yapardı.

alter table public.messages
  add column if not exists deleted_at timestamptz;

comment on column public.messages.deleted_at is
  'Gönderen mesajı geri aldıysa zaman damgası. Dolu ise `body` boşaltılmıştır; '
  'istemci "Bu mesaj silindi" gösterir (satır SİLİNMEZ — sohbetin akışı korunur).';

-- Silinmiş mesajlar liste sorgularında sık taranıyor (son mesaj önizlemesi).
create index if not exists messages_conversation_deleted_idx
  on public.messages (conversation_id, created_at desc)
  where deleted_at is null;

/**
 * Mesajı geri al.
 *
 * ⚠ Neden RPC: doğrudan UPDATE politikası vermek, göndereni kendi mesajının
 * `body`'sini İSTEDİĞİ GİBİ değiştirebilir hâle getirirdi (gönderdikten sonra
 * içeriği sessizce değiştirmek = karşı tarafı yanıltma yüzeyi). RPC yalnız
 * TEK işlemi yapar: içeriği boşalt + damgayı bas.
 *
 * Yetki: yalnız mesajın SAHİBİ (`sender_id = auth.uid()`).
 */
create or replace function public.mesaji_geri_al(p_message_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_ok boolean := false;
begin
  if v_uid is null then
    raise exception 'yetkisiz' using errcode = '42501';
  end if;

  update public.messages
     set body = '',
         deleted_at = now()
   where id = p_message_id
     and sender_id = v_uid       -- yalnız kendi mesajın
     and deleted_at is null      -- iki kez silme yok (idempotent)
  returning true into v_ok;

  return coalesce(v_ok, false);
end;
$$;

-- Yetki deseni (kural-veritabani-islemleri.md): önce hepsini al, sonra tek tek ver.
revoke all on function public.mesaji_geri_al(uuid) from public, anon;
grant execute on function public.mesaji_geri_al(uuid) to authenticated;

comment on function public.mesaji_geri_al(uuid) is
  'Mesajı geri alır: body boşaltılır + deleted_at damgalanır. Yalnız gönderen '
  'kendi mesajını geri alabilir. Satır silinmez — karşı tarafta "Bu mesaj silindi" kalır.';
