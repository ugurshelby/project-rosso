-- ============================================================================
-- 0204 — Rosetta bekçi: dönem eğilimi (era_bias) + kırmızı çizgi kaynağı
-- ============================================================================
-- AÇIK İŞ (plan §7 "Kalan", 2026-08-03):
--   `vocal_pref` / `era_bias` manifestoda TUTULUYOR ama motor OKUMUYOR.
--   Kullanıcı ayarı görüp kaydedebilseydi çalıştığını sanırdı — bu yüzden UI'da
--   gizlenmişti. Doğru çözüm gizlemek değil, uygulanabilir olanı UYGULAMAK.
--
-- ── ÖLÇÜM ÖNCE (2026-08-03) ────────────────────────────────────────────────
--   `vocal_pref` → UYGULANAMAZ. `gender` kolonu yalnız `social_profiles`'ta
--     var; o KULLANICILARIN cinsiyeti, şarkıcıların değil. Sanatçı vokal
--     cinsiyeti verisi bu veritabanında YOK. Bu yüzden 0204 onu uygulamaz ve
--     `ManifestoPayload` tipinden de kaldırılır — olmayan veriyi tipte
--     tutmak, ileride birini "var" sanmaya iter.
--   `era_bias`  → UYGULANABİLİR. `tracks.release_year` 27.440/31.648 dolu
--     (%86,7), aralık 1931-2026.
--
-- ── TASARIM KARARI: eğilim ≠ kırmızı çizgi ─────────────────────────────────
-- `era_bias` bir TERCİHTİR, sınır değil. Kırmızı çizgi gibi davransaydı
-- kullanıcı "1990 sonrasını severim" derken 1989 yapımı bir başyapıtı sessizce
-- kaybederdi. Bu yüzden skoru ÇARPAR (0.75), sıfırlamaz. Sert sınır isteyen
-- zaten `year_before`/`year_after` kırmızı çizgisini kullanır.
--
-- ⚠ Yılı BİLİNMEYEN şarkı CEZALANDIRILMAZ (%13,3 = 4.208 şarkı). Eksik veri
-- kullanıcının tercihine aykırılık kanıtı değildir; ceza vermek "verimiz yok"u
-- "sevmiyorsun"a çevirirdi.
--
-- ── EK: kırmızı çizgi gerekçesine KAYNAK eklendi ───────────────────────────
-- Önceden hem playlist hem manifesto çizgisi aynı metni üretiyordu
-- ('Kirmizi cizgi: tur "x"'). Kullanıcı 39 listeden birinde ret görünce
-- sınırı NEREDE koyduğunu bilemiyordu — global mi, bu listeye özel mi?
-- Artık gerekçe kaynağı söylüyor.
--
-- ── GERİ ALINABİLİR ────────────────────────────────────────────────────────
-- Yalnız `create or replace function`. Tablo/kolon/veri DEĞİŞMİYOR.
-- İki kez çalışsa patlamaz.
-- ============================================================================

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
  v_reasons  jsonb;
  v_era_from integer;
  v_era_to   integer;
  v_year     integer;
  v_era_note text := null;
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

  select payload into v_man from public.rosetta_manifesto where user_id = p_user_id;

  -- ── ADIM 1+2: KIRMIZI ÇİZGİLER (playlist + global manifesto) ────────────
  -- ⚠ Eşleşirse skor HİÇ hesaplanmaz. Kullanicinin koydugu sinir delinmez.
  --
  -- ⚠ Kaynak etiketlenir: kullanici 39 listeden birinde ret gorunce sinirin
  -- GLOBAL mi bu listeye OZEL mi oldugunu bilmeli — yoksa yanlis yerde arar.
  for v_rl in
    select value || jsonb_build_object('_kaynak','liste')
      from jsonb_array_elements(coalesce(v_con.red_lines,'[]'::jsonb))
    union all
    select value || jsonb_build_object('_kaynak','manifesto')
      from jsonb_array_elements(coalesce(v_man->'hard_filters','[]'::jsonb))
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
        'reasons', jsonb_build_array(
          v_reason || case when v_rl->>'_kaynak' = 'manifesto'
                           then ' (global manifesto)'
                           else ' (bu listeye ozel)' end),
        'red_line_source', v_rl->>'_kaynak',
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

  -- ── ADIM 3b: DÖNEM EĞİLİMİ (manifesto `era_bias`) ──────────────────────
  -- ⚠ EĞİLİM, SINIR DEĞİL. Skoru çarpar (0.75), sıfırlamaz — "1990 sonrasını
  -- severim" diyen biri 1989 yapımı bir başyapıtı sessizce kaybetmemeli. Sert
  -- sınır isteyen `year_before`/`year_after` KIRMIZI ÇİZGİSİNİ kullanır.
  --
  -- ⚠ Yılı BİLİNMEYEN şarkı cezalandırılmaz (ölçüldü: %13,3 = 4.208 şarkının
  -- yılı yok). Eksik veri, tercihe aykırılık kanıtı değildir.
  v_era_from := nullif(v_man->'era_bias'->>'from','')::int;
  v_era_to   := nullif(v_man->'era_bias'->>'to','')::int;

  if v_era_from is not null or v_era_to is not null then
    select release_year into v_year from public.tracks where id = p_track_id;

    if v_year is not null then
      if (v_era_from is not null and v_year < v_era_from)
         or (v_era_to is not null and v_year > v_era_to) then
        v_score := round(v_score * 0.75);
        v_era_note := 'Donem egilimin disinda (' || v_year || ') - skor dusuruldu';
      end if;
    end if;
  end if;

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

  v_reasons := case when v_score >= v_threshold
                    then jsonb_build_array('Aranan hisle ortusuyor')
                    when v_score >= v_threshold - 15
                    then jsonb_build_array('Sinirda - elle karar verin')
                    else jsonb_build_array('Aranan hisle yeterince ortusmuyor') end;

  if v_era_note is not null then
    v_reasons := v_reasons || to_jsonb(v_era_note);
  end if;

  return jsonb_build_object(
    'verdict',    case when v_score >= v_threshold then 'accepted'
                       when v_score >= v_threshold - 15 then 'weak'
                       else 'rejected' end,
    'score',      v_score,
    'threshold',  v_threshold,
    'class',      v_con.class,
    'matched_tags', v_matched,
    'reasons',    v_reasons);
end;
$function$;

comment on function public.rosetta_gate(uuid, uuid, uuid) is
  'Rosetta BEKCI (0197, era_bias + kirmizi cizgi kaynagi 0204): tek sarki x tek playlist -> accepted|weak|rejected|unknown. Kirmizi cizgi eslesirse skor HIC hesaplanmaz ve gerekce kaynagi (liste/manifesto) soyler. era_bias EGILIMDIR: skoru 0.75 carpar, sifirlamaz; yili bilinmeyen sarki cezalandirilmaz. Esik SINIFA gore degisir. Orneksiz etiket skora katilmaz.';

grant execute on function public.rosetta_gate(uuid, uuid, uuid) to authenticated, service_role;
