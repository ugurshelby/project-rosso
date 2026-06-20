# Rosso Worker — Production Deploy Planı

> **Referans:** `docs/superpowers/plans/2026-06-16-rosso-master-production-plan.md` Faz 8 Blokör B4  
> **Son güncelleme:** 2026-06-19 (lokal test bulgularıyla zenginleştirildi)  
> **Hedef:** Worker'ı Railway'e deploy et → bir daha terminal açma, log izleme gerekmez.

---

## Mevcut Durum (19 Haziran Lokal Test Bulguları)

Bugünkü lokal testte ortaya çıkan kritik bulgular — bunlar deploy öncesi **mutlaka çözülmeli**:

| # | Sorun | Kök Neden | Durum |
|---|-------|-----------|-------|
| 1 | `metadata_queue_read` RPC bulunamıyor | `0002e_metadata_queue.sql` Supabase'e uygulanmamıştı | ✅ Düzeltildi (19 Haz SQL Editor) |
| 2 | Export job `failed` — `WinError 10035` | `tracks` tablosu boşken her event için fuzzy sorgu → bağlantı tükeniyor | ❌ **Kod fix gerekli** |
| 3 | Smart dedup eski job UUID'sini tekrar alıyor | pgmq visibility timeout dolmadan worker yeniden başlıyor | ✅ pgmq.purge + export_jobs DELETE ile çözüldü |
| 4 | `matched_events: 0` | Extended Streaming History'de `tracks` kataloğu yok, sadece `raw_track_name` geliyor | ⚠️ Beklenen davranış — Faz 5 Spotify API bağlantısıyla çözülecek |
| 5 | Worker'ın iki ayrı venv'i var | `worker/venv` (worker'ın kendi), `.venv` (proje kökü) — karışıklık | ⚠️ Deploy'da yok, Railway Dockerfile ile izole |

---

## Deploy Öncesi Zorunlu Kod Fixleri

### Fix 1 — Boş `tracks` tablosunda fuzzy matching'i atla

**Sorun:** `tracks` tablosu boşken `find_fuzzy_candidates()` her event için Supabase'e HTTP sorgu atıyor.
17K event × 1 sorgu = bağlantı tükenmesi → `WinError 10035` → job `failed`.

**Claude Code'a verilecek prompt:**

```
Read worker/app/matching/matcher.py, worker/app/matching/repo.py, and
worker/app/jobs/process_export.py carefully.

Current problem: find_fuzzy_candidates() makes a Supabase HTTP call for every single
event even when the tracks table is empty, causing connection exhaustion and job failure
(WinError 10035 on Windows, connection reset on Linux/Railway).

Implement this fix:

1. In repo.py — add method:
   def get_track_count(self) -> int
   Returns COUNT(*) from tracks table. Single HTTP call.

2. In process_export.py — before the event processing loop begins:
   - Call repo.get_track_count() once
   - If count == 0: log a single WARNING:
     "tracks tablosu boş, matching atlanıyor — tüm eventler track_id=None olarak kaydedilecek"
   - Set a flag: skip_matching = True

3. In the event loop — if skip_matching is True:
   - Do NOT call match_track() at all
   - Set track_id = None directly
   - Continue to batch insert as normal

4. Do not change any other matching logic. Only add the early-exit optimization.

5. Add a test in tests/test_process_export.py verifying that when track_count=0,
   match_track is never called (mock repo.get_track_count to return 0,
   assert match_track call count == 0).

Run pytest after implementation. All existing tests must still pass.
```

---

### Fix 2 — Supabase HTTP bağlantı yönetimi

**Sorun:** Railway'de uzun süreli işlerde bağlantı havuzu tükenebilir.

**Claude Code'a verilecek prompt:**

```
Read worker/app/db.py and worker/app/jobs/process_export.py carefully.

Check if the Supabase client is instantiated once and reused across batches,
or if it's being recreated per-batch or per-event.

If it's not a singleton:
- Ensure supabase client is created once in db.py and imported/reused everywhere
- Add httpx connection pool settings:
  limits=httpx.Limits(max_connections=10, max_keepalive_connections=5)

If it's already a singleton, just verify and add a comment confirming it.

Do not change business logic — only connection management.
```

---

### Fix 3 — Job visibility timeout ve retry koruması

**Sorun:** Worker crash olunca pgmq mesajı visibility timeout'a giriyor, worker yeniden
başlayınca aynı job'u tekrar alıyor — sonsuz döngü riski. Railway'de auto-restart
olduğu için bu senaryo gerçekleşebilir.

**Claude Code'a verilecek prompt:**

```
Read worker/app/jobs/process_export.py and worker/app/queue.py carefully.

Current problem: if the worker crashes mid-job, pgmq re-delivers the message after
visibility timeout. The worker picks it up again and may fail again in a loop.
On Railway with auto-restart this is a real risk.

Implement retry guard:
1. When picking up a job from export_jobs, check:
   - If status == 'processing' AND started_at < NOW() - INTERVAL '10 minutes'
     → treat as stale crash, log "Stale job detected, resetting: job={job_id}"
     → update status back to 'queued', then process normally
   - If status == 'processing' AND started_at >= NOW() - INTERVAL '10 minutes'
     → skip (another instance may be running), log "Job already in progress, skipping"
     → delete pgmq message and return

2. Add test for stale job detection logic.

Do not change the queue polling logic in main.py.
```

---

### Fix 4 — PORT env variable desteği

**Sorun:** Railway dinamik port atar (`$PORT`). `main.py`'da hardcoded `8000` varsa
Railway sağlık kontrolü başarısız olur.

**Claude Code'a verilecek prompt:**

```
Read worker/main.py carefully.

Ensure uvicorn starts with the PORT environment variable:
  port = int(os.environ.get("PORT", 8000))

If this is already implemented, confirm and do nothing.
If not, add it. Also verify the /health endpoint returns:
  {"status": "ok", "version": "1.0.0"}

Do not change worker loop logic.
```

---

### Fix 5 — Dockerfile doğrulama

`worker/Dockerfile` içeriği şu şekilde olmalı. Kontrol et, eksikse düzelt:

```dockerfile
FROM python:3.13-slim

WORKDIR /app

# Önce bağımlılıkları kopyala (cache için)
COPY pyproject.toml .
RUN pip install --no-cache-dir -e .

# Sonra kodu kopyala
COPY . .

# venv klasörünü kopyalama (Railway kendi ortamını kurar)
# .dockerignore'a ekle: venv/, .venv/, __pycache__/

EXPOSE 8000

CMD ["python", "main.py"]
```

`.dockerignore` dosyası `worker/` altında yoksa oluştur:

```
venv/
.venv/
__pycache__/
*.pyc
.pytest_cache/
tests/
.env
*.egg-info/
```

---

## Deploy Adımları (Fixler tamamlandıktan sonra)

### Adım 1 — Commit ve push

```bash
git add worker/
git commit -m "feat: worker production hardening — empty tracks guard, connection reuse, retry guard, PORT env"
git push origin feature/phase-5
```

### Adım 2 — Railway hesabı ve proje

1. [railway.app](https://railway.app) → GitHub ile giriş yap
2. **New Project** → **Deploy from GitHub repo** → `project-rosso` repoyu seç
3. **Root Directory:** `worker` olarak ayarla (Railway sadece worker klasörünü build etsin)
4. Railway `worker/Dockerfile`'ı otomatik bulacak ve build başlayacak

### Adım 3 — Environment Variables

Railway dashboard → servis → **Variables** sekmesi → şunları ekle:

```
SUPABASE_URL=https://<proje-id>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service_role_key>
APPLE_TEAM_ID=<varsa — yoksa boş bırak>
APPLE_KEY_ID=<varsa — yoksa boş bırak>
APPLE_PRIVATE_KEY=<varsa — yoksa boş bırak>
```

> **Not:** `PORT` değişkenini Railway otomatik inject eder, sen ekleme.  
> **Güvenlik:** Bu değerler Railway'in kendi secret store'undan gelir — `.env` dosyasına asla yazma, commit etme.

### Adım 4 — Deploy ve sağlık kontrolü

Deploy tamamlanınca Railway'in verdiği URL'ye git:

```
GET https://<railway-url>/health
```

Beklenen yanıt: `{"status": "ok", "version": "1.0.0"}`

### Adım 5 — Next.js'e worker URL'sini tanıt

Proje kökündeki `.env.local` dosyasına ekle:

```
WORKER_URL=https://<railway-url>
```

Şu an pgmq üzerinden iletişim kurulduğu için doğrudan HTTP çağrısı yok — ama
gelecekte health check ve manuel tetikleme için bu değişken kullanılacak.

---

## Railway'de Log İzleme

Deploy sonrası terminal açmana gerek yok:

- **Railway Dashboard → Deployments → Logs** — gerçek zamanlı log akışı
- Worker logları şu formatta görünmeli:

```
INFO:rosso.worker:Worker döngüsü başlatılıyor...
INFO:rosso.worker:Worker kütüphaneleri yüklendi (poll 5s)
INFO:rosso.worker:Metadata döngüsü başlatılıyor...
INFO:rosso.worker:İş alındı: msg_id=X
INFO:rosso.worker.export:Export işleniyor: job=<uuid>
INFO:rosso.worker.export:tracks tablosu boş, matching atlanıyor
INFO:rosso.worker.export:1000/17671 işlendi
INFO:rosso.worker.export:Export tamamlandı: job=<uuid>
```

- Crash olursa Railway otomatik restart eder
- Metadata döngüsü hatası (30s aralık) logda görünebilir — bu beklenen, export'u engellemez

---

## Doğrulama Kapısı (Deploy Sonrası)

- [ ] `GET /health` → `200 OK`, `{"status": "ok"}`
- [ ] ZIP yükle → `export_jobs` tablosunda `status=queued` satırı düşüyor
- [ ] Railway loglarında `İş alındı: msg_id=X` görünüyor
- [ ] `export_jobs` tablosunda `status=completed` ve `processed_events > 0` görünüyor
- [ ] `play_events` tablosunda yeni satırlar var
- [ ] Worker crash simülasyonu: Railway'de servisi manuel restart et → eski job yeniden alınmıyor (retry guard çalışıyor)
- [ ] `/recap` sayfasında veri görünüyor

---

## Sık Karşılaşılan Sorunlar

| Sorun | Sebep | Çözüm |
|-------|-------|-------|
| Build başarısız | `pyproject.toml` eksik bağımlılık | `pip install` hata mesajına bak, `pyproject.toml`'a ekle |
| Health check başarısız | PORT yanlış | `main.py`'da `os.environ.get("PORT", 8000)` var mı kontrol et |
| Job alınmıyor | `SUPABASE_SERVICE_ROLE_KEY` yanlış | Railway Variables'tan kontrol et |
| Export `failed` | `tracks` boşken fix uygulanmamış | Fix 1'i uygula |
| Sonsuz retry döngüsü | Retry guard yok | Fix 3'ü uygula |

---

## Bağlantılı Kaynaklar

- Master plan Faz 8 Blokör B4: `docs/superpowers/plans/2026-06-16-rosso-master-production-plan.md`
- Worker entry point: `worker/main.py`
- Export job işleyici: `worker/app/jobs/process_export.py`
- Kuyruk yönetimi: `worker/app/queue.py`
- pgmq migrations: `supabase/migrations/0002a_export_queue.sql`, `0002e_metadata_queue.sql`