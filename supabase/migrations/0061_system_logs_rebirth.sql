-- 0061: system_logs yeniden doğuş (B14, spec FAZ 3.5.1)
--
-- Tablo doğuştan ölüydü: logger.py + observability/logger.ts
-- operation/severity/error_code/... yazar, tablo level/message/context
-- bekliyordu. Her insert 42703 ile patlıyor, fire-and-forget yutuyordu
-- → 0 satır. Karar (Efendim onayı 2026-07-11): şema koda uydurulur;
-- iki dildeki yazarlar DEĞİŞMEDEN çalışmaya başlar.
--
-- Veri kaybı riski: YOK (tablo boş — canlıda doğrulandı).

alter table system_logs
  drop column level,
  drop column message,
  drop column context;

alter table system_logs
  add column user_id       uuid references auth.users(id) on delete set null,
  add column operation     text not null,
  add column platform      text,
  add column error_code    text,
  add column error_message text,
  add column severity      text not null default 'info'
    check (severity in ('info', 'warn', 'error', 'critical')),
  add column related_id    text,
  add column metadata      jsonb;

-- Panel "son olaylar" sorgusu için
create index if not exists idx_system_logs_created_at
  on system_logs (created_at desc);

-- Alarm/inceleme sorguları yalnız error+critical tarar — kısmi index yeter
create index if not exists idx_system_logs_severity_error
  on system_logs (severity, created_at desc)
  where severity in ('error', 'critical');

-- RLS zaten açık (0006): yalnız service_role yazar, kullanıcıya kapalı — değişmedi.
