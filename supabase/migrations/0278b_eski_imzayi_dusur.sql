-- 0278b — 0278'in yan etkisini gider: ESKİ 8 parametreli imzayı düşür.
--
-- 🔴 KÖK NEDEN: `create or replace function` yeni bir PARAMETRE eklendiğinde
--    eski fonksiyonu değiştirmez — AŞIRI YÜKLEME (overload) yaratır. İki imza
--    yan yana durunca worker'ın mevcut çağrısı (p_sort_by göndermeyen)
--    `ERROR 42725: function ... is not unique` alıyordu.
--
--    Ölçüldü (2026-08-15): 0278 uygulandıktan sonra `pg_proc`'ta İKİ satır
--    vardı; service_role ile 4 parametreli çağrı denendi → "is not unique".
--    Yani 0278 tek başına production'da otomatik playlist üretimini kırardı.
--
-- Yeni imzanın `p_sort_by` varsayılanı olduğu için eskisi gereksiz; düşürülünce
-- worker'ın çağrısı tek adaya düşer ve hiç değişmeden çalışır.
--
-- Ders: `create or replace` + yeni parametre = sessiz overload. Migration
-- sonrası `pg_get_function_identity_arguments` ile KAÇ imza kaldığını say.

drop function if exists public.get_top_tracks_for_rule(
  uuid, timestamptz, timestamptz, integer, boolean, integer, integer, integer
);
