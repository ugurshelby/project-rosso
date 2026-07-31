-- ============================================================================
-- 0163 — `user_pattern_pkg`: Saatlik dağılım + Platform donut (Aşama 3 · paket #3)
-- ============================================================================
-- Belge: docs/reference/performans-anatomisi.md §12.4
--
-- ── ⚠ ÖLÇÜM BELGEYİ İKİ KEZ DÜZELTTİ ───────────────────────────────────────
-- Belge bu paketi `user_hourly_play_counts` + `recap_hourly_pattern` diye
-- tanımlıyordu ve 2330 ms yazıyordu. İkisi de yanlıştı:
--
--   1. `user_hourly_play_counts` ZATEN paketlendi (0161, paket #2). Kapsamın
--      yarısı çoktan çözülmüştü.
--   2. Kalan ikisinin gerçek maliyeti (kimlikli `EXPLAIN ANALYZE`):
--        recap_hourly_pattern      1342 ms (belge) →  **107 ms** (ölçüm)
--        recap_platform_breakdown   988 ms (belge) →   **61 ms** (ölçüm)
--      Belgedeki sayılar `pg_stat_statements` ORTALAMALARIYDI — paylaşımlı CPU
--      oynaklığı (§11.4). 14 kat abartılmış.
--
-- Efendim kararı: "168 ms de olsa iyileştirebiliyorsak yapalım." Kazanç küçük
-- ama gerçek ve Dashboard'un `<Suspense>` bloğunu tamamen boşaltıyor.
--
-- ── ⚠ SÖZLEŞMEDEKİ ANAHTAR HATASI DÜZELTİLDİ ───────────────────────────────
-- §12.4-B bu paketin anahtarını `user` yazıyor AMA her iki RPC de dönem
-- parametresi (`p_from`/`p_to`) alıyor — gerçek anahtar `user × dönem` olurdu.
--
-- Çözüm kapsam daraltmakla geldi, şema şişirmekle değil:
--   `insights-row.tsx` YALNIZ 'alltime' çağırıyor (ölçüldü, tek çağıran).
--   Diğer dönemler yalnız mobil API rotalarından geliyor → onlar RPC'de kalıyor.
-- Bu yüzden paket gerçekten `user` anahtarlı ve sözleşme geçerli.
--
-- ⚠ Dönemli çağrılar paketlenMEZ: 4 dönem × kullanıcı = 4 kat gece yükü, üstelik
-- mobil API sayfa yolu değil (§12.3'ün `getEraShift` dersi: sayfa ucuz yola
-- geçer, RPC mobil için DURUR).
--
-- ── PAKET SÖZLEŞMESİ (§12.4) ───────────────────────────────────────────────
-- Anahtar granülerliği : user (tek satır) — yalnız 'alltime'
-- Tazelik              : B · Günlük
-- Toplanabilir mi      : ✅ delta MÜMKÜN (saat kutuları toplanır) AMA tam hesap
--                        168 ms — delta altyapısı bu fiyata değmez. Tam hesap.
-- Paket yoksa          : "hazırlanıyor" (asla canlı hesap)
-- Saat dilimi          : Europe/Istanbul (`tz` kolonu) — zirve saat buna bağlı
-- is_test              : üret, tazeleme (cron dokunmaz)
-- KVKK                 : ON DELETE CASCADE → purge otomatik
--
-- ⚠ incognito_mode: Kaynak RPC'lerin davranışı AYNEN korunuyor (üretici onları
-- ÇAĞIRIYOR, mantığı kopyalamıyor). 0159 ve 0161'deki aynı not geçerli.
--
-- GERİ ALINABİLİR: Yalnız CREATE TABLE/FUNCTION. Mevcut RPC'ler DOKUNULMUYOR.
-- ============================================================================

-- ── 1. Paket tablosu ───────────────────────────────────────────────────────
create table if not exists public.user_pattern_pkg (
  user_id      uuid        not null primary key references auth.users(id) on delete cascade,
  -- { hourly: [{hour, play_count, total_ms}], platforms: [{source, play_count, percentage}] }
  -- Tek jsonb: Dashboard ikisini AYNI bileşende okuyor (insights-row.tsx).
  payload      jsonb       not null,
  tz           text        not null default 'Europe/Istanbul',
  generated_at timestamptz not null default now()
);

comment on table public.user_pattern_pkg is
  'Saatlik dagilim + platform donut paketi (migration 0163). Dashboard insights-row besler. YALNIZ alltime - donemli cagrilar RPC de kalir (mobil API). Tazelik: B-Gunluk.';

-- Cron adayı seçimi: bayat paketleri bulmak için.
create index if not exists idx_user_pattern_pkg_stale
  on public.user_pattern_pkg (generated_at);

alter table public.user_pattern_pkg enable row level security;

-- Kullanıcı yalnız kendi paketini okur. Yazma YOK — service_role (cron) yazar.
drop policy if exists user_pattern_pkg_own_read on public.user_pattern_pkg;
create policy user_pattern_pkg_own_read
  on public.user_pattern_pkg for select
  to authenticated
  using (user_id = auth.uid());

-- ── 2. Üretici ─────────────────────────────────────────────────────────────
-- Mevcut RPC'leri ÇAĞIRIR (mantığı kopyalamaz) — saat/platform kuralları tek
-- yerde kalır ve paket ile sayfa asla ayrışmaz. 0159 + 0161 deseninin aynısı.
create or replace function public.build_user_pattern_pkg(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_hourly    jsonb;
  v_platforms jsonb;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  -- 'alltime' = p_from NULL. Sayfanın çağırdığı biçimin BİREBİR aynısı.
  select coalesce(
           jsonb_agg(jsonb_build_object(
             'hour', h.hour, 'play_count', h.play_count, 'total_ms', h.total_ms)
             order by h.hour),
           '[]'::jsonb)
    into v_hourly
  from public.recap_hourly_pattern(p_user_id, null, now()) h;

  select coalesce(
           jsonb_agg(jsonb_build_object(
             'source', p.source, 'play_count', p.play_count, 'percentage', p.percentage)
             order by p.play_count desc),
           '[]'::jsonb)
    into v_platforms
  from public.recap_platform_breakdown(p_user_id, null, now()) p;

  -- ⚠ Yalnız `hourly` boşluğuna bakılır. `recap_hourly_pattern` verisi olan
  -- kullanıcı için HER ZAMAN 24 satır döner (boş saatler sıfırla dolu), yani
  -- gerçekten veri yoksa toplam da sıfırdır. Platform tek dilim olabilir —
  -- tek platformlu kullanıcı normaldir, paketsiz bırakılmamalı.
  if jsonb_array_length(v_hourly) = 0 then
    return false;
  end if;

  insert into public.user_pattern_pkg (user_id, payload, tz, generated_at)
  values (
    p_user_id,
    jsonb_build_object('hourly', v_hourly, 'platforms', v_platforms),
    'Europe/Istanbul',
    now()
  )
  on conflict (user_id) do update
    set payload      = excluded.payload,
        tz           = excluded.tz,
        generated_at = excluded.generated_at;

  return true;
end;
$function$;

comment on function public.build_user_pattern_pkg(uuid) is
  'user_pattern_pkg uretici. Mevcut RPC leri CAGIRIR (mantigi kopyalamaz). YALNIZ alltime. Veri yoksa paket YAZMAZ - "hazirlaniyor" ile "veri yok" ayrimi korunur.';

-- ── 3. İzinler (§4.5) ──────────────────────────────────────────────────────
grant execute on function public.build_user_pattern_pkg(uuid) to authenticated, service_role;
grant select  on table    public.user_pattern_pkg            to authenticated, service_role;
