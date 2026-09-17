-- 0306_account_purge_cron_aktiflestirme.sql
-- Kaynak: docs/reference/genel-saglik-guvenlik-denetimi-2026-09-17.md, madde 2.
--
-- `rosso-account-purge-cron` (jobid 16), 0299_maintenance_cron_ts_gecisi.sql'de bilinçli
-- olarak INAKTİF bırakılmıştı. 2026-09-17 denetiminde bu, hesap silme akışının (30 gün
-- soft-delete + otomatik purge) fiilen çalışmadığı — KVKK/GDPR "unutulma hakkı" riski —
-- olarak işaretlendi. Efendim onayıyla etkinleştiriliyor.

SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'rosso-account-purge-cron'),
  active := true
);
