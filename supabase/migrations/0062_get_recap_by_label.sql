-- 0062: get_recap_by_label — arşivdeki belirli bir dönemin tam recap'i (Story-Deck)
--
-- Story-Deck UI arşivdeki eski dönemleri /recap/[period_label] ile açar; ama
-- yalnız get_latest_* (en son) + list_recaps (özet, payload'sız) vardı. Eski
-- dönem seçilince read.ts en-son'la karşılaştırıp eşleşmezse null dönüyordu (404).
-- Bu RPC period_label ile tam payload'lı recap'i getirir.
--
-- get_latest_monthly_recap ile AYNI desen: SETOF recaps, STABLE SECURITY DEFINER,
-- IDOR guard WHERE koşulunda (kendi recap'in ya da service_role).
-- Salt okuma — veri değiştirmez.

create or replace function public.get_recap_by_label(
  p_user_id uuid,
  p_period_label text
)
returns setof recaps
language sql
stable
security definer
set search_path to 'public'
as $$
  select * from public.recaps
  where user_id = p_user_id
    and period_label = p_period_label
    and (p_user_id = auth.uid() or auth.role() = 'service_role')
  order by generated_at desc
  limit 1;
$$;
