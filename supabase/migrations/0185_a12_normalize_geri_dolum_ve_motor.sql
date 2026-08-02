-- ============================================================================
-- 0185 — A12: normalize etiketlerin geri dolumu + eşleşme motoruna girişi
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P5
-- Plan maddesi: *"A12 — ~31 normalize etiketin entegrasyonu"*
-- Plan notu (P4): *"⏳ Motor entegrasyonu (P5) kaldı: normalize çıktı
-- üretiliyor ama henüz eşleşme skoruna girmiyor."*
--
-- ── ÖNCE BULUNAN SORUN (2026-08-02) ────────────────────────────────────────
-- Parser `normalized_genres` üretiyor (account_data_parser.py, 12 test) AMA
-- canlıda alan **NULL**: ZIP parser yazıldıktan sonra yeniden işlenmedi.
-- Motoru boş alana bağlamak sessizce hiçbir şey yapmazdı — "çalışıyor" görünüp
-- etkisiz kalan tam da §4.1'in uyardığı durum.
--
-- Bu yüzden migration İKİ iş yapar:
--   1. Mevcut `music_labels`'tan normalize etiketleri SQL tarafında üret
--      (parser'ın Python haritasıyla birebir aynı 17 eşleme)
--   2. Eşleşme skoruna dördüncü bileşen olarak kat
--
-- ── A12 GERÇEKTEN YENİ BİLGİ Mİ? (ölçüldü) ─────────────────────────────────
-- Kullanıcının tür vektöründe 50 tür var; A12'nin 17 etiketinden 11'i zaten
-- orada. Ama **6'sı vektörde HİÇ YOK**:
--     classical · electronic · emo · indie · oldies · soundtrack
-- Bunlar dinleme kaydımızda tür etiketi eksik olan şarkılardan geliyor —
-- Spotify biliyor, biz bilmiyoruz. Yani A12 tekrar değil, tamamlayıcı sinyal.
-- (Ölçüm olmasaydı "zaten var, gereksiz" diye atlanabilirdi.)
--
-- ── AĞIRLIK NEDEN DÜŞÜK (0.10) ─────────────────────────────────────────────
-- Bu etiketler İKİLİ (bir tür ya var ya yok) — kaç kez dinlendiği bilgisi yok.
-- Dinleme ağırlıklı vektör çok daha zengin; A12 onu EZMEMELİ, tamamlamalı.
--
-- ⚠ 0.10 bir kalibrasyon parametresi, sabit değil. Bugün TEK kullanıcının
-- verisiyle seçildi; gerçek kullanıcı sayısı artınca yeniden ölç (§6.1).
--
-- ── ⚠ AĞIRLIK NEDEN KOŞULLU (uygulamadan önce SİMÜLE EDİLDİ) ───────────────
-- İlk tasarım sabit ağırlıktı: 0.40/0.30/0.30 → 0.36/0.27/0.27 + 0.10*A12.
-- Uygulamadan önce ölçtüm ve karar değişti:
--
--   Inferences verisi olan kullanıcı        : 1
--   Ağırlığı olan (eşleşebilir) kullanıcı   : 33
--   İKİ tarafında da Inferences olan çift   : 0    ← kritik
--
-- Yani `s_infer` bugün HER çiftte 0. Sabit ağırlık, s_core'un %10'unu her
-- çiftte sıfırla çarpardı — simülasyonda tüm skorlar tam %10 düştü:
--     Uğur×Ferzan  0,3220 → 0,2898
--     Yankı×Ferzan 0,2820 → 0,2538
-- Sıralama korunuyor ama bütün eşleşmeler karşılıksız zayıflıyordu.
--
-- ÇÖZÜM: ağırlık koşullu. A12 yalnız İKİ tarafta da etiket varsa devreye
-- girer; yoksa eski 0.40/0.30/0.30 dağılımı aynen korunur. Veri yayıldıkça
-- kendiliğinden etkinleşir — bugün zarar vermez, yarın hazır bekler.
--
-- (Bu, "veri yoksa özellik yok" ilkesinin motor tarafındaki karşılığı:
--  olmayan sinyal nötr olmalı, cezalandırıcı değil.)
--
-- Geri alınabilirlik: bir UPDATE (yalnız NULL alan doldurur, veri silmez) +
-- CREATE OR REPLACE. Skorlar bir sonraki match_batch turunda yenilenir.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1) Ham etiketten Rosso tür anahtarına — parser ile BİREBİR aynı harita
-- ─────────────────────────────────────────────────────────────────────────────
-- ⚠ İki yerde yaşayan bir eşleme: burada ve account_data_parser.py'de.
-- Bilinçli tekrar — parser yeni ZIP'i işlerken, bu fonksiyon mevcut kaydı
-- düzeltirken kullanılır. Biri değişirse DİĞERİ DE değişmeli.
create or replace function public.inference_label_to_genre(p_label text)
returns text
language sql
immutable
set search_path = public
as $$
  select case lower(trim(split_part(p_label, '|', 3)))
    when 'pop'         then 'pop'
    when 'rock'        then 'rock'
    when 'metal'       then 'metal'
    when 'punk'        then 'punk'
    when 'indie'       then 'indie'
    when 'trap'        then 'trap'
    when 'hip-hop'     then 'hip-hop'
    when 'r&b'         then 'r&b'
    when 'soul'        then 'soul'
    when 'blues'       then 'blues'
    when 'jazz'        then 'jazz'
    when 'folk'        then 'folk'
    when 'classical'   then 'classical'
    when 'edm'         then 'electronic'
    when 'emo'         then 'emo'
    when 'soundtrack'  then 'soundtrack'
    when 'eras oldies' then 'oldies'
    -- "Music | Music" tautolojisi ve bilinmeyen: tür değil, kova.
    else null
  end
