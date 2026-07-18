-- ============================================================
-- 0112 — RLS performans: çıplak auth.uid() → (select auth.uid()) sarmalama
-- (bekleyen-isler madde 7 / RLS #10 — "düşük risk, yüksek etki")
--
-- Supabase resmi önerisi: alt-sorguya sarılan auth.uid() sorgu başına BİR KEZ
-- (InitPlan) değerlendirilir; çıplak hâli her SATIR için yeniden çağrılır —
-- 124k satırlık play_events taramasında 124k gereksiz fonksiyon çağrısı demek.
--
-- Ölçüm (2026-07-18 gece oturumu): public şemada 92 policy'nin 77'si çıplak
-- kullanıyordu. Bu DO bloğu hepsini yerinde ALTER POLICY ile dönüştürür;
-- ifade ANLAMI birebir aynıdır (stable fonksiyonun skaler alt-sorgusu).
-- Sonuç doğrulandı: still_bare=0, wrapped=77; örnek çıktı:
--   (( SELECT auth.uid() AS uid) = user_id)
--
-- Çifte-sarma koruması: Postgres'in normalize ettiği "( SELECT auth.uid() AS uid)"
-- kalıbı önce yer tutucuya alınır, çıplaklar sarılır, yer tutucu geri konur —
-- migration tekrar çalışsa bile idempotent.
-- ============================================================
DO $$
DECLARE
  pol record;
  new_qual text;
  new_check text;
  cmd text;
  converted int := 0;
BEGIN
  FOR pol IN
    SELECT * FROM pg_policies
    WHERE schemaname = 'public'
      AND (coalesce(qual,'') LIKE '%auth.uid()%' OR coalesce(with_check,'') LIKE '%auth.uid()%')
  LOOP
    new_qual := pol.qual;
    IF new_qual IS NOT NULL THEN
      new_qual := replace(new_qual, '( SELECT auth.uid() AS uid)', '__WRAPPED_UID__');
      new_qual := replace(new_qual, 'auth.uid()', '(select auth.uid())');
      new_qual := replace(new_qual, '__WRAPPED_UID__', '( SELECT auth.uid() AS uid)');
    END IF;

    new_check := pol.with_check;
    IF new_check IS NOT NULL THEN
      new_check := replace(new_check, '( SELECT auth.uid() AS uid)', '__WRAPPED_UID__');
      new_check := replace(new_check, 'auth.uid()', '(select auth.uid())');
      new_check := replace(new_check, '__WRAPPED_UID__', '( SELECT auth.uid() AS uid)');
    END IF;

    IF new_qual IS NOT DISTINCT FROM pol.qual AND new_check IS NOT DISTINCT FROM pol.with_check THEN
      CONTINUE;
    END IF;

    cmd := format('ALTER POLICY %I ON public.%I', pol.policyname, pol.tablename);
    IF new_qual IS NOT NULL THEN
      cmd := cmd || format(' USING (%s)', new_qual);
    END IF;
    IF new_check IS NOT NULL THEN
      cmd := cmd || format(' WITH CHECK (%s)', new_check);
    END IF;
    EXECUTE cmd;
    converted := converted + 1;
  END LOOP;

  RAISE NOTICE 'RLS sarmalama: % policy dönüştürüldü', converted;
END $$;
