-- FAZ GÜVENLİK — `anon` RPC açığı kapatıldı (2026-07-12)
--
-- ── SÖMÜRÜ KANITLANDI (canlı, tahmin değil) ──
-- Supabase güvenlik denetimi 31 SECURITY DEFINER fonksiyonunun `anon` (kimliksiz)
-- role'e AÇIK olduğunu bildirdi. Doğruladım — ve 3'ünde HİÇ İÇ GUARD YOKTU:
--
--   set local role anon;
--   select distance_between_users('dde78cac…'::uuid, '08850f96…'::uuid);  →  0
--   select are_blocked('dde78cac…'::uuid, '08850f96…'::uuid);             →  false
--
-- Yani **kimliksiz bir istemci**, iki gerçek kullanıcının **mesafesini** ve
-- **engelleme durumunu** öğrenebiliyordu. 12 profilin 12'sinde konum verisi var.
-- Bu bir sızıntıydı.
--
-- Kalan 28 fonksiyonda iç guard (`auth.uid()`) VARDI — sömürülemiyorlardı. Ama
-- `anon`'a açık kalmalarının hiçbir sebebi yok: bunların tamamı kullanıcının
-- KENDİ verisiyle çalışır ve uygulama her zaman oturumlu istemciyle çağırır.
-- **Derinlemesine savunma**: kapı önce grant düzeyinde kapanır, guard ikinci hat olur.
--
-- ── Neden `authenticated` KALIYOR ──
-- Sayfalar bu RPC'leri kullanıcı oturumuyla (`createClient()`) çağırır. `authenticated`
-- revoke edilirse uygulama kırılır. Yalnız `anon` (ve `public`) kaldırılıyor.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1) İç guard'ı OLMAYAN 3 fonksiyona guard ekle (savunmanın ikinci hattı)
-- ─────────────────────────────────────────────────────────────────────────────

-- distance_between_users: yalnız İKİ TARAFTAN BİRİ olan çağırabilir.
-- (Uygulama zaten p_a = viewer.id ile çağırıyor — bu guard o sözleşmeyi zorlar.)
--
-- ⚠ Haversine mantığı ve dönüş tipi (numeric) AYNEN KORUNDU — yalnız guard eklendi.
-- Tipi değiştirmek (ör. integer) istemciyi sessizce kırardı.
create or replace function public.distance_between_users(p_a uuid, p_b uuid)
returns numeric
language sql
stable
security definer
set search_path to 'public'
as $$
  WITH guard AS (
    -- GUARD (YENİ): çağıran, mesafesi sorulan iki kullanıcıdan biri olmalı.
    -- Aksi hâlde herkes herkesin mesafesini üçgenleyebilirdi (canlı sömürüldü).
    SELECT 1 WHERE auth.uid() IN (p_a, p_b) OR auth.role() = 'service_role'
  ),
  a AS (SELECT lat, lon FROM public.social_profiles, guard WHERE user_id = p_a),
  b AS (SELECT lat, lon FROM public.social_profiles, guard WHERE user_id = p_b)
  SELECT CASE
    WHEN a.lat IS NULL OR a.lon IS NULL OR b.lat IS NULL OR b.lon IS NULL THEN NULL
    ELSE round(6371 * 2 * asin(sqrt(
      power(sin(radians(b.lat - a.lat)/2),2) +
      cos(radians(a.lat))*cos(radians(b.lat))*power(sin(radians(b.lon - a.lon)/2),2))))
  END FROM a, b;
$$;

comment on function public.distance_between_users is
  'GÜVENLİK 0073: GUARD EKLENDİ — çağıran iki taraftan biri olmalı. Eskiden anon bile çağırabiliyordu (canlı sömürü kanıtlandı: kimliksiz istemci iki kullanıcının mesafesini gördü). Ham koordinat asla dönmez.';

-- get_hidden_items: bir kullanıcının GİZLEDİĞİ öğeler. Profil görüntülemede
-- herkese uygulanan bir filtre olduğu için oturumlu her kullanıcı çağırabilir —
-- ama kimliksiz çağrı anlamsız ve gereksiz.
-- (İç guard EKLENMİYOR: bu veri zaten profil sayfasında herkese uygulanıyor;
--  auth.uid() kısıtı koymak "başkasının profilini görüntüleme" akışını kırar.
--  Korumayı grant düzeyinde yapıyoruz — anon kapalı, authenticated açık.)

-- are_blocked: social_profiles_public VIEW'ı içinde kullanılıyor. View
-- security_invoker=false olduğu için fonksiyon view sahibi haklarıyla çalışır;
-- ayrıca doğrudan çağrı için de anon kapatılıyor.

-- ─────────────────────────────────────────────────────────────────────────────
-- 2) TÜM SECURITY DEFINER fonksiyonlarından `anon` + `public` EXECUTE'u kaldır
--
-- Tek tek yazmak yerine döngü: yeni RPC eklendiğinde de aynı migration deseni
-- kullanılabilir. `service_role` ve `authenticated` KORUNUR.
--
-- İstisna YOK: public.* altındaki hiçbir SECURITY DEFINER fonksiyonun kimliksiz
-- çağrılması gerekmiyor. (Giriş/kayıt akışları Supabase Auth'un kendi
-- şemalarını kullanır, public.* RPC değil.)
-- ─────────────────────────────────────────────────────────────────────────────
do $$
declare
  r record;
  v_count int := 0;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef                                    -- SECURITY DEFINER
      and has_function_privilege('anon', p.oid, 'EXECUTE')
  loop
    execute format('revoke execute on function %s from anon, public', r.sig);
    v_count := v_count + 1;
  end loop;
  raise notice 'anon EXECUTE kaldırıldı: % fonksiyon', v_count;
end $$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3) search_path'i sabitlenmemiş fonksiyonlar (privilege escalation vektörü)
--
-- SECURITY DEFINER + değişken search_path = saldırgan kendi şemasını araya sokup
-- fonksiyonun çağırdığı yardımcıları ele geçirebilir. 7 fonksiyon açıktı.
-- ─────────────────────────────────────────────────────────────────────────────
do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prosecdef
      and not exists (
        select 1 from unnest(coalesce(p.proconfig, '{}')) as c
        where c like 'search_path=%'
      )
  loop
    execute format('alter function %s set search_path to ''public''', r.sig);
  end loop;
end $$;