$$;

comment on function public.inference_label_to_genre(text) is
  'A12 — Spotify Inferences etiketi → Rosso tür anahtarı. '
  'account_data_parser.py:_INFERENCE_GENRE_MAP ile BİREBİR aynı olmalı.';

grant execute on function public.inference_label_to_genre(text) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2) GERİ DOLUM — mevcut kayıtlarda normalized_genres'i üret
-- ─────────────────────────────────────────────────────────────────────────────
-- Yalnız eksik olanı doldurur: zaten dolu olan kaydın üstüne YAZMAZ.
-- İki kez çalışsa da aynı sonucu verir (idempotent).
update public.user_export_signals s
set signal_data = s.signal_data || jsonb_build_object(
      'normalized_genres',
      coalesce((
        select jsonb_agg(distinct g order by g)
        from jsonb_array_elements_text(s.signal_data->'music_labels') l(label)
        cross join lateral public.inference_label_to_genre(l.label) g
        where g is not null
      ), '[]'::jsonb)
    )
where s.signal_source = 'inferences'
  and s.signal_data ? 'music_labels'
  and not (s.signal_data ? 'normalized_genres'
           and jsonb_typeof(s.signal_data->'normalized_genres') = 'array');

-- ─────────────────────────────────────────────────────────────────────────────
-- 3) A12 örtüşme skoru — iki kullanıcının çıkarım etiketleri ne kadar örtüşüyor
-- ─────────────────────────────────────────────────────────────────────────────
-- Jaccard benzerliği: |kesişim| / |birleşim|. İkili etiketler için doğru ölçü —
-- kosinüs burada anlamsız olurdu (ağırlık yok, hepsi 1).
--
-- ⚠ **NULL ile 0 ayrı şeydir** ve bu ayrım burada kritiktir:
--     NULL = taraflardan birinde etiket YOK → sinyal ölçülemez, ağırlık verme
--     0    = ikisinde de etiket VAR ama hiç örtüşmüyor → gerçek bir bulgu
-- İkisini 0'da birleştirseydim "veri yok" ile "hiç benzemiyor" aynı muameleyi
-- görür, veri eksikliği düşük skor olarak cezalandırılırdı.
create or replace function public.inference_genre_overlap(a uuid, b uuid)
returns real
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  set_a text[];
  set_b text[];
  n_inter int;
  n_union int;
