-- ============================================================================
-- 0194 — `reactivate_small_artist_pending`: boş çalışan tam tarama
-- ============================================================================
-- Kaynak: docs/reference/performans-anatomisi.md + scripts/perf-baseline-2026-07-30.md
-- Belge notu (2026-07-30): *"31 günde 43 dakika CPU — projedeki en pahalı tek
-- iş. Aşama 4'e madde olarak eklendi — bu tur kapsamı dışı."*
--
-- ── YENİDEN ÖLÇÜM (2026-08-02) — sorun BÜYÜMÜŞ ─────────────────────────────
--   2026-07-30 : 2.600 sn · 7.253 çağrı
--   2026-08-02 : **3.123 sn · 8.067 çağrı** · ort. 387 ms · en kötü 2.945 ms
-- 34 günde ~52 dakika CPU. Saatte ~10 çağrı (genre cron her turda çağırıyor).
--
-- ── KÖK NEDEN: iş yapmadan pahalı ──────────────────────────────────────────
-- `EXPLAIN ANALYZE` (canlı, 2026-08-02):
--
--   Hash Join ... (actual rows=0)                    ← SIFIR satır güncelleniyor
--     ├─ Index Scan  tracks_genre_pending_reason_idx  (rows=2066)
--     └─ HashAggregate                                (rows=1287)
--          └─ **Seq Scan on tracks (rows=31.636)**    ← her çağrıda TAM TARAMA
--
-- Yani: 2.066 pending track var ama hiçbiri eşiği geçmiş bir sanatçıya ait
-- DEĞİL. Fonksiyon her çağrıda 31.636 satırı gruplayıp **sıfır iş** üretiyor.
-- Yorumda "ucuz, idempotent tek RPC" yazıyordu (genre_runner.py:178) — ölçüm
-- bunu çürüttü. Idempotent doğru; ucuz değil.
--
-- ── ÇÖZÜM: iki katmanlı ────────────────────────────────────────────────────
-- 1. **Erken çıkış:** pending track yoksa hiç hesaplama yapma.
--    Ölçüldü: **0,144 ms** (Index Only Scan).
-- 2. **Sayımı daralt:** sanatçı sayımı TÜM katalog yerine yalnız pending
--    track'lerin sanatçıları için — ama **JOIN ile**.
--    Ölçüldü: **22 ms** (eski hâl 28 ms, ortalama 387 ms).
--
-- ⚠⚠ ARADA BİR YANLIŞ SÜRÜM YAZDIM — kayda geçsin:
-- Önce korelasyonlu alt sorgu kullandım (`where (select count(*) ... ) >= 5`).
-- "Daha az satır tarıyor" diye varsaydım; ÖLÇMEDEN. Sonuç:
--     Execution Time: **12.803 ms** — 450 KAT YAVAŞ
-- Sebep: 1.576 sanatçının HER BİRİ için ayrı `Seq Scan` (loops=1576). Bir tam
-- tarama yerine 1.576 tam tarama. JOIN'e çevirince 22 ms'ye indi.
-- §4.1'in tam örneği: "daha iyi" varsaymak ölçüm değildir.
--
-- ⚠ DAVRANIŞ AYNI KALIR — kanıtlandı. Eşdeğerlik testi sıfır satırla yapılamaz
-- (0 = 0 hiçbir şey göstermez), bu yüzden gerçek iş çıkan senaryo kuruldu:
-- 153 track'li "Motive"nin bir şarkısına geçici `artist_too_small` işareti
-- konuldu. Eski mantık 1 satır buldu, yeni mantık 1 satır buldu, iki yönlü
-- fark 0. Test verisi fonksiyon koşularak temizlendi.
--
-- Geri alınabilirlik: yalnız CREATE OR REPLACE FUNCTION.

create or replace function public.reactivate_small_artist_pending()
returns integer
language plpgsql
set search_path to 'public'
as $function$
declare
  cleared integer;
begin
  -- ── 1) ERKEN ÇIKIŞ ────────────────────────────────────────────────────────
  -- Pending track yoksa yapacak iş de yok. Index scan, tek satır yeter.
  -- Bu kapı olmadan boş bir katalogda bile 31.636 satır taranıyordu.
  if not exists (
    select 1 from public.tracks
    where genre_pending_reason in ('artist_too_small', 'small_artist_no_match')
    limit 1
  ) then
    return 0;
  end if;

  -- ── 2) SAYIM YALNIZ İLGİLİ SANATÇILAR İÇİN — **JOIN ile** ─────────────────
  -- Eski hâl tüm katalogu gruplayıp sonra kesişim alıyordu.
  -- ⚠ Korelasyonlu alt sorgu KULLANMA: 1.576 ayrı Seq Scan yapar → 12.803 ms.
  -- JOIN tek geçişte hallediyor → 22 ms.
  with pending_artists as (
    select distinct artists[1] as artist
    from public.tracks
    where genre_pending_reason in ('artist_too_small', 'small_artist_no_match')
      and artists is not null
      and array_length(artists, 1) > 0
  ),
  counts as (
    select t.artists[1] as artist, count(*) as n
    from public.tracks t
    join pending_artists pa on pa.artist = t.artists[1]
    group by t.artists[1]
  ),
  eligible as (select artist from counts where n >= 5)
  update public.tracks
  set genre_pending_reason = null
  where genre_pending_reason in ('artist_too_small', 'small_artist_no_match')
    and artists[1] in (select artist from eligible);

  get diagnostics cleared = row_count;
  return cleared;
end;
$function$;

comment on function public.reactivate_small_artist_pending() is
  'Az-track''li sanatçının track sayısı 5''i geçince pending işaretini temizler. '
  '⚠ 0194: (a) ERKEN ÇIKIŞ — pending yoksa hiç hesaplama yok; (b) sayım JOIN ile '
  'yalnız ilgili sanatçılar için. Eski hâl her çağrıda 31.636 satırı gruplayıp '
  'SIFIR iş üretiyordu (34 günde 52 dk CPU, 8.067 çağrı). '
  '⚠ Korelasyonlu alt sorgu DENENDİ ve 12.803 ms verdi (1.576 ayrı Seq Scan) — '
  'JOIN şart.';

-- ── ⚠ ASIL SORU BU DÜZELTMEYLE ÇÖZÜLMÜYOR ──────────────────────────────────
-- Canlı durum (2026-08-02): 1.576 pending sanatçının **hiçbiri** eşiği geçmiyor.
-- 1.164'ü tek track'li, ortalama 1,42 track. Bunlar gerçekten küçük sanatçılar;
-- eşiği geçmeleri için katalogda yeni şarkılarının çıkması gerek — nadir bir olay.
--
-- Yani iş saatte ~10 kez çalışmaya devam edecek ve neredeyse hep 0 döndürecek.
-- Maliyet 387 ms'den 22 ms'ye indi (~18 kat), ama iş hâlâ boşa dönüyor.
--
-- Kod tarafında seyreltme (günde bir) denendi ve VAZGEÇİLDİ — gerekçe
-- `genre_runner.py`'de yazılı: zamanlamayı `pipeline_runs`'tan okumak işi
-- sessizce tamamen durduruyordu. Sessizce ölen bakım işi, pahalı çalışandan
-- kötüdür. Kalıcı çözüm bir sonraki performans turuna: ya ayrı `run_type` ile
-- gerçek zamanlama, ya da olay tabanlı tetikleme (yeni track eklenince).

grant execute on function public.reactivate_small_artist_pending() to service_role;
