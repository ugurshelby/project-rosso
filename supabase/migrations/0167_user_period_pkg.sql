-- ============================================================================
-- 0167 — `user_period_pkg`: Dashboard "Dinlemelerim" tüm-zamanlar (paket #5)
-- ============================================================================
-- Belge: docs/reference/performans-anatomisi.md §12.4
--
-- ── ⚠ ÖLÇÜM BELGENİN ŞEMASINI ÇÜRÜTTÜ (CLAUDE.md §6.1) ─────────────────────
-- §12.4-B bu paketi `user × dönem` (4 sabit satır: hafta/ay/yıl/tümü) + delta
-- diye tanımlıyordu. Kimlikli ölçüm (2026-07-31) maliyetin TEK pencerede
-- toplandığını gösterdi — `recap_top_tracks`:
--
--   hafta          6 ms  🟢
--   ay (varsayılan) 55 ms  🟢
--   yıl           43 ms  🟢
--   TÜM ZAMANLAR 2211 ms  🔴   (tekrar: 145 ms — 15 kat oynaklık, §11.4)
--
-- Sebep: dar pencerelerde tarih indeksi satırları ÖNCE kesiyor. `alltime`'da
-- süzgeç düşüyor, 124 bin satır katalogla JOIN'lenip gruplanıyor ve LIMIT 5
-- EN SONDA uygulanıyor — belgenin [Hastalık-T] deseni.
--
-- ✅ EFENDİM'İN KARARI (2026-07-31): yalnız `alltime` paketlenir.
--   • Kazancın %97'si tek pencerede
--   • Gece yükü 4 kat yerine 1 kat
--   • Hafta/ay/yıl zaten hızlı VE sık değişiyor — paketlense kullanıcı dün
--     dinlediğini bugün "bu hafta"da göremezdi (yanlış olurdu, yalnız yavaş değil)
--   • `alltime` ise DONMUŞ veri (%99,4'ü 30 günden eski) — asıl uygun olan o
--
-- Bu, paket #4'teki "karmaşıklaşmasın, hızlansın" kararının aynısı: şema
-- şişirmek yerine kapsam daraltıldı. Anahtar gerçekten `user` (tek satır).
--
-- ⚠ Belgedeki "~1000 ms/tık" da yanlıştı — ama AŞAĞI yönlü. Gerçek alltime:
-- 2211 / 1701 / 866 ms (üç kullanıcı).
--
-- ── PAKET İÇERİĞİ — hangi RPC neden girdi ──────────────────────────────────
-- Ölçüm (alltime, kimlikli):
--   recap_top_tracks     2211 ms  → pakete ✅
--   recap_top_artists    1424 ms  → pakete ✅ (dar pencerede 133 ms'ti)
--   recap_listening_summary 17 ms → pakete ✅ (ucuz ama TEK okumada gelsin;
--                                    ayrı bırakmak ikinci tur demekti)
--
-- ── PAKET SÖZLEŞMESİ (§12.4) ───────────────────────────────────────────────
-- Anahtar granülerliği : user (tek satır) — YALNIZ alltime + tam geçmiş
-- Tazelik              : B · Günlük
-- Toplanabilir mi      : ❌ tam hesap. Delta YAZILMADI — top-N sıralaması ve
--                        tekil sayımlar toplanamaz (§12.4-C'nin kendi uyarısı)
-- Paket yoksa          : "hazırlanıyor" (asla canlı hesap)
-- Saat dilimi          : ilgisiz (tüm zamanlar, tarih penceresi yok)
-- is_test              : üret, tazeleme (cron dokunmaz)
-- KVKK                 : ON DELETE CASCADE → purge otomatik
--
-- ⚠ Faz 2 (`p_source='api_realtime'`) paketlenMEZ — paket #4'ün aynı kararı.
-- Faz 2'de zaten "Tüm Zamanlar" seçeneği KAPALI (page.tsx: allowedPeriods
-- yalnız hafta+ay), yani bu paket o yola hiç uğramıyor.
--
-- ⚠ TOP-5 DEĞİL TOP-50 tutulur: §12.4'ün "top-N nasıl tutulur" kuralı —
-- yalnız top-5 tutulsaydı altıncı şarkı öne geçtiğinde paket bunu bilemezdi.
-- UI 5'ini gösterir; fazlası ileride "daha fazla göster" için hazır durur.
--
-- ⚠ incognito_mode: Kaynak RPC'lerin davranışı AYNEN korunuyor (üretici onları
-- ÇAĞIRIYOR, mantığı kopyalamıyor). 0159/0161/0163/0165'teki aynı not geçerli.
--
-- GERİ ALINABİLİR: Yalnız CREATE TABLE/FUNCTION. Mevcut RPC'ler DOKUNULMUYOR.
-- ============================================================================

-- ── 1. Paket tablosu ───────────────────────────────────────────────────────
create table if not exists public.user_period_pkg (
  user_id      uuid        not null primary key references auth.users(id) on delete cascade,
  -- { summary: {total_ms, total_tracks, total_artists},
  --   top_tracks:  [{track_id, title, artist_name, play_count, total_ms, skip_count}],
  --   top_artists: [{artist_name, play_count, total_ms}] }
  -- Tek jsonb: "Dinlemelerim" bölümü üçünü de AYNI anda gösteriyor.
  payload      jsonb       not null,
  generated_at timestamptz not null default now()
);

comment on table public.user_period_pkg is
  'Dashboard Dinlemelerim - TUM ZAMANLAR paketi (migration 0167). YALNIZ alltime: hafta/ay/yil zaten 6-55 ms ve sik degisiyor, RPC de kalir. Tazelik: B-Gunluk.';

-- Cron adayı seçimi: bayat paketleri bulmak için.
create index if not exists idx_user_period_pkg_stale
  on public.user_period_pkg (generated_at);

alter table public.user_period_pkg enable row level security;

-- Kullanıcı yalnız kendi paketini okur. Yazma YOK — service_role (cron) yazar.
drop policy if exists user_period_pkg_own_read on public.user_period_pkg;
create policy user_period_pkg_own_read
  on public.user_period_pkg for select
  to authenticated
  using (user_id = auth.uid());

-- ── 2. Üretici ─────────────────────────────────────────────────────────────
-- Mevcut RPC'leri ÇAĞIRIR (mantığı kopyalamaz) — top-N/süzgeç kuralları
-- (ms_played >= 5000, skipped, incognito) tek yerde kalır ve paket ile sayfa
-- asla ayrışmaz. 0159 + 0161 + 0163 + 0165 deseninin aynısı.
create or replace function public.build_user_period_pkg(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_summary     record;
  v_top_tracks  jsonb;
  v_top_artists jsonb;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  -- 'alltime' = p_from NULL. Sayfanın çağırdığı biçimin BİREBİR aynısı.
  select s.total_ms, s.total_tracks, s.total_artists
    into v_summary
  from public.recap_listening_summary(p_user_id, null, now()) s
  limit 1;

  if v_summary is null then
    return false;
  end if;

  -- ⚠ Top-50 tut, 5 göster (§12.4 top-N kuralı).
  select coalesce(
           jsonb_agg(jsonb_build_object(
             'track_id',    t.track_id,
             'title',       t.title,
             'artist_name', t.artist_name,
             'play_count',  t.play_count,
             'total_ms',    t.total_ms,
             'skip_count',  t.skip_count)
             order by t.play_count desc),
           '[]'::jsonb)
    into v_top_tracks
  from public.recap_top_tracks(p_user_id, null, now(), 50) t;

  select coalesce(
           jsonb_agg(jsonb_build_object(
             'artist_name', a.artist_name,
             'play_count',  a.play_count,
             'total_ms',    a.total_ms)
             order by a.play_count desc),
           '[]'::jsonb)
    into v_top_artists
  from public.recap_top_artists(p_user_id, null, now(), 50) a;

  -- ⚠ Boşluk kontrolü top_tracks'e bakar, summary'ye DEĞİL: summary önbellekten
  -- gelir ve sıfır satırlı kullanıcı için bile satır dönebilir. Dinlemesi olan
  -- kullanıcının top listesi HER ZAMAN dolu olur.
  if jsonb_array_length(v_top_tracks) = 0 then
    return false;
  end if;

  insert into public.user_period_pkg (user_id, payload, generated_at)
  values (
    p_user_id,
    jsonb_build_object(
      'summary', jsonb_build_object(
        'total_ms',      coalesce(v_summary.total_ms, 0),
        'total_tracks',  coalesce(v_summary.total_tracks, 0),
        'total_artists', coalesce(v_summary.total_artists, 0)
      ),
      'top_tracks',  v_top_tracks,
      'top_artists', v_top_artists
    ),
    now()
  )
  on conflict (user_id) do update
    set payload      = excluded.payload,
        generated_at = excluded.generated_at;

  return true;
end;
$function$;

comment on function public.build_user_period_pkg(uuid) is
  'user_period_pkg uretici. Mevcut RPC leri CAGIRIR (mantigi kopyalamaz). YALNIZ alltime. Top-50 tutar, UI 5 gosterir. Veri yoksa paket YAZMAZ.';

-- ── 3. İzinler (§4.5) ──────────────────────────────────────────────────────
grant execute on function public.build_user_period_pkg(uuid) to authenticated, service_role;
grant select  on table    public.user_period_pkg            to authenticated, service_role;
