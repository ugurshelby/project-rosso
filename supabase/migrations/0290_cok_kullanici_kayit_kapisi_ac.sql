-- Çok kullanıcılı mimariye dönüş — auth.users kayıt kilidini aç
-- 0282_kisisel_auth_kayit_kapisi.sql ile eklenen trigger ve fonksiyonu kaldırır.

DROP TRIGGER IF EXISTS kisisel_auth_users_insert_guard ON auth.users;
DROP FUNCTION IF EXISTS public.kisisel_auth_users_insert_guard();
