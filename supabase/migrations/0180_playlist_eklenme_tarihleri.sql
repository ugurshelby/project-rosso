-- ============================================================================
-- 0180 — A1: Playlist şarkılarının eklenme tarihi
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P1 (A1)
--
-- ── ⚠ EŞLEŞTİRME GERÇEĞİ (2026-08-02 ölçüldü) ──────────────────────────────
-- Plan "added_at %100 dolu" diyor ve bu DOĞRU (7.614/7.614). Ama plan bir
-- şeyi söylemiyor: **playlist eşleştirmesi kısmi.**
--
-- `playlist_track_events.playlist_uri` çoğu satırda URI DEĞİL, playlist ADI
-- tutuyor — çünkü Spotify'ın Playlist1.json'ında playlist URI'si YOK
-- (account_data_parser.py:224 bunu açıkça yazıyor: "playlist adı 'playlist_uri'
-- olarak kullanılır"). Bazı playlist adları tesadüfen URI biçiminde olduğu için
-- veri karışık görünüyor.
--
-- Ölçüm — 112 playlist'ten kaçı eşleşiyor:
--   yalnız URI ile          : 13
--   URI + ad ile birlikte   : 30   ← bu RPC'nin yaptığı
--
-- Yani şarkı satırlarının **çoğunda tarih olmayacak.** Bu bir kusur değil,
-- verinin sınırı. UI kuralı: tarih varsa gösterilir, yoksa sütun boş kalır —
-- "bilinmiyor" yazısı basılmaz (plan §Değişmez ilkeler: boş kart yasak;
-- boş etiket de gürültüdür).
--
-- Track eşleşmesi ise güçlü: 7.556/7.614 (%99,2) katalogla eşleşiyor.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION.

create or replace function public.playlist_track_added_dates(
  p_user_id uuid,
  p_playlist_id uuid
)
returns table(
  track_id uuid,
  added_at timestamptz
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if p_user_id is distinct from auth.uid() and auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with pl as (
    select p.name, p.platform_id
    from public.playlists p
    where p.id = p_playlist_id and p.user_id = p_user_id
  )
  select t.id,
         -- Aynı şarkı bir listeye birden çok kez eklenmiş olabilir (çıkarıp
         -- geri koyma). İLK ekleme anlamlıdır: "bunu ne zaman keşfettim".
         min(pte.added_at) as added_at
  from public.playlist_track_events pte
  join pl on (
        pte.playlist_uri = pl.name
     or pte.playlist_uri = 'spotify:playlist:' || pl.platform_id
  )
  join public.tracks t
    on t.spotify_id = replace(pte.track_uri, 'spotify:track:', '')
  where pte.user_id = p_user_id
    and pte.added_at is not null
  group by t.id;
end;
$$;

comment on function public.playlist_track_added_dates(uuid, uuid) is
  'A1 — playlist şarkılarının ilk eklenme tarihi. Eşleştirme URI VEYA ad ile '
  '(Spotify export''unda playlist URI''si yok). Eşleşmeyen listede boş döner.';

grant execute on function public.playlist_track_added_dates(uuid, uuid) to authenticated, service_role;
