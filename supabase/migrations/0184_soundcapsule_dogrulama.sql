-- ============================================================================
-- 0184 — A10: SoundCapsule ile veri bütünlüğü doğrulaması
-- ============================================================================
-- Plan: docs/plans/02-zip-verisi-urune-baglama.md → P4 (A10)
-- Plan metni: *"arka plan DOĞRULAMA sinyali; kullanıcıya gösterilmez."*
--
-- ── A10 NE İŞE YARAR ───────────────────────────────────────────────────────
-- YourSoundCapsule.json haftalık kapsüller içerir ve her kapsülde Spotify'ın
-- KENDİ hesapladığı `secondsPlayed` vardır. Bizde ise aynı hafta `play_events`
-- olarak duruyor. İki sayıyı karşılaştırmak, import'umuzun eksik olup
-- olmadığını söyleyen bağımsız bir ölçüdür — kendi verimizi kendi verimizle
-- değil, DIŞ bir referansla sınarız.
--
-- Bu, "{"outcome":"success"} çalışıyor demek değildir" kuralının (§4.1) veri
-- tarafındaki karşılığı: import başarılı döndü diye tam olduğunu bilmeyiz.
--
-- ── İLK ÖLÇÜM (2026-08-02, canlı) ──────────────────────────────────────────
--   hafta        Spotify sn   bizim sn   kapsama
--   2026-05-25       64.562     64.262     %99,5
--   2026-06-01      100.868    100.754     %99,9
--   2026-06-08       61.745     61.699     %99,9
--   2026-06-15       73.926     73.794     %99,8
--   2026-06-22       71.036     26.335     %37,1   ← BEKLENEN, aşağıya bak
--
-- İlk dördü verimizin sağlam olduğunu gösteriyor (%99,5+). Beşinci hafta
-- düşük ÇÜNKÜ streaming history ZIP'i 23 Haziran'da bitiyor; o haftanın
-- kalan 5 günü hiçbir kaynakta yok. Ölçülen boşluk:
--   spotify_export : 2017-11-03 → 2026-06-23  (122.996 kayıt)
--   api_realtime   : 2026-07-02 → bugün       (  1.341 kayıt)
--   → 24 Haz – 1 Tem arası 8 GÜN hiçbir kaynakta yok.
--
-- ⚠ Bu bir hata değil, ZIP ile canlı API arasındaki devir boşluğu. Ama
-- görünmez olması tehlikeliydi: recap "Haziran" derken 5 günü eksik sayıyor
-- ve kimse fark etmiyor. A10 artık bunu ölçülebilir kılıyor.
--
-- ── EŞİK NEDEN %90 ─────────────────────────────────────────────────────────
-- Sağlam haftalar %99,5+ ölçüldü; %90 bolca pay bırakır. Eşiği ölçülen en
-- düşük sağlam değere (99,5) yapıştırmak, normal dalgalanmada yalancı alarm
-- üretirdi. ⚠ Eşik bir SABİT değil: yeni kullanıcı verisi geldikçe yeniden
-- ölç (§6.1 — karar anında yeniden ölç).
--
-- Kullanıcıya GÖSTERİLMEZ. Bu bir operasyon aracıdır: admin paneli ve
-- import sonrası denetim okur.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION. Veri yazılmaz.

