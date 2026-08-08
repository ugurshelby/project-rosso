# Dashboard "Dinlemelerim" Filtre Performansı — Ölçüm Raporu

> ## 🔴 GÜNCELLEME (2026-07-24): DB darboğazı KÖTÜLEŞTİ + kök neden kesinleşti
>
> 4 gün önce "DB max 503ms, darboğaz DB değil" demiştik. **Bugün yeniden
> ölçüldü — DB artık gerçek darboğaz:**
>
> | Filtre | 2026-07-20 | 2026-07-24 (cold) | 2026-07-24 (warm) | Buffer |
> |---|---|---|---|---|
> | **Tüm Zamanlar** | 503ms | **7.066 ms** 🔴 | 340ms | 247.077 |
> | Yıllık | 43ms | — | 430ms | 3.281 |
> | Aylık | 8ms | — | 134ms | 5.216 |
>
> **Kök neden (kanıtlı, 3 katman):**
> 1. **Gereksiz JOIN:** `recap_listening_summary` sadece `total_artists` için
>    124K play_event'i `tracks`'e JOIN ediyor (`COUNT(DISTINCT t.artists[1])`).
>    JOIN'siz sorgu %30 hızlı **ve** doğru index'i kullanabiliyor.
> 2. **Yanlış index:** JOIN yüzünden planner `idx_play_events_track_time`
>    seçiyor → 255K satır tarayıp 168K'sını atıyor (`Rows Removed by Filter:
>    168068`). `idx_play_events_user_time (user_id, played_at)` VAR ama
>    kullanılamıyor.
> 3. **Çift çağrı:** `getDashboardStats` (engine.ts:394) + `getTotalListeningTime`
>    (engine.ts:200) ikisi de aynı ağır RPC'yi çağırıyor → sayfada 2×.
>
> **Yangının tek kaynağı "Tüm Zamanlar":** 247K buffer (tüm tablo). Yıllık/aylık
> 76× az buffer → cold'da bile makul. `user_genre_primary_counts` = 6ms (sorun değil).
>
> **Efendim kararı (2026-07-24):** Fix yönü = **materyalize özet tablosu**.
> §1.7 gereği v1 = yalnız `alltime` (en basit çalışan hal; week/month/year zaten
> hızlı, kayan-pencere karmaşasına girme). DB-dışı katman (RSC/ağ/TTFB) hâlâ
> Lighthouse ile doğrulanacak — DB fix'i tek başına yetmeyebilir.
>
> ## 🎯 GÜNCELLEME 2 (2026-07-24): Lighthouse — DARBOĞAZ CLIENT-SIDE, DB DEĞİL
>
> Efendim 4 sayfa için Lighthouse (mobil) verdi (`lighthouse/24-07-2026/`).
> **4 gün önceki "%85 DB dışında" hipotezi DOĞRULANDI:**
>
> | Sayfa | Perf | TTFB | LCP | TBT | Interactive |
> |---|---|---|---|---|---|
> | dashboard | 64 | **50ms** | 5.8s | 480ms | 6.8s |
> | dashboard-alltime | 61 | **50ms** | 5.8s | 610ms | 7.2s |
> | taste | 67 | **50ms** | 5.4s | 490ms | 5.5s |
> | **playlists** | **49** 🔴 | 50ms | 5.4s | **2.070ms** 🔴 | **11.1s** 🔴 |
>
> **TTFB her sayfada 50ms** → sunucu+DB anında yanıt veriyor. Kullanıcının
> gördüğü yavaşlık **client-side**: LCP 5.4-5.8s + JS bloklama.
>
> **En kritik /playlists** ana thread dökümü:
> - Toplam **3.595 KiB** (3,5 MB), Script Evaluation **3.562ms**, bootup 3.9s,
>   ana thread toplam **10,5s**.
> - Yani P0'ın gerçek tarifi = **client kod bölme + bundle küçültme**, DB değil.
>
> **DB cache (0127) yine değerliydi:** cold-start senaryosu (7sn) gerçekti +
> cron yükü azaldı. Ama kullanıcının HİSSETTİĞİ gecikme burada değildi — o,
> client JS'te. P0 v2 = client tarafı (Suspense/code-split/bundle).
>
> --- *(aşağısı 2026-07-20 orijinal raporu — o günkü 503ms artık geçerli değil)* ---

> **FAZ P1 çıktısı** (plan: `archive/planlar/02-icerik-felsefesi-ve-performans.md`).
> Efendim'in şikâyeti: *"Aylık → Haftalık yaklaşık 5 saniye, Haftalık → Yıllık
> yaklaşık 3–4 saniye."*
> **Tarih:** 2026-07-20 · **Yöntem:** canlı DB, `EXPLAIN (ANALYZE, BUFFERS)`
> · **Test kullanıcısı:** en çok veriye sahip hesap (124.619 kayıt)
>
> ⚠ **Bu rapor kod değişikliği İÇERMEZ.** Efendim'in kuralı (§1.5 ile birebir):
> *"Amaç yalnızca optimizasyon yapmak değil, önce darboğazı doğru tespit etmektir."*

---

## 🔴 EN ÖNEMLİ BULGU: darboğaz veritabanı DEĞİL

Dashboard filtre değişiminde **3 RPC** çalışıyor (`dashboard/page.tsx:101-103`,
`Promise.all` ile paralel):

| RPC | Tüm Zamanlar | Yıllık | Haftalık |
|---|---|---|---|
| `recap_listening_summary` | **503 ms** | 43 ms | 8 ms |
| `recap_top_tracks` | 134 ms | — | — |
| `recap_top_artists` | 124 ms | — | — |
| **Toplam (paralel → en yavaş)** | **~503 ms** | ~50 ms | ~15 ms |

**Efendim'in gözlemi 3.000-5.000 ms. DB en fazla 503 ms.**
→ Sürenin **%85+'ı DB dışında.** Optimizasyona DB'den başlamak yanlış olurdu —
ölçmeseydik tam bunu yapacaktık.

### Kalan %85 nerede? (hipotezler — henüz ÖLÇÜLMEDİ)

Filtre değişimi `PeriodSelector` → URL query (`?period=`) → **tam sayfa server
re-render** akışıyla çalışıyor. Adaylar:

1. **Server round-trip + RSC payload** — her filtre tıklaması yeni bir sunucu
   isteği; sayfanın TAMAMI yeniden render ediliyor (yalnız "Dinlemelerim"
   bölümü değil).
2. **Sayfadaki diğer veri çağrıları** — `page.tsx` yalnız bu 3 RPC'yi değil,
   recap kartları/freshness/taste gibi başka veriyi de çekiyor; filtre
   değişince onlar da yeniden çalışıyor olabilir.
3. **Ağ gecikmesi** — Vercel ↔ Supabase gidiş-dönüşü (bölge farkı varsa ciddi).
4. **Cold start** — seyrek trafikte fonksiyon soğuk başlangıcı.

**Sonraki adım (FAZ P2):** tarayıcı tarafı ölçüm — Network sekmesinde
filtre tıklaması → yanıt gelişi arası süre, RSC payload boyutu, TTFB.
Bu ölçüm Efendim'in açık izniyle yapılmalı (`/screenshots` + DevTools).

---

## İkincil bulgu: `recap_listening_summary` neden 40× yavaş?

Fonksiyon tanımı (canlıdan okundu):

```sql
SELECT SUM(pe.ms_played), COUNT(DISTINCT pe.track_id),
       COUNT(DISTINCT t.artists[1])
