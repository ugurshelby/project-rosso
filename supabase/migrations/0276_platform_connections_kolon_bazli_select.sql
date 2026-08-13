-- 0276 — platform_connections: kolon bazlı SELECT (0275'in düzeltmesi)
-- FAZ GÜVENLİK-2 · 2026-08-13
--
-- ─── 0275 neden yetmedi (canlıda ölçüldü) ───────────────────────────────
-- 0275 şunu yaptı:
--
--     revoke select (access_token, refresh_token, music_user_token)
--       on platform_connections from authenticated;
--
-- `apply_migration` "success" döndü. Ama sonrasında ölçülünce:
--
--     authenticated → SELECT hâlâ 20/20 kolonda (3 token kolonu dahil)
--
-- **Kök neden:** PostgreSQL'de tablo düzeyindeki `GRANT SELECT` tüm
-- kolonları kapsar ve kolon bazlı bir `REVOKE` onu delemez. Kolon
-- yetkileri ancak tablo düzeyi yetki YOKKEN anlam taşır.
--
-- ⚠ Ders (CLAUDE.md §2'nin somut örneği): `{"success": true}` bir
-- davranış kanıtı değildir. 0275 sözdizimsel olarak geçerliydi, hatasız
-- koştu ve **hiçbir şeyi değiştirmedi**. Yalnız sonrasında yapılan
-- yetki taraması bunu ortaya çıkardı.
--
-- ─── Doğru sıra ─────────────────────────────────────────────────────────
--   1. Tablo düzeyi SELECT'i kaldır  (kolon yetkileri artık geçerli olur)
--   2. İzin verilen kolonları TEK TEK ver (token'lar hariç)
--
-- Kolon listesi 2026-08-13 şemasından alındı (20 kolon → 17 izinli).
-- ⚠ BAKIM: tabloya yeni kolon eklenirse buraya da eklenmeli; aksi hâlde
-- o kolon istemciden görünmez olur ve sorgular sessizce boş döner.
-- Yeni bir TOKEN kolonu eklenirse listeye EKLENMEMELİ.

begin;

-- ── 1) Tablo düzeyi SELECT kalkar ───────────────────────────────────────
revoke select on public.platform_connections from authenticated;

-- ── 2) Token DIŞI kolonlar tek tek verilir ──────────────────────────────
-- Not: `access_token`, `refresh_token`, `music_user_token` bilinçli olarak
-- YOK. Bunları okuyan tek sunucu dosyası (`token-refresh.ts`) artık
-- `service_role` kullanıyor — o rol kolon yetkilerini bypass eder.
grant select (
  id,
  user_id,
  platform,
  token_expires,
  connected_at,
  last_synced_at,
  is_active,
  export_imported,
  export_imported_at,
  export_covers_from,
  export_covers_until,
  apple_reauth_required,
  storefront,
  subscription_active,
  last_recently_played_sync_at,
  spotify_email,
  spotify_user_id
) on public.platform_connections to authenticated;

commit;
