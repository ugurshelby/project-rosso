-- ============================================================
-- 0001b_harden_function_search_path.sql
-- Güvenlik: update_updated_at fonksiyonunun search_path'ini sabitle
-- (Supabase advisor: function_search_path_mutable)
-- Not: 0001 dosyası da güncellendi; bu dosya canlı DB ile senkron için.
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;