begin
  select array(select jsonb_array_elements_text(signal_data->'normalized_genres'))
  into set_a
  from public.user_export_signals
  where user_id = a and signal_source = 'inferences';

  select array(select jsonb_array_elements_text(signal_data->'normalized_genres'))
  into set_b
  from public.user_export_signals
  where user_id = b and signal_source = 'inferences';

  -- Biri bile yoksa sinyal ÖLÇÜLEMEZ → NULL (0 değil!). Çağıran taraf
  -- NULL görünce A12'ye ağırlık vermez, eski dağılıma döner.
  if set_a is null or set_b is null
     or array_length(set_a, 1) is null or array_length(set_b, 1) is null then
    return null;
  end if;

  select count(*) into n_inter
  from (select unnest(set_a) intersect select unnest(set_b)) x;

  select count(*) into n_union
  from (select unnest(set_a) union select unnest(set_b)) y;

  -- İkisi de boş dizi: veri var ama içi boş — yine ölçülemez.
  if n_union = 0 then
    return null;
  end if;

  -- Buradan sonra 0 dönerse GERÇEK bir bulgudur: etiketler var, örtüşme yok.
  return (n_inter::real / n_union::real);
end;
$$;

comment on function public.inference_genre_overlap(uuid, uuid) is
  'A12 — iki kullanıcının Spotify çıkarım etiketleri arasındaki Jaccard '
  'benzerliği. İkili etiketler için kosinüs değil Jaccard doğru ölçü. '
  '⚠ NULL = taraflardan birinde etiket yok (ölçülemez); 0 = etiketler var '
  'ama örtüşmüyor. Çağıran bu ikisini AYIRMALI.';

grant execute on function public.inference_genre_overlap(uuid, uuid) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4) Eşleşme skoruna kat — 0181'in güven ağırlığı KORUNARAK
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.pair_match_score(a uuid, b uuid)
returns table(
  raw_score real,
  now_overlap real,
  evergreen_overlap real,
  shared_rare jsonb,
  shared_artist_count integer,
  shared_track_count integer
)
language plpgsql
stable
set search_path to 'public'
as $function$
DECLARE
  s_now      REAL;
  s_ever     REAL;
  s_song     REAL;
  s_artist   REAL;
  s_genre    REAL;
  s_infer    REAL;
  s_behav    REAL;
  s_core     REAL;
  rare       JSONB;
  n_artists  INT;
  n_tracks   INT;
  confidence REAL;
  k_conf CONSTANT REAL := 50.0;
