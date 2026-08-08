-- ============================================================
-- 0123 — recap_dominant_genre (FAZ R1, 2026-07-20)
--
-- Kart 2 (Manifesto Poster) dördüncü satırı için: dönemin baskın türü
-- ("ROCK DOMINANCE"). Mevcut fonksiyonlar bunu vermiyordu —
-- `user_genre_primary_counts` tarih aralığı almıyor, tüm zamanı kapsıyor.
--
-- ⚠ Bu fonksiyon YALNIZ recap'e ait değil gibi görünse de öyle: dönem-bazlı
-- baskın tür başka hiçbir yüzeyde kullanılmıyor. 0117 notundaki "ad yanlış
-- modül algısı yaratıyor" tuzağına düşmemek için adı `recap_` ile başlıyor
-- ve gerçekten recap'e ait (dönem parametreli).
-- ============================================================

create or replace function public.recap_dominant_genre(
  p_user_id uuid,
  p_from timestamptz default null,
  p_to timestamptz default null
)
returns table(genre_name text, play_count bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  select g::text, count(*)::bigint
  from play_events pe
  join tracks t on t.id = pe.track_id
  cross join lateral unnest(t.genres) as g
  where pe.user_id = p_user_id
    and pe.incognito_mode = false
    and (p_from is null or pe.played_at >= p_from)
    and (p_to   is null or pe.played_at <= p_to)
  group by g
  order by 2 desc
  limit 1;
end;
$$;

grant execute on function public.recap_dominant_genre(uuid, timestamptz, timestamptz)
  to authenticated, service_role;
