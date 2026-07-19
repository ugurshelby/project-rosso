# Worker — Sessiz Hata, Rate-Limit ve Ölçek Denetimi (Kalanlar)

> Kaynak: Fable 5 gece oturumu görev dosyası. Bölüm 1'in çoğu + Bölüm 2'nin
> tamamı bitti → `done/fable-5-gece-oturumu-tamamlananlar.md` ve
> `done/rosso-tamamlanan-fazlar-ozeti.md`. Bu dosya yalnız **kalan** işi tutar.
>
> Ortak tema: **sessiz hata en tehlikelisi** — hepsi "çalışıyor görünüp
> aslında veri kaybettiren" sınıfından (project rules §1.5/§1.65).

## Kalan işler

### 1. 🔴 Worker: sessiz hata yutma — kısmen düzeltildi, tam değil

`worker/app/services/youtube_token.py:72-96` artık `logger.warning(...)`
çağırıyor ama **gerçek Google hata gövdesini/status kodunu loglamıyor**
(yalnız "başarısız, user=%s" diyor) — kök nedeni doğrulamak hâlâ mümkün değil.
`exc_info=True` veya `resp.text`/`resp.status_code` eklenmeli.

`worker/app/jobs/nightly_sync.py:316` (decrypt hatasında şifreli metni düz
metin gibi sessizce döndürme) — **kontrol edilmedi, hâlâ açık olabilir.**

### 2. Rate-limit dayanıklılık — dış API döngülerinin tam denetimi yapılmadı

`project rules §1.6`'daki disiplin (250ms gecikme, 429'da cooldown, tur başında
`is_blocked` kontrolü) yalnızca bilinen noktalarda var — worker'daki **tüm**
dış-API döngülerinin tek elden denetimi hâlâ yapılmadı.

### 3. ZIP + canlı-takip çift-sayım — yalnız Ferzan'da ölçüldü

`_has_nearby_play` koruması eklendi ama **tüm kullanıcı tabanında** dedup
bütünlüğü denetimi yapılmadı — tek kullanıcıdaki bulgunun genel olup olmadığı
bilinmiyor.

### 4. Match batch runner ölçek sınırı (yaklaşan, henüz kritik değil)

`worker/app/pipeline/match_batch_runner.py:33` — `social_profiles` select
~1000 kullanıcıya kadar güvenli (PostgREST tavanı); kullanıcı sayısı
yaklaşınca RPC'ye geçilmeli. Şu an kullanıcı sayısı düşük, acil değil.

---

## Efendim'in bekleyen aksiyonu

Supabase Auth panelinden **"leaked password protection"** açılmalı (advisor
WARN veriyor, SQL'den yapılamıyor — yalnız dashboard'dan).
