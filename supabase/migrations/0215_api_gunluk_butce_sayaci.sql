-- 0215 — Günlük API bütçe sayacı: "kaç istek attık" DB'de tutulur
--
-- Efendim'in kararı (2026-08-05): "railway limit takibi sistemi kuralım" +
-- "günlük sayaç sistemini kur, zaten cezalıyız durumu logla, sistem hazır
--  olsun en azından ceza bitince hazır olalım."
--
-- ═══ NEDEN BU TABLO — CANLI DENEYLE ÖLÇÜLDÜ (2026-08-05) ═══
--
-- Spotify kalan kotayı HİÇ SÖYLEMİYOR. Tüm yanıt başlıkları döküldü:
-- `X-RateLimit-Remaining` diye bir alan YOK (ne 200'de ne 429'da). Ceza
-- yiyince yalnız `Retry-After` geliyor. Yani kalan bütçeyi öğrenmenin tek
-- yolu KENDİ SAYACIMIZI tutmak.
--
-- Deney sonuçları (elle çalıştırılan `scripts/olc-spotify-*` script'leri):
--
--   ① HIZ SINIR DEĞİL: 1/2/4/8/20 istek-saniye kademelerinde 40'ar istek
--      atıldı — hiçbirinde ceza gelmedi. Koddaki 250ms geçit (4 istek/sn)
--      yanlış sorunu çözüyormuş.
--   ② SINIR HACİM: 4 istek/sn sabit hızda **398 istekten sonra** 429 geldi.
--   ③ CEZA ÇOK AĞIR: `Retry-After` = 85.898 sn = **23,86 SAAT**.
--      Bir kez çarpınca gün bitiyor.
--   ④ CEZA UÇ BAZLI: `tracks`/`artists`/`albums` 429 iken `search` 200 verdi.
--   ⑤ CEZA SABİT BİTİŞE SAYAR: 429 alırken istek atmak süreyi UZATMIYOR
--      (477→474→471… tam zamanla orantılı). Yani "cron cezayı besliyor"
--      tezi YANLIŞTI; cron ceza bitince hemen yeniden kotayı doldurıyordu.
--
-- Geçmiş veri bunu doğruluyor: `pipeline_runs`'ta cover_backfill 06:04
-- turunda 81 istekte 429 yemiş, 13:04 ve 20:02 turları **0 istekte** çarpmış
-- — günlük kota dolmuş, cron her uyanışta duvara toslamış.
--
-- ⚠ ÖLÇÜM DAMGASI: yukarıdaki 398 sayısı 2026-08-05 ölçümüdür. Spotify eşiği
-- değiştirebilir. Karar anında yeniden ölç (docs/README.md «İnceleme belgesi»).
-- Bu yüzden eşik KODA GÖMÜLMEDİ, tabloda satır olarak durur — ölçüm
-- değişirse tek UPDATE ile güncellenir, deploy gerekmez.
--
-- ═══ TASARIM ═══
--
-- `api_cooldowns`  → "ceza var mı, ne zaman biter"   (mevcut, 0010)
-- `api_budgets`    → "bugün ne kadar harcadık"        (bu migration)
--
-- İkisi AYRI sorudur: ceza yokken de bütçe bitmiş olabilir (asıl amaç bu —
-- ceza yemeden önce durmak).
--
-- Pencere KAYAN değil SABİT: `window_start` + `window_seconds`. Kayan pencere
-- her isteğin zamanını saklamayı gerektirir (3 kullanıcı için gereksiz maliyet);
-- sabit pencere basit ve öngörülebilir — pencere dolunca sıfırlanır.

-- ── Tablo ──────────────────────────────────────────────────────────────────

create table if not exists public.api_budgets (
  -- Sağlayıcı + uç grubu. Ceza UÇ BAZLI olduğu için (ölçüm ④) bütçe de öyle
  -- tutulur: 'spotify:catalog' (tracks/artists/albums), 'spotify:search' …
  scope            text primary key,

  -- Bu pencerede kaç istek attık.
  used             integer     not null default 0,

  -- Pencere başına izin verilen üst sınır. ÖLÇÜMLE belirlenir, kodda sabit
  -- DEĞİL — Spotify eşiği değişirse burası UPDATE'lenir.
  budget           integer     not null,

  -- Pencerenin başlangıcı ve uzunluğu.
  window_start     timestamptz not null default now(),
  window_seconds   integer     not null default 86400,  -- 24 saat

  updated_at       timestamptz not null default now()
);

alter table public.api_budgets enable row level security;
-- Politika YOK → yalnız service_role (RLS bypass) erişir. Worker cron'ları
-- service_role ile bağlanır; tarayıcıdan erişim imkânsız.

comment on table public.api_budgets is
  'Günlük API istek bütçesi. Spotify kalan kotayı söylemediği için (2026-08-05 '
  'ölçümü) kendi sayacımızı tutuyoruz. `budget` ölçümle belirlenir, kodda sabit değil.';

-- ── Başlangıç satırları ────────────────────────────────────────────────────
--
-- ⚠ budget = 300, ölçülen 398'in ALTINDA. Güvenlik marjı bilinçli:
--   · Eşik tam sınırda değil, yaklaşık (398'de kırıldı, 397 güvenli demek değil)
--   · Kullanıcı tetikli işler (playlist açma, arama) da aynı kotayı yiyor
--   · Ceza 23,86 saat — yanılma bedeli çok yüksek, marj ucuz
--
-- 3 organik kullanıcı için 300 istek/gün fazlasıyla yeterli: paket cron'ları
-- Spotify'a HİÇ girmiyor (ölçüldü), günlük gerçek ihtiyaç ~50-100 istek.

insert into public.api_budgets (scope, budget, window_seconds) values
  ('spotify:catalog', 300, 86400),   -- tracks/artists/albums — ölçülen kırılma burada
  ('spotify:search',   200, 86400),  -- search ayrı havuz (ölçüm ④), daha temkinli
  ('spotify:user',     300, 86400)   -- kullanıcı token'lı uçlar (playlist, recently-played)
on conflict (scope) do nothing;

-- ── budget_check_and_consume: TEK ATOMİK ADIM ──────────────────────────────
--
-- ⚠ Neden "önce oku sonra artır" DEĞİL: iki ayrı çağrı arasında başka bir cron
-- aynı bütçeyi harcayabilir (yarış durumu). Tek fonksiyonda okuma+artırma,
-- satır kilidiyle güvenli.
--
-- Dönen `allowed=false` ise çağıran İSTEK ATMAZ. `remaining` kaç hakkı
-- kaldığını söyler — çağıran batch boyutunu ona göre küçültebilir.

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
  v_row public.api_budgets%rowtype;
begin
  if auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  -- Satırı kilitle (eşzamanlı cron'lar sıraya girer).
  select * into v_row from public.api_budgets where scope = p_scope for update;

  if not found then
    -- Tanımsız scope: sessizce izin VERME. Yeni bir uç eklendiyse bütçesi
    -- de açıkça tanımlanmalı — "bilmediğimi serbest bırak" sessiz aşım üretir.
    return query select false, 0, 0, 0;
    return;
  end if;

  -- Pencere doldu mu? Dolduysa sayacı sıfırla ve pencereyi yeniden başlat.
  if now() >= v_row.window_start + make_interval(secs => v_row.window_seconds) then
    v_row.used := 0;
    v_row.window_start := now();
  end if;

  if v_row.used + p_count > v_row.budget then
    -- Bütçe yetmiyor: sayacı ARTIRMA (istek atılmayacak), durumu bildir.
    update public.api_budgets
       set window_start = v_row.window_start,
           used         = v_row.used,
           updated_at   = now()
     where scope = p_scope;
    return query select false, greatest(v_row.budget - v_row.used, 0), v_row.used, v_row.budget;
    return;
  end if;

  update public.api_budgets
     set used         = v_row.used + p_count,
         window_start = v_row.window_start,
         updated_at   = now()
   where scope = p_scope;

  return query
    select true,
           v_row.budget - (v_row.used + p_count),
           v_row.used + p_count,
           v_row.budget;
end;
$function$;

-- ── budget_status: yalnız OKU (panel/log için, sayacı artırmaz) ────────────

create or replace function public.budget_status()
returns table (
  scope           text,
  used            integer,
  budget          integer,
  remaining       integer,
  window_start    timestamptz,
  window_resets_in_seconds integer,
  blocked_until   timestamptz
)
language sql
security definer
set search_path to 'public'
as $function$
  select
    b.scope,
    -- Pencere dolmuşsa panelde 0 göster (bir sonraki çağrı zaten sıfırlayacak).
    case when now() >= b.window_start + make_interval(secs => b.window_seconds)
         then 0 else b.used end,
    b.budget,
    case when now() >= b.window_start + make_interval(secs => b.window_seconds)
         then b.budget else greatest(b.budget - b.used, 0) end,
    b.window_start,
    greatest(
      extract(epoch from (b.window_start + make_interval(secs => b.window_seconds) - now()))::int,
      0
    ),
    -- İlgili cooldown (varsa): scope'un sağlayıcı kısmıyla eşleşen kayıt.
    (select c.blocked_until from public.api_cooldowns c
      where c.provider = split_part(b.scope, ':', 1)
        and c.blocked_until > now())
  from public.api_budgets b
  order by b.scope;
$function$;

-- ── budget_reset: elle sıfırlama (ceza bitince / bakım) ────────────────────

create or replace function public.budget_reset(p_scope text default null)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_count integer;
begin
  if auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  update public.api_budgets
     set used = 0, window_start = now(), updated_at = now()
   where p_scope is null or scope = p_scope;

  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;

-- ── İzinler (kural-veritabani-islemleri.md §4) ─────────────────────────────
-- Yalnız service_role: bütçe sayacı worker'ın iç işidir, tarayıcı görmez.
-- `budget_status` admin paneli için authenticated'a da açılır (yalnız okur).

grant execute on function public.budget_check_and_consume(text, integer) to service_role;
grant execute on function public.budget_reset(text)                      to service_role;
grant execute on function public.budget_status()                         to authenticated, service_role;
