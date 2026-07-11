-- FAZ RECAP-R6 — build_journey_arc
--
-- Musical Journey'in üç omurgası (rosso-recap-module.md §10.1):
--   1. KRONOLOJİK AKIŞ    → ilk şarkı → ... → son şarkı
--   2. ZEVK EVRİMİ        → tür profilinin zamandaki kayması (drift)
--   3. DÖNEM OBSESYONLARI → her dönemin takıntıları
--
-- ── Dönem nasıl kesilir? (kritik tasarım kararı) ──
-- Canlı veri (2026-07-11): hip-hop 2019–2024 boyunca ARALIKSIZ baskın. Dönemleri
-- yıl yıl isimlendirseydik "Hip-Hop Dönemi" 6 kez tekrarlanırdı — bu hikâye değil,
-- tekrar. Dönem, tür etiketi DEĞİŞTİĞİNDE kesilir: ardışık aynı-etiketli yıllar tek
-- bir döneme birleşir ("2019–2024 · Hip-Hop Dönemi"). Değişim anlatının kendisidir.

-- ─────────────────────────────────────────────────────────────────────────────
-- Tür → Türkçe etiket. build_recap (0054) içindeki CASE'in TEK OTORİTE hâli.
-- Aynı sözlüğü iki yerde ayrı ayrı yaşatmak drift üretir (bkz. B13: auto_playlist
-- TS'te düzeltildi, Python'da unutuldu). Journey de recap de buradan okur.
-- ─────────────────────────────────────────────────────────────────────────────
-- "Eklektik" bir SIFAT'tır, dönem ADI değil (canlı bulgu 2026-07-11).
-- İlk sürümde entropi eşiği (≥2.0) 2020–2026'nın TAMAMINI "Eklektik" etiketledi →
-- 7 yıl tek döneme çöktü ve 2025'teki gerçek hip-hop→pop kayması GÖRÜNMEZ oldu.
-- "7 yıl eklektiktin" demek, hiçbir şey dememektir. Yüksek entropi zevkin genişlediğini
-- söyler ama kimliği SİLMEZ — niteler: "Eklektik Hip-Hop Dönemi" / "Eklektik Pop Dönemi".
create or replace function public.genre_to_label(p_genre text, p_entropy numeric default null)
returns text
language sql
immutable
set search_path to 'public'
as $$
  with base as (
    select case
      when p_genre is null or p_genre = '' then ''
      when p_genre in ('hip-hop','rap','underground hip-hop','pop rap','jazz rap') then 'Hip-Hop'
      when p_genre in ('trap','drill') then 'Trap'
      when p_genre = 'pop' or p_genre like '%pop%' then 'Pop'
      when p_genre in ('rock','hard rock','garage rock','post-rock') then 'Rock'
      when p_genre in ('alternatif','alternative','alternative rock') then 'Alternatif'
      when p_genre in ('indie rock','indie pop','indie') then 'Indie'
      when p_genre in ('elektronik','electronic','downtempo','ambient') then 'Elektronik'
      when p_genre in ('metal','metalcore') then 'Metal'
      when p_genre in ('klasik','classical','instrumental','film müzikleri') then 'Klasik'
      when p_genre in ('jazz','soul','r&b') then 'Soul'
      when p_genre = 'folk' then 'Folk'
      when p_genre = 'reggae' then 'Reggae'
      else initcap(p_genre)
    end as lbl
  )
  select case
    -- Shannon entropi (canlı aralık 0.35–~3.5, 0-1 DEĞİL). Eşik 0054'te kalibre edildi.
    when p_entropy is not null and p_entropy >= 2.0 and (select lbl from base) <> ''
      then 'Eklektik ' || (select lbl from base)
    when p_entropy is not null and p_entropy >= 2.0 then 'Eklektik'
    else (select lbl from base)
  end;
$$;

comment on function public.genre_to_label is
  'FAZ R6: tür → Türkçe dönem etiketi (§10.5). build_recap (0054) ile TEK sözlük — ikisi ayrışmasın. "Eklektik" SIFAT olarak gelir, dönem adını EZMEZ.';

-- ─────────────────────────────────────────────────────────────────────────────
-- build_journey_arc — üç omurgayı hesaplar, journey_arc'a yazar.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.build_journey_arc(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_payload jsonb;
  v_first jsonb;
  v_last jsonb;
  v_eras jsonb;
  v_total_years int;
  v_biggest_shift jsonb;
