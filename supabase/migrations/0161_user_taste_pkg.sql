-- ============================================================================
-- 0161 — `user_taste_pkg`: Tür DNA + Kronotip paketi (Aşama 3 · paket #2)
-- ============================================================================
-- Belge: docs/reference/performans-anatomisi.md §12.4
--
-- ── KAPSAM: ne paketleniyor, ne paketlenMİYOR ──────────────────────────────
-- `/taste` beş şey çekiyor. İkisi ZATEN paketli (tablo), üçüncüsü Aşama 1'de
-- ucuzladı. Bu migration kalan İKİSİNİ paketliyor:
--
--   ✅ `user_top_strips`      → tablo, 5 ms          (VAR, dokunulmuyor)
--   ✅ `user_taste_profile`   → tablo                (VAR, dokunulmuyor)
--   ✅ `getListeningYearRange`→ 2 indeksli sorgu, ~2 ms (Aşama 1, 2.4-A)
--   🔧 `user_genre_all_counts`  → **290 ms**  ← paketleniyor
--   🔧 `user_hourly_play_counts`→ **133 ms**  ← paketleniyor
--
-- ⚠ Ölçüm belgeyi düzeltti: §11.3 bu ikisi için 1047 + 972 ms yazıyordu;
-- kimlikli canlı ölçüm 290 + 133 ms verdi. Eski sayılar `pg_stat_statements`
-- ortalamalarıydı (paylaşımlı CPU oynaklığı — §11.4). Kazanç yine de gerçek:
-- 423 ms → ~0,1 ms, ve bu ÜÇ sayfada birden ödeniyor.
--
-- ── NEDEN BİR PAKET, İKİ RPC ───────────────────────────────────────────────
-- İkisi de "kullanıcının değişmeyen zevk imzası" (B·Günlük) ve ikisi de aynı
-- sayfalarda birlikte okunuyor. Ayrı tablolara bölmek iki tur demek olurdu.
--
-- ── PAKETİN DÜZELTTİĞİ SESSİZ İSRAF ────────────────────────────────────────
-- `user_hourly_play_counts` PROFİL sayfasında İKİ KEZ çağrılıyor:
--   `getPeakListeningHour` (queries.ts:158) → zirve saati için
--   `getHourlyBuckets`     (queries.ts:277) → 24 kutu için
-- İkisi de AYNI 24 satırı çekip farklı şey hesaplıyor. Paket tek okumayla
-- ikisini de besler.
--
-- ── PAKET SÖZLEŞMESİ (§12.4) ───────────────────────────────────────────────
-- Anahtar granülerliği : user (tek satır)
-- Tazelik              : B · Günlük
-- Toplanabilir mi      : hayır (tam hesap) — tür dağılımı ve saat kutuları
--                        toplanabilir görünür AMA tür sayımı `unnest` üzerinden
--                        gider ve şarkı başına birden çok tür sayılır; delta
--                        yazmak yanlış toplama riski taşır. Tam hesap 423 ms,
--                        kullanıcı başına günde bir kez — kabul edilebilir.
-- Paket yoksa          : "hazırlanıyor" (asla canlı hesap)
-- incognito_mode       : ⚠ aşağıya bak
-- Saat dilimi          : Europe/Istanbul (`tz` kolonu) — KRİTİK, kronotip buna bağlı
-- is_test              : üret, tazeleme (cron dokunmaz)
-- Faz politikası       : faz geçişi ilk üretimi tetikler
-- KVKK                 : ON DELETE CASCADE → purge otomatik
--
-- ⚠ incognito_mode NOTU: Kaynak RPC'lerin davranışı AYNEN korunuyor (üretici
-- onları çağırıyor, mantığı kopyalamıyor). Süzgeci burada eklemek Taste
-- sayılarını değiştirirdi — bu ayrı bir ürün kararı, performans işi değil.
-- 0159'daki aynı not geçerli.
--
-- ⚠ SAAT DİLİMİ NEDEN KRİTİK: Kronotip 24 saat kutusu Europe/Istanbul'a göre
-- hesaplanıyor. Paket UTC ile üretilirse ısı haritası SESSİZCE 3 saat kayar —
-- kullanıcı "sabahçıyım" derken veri "gece kuşu" gösterir. `tz` kolonu bunun
-- denetlenebilir kaydı.
--
-- GERİ ALINABİLİR: Yalnız CREATE TABLE/FUNCTION. Mevcut RPC'ler DOKUNULMADAN
-- duruyor; okuma katmanı paketi dener, yoksa "hazırlanıyor" der.
-- ============================================================================

