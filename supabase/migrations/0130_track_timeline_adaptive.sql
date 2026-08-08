-- ── Track dinleme-ritmi: ADAPTİF zaman kovaları (KATMAN 5, bug planı 06) ──
--
-- Sorun (bug raporu): get_track_timeline (0068) HER ZAMAN aylık kova
-- (date_trunc('month')) kullanıyordu → iki kusur:
--   1. Yeni keşfedilen şarkı tek aya düşüyor → frontend `points.length < 2`
--      ile grafiği HİÇ çizmiyor ("yeni keşifler gizleniyor").
--   2. Uzun geçmişte (yıllar) çok fazla ince bar; kısa geçmişte tek bar —
--      sabit ölçek her iki uçta da kötü.
--
-- Çözüm: verinin ilk↔son çalma aralığına göre kova genişliği seç:
--   < 14 gün      → günlük     (day)
--   14 gün–3 ay   → haftalık   (week)
--   3 ay–2 yıl    → aylık      (month)
--   > 2 yıl       → çeyrek-yıl (quarter)
-- Dönüşe `bucket_type` eklenir (frontend eksen etiketini ona göre biçimler).
--
-- Geriye uyum: dönüş sütun adları month/plays KORUNDU (frontend map'i bozulmaz),
-- yalnız `bucket_type` eklendi. `month` artık "kova başlangıç tarihi" anlamında.

-- Dönüş tipi değişti (bucket_type eklendi) → CREATE OR REPLACE yetmez, DROP şart.
drop function if exists public.get_track_timeline(uuid, uuid);

create or replace function public.get_track_timeline(
  p_user_id  uuid,
  p_track_id uuid
)
returns table (
  month       date,
  plays       bigint,
  bucket_type text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_min timestamptz;
  v_max timestamptz;
  v_span interval;
  v_trunc text;
begin
  -- IDOR guard: yalnız kendi verisi ya da service_role.
  if not (p_user_id = auth.uid() or auth.role() = 'service_role') then
    return;
  end if;

  select min(pe.played_at), max(pe.played_at)
    into v_min, v_max
  from public.play_events pe
  where pe.user_id = p_user_id
    and pe.track_id = p_track_id;

  if v_min is null then
    return; -- hiç çalma yok
  end if;

  v_span := v_max - v_min;

  -- Kova genişliğini aralığa göre seç.
  if v_span < interval '14 days' then
    v_trunc := 'day';
  elsif v_span < interval '3 months' then
    v_trunc := 'week';
  elsif v_span < interval '2 years' then
    v_trunc := 'month';
  else
    v_trunc := 'quarter';
  end if;

  return query
    select
      date_trunc(v_trunc, pe.played_at)::date as month,
      count(*)                                as plays,
      v_trunc                                 as bucket_type
    from public.play_events pe
    where pe.user_id = p_user_id
      and pe.track_id = p_track_id
    group by 1
    order by 1;
end;
$$;

-- 0107-0109 sonrası yeni fonksiyon PUBLIC/anon almaz; yalnız açık grant yeter.
grant execute on function public.get_track_timeline(uuid, uuid) to authenticated, service_role;
