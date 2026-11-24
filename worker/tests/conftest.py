"""Test ortamı: geliştirici `.env`'i olmadan da CI ile aynı sonucu ver.

Testler sahte istemci kullanır ve ağa çıkmaz; `get_settings()` yalnız bu iki
değişkenin DOLU olmasını ister. CI'daki yer tutucuların aynısı burada da
varsayılan olur. Zaten tanımlı bir değer (kabuk ya da `.env`) ezilmez.
Uygulama kodu bu yer tutuculardan habersizdir.
"""
import os

os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-placeholder")
