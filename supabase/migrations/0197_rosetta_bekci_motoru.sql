-- ============================================================================
-- 0197 — Rosetta: imza çıkarıcı + BEKÇİ motoru (Beta · v2)
-- ============================================================================
-- Plan: docs/plans/05-rosetta-muzik-isletim-sistemi.md §4
--
-- ── NE ─────────────────────────────────────────────────────────────────────
-- 1. rosetta_build_tag_signature  — mihenk taşlarından etiket imzası üretir
-- 2. rosetta_gate                 — tek şarkı × tek playlist → kabul/ret + skor
-- 3. rosetta_suggest              — kütüphaneden aday şarkı önerir (genişletme)
--
-- ── ⚠ NEDEN İMZA (Audio Features yok — 0196 başlığındaki ölçüm) ────────────
-- energy/valence/tempo yok. "Kirli gitar" doğrudan ölçülemez. Bu yüzden imza
-- kullanıcının `is_anchor` işaretlediği şarkılardan ÇIKARILIR:
--   · sanatçı kümesi   %35
--   · tür slotu kümesi %35   (genre_data->slots, ağırlıklı — 0196'da ölçüldü:
--                             28.759 şarkının tamamında slots/weights hizalı)
--   · yıl aralığı      %15   (p25–p75)
--   · süre profili     %15   (medyan ± sapma)
--
-- ⚠ anchor_count = 0 olan etiket SKORA KATILMAZ. Örneksiz etiket kural değil
-- anlatıdır (0196 sözleşmesi). Bu kural gate() içinde ZORLANIR, çağırana
-- bırakılmaz.
--
-- ── ⚠ REDDETME KESİN, KABUL OLASILIKSAL ────────────────────────────────────
-- Bir kırmızı çizgi eşleşirse skor HİÇ hesaplanmaz → doğrudan 'rejected'.
-- Sebep: "asla girmez" bir olasılık değil bir sınırdır. Skora çevrilirse
-- yüksek puanlı bir şarkı kırmızı çizgiyi aşabilir — kullanıcının koyduğu
-- sınırı sistem delmemelidir.
--
-- ── ⚠ SINIF EŞİĞİ (0196 §2) ────────────────────────────────────────────────
-- Koleksiyon/sanatçı arşivinde düşük çeşitlilik ERDEM, tür listesinde KUSUR.
-- Bu yüzden kabul barajı sınıfa göre değişir; tek eşik tüm listelere yanlış.
--
-- ── GERİ ALINABİLİR ────────────────────────────────────────────────────────
-- Yalnız CREATE OR REPLACE FUNCTION. Tablo/veri DEĞİŞMEZ. DROP/DELETE yok.
-- ============================================================================

