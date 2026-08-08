-- FAZ RECAP-DAKIKA — 2026 ZIP+canlı-takip çift sayımı temizliği (2026-07-17)
--
-- ── SORUN (Ferzan araştırmasının yan bulgusu) ──
-- 2026'da ZIP import'u (source='spotify_export') ile canlı takip
-- (source='api_realtime', recently_played_runner) aynı çalmayı ~1 saniyeden
-- kısa aralıkla iki kez yazmış. play_events_dedup_idx (user_id, played_at,
-- track_id) saniyenin altı farklı olduğu için bunu yakalayamıyor.
--
-- Ölçüm: 328 kayıt, toplam 71.456.524 ms (~1.191 dk / ~20 saat) — 2026
-- toplamının ~%4'ü. Yalnız Ferzan'da (tüm DB tarandı, başka kullanıcıda yok).
--
-- Karar (Efendim, 2026-07-17): api_realtime tarafı silinir — spotify_export
-- (ZIP) resmi/eksiksiz kaynak kabul edilir. Tek seferlik, geriye dönük temizlik.
-- Gelecekte tekrar oluşmaması için worker korumasi ayrı (recently_played_runner).

with dups as (
  select id
  from (
    select id, track_id, played_at, source, user_id,
      lag(id) over (partition by user_id, track_id order by played_at) as prev_id,
      lag(played_at) over (partition by user_id, track_id order by played_at) as prev_at,
      lag(source) over (partition by user_id, track_id order by played_at) as prev_src
    from public.play_events
  ) e
  where prev_at is not null
    and played_at - prev_at < interval '5 seconds'
    and source = 'api_realtime' and prev_src = 'spotify_export'
)
delete from public.play_events
where id in (select id from dups);
