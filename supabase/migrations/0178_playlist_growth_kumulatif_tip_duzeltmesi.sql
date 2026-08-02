-- ============================================================================
-- 0178 — forward-fix: playlist_growth_series kümülatif sütunu tip uyuşmazlığı
-- ============================================================================
-- 0177'de `sum(n) over (...)` NUMERIC döndürür ama imza BIGINT bekliyordu →
-- "structure of query does not match function result type".
--
-- ⚠ Canlı ilk çağrıda yakalandı — §4.4'ün tam örneği: "başarılı döndü"
-- migration'ın DOĞRU olduğunu kanıtlamaz, yalnız SÖZDİZİMİNİN geçtiğini.
-- Dönüş tipi uyuşmazlığı ancak fonksiyon KOŞULUNCA patlar.
--
-- §4.4 gereği 0177 düzenlenmedi; forward-fix ile çözüldü.

create or replace function public.playlist_growth_series(
  p_user_id uuid,
  p_playlist_uri text default null
)
returns table(
  month date,
  added_count bigint,
  cumulative_count bigint
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with monthly as (
    select date_trunc('month', pte.added_at)::date as m,
           count(*) as n
    from public.playlist_track_events pte
    where pte.user_id = p_user_id
      and pte.added_at is not null
      and (p_playlist_uri is null or pte.playlist_uri = p_playlist_uri)
    group by 1
  )
  select m,
         n,
         (sum(n) over (order by m rows between unbounded preceding and current row))::bigint
  from monthly
  order by m;
end;
$$;

grant execute on function public.playlist_growth_series(uuid, text) to authenticated, service_role;
