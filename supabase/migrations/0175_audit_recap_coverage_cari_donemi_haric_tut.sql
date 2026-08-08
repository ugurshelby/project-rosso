-- 0175 — audit_recap_coverage cari dönemi "eksik" saymasın
--
-- SORUN (2026-08-01, Railway log taraması):
-- recap_refresh her gece ÜÇ kullanıcı için birden `error` yazıyordu:
--     recap kapsamı EKSİK user=… beklenen=91 yazılan=90 eksik=['2026']
--
-- Gerçekte eksik bir şey yok. İki taraf çelişiyordu:
--   • recap_runner.is_period_completed() (KATMAN 6 guard, 2026-07-25) cari
--     dönem için recap ÜRETMEZ — 2026 yılı 31 Aralık'ta biter, bugün Ağustos.
--     Bu guard bilinçli: cari dönem üretimi 34 hatalı "yarım dönem" kaydına
--     yol açmıştı.
--   • audit_recap_coverage ise recap_periods_with_data()'yı olduğu gibi
--     "beklenen" sayıyordu — cari dönem filtresi YOKTU.
--
-- Sonuç: nöbetçi, guard'ın bilinçli olarak üretmediği şeyi eksik ilan ediyor;
-- her gece 3 sahte `error` + outcome 'partial'. Gerçek bir kapsam boşluğu
-- olsa bu gürültünün içinde görünmezdi — nöbetçinin değeri tam da burada.
--
-- ÇÖZÜM: audit'i guard ile AYNI kurala bağla — yalnız TAMAMLANMIŞ dönemler
-- beklenir (period_end < bugün). Python tarafındaki kural birebir bu.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION — veri kaybı yok,
-- şema değişmiyor, imza aynı (dönüş tipi ve parametre korunuyor).

create or replace function public.audit_recap_coverage(p_user_id uuid)
returns table(expected_periods bigint, stored_periods bigint, missing_labels text[])
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with expected as (
    select p.period_label
    from public.recap_periods_with_data(p_user_id) p
    -- Yalnız TAMAMLANMIŞ dönem beklenir. Cari ay/yıl (period_end bugün veya
    -- gelecekte) recap_runner.is_period_completed() tarafından bilinçli
    -- atlanır; nöbetçi de aynı kuralı uygular ki sahte alarm üretmesin.
    where p.period_end < current_date
  ),
  stored as (
    select r.period_label from public.recaps r where r.user_id = p_user_id
  )
  select
    (select count(*) from expected),
    (select count(*) from stored),
    coalesce(
      array(select e.period_label from expected e
            left join stored s on s.period_label = e.period_label
            where s.period_label is null),
      '{}'::text[]
    );
end;
$function$;

grant execute on function public.audit_recap_coverage(uuid) to authenticated, service_role;
