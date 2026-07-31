-- ============================================================================
-- 0165 — `user_stats_pkg`: Dashboard StatBar + Profil tür haritası (paket #4)
-- ============================================================================
-- Belge: docs/reference/performans-anatomisi.md §12.4
--
-- ── ⚠ ÖLÇÜM BELGEYİ YİNE DÜZELTTİ (CLAUDE.md §6.1) ─────────────────────────
-- Belge bu paketi "🔴 4684 ms (en ağır kullanıcı)" diye tanımlıyordu.
-- Kimlikli ölçüm (2026-07-31, 3 gerçek kullanıcı) 4684 ms'yi HİÇBİR koşumda
-- göstermedi:
--
--   dde78cac (124.957 olay, 47 tür)  ->  121 ms  ·  tekrar 189 ms
--   08850f96 (124.259 olay, 50 tür)  ->  1276 ms
--   ae1a8193  (77.312 olay, 32 tür)  ->  862 ms
--
-- En ÇOK veriye sahip kullanıcı EN HIZLISI — süre veri miktarıyla orantılı
-- değil, §11.4'ün değişken CPU'su baskın. Belgedeki sayı `pg_stat_statements`
-- ortalamasıydı ve en kötü anı manşete taşımıştı.
--
-- ⚠ İlk ölçümüm `rows=0` döndü (auth.uid() bekçisi) — §11.5.2: rows=0 dönen
-- ölçüm ölçüm değildir. Kimlik AYNI ifadede `set_config` ile verildi.
--
-- ── ⚠ SÖZLEŞMEDEKİ ANAHTAR HATASI (paket #3'ün aynısı) ─────────────────────
-- §12.4-B bu paketi `user` anahtarlı + "✅ delta" yazıyor. İKİSİ DE tutmuyor:
-- `getDashboardStats` RPC'ye `p_source` geçiyor (engine.ts) ve iki yol FARKLI
-- sonuç veriyor — gerçek anahtar `user × source` olurdu:
--
--   Faz 3+ (tam geçmiş)      ->  47 tür · 15.894 şarkı  ·  121-189 ms
--   Faz 2  (api_realtime)    ->  15 tür ·    411 şarkı  ·  109-139 ms
--
-- Ve bu teorik DEĞİL: `dde78cac` bugün Faz 2 override'lı (doğal fazı 3).
--
-- ✅ EFENDİM'İN KARARI: "karmaşıklaşmasın, hızlansın."
--   -> YALNIZ Faz 3+ (tam geçmiş) paketlenir. Faz 2 RPC'de KALIR.
--
-- Gerekçe ölçümle: Faz 2 penceresi ~20 gün ve KÜÇÜK (411 şarkı, 109 ms) —
-- orada RPC zaten ucuz. Üstelik o veri günde 60-180 satır büyüyor, yani
-- paketlense bile sürekli bayatlardı. Faz 3+ ise 124 bin satır tarıyor ve
-- verisi DONMUŞ (%99,4'ü 30 günden eski) — paketlenmeye asıl uygun olan o.
-- `user × source` seçilseydi gece yükü 2 kat olurdu; zaten ucuz olan yol için.
--
-- ⚠ Dallanma SAYFAYA değil `getDashboardStats` İÇİNE konur — çağıran
-- (`page.tsx`) hiç değişmez, tek satır bile eklenmez. Karmaşıklık artmaz.
--
-- ── PAKET SÖZLEŞMESİ (§12.4) ───────────────────────────────────────────────
-- Anahtar granülerliği : user (tek satır) — YALNIZ tam geçmiş (p_source=NULL)
-- Tazelik              : B · Günlük
-- Toplanabilir mi      : ❌ tam hesap. Delta YAZILMADI — bkz. aşağıdaki not
-- Paket yoksa          : "hazırlanıyor" (asla canlı hesap)
-- Saat dilimi          : ilgisiz (tarih penceresi yok, tüm zamanlar)
-- is_test              : üret, tazeleme (cron dokunmaz)
-- KVKK                 : ON DELETE CASCADE -> purge otomatik
--
-- ⚠ DELTA NEDEN YAZILMADI: §12.4-B "✅ delta" diyor ama §12.4-C'nin kendi
-- uyarısı bunu çürütüyor: "TEKİL SAYIMLAR TOPLANAMAZ". Bu paketin ürünü tam da
-- tekil sayımlar (kaç farklı şarkı/sanatçı/tür). Delta için gün bazlı track_id
-- kümesi gerekirdi — 187 ms'lik işe 124 bin satırlık yardımcı yapı. Ölçülen
-- maliyet (121-1276 ms) bunu haklı çıkarmıyor. Tam hesap.
--
-- ⚠ incognito_mode: Kaynak RPC'lerin davranışı AYNEN korunuyor (üretici onları
-- ÇAĞIRIYOR, mantığı kopyalamıyor). 0159/0161/0163'teki aynı not geçerli.
--
-- GERİ ALINABİLİR: Yalnız CREATE TABLE/FUNCTION. Mevcut RPC'ler DOKUNULMUYOR.
-- ============================================================================

-- ── 1. Paket tablosu ───────────────────────────────────────────────────────
create table if not exists public.user_stats_pkg (
  user_id      uuid        not null primary key references auth.users(id) on delete cascade,
  -- { unique_tracks, unique_artists, total_ms, genres: [{genre, play_count}] }
  -- Tek jsonb: StatBar dört kutuyu da AYNI bileşende okuyor; Profil tür
  -- haritası da aynı `genres` dizisinden besleniyor (iki yüzey, tek paket).
  payload      jsonb       not null,
  generated_at timestamptz not null default now()
);

comment on table public.user_stats_pkg is
  'Dashboard StatBar (sarki/sanatci/tur/dinleme) + Profil tur haritasi paketi (migration 0165). YALNIZ tam gecmis (Faz 3+); Faz 2 api_realtime yolu RPC de kalir. Tazelik: B-Gunluk.';

-- Cron adayı seçimi: bayat paketleri bulmak için.
create index if not exists idx_user_stats_pkg_stale
  on public.user_stats_pkg (generated_at);

alter table public.user_stats_pkg enable row level security;

-- Kullanıcı yalnız kendi paketini okur. Yazma YOK — service_role (cron) yazar.
drop policy if exists user_stats_pkg_own_read on public.user_stats_pkg;
create policy user_stats_pkg_own_read
  on public.user_stats_pkg for select
  to authenticated
  using (user_id = auth.uid());

-- ── 2. Üretici ─────────────────────────────────────────────────────────────
-- Mevcut RPC'leri ÇAĞIRIR (mantığı kopyalamaz) — sayım/tür kuralları tek yerde
-- kalır ve paket ile sayfa asla ayrışmaz. 0159 + 0161 + 0163 deseninin aynısı.
create or replace function public.build_user_stats_pkg(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_summary record;
  v_genres  jsonb;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  -- Tam geçmiş yolu: p_from NULL, p_source YOK. Sayfanın Faz 3+ için çağırdığı
  -- biçimin BİREBİR aynısı (engine.ts getDashboardStats).
  select s.total_tracks, s.total_artists, s.total_ms
    into v_summary
  from public.recap_listening_summary(p_user_id, null, now()) s
  limit 1;

  -- Veri yoksa paket YAZMA: "hazırlanıyor" ile "veri yok" ayrımı korunur.
  if v_summary is null then
    return false;
  end if;

  select coalesce(
           jsonb_agg(jsonb_build_object(
             'genre', g.genre, 'play_count', g.play_count)
             order by g.play_count desc),
           '[]'::jsonb)
    into v_genres
  from public.user_genre_primary_counts(p_user_id) g;

  insert into public.user_stats_pkg (user_id, payload, generated_at)
  values (
    p_user_id,
    jsonb_build_object(
      'unique_tracks',  coalesce(v_summary.total_tracks, 0),
      'unique_artists', coalesce(v_summary.total_artists, 0),
      'total_ms',       coalesce(v_summary.total_ms, 0),
      'genres',         v_genres
    ),
    now()
  )
  on conflict (user_id) do update
    set payload      = excluded.payload,
        generated_at = excluded.generated_at;

  return true;
end;
$function$;

comment on function public.build_user_stats_pkg(uuid) is
  'user_stats_pkg uretici. Mevcut RPC leri CAGIRIR (mantigi kopyalamaz). YALNIZ tam gecmis - Faz 2 (api_realtime) RPC de kalir. Veri yoksa paket YAZMAZ.';

-- ── 3. İzinler (§4.5) ──────────────────────────────────────────────────────
grant execute on function public.build_user_stats_pkg(uuid) to authenticated, service_role;
grant select  on table    public.user_stats_pkg            to authenticated, service_role;
