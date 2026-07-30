-- ============================================================================
-- perf-watch.sql — Regresyon alarmı
-- ============================================================================
-- Belge: docs/reference/performans-anatomisi.md §12.5
--
-- NEDEN VAR: Bulgu 2.4-A (`user_era_shift`) **8 ay** yaşadı; `identity_blurb`
-- kolonu hiç yazıcısı olmadan aylarca durdu. İnsan denetimi bunları yakalamıyor.
-- Bu dosya "hangi sorgu hâlâ canlı hesap yapıyor" sorusunu sürekli
-- sorulabilir hâle getirir.
--
-- NASIL ÇALIŞTIRILIR: Supabase SQL Editor'e yapıştır (haftalık).
-- Her sorgu ayrı ayrı çalıştırılabilir.
--
-- ⚠ SAYILARI OKUMA KURALI (belge §"Bu belgeyi nasıl okumalı"):
--   1. `toplam_sn` bir BİRİKİMDİR (istatistik sıfırlanmasından bu yana),
--      tek çağrının süresi DEĞİL. Karar `ort_ms`'e göre verilir.
--   2. Paylaşımlı CPU yüzünden aynı sorgu 165/795/2365 ms ölçülebilir (14 kat).
--      Tek sayıya değil BÜYÜKLÜK SIRASINA bak. Bir RPC'nin 200 → 250 ms
--      çıkması gürültü; 200 → 2000 ms çıkması bulgudur.
-- ============================================================================


-- ─── 1. ANA ALARM: canlı hesap yapan RPC'ler ────────────────────────────────
-- Eşik: ort > 200 ms VE çağrı > 20 (tek seferlik ölçüm gürültüsünü eler).
-- Paketlemeden SONRA bu listede beliren bir RPC = ya paketlenmemiş ya paket bozulmuş.

select
  round(mean_exec_time::numeric, 1)                                as ort_ms,
  calls,
  round(total_exec_time::numeric / 1000, 1)                        as toplam_sn,
  round(max_exec_time::numeric, 1)                                 as en_kotu_ms,
  substring(query from 'public"\."([a-z_]+)"')                     as rpc
from pg_stat_statements
where calls > 20
  and mean_exec_time > 200
  and substring(query from 'public"\."([a-z_]+)"') is not null
order by mean_exec_time desc
limit 25;


-- ─── 2. İSTATİSTİK PENCERESİ ────────────────────────────────────────────────
-- Yukarıdaki `calls` ve `toplam_sn` kaç günlük birikim? Bunu bilmeden
-- "günde kaç kez çağrılıyor" hesaplanamaz.

select
  stats_reset                                                      as sifirlanma,
  round(extract(epoch from (now() - stats_reset)) / 86400, 1)      as gun
from pg_stat_statements_info;


-- ─── 3. TOPLAM YÜK: hangi RPC en çok CPU yiyor ──────────────────────────────
-- Farklı soru: "en yavaş" değil, "toplamda en pahalı". Günde 700 kez çağrılan
-- 400 ms'lik bir RPC, günde 3 kez çağrılan 4000 ms'likten daha pahalıdır.

select
  substring(query from 'public"\."([a-z_]+)"')                     as rpc,
  sum(calls)                                                       as toplam_cagri,
  round(sum(total_exec_time)::numeric / 1000, 1)                   as toplam_sn,
  round(avg(mean_exec_time)::numeric, 1)                           as ort_ms
from pg_stat_statements
where substring(query from 'public"\."([a-z_]+)"') is not null
group by 1
having sum(total_exec_time) > 10000
order by 3 desc
limit 20;


-- ─── 4. PAKET TAZELİĞİ ──────────────────────────────────────────────────────
-- Paketler geldiğinde doldurulacak. Bir paket tablosu güncellenmiyorsa
-- (cron kırılmış, faz geçişi tetiklenmemiş) kullanıcı BAYAT veri görür ve
-- bunu kimse fark etmez — §"Paket yoksa ne olur" kuralının denetimi.
--
-- ⚠ Paket tabloları yazıldıkça bu blok genişletilmeli. Şablon:
--
--   select 'user_taste_pkg' as paket,
--          count(*)                                    as satir,
--          max(updated_at)                             as en_taze,
--          round(extract(epoch from (now() - max(updated_at)))/3600, 1) as saat_once
--   from user_taste_pkg
--   union all
--   ...
--
-- Bugün var olan tek "paket benzeri" yüzey — doğru modelin kanıtı (1,7 ms):

select
  'recaps.payload'                                                 as paket,
  count(*)                                                         as satir,
  count(distinct user_id)                                          as kullanici,
  max(updated_at)                                                  as en_taze
from recaps;


-- ─── 5. FAZ 3+ GERÇEK KULLANICI SAYISI ──────────────────────────────────────
-- Cron bütçesinin tek değişkeni (§Çerçeve). Bu sayı büyüdükçe gece işi
-- doğrusal büyür: ~1,5 sn/kullanıcı × 7 paket.
--   3 kullanıcı ≈ 30 sn 🟢  ·  1.000 ≈ 3 saat 🟡  ·  10.000 ≈ 29 saat 🔴
-- ⚠ `is_test` profilleri buraya GİRMEZ (Efendim kararı: üret, tazeleme).

select
  (select count(*) from recap_real_user_ids())                     as gercek_kullanici,
  (select count(*) from recap_user_ids())                          as tum_kullanici;
