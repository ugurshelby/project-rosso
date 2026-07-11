# Efendim'in Eylem Listesi (2026-07-12)

> Bunlar **benim yapamadığım**, sizin elinizle yapılması gereken işler.
> Kod tarafı hazır ve bekliyor. Her madde: **ne · neden · nasıl · sonuç.**

---

## 1. 🔴 YouTube Music'i "Production"a alın (7 GÜN KURALI)

**Sorun:** `ytmusic_liked` cron'u canlıda **`error`** veriyor. Sebebini rapor buldu.

Google Cloud projeniz **"Testing"** durumunda. Bu durumda **refresh token 7 günde
ölüyor** — yani YouTube Music bağlantınız her hafta kendiliğinden kopuyor.

Bu bir kod hatası değil, bir **ayar** meselesi. Kod düzeltilemez; proje durumu
değişmeli.

**Nasıl:**
1. https://console.cloud.google.com/apis/credentials/consent adresine gidin
2. Rosso projesini seçin
3. **"Publishing status"** bölümünde **"PUBLISH APP"** düğmesine basın
4. Durum **"In production"** olmalı

**Not:** Doğrulama (verification) süreci istenebilir. Yalnız kendi verinize
eriştiğiniz için genelde hızlı geçer; sorulursa haber verin.

**Sonuç:** YT Music bağlantısı artık haftalık kopmaz. Beğeni ve geçmiş senkronu
kalıcı çalışır.

---

## 2. 🟡 Katalog dolgu cron'unu Railway'e ekleyin

**Ne kazandırır:** Taşıma doğruluğu **%2,5 → ~%99**.

**Neden:** Taşıma motoru şarkıları eşleştirirken önce **ISRC** (şarkıların uluslararası
kimlik numarası) arıyor. Ama kataloğumuzda ISRC yalnız **292/11.691** şarkıda var.
Yani pratikte tüm taşıma en zayıf yolla — tahmini metin aramasıyla — yapılıyor.

Buna karşılık `spotify_id` **%99,8** dolu. Rapor doğruladı: Spotify ID'den ISRC
çekilebiliyor ve **50'lik batch** çalışıyor → 11.668 şarkı = **234 istek**.

Aynı çağrı `duration_ms`, `album` ve `release_year` alanlarını da dolduruyor.
**Tek işte dört sorun.**

**Nasıl (Railway):**
1. Rosso worker projesinde **yeni bir Cron servisi** ekleyin
2. Komut: `python -m app.cron.catalog_backfill`
3. Zamanlama: `*/10 * * * *` (10 dakikada bir)
4. Ortam değişkenleri: mevcut worker ile **aynı** (SPOTIFY_CLIENT_ID/SECRET gerekli)

**Ne kadar sürer:** Tur başına 400 şarkı → **~5 saatte** katalog dolar. Sonra
kuyruk boşalır ve cron hiç istek atmaz (maliyet sıfır). Yeni şarkılar geldikçe
otomatik dolgulanır.

**Güvenli:** Dolgu asla veri **silmez** (COALESCE). Kota biterse kaldığı yerden
devam eder. Bulunamayan şarkı işaretlenir, sonsuz döngü olmaz.

---

## 3. 🟡 Spotify Extended Quota başvurusu (ürün kararı)

**Durum:** Rapor iki şeyi netleştirdi:
- Dev Mode limiti **25 kullanıcı** (5 değil — sandığımızdan geniş)
- **Ama** Spotify, *"hobi projesi"* görünen ve *"yasaklı veri birleştirme"* yapan
  başvuruları **reddediyor**

⚠ **Bu bir risk.** Rosso'nun tüm değeri çok-platformlu birleştirmede. Rapor diyor ki
Spotify ToS'u *"rakip servis"* yaratmayı yasaklıyor ve Rosso kendini
**"kütüphane yönetim aracı"** olarak konumlandırmalı.

**Bu bir kod işi değil, bir ürün/konumlandırma kararı.** Başvuru öncesi beraber
konuşmamız gerekiyor — yanlış konumlandırma kalıcı ret demek.

**Şimdilik:** 25 kullanıcıya kadar sorun yok. Acele etmeyin.

---

## 4. 🟢 YouTube kota gerçeği (bilginiz olsun, aksiyon yok)

Rapor gerçek maliyeti verdi ve **bizim yorumumuz yanlıştı**:

| İşlem | Kota |
|---|---|
| Arama (`search.list`) | **100 birim** |
| Playlist'e ekleme | 50 birim |
| **Şarkı başına toplam** | **150 birim** |
| Günlük kota (tüm proje) | 10.000 birim |
| **Günde taşınabilir** | **~66 şarkı** |

50 şarkılık sınırımız **doğruymuş** — hatta cömert. Tek taşıma günlük kotanın
%75'ini yiyor.

Kullanıcı artık bunu **dürüstçe** görüyor: *"Sebebi bizde değil: YouTube'un günlük
arama kotası tüm uygulama için ~66 şarkı."*

Kalıcı çözüm kota artırımı başvurusu — ama Google'ın onayına bağlı.

---

## 5. 🟢 Vibe kartı görselleri (eski bekleyen iş)

Recap'teki vibe kartları hâlâ **placeholder** SVG kullanıyor. Gerçek görselleri
siz temin edecektiniz — hatırlatma.

---

## Raporun yanıldığı yer (kayıt için)

Rapor `duration_ms` sorununu şöyle açıkladı:
> *"duration_ms = 0, çalınamaz içeriğin göstergesidir; bitrate 0 demek bölgede
> çalınamıyor demektir."*

**Bu yanlış.** Ölçtüm: değer **0 değil, NULL** — 11.692'de 11.692 NULL, sıfır olan
**hiç yok**. Yani veri hiç yazılmamış.

Gerçek sebep **bizim kodumuzdaydı**: `insert_tracks_batch` bu alanı yazmaya hazırdı
ama `export_runner.py` payload'a hiç koymuyordu. Üstelik `recently_played` bu veriyi
Spotify'dan **çekiyordu ama atıyordu**. İkisi de düzeltildi.

Raporun bazı bölümleri **eSDK** (gömülü cihaz SDK'sı — hoparlör, araba teyibi)
belgelerinden konuşuyor: `SpMetadata`, `credentials_blob`, `kSpErrorAPIRateLimited`.
Biz **Web API** kullanıyoruz. O öneriler bize uymuyor, uygulamadım.
