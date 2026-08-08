# Kural — Veritabanı, Migration ve Dış API

> **Ne zaman okunur:** migration yazarken · RPC/fonksiyon eklerken · cron/batch
> yazarken · dış API'ye (Spotify, Last.fm, Deezer…) istek atan kod yazarken.
> **Bağlayıcı.** Gerekçeler: `ogrenilen-dersler.md` §1-5.
>
> Kaynak: `local/project rules` §4.2-4.5'ten taşındı (2026-08-04, sadeleştirme).

---

## 1. Dış API: platformu asla dürtme

Döngüyle dış API'ye istek atan **her** kod için, istisnasız:

| Kural | Nerede |
|---|---|
| İstekler arası gecikme **≥250ms** (~4 istek/sn) | döngünün içi |
| 429 alınca **cooldown'ı DB'ye YAZ** | `worker/app/services/cooldown.py` → `set_cooldown` |
| Tur başında **`is_blocked` kontrol et** — bloklu isek token bile alma | runner'ın ilk satırı |
| `Retry-After` okunamazsa **1 saat varsay** (sıfır = devre kesici ölür) | — |

Yeni toplu iş yazarken sor: **"Bu kaç istek atıyor?"** 50 kat artış masum bir
değişiklikle sessizce gelir.

⚠ Spotify Dev Mode: `/v1/tracks?ids=` (toplu) → **403** · `/v1/tracks/{id}` → 200 ✓
⚠ Bedeli: 6,4 saatlik Spotify cezası (2026-07-12) → `ogrenilen-dersler.md` §2

---

## 2. Supabase REST ~1000 satırda sessizce kırpar

Satır sayısı bilinmeyen/büyüyen bir tablodan tekil liste (`DISTINCT user_id` vb.)
çıkarırken **`.select(col).limit(N)` + Python `set()` YASAK.** Hata vermez,
`.limit(100000)` yazsan da kırpar — yalnız en eski kayıtlar görünür.

**Doğrusu:** DB tarafında `DISTINCT` yapan RPC (örnek: `recap_user_ids()`,
migration 0102). Tablo kullanıcı başına ≤1 satır tutuyorsa (`social_profiles`)
`.limit()` şimdilik güvenli — kullanıcı ~1000'i geçince aynı RPC'ye geç.

Yeni cron/batch yazarken sor: **"Satır sayısı öngörülemeyen bir tablodan tekil
liste mi çıkarıyorum?"** Evetse RPC şart.

---

## 3. Migration: append-only, forward-fix

`supabase/migrations/` yalnız ileri gider. **Uygulanmış migration asla
düzenlenmez/silinmez**; hata yeni bir düzeltme migration'ı ile çözülür
(`0011` hatalıysa → `0014_fix_...`).

**Sebep:** `apply_migration` doğrudan **tek canlı DB'ye** gidiyor (ayrı lokal DB
yok) — pratikte her migration production'dır. Rollback = kullanıcı verisini
silmek. Veri kaybı kırmızı çizgi.

### Uygulamadan ÖNCE zorunlu kontrol

| # | Kontrol |
|---|---|
| 1 | **Geri alınamaz mı?** `DROP`/`DELETE`/`TRUNCATE`/`DROP COLUMN`/tip daraltma → **DUR, Efendim'e sor.** "Sürekli uygula, onaylıyorum" bunları kapsamaz |
| 2 | **Idempotent mi?** `IF NOT EXISTS` / `DROP ... IF EXISTS` / `CREATE OR REPLACE` — iki kez çalışsa patlamamalı |
| 3 | **Numara + ad doğru mu?** Sıradaki numarayı `ls` ile teyit et; ad işi anlatsın (`0139_pipeline_runs_account_purge` ✓, `fix2` ✗) |
| 4 | **Yan etki taraması:** hangi RPC/trigger/index/view'e dokunuyor? Bağımlıları kodda ara |
| 5 | **Fonksiyon kuralları** (§4) uygulandı mı? |

### Uyguladıktan SONRA

"Başarılı döndü" yetmez — **canlı sorguyla ölç.** Yeni `run_type`/CHECK
eklediysen `record_run`'ı test kaydıyla dene, sonra test kaydını sil.
Migration'ı hem canlıya uygula **hem** diske yaz; ikisi ayrı, ikisi de şart.

⚠ `apply_migration` diske YAZMAZ. Faz sonunda **aralık taraması** yap — son
numaraya bakmak boşluk olmadığını kanıtlamaz.

### Hata fark edersen

Panik yok, rollback yok → (a) etkisini Efendim'e sade anlat, (b) forward-fix
migration yaz (şema + gerekiyorsa bozulan veriyi düzelten data-migration),
(c) canlıda doğrula.

---

## 4. Fonksiyon izinleri

Default privilege'ler 0107-0109 ile söküldü; yeni fonksiyon ACL'i
`{postgres, authenticated, service_role}` — PUBLIC ve anon yok.

- Normal RPC: yalnız `GRANT EXECUTE ... TO authenticated, service_role;`
  — **REVOKE satırı gerekmez**
- anon'a açılacaksa: **açıkça** `GRANT ... TO anon`
- Her yeni fonksiyonda `SET search_path = public` şart
- Denetim: `select * from audit_secdef_anon_exec()` (service_role) — boş dönmeli

---

## 5. Ölçüm tuzakları

- **Kimliksiz RPC ölçümü yanıltır.** MCP'den `rows=0` dönmesi "veri yok" değil
  "yetki yok" olabilir. Ölçümü kullanıcı kimliğiyle yap.
- **Paket doğruluğu SIRALI kontrol edilir.** `INTERSECT` sıra hatasını yakalamaz
  (küme semantiği) — `with ordinality` kullan.
- **RPC sözleşmesi tahmin edilmez.** Kolon adlarını ölç:
  ```sql
  select pg_get_function_result(p.oid) from pg_proc p
  join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname='<rpc>';
  ```
  Yanlış kolon adı `?? fallback` ile **sessizce** yanlış veri üretir.
- **Cron "empty · skipped" kanıt değildir** — üretim yolu koşmamıştır.
  Bayatlatıp `success` görmeden cron doğrulanmış sayılmaz.
