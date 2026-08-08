-- 0214 — user_period_pkg'ye görsel alanı: "görsel paketin alanıdır"
--
-- Efendim'in kararı (2026-08-05, plan 08):
--   "Görsel zaten kullanıcının UI'da göreceği paketlerle ilişkili. Eğer o
--    kısımda görsel varsa pakete dahil edilir, bu kadar basit."
--
-- SORUN: `journey_year_pkg.covers` ve `mood_pkg` görsel taşıyor, ama
-- `user_period_pkg` taşımıyordu. Dashboard'un "en çok dinlenen" bölümü bu
-- yüzden her kapak için ayrı `/api/images/track/{id}` isteği atıyordu:
-- görsel DB'de OLSA BİLE en az bir HTTP gidiş-dönüşü bekleniyordu (şelale).
--
-- ÇÖZÜM: URL paketin içinde gelir → `CoverArt src=` yolu devreye girer →
-- observer kurulmaz, istek atılmaz, kapak ilk render'da basılır.
-- Bu EK maliyet değil: paket zaten okunuyordu, alan eklenince mevcut
-- istekler SIFIRLANIYOR.
--
-- ÖLÇÜM (2026-08-05, migration öncesi):
--   top_artists: 136 tekil sanatçının 134'ü `artists` ile eşleşiyor,
--                122'sinin görseli var (%90).
--   Eşleşme `name` ve `name_normalized` ile AYNI sonucu verdi (134);
--   `name_normalized` seçildi — büyük/küçük harf ve boşluk farkına dayanıklı.
--
-- ⚠ Görsel yoksa alan `null` gelir. Bu sorun DEĞİL: UI `src=null` görünce
-- eski lazy yola düşer (mevcut davranış korunur, hiçbir şey kırılmaz).
--
-- Idempotent: CREATE OR REPLACE. Şema değişikliği yok, yalnız fonksiyon gövdesi.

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

  select s.total_ms, s.total_tracks, s.total_artists
    into v_summary
  from public.recap_listening_summary(p_user_id, null, now()) s
  limit 1;

  if v_summary is null then
    return false;
  end if;

  -- Şarkı kapağı: track_id üzerinden doğrudan JOIN (metin eşleşmesi DEĞİL —
  -- id varken başlıkla eşleştirmek kırılgandır).
  select coalesce(
           jsonb_agg(jsonb_build_object(
             'track_id',    t.track_id,
             'title',       t.title,
             'artist_name', t.artist_name,
             'play_count',  t.play_count,
             'total_ms',    t.total_ms,
             'skip_count',  t.skip_count,
             'image_url',   tr.image_url)
             order by t.play_count desc),
           '[]'::jsonb)
    into v_top_tracks
  from public.recap_top_tracks(p_user_id, null, now(), 50) t
  left join public.tracks tr on tr.id = t.track_id;

  -- Sanatçı görseli: `artists` tablosunda id yok, isimle köprü kurulur.
  -- `name_normalized` kullanılır (ölçüm: `name` ile aynı isabet, ama bu
  -- büyük/küçük harf ve baştaki/sondaki boşluğa dayanıklı).
  select coalesce(
           jsonb_agg(jsonb_build_object(
             'artist_name', a.artist_name,
             'play_count',  a.play_count,
             'total_ms',    a.total_ms,
             'image_url',   ar.image_url)
             order by a.play_count desc),
           '[]'::jsonb)
    into v_top_artists
  from public.recap_top_artists(p_user_id, null, now(), 50) a
  left join public.artists ar
    on ar.name_normalized = lower(trim(a.artist_name));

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

-- Fonksiyon izinleri (kural: kural-veritabani-islemleri.md §4).
-- Bu fonksiyonu yalnız cron (service_role) ve kullanıcının kendisi çağırır.
grant execute on function public.build_user_period_pkg(uuid) to authenticated, service_role;
