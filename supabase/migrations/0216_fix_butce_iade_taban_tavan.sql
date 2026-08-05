-- 0216 — DÜZELTME: bütçe iadesi `used`'i eksiye düşürüyordu
--
-- 0215 uygulandıktan HEMEN SONRA canlı sınamada yakalandı (append-only kural:
-- 0215 düzenlenmez, forward-fix yazılır):
--
--   budget_check_and_consume('spotify:search', -99)
--     → used = -99, remaining = 299   ⚠ bütçe 200 iken 299 hak görünüyor
--
-- NEDEN ÖNEMLİ: `refund()` (api_gate.py) istek atılmadığında bütçeyi geri
-- verir. Çift iade ya da hatalı çağrı `used`'i eksiye düşürürse sayaç
-- GERÇEĞİN ALTINDA kalır → gün içinde bütçeden fazla istek atarız → ölçülen
-- 23,86 saatlik ceza. Sessiz ve pahalı bir hata sınıfı.
--
-- DÜZELTME: `used` her zaman [0, budget] aralığında tutulur.
--   · taban 0    — iade sayacı eksiye düşüremez
--   · tavan yok  — 429 sonrası `record_429` bilinçli olarak tavana çeker
--     (p_count=10000), o yüzden ÜST sınır uygulanmaz; yalnız ALT sınır.
--
-- Ayrıca `remaining` artık `used` tabanlıdır ve asla `budget`'i aşmaz.

create or replace function public.budget_check_and_consume(
  p_scope text,
  p_count integer default 1
)
returns table (allowed boolean, remaining integer, used integer, budget integer)
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_row      public.api_budgets%rowtype;
  v_new_used integer;
begin
  if auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  select * into v_row from public.api_budgets where scope = p_scope for update;

  if not found then
    -- Tanımsız scope: sessizce izin VERME (bilinmeyen uç = açık kapı).
    return query select false, 0, 0, 0;
    return;
  end if;

  -- Pencere dolduysa sayacı sıfırla.
  if now() >= v_row.window_start + make_interval(secs => v_row.window_seconds) then
    v_row.used := 0;
    v_row.window_start := now();
  end if;

  -- ── İADE (negatif count) ──
  -- Ayrı ele alınır: iade bütçe kontrolüne TABİ DEĞİL (zaten harcanmış hakkı
  -- geri veriyor) ama tabanı 0'ın altına indiremez.
  if p_count < 0 then
    v_new_used := greatest(v_row.used + p_count, 0);
    update public.api_budgets
       set used = v_new_used, window_start = v_row.window_start, updated_at = now()
     where scope = p_scope;
    return query
      select true,
             greatest(v_row.budget - v_new_used, 0),
             v_new_used,
             v_row.budget;
    return;
  end if;

  -- ── TÜKETİM (pozitif count) ──
  if v_row.used + p_count > v_row.budget then
    update public.api_budgets
       set window_start = v_row.window_start, used = v_row.used, updated_at = now()
     where scope = p_scope;
    return query select false, greatest(v_row.budget - v_row.used, 0), v_row.used, v_row.budget;
    return;
  end if;

  v_new_used := v_row.used + p_count;
  update public.api_budgets
     set used = v_new_used, window_start = v_row.window_start, updated_at = now()
   where scope = p_scope;

  return query
    select true,
           greatest(v_row.budget - v_new_used, 0),
           v_new_used,
           v_row.budget;
end;
$function$;

grant execute on function public.budget_check_and_consume(text, integer) to service_role;

-- Sınamada bozulan satırı onar (used = -99 kalmıştı).
update public.api_budgets set used = greatest(used, 0) where used < 0;
