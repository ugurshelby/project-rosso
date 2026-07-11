-- FAZ RAPOR-1 — Katalog dolgusu: ISRC + duration_ms + album + release_year
--
-- ── NEDEN (NotebookLM raporu + canlı ölçüm, 2026-07-12) ──
--
-- 1) ISRC = %2,5 (292/11.691). Taşıma kodumuz ÖNCE ISRC arıyor
--    (`search?q=isrc:...`), bulamazsa isim+sanatçı BULANIK aramasına düşüyor.
--    Yani pratikte TÜM taşıma en zayıf yolla yapılıyor.
--    Ama spotify_id = %99,8 (11.668/11.691) → ISRC çekilebilir.
--    Rapor doğruladı: `external_ids.isrc` Development Mode'da DA dönüyor,
--    ve batch endpoint (GET /v1/tracks?ids=, 50'lik) çalışıyor → 234 istek.
--
-- 2) duration_ms = 11.692/11.692 NULL.
--    ⚠ RAPOR YANILDI: "duration_ms = 0 → çalınamaz içerik" dedi. Ama değer
--    0 DEĞİL, NULL. Yani veri hiç yazılmamış — Spotify sorunu değil, BİZİM
--    kodumuzun sorunu.
--    Kök neden (bulundu): `insert_tracks_batch` RPC'si duration_ms/album/
--    release_year yazmaya HAZIR, ama export_runner.py payload'a bu alanları
--    HİÇ KOYMUYOR (sadece spotify_id/title/artists/spotify_artist_ids gönderiyor).
--    Zaten ZIP export'u da bu alanları vermiyor — yalnız ms_played (dinlenen süre)
--    var, duration_ms (şarkının tam süresi) yok.
--
-- Dördü de AYNI endpoint'ten gelir → tek işte dört sorun çözülür.
--
-- Bu migration yalnız TAKİP altyapısını kurar: hangi track denendi, hangisi
-- kalıcı başarısız. Dolgunun kendisi worker'da (app/pipeline/catalog_backfill.py).

-- Denendi ama Spotify'da bulunamadı (silinmiş/bölgesel) → sonsuz retry YOK.
-- genre_lookup_failed_at ile aynı desen (0043).
alter table public.tracks
  add column if not exists catalog_backfill_at timestamptz;

comment on column public.tracks.catalog_backfill_at is
  'RAPOR-1: Spotify /v1/tracks dolgusu bu track için DENENDİ (başarılı ya da kalıcı başarısız). NULL = hiç denenmedi. Sonsuz retry koruması — genre_lookup_failed_at deseni.';

-- Dolgu kuyruğu: spotify_id var + (isrc VEYA duration_ms eksik) + hiç denenmemiş.
-- Kısmi indeks → kuyruk sorgusu 11.691 satır taramaz.
create index if not exists tracks_catalog_backfill_queue_idx
  on public.tracks (created_at)
  where catalog_backfill_at is null
    and spotify_id is not null
    and (isrc is null or duration_ms is null);

-- ─────────────────────────────────────────────────────────────────────────────
-- Toplu yazım RPC — 50'lik batch tek çağrıda.
--
-- COALESCE ile yazar: Spotify bir alanı vermezse MEVCUT değer korunur
-- (dolgu asla veri SİLMEZ).
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.apply_catalog_backfill(p_rows jsonb)
returns int
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_count int;
begin
  -- service_role'a özel: bu RPC yalnız worker'dan çağrılır.
  if auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  with src as (
    select
      (r->>'spotify_id')::text    as spotify_id,
      nullif(r->>'isrc', '')      as isrc,
      (r->>'duration_ms')::int    as duration_ms,
      nullif(r->>'album', '')     as album,
      (r->>'release_year')::int   as release_year
    from jsonb_array_elements(p_rows) as r
    where (r->>'spotify_id') is not null
  )
  update public.tracks t
     set isrc         = coalesce(src.isrc, t.isrc),
         duration_ms  = coalesce(src.duration_ms, t.duration_ms),
         album        = coalesce(src.album, t.album),
         release_year = coalesce(src.release_year, t.release_year),
         -- Denendi olarak işaretle: bulunamayan track de buraya gelir
         -- (worker onu isrc=null ile gönderir) → sonsuz retry olmaz.
         catalog_backfill_at = now(),
         updated_at   = now()
    from src
   where t.spotify_id = src.spotify_id;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

comment on function public.apply_catalog_backfill is
  'RAPOR-1: Spotify /v1/tracks batch sonucunu tracks''e yazar (ISRC/duration_ms/album/release_year). COALESCE — dolgu asla veri SİLMEZ. Yalnız service_role.';

revoke execute on function public.apply_catalog_backfill(jsonb) from public, anon, authenticated;
grant execute on function public.apply_catalog_backfill(jsonb) to service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- Yeni cron → pipeline_runs.run_type CHECK'i GÜNCELLENMELİ.
--
-- Bu unutulursa cron ÇALIŞIR ama log yazımı CHECK ihlaliyle sessizce patlar
-- (0056'da bir kez yaşandı — o yüzden burada açıkça yazıyor).
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.pipeline_runs drop constraint if exists pipeline_runs_run_type_check;
alter table public.pipeline_runs add constraint pipeline_runs_run_type_check
  check (run_type = any (array[
    'export','enrichment','spotify_recently_played','playlist_refresh',
    'nightly_sync','ytmusic_liked','ytmusic_history','taste_refresh',
    'recap_refresh','auto_playlist',
    'catalog_backfill'   -- YENİ
  ]));
