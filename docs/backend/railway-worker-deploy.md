# Railway Worker Deploy Planı

## Genel Bakış

`worker/` klasöründeki FastAPI uygulaması Railway'e deploy edilir.
Next.js (Vercel) ile doğrudan HTTP konuşmaz — her ikisi de Supabase üzerinden haberleşir.

```
Vercel (Next.js)          Supabase DB            Railway (Worker)
      |                        |                        |
      |── ZIP yükle ──────────>|                        |
      |── export_jobs "queued" |                        |
      |── pgmq mesaj bırak ───>|<── her 5 sn poll ──────|
                               |── iş al, işle ─────────|
                               |── export_jobs "done" ──|
```

Worker down olursa: export_jobs "queued" kalır, worker ayağa kalkınca kaldığı yerden devam eder.

---

## Adım 1 — Railway'de Proje Oluştur

1. [railway.app](https://railway.app) → **New Project**
2. **Deploy from GitHub Repo** → `ugurshelby/project-rosso` seç
3. **Root Directory:** `worker` olarak ayarla (Settings → Source → Root Directory)

Railway `worker/Dockerfile`'ı otomatik bulur ve build eder. Başka bir ayar gerekmez.

---

## Adım 2 — Environment Variables

Railway dashboard → **Variables** sekmesine şunları ekle:

```
SUPABASE_URL=<Supabase proje URL'in>
SUPABASE_SERVICE_ROLE_KEY=<service role key>
RUN_WORKER=1
```

Apple Music metadata enrichment için (opsiyonel — yoksa bu job'lar atlanır):

```
APPLE_TEAM_ID=<team id>
APPLE_KEY_ID=<key id>
APPLE_PRIVATE_KEY=<ES256 private key — tek satır, \n ile>
```

> **Güvenlik notu:** `SUPABASE_SERVICE_ROLE_KEY` worker'a verilir çünkü worker RLS bypass etmesi gereken işlemler yapıyor (export_jobs güncelleme, tracks tablosuna yazma). Vercel tarafındaki `SUPABASE_ANON_KEY` ile karıştırma.

---

## Adım 3 — Health Check Kontrolü

Deploy tamamlandıktan sonra Railway bir URL verir (örn: `https://worker-xyz.railway.app`).

Tarayıcıdan veya curl ile test et:

```
GET https://worker-xyz.railway.app/health
→ {"status": "ok", "service": "rosso-worker"}
```

`main.py:127`'de tanımlı — Railway bu endpoint'i otomatik poll eder.

---

## Adım 4 — Vercel'e Worker URL Ekleme (Opsiyonel)

Şu an Next.js worker'a HTTP göndermediği için bu zorunlu değil.
İleride Faz 5'te YT Music endpoint'leri eklendiğinde gerekecek:

```
WORKER_URL=https://worker-xyz.railway.app
```

Şimdilik ekleme — Faz 5 gelince hatırlatılır.

---

## Pgmq Migration Notu

Worker çalışmadan önce Supabase'de pgmq migration'ının uygulanmış olması gerekiyor.
Aksi halde worker "metadata_queue_read RPC 404" hatası verir ve export job'ları işlenemez.

Migration durumu: `logs/2026-06-18.md` → "Açık Kalan" bölümüne bakılacak.
Migration dosyası: `supabase/migrations/` altında oluşturulacak (Faz 4 öncesi).

---

## Özet Kontrol Listesi

- [ ] Railway hesabı aç
- [ ] GitHub repo bağla, Root Directory: `worker`
- [ ] `SUPABASE_URL` ve `SUPABASE_SERVICE_ROLE_KEY` ekle
- [ ] `RUN_WORKER=1` ekle
- [ ] Deploy tamamlandıktan sonra `/health` endpoint'ini test et
- [ ] Supabase'de pgmq migration'ının uygulandığını doğrula
- [ ] Vercel'de bir export dene — `export_jobs` tablosunda `done` görünmeli