create or replace function public.soundcapsule_coverage(p_user_id uuid)
returns table(
  week_start date,
  spotify_seconds bigint,
  our_seconds bigint,
  our_events bigint,
  coverage_pct numeric,
  verdict text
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
  with capsule as (
    select (w->>'date')::date as wk,
           (w->>'secondsPlayed')::bigint as spotify_s
    from public.user_export_signals s,
         lateral jsonb_array_elements(s.signal_data->'stats') w
    where s.user_id = p_user_id
      and s.signal_source = 'sound_capsule'
      and (w->>'date') is not null
  ),
  ours as (
    select c.wk,
           c.spotify_s,
           coalesce(sum(pe.ms_played) / 1000, 0)::bigint as our_s,
           count(pe.id)::bigint as our_n
    from capsule c
    left join public.play_events pe
      on pe.user_id = p_user_id
     -- Kapsül bir HAFTAyı temsil eder: [başlangıç, +7 gün).
     and pe.played_at >= c.wk::timestamptz
     and pe.played_at <  (c.wk + 7)::timestamptz
    group by c.wk, c.spotify_s
  )
  select
    o.wk,
    o.spotify_s,
    o.our_s,
    o.our_n,
    round(100.0 * o.our_s / nullif(o.spotify_s, 0), 1),
    case
      when o.spotify_s = 0 then 'no_reference'
      when o.our_s >= o.spotify_s * 0.90 then 'ok'
      -- Kısmi: veri var ama eksik. Çoğunlukla ZIP kesme noktası.
      when o.our_s > 0 then 'partial'
      else 'missing'
    end
  from ours o
  order by o.wk;
end;
$$;

comment on function public.soundcapsule_coverage(uuid) is
  'A10 — SoundCapsule ile import bütünlüğü doğrulaması. Spotify''nin kendi '
  'haftalık secondsPlayed değeriyle bizim play_events toplamımızı karşılaştırır. '
  'KULLANICIYA GÖSTERİLMEZ (arka plan sinyali). İlk ölçüm 2026-08-02: sağlam '
  'haftalar %99,5+; 24 Haz–1 Tem arası 8 günlük ZIP↔API devir boşluğu bulundu.';

grant execute on function public.soundcapsule_coverage(uuid) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- Operasyon görünümü: hangi kullanıcıda kapsama sorunu var?
-- ─────────────────────────────────────────────────────────────────────────────
-- Admin panelinin okuyacağı özet. Kullanıcı başına tek satır.
--
-- ⚠ §4.3 (~1000 satır kırpması): burada kullanıcı listesi DB tarafında
-- üretiliyor, REST'ten `distinct` çekilmiyor.
create or replace function public.soundcapsule_coverage_audit()
returns table(
  user_id uuid,
  weeks_checked bigint,
  weeks_ok bigint,
  weeks_partial bigint,
  weeks_missing bigint,
  worst_pct numeric
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  -- Yalnız operasyon: kullanıcı verisi değil, sistem sağlığı.
  if auth.role() <> 'service_role' then
    raise exception 'forbidden';
  end if;

  return query
  with capsule as (
    select s.user_id,
           (w->>'date')::date as wk,
           (w->>'secondsPlayed')::bigint as spotify_s
    from public.user_export_signals s,
         lateral jsonb_array_elements(s.signal_data->'stats') w
    where s.signal_source = 'sound_capsule'
      and (w->>'date') is not null
  ),
  ours as (
    select c.user_id,
           c.wk,
           c.spotify_s,
           coalesce(sum(pe.ms_played) / 1000, 0)::bigint as our_s
    from capsule c
    left join public.play_events pe
      on pe.user_id = c.user_id
     and pe.played_at >= c.wk::timestamptz
     and pe.played_at <  (c.wk + 7)::timestamptz
    group by c.user_id, c.wk, c.spotify_s
  )
  select
    o.user_id,
    count(*)::bigint,
    count(*) filter (where o.spotify_s > 0 and o.our_s >= o.spotify_s * 0.90)::bigint,
    count(*) filter (where o.spotify_s > 0 and o.our_s > 0
                       and o.our_s < o.spotify_s * 0.90)::bigint,
    count(*) filter (where o.spotify_s > 0 and o.our_s = 0)::bigint,
    min(round(100.0 * o.our_s / nullif(o.spotify_s, 0), 1))
  from ours o
  group by o.user_id;
end;
$$;

comment on function public.soundcapsule_coverage_audit() is
  'A10 operasyon özeti — kullanıcı başına SoundCapsule kapsama durumu. '
  'service_role''e özel; admin paneli okur. Kullanıcıya gösterilmez.';

grant execute on function public.soundcapsule_coverage_audit() to service_role;