BEGIN
  s_now  := public.strip_overlap(a, b, false);
  s_ever := public.strip_overlap(a, b, true);
  s_song := (s_now + s_ever) / 2.0;

  SELECT COALESCE(
    (SELECT sqrt(sum(wa.w * wb.w)) FROM
       (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=a GROUP BY artist) wa
       JOIN
       (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=b GROUP BY artist) wb
       USING (artist))
    / NULLIF(sqrt(
        (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id=a) *
        (SELECT sum(final_weight) FROM public.user_track_weights WHERE user_id=b)), 0),
  0)::real INTO s_artist;

  SELECT public.genre_cosine(ga.vector, gb.vector)
  INTO s_genre
  FROM public.user_genre_vectors ga, public.user_genre_vectors gb
  WHERE ga.user_id=a AND gb.user_id=b;
  s_genre := COALESCE(s_genre, 0);

  -- A12 (0185): Spotify'ın kendi tür çıkarımı. Dinleme vektöründe HİÇ olmayan
  -- türleri taşır (ölçüm: 17 etiketin 6'sı vektörde yok) — tekrar değil,
  -- tamamlayıcı. Kullanıcıya gösterilmez, yalnız motor yakıtı.
  --
  -- ⚠ COALESCE YOK: NULL burada "ölçülemedi" demek ve öyle kalmalı.
  s_infer := public.inference_genre_overlap(a, b);

  s_behav := public.behavior_similarity(a, b);

  -- ── KOŞULLU AĞIRLIK ──────────────────────────────────────────────────────
  -- A12 ölçülebildiyse %10 pay alır ve diğer üçü orantılı olarak %90'a
  -- sıkışır (birbirlerine göre oranları KORUNUR: 0.40/0.30/0.30 → 36/27/27).
  -- Ölçülemediyse eski dağılım aynen çalışır.
  --
  -- Bugün canlıda İKİ tarafı da etiketli çift YOK (ölçüldü) → pratikte her
  -- çift `else` dalına düşer. Veri yayıldıkça kendiliğinden etkinleşir.
  IF s_infer IS NOT NULL THEN
    s_core := 0.36*s_song + 0.27*s_artist + 0.27*s_genre + 0.10*s_infer;
  ELSE
    s_core := 0.40*s_song + 0.30*s_artist + 0.30*s_genre;
  END IF;

  SELECT jsonb_agg(artist ORDER BY combined DESC)
  INTO rare
  FROM (
    SELECT wa.artist, (wa.w + wb.w) AS combined
    FROM (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=a GROUP BY artist) wa
    JOIN (SELECT artist, sum(final_weight) AS w FROM public.user_track_weights WHERE user_id=b GROUP BY artist) wb
      USING (artist)
    ORDER BY combined ASC
    LIMIT 3
  ) q;

  SELECT count(*) INTO n_artists
  FROM (SELECT DISTINCT artist FROM public.user_track_weights WHERE user_id=a) wa
  JOIN (SELECT DISTINCT artist FROM public.user_track_weights WHERE user_id=b) wb
    USING (artist);

  SELECT count(*) INTO n_tracks
  FROM (SELECT DISTINCT merge_key FROM public.user_track_weights WHERE user_id=a) ta
  JOIN (SELECT DISTINCT merge_key FROM public.user_track_weights WHERE user_id=b) tb
    USING (merge_key);

  -- ⚠ GÜVEN AĞIRLIĞI (0181) — korunuyor: 4 şarkıda %100 örtüşme tesadüf,
  -- 225 şarkıda %35 örtüşme gerçektir.
  confidence := COALESCE(n_tracks, 0)::real / (COALESCE(n_tracks, 0)::real + k_conf);

  raw_score           := ((0.85*s_core + 0.15*s_behav) * confidence)::real;
  now_overlap          := s_now;
  evergreen_overlap    := s_ever;
  shared_rare          := COALESCE(rare, '[]'::jsonb);
  shared_artist_count  := COALESCE(n_artists, 0);
  shared_track_count   := COALESCE(n_tracks, 0);
  RETURN NEXT;
END;
$function$;

comment on function public.pair_match_score(uuid, uuid) is
  'Eşleşme skoru. GÜVEN AĞIRLIĞI n/(n+50) (0181) + A12 çıkarım örtüşmesi '
  '(0185, KOŞULLU %10 pay). A12 ölçülebilirse 0.36/0.27/0.27/0.10, '
  'ölçülemezse eski 0.40/0.30/0.30. Sabit ağırlık her skoru karşılıksız %10 '
  'düşürürdü (simüle edildi) — çünkü bugün iki tarafı da etiketli çift yok. '
  'Ağırlıklar kalibrasyon parametresi — kullanıcı sayısı artınca YENİDEN ÖLÇ.';

grant execute on function public.pair_match_score(uuid, uuid) to authenticated, service_role;