FROM play_events pe
JOIN tracks t ON t.id = pe.track_id      -- ← maliyetin kaynağı
WHERE pe.user_id = p_user_id AND ...
```

- **Tüm Zamanlar:** `Buffers: shared hit=246672` — neredeyse tüm tablo okunuyor
- **Yıllık:** `hit=3230` (76× daha az)

Maliyet `JOIN tracks` + `COUNT(DISTINCT t.artists[1])` ikilisinde. Sanatçı
sayısı için her `play_event` satırı `tracks`'e join ediliyor.

**Olası iyileştirmeler (uygulanmadı — P2'ye ait, önce tarayıcı ölçümü):**
- `total_artists`'i ayrı/önbelleğe alınmış bir yoldan hesaplamak
- "Tüm Zamanlar" için materyalize özet (kullanıcı başına 1 satır, cron ile tazelenir)
- Sayfa açılışında yalnız varsayılan filtreyi yükleyip diğerlerini tembel çekmek

⚠ **Bunların hiçbiri henüz gerekli olmayabilir** — 503 ms, 5 saniyelik
şikâyetin küçük bir parçası. Önce gerçek darboğaz bulunmalı.

---

## Yöntem notu (tekrar üretilebilirlik)

```sql
explain (analyze, buffers)
select * from recap_listening_summary('<user_id>'::uuid, null, now());
-- p_from = null           → Tüm Zamanlar
-- p_from = now()-'365d'   → Yıllık
-- p_from = now()-'7d'     → Haftalık
```

İlk ölçümde 10,5 sn görülmüştü; bunun 2,2 sn'si **test sorgusunun kendi
kullanıcı-bulma alt sorgusundandı** (`order by count(*) desc`), RPC'ye ait
değildi. Kullanıcı id'si sabitlenerek yeniden ölçüldü — *ölçüm aracının
kendisi de yanıltabilir.*
