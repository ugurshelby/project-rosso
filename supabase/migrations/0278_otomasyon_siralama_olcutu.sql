-- 0278 — Otomasyon kurallarına SIRALAMA ÖLÇÜTÜ (çalma sayısı ⇄ süre)
--
-- Efendim'in kararı (2026-08-14, P4.1): otomasyon sayfasında kullanıcı
-- "en çok dinleme mi en çok süre mi" seçebilmeli.
--
-- Bugün motor SABİT çalma sayısıyla sıralıyor. İki ölçüt farklı listeler
-- üretir: 2 dakikalık bir şarkıyı 40 kez çalmak "çalma sayısı"nda zirve,
-- "süre"de orta sıradır.
--
-- ⚠ VARSAYILAN `plays` — mevcut kuralların davranışı DEĞİŞMEZ. Yeni sütun
--    sessizce başka bir liste üretirse kullanıcı "playlist'im bozuldu" der.

alter table public.auto_playlist_rules
  add column if not exists sort_by text not null default 'plays'
  check (sort_by in ('plays', 'duration'));

comment on column public.auto_playlist_rules.sort_by is
  'Sıralama ölçütü: plays = çalma sayısı (varsayılan, eski davranış) · '
  'duration = toplam dinleme süresi.';

/**
 * `get_top_tracks_for_rule` — sıralama ölçütü parametresi eklendi.
 *
 * 🔴 BU TANIM CANLIDAKİ GÖVDENİN AYNISIDIR, yalnız iki fark:
 *    (1) sona `p_sort_by text default 'plays'` eklendi,
 *    (2) ORDER BY ölçüte göre dallanıyor.
 *
 * Gövde `pg_get_functiondef` ile CANLIDAN okundu, tahmin edilmedi
 * (ders: "RPC sözleşmesi tahmin edilmez" — ilk taslağım 5 parametreli ve
 * dönüşünde `raw_track_name`/`raw_artist_name` olmayan bir imza varsaymıştı;
 * uygulansaydı worker'ı sessizce kırardı).
 *
 * ⚠ Yeni parametrenin varsayılanı olduğu için worker'ın MEVCUT çağrısı
 *    (p_sort_by göndermeyen) hiç değişmeden aynı sonucu üretir. Worker'ın
 *    kuralın `sort_by` değerini okuyup iletmesi AYRI bir iş — Railway deploy'u
 *    Efendim'in onayına bağlı (plan P4.1-worker).
 */
create or replace function public.get_top_tracks_for_rule(
  p_user_id uuid,
  p_from timestamptz,
  p_to timestamptz,
  p_limit integer default 50,
  p_skipped boolean default false,
  p_min_plays integer default null,
  p_hour_from integer default null,
  p_hour_to integer default null,
  p_sort_by text default 'plays'
)
returns table (
  track_id uuid,
  raw_track_name text,
  raw_artist_name text,
  play_count bigint,
  total_ms bigint
)
language sql
stable
security definer
set search_path to 'public'
as $function$
  SELECT
    pe.track_id,
    tr.title AS raw_track_name,
    (CASE WHEN array_length(tr.artists, 1) > 0 THEN tr.artists[1] ELSE NULL END) AS raw_artist_name,
    COUNT(*) AS play_count,
    COALESCE(sum(pe.ms_played), 0) AS total_ms
  FROM public.play_events pe
  JOIN public.tracks tr ON tr.id = pe.track_id
  WHERE pe.user_id = p_user_id
    AND (p_user_id = auth.uid() OR auth.role() = 'service_role')
    AND pe.played_at >= p_from
    AND pe.played_at <= p_to
    AND pe.incognito_mode = false
    AND (NOT p_skipped OR pe.skipped = true)
    AND (
      p_hour_from IS NULL OR p_hour_to IS NULL
      OR extract(hour FROM pe.played_at AT TIME ZONE 'Europe/Istanbul')::int
         BETWEEN p_hour_from AND p_hour_to
    )
  GROUP BY pe.track_id, tr.title, tr.artists
  HAVING (p_min_plays IS NULL OR COUNT(*) >= p_min_plays)
  ORDER BY
    CASE WHEN p_sort_by = 'duration' THEN COALESCE(sum(pe.ms_played), 0) END DESC NULLS LAST,
    CASE WHEN p_sort_by = 'duration' THEN COUNT(*) END DESC NULLS LAST,
    CASE WHEN p_sort_by <> 'duration' THEN COUNT(*) END DESC NULLS LAST,
    CASE WHEN p_sort_by <> 'duration' THEN COALESCE(sum(pe.ms_played), 0) END DESC NULLS LAST
  LIMIT GREATEST(p_limit, 0);
$function$;

-- Yetki deseni: önce hepsini al, sonra tek tek ver.
revoke all on function public.get_top_tracks_for_rule(uuid, timestamptz, timestamptz, integer, boolean, integer, integer, integer, text) from public, anon;
grant execute on function public.get_top_tracks_for_rule(uuid, timestamptz, timestamptz, integer, boolean, integer, integer, integer, text) to authenticated, service_role;
