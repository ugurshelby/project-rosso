-- Aşama D / D1 — Güvenli, geri alınabilir kullanıcı silme.
--
-- Önce: admin DELETE → auth.admin.deleteUser() → auth.users CASCADE →
-- play_events/playlists/taste/mesajlar hepsi anında ve geri dönüşsüz gidiyordu.
-- Tek yanlış tık, canlıdaki organik kullanıcının (124.734 dinleme olayı) verisini
-- yok edebilirdi.
--
-- Sonra: iki aşamalı. Önce işaretle (veri durur, 30 gün geri alınabilir),
-- sonra elle onayla ve kalıcı sil.

alter table social_profiles
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by text,
  add column if not exists deleted_reason text;

comment on column social_profiles.deleted_at is
  'Soft-delete işareti. NULL = aktif. Dolu = silinmiş sayılır; 30 gün sonra kalıcı silmeye uygun.';
comment on column social_profiles.deleted_by is
  'Silme işlemini yapan admin e-postası (iz kaydı).';

-- Silinmiş kullanıcı keşfedilebilir olamaz: sosyal yüzeye sızmayı DB katmanında kes.
-- Uygulama katmanı unutsa bile burası tutar.
create or replace function enforce_deleted_not_discoverable()
returns trigger
language plpgsql
as $$
begin
  if new.deleted_at is not null then
    new.is_discoverable := false;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_deleted_not_discoverable on social_profiles;
create trigger trg_deleted_not_discoverable
  before insert or update on social_profiles
  for each row
  execute function enforce_deleted_not_discoverable();

-- Aktif kullanıcı sorguları hep "deleted_at is null" filtreleyecek — kısmi indeks.
create index if not exists social_profiles_active_idx
  on social_profiles (user_id)
  where deleted_at is null;

-- Kalıcı silmeye uygun olanları bulmak için.
create index if not exists social_profiles_deleted_at_idx
  on social_profiles (deleted_at)
  where deleted_at is not null;
