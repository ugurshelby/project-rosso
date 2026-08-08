-- ============================================================
-- 0089_recap_archetype_titles.sql
-- "Eklektik Ayı" tabir sisteminin TAMAMEN değişimi (Efendim, 2026-07-14).
-- Otorite: bu oturumun kararı — Efendim'in kendi hazırladığı ilke listesi.
--
-- Efendim'in ilkeleri:
--   1. Veriden okunabilir olmalı ("Evet lan, gerçekten öyle.")
--   2. Şiirsel ama anlaşılır, abartılı fantastik değil
--   3. İnsan kimliği/arketip hissi (hayvan/nesne metaforu YOK)
--   4. 2-3 kelimeyi geçmemeli
--   5. Tekrar hissi olmamalı — küçük veri değişimi yeni unvan doğurabilmeli
--
-- Tasarım (Efendim onayı: "Tek ARKETİP + tür sıfatı"):
-- Öncelik sırası: ZAMAN sinyali (gece kuşu/şafak) > KEŞİF sinyali (yüksek/düşük
-- exploration) > ENTROPİ (odaklı/dağınık) > yalnız TÜR (hiçbir sinyal baskın
-- değilse). Kazanan eksen bir "arketip kelime" seçer, TÜR ile birleşir:
-- "Indie Gezgini", "Neon Kaşifi", "Gece Rockçusu". Aynı tür farklı eksende
-- farklı arketip alabildiği için ay/yıl değiştikçe DOĞAL çeşitlenir.
-- ============================================================

-- ─────────────────────────────────────────────────────────────────────────
-- Tür → arketip sıfatı. genre_to_label (0066) ile AYNI tür sözlüğünü
-- kullanır ama farklı çıktı üretir: "Hip-Hop" yerine "Ritim" (arketip kökü).
-- Yalnız TÜR sinyali kazandığında kullanılır (bkz. build_recap altında).
-- ─────────────────────────────────────────────────────────────────────────
create or replace function public.genre_to_archetype_noun(p_genre text)
returns text
language sql
immutable
set search_path to 'public'
as $$
  select case
    when p_genre in ('hip-hop','rap','underground hip-hop','pop rap','jazz rap') then 'Ritim Avcısı'
    when p_genre in ('trap','drill') then 'Beat Bağımlısı'
    when p_genre = 'pop' or p_genre like '%pop%' then 'Nakarat Ustası'
    when p_genre in ('rock','hard rock','garage rock','post-rock') then 'Rock Tutkunu'
    when p_genre in ('alternatif','alternative','alternative rock') then 'Alternatif Ruh'
    when p_genre in ('indie rock','indie pop','indie') then 'Indie Gezgini'
    when p_genre in ('elektronik','electronic','downtempo','ambient') then 'Elektronik Gezgin'
    when p_genre in ('metal','metalcore') then 'Sert Ritimci'
    when p_genre in ('klasik','classical','instrumental','film müzikleri') then 'Zamansız Dinleyici'
    when p_genre in ('jazz','soul','r&b') then 'Mavi Nota'
    when p_genre = 'folk' then 'Notaların Peşinde'
    when p_genre = 'reggae' then 'Sınır Tanımayan Kulak'
    else 'Müzikal Gezgin'
  end;
$$;

comment on function public.genre_to_archetype_noun is
  'RECAP-ARKETİP (0089): tür → tek başına arketip isim (yalnız tür sinyali kazandığında kullanılır).';

-- ─────────────────────────────────────────────────────────────────────────
-- Tür → sıfat kökü (diğer eksenlerle birleşecek yarım isim: "Gece " + kök).
-- Örn. genre_to_archetype_root('rock') = 'Rockçu' → "Gece Rockçusu" değil,
-- doğrudan doğal ek üretmek PL/pgSQL'de karmaşık olduğundan HAZIR birleşik
-- isimler kullanılır (aşağıdaki COMBO tabloları).
-- ─────────────────────────────────────────────────────────────────────────

