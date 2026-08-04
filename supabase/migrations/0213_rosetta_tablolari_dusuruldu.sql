-- ============================================================================
-- 0213 — Rosetta tabloları düşürüldü
-- ============================================================================
-- ⚠ GERİ ALINAMAZ — Efendim 2026-08-05'te AÇIKÇA onayladı
-- ("direkt olarak db'den de güvenli biçimde tablolarını düşürebilirsin onay
-- veriyorum"). CLAUDE.md §4.4 gereği bu onay ayrıca alınmıştır; 0212'de
-- yalnız fonksiyonlar düşürülmüş, tablolar bilerek bekletilmişti.
--
-- Kaybolan veri (silmeden önce ölçüldü, 2026-08-05):
--   rosetta_constitution 39 · rosetta_tag 33 · rosetta_annotation 6 ·
--   rosetta_manifesto 1 · diğer 5 tablo 0  → toplam 79 satır
-- Hepsi Efendim'in beta denemesiydi; üründe Rosetta artık YOK.
--
-- ── Silmeden önce doğrulanan (§4.4 madde 4, yan etki taraması) ─────────────
--   · Rosetta tablolarına DIŞARIDAN gelen FK: YOK (sorgulandı, 0 satır)
--   · Bağımlı view/rule: YOK (pg_depend + pg_rewrite, 0 satır)
--   · Trigger: 9 tablonun hiçbirinde yok
--   · Çağıran kod: 0212 ile fonksiyonlar, e27560d ile arayüz zaten silindi
-- Yani bu düşürme başka hiçbir nesneyi kırmaz.
--
-- `cascade` KULLANILMADI: bilinçli. Beklenmedik bir bağımlılık varsa migration
-- patlamalı ve bize göstermeli — sessizce yanında başka bir nesneyi silmemeli.
-- Sıra, Rosetta'nın KENDİ iç FK'lerine göre: çocuk tablolar önce.
--
-- İdempotent: `if exists`.
-- ============================================================================

-- Çocuklar önce (rosetta_suggested_track → rosetta_suggested_playlist FK'si var).
drop table if exists public.rosetta_suggested_track;
drop table if exists public.rosetta_suggested_playlist;
drop table if exists public.rosetta_external_candidate;
drop table if exists public.rosetta_never_suggest;
drop table if exists public.rosetta_track_decision;
drop table if exists public.rosetta_annotation;
drop table if exists public.rosetta_tag;
drop table if exists public.rosetta_constitution;
drop table if exists public.rosetta_manifesto;
