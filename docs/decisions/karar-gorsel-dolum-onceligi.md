# Karar — Görsel dolumunda "kullanıcının gördüğü önce" önceliği

> **Karar tarihi:** 2026-07-29 · **Karar veren:** Efendim
> **Durum:** ✅ UYGULANDI (migration 0147, canlıda ölçüldü)
> **İlkeler:** §1.5 (ölç) · §1.6 (rate-limit) · §1.7 (katman katman) · §1.8 (forward-fix)

---

## Sorun

Görsel doluluğu canlı ölçümle (2026-07-29):

| Varlık | Dolu | Hedef |
|---|---|---|
| Sanatçı görseli (`artists.image_url`) | **%2,3** (144/6.178) | %70 |
| Track kapağı (`tracks.image_url`) | **%8** (2.507/31.617) | %85 |

Kullanıcı recap, dashboard ve `/gecmis` sayfalarında **çoğunlukla gri kutu**
görüyor. Cron'lar kurulu ve çalışıyor — sorun **kod değil, hız**: son 24 saatte
24 kapak turundan 9'u `blocked` (Spotify cooldown). Yavaşlık bilinçli koruma
(§1.6: 250ms geçit, batch limiti) + Spotify Dev Mode tavanından geliyor.

**Bu tempoda hedefe ulaşmak aylar alır.** Dolayısıyla asıl soru "ne kadar hızlı
dolduruyoruz" değil, **"hangi sırayla dolduruyoruz"**.

## Değerlendirilen üç seçenek

| Seçenek | Değerlendirme |
|---|---|
| **A. Olduğu gibi bırak** | Güvenli ama gri kutular aylarca sürer |
| **B. Hızlandır** (batch/sıklık artır) | ⚠ 429 riski gerçek — 2026-07-12'de Spotify uygulamayı **6,4 saat** cezalandırdı, görseller VE zenginleştirme birlikte durdu |
| **C. Öncelik ver** ✅ | Aynı istek bütçesi, akıllı sıra — **seçildi** |

**Efendim'in gerekçesi:** *"Kullanıcı her sayfaya girdiğinde önüne pek çok görsel
geliyor; ilk defa geliyorsa kaydediliyor, sonra DB'den geliyor. Arka planda da
görme önceliği en yüksek olanlar cron ile çekiliyor."* Yani lazy-cache (anlık)
ve cron (arka plan) birlikte çalışır; cron'un sırası kullanıcı önceliğine göre olur.

## Efendim'in kritik sorusu — ve ölçümle cevabı

> *"Kullanıcının görme ihtimali yüksek görseller sürekli hesaplanacak. Bu bizim
> UI'ı ve asıl kullanıcının kullandığı sistemi yavaşlatır mı? Yoksa iş tamamen
> Railway/cron'da olduğu için kullanıcıya performans kaybı yaşatmaz mı?"*

**Cevap: mimari olarak güvendeyiz, ama dolaylı bir risk vardı — ölçüldü.**

Skor hesabı kullanıcı isteğinde değil, **cron'da** çalışır. Kullanıcı sayfa
açtığında bu sorgu koşmaz; yalnız hazır `artists.image_url` kolonu okunur.

**ANCAK** Rosso ve worker **aynı Postgres'i** paylaşır (60 bağlantılık havuz).
Ağır bir cron sorgusu CPU/bellek/bağlantıyı ortak havuzdan yer ve yoğun anda
kullanıcıya gecikme olarak yansıyabilir. Bu yüzden iki aday canlıda
`EXPLAIN ANALYZE` ile karşılaştırıldı:

| Yöntem | Süre | Disk okuma |
|---|---|---|
| (a) `play_events` tarayıp gerçek dinlenme skoru | **5.371 ms** | 210.314 buffer |
| (b) `recaps` payload'undaki hazır `top_artists` | **106 ms** | ~500 satır |

**50 kat fark.** (a) zaten 0143'te denenmiş ve **timeout** vermişti (0144 ile geri
alındı) — bu ölçüm onu bağımsız olarak doğruladı. **(b) seçildi.**

Efendim'in sezgisi doğruydu: naif yöntem gerçekten kullanıcıya yansıyabilirdi.

## Neden recap payload'ı doğru kaynak

Worker'ın zaten hesapladığı recap özeti okunur; **333k satırlık `play_events`'e
hiç dokunulmaz**. Üstelik `top_artists` listesi **tam olarak kullanıcının gördüğü**
sanatçılardır (proxy değil, doğrudan karşılık) ve ağırlık da hazır gelir:

```json
[{"name": "Coldplay", "plays": 55, "image_url": null}, ...]
```

## Uygulama (migration 0147) — iki aşamalı

**AŞAMA 1:** recap'lerde geçen boş sanatçılar, `plays` toplamına göre azalan sıra.
**AŞAMA 2:** kota artarsa eski `ORDER BY id` davranışı **aynen** sürer.

### ⚠ Uygulama sırasında ölçümle bulunan iki tuzak

1. **İlk sürüm TIMEOUT verdi.** "Tüm boş sanatçıları sırala, sonra köprü ara"
   yazınca 6.034 sanatçının hepsi için `tracks` JOIN'i çalıştı — ağır iş
   `LIMIT`'ten **önce**. Bu, 0143'ün birebir aynı tuzağıydı.
   → Çözüm: **önce `LIMIT`'le küçük hedef kümesi**, sonra köprü.
2. **Düz JOIN'de planner GIN indeksini bıraktı**, `tracks` üzerinde Seq Scan
   yaptı (1.753 ms). → Çözüm: `CROSS JOIN LATERAL` + `LIMIT 1` ile sanatçı
   **başına** indeksli arama → `idx_tracks_artists_gin` kullanılıyor.

**Nihai canlı ölçüm: 58 ms.** (§1.5: "başarılı döndü" yetmez, ölçüldü.)

### Canlı doğrulama

- İlk 12 aday: Imagine Dragons (4.861), League of Legends (4.642), XXXTENTACION
  (3.035), blackbear, Semicenk, KALEO, Model, Eminem, Radiohead… — hepsi
  AŞAMA-1, hepsinin köprüsü var.
- `p_limit=250` → 194 görünür + 56 katalog = 250, **tekrar yok** (aşama geçişi doğru).
- worker 518/518 test geçti (sıfır regresyon).

## Sınırlar (dürüstçe)

- Öncelik kümesi **194 sanatçı** (recap'lerde geçenler). Bitince AŞAMA 2 devralır;
  kalan ~5.840 için sıra yine keyfî. **Hepsini kapsayan çözüm değil** — §1.7 gereği
  önce çalışan hâl.
- **İstek sayısı DEĞİŞMEDİ**: aynı batch, aynı §1.6 korumaları. Yalnız sıra
  değişti → **429 riski artmıyor**.
- Track kapağı (`cover_backfill`) bu turda **ele alınmadı** — ayrı iş.
- Öncelik recap'e bağlı; recap üretilmemiş yeni kullanıcının sanatçıları AŞAMA
  2'de kalır. (`recap_refresh` cron'u zamanlanınca bu kendiliğinden iyileşir.)

## İlgili

- Ders: `spotify-rate-limit-cezasi-dersi` (6,4 saat ceza — B seçeneğinin riski)
- Migration: `supabase/migrations/0147_artist_image_backfill_recap_priority.sql`
- Geçmiş: 0143 (timeout veren ilk deneme) → 0144 (skor kaldırıldı) → **0147** (bu karar)
