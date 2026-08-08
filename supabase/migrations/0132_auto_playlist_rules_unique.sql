-- ============================================================
-- 0132_auto_playlist_rules_unique.sql
-- 🔴 Otomasyon kural KAYDETME 500 bug'ının kök nedeni (2026-07-24 → 25 canlı ölçüm)
--
-- API (src/app/api/automations/playlist-rule/route.ts:36) kuralı
--   .upsert(..., { onConflict: 'user_id,rule_type' })
-- ile yazıyor. PostgreSQL upsert'in ON CONFLICT hedefi için o kolonlarda
-- UNIQUE bir kısıt/index ARAR — yoksa "no unique or exclusion constraint
-- matching the ON CONFLICT specification" hatası → API 500 → kullanıcı
-- "Kaydedilemedi" görür. Tablo bu yüzden 0 satır: kimse denemedi değil,
-- kimse KAYDEDEMEDİ.
--
-- Çözüm: (user_id, rule_type) UNIQUE index. Bir kullanıcının her kural tipinden
-- (top_month / top_year) EN FAZLA BİR kuralı olur — upsert bunu günceller.
-- Tablo boş, tekrar yok (canlı doğrulandı) → index güvenle kurulur.
-- ============================================================

create unique index if not exists auto_playlist_rules_user_rule_type_key
  on public.auto_playlist_rules (user_id, rule_type);