begin
  if not (p_user_id = auth.uid() or auth.role() = 'service_role') then
    raise exception 'forbidden';
  end if;

  -- ── 1) KRONOLOJİK AKIŞ: ilk ve son şarkı ──
  select jsonb_build_object(
    'title', t.title, 'artist', t.artists[1], 'played_at', pe.played_at
  ) into v_first
  from play_events pe join tracks t on t.id = pe.track_id
  where pe.user_id = p_user_id
  order by pe.played_at asc limit 1;

  select jsonb_build_object(
    'title', t.title, 'artist', t.artists[1], 'played_at', pe.played_at
  ) into v_last
  from play_events pe join tracks t on t.id = pe.track_id
  where pe.user_id = p_user_id
  order by pe.played_at desc limit 1;

  -- Hiç dinleme yoksa arc üretme (uydurma yok — dürüstlük ilkesi).
  if v_first is null then
    return null;
  end if;

  -- ── 2) ZEVK EVRİMİ + 3) DÖNEM OBSESYONLARI ──
  with yearly_genre as (
    -- Her yılın baskın türü + Shannon entropisi
    select
      date_part('year', pe.played_at)::int as yil,
      g.genre,
      count(*) as n
    from play_events pe
      join tracks t on t.id = pe.track_id
      cross join lateral unnest(t.genres) as g(genre)
    where pe.user_id = p_user_id and t.genres is not null
    group by 1, 2
  ),
  yearly_totals as (
    select yil, sum(n) as total from yearly_genre group by yil
  ),
  yearly_entropy as (
    -- Shannon: -Σ p*ln(p). Yüksek = eklektik yıl.
    select yg.yil,
           -sum((yg.n::numeric / yt.total) * ln(yg.n::numeric / yt.total)) as entropy
    from yearly_genre yg join yearly_totals yt on yt.yil = yg.yil
    group by yg.yil
  ),
  yearly_dominant as (
    select distinct on (yg.yil)
      yg.yil, yg.genre, ye.entropy
    from yearly_genre yg join yearly_entropy ye on ye.yil = yg.yil
    order by yg.yil, yg.n desc
  ),
  labeled as (
    select yil, public.genre_to_label(genre, entropy) as label
    from yearly_dominant
    -- Az veriyle "dönem" ilan etmeyiz (§10.2: ≥20-30 dinleme eşiği)
    where yil in (select yil from yearly_totals where total >= 20)
  ),
  -- Ardışık aynı-etiketli yılları TEK döneme birleştir (gaps-and-islands).
  -- Yoksa "Hip-Hop Dönemi" 6 kez tekrarlanır — hikâye değil, tekrar olur.
  grouped as (
    select yil, label,
           row_number() over (order by yil)
             - row_number() over (partition by label order by yil) as grp
    from labeled
  ),
  eras as (
    select label, min(yil) as start_year, max(yil) as end_year
    from grouped group by label, grp
  ),
  -- Her döneme obsesyonu (en çok dinlenen şarkı) ekle
  eras_with_obsession as (
    select e.label, e.start_year, e.end_year,
      (select jsonb_build_object('title', t.title, 'artist', t.artists[1], 'plays', cnt)
       from (
         select pe.track_id, count(*) as cnt
         from play_events pe
         where pe.user_id = p_user_id
           and date_part('year', pe.played_at) between e.start_year and e.end_year
         group by pe.track_id order by count(*) desc limit 1
       ) top join tracks t on t.id = top.track_id
      ) as obsession
    from eras e
  )
  select
    jsonb_agg(
      jsonb_build_object(
        'label', label,
        'start_year', start_year,
        'end_year', end_year,
        'title', label || ' Dönemi',
        'obsession', obsession
      ) order by start_year
    ),
    count(*)::int
  into v_eras, v_total_years
  from eras_with_obsession;

  -- En büyük kayma: art arda gelen iki dönem arasındaki geçiş
  select jsonb_build_object(
    'from', (v_eras -> (i - 1) ->> 'label'),
    'to',   (v_eras -> i ->> 'label'),
    'year', (v_eras -> i ->> 'start_year')
  ) into v_biggest_shift
  from generate_series(1, coalesce(jsonb_array_length(v_eras), 1) - 1) as i
  order by i desc limit 1;  -- en SON kayma (en taze değişim)

  v_payload := jsonb_build_object(
    'first_track', v_first,
    'last_track', v_last,
    'eras', coalesce(v_eras, '[]'::jsonb),
    'era_count', coalesce(v_total_years, 0),
    'biggest_shift', v_biggest_shift,
    'schema_version', 1
  );

  insert into public.journey_arc (user_id, payload, generated_at)
  values (p_user_id, v_payload, now())
  on conflict (user_id) do update
    set payload = excluded.payload, generated_at = now();

  return v_payload;
end;
$$;

comment on function public.build_journey_arc is
  'FAZ R6: Musical Journey üç omurgası (§10.1) — kronolojik akış, zevk evrimi (dönemler DEĞİŞİMDE kesilir, ardışık aynı tür birleşir), dönem obsesyonları. Dinleme yoksa null döner (uydurma yok).';

revoke execute on function public.build_journey_arc(uuid) from public, anon;
revoke execute on function public.genre_to_label(text, numeric) from public, anon;
grant execute on function public.build_journey_arc(uuid) to authenticated, service_role;
grant execute on function public.genre_to_label(text, numeric) to authenticated, service_role;