-- ── 1. Etiket imzası üretici ───────────────────────────────────────────────
-- Girdi: kullanıcının `is_anchor = true` işaretli TRACK annotation'ları.
-- Çıktı: rosetta_tag.signature (jsonb) + anchor_count.
create or replace function public.rosetta_build_tag_signature(
  p_user_id uuid,
  p_tag_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_sig     jsonb;
  v_anchors integer;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  -- Mihenk taşları: bu etiketi taşıyan, is_anchor işaretli ŞARKI kayıtları.
  -- ⚠ Yalnız target_type='track' — sanatçı/playlist anotasyonu imza vermez
  -- (imza şarkı özelliklerinden çıkar; sanatçı zaten kendisi bir boyut).
  with anchor_tracks as (
    select t.id, t.artists, t.release_year, t.duration_ms, t.genre_data
    from public.rosetta_annotation a
    join public.tracks t on t.id = a.target_id
    where a.user_id = p_user_id
      and a.target_type = 'track'
      and a.is_anchor
      and p_tag_key = any(a.tags)
  ),
  -- Sanatçı ağırlıkları: kaç mihenk taşında geçiyor / toplam
  art as (
    select unnest(artists) nm from anchor_tracks where artists is not null
  ),
  art_w as (
    select nm, count(*)::numeric / nullif((select count(*) from art),0) w
    from art group by nm order by count(*) desc limit 12
  ),
  -- Tür slotları: genre_data->slots ağırlıklı (weights hizalı — 0196 ölçümü)
  gen as (
    select sl.val slot,
           coalesce((at.genre_data->'weights'->>((sl.ord-1)::int))::numeric, 0.3) w
    from anchor_tracks at
    cross join lateral jsonb_array_elements_text(at.genre_data->'slots')
                       with ordinality sl(val, ord)
    where at.genre_data is not null
  ),
  gen_w as (
    select slot, sum(w) / nullif((select sum(w) from gen),0) w
    from gen group by slot order by sum(w) desc limit 12
  )
  select jsonb_build_object(
    'artists', coalesce((select jsonb_object_agg(nm, round(w,3)) from art_w), '{}'::jsonb),
    'genres',  coalesce((select jsonb_object_agg(slot, round(w,3)) from gen_w), '{}'::jsonb),
    'year_p25', (select percentile_cont(0.25) within group (order by release_year)
                 from anchor_tracks where release_year is not null),
    'year_p75', (select percentile_cont(0.75) within group (order by release_year)
                 from anchor_tracks where release_year is not null),
    'dur_med',  (select percentile_cont(0.5) within group (order by duration_ms)
                 from anchor_tracks where duration_ms > 0),
    'anchor_n', (select count(*) from anchor_tracks)
  ), (select count(*) from anchor_tracks)
  into v_sig, v_anchors;

  update public.rosetta_tag
     set signature    = v_sig,
         anchor_count = v_anchors,
         computed_at  = now()
   where user_id = p_user_id and tag_key = p_tag_key;

  return v_sig;
end;
$function$;

comment on function public.rosetta_build_tag_signature(uuid, text) is
  'Rosetta: etiket imzasi uretir (0197). Girdi = is_anchor isaretli TRACK anotasyonlari. Audio Features olmadigi icin imza ORNEKTEN cikar. anchor_count=0 ise etiket skorlamaya girmez.';

-- ── 2. Tek şarkının bir etiket imzasına yakınlığı (0..1) ───────────────────
-- Yardımcı: gate() ve suggest() ortak kullanır. Mantık tek yerde kalsın.
create or replace function public.rosetta_track_affinity(
  p_track_id uuid,
  p_signature jsonb
)
returns numeric
language sql
stable
security definer
set search_path = public
as $function$
  with t as (
    select artists, release_year, duration_ms, genre_data
    from public.tracks where id = p_track_id
  ),
  -- Sanatçı örtüşmesi: imzadaki ağırlıkların toplamı (%35)
  a as (
    select coalesce(sum((p_signature->'artists'->>nm)::numeric), 0) s
    from t, unnest(t.artists) nm
    where p_signature->'artists' ? nm
  ),
  -- Tür slotu örtüşmesi (%35)
  g as (
    select coalesce(sum(
             least(coalesce((p_signature->'genres'->>sl.val)::numeric,0),
                   coalesce((t.genre_data->'weights'->>((sl.ord-1)::int))::numeric,0.3))
           ), 0) s
    from t
    cross join lateral jsonb_array_elements_text(t.genre_data->'slots')
                       with ordinality sl(val, ord)
    where t.genre_data is not null
  ),
  -- Yıl aralığı uyumu (%15): p25-p75 içindeyse 1, dışında mesafeyle söner
  y as (
    select case
      when t.release_year is null
        or p_signature->>'year_p25' is null then 0.5
      when t.release_year between (p_signature->>'year_p25')::numeric
                              and (p_signature->>'year_p75')::numeric then 1.0
      else greatest(0, 1 - (least(
             abs(t.release_year - (p_signature->>'year_p25')::numeric),
             abs(t.release_year - (p_signature->>'year_p75')::numeric)) / 15.0))
    end s from t
  ),
  -- Süre profili uyumu (%15): medyandan sapma
  d as (
    select case
      when t.duration_ms is null or t.duration_ms = 0
        or p_signature->>'dur_med' is null then 0.5
      else greatest(0, 1 - abs(t.duration_ms - (p_signature->>'dur_med')::numeric)
                            / nullif((p_signature->>'dur_med')::numeric, 0))
    end s from t
  )
  select round(least(1.0,
      least(1.0, (select s from a)) * 0.35
    + least(1.0, (select s from g)) * 0.35
    + (select s from y)             * 0.15
    + (select s from d)             * 0.15
  ), 4);
$function$;

comment on function public.rosetta_track_affinity(uuid, jsonb) is
  'Rosetta: tek sarkinin bir etiket imzasina yakinligi 0..1 (0197). Agirliklar: sanatci %35, tur %35, yil %15, sure %15. gate() ve suggest() ortak kullanir.';

-- ── 3. BEKÇİ — kabul/ret kararı ────────────────────────────────────────────
create or replace function public.rosetta_gate(
  p_user_id     uuid,
  p_playlist_id uuid,
  p_track_id    uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $function$
declare
  v_con      public.rosetta_constitution%rowtype;
  v_man      jsonb;
  v_rl       jsonb;
  v_reason   text;
  v_score    numeric := 0;
  v_wsum     numeric := 0;
  v_matched  jsonb   := '[]'::jsonb;
  v_sk       jsonb;
  v_tag      public.rosetta_tag%rowtype;
  v_aff      numeric;
  v_w        numeric;
  v_threshold numeric;
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  select * into v_con from public.rosetta_constitution
   where user_id = p_user_id and playlist_id = p_playlist_id;

  if not found then
    return jsonb_build_object('verdict','unknown','score',null,
      'reasons', jsonb_build_array('Bu playlist icin anayasa tanimlanmamis'));
  end if;

  -- ── ADIM 1+2: KIRMIZI ÇİZGİLER (playlist + global manifesto) ────────────
  -- ⚠ Eşleşirse skor HİÇ hesaplanmaz. Kullanicinin koydugu sinir delinmez.
  select payload into v_man from public.rosetta_manifesto where user_id = p_user_id;

  for v_rl in
    select * from jsonb_array_elements(
      coalesce(v_con.red_lines,'[]'::jsonb)
      || coalesce(v_man->'hard_filters','[]'::jsonb))
  loop
    v_reason := null;

    if v_rl->>'type' = 'artist' then
      if exists (select 1 from public.tracks t
                  where t.id = p_track_id and (v_rl->>'value') = any(t.artists)) then
        v_reason := 'Kirmizi cizgi: sanatci "' || (v_rl->>'value') || '"';
      end if;

    elsif v_rl->>'type' = 'genre' then
      if exists (select 1 from public.tracks t
                  where t.id = p_track_id
                    and t.genre_data->'slots' ? (v_rl->>'value')) then
        v_reason := 'Kirmizi cizgi: tur "' || (v_rl->>'value') || '"';
      end if;

    elsif v_rl->>'type' = 'year_before' then
      if exists (select 1 from public.tracks t
                  where t.id = p_track_id
                    and t.release_year < (v_rl->>'value')::int) then
        v_reason := 'Kirmizi cizgi: ' || (v_rl->>'value') || ' oncesi';
      end if;

    elsif v_rl->>'type' = 'year_after' then
      if exists (select 1 from public.tracks t
                  where t.id = p_track_id
                    and t.release_year > (v_rl->>'value')::int) then
        v_reason := 'Kirmizi cizgi: ' || (v_rl->>'value') || ' sonrasi';
      end if;

    elsif v_rl->>'type' = 'tag' then
      if exists (select 1 from public.rosetta_annotation a
                  where a.user_id = p_user_id and a.target_type = 'track'
                    and a.target_id = p_track_id
                    and (v_rl->>'value') = any(a.tags)) then
        v_reason := 'Kirmizi cizgi: etiket "' || (v_rl->>'value') || '"';
      end if;
    end if;

    if v_reason is not null then
      return jsonb_build_object(
        'verdict','rejected','score',0,
        'reasons', jsonb_build_array(v_reason),
        'matched_tags','[]'::jsonb);
    end if;
  end loop;

  -- ── ADIM 3: ARANAN HİS — olasılıksal skor ──────────────────────────────
  for v_sk in select * from jsonb_array_elements(coalesce(v_con.seeking,'[]'::jsonb))
  loop
    select * into v_tag from public.rosetta_tag
     where user_id = p_user_id and tag_key = (v_sk->>'tag');

    -- ⚠ Orneksiz etiket skora KATILMAZ (0196 sozlesmesi, burada ZORLANIR)
    continue when not found or v_tag.anchor_count = 0 or v_tag.signature is null;

    v_w   := coalesce((v_sk->>'weight')::numeric, 1.0);
    v_aff := public.rosetta_track_affinity(p_track_id, v_tag.signature);

    v_score := v_score + v_aff * v_w;
    v_wsum  := v_wsum + v_w;

    if v_aff >= 0.35 then
      v_matched := v_matched || jsonb_build_object('tag', v_tag.tag_key,
                                                   'label', v_tag.label,
                                                   'affinity', v_aff);
    end if;
  end loop;

  -- Hicbir kullanilabilir etiket yoksa: karar verilemez, ret DEGIL.
  if v_wsum = 0 then
    return jsonb_build_object('verdict','unknown','score',null,
      'reasons', jsonb_build_array(
        'Skorlanabilir etiket yok - aranan hisler icin mihenk tasi sarki isaretleyin'),
      'matched_tags','[]'::jsonb);
  end if;

  v_score := round(100 * v_score / v_wsum);

  -- ── ADIM 4: SINIF EŞİĞİ (0196 §2) ──────────────────────────────────────
  -- Koleksiyon/sanatci arsivi: kullanici zaten kasitli sectigi icin baraj
  -- DUSUK (sistem kullanicinin secimine karismaz).
  -- Tur listesi: prodüksiyon kalibi onemli, baraj YUKSEK.
  -- Dinamik: zamansal akis onemli, ic tutarlilik aranmaz → en dusuk.
  v_threshold := case v_con.class
    when 'genre'      then 55
    when 'mood'       then 45
    when 'activity'   then 45
    when 'artist'     then 35
    when 'collection' then 35
    when 'dynamic'    then 25
    else 45 end;

  return jsonb_build_object(
    'verdict',    case when v_score >= v_threshold then 'accepted'
                       when v_score >= v_threshold - 15 then 'weak'
                       else 'rejected' end,
    'score',      v_score,
    'threshold',  v_threshold,
    'class',      v_con.class,
    'matched_tags', v_matched,
    'reasons',    case when v_score >= v_threshold
                       then jsonb_build_array('Aranan hisle ortusuyor')
                       when v_score >= v_threshold - 15
                       then jsonb_build_array('Sinirda - elle karar verin')
                       else jsonb_build_array('Aranan hisle yeterince ortusmuyor') end);
end;
$function$;

comment on function public.rosetta_gate(uuid, uuid, uuid) is
  'Rosetta BEKCI (0197): tek sarki x tek playlist -> accepted|weak|rejected|unknown. Kirmizi cizgi eslesirse skor HIC hesaplanmaz. Esik SINIFA gore degisir. Orneksiz etiket skora katilmaz.';

-- ── 4. GENİŞLETME — aday şarkı önerici ─────────────────────────────────────
-- Kullanicinin DINLEDIGI ama listede OLMAYAN sarkilardan bekciden gecenler.
-- ⚠ Dis kaynaktan oneri YOK — yalniz kullanicinin kendi kutuphanesi.
create or replace function public.rosetta_suggest(
  p_user_id     uuid,
  p_playlist_id uuid,
  p_limit       integer default 25
)
returns table (
  track_id    uuid,
  title       text,
  artist_name text,
  play_count  bigint,
  score       numeric,
  verdict     text
)
language plpgsql
stable
security definer
set search_path = public
as $function$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  -- ⚠ BU SÜRÜM 42702 "track_id is ambiguous" ile PATLIYOR — düzeltmesi
  -- 0198_fix_rosetta_suggest_ambiguous.sql'de. Uygulanmış migration
  -- düzenlenmez (CLAUDE.md §4.4); dosya tarihsel kayıt olarak kalır.
  return query
  with mevcut as (
    select pt.track_id from public.playlist_tracks pt where pt.playlist_id = p_playlist_id
  ),
  -- Aday havuzu: en cok dinlenen, listede olmayan sarkilar.
  -- ⚠ 'unknown' reason_start ELENIR (memory: play-events-unknown-gurultu-filtresi)
  -- ve 30 sn alti dinleme sayilmaz - gercek dinleme olmayan kayit aday olmamali.
  aday as (
    select pe.track_id, count(*) n
    from public.play_events pe
    where pe.user_id = p_user_id
      and coalesce(pe.reason_start,'') <> 'unknown'
      and pe.ms_played >= 30000
      and pe.track_id not in (select track_id from mevcut)
    group by pe.track_id
    having count(*) >= 3
    order by count(*) desc
    limit 400            -- bekci pahali; havuzu once daralt
  )
  select a.track_id, t.title, t.artists[1], a.n,
         (g.res->>'score')::numeric,
         g.res->>'verdict'
  from aday a
  join public.tracks t on t.id = a.track_id
  cross join lateral (select public.rosetta_gate(p_user_id, p_playlist_id, a.track_id) res) g
  where g.res->>'verdict' in ('accepted','weak')
  order by (g.res->>'score')::numeric desc nulls last, a.n desc
  limit p_limit;
end;
$function$;

comment on function public.rosetta_suggest(uuid, uuid, integer) is
  'Rosetta GENISLETME (0197): kullanicinin dinledigi ama listede olmayan sarkilardan bekciden gecenler. Dis kaynak YOK. unknown/30sn-alti kayitlar elenir. Havuz 400 ile sinirli (bekci pahali).';

-- ── 5. İzinler (CLAUDE.md §4.5) ────────────────────────────────────────────
grant execute on function public.rosetta_build_tag_signature(uuid, text) to authenticated, service_role;
grant execute on function public.rosetta_track_affinity(uuid, jsonb)     to authenticated, service_role;
grant execute on function public.rosetta_gate(uuid, uuid, uuid)          to authenticated, service_role;
grant execute on function public.rosetta_suggest(uuid, uuid, integer)    to authenticated, service_role;
