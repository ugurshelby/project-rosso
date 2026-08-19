-- 0281 — RLS initplan: atlanmış 11 politika
--
-- REFINE PROSEDÜRÜ (2026-08-19) · Katman 4 (DB/RPC).
--
-- ─── Sorun ────────────────────────────────────────────────────────────────
-- RLS politikalarında `auth.uid()` doğrudan yazıldığında Postgres onu HER
-- SATIR için yeniden değerlendirir. `(select auth.uid())` biçiminde ise
-- sorgu başında bir kez hesaplanır (InitPlan) ve satır sayısından bağımsız
-- hale gelir.
--
-- Bu optimizasyon `rls_wrap_auth_uid_initplan` migration'ında yapılmıştı;
-- ama ondan SONRA eklenen tablolar kalıba uymadan geldi. Supabase performans
-- danışmanı 11 politikayı işaretledi (ölçüldü 2026-08-19) ve hepsi o tarihten
-- sonra doğmuş tablolar — "kural bir kez uygulandı, sonradan gelenler kaçtı".
--
-- ⚠ Bunlar rastgele tablolar DEĞİL: `user_taste_pkg`, `mood_pkg`,
-- `journey_year_pkg`, `user_stats_pkg`… hepsi komponent paketleri
-- mimarisinin kalbi — dashboard'un okuduğu sıcak yol. Satır sayısı
-- büyüdükçe fark açılır.
--
-- ─── Davranış ─────────────────────────────────────────────────────────────
-- Yetki mantığı DEĞİŞMİYOR: aynı kullanıcı aynı satırları görür. Yalnız
-- ifadenin ne zaman hesaplandığı değişiyor. Bu yüzden politika adları ve
-- komutları birebir korunuyor.

-- ── Paket tabloları (komponent paketleri mimarisi) ──
alter policy journey_year_pkg_own_read on public.journey_year_pkg
  using (user_id = (select auth.uid()));

alter policy user_taste_pkg_own_read on public.user_taste_pkg
  using (user_id = (select auth.uid()));

alter policy user_pattern_pkg_own_read on public.user_pattern_pkg
  using (user_id = (select auth.uid()));

alter policy user_stats_pkg_own_read on public.user_stats_pkg
  using (user_id = (select auth.uid()));

alter policy user_period_pkg_own_read on public.user_period_pkg
  using (user_id = (select auth.uid()));

alter policy mood_pkg_own_read on public.mood_pkg
  using (user_id = (select auth.uid()));

-- ── Öneri / keşif ──
alter policy sug_pkg_select on public.suggestion_daily_pkg
  using (user_id = (select auth.uid()));

alter policy sug_pass_select on public.suggestion_passes
  using (user_id = (select auth.uid()));

-- INSERT politikası `with check` kullanır, `using` değil.
alter policy sug_pass_insert on public.suggestion_passes
  with check (user_id = (select auth.uid()));

alter policy discover_contrast_slots_select_own on public.discover_contrast_slots
  using (user_id = (select auth.uid()));

-- ── Kütüphane ──
alter policy user_saved_library_select_own on public.user_saved_library
  using (user_id = (select auth.uid()));