-- ── 1. Paket tablosu ───────────────────────────────────────────────────────
create table if not exists public.user_taste_pkg (
  user_id      uuid        not null primary key references auth.users(id) on delete cascade,
  -- { genres: [{genre, play_count}], hourly: [{hour, play_count}] }
  -- Tek jsonb: UI ikisini birlikte okuyor (recaps.payload deseni).
  payload      jsonb       not null,
  tz           text        not null default 'Europe/Istanbul',
  generated_at timestamptz not null default now()
);

comment on table public.user_taste_pkg is
  'Tur DNA + Kronotip paketi (migration 0161). /taste, /profile ve /dashboard birlikte besler. Tazelik: B-Gunluk. Paket yoksa UI "hazirlaniyor" gosterir - asla canli hesap.';

-- Cron adayı seçimi: bayat paketleri bulmak için.
create index if not exists idx_user_taste_pkg_stale
  on public.user_taste_pkg (generated_at);

alter table public.user_taste_pkg enable row level security;

-- Kullanıcı yalnız kendi paketini okur. Yazma YOK — service_role (cron) yazar.
drop policy if exists user_taste_pkg_own_read on public.user_taste_pkg;
create policy user_taste_pkg_own_read
  on public.user_taste_pkg for select
  to authenticated
  using (user_id = auth.uid());

-- ── 2. Üretici ─────────────────────────────────────────────────────────────
-- Mevcut RPC'leri ÇAĞIRIR (mantığı kopyalamaz) — tür/saat kuralları tek yerde
-- kalır ve paket ile sayfa asla ayrışmaz. 0159'daki desenin aynısı.
create or replace function public.build_user_taste_pkg(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_genres jsonb;
  v_hourly jsonb;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  -- Tür dağılımı. Sayfa ilk 6'yı gösteriyor ama TAMAMI saklanıyor
  -- (§"paket ne tutmalı": fazlasını sakla, azını göster) — gösterim sayısı
  -- değişince paket yeniden üretilmesin diye.
  select coalesce(
           jsonb_agg(jsonb_build_object('genre', g.genre, 'play_count', g.play_count)
                     order by g.play_count desc),
           '[]'::jsonb)
    into v_genres
  from public.user_genre_all_counts(p_user_id) g;

  -- Kronotip: 24 saat kutusu (Europe/Istanbul — RPC'nin kendi hesabı).
  select coalesce(
           jsonb_agg(jsonb_build_object('hour', h.hour, 'play_count', h.play_count)
                     order by h.hour),
           '[]'::jsonb)
    into v_hourly
  from public.user_hourly_play_counts(p_user_id) h;

  -- Veri yoksa paket YAZILMAZ. Boş paket yazmak, "hazırlanıyor" ile "veri yok"
  -- ayrımını yok ederdi; UI ikisini farklı göstermeli.
  if jsonb_array_length(v_genres) = 0 and jsonb_array_length(v_hourly) = 0 then
    return false;
  end if;

  insert into public.user_taste_pkg (user_id, payload, tz, generated_at)
  values (
    p_user_id,
    jsonb_build_object('genres', v_genres, 'hourly', v_hourly),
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

comment on function public.build_user_taste_pkg(uuid) is
  'user_taste_pkg uretici. Mevcut RPC leri CAGIRIR (mantigi kopyalamaz). Veri yoksa paket YAZMAZ - "hazirlaniyor" ile "veri yok" ayrimi korunur.';

-- ── 3. İzinler (§4.5) ──────────────────────────────────────────────────────
grant execute on function public.build_user_taste_pkg(uuid) to authenticated, service_role;
grant select  on table    public.user_taste_pkg            to authenticated, service_role;