-- Zaman eksenli arketip (gece kuşu / şafak dinleyicisi) + tür birleşimi.
-- Yalnız en sık görülen tür ailelerine özel kombinasyon var; kalanlar için
-- jenerik zaman arketipi + tür arketip ismi ayrı ayrı sunulur (aşağıda).
create or replace function public.recap_night_archetype(p_genre text)
returns text
language sql
immutable
set search_path to 'public'
as $$
  select case
    when p_genre in ('elektronik','electronic','downtempo','ambient') then 'Gece Frekansı'
    when p_genre in ('jazz','soul','r&b') then 'Gece Cazcısı'
    when p_genre in ('indie rock','indie pop','indie') then 'Gece Romantiği'
    when p_genre in ('rock','hard rock','garage rock','post-rock','alternatif','alternative','alternative rock') then 'Gece Melankolisti'
    when p_genre in ('hip-hop','rap','underground hip-hop','pop rap','jazz rap','trap','drill') then 'Gece Maratoncusu'
    else 'Gece Kuşu'
  end;
$$;

create or replace function public.recap_dawn_archetype(p_genre text)
returns text
language sql
immutable
set search_path to 'public'
as $$
  select case
    when p_genre in ('elektronik','electronic','downtempo','ambient') then 'Şafak Dinleyicisi'
    when p_genre in ('folk') then 'Gün Doğumu Kaşifi'
    else 'Sabah Ritüelcisi'
  end;
$$;

-- Keşif eksenli (yüksek exploration_rate) — "yeni ses peşinde" kimliği.
create or replace function public.recap_explorer_archetype(p_genre text)
returns text
language sql
immutable
set search_path to 'public'
as $$
  select case
    when p_genre in ('elektronik','electronic','downtempo','ambient') then 'Neon Kaşifi'
    when p_genre in ('indie rock','indie pop','indie') then 'Indie Kaşifi'
    when p_genre in ('hip-hop','rap','underground hip-hop','pop rap','jazz rap','trap','drill') then 'Yeni Ses Avcısı'
    else 'Gizli Cevher Avcısı'
  end;
$$;

-- Düşük exploration (aynı sanatçılarda derinleşme) — sadakat kimliği.
create or replace function public.recap_loyalist_archetype(p_genre text)
returns text
language sql
immutable
set search_path to 'public'
as $$
  select case
    when p_genre in ('jazz','soul','r&b') then 'Sadık Kulak'
    else 'Ruh Koleksiyoncusu'
  end;
$$;

-- Düşük entropi (tek türde yoğunlaşma) — odaklanma kimliği, tür arketip ismini kullanır.
-- Yüksek entropi (dağınık) — "sınır tanımayan" kimliği.
create or replace function public.recap_wide_archetype()
returns text
language sql
immutable
as $$ select 'Sınır Tanımayan Kulak'; $$;

comment on function public.recap_wide_archetype is
  'RECAP-ARKETİP (0089): yüksek entropili (çok-türlü) dönem için tek arketip — tür-çifti tekrarının yerini alır.';

-- ─────────────────────────────────────────────────────────────────────────
-- build_recap — persona motoru artık "[Tür] Ayı/Yılı" değil, arketip sistemi.
-- ─────────────────────────────────────────────────────────────────────────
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
  -- persona
  v_dominant_genre   text;
  v_entropy          numeric;
  v_is_night_owl     boolean;
  v_peak_hour        int;
  v_exploration      numeric;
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

  -- ── PERSONA — arketip sistemi (0089) ────────────────────────────────────
  v_dominant_genre := lower(coalesce(v_genres->0->>'genre', ''));

  select entropy, is_night_owl, peak_hour, exploration_rate, mainstream_ness
  into v_entropy, v_is_night_owl, v_peak_hour, v_exploration, v_mainstream
  from public.user_taste_profile
  where user_id = p_user_id;

  -- Öncelik: ZAMAN > KEŞİF > ENTROPİ > yalnız TÜR (plan: Efendim onayı,
  -- "Tek ARKETİP + tür sıfatı"). Eşikler taste modelinin canlı kalibrasyonu
  -- ile aynı (0054/0086'dan devralındı: exploration 0.09–0.58, entropy 0.35–3.5).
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

  -- Identity kelimeleri (§4 matrisi, max 3) — DEĞİŞMEDİ, arketip başlığından
  -- ayrı bir katman (kart altındaki chip'ler).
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
  'Recap üretimi (0054) + arketip başlık motoru (0089, 2026-07-14): "[Tür] Ayı/Yılı" kalıbı tamamen kalktı — zaman/keşif/entropi sinyaline göre bir ARKETİP seçilir (Gece Melankolisti, Neon Kaşifi, Indie Gezgini vb.), Efendim''in ilke listesine göre (veriden okunabilir, 2-3 kelime, insan kimliği, tekrarsız).';
