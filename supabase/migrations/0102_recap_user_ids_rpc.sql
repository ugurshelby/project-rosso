-- recap_refresh kullanıcı seçimi düzeltmesi (2026-07-17).
--
-- Kök neden: worker `play_events.select("user_id").limit(100000)` çağırıyordu
-- ama Supabase REST ~1000 satırda kırpar → 253k satırlık tabloda yalnız en eski
-- kullanıcılar görünüyordu; Ferzan (2. organik kullanıcı) recap üretiminden
-- SESSİZCE atlanıyordu. Tekil kullanıcı listesi DB tarafında üretilir.

create or replace function recap_user_ids()
returns setof uuid
language sql
stable
as $$
  select distinct user_id from play_events where user_id is not null;
$$;

-- Yalnız worker (service_role) çağırır; anon/authenticated'a açık değil.
revoke all on function recap_user_ids() from public;
revoke all on function recap_user_ids() from anon;
revoke all on function recap_user_ids() from authenticated;
grant execute on function recap_user_ids() to service_role;
