-- ============================================================
-- 0090_recap_archetype_period_scoped.sql
-- Kritik düzeltme (0089'un canlı testinde bulundu, aynı oturum): arketip
-- sinyalleri (entropy/exploration/is_night_owl) user_taste_profile'dan
-- okunuyordu — o tablo TÜM ZAMANLARIN tek satırı, dönem-bazlı değil.
-- Sonuç: 2025'in 12 ayı + yılı hepsi AYNI global sinyali kullandı → hepsi
-- "Ruh Koleksiyoncusu" çıktı (exploration_rate=0.09 her zaman loyalist
-- dalına düşüyordu). Efendim'in "tekrar hissi olmamalı" ilkesini bizzat
-- ihlal etti — kod "çeşitlenir" diyordu ama ölçünce görüldü.
--
-- Çözüm: entropy/exploration/is_night_owl/peak_hour artık DÖNEM İÇİ
-- play_events'ten hesaplanıyor (compute_user_behavioral_signals'ın aynı
-- formülleri, ama v_start_ts/v_end_ts filtresiyle). mainstream_ness hâlâ
-- global tablodan (dönem-bazlı hesaplaması ayrı bir iş, kapsam dışı).
-- ============================================================

create or replace function public.build_recap(
  p_user_id      uuid,
  p_period_type  text,
  p_period_start date,
  p_period_end   date,
  p_period_label text,
  p_status       text default 'live'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recap_id      uuid;
  v_start_ts      timestamptz := p_period_start::timestamptz;
  v_end_ts        timestamptz := (p_period_end + 1)::timestamptz;
  v_total_minutes int;
  v_track_count   int;
  v_artist_count  int;
  v_top_tracks    jsonb;
  v_top_artists   jsonb;
  v_genres        jsonb;
  v_hourly        jsonb;
  v_payload       jsonb;
  -- persona (DÖNEM İÇİ hesaplanır — 0090)
  v_dominant_genre   text;
  v_entropy          numeric;
  v_is_night_owl     boolean;
  v_night_pct        numeric;
  v_peak_hour        int;
  v_exploration      numeric;
  v_period_plays     bigint;
  v_period_unique    bigint;
  v_mainstream       numeric;
  v_fusion_title     text;
  v_identity         text[] := array[]::text[];
  v_frame            text;
  v_days             int;
  v_persona          jsonb;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;
  if p_period_type not in ('month', 'year') then
    raise exception 'invalid period_type: %', p_period_type;
  end if;
  if p_status not in ('live', 'frozen') then
    raise exception 'invalid status: %', p_status;
  end if;

  select
    coalesce(round(sum(pe.ms_played) / 60000.0)::int, 0),
    count(distinct pe.track_id)
  into v_total_minutes, v_track_count
  from public.play_events pe
  where pe.user_id = p_user_id
    and pe.played_at >= v_start_ts
    and pe.played_at <  v_end_ts;

  select coalesce(jsonb_agg(t order by t.rank), '[]'::jsonb) into v_top_tracks
  from (
    select
      row_number() over (order by sum(pe.ms_played) desc) as rank,
      pe.track_id,
      tr.title,
      (case when array_length(tr.artists, 1) > 0 then tr.artists[1] else null end) as artist
    from public.play_events pe
    join public.tracks tr on tr.id = pe.track_id
    where pe.user_id = p_user_id
      and pe.played_at >= v_start_ts
      and pe.played_at <  v_end_ts
    group by pe.track_id, tr.title, tr.artists
    order by sum(pe.ms_played) desc
    limit 5
  ) t;

  select coalesce(jsonb_agg(a order by a.rank), '[]'::jsonb) into v_top_artists
  from (
    select
      row_number() over (order by sum(pe.ms_played) desc) as rank,
      tr.artists[1] as name
    from public.play_events pe
    join public.tracks tr on tr.id = pe.track_id
    where pe.user_id = p_user_id
      and pe.played_at >= v_start_ts
      and pe.played_at <  v_end_ts
      and array_length(tr.artists, 1) > 0
    group by tr.artists[1]
    order by sum(pe.ms_played) desc
    limit 5
  ) a;

  select count(*) into v_artist_count from jsonb_array_elements(v_top_artists);

  select coalesce(jsonb_agg(g order by g.weight desc), '[]'::jsonb) into v_genres
  from (
    select
      lower(genre) as genre,
      round(sum(pe.ms_played) / 60000.0)::int as weight
    from public.play_events pe
    join public.tracks tr on tr.id = pe.track_id
    cross join lateral unnest(tr.genres) as genre
    where pe.user_id = p_user_id
      and pe.played_at >= v_start_ts
      and pe.played_at <  v_end_ts
      and tr.genres is not null
      and genre is not null
      and btrim(genre) <> ''
    group by lower(genre)
    order by sum(pe.ms_played) desc
    limit 8
  ) g;

  select coalesce(jsonb_agg(coalesce(h.mins, 0) order by hours.hr), '[]'::jsonb) into v_hourly
  from generate_series(0, 23) as hours(hr)
  left join (
    select
      extract(hour from pe.played_at at time zone 'Europe/Istanbul')::int as hr,
      round(sum(pe.ms_played) / 60000.0)::int as mins
    from public.play_events pe
    where pe.user_id = p_user_id
      and pe.played_at >= v_start_ts
      and pe.played_at <  v_end_ts
    group by 1
  ) h on h.hr = hours.hr;

  -- ── PERSONA — DÖNEM İÇİ sinyaller (0090) ────────────────────────────────
  v_dominant_genre := lower(coalesce(v_genres->0->>'genre', ''));

  select count(*), count(distinct track_id)
  into v_period_plays, v_period_unique
  from public.play_events
  where user_id = p_user_id
    and played_at >= v_start_ts and played_at < v_end_ts
    and incognito_mode = false;

  if v_period_plays > 0 then
    v_exploration := round(v_period_unique::numeric / v_period_plays, 4);

    select round(
      count(*) filter (where extract(hour from played_at at time zone 'Europe/Istanbul') between 0 and 5)::numeric
      / v_period_plays, 4)
    into v_night_pct
    from public.play_events
    where user_id = p_user_id
      and played_at >= v_start_ts and played_at < v_end_ts
      and incognito_mode = false;
    v_is_night_owl := v_night_pct > 0.15;

    select extract(hour from played_at at time zone 'Europe/Istanbul')::int
    into v_peak_hour
    from public.play_events
    where user_id = p_user_id
      and played_at >= v_start_ts and played_at < v_end_ts
      and incognito_mode = false
    group by extract(hour from played_at at time zone 'Europe/Istanbul')
    order by count(*) desc
    limit 1;

    -- Shannon entropi — dönemin tür dağılımından (weight = dakika, v_genres zaten hesaplı).
    select -sum((g.weight::numeric / total.sum_w) * ln(g.weight::numeric / total.sum_w))
    into v_entropy
    from jsonb_to_recordset(v_genres) as g(genre text, weight int),
      (select sum((g2->>'weight')::numeric) as sum_w from jsonb_array_elements(v_genres) g2) as total
    where g.weight > 0 and total.sum_w > 0;
  end if;

  -- mainstream_ness hâlâ global (dönem-bazlı hesaplaması ayrı iş, kapsam dışı).
  select mainstream_ness into v_mainstream
  from public.user_taste_profile
  where user_id = p_user_id;

  -- Öncelik: ZAMAN > KEŞİF > ENTROPİ > yalnız TÜR (Efendim onayı: "Tek
  -- ARKETİP + tür sıfatı"). Eşikler dönem-içi ölçekte de aynı taste modeli
  -- kalibrasyonunu kullanır (exploration 0.09–0.58, entropy 0.35–3.5).
  if v_total_minutes = 0 then
    v_fusion_title := 'Sessiz ' || (case p_period_type when 'month' then 'Ayı' else 'Yılı' end);
  elsif v_is_night_owl is true then
    v_fusion_title := public.recap_night_archetype(v_dominant_genre);
  elsif v_peak_hour is not null and v_peak_hour < 7 then
    v_fusion_title := public.recap_dawn_archetype(v_dominant_genre);
  elsif v_exploration is not null and v_exploration >= 0.45 then
    v_fusion_title := public.recap_explorer_archetype(v_dominant_genre);
  elsif v_exploration is not null and v_exploration <= 0.15 then
    v_fusion_title := public.recap_loyalist_archetype(v_dominant_genre);
  elsif v_entropy is not null and v_entropy >= 2.0 then
    v_fusion_title := public.recap_wide_archetype();
  elsif v_dominant_genre <> '' then
    v_fusion_title := public.genre_to_archetype_noun(v_dominant_genre);
  else
    v_fusion_title := 'Müzikal Gezgin';
  end if;

  -- Identity kelimeleri — artık AYNI dönem-içi sinyalleri kullanır (önceden
  -- global user_taste_profile'dan okuyordu, aynı "her ay aynı" hatasını
  -- identity chip'lerinde de üretiyordu).
  if v_exploration is not null and v_exploration >= 0.45
     and v_entropy is not null and v_entropy >= 1.5 then
    v_identity := array_append(v_identity, 'Erken Keşifçi');
  end if;
  if v_mainstream is not null and v_mainstream <= 0.40 then
    v_identity := array_append(v_identity, 'Yeraltı Avcısı');
  end if;
  if v_entropy is not null and v_entropy <= 0.6 then
    v_identity := array_append(v_identity, 'Odaklı Dinleyici');
  end if;
  if v_is_night_owl is true then
    v_identity := array_append(v_identity, 'Gece Kuşu');
  end if;
  if v_exploration is not null and v_exploration <= 0.15 then
    v_identity := array_append(v_identity, 'Derin Arşivci');
  end if;
  v_identity := v_identity[1:3];

  v_days := round(v_total_minutes / 1440.0)::int;
  v_frame := case
    when v_total_minutes = 0 then 'Bu dönem sessiz geçti.'
    when v_days >= 1 then format('%s dakika — yaklaşık %s tam gün müzik.', v_total_minutes, v_days)
    else format('%s dakika müzik.', v_total_minutes)
  end;

  v_persona := jsonb_build_object(
    'fusion_title',   v_fusion_title,
    'identity_words', to_jsonb(v_identity),
    'frame_sentence', v_frame
  );

  v_payload := jsonb_build_object(
    'total_minutes',      v_total_minutes,
    'track_count',        v_track_count,
    'artist_count',       v_artist_count,
    'top_tracks',         v_top_tracks,
    'top_artists',        v_top_artists,
    'genre_distribution', v_genres,
    'hourly',             v_hourly,
    'persona',            v_persona
  );

  insert into public.recaps (
    user_id, period_type, period_label, period_start, period_end,
    status, payload, schema_version, generated_at
  )
  values (
    p_user_id, p_period_type, p_period_label, p_period_start, p_period_end,
    p_status, v_payload, 1, now()
  )
  on conflict (user_id, period_type, period_label)
  do update set
    payload      = excluded.payload,
    status       = excluded.status,
    period_start = excluded.period_start,
    period_end   = excluded.period_end,
    generated_at = now()
  returning id into v_recap_id;

  return v_recap_id;
end;
$$;

comment on function public.build_recap is
  'Recap üretimi (0054) + arketip başlık motoru, DÖNEM-BAZLI sinyaller (0090, 2026-07-14): entropy/exploration/is_night_owl artık o AYIN/YILIN kendi play_events''inden — önceki sürüm (0089) global user_taste_profile kullanıyordu, bu da tüm 2025 ayları/yılının AYNI arketipi almasına yol açtı (canlı testte bulundu, "Ruh Koleksiyoncusu" 13/13). mainstream_ness hâlâ global (dönem-bazlı hesaplaması ayrı iş).';
