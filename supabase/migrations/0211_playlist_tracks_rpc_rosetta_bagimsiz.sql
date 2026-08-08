-- ============================================================================
-- 0211 — `playlist_tracks_page`: Rosetta'dan bağımsız playlist içeriği
-- ============================================================================
-- Rosetta üründen tamamen kaldırılıyor (2026-08-04, Efendim kararı). Ancak
-- mobil uygulama listenin şarkılarını `rosetta_playlist_tracks` (0206) ile
-- okuyordu — o fonksiyon düşünce mobil playlist detayı kırılırdı.
--
-- Bu migration aynı sözleşmeyi Rosetta'ya bağlı olmayan bir adla yeniden
-- kurar. `decision` kolonu ÇIKARILDI: Rosetta karar tablosuna bakıyordu,
-- artık böyle bir kavram yok.
--
-- ⚠ Sıra kolonu adı **`track_pos`** olarak KORUNDU (`position` değil).
-- Mobil istemci bu adı okuyor; değiştirilseydi her satır `i+1`'e düşer,
-- liste sırası sessizce bozulurdu (hata vermeden). Playlist bir DİZİdir.
--
-- ── GERİ ALINABİLİR ────────────────────────────────────────────────────────
-- Yalnız `create or replace function`. Tablo/veri DEĞİŞMİYOR. İdempotent.
-- ============================================================================

create or replace function public.playlist_tracks_page(
  p_user_id     uuid,
  p_playlist_id uuid
)
returns table (
  track_id     uuid,
  title        text,
  artist_name  text,
  image_url    text,
  duration_ms  integer,
  track_pos    integer
)
language sql
stable
security definer
set search_path = public
as $function$
  select t.id, t.title,
         case when array_length(t.artists,1) > 0 then t.artists[1] else null end,
         t.image_url, t.duration_ms, pt.position
  from public.playlist_tracks pt
  join public.tracks t on t.id = pt.track_id
  join public.playlists p on p.id = pt.playlist_id
  where pt.playlist_id = p_playlist_id
    and p.user_id = p_user_id
    and (p_user_id is not distinct from auth.uid() or auth.role() = 'service_role')
  order by pt.position;
$function$;

comment on function public.playlist_tracks_page(uuid, uuid) is
  'Playlist icerigi, sirasiyla. 0206 rosetta_playlist_tracks''in Rosetta''dan bagimsiz halefi; decision kolonu yok. track_pos adi mobil sozlesmesi geregi KORUNDU.';

grant execute on function public.playlist_tracks_page(uuid, uuid) to authenticated, service_role;
