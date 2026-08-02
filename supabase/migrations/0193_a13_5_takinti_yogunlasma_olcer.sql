-- ============================================================================
-- 0193 — A13.5 forward-fix: takıntı YOĞUNLAŞMA ölçer, toplam çalma değil
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P6 (A13.5)
--
-- ── SORUN (0192 uygulandıktan hemen sonra ölçüldü, 2026-08-02) ─────────────
-- 0192'nin `recap_obsession`'ı en çok ÇALINAN şarkıyı seçiyordu ve şunu buldu:
--   "Nightcall — Kavinsky" · 122 çalma · **342 güne yayılmış**
--
-- 342 güne yayılan bir dinleme takıntı DEĞİLDİR — sadakattir. Kart "AHA anı"
-- vaat ediyor; yıl boyunca düzenli dinlenen bir şarkı kimseye "aa!" dedirtmez.
-- Takıntı YOĞUNLAŞMA demektir: kısa sürede saplanıp sonra bırakma.
--
-- ── ÇÖZÜM ──────────────────────────────────────────────────────────────────
-- En çok çalınan 10 aday alınır, her biri için **en yoğun 30 günlük pencere**
-- hesaplanır ve sıralama ona göre yapılır. Eşik: o pencerede ≥15 çalma.
--
-- Aynı veriyle sonuç değişti:
--   ESKİ: Nightcall  · 122 çalma · 342 gün yayılım
--   YENİ: **Sun — Derik Fein** · 98 çalma · 65'i TEK 30 günde (11 Tem'den)
--         → %66 yoğunlaşma. İşte bu bir takıntı.
--
-- ── NEDEN DROP GEREKTİ ─────────────────────────────────────────────────────
-- Dönüş tipine iki sütun eklendi (peak_window_plays, peak_window_start);
-- CREATE OR REPLACE tip değişikliğini kabul etmiyor.
-- §4.4/1 gereği DROP öncesi kontrol edildi:
--   · Fonksiyon 0192'de AYNI GÜN oluşturuldu
--   · Veri tutmuyor (stable, salt okunur)
--   · pg_proc taraması: çağıran başka fonksiyon YOK
--   · Kod taraması: tek referans kendi migration dosyası
-- Yani veri kaybı riski yok; bu bir şema düzeltmesi.

drop function if exists public.recap_obsession(uuid, timestamptz, timestamptz);

create function public.recap_obsession(
  p_user_id uuid, p_from timestamptz, p_to timestamptz
)
returns table(title text, artist text, plays bigint, hours numeric,
              share_pct numeric, first_played timestamptz, last_played timestamptz,
              span_days int, peak_window_plays bigint, peak_window_start date)
language plpgsql stable security definer set search_path to 'public'
as $$
declare
  -- Dönem boyu en az bu kadar çalınmalı ki aday sayılsın.
  min_plays constant int := 30;
  -- En yoğun 30 günlük pencerede en az bu kadar olmalı ki takıntı sayılsın.
  min_window constant int := 15;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with p as (
    select t.title, coalesce(t.artists[1], '') as artist, pe.ms_played, pe.played_at
    from public.play_events pe join public.tracks t on t.id = pe.track_id
    where pe.user_id = p_user_id and pe.played_at >= p_from and pe.played_at < p_to
  ),
  toplam as (select count(*)::numeric as n from p),
  -- Aday havuzu: en çok çalınan 10. Zirveyi bu sıra BELİRLEMEZ, yalnız
  -- pencere hesabını 10 şarkıyla sınırlar (tüm katalogda pencere taramak pahalı).
  adaylar as (
    select p.title, p.artist, count(*)::bigint as n,
           round(sum(p.ms_played) / 3600000.0, 1) as saat,
           min(p.played_at) as ilk, max(p.played_at) as son
    from p group by p.title, p.artist
    having count(*) >= min_plays
    order by count(*) desc limit 10
  ),
  -- Her aday için en yoğun 30 günlük pencere. Pencere başlangıcı olarak
  -- yalnız o şarkının GERÇEKTEN çalındığı günler denenir — boş günden
  -- başlayan pencere daha iyi olamaz.
  pencereli as (
    select a.title, a.artist, a.n, a.saat, a.ilk, a.son,
           w.pencere_n, w.pencere_bas
    from adaylar a
    cross join lateral (
      select count(*)::bigint as pencere_n, x.gun as pencere_bas
      from (select distinct p3.played_at::date as gun from p p3
            where p3.title = a.title and p3.artist = a.artist) x
      join p p2 on p2.title = a.title and p2.artist = a.artist
                and p2.played_at >= x.gun::timestamptz
                and p2.played_at <  (x.gun + 30)::timestamptz
      group by x.gun
      order by count(*) desc
      limit 1
    ) w
  )
  select pz.title, pz.artist, pz.n, pz.saat,
    round(100.0 * pz.n / nullif((select n from toplam), 0), 2),
    pz.ilk, pz.son,
    (extract(epoch from (pz.son - pz.ilk)) / 86400)::int,
    pz.pencere_n, pz.pencere_bas
  from pencereli pz
  where pz.pencere_n >= min_window
  -- ★ Sıralama YOĞUNLAŞMAYA göre — toplam çalmaya göre değil.
  order by pz.pencere_n desc
  limit 1;
end;
$$;

comment on function public.recap_obsession(uuid, timestamptz, timestamptz) is
  'A13.5 — takıntı kartı. ⚠ YOĞUNLAŞMA ölçer, toplam çalma DEĞİL: 122 çalmanın '
  '342 güne yayılması sadakattir, 30 güne sıkışması takıntı. En yoğun 30 günlük '
  'pencerede ≥15 çalma şartı; altındaysa hiç satır dönmez (kart basılmaz).';

grant execute on function public.recap_obsession(uuid, timestamptz, timestamptz) to authenticated, service_role;
