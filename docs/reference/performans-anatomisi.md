# Rosso Performans Anatomisi

> **Ne bu belge:** Her sayfanın, her bölümün açıldığında veritabanıyla ne konuştuğunun
> tam dökümü. Tahmin yok — her süre canlı veritabanında `EXPLAIN ANALYZE` ile ölçüldü.
>
> **Kim için:** Efendim'in "hangi bölümü nasıl değiştirsem ne kazanırım" kararını
> verebilmesi için. Bu yüzden teknik gerçeklik tam, ama dil benzetmeli.
>
> **Ölçüm tarihi:** 2026-07-30 · **Ölçüm yöntemi:** `pg_stat_statements` (gerçek
> kullanıcı trafiğinin biriktirdiği istatistik) + `EXPLAIN ANALYZE` (tek sorgunun
> planı ve gerçek süresi) · Chrome/Lighthouse kullanılmadı, bilinçli olarak.
>
> ### ⚠ Sayıları okuma kuralı — bu kutuyu atlamayın
>
> `pg_stat_statements` **31 günlük birikim** gösteriyor (sıfırlanma: 2026-06-29,
> pencere: 30 gün 20 saat). Bu yüzden tablolardaki **"toplam" kolonu bir kullanıcının
> beklediği süre DEĞİL** — bir ayda o sorguya harcanmış tüm zamanın toplamıdır.
>
> **Örnek:** Oturum kurulumu satırı `356.688 çağrı · 0,076 ms ortalama · 27 s toplam`
> diyor. Buradaki tek gerçek kullanıcı deneyimi **0,076 ms**'dir — saniyenin on üç
> binde biri. 27 saniye, 31 günde birikmiş toplamdır.
>
> *Alegori:* Bir binada 356 bin kez asansör düğmesine basılmış, her basış 0,1 saniye.
> "Toplam 10 saat düğmeye basıldı" doğru bir cümledir ama kimse 10 saat asansör
> beklemiyor.
>
> **Karar verirken bakılacak kolonlar:** `ortalama` (kullanıcının hissettiği) ve
> `çağrı/gün` (yükün büyüklüğü). `toplam` yalnızca "hangi sorgu en çok kaynak yiyor"
> sıralaması için vardır.
>
> ### ⚠⚠ İkinci kural — aynı sorgu her ölçümde farklı sürüyor (2026-07-30 II. tur)
>
> Belgenin ilk turunda `EXPLAIN ANALYZE` sayıları "en iyi durum", `pg_stat_statements`
> "gerçek durum" diye ayrılmıştı ve fark **önbellek sıcaklığına** bağlanmıştı.
> İkinci turda bu **ölçülerek çürütüldü.**
>
> **Ölçüm:** Aynı sorgu (`user_hourly_play_counts` gövdesi), aynı kullanıcı, aynı
> plan, üç ardışık koşum:
>
> | Koşum | Süre | `Sort Method` |
> |---|---|---|
> | 1 | **165 ms** | external merge Disk 1464 kB |
> | 2 | **795 ms** | external merge Disk 1464 kB |
> | 3 (work_mem 32MB) | **2365 ms** | quicksort Memory 3073 kB ✅ |
>
> Diske taşma **bittiği** koşum en yavaşı. Yani taşma suçlu değil.
>
> **Önbellek ölçümü kesin cevabı verdi:**
>
> | Tablo | `heap_blks_hit` | `heap_blks_read` | İsabet |
> |---|---|---|---|
> | `play_events` | 126.231.774 | **0** | **%100** |
> | `tracks` | 84.540.400 | **0** | **%100** |
> | *Tüm public şeması* | — | 24 kB | **%100,00** |
>
> **Veri zaten bellekte, diskten hiç okunmuyor.** `shared_buffers` 224 MB,
> tüm veritabanı 183 MB — sığıyor.
>
> **Sonuç: değişken CPU.** Supabase örneğinin CPU'su paylaşımlı; aynı iş bazen
> 165 ms, bazen 2365 ms sürüyor. Bu, **14 kat** oynaklık demek.
>
> *Alegori:* Aynı mesafeyi aynı arabayla gidiyorsunuz ama yol bazen boş bazen
> tıkalı. Arabayı değiştirmek (sorgu optimizasyonu) yardımcı olur, ama seyahat
> süresini asıl belirleyen trafik.
>
> **Bu belgedeki TÜM `EXPLAIN ANALYZE` sayıları bu oynaklığı taşır.** Tek tek
> sayılara değil, **büyüklük sırasına** bakılmalı: 5 ms mi, 500 ms mi, 5000 ms mi.
> `pg_stat_statements` ortalamaları (yüzlerce çağrının ortalaması) bu gürültüyü
> yumuşattığı için **karar verirken onlar esas alınmalı.**
>
> **Durum:** Yazılıyor. Bölümler sırayla ekleniyor; en altta ilerleme tablosu var.
>
> ### 🔴🔴 BU BELGEYİ KULLANMA KURALI (2026-07-31, `docs/README.md` «İnceleme belgesi»)
>
> **Buradaki hiçbir sayıya iş yaparken güvenme — o kısmı YENİDEN ÖLÇ.**
> Belge *nereye bakacağını* söyler, *ne bulacağını* değil.
>
> Bu belge dört düzeltme turu geçirdi ve her tur bir öncekinin ölçülmemiş
> iddiasını çürüttü. Uygulama turunda bir kez daha: paket #3'ün kapsamı yanlış
> yazılmıştı (yarısı zaten çözülmüştü) ve maliyeti **14 kat abartılıydı**
> (1342+988 ms → gerçek 126+61 ms).
>
> **Sebep basit: ölçüm bozulur, yöntem bozulmaz.** Bu belgenin kalıcı kısmı
> birkaç sayfalık yöntemdir — tazelik sınıfları (A/B/C/D), paket sözleşmesi
> (§12.4), *"paket yoksa hazırlanıyor"* kuralı. Geri kalanı bir günlük
> `pg_stat_statements` fotoğrafı.
>
> Bundan sonraki inceleme belgeleri bu boyutta yazılmaz → `docs/README.md` «İnceleme belgesi»,
> gerekçesi `ogrenilen-dersler.md` §9.

---

## Bu belgeyi nasıl okumalı

Her sayfa bölümü şu beş soruyla anlatılıyor:

| Soru | Ne demek |
|---|---|
| **Ne istiyor** | Ekranda görünen şey (ör. "en çok dinlediğin 5 şarkı") |
| **Kimden istiyor** | Hangi tablo / hangi veritabanı fonksiyonu |
| **Ne zaman istiyor** | Sunucuda sayfa çizilirken mi, tarayıcıda sonradan mı |
| **Kimi bekliyor** | Bu istek başka bir isteğin bitmesini bekliyor mu (sıra) yoksa aynı anda mı gidiyor (paralel) |
| **Ölçüm** | Gerçek süre + neden o kadar sürdüğü |

Süreler için ortak dil:

- 🟢 **< 100 ms** — kullanıcı fark etmez
- 🟡 **100–500 ms** — fark eder ama katlanır
- 🟠 **500–1500 ms** — "yavaş" der
- 🔴 **> 1500 ms** — "bozuk" der, sekmeyi kapatır

---

## ⭐ Çerçeve — Tazelik Bütçesi (Efendim'in kararı, 2026-07-30)

> Bu bölüm belgenin **omurgası.** Aşağıdaki sayfa bölümleri "bu sorgu neden yavaş"
> sorusunu cevaplıyor. Bu bölüm ondan önce gelen soruyu cevaplıyor:
> **"bu verinin ne kadar taze olması gerekiyor?"**
>
> İkinci soru birincisini çoğu zaman gereksiz kılar — çünkü doğru cevap sorguyu
> hızlandırmak değil, **sorguyu kaldırmak.**

### Efendim'in tarifi

> *"Bizim sayfalarımızda her kullanıcı için geçerli bu durum: bazı komponentler ne
> kadar sık olursa o kadar iyidir veri açısından — son dinlenenleri sürekli
> güncellememiz boşuna değil. Ama tıpkı recap ve journey'in aylık hatta yıllık
> birkaç kez güncellemeye ihtiyaç duyması, onun dışında zaten değişmiyor olması
> gibi… çoğu komponent günlük bir kere güncelleme ile zaten yeterlidir.*
>
> *Taste sayfası zaten çoğunlukla değişmeyen, çok uzun zamanlarda değişen
> şeylerdir. Playlist sayfası bile günlük tazelemeyle yeterli olur — kullanıcı
> günde sürekli o playlistten bunu çıkar şuna bunu ekle yaparsa o bizim sorunumuz
> değil. Playlist detay sayfalarının içeriği günlük bir kere çekilir arka planda,
> görselleri vs. hazır olur; playlist önerileri de sürekli değişmek zorunda
> değildir.*
>
> *Yani çoğu şey sabit ve statik Rosso'da. Son dinlenenler gibi istisnalar dışında
> çoğu şey arka planda belirli zamanlarla güncellenen veri paketleri sayesinde
> güncel kalır; sürekli tıklanınca hesaplanmaya gerek kalmaz. DB bizim sonuçta —
> orada istediğimiz şeyi saklayabilir, cron ile orada güncelleriz, UI DB'den alır."*

---

### 🔬 Bu tez ölçüldü ve doğrulandı

Efendim'in *"tüm zamanlar için sadece üstüne ekleme yapılıyor"* tezi, verinin
gerçek davranışıyla sınandı:

| Kaynak | Satır | Tarih aralığı | Son 2 günde | 30 günden eski |
|---|---|---|---|---|
| `api_realtime` (canlı Spotify) | 1.826 | 2 Tem – 30 Tem | **182** | **0** |
| `spotify_export` (ZIP) | **331.247** | 2017 – 26 Tem | **0** | **329.418** |

**Sonuç: veri iki katmana kesin olarak ayrılıyor.**

- **Canlı API yalnız son ~28 güne yazıyor** (30 günden eski kaydı **sıfır**)
- **ZIP verisi yalnız geçmişe** (son 2 günde kaydı **sıfır**), ve **%99,4'ü
  30 günden eski**

İkisi çakışmıyor. Geçmiş gerçekten taş.

**Bunun anlamı çok net:** Dashboard'un 4684 ms harcayarak hesapladığı "tür sayısı"nın
girdisinin **%99,4'ü dün de aynıydı.** Yarın da aynı olacak. Her sayfa açılışında
yeniden hesaplanıyor.

*Alegori:* Bir kütüphanenin envanterini her müşteri geldiğinde baştan sayıyorsunuz.
Envanterin %99,4'ü aylardır aynı raflarda duruyor; yalnız son rafa yeni kitaplar
ekleniyor. Doğrusu: envanteri günde bir kez say, kâğıda yaz, müşteriye kâğıdı göster.

---

### Tazelik sınıfları — her komponent bir sınıfa girer

Efendim'in tarifi, dört sınıfa oturuyor. **Belgedeki her bulgu, ilgili
komponentin hangi sınıfa girdiğiyle birlikte okunmalı.**

| Sınıf | Tazelik ihtiyacı | Nasıl beslenir | Örnekler |
|---|---|---|---|
| **A · Canlı** | Anlık — her açılışta taze | Doğrudan sorgu (ucuz olmalı) | Son Dinlenenler · "Bugün" kartı (Journey) · okunmamış mesaj sayısı |
| **B · Günlük** | Günde 1 kez yeterli | Cron → tablo/payload; UI okur | **Dashboard tüm istatistikleri** · Taste'in tamamı · Geçmiş sayfası · Playlist listesi + detay + öneriler · Mood listeleri · Journey yıl sinyalleri |
| **C · Dönemsel** | Ay/yıl kapandığında | Cron → donmuş payload | Recap kartları · Journey kapanmış yıllar |
| **D · Sabit** | Hiç değişmez | Kodda sabit | Mood başlıkları · **mood kart şarkı sayısı = 50** (Efendim kararı) |

**Kritik gözlem:** Bugün projede **A sınıfı olmayan neredeyse her şey, A sınıfı
gibi davranıyor** — yani her tıklamada hesaplanıyor. Ölçülen tüm 🔴 bulgular bu tek
uyumsuzluktan doğuyor.

---

### Bulguların tazelik sınıfına göre yeniden okunması

Belgede ölçülen ağır sorgular, **doğru sınıfına yerleştirildiğinde** ne olacağı:

| Bulgu | Bugün | Doğru sınıf | Sınıfına konursa |
|---|---|---|---|
| 1.3-A · Dashboard tür sayısı | ~~4684~~ → 🟠 121–1276 ms/tık | **B · Günlük** ✅ **YAPILDI** (0165) | **0,015 ms** ölçüldü |
| 1.4-A · `tracks` seq scan [Hastalık-T] | 🔴 1656 ms/sorgu | — | ⚠ **Paketleme GİZLER, çözmez** — cron aynı JOIN'i öder (bkz. §11.4) |
| 1.6-A · Faz 2 önbelleksiz özet | 🔴 1609 ms/tık | **B · Günlük** | ~4 ms |
| 1.7-A · Saatlik dağılım | ~~1342~~ → 🟢 126 ms/tık | **B · Günlük** ✅ **YAPILDI** (0163) | **0,016 ms** ölçüldü |
| 1.8-A · Dönem değişimi 13 sorgu | 🟠 yalnız `alltime` pahalı (2211 ms) | **B** — ama **yalnız `alltime`** ✅ **YAPILDI** (0167) | **0,012 ms** · hafta/ay/yıl RPC'de kaldı (6–55 ms, bayatlamasın) |
| 2.3-A · Taste Tür DNA | 🔴 1047 ms/tık | **B · Günlük** | ~5 ms |
| 2.4-A · `user_era_shift` | 🟠 1412 ms/tık | **B · Günlük** | ~2 ms |
| 2.5-A · Kronotip | 🟠 988 ms/tık | **B · Günlük** | ~5 ms |
| 2.6-A · Yıldız Sanatçılar | 🟠 923 ms/tık | **C · Dönemsel** (yıl kapanınca) | ~5 ms |
| 4.3-A · Journey yıl sinyalleri | 🔴 3303 ms/tık | **B+C** (cari yıl B, geçmiş C) | ~5 ms |
| 4.4-A · Journey kapak mozaiği | 🟠 171×7 ms/tık | **C · Dönemsel** | ~5 ms |
| 4.5-A · Journey arc ilk üretim | 🟠 948 ms/ilk | **B · Günlük** (cron peşin) | ~2 ms |
| 5.1-A · Mood kart sayısı | 🔴 1533×5 ms/tık | **D · Sabit** ✅ karar alındı | **0 ms** |
| 5.2-A · Geçmiş top şarkılar | 🔴 3205 ms/tık | **B · Günlük** | ~5 ms |
| 6.2-A · Playlist önerileri | 🔴 4400 ms/tık | **B · Günlük** | ~5 ms |

**Toplam tablo:** Ölçülen 🔴/🟠 bulguların **tamamı** B, C veya D sınıfına ait.
Hiçbiri gerçekten A sınıfı (canlı) değil.

---

### Efendim'in "hafta/ay kayan pencere" fikri

> *"aylık ve haftalık için son günü ekle, 1 hafta/1 ay'dan 1 gün eski olan günü
> sil mantığında olmalı"*

Bu, veritabanı literatüründe **artımlı toplama (incremental aggregation)** denen
desen ve doğru fikir. Ama iki uygulama yolu var, biri çok daha ucuz:

| Yol | Nasıl | Maliyet | Karmaşıklık |
|---|---|---|---|
| **A. Gerçek kayan pencere** | Günlük özet tablosu tut; hafta = son 7 satırı topla, ay = son 30 | Çok düşük (7–30 satır toplama) | Orta — günlük özet tablosu + toplama mantığı |
| **B. Dört pencereyi hazır tut** | Cron her gece hafta/ay/yıl/tümü için 4 satır yazar | Çok düşük (4 satır okuma) | **Düşük** ⭐ |

**Önerim: B ile başlamak.** Çünkü aynı sonucu veriyor ve çok daha az yeni parça
getiriyor: `user_listening_summary_cache` tablosu **zaten var** ve "tüm zamanlar"
için çalışıyor (ölçüldü: 3,6 ms). Aynı tabloya `period` kolonu eklenip 4 satır
tutulması, en kısa yol.

A yolu (günlük özet tablosu) daha esnek — ileride "son 90 gün" gibi yeni pencereler
istenirse hesaplama gerektirmez. Ama bugün ihtiyaç 4 sabit pencere; B yeter.

⚠ **Ölçülmesi gereken:** Kayan pencerede bir incelik var — "son 7 gün" bugünü
içeriyorsa ve bugün henüz bitmemişse, sayı gün içinde artmaya devam eder. Cron
gece koşarsa kullanıcı gün içinde dinlediklerini hafta toplamında **göremez.**
Bu kabul edilebilir mi, yoksa "dün akşama kadar" mı demeli? Bu bir **ürün kararı** —
uygulama turunda Efendim'e sorulacak.

---

---

### ⭐⭐ Hedef mimari — "Komponent Paketleri" (Efendim'in tarifi, 2026-07-30)

> *"ZIP'ten gelen veri zaten taş. Kullanıcı ZIP'ini yükledi ve biz ZIP'i işlerken,
> ileride tüm sayfalara hangi komponente ne gidecek bunu şu an bildiğimiz için,
> ZIP arka planda işlenip DB'ye basılırken — yani uygun tablolara aktarılırken —
> bunu **hammadde** gibi düşün. Kullanıcının ZIP'i hangi komponentte nasıl
> kullanılacak, nereye ne lazımsa ona göre **ek bir işleme** yapılabilir.*
>
> *Yani her komponent DB'den **kendi paketini** alır, çözümler gibi düşün. DB'de
> komponentlere özel paketler olur; her komponent kendi paketini çağırır, tak diye
> gelir, hesaplama olmaz. Günlük/haftalık/aylık güncelleme gerekliliği komponent
> tipine göre olur, cron'larımız sayesinde uygun komponent DB paketi güncellenir.
> Zaten realtime API — Spotify bağlantısı — çoğu komponentte ZIP'in üstüne ekleme
> yapan bir sistemdir."*

**Bu, tazelik bütçesinin (yukarısı) mimari karşılığı.** Yukarıdaki bölüm "ne kadar
sık" sorusunu cevaplıyor; bu bölüm "**nerede durur, nasıl beslenir**" sorusunu.

#### Alegori: Fabrika, raf, müşteri

```
HAMMADDE            FABRİKA                 RAF                    MÜŞTERİ
ZIP dosyası    →    ZIP işleme + cron   →   komponent paketi   →   UI okur
(331k satır)        (ağır hesap burada)     (DB'de hazır satır)    (tak diye)

Spotify API    →    günlük ekleme       →   aynı paket güncellenir
(1.826 satır)       (ince fark)
```

Bugünkü hâl ise şu: **fabrika yok, müşteri hammaddeyi kendi işliyor.** Kullanıcı
sayfayı her açtığında 331 bin satırlık hammadde masaya yayılıyor.

#### 🔬 Tarifin ölçülmüş doğrulaması — ve bir ince ayrım

*"Realtime API çoğu komponentte ZIP'in üstüne ekleme yapan bir sistemdir"*
tezini üç gerçek kullanıcıda sınadım:

| Kullanıcı | ZIP satır | API satır | ZIP süre (ms) | API süre (ms) |
|---|---|---|---|---|
| 08850f96 | 122.996 | 1.263 | 18.210.069.800 | 247.940.987 |
| ae1a8193 | 77.312 | 0 | 13.570.171.130 | — |
| dde78cac | 124.371 | 563 | 17.320.205.556 | 108.343.330 |

**Süre için tez tam doğru** — `ms_played` toplanabilir bir metrik:
`ZIP toplamı + API toplamı = gerçek toplam`. ✅

**Ama tekil sayımlar toplanamıyor:**

| Kullanıcı | ZIP tekil şarkı | API tekil | Toplasak | **Gerçek** | Hata |
|---|---|---|---|---|---|
| 08850f96 | 11.227 | 420 | 11.647 | **11.285** | +362 fazla |
| dde78cac | 20.543 | 405 | 20.948 | **20.581** | +367 fazla |

Sebep: API'den gelen şarkıların **~%87'si ZIP'te zaten var** — kullanıcı sevdiği
şarkıyı yine dinliyor. Toplarsak aynı şarkıyı iki kez sayarız.

*Alegori:* Ambardaki 11.227 farklı ürünün üstüne bu hafta 420 ürün daha geldi.
Ama gelenlerin 362'si ambarda **zaten olan** ürünlerin yenisi. Ambardaki **çeşit**
sayısı 11.647 değil, 11.285.

#### 📐 Bundan çıkan tasarım kuralı — paket ne tutmalı?

Bu ölçüm, paket tasarımının en kritik kuralını veriyor:

> **Paket "hesaplanmış sonuç" değil, "birleştirilebilir ara ürün" tutar.**

| Metrik tipi | Örnek | Pakette nasıl tutulur | Güncelleme |
|---|---|---|---|
| **Toplanabilir** | süre, çalma sayısı | Doğrudan sayı | `paket += yeni` ✅ ucuz |
| **Toplanamaz (tekil)** | tekil şarkı/sanatçı/tür sayısı | **Kimlik kümesi** veya yeniden say | Kümeye ekle, sonra say |
| **Sıralı (top-N)** | top 5 şarkı/sanatçı | Top-**50** tut, 5'i göster | Yeni gelenle karşılaştır |
| **Dağılımsal** | saatlik desen, tür payları | 24/N kutuluk sayaç dizisi | Kutuya ekle ✅ ucuz |

**Neden top-N'de "50 tut, 5 göster":** Yalnız top-5 tutulursa, altıncı şarkı bugün
öne geçtiğinde paketin bunu bilmesi imkânsız — baştan hesap gerekir. Top-50
tutulursa günlük ekleme sıralamayı paket içinde düzeltebilir.

⚠ **Bu, uygulama turunun en kritik ayrıntısı.** Paket şeması yanlış tasarlanırsa
"günlük ekleme" mümkün olmaz ve cron her gece tam hesap yapmak zorunda kalır —
çalışır ama ZIP büyüdükçe cron süresi büyür.

#### Hangi paket hangi komponente gider — hedef tablo

Ölçülen bulgulara göre gereken paketler (isimler önerimdir, kesin değil):

| Paket | Besleyeceği komponentler | Sınıf | Bugünkü maliyet |
|---|---|---|---|
| ✅ **`user_stats_pkg`** **VAR** (0165) | Dashboard StatBar (4 kutu) · **Profil tür haritası** | B · Günlük | ~~4684~~ → 🟢 **0,015 ms** |
| ✅ **`user_period_pkg`** **VAR** (0167) — **1 satır**, 4 değil | Dashboard "Dinlemelerim" (yalnız Tüm Zamanlar) | B · Günlük | ~~2211+1424~~ → 🟢 **0,012 ms** |
| ✅ **`user_pattern_pkg`** **VAR** (0163) | Saatlik dağılım · platform donut (Dashboard) | B · Günlük | ~~1342 + 988~~ → 🟢 **0,016 ms** |
| **`user_taste_pkg`** (kısmen VAR) | Tür DNA · kimlik rozetleri · era | B · Günlük | 🔴 1047 + 1412 ms |
| **`journey_year_pkg`** | Journey yıl kartları + kapak mozaiği | B+C | 🔴 3303 + 1200 ms |
| ✅ **`playlist_reco_pkg`** **VAR** (0173) | Playlist önerileri | B · Günlük | ~~4400~~ → 🟢 **0,081 ms** (gerçek: 6163 ms'ti) |
| ✅ **`mood_pkg`** **VAR** (0169) | Mood şarkı listeleri (`/mood/[key]`) | B · Günlük | ~~1533~~ → 🟢 **0,071 ms** |
| `recaps.payload` ✅ **VAR** | Recap kartları | C · Dönemsel | 🟢 1,7 ms |
| `match_daily_slots` ✅ **VAR** | Keşif eşleşmeleri | B · Günlük | 🟢 23,7 ms |
| `user_top_strips` ✅ **VAR** | Taste iki şerit | B · Günlük | 🟢 5 ms |

**Üçü zaten var ve çalışıyor** (🟢 satırlar) — bu, deseni kanıtlıyor. Kalan yedisi
eksik.

#### 🔴 Cron bütçesi — mimarinin en büyük açığı (II. tur eklemesi)

⚠ **Bu bölüm ilk turda YOKTU ve en ciddi eksikti.** Belge tüm ağır işi sayfadan
cron'a taşıyor ama cron'un ne kadar süreceğini hiç hesaplamıyordu.

**Ölçülmüş kullanıcı-başına maliyetler:**

⚠ **III. turda DÜZELTİLDİ.** II. turdaki 5107 ms rakamı **2 örneklik** bir ölçümden
geliyordu (§11.5.2'nin uyardığı hata, belgenin kendi içinde). 505 çağrılık gerçek
trafik bakılınca tablo değişti:

| Orkestratör | Kullanıcı başına (ort.) | Örnek | En kötü |
|---|---|---|---|
| `refresh_user_taste()` | **505 ms** ✅ | **505 çağrı** | 7531 ms |
| `refresh_listening_summary_cache()` | 4331 ms | ⚠ 6 çağrı | 7740 ms (min 191) |
| `build_journey_arc()` | 948 ms | ⚠ 3 çağrı | 1933 ms (min 3,6) |

**`refresh_user_taste` on kat ucuzmuş** — 5107 değil 505 ms. Diğer ikisinin örnek
sayısı hâlâ düşük; min–max aralıklarının genişliği (191–7740) tek bir ortalamaya
güvenilemeyeceğini gösteriyor.

**Kullanıcı listesi maliyeti ölçüldü: ~0 ms.** `recap_user_ids()` ve
`recap_real_user_ids()` anında dönüyor. Yani cron süresinin tamamı **gerçek işte**
geçiyor, kullanıcılar arası geçişte değil — Efendim'in sorduğu "biri bitince
diğerine geçildiğinde ne kadar süre gidiyor" sorusunun cevabı: **sıfır.**

**Mevcut cron'ların kapsamı** (`pipeline_runs`): `taste_refresh` ort. 20,6
kullanıcı · `recap_refresh` 17,4 · `match_batch` 32,3.

**Bir cron kaç kullanıcı işliyor?** `taste_runner.py`'ye bakıldı: **tek cron,
tüm kullanıcıları `for` döngüsüyle sırayla işliyor** (kullanıcı başına bir cron
değil). Bir kullanıcının hatası diğerlerini durdurmuyor (izole) — desen doğru.

**Düzeltilmiş ölçek tahmini** (7 paket, kullanıcı başına ~1,5 s varsayımıyla —
ölçülen 505 ms + henüz ölçülmemiş paketler için pay):

| Gerçek kullanıcı | Gecelik cron işi | Durum |
|---|---|---|
| **3** (bugün) | ~30 saniye | 🟢 |
| 100 | ~17 dakika | 🟢 |
| 1.000 | **~3 saat** | 🟡 gece penceresine sığar ama tek çağrıya sığmaz |
| 10.000 | ~29 saat | 🔴 kuyruk + paralellik şart |

⚠ **II. turdaki "1.000 kullanıcıda 10 saat" alarmı ölçümle YUMUŞADI** (~3 saat).
Ama **sorun kaybolmadı, ertelendi**: 10.000'de hâlâ kırılıyor. Efendim'in
"olabilirmiş gibi sağlam temele oturtalım" talimatı geçerli.

**✅ IV. tur — paket sözleşmesi kararları bu tabloyu bir kez daha küçülttü
(2026-07-31, §12.4-C):**

| Karar | Etkisi |
|---|---|
| Journey **aylık** (günlük değil) | Bu paketin gece yükü **30 kat** düştü |
| 3 paket **delta** (`user_stats`, `user_pattern`, `user_period`) | 124 bin satır yerine ~62 satır işlenir |
| Playlist önerisi **son 30 gün süzgeci** | 113 playlist yerine ~15 → 8,5 dk yerine ~70 sn |
| `is_test` **tazelenmez** | Gece işi 33 değil **3** kullanıcıyla ölçeklenir |

**Yani mimari, ölçek sorununu tasarım aşamasında karşıladı** — kuyruk/batch
altyapısı hâlâ 10.000 kullanıcı için gerekli, ama artık **ertelenebilir** bir
iş; kırılma noktası çok daha uzağa taşındı.

**Ve bu, [Hastalık-T] düzeltilmeden hesaplandı** — ancak III. turda o da ölçüldü
ve beklenenden küçük çıktı (bkz. §11.4).

*Alegori:* Müşteriyi kasada bekletmemek için işi geceye aldınız. İyi. Gece sekiz
saat var; iş şu an otuz saniye, bin müşteride üç saat. Sığıyor. Ama on bin
müşteride yirmi dokuz saat — **bir gece iki gecelik iş yapamaz.** Bugün rahat
olmak, tezgâhı tek kişilik kurmak için gerekçe değil.

**Bundan doğan iki ZORUNLU tasarım kararı:**

**1. Paketler tam yeniden hesap değil, ARTIMLI (delta) güncellenmeli.**
Yukarıdaki "paket ne tutmalı" tablosu bunun temelini atıyor (toplanabilir /
toplanamaz / top-50 tut / kutu dizisi). Ama bu kural **paket başına** uygulanmalı:
her paket için *"gece ne kadar iş yapılacak"* satırı yazılmadan uygulamaya
geçilmemeli.

Ölçüm bunu destekliyor: canlı API günde **60–180 satır** ekliyor. Delta güncelleme
124 bin satırı değil, o 180 satırı işler.

**2. Cron tek çağrıda tüm kullanıcıları dolaşamaz — kuyruk + batch şart.**
Vercel fonksiyon süre sınırı var (varsayılan 300 s). 1.000 kullanıcı × 5 s = 5.000 s
tek çağrıya sığmaz. `pipeline_runs` altyapısı zaten var (`record_run`, 21.030 kayıt)
ama paketlerin bu modele nasıl oturacağı **yazılmadı.**

**Sonuç — öncelik değişikliği:** [Hastalık-T] (§11.4) Aşama 3'ten **Aşama 2'nin
önüne** çıkmalı. Paketler onu kullanıcıdan gizler ama **cron'a taşır**; cron
ölçeklenemezse mimari sessizce kırılır.

#### 🔒 Paket yoksa ne olur — tek bağlayıcı kural

⚠ İlk turda bu politika yazılmamıştı; 7 paket 7 farklı davranışla doğabilirdi.

| Seçenek | Sonuç |
|---|---|
| Canlı hesapla | ❌ Bugünkü yavaşlık **en kötü anda** (ilk ziyaret) geri gelir — Bulgu 4.5-A'nın hikâyesi |
| Boş göster | ❌ Anlatı katmanında (Journey/Recap) kabul edilemez |
| **"Hazırlanıyor" durumu göster** | ✅ **BAĞLAYICI** — §11.7-2 kararıyla uyumlu |

**Kural:** Hiçbir paket "yoksa canlı hesapla" yoluna düşmez. Paket yoksa kullanıcı
*"müzik geçmişin analiz ediliyor"* durumunu görür (Efendim'in ZIP akışı kararı,
§11.7-2). Bu, `journey_arc`'ın tekrarlanmaması için zorunlu.

#### ⚠ Üç sessiz doğruluk riski — paketlemeyle KALICI hâle gelirler

Bunlar performans değil **doğruluk** meseleleri; donmuş veriye yanlış girerse
kalıcı olur.

| Risk | Ne olur | Gereken |
|---|---|---|
| **`incognito_mode`** | §1.3-A'nın SQL'inde `pe.incognito_mode = false` var. Bir paket bu süzgeci atlarsa kullanıcının **gizli dinlemeleri istatistiklere sızar** — gizlilik hatası, hem de donmuş | Her paket şemasında zorunlu süzgeç + kullanıcı sonradan incognito işaretlerse tetikleme kuralı |
| **Saat dilimi** | Kronotip (24 kutu), zirve saat, Journey yıl sınırları, recap etiketleri — hepsi `Europe/Istanbul`'a bağlı. Paket UTC ile donarsa ısı haritası **sessizce 3 saat kayar** | Paket şemasına saat dilimi damgası veya doğrulama testi |
| **KVKK** | Proje `export_jobs` + `user_consents` ile veri ihracı/silme akışına sahip. 7 yeni tablo bu akışlara eklenmezse **silinen kullanıcının türetilmiş verisi geride kalır** | Her paket tablosu export + purge kapsamına alınmalı |

#### ✅ Faz kilidi × paket etkileşimi — KARARA BAĞLANDI (Efendim, 2026-07-30)

Taste/Journey/Mood/Recap **Faz 3+**. İki uç da kötü:

- Faz 1–2 kullanıcılarına paket üretilirse → **cron maliyeti boşa**
- Üretilmezse → kullanıcı Faz 3'e geçtiği an sayfalar **boş**, bir sonraki gece
  cron'una kadar

> **✅ KARAR:** *"Faz geçişi sadece o kullanıcı için **ilk seferde** üretimi
> tetikleyecek, üretim tamamlandığında kullanıcı o modülleri görebilecek."*

**Uygulama kuralı — üç ayrı tetikleyici, karıştırılmayacak:**

| Tetikleyici | Kapsam | Ne yapar |
|---|---|---|
| **Faz geçişi** (bir kez) | Yalnız **o kullanıcı** | Paketleri **ilk kez** üretir. Bitene kadar modül *"hazırlanıyor"* |
| **Gece cron'u** (tekrarlı) | Faz 3+ gerçek kullanıcılar | Delta ekler |
| **ZIP işleme sonu** | O kullanıcı | Faz geçişini doğuran olay — pratikte aynı kapı |

⚠ **Kritik: "modül üretim bitince görünür"** — yani faz geçişi ile modülün
açılması **aynı an değil.** Kilit artık `phase >= 3` değil, `phase >= 3 AND
paket_hazir`. Bu, 4.5-A'nın (ilk açan 948 ms öder) kapanışıdır.

#### ✅ `is_test` politikası — KARARA BAĞLANDI (Efendim, 2026-07-30)

> **✅ KARAR:** *"Test profilleri sadece profillerini görebilmek, eşleşme
> motorunda çıkabilmeleri için. Test adı üstünde gerçek kullanıcı değiller.
> Değişmelerine gerek yok, **statik bilgi yeterli** onlar için — amacı o zaten."*

| Kullanıcı sınıfı | Paket üretimi | Gerekçe |
|---|---|---|
| **Gerçek** (`recap_real_user_ids()`, bugün 3) | ✅ Cron üretir, delta günceller | Ürünün asıl kullanıcısı |
| **Test** (bugün 30) | ❌ **Cron dokunmaz** — paket bir kez basılır, öyle kalır | Sosyal/eşleşme yüzeyinde görünmeleri yeter |

**Bunun iki sonucu var:**

1. **Cron maliyeti 11 kat artmıyor** — gece işi yalnız gerçek kullanıcı sayısıyla
   büyür. Yukarıdaki ölçek tablosu bu varsayımla hesaplandı.
2. **Test profilleri boş sayfa göstermez** — çünkü paketleri *bir kez* üretilip
   donduruluyor. "Dışla" seçeneğinin QA riski böylece ortadan kalkıyor.

⚠ Yani ilk turda "dışla / dışlama" diye kurduğum ikilik **yanlış kurgulanmıştı.**
Doğru ayrım *üretilsin mi* değil, **tazelensin mi.** Test profilleri için cevap:
üretilsin, tazelenmesin.

#### Nerede üretilir: ZIP işleme mi, cron mu?

Efendim'in tarifi ZIP işlemeye vurgu yapıyor. Ölçüm, **ikisinin de gerektiğini**
gösteriyor:

| Tetikleyici | Ne yapar | Neden gerekli |
|---|---|---|
| **ZIP işleme sonu** (bir kez) | Paketleri **ilk kez** üretir | Kullanıcı ZIP yükledikten sonra sayfaya girdiğinde paket hazır olmalı — yoksa Bulgu 4.5-A tekrarlanır (ilk açan 948 ms öder) |
| **Günlük cron** (tekrarlı) | API'den gelen farkı **paketlere ekler** | Spotify canlı verisi her gün 60–180 satır ekliyor (ölçüldü) |

⚠ **Kritik ayrıntı — ZIP işleme zaten uzun sürüyor.** Paket üretimini oraya
eklemek ZIP işleme süresini artırır.

> **✅ KARAR (Efendim, 2026-07-30):** *"Paketler ZIP'ten **sonra**. Yükleme erken
> biter, sayfalar kısa süre 'hazırlanıyor' der."*

**Akış — üç ayrı aşama, kullanıcı her birini görüyor:**

| # | Aşama | Kullanıcı ne görür |
|---|---|---|
| 1 | ZIP → hammadde (`play_events` vb.) | "Yükleniyor" · biter bitmez **çıkar** |
| 2 | Hammadde → paketler (arka plan) | *"Müzik geçmişin analiz ediliyor"* |
| 3 | Paket hazır | Modül **açılır** |

Bu, §11.7-2'deki ZIP akışı kararıyla ve yukarıdaki faz-geçişi kararıyla **aynı
akıştır** — üçü tek kapı. Kullanıcı yükleme ekranında paket üretimini beklemez.

#### Bu mimarinin getirdiği yeni sorumluluk: bayatlık görünürlüğü

Paket modeli bir bedel getiriyor: **veri artık anlık değil.** Kullanıcı bugün
dinlediği şarkıyı dashboard'da göremeyebilir.

Projede bunun için **doğru desen zaten var**: `FreshnessBar` bileşeni
("2 sa önce güncellendi"). Paketlere geçilirken bu bileşenin kapsamı genişletilmeli
— kullanıcı neyin ne kadar taze olduğunu görmeli, yoksa "veri yanlış" diye
algılar.

*Ve `journey_arc`'ın öğrettiği ders burada da geçerli: `get_journey_last_played`
her açılışta tazeleniyor çünkü "11 Temmuz'dan kalma şarkı görünüyordu". Paket
modelinde bu tür istisnalar **bilinçli** olarak A sınıfında bırakılmalı.*

---

### Bu çerçevenin belgeye etkisi

Bundan sonraki her bölümde, her komponent için **tazelik sınıfı** da yazılacak.
Ve kapanış bölümündeki öncelik listesi, "hangi sorgu en yavaş" yerine
**"hangi komponent yanlış sınıfta"** üzerine kurulacak.

Çünkü ölçüm şunu gösteriyor: sorun tek tek sorguların yavaşlığı değil,
**mimari bir uyumsuzluk.** Rosso'nun verisi %99 statik, ama sayfaları %90 canlı
davranıyor.

---

## Bölüm 0 — Ortak Kabuk: Herkesin Ödediği Giriş Bileti

### 0.0 Alegori: Otelin girişi

Rosso'yu bir otel gibi düşünün. Kullanıcı hangi odaya (sayfaya) giderse gitsin,
önce **aynı lobiden** geçmek zorunda. Lobide sırayla şunlar oluyor:

1. **Kapıdaki güvenlik** (middleware) — kimliğini kontrol eder
2. **Resepsiyon** (layout) — "siz kimsiniz, hangi katları görebiliyorsunuz,
   kaç mesajınız var, fotoğrafınız hangisi" diye sorar
3. **Ancak sonra** oda kapısı açılır (sayfanın kendi verisi)

Buradaki kritik gerçek: **1 ve 2 bitmeden 3 başlamıyor.** Sayfanın kendi verisi ne
kadar hızlı olsa da, lobide geçen süre her sayfaya eklenir. Lobiyi 200 ms hızlandırmak
37 sayfayı birden hızlandırmak demektir — bu yüzden buradan başlıyoruz.

---

### 0.1 Kapıdaki güvenlik — `middleware.ts`

**Nerede:** [middleware.ts](middleware.ts) → [src/lib/supabase/middleware.ts](src/lib/supabase/middleware.ts)

**Ne yapıyor:** Her istekte (sayfa, API, hatta favicon dışındaki her şeyde)
`supabase.auth.getUser()` çağırıyor. Bu, Supabase'in Auth sunucusuna gerçek bir ağ
isteği atmak demek.

**Kapsamı ne kadar geniş:**

```
matcher: '/((?!_next/static|_next/image|favicon.ico|.*\.(svg|png|jpg|jpeg|gif|webp)$).*)'
```

Yani: statik dosyalar ve resimler hariç **her şey**. Buna dahil olanlar:
- Giriş yapılmamış ziyaretçinin gördüğü landing sayfası (`/`)
- Fiyatlandırma, blog, yardım, gizlilik sayfaları
- Tüm `/api/*` route'ları

**Ölçüm — bir `getUser()` çağrısı veritabanında altı sorgu üretiyor:**

`pg_stat_statements`'ta altı satır neredeyse **birebir aynı** çağrı sayısını
gösteriyor. Bu tesadüf değil: `auth.getUser()` tek bir HTTP isteği ama Supabase
Auth servisi onu karşılamak için altı ayrı sorgu atıyor.

| Auth'un attığı sorgu | Çağrı (31 gün) | **Günlük** | Ortalama | Ne soruyor |
|---|---|---|---|---|
| `sessions` okuma | 75.730 | **2.456** | 0,09 ms | Oturum geçerli mi? |
| `mfa_amr_claims` | 75.729 | **2.456** | 0,03 ms | İki adımlı doğrulama var mı? |
| `identities` | 75.095 | **2.436** | 0,04 ms | Hangi sağlayıcıyla girmiş? |
| `mfa_factors` | 75.095 | **2.436** | 0,02 ms | MFA kayıtları |
| `users` okuma | 75.004 | **2.433** | 0,11 ms | Kullanıcı kaydı |
| `COMMIT` | 74.042 | **2.402** | 0,00 ms | İşlemi kapat |

Buna PostgREST'in oturum kurulumu ekleniyor: `set_config(...)` → **356.688 çağrı,
günlük 11.570, ortalama 0,076 ms.**

**Ne anlama geliyor:** Günde **~2.440 `getUser()` çağrısı**, 34 kullanıcılı bir
projede. Kullanıcı başına **günde 72 kez.** Kimse günde 72 kez giriş yapmıyor —
bu, her sayfa gezişinin (ve worker isteklerinin) ödediği bilet.

**Veritabanı tarafı hızlı** (🟢 her biri 0,1 ms altı). Gerçek maliyet ağda:
`auth.getUser()` Vercel'deki sunucudan Supabase Auth servisine **HTTP isteği**
atıyor. Kod içindeki yorumda bedeli zaten yazılı:

> `supabase.auth.getUser()` her çağrıda Supabase Auth sunucusuna AĞ isteği atar
> (~100-300ms) — [src/lib/auth/index.ts](src/lib/auth/index.ts)

---

**🔴 Bulgu 0.1-A — Ziyaretçi de bileti ödüyor.**

Landing sayfasına giren, hiç hesabı olmayan bir ziyaretçi de bu Auth turunu ödüyor.
Çerezi yok, oturumu yok, cevap kesin olarak "kullanıcı yok" — ama yine de gidip
soruyoruz. Arama motoru botları da dahil.

*Alegori:* Otelin kapısındaki güvenlik, sokaktan geçen herkesin kimliğini merkeze
faksla soruyor — vitrine bakmak için duran turiste de.

**Kök neden — kontrolün sırası ters:**

```
mevcut:   getUser()  →  sonra  isProtectedPath() kontrol et
doğrusu:  isProtectedPath() kontrol et  →  gerekiyorsa getUser()
```

Yani kimlik zaten sorulduktan **sonra** "bu yol korumalı mıydı?" diye bakılıyor.
`isProtectedPath()` fonksiyonu ([src/lib/auth/route-access.ts](src/lib/auth/route-access.ts))
zaten var ve doğru cevabı biliyor — sadece yanlış zamanda çağrılıyor.

---

#### ✅ KARAR — Efendim, 2026-07-30

> **"Kapıdan geçene kimlik soramazsın, ancak otele girmek isteyene sorarsın."**

Bu ilke bağlayıcıdır. Uygulaması dört duruma ayrılıyor — çünkü `getUser()` yalnız
kimlik doğrulamıyor, **oturum çerezini de yeniliyor:**

| Durum | Kimlik sorulsun mu? | Neden |
|---|---|---|
| Korumalı yol (`/dashboard`, `/taste`, `/recap`…) | ✅ **Evet** | Zorunlu — güvenlik |
| `/login`, `/register` | ✅ **Evet** | Girmiş kullanıcıyı dashboard'a al |
| Marketing yolu + **oturum çerezi YOK** | ❌ **Hayır** | Cevap kesin belli, sormak israf |
| Marketing yolu + **oturum çerezi VAR** | ✅ **Evet** | Yalnız çerezi tazelemek için |

**Uygulama kuralı:** *Çerez yoksa hiç sorma, çerez varsa sor.*

Böylece oturum davranışı **hiç değişmez** (giriş yapmış kullanıcının çerezi her
yerde tazelenmeye devam eder), ama hesabı olmayan hiç kimse Auth turu ödemez.

⚠ **Beklentiyi doğru kurmak için:** Bu düzeltme marketing sayfalarını hızlandırır
ve veritabanı yükünü ciddi düşürür, ama **dashboard/taste/recap yavaşlığını
çözmez** — onlar korumalı yollar, orada kimlik sorulmaya devam edecek. Oradaki
1000–4700 ms'lik sorunlar başka sınıftan (Bölüm 1–2). İki iş birbirini ikame
etmiyor; ikisi de yapılmalı.

**Durum:** ✅ **UYGULANDI** — `src/lib/supabase/middleware.ts` → `hasAuthCookie()`.
Çerez yoksa korumalı yolda doğrudan `/login`, public yolda dokunmadan geçiliyor.
(2026-08-02 taramasında doğrulandı; belgedeki "uygulanmadı" damgası bayatmış.)

---

**🟡 Bulgu 0.1-B — Realtime WAL dinleyicisi boşa çalışıyor olabilir**

Ölçümde beklenmeyen bir satır çıktı:

| Sorgu | Çağrı | Günlük | Ortalama |
|---|---|---|---|
| `SELECT wal->>... as type, ... commit_timestamp` | 31.202 | **1.012** | **6,65 ms** |

Bu, **Supabase Realtime**'ın veritabanı değişiklik günlüğü (WAL) dinleyicisi.
Günde bin kez çalışıyor ve **6,65 ms ortalama** — bu tablodaki en pahalı
"altyapı" sorgusu (diğerleri 0,1 ms altında).

⚠ **Bu bir şüpheli, kanıtlanmış suçlu değil.** Projede Realtime abonelikleri
kullanılıyorsa bu meşru bir maliyet. Kullanılmıyorsa tamamen boşa yanan bir motor.
**Bölüm 7'de (sosyal / mesajlar) `supabase.channel()` / `.on('postgres_changes')`
kullanımı aranacak** ve bu bulgu ya meşrulaştırılacak ya da kapatma önerisine
dönüşecek.

---

### 0.2 Resepsiyon — `(dashboard)/layout.tsx`

**Nerede:** [src/app/(dashboard)/layout.tsx](src/app/(dashboard)/layout.tsx)

Bu dosya, giriş yapmış kullanıcının gördüğü **28 sayfanın hepsinin** üstünde duruyor.
Sayfa gövdesi çizilmeye başlamadan önce bitmesi gerekiyor.

**Kaç tur veritabanı konuşması var — sırayla:**

```
TUR 1  requireAuth()                    → Auth sunucusu (ağ turu, ~100-300 ms)
         ↓ (bekliyor)
TUR 2  Promise.all([                    → 2 sorgu, PARALEL ✅
           recoverIfSelfDeleted(),         social_profiles yazma/okuma
           hasOnboarded(),                 social_profiles.onboarded_at
         ])
         ↓ (bekliyor)
TUR 3  Promise.all([                    → 4 sorgu, PARALEL ✅
           getMyMainPhotoUrl(),            profile_photos + Storage signed URL
           getUnreadMessageCount(),        messages COUNT + comments COUNT
           getPhaseState(),                user_phase() RPC
         ])
         ↓ (bekliyor)
TUR 4  shouldShowPhasePanel()           → user_phase_announcements (TEK, seri) ⚠️
         ↓
       refreshPlatformTokensIfNeeded()  → fire-and-forget (beklenmiyor) ✅
```

**Alegori:** Resepsiyon dört kez arka odaya gidiyor. İkinci ve üçüncü gidişte
"aynı anda birden fazla şey" soruyor (iyi), ama dört gidiş **birbirini bekliyor**.
Her gidiş-dönüş ağ turu = gerçek zaman.

**Kod okuması — iyi yapılmış olanlar:**

Bu layout iki kez optimize edilmiş ve izleri kodda yazılı. TUR 2 ve TUR 3 eskiden
seri await'leniyordu, `Promise.all`'a çevrilmiş. `getPhaseState` ve `getCurrentUser`
React'in `cache()` fonksiyonuyla sarılmış — aynı istekte layout ve sayfa ikisi de
çağırsa veritabanına **tek** tur gidiyor. Bunlar doğru kararlar, korunmalı.

**🟠 Bulgu 0.2-A — TUR 4 gereksiz yere sırada bekliyor.**

`shouldShowPhasePanel(user.id, phaseState.phase)` fonksiyonu `phaseState`'e bağımlı
görünüyor, o yüzden TUR 3'ten sonraya bırakılmış. Ama içine bakınca:

```
if (phase < 2) return false
→ user_phase_announcements tablosundan (user_id, phase) satırını oku
```

Bağımlılık yalnızca `phase` **sayısı** için. `getPhaseState` zaten `cache()`'li —
iki fonksiyon aynı `Promise.all` içine alınıp `shouldShowPhasePanel` kendi içinde
`getPhaseState`'i çağırabilir; cache sayesinde ek sorgu olmaz ve **bir ağ turu
tasarruf edilir.**

*Alegori:* Resepsiyonist üçüncü gidişinde üç şeyi birden soruyor, sonra tek bir
küçük soru için dördüncü kez kalkıp gidiyor — halbuki o soruyu da üçüncü gidişte
sorabilirdi.

**Kazanç tahmini:** Bir ağ turu ≈ 30–80 ms, **28 sayfanın hepsinde.**

**🟡 Bulgu 0.2-B — `getUnreadMessageCount` içinde gizli bir Auth turu var.**

[src/lib/social/unread.ts](src/lib/social/unread.ts):

```
const supabase = await createClient()
const me = await getCurrentUser()      ← Auth turu
```

`getCurrentUser` `cache()`'li olduğu için layout zaten çağırmışsa **ücretsiz** —
ama bu, çağrı sırasının doğru olmasına bağlı bir "şans". `requireAuth()` TUR 1'de
çalıştığı için şu an cache dolu, sorun yok. Yine de `user.id` parametre olarak
geçirilse bağımlılık açık hâle gelir ve gelecekte biri sırayı bozarsa sessizce
yavaşlamaz.

**Ayrıca:** Bu fonksiyon `messages` ve `comments` üzerinde iki `COUNT(exact)`
sorgusu yapıyor (paralel ✅). Şu an `messages` tablosu **5 satır**, `comments` küçük
— maliyeti yok. Ama `COUNT(exact)` tablo büyüdükçe doğrusal yavaşlar ve bu sorgu
**her sayfa gezişinde** çalışıyor. Ölçülen kanıt: `messages` tablosunda **1283 seq
scan** var (indeks taraması 874) — yani sayaç sorgusu indeks kullanmıyor, tabloyu
tarıyor. 5 satırda önemsiz; 50.000 mesajda bu her sayfa gezişinde ödenen bir vergi
olur.

*Alegori:* Otel resepsiyonu "kaç mektubunuz var" sorusunu, posta odasındaki
**tüm** mektupları tek tek sayarak cevaplıyor. Beş mektup varken sorun yok.

**🟡 Bulgu 0.2-C — Avatar için Storage'a ekstra tur.**

[src/lib/social/my-avatar.ts](src/lib/social/my-avatar.ts) iki iş yapıyor:
1. `profile_photos` tablosundan `storage_path` oku (veritabanı turu)
2. `storage.createSignedUrl(...)` ile imzalı URL üret (**Storage servisine ayrı tur**)

İkincisi veritabanı değil, Supabase Storage API'si. Ve bu URL **1 saat** geçerli
(`SIGNED_URL_TTL = 3600`) — yani aynı kullanıcı için saatte bir kez üretilse yeterdi,
ama **her sayfa gezişinde yeniden üretiliyor.**

*Alegori:* Kullanıcının fotoğrafı için her sayfada yeni bir "1 saat geçerli giriş
kartı" basılıyor. Bir saatlik kart, saatte bir basılır.

**Kazanç:** Storage turunun tamamı (~50–150 ms), her sayfa gezişinde.
**Yol:** `unstable_cache` / `cacheLife` ile kullanıcı+boyut anahtarında 45 dakika
önbellek. Dikkat: imzalı URL'nin TTL'i önbellek süresinden **uzun** olmalı, yoksa
süresi geçmiş URL servis edilir.

---

### 0.3 Yazı tipleri ve palet — `app/layout.tsx`

**Nerede:** [src/app/layout.tsx](src/app/layout.tsx)

Bu dosya veritabanına hiç dokunmuyor — ama tarayıcı tarafında bedeli var, kayda
geçmesi gerekiyor.

**6 yazı tipi ailesi yükleniyor:** Geist, Geist Mono, Archivo Black, Bebas Neue,
Barlow Semi Condensed (5 ağırlık!), Bodoni Moda Italic.

**İyi haber:** Dördü `preload: false` işaretli ve bunun gerekçesi kodda yazılı —
dashboard ilk yükünde kullanılmıyorlar, ilgili sayfa render edince iniyorlar.
Bu doğru bir karar, birileri düşünmüş.

**Kalan yük:** Geist + Geist Mono + Bebas Neue preload ediliyor. Bebas Neue
"müzik analitik display" fontu — dashboard'da büyük sayısal başlıklarda kullanılıyor,
yani gerçekten ilk ekranda gerekli.

**🟢 Değerlendirme:** Bu bölüm zaten optimize edilmiş, dokunulacak bir şey yok.
`preload: false` gerekçeleri korunmalı; ileride biri "neden preload kapalı"
diye kaldırırsa regresyon olur.

**Palet flash önleyici script:** `<head>` içinde senkron çalışan küçük bir script,
`localStorage`'dan tema okuyup `<html>`'e sınıf ekliyor. Bu **bilinçli olarak**
render'ı bloklar (yoksa yanlış renkte bir "flash" olur). Boyutu ~200 byte, maliyeti
ihmal edilebilir. 🟢

---

### 0.4 Bölüm 0 özeti — Lobi faturası

| # | Bulgu | Şiddet | Etki alanı | Tahmini kazanç | Durum |
|---|---|---|---|---|---|
| 0.1-A | Ziyaretçi de Auth turu ödüyor | 🔴 | 5 marketing sayfası, tüm ziyaretçiler + botlar | 100–300 ms + günde ~%40 daha az Auth yükü | ✅ **karar alındı** |
| 0.2-A | `shouldShowPhasePanel` seri bekliyor | 🟠 | 28 dashboard sayfası | 30–80 ms | ⬜ |
| 0.2-C | Avatar imzalı URL'i her seferinde üretiliyor | 🟡 | 28 dashboard sayfası | 50–150 ms | ⬜ |
| 0.1-B | Realtime WAL dinleyicisi (6,65 ms × 1012/gün) | 🟡 | altyapı | Bölüm 7'de doğrulanacak | 🔍 şüpheli |
| 0.2-B | `COUNT(exact)` seq scan, her gezişte | 🟡 | 28 sayfa (şimdi ucuz, sonra pahalı) | bugün ~0 | ⬜ |
| 0.3 | Font stratejisi | 🟢 | — | zaten iyi | ✅ korunacak |

**Lobi toplamı:** Dashboard sayfalarında sayfanın kendi verisine sıra gelmeden
önce ödenen tahmini süre **~250–600 ms**, bunun ~80–230 ms'si kurtarılabilir
görünüyor.

⚠ **Uyarı:** Bu tahminler kod okumasına ve veritabanı ölçümüne dayanıyor. Ağ
turlarının gerçek süresi Vercel bölgesi ile Supabase bölgesi arasındaki mesafeye
bağlı ve o **ölçülmedi** (Chrome kullanılmadan ölçülemez). Sayfa-içi RPC ölçümleri
ise doğrudan veritabanında yapıldı, onlar kesin.

---

## Bölüm 1 — `/dashboard`

**Dosya:** [src/app/(dashboard)/dashboard/page.tsx](src/app/(dashboard)/dashboard/page.tsx)
**Tip:** Server Component (sunucuda çizilir, veriyle birlikte gelir)

### 1.0 Alegori: Dokuz garsonlu masa

Dashboard açıldığında sunucu **dokuz ayrı işi aynı anda** başlatıyor (`Promise.all`)
ve dokuzunun **en yavaşını** bekliyor. Bir restoranda dokuz garsona aynı anda sipariş
vermek gibi: iyi haber, sıraya girmiyorlar. Kötü haber, **masa en yavaş garson
dönene kadar boş.**

Yani dashboard'un hızı = **en yavaş sorgunun hızı.** Sekiz sorguyu 10 ms'ye
indirseniz, dokuzuncusu 1,6 saniye sürüyorsa sayfa 1,6 saniye açılıyor.

Bu, optimizasyonun nereye yapılacağını belirleyen tek kural: **en yavaşı bul, onu
düzelt.** Ortalamayı düzeltmek işe yaramaz.

---

### 1.1 Sayfa açılışında ne oluyor — tam sıra

```
requireAuth()                    → cache()'li, layout zaten çağırdı ✅ ücretsiz
getPhaseState()                  → cache()'li, layout zaten çağırdı ✅ ücretsiz
triggerUserRefresh()             → worker'a fire-and-forget ⚠️ (bkz. 1.9)

Promise.all([                    ← DOKUZ SORGU, PARALEL
  ① getDashboardStats()            → 2 RPC içeride (kendi Promise.all'ı)
  ② getRecentActivity()            → play_events + tracks JOIN
  ③ getTotalListeningTime()        → recap_listening_summary
  ④ getTopTracks()                 → recap_top_tracks
  ⑤ getTopArtists()                → recap_top_artists
  ⑥ getLatestMonthlyRecap()        → list_recaps('month')
  ⑦ getLatestYearlyRecap()         → list_recaps('year')
  ⑧ platform_connections           → tablo okuma
  ⑨ playlists COUNT                → sayaç
])
      ↓ (hepsi bitince sayfanın üst kısmı çizilir)

<Suspense>                        ← AYRI AKAR, sayfa bunu beklemez ✅
  InsightsRow → recap_hourly_pattern + recap_platform_breakdown
</Suspense>
```

**Toplam veritabanı turu: 10** (9 paralel dal + `getDashboardStats` içindeki
ikinci RPC) artı Suspense içinde 2 = **12 sorgu, tek sayfa açılışında.**

---

### 1.2 Ölçüm tablosu — hangi bölüm ne kadar sürüyor

Ölçüm, en çok veriye sahip gerçek kullanıcı üzerinde yapıldı (124.934 dinleme
kaydı, Faz 3/4 profili). Süreler `EXPLAIN ANALYZE` ile doğrudan veritabanında.

| # | Bölüm (ekranda) | Fonksiyon | Ölçüm | Not |
|---|---|---|---|---|
| ① | **Stat Bar** (Şarkı/Sanatçı/Tür/Dinleme) | `recap_listening_summary` (önbellek yolu) | 🟢 **3,6 ms** | önbellekten okuyor — mükemmel |
| ① | **Stat Bar** → Tür sayısı | ~~`user_genre_primary_counts`~~ → ✅ `user_stats_pkg` | ~~4684 ms~~ → 🟢 **0,015 ms** | paket #4, 0165 · gerçek ölçüm 121–1276 ms'ti |
| ② | **Son Dinlenenler** (5 satır) | `play_events` + `tracks` JOIN, limit 5 | 🟢 ~10 ms | limit 5, indeksli |
| ③ | **Dinlemelerim** → özet | `recap_listening_summary` (ay) | 🟡 ~310 ms | önbellek atlanıyor |
| ④ | **Dinlemelerim** → top şarkı | `recap_top_tracks` (ay) | 🟡 **308 ms** | ay penceresi |
| ④ | aynısı, **"Tüm Zamanlar"** seçilince | ~~`recap_top_tracks` (null)~~ → ✅ `user_period_pkg` | ~~1568 ms~~ → 🟢 **0,012 ms** | paket #5, 0167 · gerçek ölçüm 2211 ms'ti |
| ⑤ | **Dinlemelerim** → top sanatçı | `recap_top_artists` · `alltime` → ✅ **aynı paket** | dar pencere 🟢 133 ms · ~~alltime 1424~~ → **0 ek sorgu** | tek `select` üçünü besler |
| ⑥⑦ | **Recaplerın** (2 kart) | `list_recaps` × **2** | 🟡 **61 ms × 2** | bkz. Bulgu 1.5-A |
| ⑧ | **FreshnessBar** ("2sa önce") | `platform_connections` | 🟢 ~5 ms | küçük tablo |
| ⑨ | **Playlist CTA** (sayı) | `playlists` COUNT | 🟢 ~5 ms | 141 satır |
| — | **Dinleme Dağılımı** (bar chart) | ~~`recap_hourly_pattern`~~ → ✅ `user_pattern_pkg` | ~~1342 ms~~ → 🟢 **0,016 ms** | paket #3, 0163 |
| — | **Platform Dağılımı** (donut) | ~~`recap_platform_breakdown`~~ → ✅ **aynı paket** | ~~80 ms~~ → 🟢 **0 ek sorgu** | tek `select` ikisini besler |

**Sayfanın gerçek açılış süresi** = en yavaş paralel sorgu = **~4684 ms** (Tür sayısı).
Buna lobi (~250–600 ms) eklenir.

*Yani dashboard bugün ~5 saniyede açılıyor ve bunun %90'ı tek bir sorgu.*

---

### 1.3 🔴 Bulgu 1.3-A — Tür sayısı için 124 bin satır taranıyor (4684 ms)

Bu, dashboard'un tek başına en büyük sorunu ve **ekranda gösterdiği şey bir tek
sayı**: "Tür: 47".

**Ne istiyor:** Stat Bar'daki dördüncü kutu — kullanıcının kaç farklı müzik türü
dinlediği.

**Nasıl hesaplıyor** (`user_genre_primary_counts`):

```sql
SELECT tr.genres[1] AS genre, count(*)
FROM play_events pe
JOIN tracks tr ON tr.id = pe.track_id
WHERE pe.user_id = ... AND pe.incognito_mode = false
  AND tr.genres IS NOT NULL
GROUP BY tr.genres[1]
ORDER BY play_count DESC
LIMIT 200;
```

**Ölçülen plan:**

```
Limit                                          actual time=4677 ms
 └─ HashAggregate                              rows=47        ← SONUÇ: 47 satır
     └─ Hash Join                              rows=117.303
         ├─ Index Scan on play_events          rows=124.480  → 3240 ms  🔴
         └─ Seq Scan on tracks                 rows=28.833   → 1313 ms  🔴
```

**Üç ayrı israf üst üste binmiş:**

1. **124.480 dinleme kaydının tamamı okunuyor** (3240 ms). Tarih filtresi yok —
   fonksiyonda `p_from` parametresi bile tanımlı değil. "Tüm zamanlar" demek.
2. **`tracks` tablosunun tamamı taranıyor** (1313 ms) — 28.833 satır belleğe
   yükleniyor, ki kullanıcının ihtiyacı olan sadece kendi dinlediği şarkılar.
3. **117.303 satır birleştiriliyor**, sonuç **47 satır.** Ve bu 47 satırın ekranda
   kullanılan kısmı: `topGenres.length` → tek bir sayı, **47**.

*Alegori:* Kütüphaneye gidip "kaç farklı türde kitap okumuşum" diye sormak için,
124 bin okuma fişinizin tamamını ve kütüphanenin 29 bin kitaplık kataloğunu masaya
yayıp elle sayıyorsunuz. Cevap: "47 tür." Bu cevap dün de 47'ydi, yarın da 47 olacak.

**Neden bu kadar kötü:** Sayı neredeyse hiç değişmiyor (yeni bir tür keşfetmek
nadir), ama **her dashboard açılışında** yeniden hesaplanıyor.

**Çözüm yolları — en ucuzdan en kapsamlıya:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. Önbelleğe al** | `user_listening_summary_cache`'e `genre_count` kolonu ekle; cron zaten o tabloyu tazeliyor | 4684 → **~4 ms** | Çok düşük. Desen zaten kurulu, aynı cron'a bir kolon daha. |
| **B. `tracks` seq scan'ini kaldır** | JOIN'i alt-sorguya çevir (bkz. Bulgu 1.4-A) | 4684 → ~3400 ms | Düşük, ama yetmez |
| **C. Materialized view** | Kullanıcı×tür sayımını ayrı tabloda tut | ~4 ms | Tazeleme mantığı gerekir |

**Önerim: A.** Çünkü `user_listening_summary_cache` tablosu, tazeleyen cron'u ve
`refresh_listening_summary_cache()` fonksiyonu **zaten var ve çalışıyor** (7,5 saat
önce tazelenmiş, ölçtüm). Oraya bir kolon eklemek en az yeni parça getiren yol.

⚠ **Dikkat:** `getDashboardStats` `topGenres` dizisinin **tamamını** döndürüyor ama
dashboard yalnız `.length`'ini kullanıyor. Başka bir sayfa bu diziyi gerçekten
kullanıyor mu — Bölüm 2'de (`/taste`) kontrol edilecek. Kullanıyorsa iki ayrı
fonksiyon gerekir: biri sayı (önbellekli), biri liste.

> ### ✅ ÇÖZÜLDÜ — 2026-07-31, Aşama 3 · paket #4 (migration 0165+0166)
>
> **C yolu seçildi** (ayrı paket tablosu), A değil: `user_listening_summary_cache`
> tür sayımını tutmuyor ve oraya kolon eklemek iki farklı tazelik ihtiyacını
> tek tabloya bağlardı. Sonuç: **0,015 ms** · buffer 2 · `Index Scan`.
>
> **Yukarıdaki "Dikkat" sorusunun cevabı: EVET, kullanılıyor.** `getGenreSpectrum`
> (Profil tür haritası) aynı diziyi okuyor. Ama **iki ayrı fonksiyon GEREKMEDİ** —
> ikisi de aynı paketten besleniyor, payda toplamları ölçümle eşit doğrulandı
> (118.454 / 73.528 / 117.326). Ayrı tutulsalardı aynı kullanıcı iki yüzeyde
> farklı tür yüzdesi görürdü.
>
> ⚠ **Ama bu bulgunun 4684 ms'si yanlıştı.** Kimlikli ölçüm (2026-07-31):
> **121 / 862 / 1276 ms** — 4684 hiçbir koşumda görülmedi. Yukarıdaki
> "her dashboard açılışında yeniden hesaplanıyor" teşhisi doğruydu; **maliyeti
> abartılmıştı** (§11.4 değişken CPU, `docs/README.md` «İnceleme belgesi»).
>
> RPC **silinmedi**: Faz 2 (`p_source='api_realtime'`) yolu onu kullanmaya
> devam ediyor (§12.3).

---

### 1.4 🔴 Bulgu 1.4-A — `tracks` tablosu her sorguda baştan sona okunuyor

Bu, **dashboard'a özel değil** — projedeki en yaygın performans hastalığı ve
belgenin ilerleyen bölümlerinde tekrar tekrar karşımıza çıkacak. Burada bir kez
tam olarak açıklıyorum, sonra `[Hastalık-T]` diye atıfta bulunacağım.

**Desen:** `play_events` (dinleme kayıtları) ile `tracks` (şarkı kataloğu)
birleştiren her sorgu şu kalıbı kullanıyor:

```sql
FROM play_events pe
JOIN tracks t ON t.id = pe.track_id
```

**Postgres'in seçtiği plan:** "tracks'in tamamını belleğe al (Hash), sonra
play_events satırlarını içinde ara."

```
Hash Join
 ├─ Index Scan on play_events   rows=13.992   →  239 ms  ✅ indeks çalışıyor
 └─ Seq Scan on tracks          rows=31.630   → 1656 ms  🔴 tablo taraması
```

**Ölçülen kanıt — aynı sorgu, iki yol:**

| Yazım | Süre |
|---|---|
| `JOIN tracks t ON t.id = pe.track_id` | 🔴 **1954 ms** |
| `(select t.artists[1] from tracks t where t.id = pe.track_id)` | 🟢 **215 ms** |

**Dokuz kat fark. Aynı sonuç, aynı veri, aynı indeksler.**

*Alegori:* Kasiyer, alışveriş sepetinizdeki 14 ürünün fiyatını bulmak için, market
kataloğunun **29 bin sayfasını** masaya yayıp her sayfayı okuyor — sonra sepetinizdeki
ürünleri o yığında arıyor. Halbuki kataloğun dizini var: her ürünü tek tek dizinden
bakabilirdi. 14 dizin bakışı, 29 bin sayfa okumasından hızlıdır.

**Neden Postgres bu kötü planı seçiyor:** Planlayıcı, `play_events`'ten kaç satır
geleceğini tahmin ediyor (`rows=16557`) ve "16 bin satır için 16 bin kez dizine
bakmak pahalı, kataloğu bir kere okuyup bellekte tutayım" diye hesaplıyor. Bu
matematik **satır sayısı için** doğru, ama **satır genişliğini** hesaba katmıyor:
`tracks` satırları `artists` ve `genres` dizileri taşıdığı için geniş (`width=52-58`),
ve dizi okumak beklediğinden pahalı.

**En kritik yan etki — bu hastalık büyüyor:**

`tracks` **paylaşımlı bir katalog.** Yeni bir kullanıcı geldiğinde kendi şarkılarını
ekliyor, tablo büyüyor. Yani:

> **Hiçbir kullanıcı kendi verisini büyütmese bile, yeni kullanıcı geldikçe
> herkesin dashboard'u yavaşlıyor.**

Bugün 31.631 şarkı var ve seq scan 1656 ms. 100 bin şarkıda ~5 saniye, 300 binde
~15 saniye olur. Bu, ölçeklenmeyen bir mimari.

*Alegori:* Marketin kataloğu her yeni müşteriyle kalınlaşıyor, ve kasiyer her
müşteri için kataloğun tamamını okuyor. Onuncu müşteri geldiğinde birincinin
alışverişi de yavaşlamış oluyor.

**Bu hastalıktan etkilenen fonksiyonlar** (şu ana kadar tespit edilenler):

| Fonksiyon | Ortalama (canlı istatistik) | Nerede kullanılıyor |
|---|---|---|
| `user_genre_primary_counts` | 837 ms | Dashboard Stat Bar, Taste |
| `recap_listening_summary` (önbellek atlanınca) | 1262 ms | Dashboard, Recap |
| `recap_top_tracks` | 755 ms | Dashboard, Recap |
| `recap_top_artists` | 647 ms | Dashboard, Recap |

*Bölüm 2'den itibaren bu liste büyüyecek — Taste/Journey/Mood fonksiyonları da
aynı deseni kullanıyor.*

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. JOIN → skaler alt-sorgu** | `tracks`'e yalnız gereken satırlar için indeksten bakılır | 9× (ölçüldü) | Düşük ama **her fonksiyon tek tek** değişmeli; sonuç eşitliği test edilmeli |
| **B. Kapsayıcı indeks** | `tracks(id) INCLUDE (title, artists, genres)` — index-only scan | Ölçülmeli | Çok düşük; sadece indeks ekleniyor, sorgu değişmiyor |
| **C. `SET LOCAL enable_seqscan`** | Planlayıcıyı zorla | Kırılgan | ❌ önerilmez |

**Önerim: B'yi ilk ölç, sonra A.** Çünkü B tek bir migration ile **tüm** fonksiyonları
birden etkiler ve hiçbir sorgu mantığına dokunmaz — regresyon riski neredeyse sıfır.
Yeterli gelmezse A ile fonksiyon fonksiyon ilerlenir.

⚠ **Ölçmeden karar verilmemeli:** B'nin işe yaraması, Postgres'in index-only scan'i
seçmesine bağlı. Bu tahmin — ölçülmedi. Migration yazmadan önce `CREATE INDEX` +
`EXPLAIN ANALYZE` ile canlıda sınanmalı.

---

### 1.5 🟡 Bulgu 1.5-A — "Recaplerın" kartı için aynı iş iki kez yapılıyor

**Ne istiyor:** İki kart — "Son Aylık" ve "Son Yıllık" recap'e giden bağlantılar.

**Ne yapıyor:**

```
getLatestMonthlyRecap(userId)  → listRecaps(userId, 'month') → rows[0]
getLatestYearlyRecap(userId)   → listRecaps(userId, 'year')  → rows[0]
```

`listRecaps` **tüm arşivi** çekiyor, kod da **ilk elemanı** alıyor:

```
return rows[0] ?? null
```

**Ölçüm:** `list_recaps(user, 'month')` → **61 ms**, dönen satır: **68**.
İki çağrı = **122 ms**, kullanılan: **2 satır.**

*Alegori:* "En son aylık dergimi ver" demek için, 68 sayılık tüm arşiv rafını
kütüphaneciye taşıttırıp en üstteki dergiyi alıyorsunuz. Sonra "en son yıllık" için
aynı şeyi bir kez daha yapıyorsunuz.

**Çözüm:** Tek RPC, `LIMIT 1` ile en son aylık + en son yıllık'ı birlikte döndürsün.
122 ms → ~5 ms, ve **bir paralel sorgu slotu** boşalır.

**Kazanç:** Küçük (122 ms, hem de paralel çalışıyor). Ama düzeltmesi kolay ve
`/recap` liste sayfası da aynı fonksiyonu kullanıyor — Bölüm 3'te tekrar bakılacak.

---

### 1.6 🔴 Bulgu 1.6-A — Faz 2 kullanıcısı 1263 satır için 1609 ms ödüyor

Bu bulgu, en yeni kullanıcıyı — yani **ilk izlenimi en kritik olan kişiyi** —
vuruyor.

**Senaryo:** Kullanıcı Spotify'ı yeni bağladı (Faz 2). Elinde yalnız canlı API'den
gelen **1263 dinleme kaydı** var, ZIP yüklemedi.

**Ne oluyor:** `getDashboardStats` çağrısı `p_source = 'api_realtime'` geçiyor.
Fonksiyonun içindeki mantık (migration 0151, kodda gerekçesi yazılı):

```
IF p_source IS NULL AND p_from IS NULL AND ... THEN
   → önbellekten oku (3,6 ms)  ✅
END IF;
→ canlı hesapla                (1609 ms) 🔴
```

`p_source` verildiği için **önbellek atlanıyor** ve canlı hesap yapılıyor.

**Ölçüm — aynı fonksiyon, iki kullanıcı:**

| Kullanıcı | Yol | Süre |
|---|---|---|
| Faz 3/4 (124.934 kayıt) | önbellek | 🟢 **3,6 ms** |
| Faz 2 (**1263** kayıt) | canlı hesap | 🔴 **1609 ms** |

**447 kat fark — ve az veri olan taraf yavaş olan.**

**Neden:** `p_source = 'api_realtime'` filtresi indeksle desteklenmiyor.
`idx_play_events_user_time` yalnızca `(user_id, played_at)` biliyor. Postgres
kullanıcının **tüm** 124 bin satırını okuyup her birinde `source` kolonuna bakıyor,
1263 tanesini geçiriyor. Üstüne `tracks` seq scan'i biniyor ([Hastalık-T]).

*Alegori:* Yeni müşteriye "bu ay ne kadar harcadınız" demek için, mağazanın **tüm
yılın** fişlerini tek tek elden geçirip üzerinde onun adı yazanları ayıklıyorsunuz.
Yeni müşterinin 12 fişi var, ama yığın 124 bin fişlik.

⚠ **Not:** Önbellek atlama kararı **doğru bir karar** — kodda gerekçesi yazılı:
önbellek tüm kaynakları topluyor, Faz 2'ye dönerse ZIP toplamı gösterilir ve kullanıcı
"geçmişimi yükledim" sanır. Sorun kararda değil, **atlanan yolun yavaş olmasında.**

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. Kaynak-farkındalıklı indeks** | `play_events(user_id, source, played_at DESC)` | 1609 → ~50 ms (tahmin) | Düşük; sadece indeks. Yazma maliyeti +1 indeks. |
| **B. Önbelleği kaynak kırılımlı yap** | Cache tablosuna `source` kolonu, kaynak başına satır | ~4 ms | Orta; cron ve şema değişir |
| **C. Faz 2'de ayrı hafif fonksiyon** | Küçük veri için basit sayaç | ~50 ms | Orta; ikinci kod yolu = ikinci bakım yükü |

**Önerim: A.** Tek indeks, hem bu fonksiyonu hem `recap_top_tracks`/`recap_top_artists`'ın
Faz 2 çağrılarını birden düzeltir. Yine **ölçülerek** — indeks ekleyip `EXPLAIN`
ile Postgres'in gerçekten kullandığı doğrulanmalı.

---

### 1.7 🟠 Bulgu 1.7-A — Saatlik grafik belleğe sığmayıp diske yazıyor

**Ne istiyor:** "Dinleme Dağılımı" bar grafiği — 24 saatlik çubuk. Ekranda **24
sayı** var.

**Ölçüm** (`recap_hourly_pattern`, tüm zamanlar) → **1342 ms**:

```
GroupAggregate                              rows=24        ← SONUÇ: 24 satır
 └─ Sort                                    rows=87.441
      Sort Method: external merge  Disk: 1544kB           🔴 DİSKE YAZDI
      └─ Index Scan on play_events          rows=87.441  → 1295 ms
```

**İki sorun:**

1. **87.441 satır sıralanıyor**, sonuç 24 satır. Postgres `GROUP BY saat` için
   `GroupAggregate` planı seçti — bu plan sıralama gerektiriyor.
2. **`external merge Disk: 1544kB`** — sıralama çalışma belleğine (`work_mem`)
   sığmadı, geçici olarak **diske** yazıldı. Disk, bellekten kat kat yavaş.

*Alegori:* 24 kutuya fiş dağıtmak için, 87 bin fişi önce **saate göre baştan sona
sıraya diziyorsunuz** — ve masa yetmediği için yarısını yere koyuyorsunuz. Halbuki
sıralamaya hiç gerek yok: fişi al, saatine bak, ilgili kutuya at.

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. `HashAggregate`'e zorla** | Sıralamayı tamamen kaldır (24 grup bellekte durur) | 1342 → ~300 ms (tahmin) | Düşük; sorgu yeniden yazılır |
| **B. Önbelleğe al** | Saatlik desen günde bir kez hesaplanır | ~4 ms | Orta; yeni tablo + cron |
| **C. Olduğu gibi bırak** | Suspense'te akıyor, sayfayı bloklamıyor | 0 | — |

**Önerim: şimdilik C, sonra B.** Çünkü bu sorgu **`<Suspense>` içinde** — sayfanın
üst kısmı onu beklemiyor (kodda B2.4 notu olarak gerekçesi yazılı, doğru bir karar).
Kullanıcı sayfayı görüyor, grafik biraz sonra doluyor. Öncelik listesinde 1.3-A ve
1.4-A'nın çok altında.

⚠ Ama unutulmamalı: aynı fonksiyon `/taste` ve `/gecmis` sayfalarında **Suspense
olmadan** kullanılıyor olabilir — Bölüm 2 ve 5'te kontrol edilecek. Orada
bloklayıcıysa öncelik yükselir.

> ### ✅ ÇÖZÜLDÜ — 2026-07-31, Aşama 3 · paket #3 (migration 0163+0164)
>
> **B yolu seçildi** (önbelleğe al): `user_pattern_pkg`. Sayfa yolu artık tek
> `select` — **0,016 ms · buffer 2 · `Index Scan`.**
>
> ⚠ **Ama bu bulgunun 1342 ms'si yanlıştı.** Kimlikli `EXPLAIN ANALYZE` ile
> yeniden ölçüldü: **126 ms.** Buradaki sayı `pg_stat_statements` ortalamasıydı
> ve paylaşımlı CPU oynaklığını taşıyordu (§11.4) — **on kat abartı.**
>
> Yukarıdaki "diske yazıyor" teşhisi de artık geçersiz: II. turda ölçülerek
> çürütüldü (belge başındaki ⚠⚠ kutusu) — diske taşmanın **bittiği** koşum en
> yavaşıydı. Suçlu sıralama değil, değişken CPU.
>
> RPC **silinmedi**: dönemli çağrılar (mobil API) hâlâ kullanıyor (§12.3).

---

### 1.8 🟠 Bulgu 1.8-A — Dönem değiştirmek 13 sorguyu baştan çalıştırıyor

**Ne oluyor:** Kullanıcı "Dinlemelerim" başlığındaki dönem sekmesine tıklıyor
(Haftalık → Aylık).

[period-selector.tsx](src/components/recap/period-selector.tsx):

```
startTransition(() => {
  router.push(`${basePath}?period=${p}`, { scroll: false })
})
```

`router.push` → URL değişir → **sunucu sayfayı baştan çizer** → `Promise.all`
içindeki **dokuz sorgu + Suspense'teki iki sorgu yeniden çalışır.**

**Ama ekranda değişen tek şey:** `ListeningsContent` bileşeni — yani ③④⑤
(özet + top şarkı + top sanatçı). Diğer sekiz sorgunun sonucu **dönemden bağımsız
ve birebir aynı**:

| Sorgu | Dönemden etkilenir mi? |
|---|---|
| ① Stat Bar (tüm zamanlar) | ❌ hayır — 4684 ms boşa |
| ② Son Dinlenenler | ❌ hayır |
| ⑥⑦ Recaplerın | ❌ hayır — 122 ms boşa |
| ⑧ FreshnessBar | ❌ hayır |
| ⑨ Playlist sayısı | ❌ hayır |
| Suspense: saatlik + platform | ❌ hayır (`'alltime'` sabit) — 1422 ms boşa |
| ③④⑤ Dinlemelerim | ✅ **evet** |

**Yani her sekme tıklamasında yapılan işin yalnız ③④⑤ kısmı gerçekten gerekli.**

⚠ Sorgular **paralel** olduğu için kullanıcının beklediği süre bunların toplamı
değil, **en yavaşı** kadardır (~4684 ms, en ağır kullanıcıda). Boşa giden şey
kullanıcının beklediği ekstra saniyeler değil, **veritabanının yaptığı gereksiz
iş** — ki o da diğer kullanıcıların sorgularıyla yarışan CPU demektir.

*Alegori:* Restoranda "ana yemeği değiştirmek istiyorum" dediğinizde, mutfak
çorbayı, salatayı, tatlıyı ve içeceği de baştan hazırlıyor — hepsi aynısı olacak
olsa bile.

**Not:** Kod bunu tamamen görmezden gelmiyor — `useTransition` ile "işleniyor"
geri bildirimi veriliyor (kodda KATMAN 3 notu). Yani hissi yumuşatılmış, ama iş
gerçekten yapılıyor.

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. Dönem-bağımlı kısmı ayrı Suspense'e al** | Yalnız ③④⑤ yenilenir | ~5,2 s → ~1 s | Orta; sayfa yapısı değişir |
| **B. Dönem-bağımsız sorguları önbelleğe al** | `cacheLife` ile tekrar sorgulanmaz | Benzer | Orta; Next.js 16 cache mantığı |
| **C. `ListeningsContent`'i client'ta veri çeken hâle getir** | Route hiç değişmez | En büyük | Yüksek; SSR faydası kaybolur |

**Önerim: 1.3-A düzeltildikten sonra yeniden ölç.** Çünkü tıklama maliyetinin
%75'i tek başına Tür sayısı sorgusu (4684 ms). O önbelleğe alınınca sekme geçişi
~1,5 saniyeye düşer ve bu bulgunun önceliği kendiliğinden azalır. **Önce kök nedeni
düzeltmek, sonra kalanı ölçmek** — yoksa gereksiz mimari değişikliği yapılır.

> ### ✅ ÇÖZÜLDÜ — 2026-07-31, Aşama 3 · paket #4 + #5 (0165, 0167)
>
> **"Önce kök nedeni düzelt, sonra kalanı ölç" önerisi doğru çıktı** — ama
> beklenenden farklı bir yerde. Yeniden ölçüm (§6.1) sekmelerin **zaten ucuz**
> olduğunu gösterdi:
>
> | Sekme | `recap_top_tracks` |
> |---|---|
> | Hafta | 6 ms · Ay 55 ms · Yıl 43 ms |
> | **Tüm Zamanlar** | **2211 ms** — tek pahalı sekme |
>
> Yani "13 sorgu × 4 sekme" tablosu yanıltıcıydı: maliyet sekme sayısında değil,
> **tek bir sekmede** toplanmıştı. Üç sekme dokunulmadan bırakıldı (paketlenselerdi
> bayat veri gösterirlerdi), yalnız `alltime` paketlendi → **0,012 ms**.
>
> Dönem-**bağımsız** kısım da (Tür sayısı, StatBar) paket #4 ile çözüldü.
> A/B/C yollarının hiçbiri gerekmedi — sayfa yapısı hiç değişmedi.

---

### 1.9 🟡 Bulgu 1.9-A — Worker tetiklemesi fire-and-forget ama gerçekten öyle mi?

**Nerede:** [src/lib/sync/trigger-refresh.ts](src/lib/sync/trigger-refresh.ts),
dashboard'un 4. satırında çağrılıyor:

```
void triggerUserRefresh(user.id, 'recently_played')
```

**Amaç doğru:** Kullanıcı siteye girince worker'a "bu kişinin son dinlemelerini
tazele" de, ama **bekleme**. Kodda ilke açıkça yazılı: *"FIRE-AND-FORGET. Sayfayı
ASLA bloklamaz."*

**Ama:** `void` ile çağrılan bir `async` fonksiyon, Vercel'in serverless ortamında
**yanıt gönderildikten sonra kesilebilir.** İçindeki `fetch` 8 saniyelik timeout
taşıyor (`AbortSignal.timeout(8_000)`).

**İki olası sorun (ikisi de ölçülmedi, kod okumasından):**

1. **Fonksiyon erken kesilirse** tetikleme hiç gitmez — cron güvenlik ağı devreye
   girer (kodda öngörülmüş), yani işlevsel kayıp yok, sadece tazelik gecikir.
2. **Fonksiyon kesilmezse** (Fluid Compute'ta örnekler yeniden kullanılıyor), 8
   saniyeye kadar açık bir HTTP bağlantısı sayfanın faturasına yazılabilir.

⚠ **Bu bir "şüpheli", kanıtlanmış suçlu değil.** Doğrulamak için Vercel fonksiyon
süre logları gerekir; bu ölçüm yapılmadı. Kayda geçiyorum ki kapanış bölümünde
"ölçülmesi gerekenler" listesine girsin.

**Doğru çözüm (eğer sorun doğrulanırsa):** `waitUntil` (`@vercel/functions`) —
platforma "bu işi yanıttan sonra bitir" demenin resmî yolu. `void` yerine bu
kullanılırsa davranış garanti altına alınır.

---

### 1.10 🟢 Doğru yapılmış olanlar — bozulmaması gerekenler

Bu sayfada birileri düşünmüş ve iyi kararlar almış. Kayda geçiyorum ki gelecekte
"temizlik" adına geri alınmasın:

| Karar | Neden doğru |
|---|---|
| **`Promise.all` ile 9 sorgu paralel** | Seri olsaydı süreler toplanırdı (~8 s), şimdi en yavaşı kadar (~4,7 s) |
| **En ağır 2 RPC `<Suspense>`'te** (`InsightsRow`) | 1422 ms sayfanın üst kısmını bloklamıyor. Kodda B2.4 notu olarak gerekçesi yazılı |
| **`cache()` sarmaları** (`getCurrentUser`, `getPhaseState`) | Layout + sayfa aynı veriyi iki kez sormuyor |
| **`recap_listening_summary` önbelleği** | 1609 ms → 3,6 ms. Desen doğru, sadece kapsamı dar (bkz. 1.3-A önerisi: aynı tabloya `genre_count` ekle) |
| **`CoverArt` lazy + toplu istek** | 5 kapak için IntersectionObserver + 40 ms'lik pencerede tek `/api/images/tracks?ids=` çağrısı. 20 kapak = 20 istek yerine 1 |
| **`triggerUserRefresh` bloklamıyor** | Niyet doğru (uygulama detayı 1.9-A'da sorgulanıyor, niyet değil) |
| **`sizedUrl` transform** | 640×640 yerine gösterim boyutu + webp. Kodda ölçüm yazılı: 111 KB → 2 KB |

---

### 1.11 Bölüm 1 özeti — Dashboard faturası

| # | Bulgu | Şiddet | Ölçüm | Kazanç | Zorluk |
|---|---|---|---|---|---|
| 1.3-A | Tür sayısı 124 bin satır tarıyor | 🔴 | **4684 ms** | → ~4 ms | **Düşük** ⭐ |
| 1.4-A | `tracks` seq scan [Hastalık-T] | 🔴 | 1656 ms/sorgu | 9× | Düşük–Orta |
| 1.6-A | Faz 2 önbelleksiz kalıyor | 🔴 | **1609 ms** | → ~50 ms | Düşük ⭐ |
| 1.8-A | Dönem değişimi 13 sorgu yeniliyor | 🟠 | ~5,2 s boşa | 1.3-A sonrası ölç | Orta |
| 1.7-A | Saatlik grafik diske sıralıyor | 🟠 | 1342 ms | Suspense'te | Düşük öncelik |
| 1.5-A | `list_recaps` iki kez tüm arşivi çekiyor | 🟡 | 122 ms | → ~5 ms | Düşük |
| 1.9-A | Worker tetiği `waitUntil` kullanmıyor | 🟡 | ölçülmedi | ? | Düşük |

⚠ **İki ⭐ bulgu FARKLI kullanıcı profillerine ait** (II. tur düzeltmesi) — ilk
turda "ikisi birlikte 4,7 s → 1,5 s" yazılmıştı, yanıltıcıydı:

| Bulgu | Kimi vuruyor | Aynı açılışta birlikte yaşanır mı? |
|---|---|---|
| 1.3-A (4684 ms) | **Faz 3/4** — ZIP'i olan, çok verili | — |
| 1.6-A (1609 ms) | **Faz 2** — yalnız canlı API verisi | ❌ **Hayır** |

`p_source` yalnız Faz 2'de geçiliyor; Faz 3/4'te önbellek yolu çalışıyor (3,6 ms).
Yani bir kullanıcı ikisini birden ödemiyor. Doğru okuma:

- **Faz 3/4 kullanıcısı:** 1.3-A düzeltilirse 4684 → ~4 ms (en ağır kullanıcıda)
- **Faz 2 kullanıcısı:** 1.6-A düzeltilirse 1609 → ~50 ms

İkisi ayrı ayrı değerlidir; toplanmaz.

---

## Bölüm 2 — `/taste`

**Dosya:** [src/app/(dashboard)/taste/page.tsx](src/app/(dashboard)/taste/page.tsx)
**Tip:** Server Component
**Faz kilidi:** `canSeeTaste` (Faz 3+) — `phaseGuard` ile

### 2.0 Alegori: Aynı arşivi beş kez okuyan beş katip

Dashboard "dokuz garson" ise, Taste **beş katip**tir — ve buradaki fark kritik:

Dashboard'un garsonları farklı masalardan farklı şeyler getiriyordu. Taste'in beş
katibi ise **aynı arşive** gidiyor: kullanıcının 124 bin dinleme kaydı. Her biri
aynı yığını baştan sona okuyor, kendi sorusunun cevabını çıkarıyor, yığını bırakıp
gidiyor.

- 1. katip: "hangi türleri dinlemiş?" → 124 bin kaydı okur
- 2. katip: "hangi saatlerde dinlemiş?" → **aynı** 124 bin kaydı okur
- 3. katip: "her yılın favori sanatçısı kim?" → **aynı** 124 bin kaydı okur, hem de **iki kez**
- 4. katip: hazır özet tablosundan okur ✅ (akıllı olan)
- 5. katip: hazır şerit tablosundan okur ✅ (akıllı olan)

*Beş katibin üçü aynı işi tekrarlıyor. Dördüncü ve beşinci, doğru yapılmış hâlin
nasıl göründüğünü gösteriyor: birileri o veriyi önceden hesaplayıp tabloya yazmış,
sayfa sadece okuyor.*

Bu, dokümanın en önemli örüntüsü: **Taste sayfası ikiye bölünmüş durumda.** Yarısı
"önceden hesapla, oku" modelinde (hızlı), yarısı "her açılışta baştan hesapla"
modelinde (yavaş). İkinci yarıyı birinciye taşımak, çözümün tamamı.

---

### 2.1 Sayfa açılışında ne oluyor — tam sıra

```
requireAuth()                    → cache()'li ✅ ücretsiz
phaseGuard(canSeeTaste)          → getPhaseState, cache()'li ✅ ücretsiz
triggerUserRefresh()             → fire-and-forget ⚠️ (bkz. 1.9-A)

Promise.all([                    ← BEŞ SORGU, PARALEL
  ① getGenreDistribution()         → user_genre_all_counts       🔴 CANLI HESAP
  ② getChronotype()                → user_hourly_play_counts     🟠 CANLI HESAP
  ③ getEraShift()                  → user_era_shift              🟠 CANLI HESAP
  ④ getTasteProfile()              → 2 tablo okuma (paralel)     🟢 HAZIR VERİ
  ⑤ getTopStrips()                 → user_top_strips             🟢 HAZIR VERİ
])
      ↓
<Suspense>                        ← AYRI AKAR ✅
  LoyalArtistsSection → get_yearly_champion_artists  🟠 CANLI HESAP
</Suspense>
```

**Toplam veritabanı turu: 6** (5 paralel dal + `getTasteProfile` içindeki ikinci
tablo okuması) artı Suspense'te 1 = **7 sorgu.**

---

### 2.2 Ölçüm tablosu

Ölçüm yöntemi notu: bu fonksiyonlar `SECURITY DEFINER` + `auth.uid()` kontrollü
olduğu için doğrudan çağrıldığında boş dönüyor (`rows=0`). Bu yüzden **fonksiyon
gövdeleri** ayıklanıp doğrudan ölçüldü — çalışan SQL birebir aynı.

| # | Bölüm (ekranda) | Fonksiyon | Ölçüm | Canlı ortalama\* |
|---|---|---|---|---|
| ① | **Tür DNA** (`GenreDNA`) + hero rengi | `user_genre_all_counts` | 🔴 **1371 ms** | 1047 ms |
| ② | **Kronotip ısı haritası** (`HeatmapChrono`) | `user_hourly_play_counts` | 🟡 **165 ms** | **988 ms** ⚠ |
| ③ | **Hero alt başlığı** (yıl aralığı) | `user_era_shift` | 🟠 **615 ms** | 1412 ms |
| ④ | **Kimlik rozetleri** (`IdentityBadges`) | `user_taste_profile` + `user_genre_vectors` | 🟢 ~5 ms | — |
| ⑤ | **İki şerit** (`TwoStrips`) | `user_top_strips` | 🟢 ~5 ms | — |
| — | **Yıldız Sanatçılar** (`LoyalArtists`) | `get_yearly_champion_artists` | 🟠 **417 ms** | 923 ms |

\* *`pg_stat_statements`'ın gerçek kullanıcı trafiğinden biriktirdiği ortalama.*

**⚠ Önemli ölçüm dersi — 165 ms mi, 988 ms mi?**

② için iki sayı çok farklı ve **ikisi de doğru.** Benim `EXPLAIN ANALYZE` ölçümüm
165 ms, gerçek kullanıcı ortalaması 988 ms. Sebep: ben ölçtüğümde veri **belleğe
sıcak** gelmişti (aynı tabloyu az önce başka sorgularla okumuştum). Gerçek
kullanıcıda veri soğuk — diskten okunuyor.

*Alegori:* Arşiv odasına az önce girdiyseniz ışık açık, dosyalar masada. İlk kez
giriyorsanız ışığı açıp rafa gidip dosyayı indirmeniz gerekiyor.

**Bu, belgenin geri kalanı için bir kural koyuyor:** `EXPLAIN ANALYZE` sayıları
**en iyi durum**, `pg_stat_statements` ortalamaları **gerçek durum.** İkisi
ayrıldığında gerçek durumu esas alacağım.

**Sayfanın gerçek açılış süresi** = en yavaş paralel sorgu ≈ **~1400 ms**
(Tür DNA), artı lobi (~250–600 ms).

---

### 2.3 🔴 Bulgu 2.3-A — Tür DNA için 124 bin kayıt + katalog taranıyor

**Ne istiyor:** "Tür DNA" bölümü — en çok dinlenen **6 tür** ve yüzdeleri.
Ayrıca hero'nun rengi (`dominantGenreColor`) buradan geliyor, yani **sayfanın en
üst görselini** bu sorgu belirliyor.

**Kod ne yapıyor** ([identity.ts](src/lib/analytics/identity.ts)):

```
const { data } = await supabase.rpc('user_genre_all_counts', {...})
...
.slice(0, 6)        ← 200 satır isteniyor, 6 tanesi kullanılıyor
```

**RPC ne yapıyor:**

```sql
SELECT g.genre, count(*)
FROM play_events pe
JOIN tracks tr ON tr.id = pe.track_id
CROSS JOIN LATERAL unnest(tr.genres) AS g(genre)   ← her şarkının TÜM türleri açılıyor
WHERE pe.user_id = ... AND tr.genres IS NOT NULL
GROUP BY g.genre ORDER BY play_count DESC LIMIT 200;
```

**Ölçülen plan (1371 ms):**

```
Limit                                        actual time=1370 ms   rows=59
 └─ Finalize GroupAggregate
     └─ Gather Merge (1 paralel işçi)
         └─ Parallel Hash Join                rows=108.429 × 2 loop
             ├─ Parallel Index Scan play_events  rows=62.240 × 2  → 1193 ms 🔴
             └─ Parallel Hash → Seq Scan tracks  rows=14.416 × 2  →   24 ms
                 └─ Memoize → unnest(genres)     Hits: 19.436 ✅
```

**Üç gözlem:**

1. **Ana maliyet `play_events` taraması: 1193 ms.** 124.480 satırın tamamı okunuyor.
   Tarih filtresi yok (`p_from` parametresi tanımlı değil) — "tüm zamanlar" demek.
2. **`tracks` seq scan bu sefer ucuz (24 ms)** — çünkü Postgres bu sorguda **paralel
   işçi** kullandı ve `Memoize` devreye girdi (aynı tür dizisini tekrar açmıyor,
   19.436 isabet). Yani [Hastalık-T] burada kendini göstermiyor. Bu, planlayıcının
   sorgudan sorguya farklı davrandığının kanıtı.
3. **Sonuç 59 satır, kullanılan 6.** Ve bu 6 tür kullanıcının müzik zevkini
   tanımlıyor — **haftalar boyunca değişmeyen** bir şey.

*Alegori:* "En sevdiğim 6 müzik türü nedir?" sorusuna cevap vermek için, hayatınızdaki
124 bin dinleme anını tek tek gözden geçiriyorsunuz. Cevap: Rock, Pop, Indie, Jazz,
Metal, Folk. Bu cevap geçen ay da aynıydı.

**Çözüm — ve burada güzel bir sürpriz var:**

Projede **`user_genre_vectors`** diye bir tablo **zaten var** ve içinde tam bu veri
duruyor: `dominant_genre` kolonu + `vector` JSON'u (tür → ağırlık). `getGenreVector()`
fonksiyonu da [taste-profile.ts](src/lib/analytics/taste-profile.ts)'te **yazılmış
ve hazır bekliyor**:

```
export async function getGenreVector(userId: string, limit = 8): Promise<GenreVectorEntry[]>
```

Ve `refresh_user_taste()` orkestratörü bu tabloyu tazeliyor (ölçüm: 33 kullanıcının
hepsinde satır var, `idx_scan: 12.795`).

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. `getGenreVector`'a geç** | Hazır tabloyu oku, RPC'yi çağırma | 1371 → **~5 ms** | **Düşük** ⭐ Tablo, fonksiyon, tazeleyici üçü de mevcut |
| **B. RPC'ye tarih filtresi ekle** | Son 1 yıl ile sınırla | ~%50 | Orta — ürün anlamı değişir ("tüm zamanlar" mı, "son yıl" mı?) |
| **C. Ayrı önbellek tablosu** | Yeni tablo + cron | ~5 ms | Orta — mevcut tablo varken gereksiz |

**Önerim: A, ama önce bir doğrulama şart.**

⚠ **Ölçülmeden yapılmamalı:** `user_genre_all_counts` **her türü** sayıyor
(`unnest(genres)` — bir şarkı 3 türe aitse üçü de sayılır), `user_genre_vectors.vector`
ise **L2-normalize ağırlık** taşıyor. Bunlar **aynı sayı değil.** Yüzdeler ve
sıralama değişebilir. Geçiş yapmadan önce iki kaynağın aynı kullanıcı için ne
döndürdüğü karşılaştırılmalı — Efendim'in ekranda gördüğü yüzdeler değişirse bu bir
regresyondur.

Bu, tam olarak §4.1'in dediği durum: **tablo var diye "aynı veri" varsayamam,
ölçmem gerekir.**

---

### 2.4 🟠 Bulgu 2.4-A — `user_era_shift` aynı 124 bin satırı iki kez okuyor

**Ne istiyor:** Hero'nun alt başlığındaki **yıl aralığı** — "Rock · Zirve 23:00 ·
**2019–2026**". Yani ekranda kullanılan: **iki sayı.**

**Kod ne yapıyor:** RPC yıl başına şampiyon sanatçı + o sanatçının baskın türünü
döndürüyor, sayfa yalnız ilk ve son yılı alıyor:

```
const first = eraShift.years[0]!.year
const last = eraShift.years[eraShift.years.length - 1]!.year
subtitleParts.push(`${first}–${last}`)
```

**Ölçülen plan (615 ms) — asıl sorun:**

```
CTE plays                                    rows=124.480  → 247 ms
 ├─ CTE Scan on plays        (1. okuma)      rows=124.480  → 305 ms  🔴
 │    └─ Sort → external merge Disk: 853kB
 └─ CTE Scan on plays plays_1 (2. okuma)     rows=117.303  → 162 ms  🔴
      └─ Sort → external merge Disk: 3064kB
Materialize ... loops=7                      rows=1713 × 7
```

**Üç ayrı israf:**

1. **CTE iki kez taranıyor.** `plays` bir kez hesaplanıyor ama `year_top` ve
   `artist_genre` ikisi de onu baştan okuyor — 124.480 + 117.303 satır.
2. **İki ayrı diske sıralama** (`external merge Disk: 853kB` ve `3064kB`). Bellek
   yetmiyor, disk kullanılıyor.
3. **`Materialize ... loops=7`** — 1713 satırlık ara sonuç 7 kez yeniden okunuyor.

Ve tüm bunlar **iki sayı** için: 2019 ve 2026.

*Alegori:* "Müzik dinlemeye kaç yılında başladım, en son ne zaman dinledim?" sorusuna
cevap vermek için, 124 bin anıyı iki kez baştan sona geçiyor, her geçişte anıları
masaya diziyor, masa yetmediği için yere taşıyor — sonra "2019'dan 2026'ya" diyor.

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. Yıl aralığını ayrı sor** | `SELECT min(played_at), max(played_at) FROM play_events WHERE user_id=...` — indeksli, ~2 ms | 615 → **~2 ms** | **Çok düşük** ⭐ |
| **B. RPC'yi düzelt** | CTE'yi tek geçişe indir, `mode()`'u kaldır | ~615 → ~250 ms | Orta |
| **C. Önbelleğe al** | Taste profil tazelemesine ekle | ~5 ms | Orta |

**Önerim: A, ve bu belgenin en net kazancı.**

Neden: `getEraShift`'in döndürdüğü zengin veri (yıl başına şampiyon sanatçı + tür)
Taste sayfasında **hiç kullanılmıyor** — yalnız ilk ve son yıl okunuyor. "Dönemsel
Evrim" bölümü 2026-07-18'de kaldırılmış (kodda gerekçesi yazılı: *"yeterince anlamlı
bir değer üretmiyor"*) ama **onu besleyen sorgu kalmış.**

⚠ **Kontrol edilmeli:** `getEraShift` başka bir sayfada tam kapasiteyle kullanılıyor
mu? Kullanılıyorsa RPC kalır, Taste sadece hafif sorguya geçer. Bölüm 4 (`/journey`)
ve Bölüm 8'de kontrol edilecek.

*Bu, "üstünkörü kararlar gecikmeli borç üretir" dersinin canlı örneği: bölüm
kaldırıldı, sorgusu kaldı, ve o sorgu 8 aydır her Taste açılışında 615–1412 ms
yiyor.*

---

### 2.5 🟠 Bulgu 2.5-A — Kronotip: 124 bin satır diske sıralanıyor, 24 sayı için

**Ne istiyor:** "Kronotip" ısı haritası — 24 saatlik dağılım + zirve saat.

**Ölçülen plan (165 ms sıcak / 988 ms gerçek):**

```
GroupAggregate                               rows=24        ← SONUÇ
 └─ Sort                                     rows=124.480
      Sort Method: external merge  Disk: 1464kB            🔴
      └─ Index Scan play_events              rows=124.480  → 126 ms
```

Bu, **Bulgu 1.7-A'nın birebir aynısı** (dashboard'daki `recap_hourly_pattern`) —
tek fark: burası **`<Suspense>` içinde değil**, sayfayı gerçekten bloklıyor.

**İki hastalık üst üste:**

1. **Gereksiz sıralama.** `GROUP BY saat` için Postgres `GroupAggregate` seçti,
   bu plan sıralama istiyor. 24 grup için `HashAggregate` yeterdi — sıralama sıfır.
2. **Diske taşma** (`external merge Disk: 1464kB`). `work_mem` yetmiyor.

*Alegori:* 24 kutuya fiş dağıtmak için 124 bin fişi saate göre baştan sona sıraya
diziyorsunuz, masa yetmiyor, yarısını yere koyuyorsunuz. Sonra sıralı yığından
kutulara sayıyorsunuz. Halbuki: fişi al, saatine bak, kutuya at. Sıralama gereksiz.

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. `HashAggregate`'e zorla** | Sorguyu sıralama gerektirmeyecek şekilde yaz | ~988 → ~150 ms (tahmin) | Düşük |
| **B. Hazır veriden oku** | `user_taste_profile.peak_hour` **zaten var** | ~5 ms ama ısı haritası kaybolur | — |
| **C. Önbellek tablosu** | Saatlik dağılım günde bir hesaplanır | ~5 ms | Orta |

**Önerim: A + kısmi B.**

⚠ Dikkat: `user_taste_profile` tablosunda **`peak_hour` kolonu zaten var** ve
`getTasteProfile` onu okuyor (④, ücretsiz). Yani **zirve saat iki kez hesaplanıyor**:
bir kez hazır tablodan (④), bir kez 124 bin satır taranarak (②).

Ama ısı haritası (24 çubuk) hazır tabloda yok — `HeatmapChrono` onu gösteriyor.
Yani ② tamamen kaldırılamaz; ya sorgusu düzeltilir (A) ya da 24 sayı da önbelleğe
yazılır (C).

---

### 2.6 🟠 Bulgu 2.6-A — Yıldız Sanatçılar: aynı hastalık, ama Suspense'te

**Ne istiyor:** "Yıldız Sanatçılar" — her yılın en çok dinlenen sanatçısı
(7 satır, kullanıcının 7 yıllık geçmişi var).

**Ölçüm:** **417 ms** (sıcak) / **923 ms** (gerçek ortalama).

```
WindowAgg                                    rows=7         ← SONUÇ
 └─ GroupAggregate                           rows=11.263
     └─ Sort  external merge Disk: 3656kB    rows=124.480  🔴
         └─ Hash Join
             ├─ Index Scan play_events       rows=124.480  →  60 ms
             └─ Seq Scan tracks              rows=31.630   →  23 ms
```

Yine: 124 bin satır, diske sıralama (3656 kB — en büyük taşma), sonuç 7 satır.

**🟢 Ama doğru yapılmış bir şey var:** Bu bölüm `<Suspense>` içinde
([loyal-artists-section.tsx](src/app/(dashboard)/taste/loyal-artists-section.tsx)),
kodda B2.4 notu olarak gerekçesi yazılı. Sayfanın hero'su ve DNA'sı bunu beklemiyor.

**Önerim: öncelik düşük.** Suspense sayesinde kullanıcı sayfayı görüyor. Ama şu
gerçek kayda geçmeli: bu veri **yıl başına 1 satır** ve yıl bittiğinde bir daha
**asla değişmez.** Önbelleğe alınmaya en uygun veri türü bu — 2026'nın şampiyonu
yıl içinde değişebilir, 2019–2025'inkiler taşa yazılmış durumda.

---

### 2.7 🟢 Doğru yapılmış olanlar — Taste'in iyi yarısı

| Karar | Ölçüm | Neden örnek alınmalı |
|---|---|---|
| **`getTasteProfile`** — `user_taste_profile` + `user_genre_vectors` tablolarından okuma | 🟢 ~5 ms | Ağır hesap `refresh_user_taste()` orkestratöründe (5107 ms!) yapılıyor, **sayfa açılışında değil**. Bu, tüm sayfanın olması gereken model |
| **`getTopStrips`** — `user_top_strips` tablosundan okuma | 🟢 ~5 ms | Aynı model. 390 satırlık hazır tablo |
| **`LoyalArtistsSection` Suspense'te** | 923 ms bloklamıyor | Kodda B2.4 gerekçesi yazılı |
| **`refresh_user_taste()` orkestratörü** | 5107 ms ama **cron'da** | Ağır işin doğru yeri: kullanıcı beklemiyor |
| **`phaseGuard`** `cache()`'li faz durumu kullanıyor | ücretsiz | Layout zaten sormuş |

**Bu tablo, çözümün ne olduğunu tek başına anlatıyor:** ④ ve ⑤ 5 ms'de dönüyor
çünkü verileri **önceden hesaplanmış.** ①②③ 1000+ ms sürüyor çünkü **her açılışta
hesaplanıyor.** Ve zaten çalışan bir orkestratör (`refresh_user_taste`) var — ①②③'ün
sonuçları da oraya eklenebilir.

---

### 2.8 Bölüm 2 özeti — Taste faturası

| # | Bulgu | Şiddet | Gerçek ölçüm | Kazanç | Zorluk |
|---|---|---|---|---|---|
| 2.3-A | Tür DNA 124 bin kayıt tarıyor | 🔴 | **1047 ms** | → ~5 ms | Düşük ⭐ (ama veri eşitliği doğrulanmalı) |
| 2.4-A | `user_era_shift` iki sayı için CTE'yi iki kez tarıyor | 🟠 | **1412 ms** | → ~2 ms | **Çok düşük** ⭐⭐ |
| 2.5-A | Kronotip 124 bin satırı diske sıralıyor | 🟠 | **988 ms** | → ~150 ms | Düşük |
| 2.6-A | Yıldız Sanatçılar aynı hastalık | 🟠 | 923 ms | Suspense'te | Düşük öncelik |

**Sayfanın açılışı bugün ~1050 ms** (ortalama; en ağır kullanıcıda ~1400 ms).

⚠ **Kazanç hesabı — II. tur düzeltmesi.** İlk turda "iki ⭐ düzeltmeyle ~200 ms"
yazılmıştı; yanlış. Sorgular paralel olduğu için sayfa **en yavaşı** kadar bekler:

| Adım | Kalan en yavaş |
|---|---|
| Bugün | 1047 ms (Tür DNA) |
| 2.4-A sonrası (Aşama 1) | **1047 ms** — era zaten en yavaş değildi |
| + 2.3-A sonrası (Aşama 2) | **988 ms** (Kronotip devralır) |
| + 2.5-A sonrası | **~150 ms** |

Yani **~200 ms için üç düzeltme de şart.** Aşama 1'de yalnız 2.4-A var → `/taste`
bu turda ölçülebilir şekilde hızlanmaz; kazanç Aşama 2'de gelir.

**⭐⭐ 2.4-A, tüm belgenin en kolay kazancı:** Kaldırılmış bir bölümün sorgusu hâlâ
çalışıyor ve ondan yalnız iki sayı okunuyor. Beş satırlık bir değişiklik, 1412 ms
kazanç, sıfıra yakın risk.

---

## Bölüm 3 — `/recap` + `/recap/[period_label]`

### 3.0 Alegori: Basılmış dergi vs. matbaayı çalıştırmak

Bu bölüm, belgenin en önemli bölümü — çünkü **çözümün nasıl göründüğünü** gösteriyor.

Recap detay sayfası (`/recap/2025`) projedeki **en hızlı sayfa: 1,7 ms.** Dashboard
4684 ms, Taste 1400 ms iken, on kartlık zengin bir story ekranı 1,7 ms'de açılıyor.

Sebep tek cümle: **Recap her açılışta hesaplamıyor, basılmış dergiyi rafından
alıyor.**

Bir cron işi (`app.cron.recap_refresh`) ayda bir çalışıp o dönemin tüm hesabını
yapıyor ve sonucu **1848 byte'lık tek bir JSON** olarak `recaps.payload` kolonuna
yazıyor. Sayfa açıldığında tek satır okunuyor, bitiyor.

*Alegori:* Dashboard, siz masaya oturunca matbaayı çalıştırıp gazeteyi baştan
dizen bir gazete bayii. Recap ise rafta duran dergiyi uzatan bayii. İkisi de aynı
içeriği veriyor — biri 4,7 saniyede, diğeri 1,7 milisaniyede.

**Bu model kodda "donmuş payload" diye adlandırılmış** ve gerekçesi
[read.ts](src/lib/recap/read.ts)'te yazılı:

> Model: **donmuş payload** (Efendim kararı, plan §4). Sayfa açılışında hesap
> YAPILMAZ; worker cron'u payload'ı önceden üretir, burası yalnız okur.

Yani doğru mimari **zaten seçilmiş, zaten uygulanmış ve çalışıyor** — sadece
Recap'e uygulanmış, Dashboard ve Taste'e uygulanmamış.

---

### 3.1 `/recap` (liste/arşiv sayfası)

**Dosya:** [src/app/(dashboard)/recap/page.tsx](src/app/(dashboard)/recap/page.tsx)
**Faz kilidi:** `canSeeRecap` (Faz 3+)
**⚠ Katman notu:** Bu sayfa *Dashboard* katmanındadır (anlatı katmanı değil) —
`/recap/[period]` ve `/journey` anlatı katmanı.

**Sayfa açılışında ne oluyor:**

```
requireAuth() + phaseGuard()      → cache()'li ✅ ücretsiz

Promise.all([                     ← DÖRT ÇAĞRI, ama gerçekte İKİ sorgu
  ① getLatestMonthlyRecap()         → listRecaps('month') → rows[0]
  ② getLatestYearlyRecap()          → listRecaps('year')  → rows[0]
  ③ listRecaps('month')             → AYNI sorgu (①'in tekrarı) ⚠️
  ④ listRecaps('year')              → AYNI sorgu (②'nin tekrarı) ⚠️
])
```

**Ölçüm:**

| # | Bölüm (ekranda) | Fonksiyon | Ölçüm | Dönen satır |
|---|---|---|---|---|
| ①③ | "Son Aylık" kartı + Arşiv (aylar) | `list_recaps('month')` | 🟢 **61 ms** | 68 |
| ②④ | "Son Yıllık" kartı + Arşiv (yıllar) | `list_recaps('year')` | 🟢 **9,4 ms** | 6 |
| — | Journey kartı (`JourneyCard`) | **sorgu YOK** ✅ | 0 ms | — |

Gerçek kullanıcı ortalaması: `list_recaps` → **25,5 ms**, günde 28 çağrı.

**Sayfanın açılışı: ~61 ms.** 🟢 Bu sayfa hızlı, ciddi bir sorunu yok.

---

**🟡 Bulgu 3.1-A — Aynı sorgu iki kez çalışıyor (dört çağrı, iki sonuç)**

`getLatestMonthlyRecap` içeride `listRecaps(userId, 'month')` çağırıp `rows[0]`
alıyor. Sayfa ③'te **aynı** `listRecaps(userId, 'month')`'u tekrar çağırıyor.
İki çağrı, **birebir aynı sorgu, aynı sonuç.** Aynısı yıllık için de geçerli.

*Alegori:* Kütüphaneciye "en son aylık dergiyi ver" diyorsunuz, o 68 sayılık rafı
getiriyor, en üstteki dergiyi alıyorsunuz. Sonra "bir de tüm arşivi ver" diyorsunuz,
o **aynı rafı bir kez daha** getiriyor.

**Kazanç:** ~70 ms + iki paralel sorgu slotu. Küçük ama düzeltmesi tek satır:

```
const archivedMonthly = await listRecaps(user.id, 'month')
const lastMonthlyRecap = archivedMonthly[0] ?? null   // ekstra sorgu YOK
```

**Not:** Bu, Bulgu 1.5-A'nın (dashboard) aynı kök nedeni. Dashboard'da iki `list_recaps`
çağrısı vardı, burada dört. `getLatestMonthlyRecap`/`getLatestYearlyRecap`
fonksiyonlarının kendisi "tüm arşivi çek, ilkini al" deseni üzerine kurulu —
**tasarım hatası fonksiyonda**, çağıran yerlerde değil.

**Doğru çözüm:** `listRecaps`'e `limit` parametresi ekle veya `latest_recaps(user)`
diye tek RPC yaz. O zaman hem dashboard hem `/recap` düzelir.

---

**🟢 Bulgu 3.1-B — `JourneyCard` hiç sorgu atmıyor (örnek alınmalı)**

Sayfanın en üstündeki en vurgulu kart, **sıfır veritabanı sorgusu** kullanıyor.
Kodda gerekçesi yazılı:

> FAZ D (2026-07-19): kilit sistemi kaldırıldı — Journey artık anket
> tamamlanmasına bağlı değil, recap verisi oldukça açık. Kart tek durumlu.

Eskiden bu kart "kilitli mi?" diye sorgu atıyordu; ürün kararı sorguyu tamamen
gereksiz kıldı. **Ürün basitleştirmesi = performans kazancı** — bu belgede birkaç
kez daha karşımıza çıkacak bir örüntü.

---

### 3.2 `/recap/[period_label]` (story ekranı)

**Dosya:** [src/app/(dashboard)/recap/[period_label]/page.tsx](src/app/(dashboard)/recap/[period_label]/page.tsx)
**Katman:** Anlatı (Recap & Journey) — `recap-journey-design.md` bağlayıcı

**Sayfa açılışında ne oluyor:**

```
requireAuth()                     → cache()'li ✅
getRecapDetail(user, label)       → get_recap_by_label RPC  🟢 1,7 ms
  ↓ (payload varsa)
social_profiles okuma             → yalnız plaket için, KOŞULLU ⚠️ seri
  ↓
<RecapDeck data={...} />          → tüm kartlar HAZIR veriyle
```

**Ölçüm:**

| Bölüm | Kaynak | Ölçüm |
|---|---|---|
| **10 kartın tamamı** (kapak, manifesto, top sanatçı/şarkı, keşif, seri, zirve gün, soundscape, yıl matrisi) | `recaps.payload` → **tek JSON, 1848 byte** | 🟢 **1,7 ms** |
| Kart 10 (plaket) → kullanıcı adı | `social_profiles.display_name` | 🟢 ~3 ms |

**Payload'ın içeriği** (ölçüldü — 2025 yıllık recap'i):

```
cover · manifesto · top_artists · top_tracks · discovery
streak · peak_day · soundscape
```

Sekiz anahtar, **1848 byte.** Bir story ekranının tüm verisi, bir tweet'in iki katı
boyutunda.

**🟢 Değerlendirme: Bu sayfa doğru yapılmış.** Projedeki en hızlı sayfa ve model
olarak alınması gereken sayfa.

---

**🟡 Bulgu 3.2-A — Plaket için ikinci tur, seri bekliyor**

Tek küçük kusur: `social_profiles` okuması `getRecapDetail`'den **sonra** yapılıyor
(seri), çünkü `recap.manifesto.minutes > 0` koşuluna bağlı:

```
if (recap.manifesto && recap.manifesto.minutes > 0) {
  const { data: profile } = await supabase.from('social_profiles')...
}
```

**Maliyet:** Bir ağn turu (~30–80 ms) — ve bu, sayfanın toplam süresinin
**%95'inden fazlası** (1,7 ms sorgu + ~50 ms ağ turu).

*Alegori:* Dergi rafta hazır, 1,7 milisaniyede alınıyor. Sonra kapağa isminizi
yazdırmak için ayrı bir odaya gidiliyor — o gidiş-dönüş, derginin kendisinden
otuz kat uzun sürüyor.

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. `Promise.all` ile paralel** | Koşulu sonradan uygula, ismi peşin çek | ~50 ms | **Çok düşük** ⭐ Fazladan bir sorgu ama seri değil |
| **B. Payload'a ekle** | `display_name`'i cron payload'a yazsın | ~50 ms | Orta — isim değişirse payload eskir |
| **C. Bırak** | Sayfa zaten ~50 ms | 0 | — |

**Önerim: A.** İsim neredeyse her zaman gerekiyor (manifesto dolu olan her recap'te),
koşullu beklemenin kazancı yok. Ama bu **düşük öncelikli** — sayfa zaten hızlı.

⚠ **B'yi seçmeyin:** Kullanıcı adını değiştirince tüm recap payload'larının eskimesi
gerekir. Kodda benzer bir ders zaten var (`identity_blurb` kolonu 0124'te düşürüldü
çünkü yazıcısı hiç olmamıştı).

---

### 3.3 🟠 Bulgu 3.3-A — `recap_discovery_by_month`: sayfada değil ama pahalı

Ölçüm sırasında beklenmeyen bir satır çıktı:

| Fonksiyon | Ortalama | Çağrı | Günlük |
|---|---|---|---|
| `recap_discovery_by_month` | **228,4 ms** | 1.024 | **33** |

Bu fonksiyon **hiçbir sayfada çağrılmıyor** (grep: sayfa kodunda yok) — yani
**cron'un recap üretirken** kullandığı bir hesap fonksiyonu.

**🟢 Bu doğru yer.** 228 ms ağır bir sorgu ama kullanıcı beklemiyor; ayda bir
cron çalışırken ödeniyor ve sonucu payload'a donuyor.

**Kayda geçme sebebi:** Bu, "ağır işi nereye koymalı" sorusunun cevabı. Aynı
sorgu bir sayfada olsaydı 🔴 olurdu; cron'da olduğu için 🟢. Dashboard ve Taste'in
ağır sorguları da **buraya taşınmalı.**

---

### 3.4 Bölüm 3 özeti — Recap faturası

| # | Bulgu | Şiddet | Ölçüm | Kazanç | Zorluk |
|---|---|---|---|---|---|
| 3.1-A | `list_recaps` iki kez çalışıyor (4 çağrı, 2 sonuç) | 🟡 | ~70 ms | → ~0 | **Çok düşük** ⭐ |
| 3.2-A | Plaket ismi seri bekliyor | 🟡 | ~50 ms | → ~0 | Çok düşük |

**Sayfa süreleri:** `/recap` → **~61 ms** 🟢 · `/recap/[period]` → **~1,7 ms** 🟢

**Bu bölümün asıl değeri bulgularda değil, gösterdiği modelde:**

| Model | Örnek | Süre |
|---|---|---|
| **Donmuş payload** (cron hesaplar, sayfa okur) | `/recap/[period]` | **1,7 ms** |
| **Hazır tablo** (orkestratör hesaplar, sayfa okur) | Taste kimlik rozetleri | **5 ms** |
| **Canlı hesap** (sayfa her açılışta hesaplar) | Dashboard tür sayısı | **4684 ms** |

Aynı projede, aynı veritabanında, aynı geliştirici tarafından yazılmış üç model.
İlk ikisi çalışıyor. Üçüncüsü, şikayet ettiğiniz yavaşlığın tamamı.

---

## Bölüm 4 — `/journey`

**Dosya:** [src/app/(dashboard)/journey/page.tsx](src/app/(dashboard)/journey/page.tsx)
**Katman:** Anlatı (Recap & Journey) · **Faz kilidi:** `canSeeJourney` (Faz 3+)

> ### 🔍 Efendim'in sorusu (2026-07-30) ve ölçülmüş cevabı
>
> **Soru:** *"Journey ve recap'ler düzenli aralıklarla arka plandaki bir cron ile
> tetiklenip tamamen arka planda her kullanıcı için özel ilk sefer üretilip sonra
> belli aralıklarla güncellenmiyor mu? Bu iki modülde zaten hazır ve nazır
> değiller mi?"*
>
> **Cevap: Kısmen evet — arc hazır, ama yıl sinyalleri hazır DEĞİL.**
>
> **Ölçüm 1 — hangi cron'lar var?** `pipeline_runs` tablosunda **16 farklı
> `run_type`** kayıtlı. `recap_refresh` ✅ var (en son 2026-07-30 03:04),
> `taste_refresh` ✅ var (04:05). **`journey_refresh` ❌ YOK.**
>
> **Ölçüm 2 — "3 / 33" sayısı yanıltıcı, açıklaması şart:**
>
> Sistemde 33 kullanıcının **30'u test profili**, **3'ü gerçek.**
> `recap_real_user_ids()` RPC'si (migration 0129, Efendim'in 2026-07-24 kararı)
> `is_test` işaretlileri dışlıyor. Yani "3" doğru sayıdır, eksik değil.
>
> | Tablo | Gerçek kullanıcı kapsamı | Onu dolduran |
> |---|---|---|
> | `user_taste_profile` | 33/33 (test dahil) ✅ | `taste_refresh` cron'u |
> | `recaps` | **3/3** ✅ · 231 recap | `recap_refresh` cron'u |
> | `journey_arc` | **3/3** ✅ (ölçüldü: eksik yok) | ⚠ **cron yok — sayfa açılışında üretiliyor** |
>
> ⚠ **Kendi hatamı kayda geçiriyorum:** İlk okumada "494 recap → 231 recap,
> 32 kullanıcı → 3 kullanıcı" düşüşünü **gerileme** sandım ve öyle rapor ettim.
> Fonksiyonun içine bakınca doğrusu çıktı: düşüş, 0129 ile gelen **kastî
> daraltma** (test profillerine artık recap üretilmiyor). Sayıyı görüp yorumu
> acele yapmak, `ogrenilen-dersler.md`'deki *"ölçmeden hipotez sunma"* dersinin
> tam örneği — ölçüm düzeltti.
>
> **Yani `journey_arc` için Efendim haklı: dolu ve hazır.** Ama onu dolduran bir
> cron **yok** — ilk açan kullanıcı 948 ms bedeli ödüyor (Bulgu 4.5-A). Bugün üç
> kullanıcının üçü de sayfayı açmış olduğu için tablo dolu görünüyor; **dördüncü
> gerçek kullanıcı geldiğinde aynı bedeli o ödeyecek.**
>
> **Ölçüm 3 — asıl bulgu: Journey'nin en ağır verisi hiçbir yerde tutulmuyor.**
>
> | Journey verisi | Nerede tutuluyor | Süre |
> |---|---|---|
> | Yolculuk özeti (arc) | `journey_arc` payload ✅ | 🟢 **2 ms** |
> | **Yıl sinyalleri** (15 metrik × 7 yıl) | **hiçbir yerde** ❌ | 🔴 **3303 ms** |
> | Kapak mozaiği | **hiçbir yerde** ❌ | 🟡 171 ms × 7 |
>
> Yani **Journey yarı hazır**: özeti donmuş, sayfanın gövdesi her açılışta
> sıfırdan hesaplanıyor. Recap'in 1,7 ms ile Journey'nin 3500 ms'si arasındaki
> fark tam olarak bu.
>
> **Efendim'in ikinci noktası da doğru ve kod onu zaten uyguluyor:**
> *"journey içinse çok spesifik ufak yerlerde güncelleme yapılıyor olmalı"* —
> "Bugün" kartı arc cache'inden bağımsız her açılışta tazeleniyor (45 ms,
> Bulgu 4.6-A). Gerekçesi kodda yazılı: *"11 Temmuz'dan kalma şarkı görünüyordu."*
>
> Yani **doğru ilke bulunmuş, ama yalnız en küçük parçaya uygulanmış.** Aynı ayrım
> yıl sinyallerine uygulanmalı: **kapanmış yıl = taş, cari yıl = canlı.** 2019'un
> istatistikleri bir daha değişmeyecek; hareket eden tek şey içinde bulunduğumuz yıl.
>
> **Sonuç:** Bu bölümdeki bulgular (4.3-A, 4.4-A, 4.5-A) "yeni bir mimari kurmak"
> değil, **Recap'te zaten çalışan `*_refresh` cron desenini Journey'ye de
> uygulamak** demektir. Eksik olan bir cron ve bir tablo.

### 4.0 Alegori: Yedi kez arşive giden kurye

Journey, projenin **en yavaş sayfası** ve sebebi Dashboard/Taste'ten farklı bir
hastalık: burada sorun tek bir ağır sorgu değil, **sorguların sırayla dizilmesi.**

Sayfa şöyle çalışıyor:

1. İki sorgu paralel gidiyor: "yolculuk özeti" + "yıl sinyalleri" ✅
2. **Sonra bekliyor.** Yıl listesi gelmeden devam edemiyor.
3. Yıl listesi geldi (7 yıl) → şimdi **her yıl için ayrı bir sorgu** atıyor
4. Yedi sorgu paralel gidiyor ✅ ama **2. adımın bitmesini bekledikleri için**
   toplam süre = adım 1 + adım 3

*Alegori:* Kurye arşive gidiyor, "kaç yıllık dosya var?" diye soruyor, cevabı
alıyor, **geri dönüyor**, sonra yedi arkadaşını alıp tekrar arşive gidiyor — her
biri bir yılın kapaklarını almak için. İki tur, çünkü ikinci turda kaç kişi
gitmesi gerektiğini birinci turdan öğreniyor.

Bu desene yazılımda **N+1 sorgu** deniyor: 1 sorgu listeyi getirir, sonra liste
uzunluğu kadar (N) sorgu daha atılır. Kullanıcının 7 yılı varsa 8 sorgu; 15 yılı
olsaydı 16 sorgu.

---

### 4.1 Sayfa açılışında ne oluyor — tam sıra

```
requireAuth() + phaseGuard()       → cache()'li ✅

Promise.all([                      ← AŞAMA 1 (paralel)
  ① getJourneyArc()                  → 2-3 SORGU İÇERİDE, SERİ ⚠️
  ② getJourneyYears()                → get_journey_years        🔴 3303 ms
])
      ↓ BEKLİYOR — years listesi gelmeden devam edemez

years.map(...)                     ← AŞAMA 2 (N+1 deseni)
  Promise.all([                      7 yıl × get_journey_year_covers
    getJourneyYearCovers(2019)       → 171 ms
    getJourneyYearCovers(2020)       → 171 ms
    ...                              (paralel ama aşama 1'i beklediler)
    getJourneyYearCovers(2026)       → 171 ms
  ])
      ↓
<JourneyView>  (dynamic import — ayrı chunk ✅)
```

**`getJourneyArc` içinde ayrıca üç seri adım var:**

```
journey_arc tablosundan payload oku          → 🟢 2,0 ms
  ↓ (payload yoksa)
build_journey_arc() RPC ile ÜRET             → 🔴 948 ms (yalnız ilk ziyaret)
  ↓ (her durumda)
get_journey_last_played() ile "bugün" tazele → 🟡 45,5 ms  ← SERİ, hep çalışır
```

---

### 4.2 Ölçüm tablosu

| # | Bölüm (ekranda) | Fonksiyon | Ortalama | En kötü | Günlük |
|---|---|---|---|---|---|
| ② | **Yıl kartları** (7 yıl × sinyal) | `get_journey_years` | 🔴 **3303 ms** | **5674 ms** | 1–2 |
| — | **Kapak mozaiği** (yıl başına 12 kapak) | `get_journey_year_covers` × **7** | 🟡 **171 ms** | 784 ms | 11 |
| ① | Yolculuk özeti (cache'ten) | `journey_arc` tablo okuma | 🟢 **2,0 ms** | — | 3 |
| ① | "Bugün" kartı (canlı tazeleme) | `get_journey_last_played` | 🟡 **45,5 ms** | — | 1 |
| ① | Yolculuk özeti (**ilk ziyaret**) | `build_journey_arc` | 🟠 **948 ms** | 1933 ms | nadir |

**Sayfanın gerçek açılış süresi:**

```
AŞAMA 1:  max(3303 ms, 2+45 ms)  =  3303 ms
AŞAMA 2:  7 kapak sorgusu paralel =   171 ms
                                    ─────────
TOPLAM                             ≈ 3474 ms
```

Artı lobi (~250–600 ms) → **~4 saniye.**

⚠ **İlk ziyaret BUGÜN ekstra bir şey ödemiyor** (II. tur düzeltmesi). İlk turda
"ilk ziyarette +948 ms" yazılmıştı; yanlış. `build_journey_arc` (948 ms) AŞAMA
1'in **içinde**, `get_journey_years` (3303 ms) ile **paralel** çalışıyor:
`max(3303, 2+948+45) = 3303`. Yani arc üretimi bugün 3303 ms'nin gölgesinde kalıyor.

**Ama 4.5-A yine de geçerli ve önemli:** 4.3-A düzeltilip yıl sinyalleri
paketlenince o gölge kalkar ve **948 ms açığa çıkar.** Bu yüzden 4.3-A ile 4.5-A
**birlikte** yapılmalı — yoksa Journey 3300'den 950'ye iner, 5 ms'ye değil.

**⚠ Ve bu, 7 yıllık bir kullanıcı için.** Yıl sayısı arttıkça AŞAMA 2 büyür.

---

### 4.3 🔴 Bulgu 4.3-A — `get_journey_years`: projenin en yavaş sayfa sorgusu

**Ne istiyor:** Her yıl için **on beş ayrı sinyal**: dinleme sayısı, dakika, şarkı
sayısı, sanatçı sayısı, yeni sanatçı sayısı, keşif oranı, sadakat, baskın tür, tür
çeşitliliği, baskın tür payı, ilk 6 tür kırılımı, kırılma noktası mı, o yılın top
şarkısı…

**Ölçüm:** 🔴 **3303 ms ortalama · 5674 ms en kötü.**

Bu, `pg_stat_statements`'ta ölçülmüş **tüm sayfa sorgularının en yavaşı.**
(Daha yavaş olanlar var — `get_playlist_recommendations` 5583 ms — ama o Bölüm 6'da
ele alınacak ve farklı bir bağlamda çalışıyor.)

**Neden bu kadar ağır:** Fonksiyon, kullanıcının **tüm geçmişini yıl yıl** tarayıp
her yıl için 15 metrik hesaplıyor. Yani 124 bin satır, yedi kez farklı açılardan
gruplanıyor: tür dağılımı için bir geçiş, yeni sanatçı tespiti için bir geçiş,
top şarkı için bir geçiş…

Ölçümü doğrudan alamadım (fonksiyon `auth.uid()` kontrolü yapıyor, service_role
bağlamında boş dönüyor — `rows=0`), ama `pg_stat_statements` gerçek kullanıcı
trafiğinden geldiği için **daha güvenilir** sayı zaten o.

*Alegori:* "Her yılım nasıl geçti?" sorusuna cevap vermek için, hayatınızın 124 bin
anısını yedi kez baştan sona geçiyorsunuz — bir kez türleri saymak için, bir kez
yeni tanıştığınız sanatçıları bulmak için, bir kez en çok dinlediğiniz şarkıyı
bulmak için…

**Ve en önemlisi:** Bu veri **geçmişi anlatıyor.** 2019'un istatistikleri
2019'da bitti. 2020'nin, 2021'in… hiçbiri bir daha değişmeyecek. Yalnız **içinde
bulunduğumuz yıl** değişiyor.

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. Donmuş payload** (Recap modeli) | Cron yıl sinyallerini hesaplayıp tabloya yazar; sayfa okur | 3303 → **~5 ms** | **Düşük** ⭐ Model zaten kurulu (`recaps`, `journey_arc`) |
| **B. Yıl başına satır + tamamlanmış yılları dondur** | Geçmiş yıllar bir kez hesaplanır, cari yıl tazelenir | ~5 ms + doğruluk | Düşük–Orta |
| **C. Fonksiyonu optimize et** | Yedi geçişi tek geçişe indir | belki 2× | Orta, yetmez |

**Önerim: B.** Çünkü A'nın "her şeyi cron'da hesapla" hâli cari yılı bayatlatır
(kullanıcı bugün dinlediği şarkıyı yıl kartında göremez). B ise doğal ayrımı
kullanıyor: **kapanmış yıl = taş, cari yıl = canlı.** Bu, Efendim'in *"journey
içinse çok spesifik ufak yerlerde güncelleme yapılıyor olmalı"* tarifiyle birebir
örtüşüyor.

**Ve bu "yeni mimari kurmak" değil — eksik parçayı takmak:**

| Modül | Cron | Tablo | Sonuç |
|---|---|---|---|
| Recap | `recap_refresh` ✅ | `recaps.payload` ✅ | **1,7 ms** |
| Taste | `taste_refresh` ✅ | `user_taste_profile` ✅ | **5 ms** |
| Journey (arc) | ❌ yok | `journey_arc` ✅ ama 3/33 dolu | 2 ms / **948 ms** ilk kez |
| **Journey (yıl sinyalleri)** | ❌ yok | ❌ **yok** | 🔴 **3303 ms** |

Yani yapılacak iş: `journey_refresh` cron'u + yıl sinyalleri tablosu. Desen
`recap_refresh`'ten birebir kopyalanabilir — orada `upsert_recap_partial` ile
**alan alan** güncelleme bile çözülmüş durumda (yeni kart eklemek eskisini silmiyor).

⚠ **Dikkat — `journey_arc`'ın öğrettiği ders:** O tablo "payload yoksa üret"
deseni kullanıyor ve bu, **ilk ziyareti 948 ms yavaşlatıyor** (bkz. 4.5-A). Yeni
tabloyu cron **peşin** doldurmalı, "kullanıcı gelince üret" olmamalı — yoksa aynı
hata ikinci kez yapılmış olur.

---

### 4.4 🟠 Bulgu 4.4-A — N+1: yıl başına bir kapak sorgusu

**Ne istiyor:** Her yıl için 12 şarkı kapağı (bento mozaiği).

**Kod ne yapıyor:**

```
const coverPairs = await Promise.all(
  years.map(async (y) => [y.year, await getJourneyYearCovers(user.id, y.year, 12)]),
)
```

**Ölçüm:** `get_journey_year_covers` → **171 ms ortalama**, günde 11 çağrı.
Günde 11 çağrı ÷ ~1,5 sayfa açılışı ≈ **7 çağrı/açılış** — kullanıcının yıl
sayısıyla birebir örtüşüyor. N+1 deseni ölçümle doğrulanmış oldu.

**İyi haber:** Yedi sorgu **paralel** gidiyor (`Promise.all`), yani 7 × 171 = 1197 ms
değil, ~171 ms. Kodda gerekçesi de yazılı:

> Kapak mozaikleri: her yıl için paralel. Yıl sayısı az (Efendim'de 7), tek
> seferde çekmek sayfayı yavaşlatmıyor.

**Kötü haber iki katmanlı:**

1. **AŞAMA 1'i beklemek zorundalar.** Yıl listesi gelmeden hangi yılları
   soracaklarını bilmiyorlar. Yani 171 ms, 3303 ms'nin **üstüne** biniyor.
2. **Ölçeklenmiyor.** 7 yıl için 7 paralel sorgu iyi. 15 yıllık bir kullanıcıda
   15 eşzamanlı bağlantı olur — Supabase bağlantı havuzu (pgbouncer) sınırlı ve
   o noktada sorgular sıraya girmeye başlar, paralellik faydası kaybolur.

*Alegori:* Yedi kurye aynı anda arşive gidiyor, bu iyi. Ama arşivin kapısı iki
kişilik — on beş kurye gelirse sıraya girerler ve paralellik anlamını yitirir.

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. Tek RPC, tüm yıllar** | `get_journey_covers_all(user, per_year)` → yıl+kapak birlikte döner | 171 ms → ~30 ms, N+1 biter | **Düşük** ⭐ Tek fonksiyon, `PARTITION BY yıl` ile |
| **B. Payload'a göm** | 4.3-A'nın B çözümüyle birlikte kapaklar da donar | ~5 ms | Orta (birlikte yapılmalı) |
| **C. Bırak** | 171 ms, paralel | 0 | Ölçeklenmiyor |

**Önerim: 4.3-A ile birlikte B.** Çünkü ikisi aynı veriyi (yıl bazlı özet)
anlatıyor; ayrı ayrı düzeltmek iki kez iş yapmak olur. Yıl sinyalleri
dondurulurken kapak listesi de aynı satıra yazılabilir.

---

### 4.5 🟠 Bulgu 4.5-A — İlk ziyaret cezası: `build_journey_arc` 948 ms

**Kod ne yapıyor** ([read.ts](src/lib/journey/read.ts)):

```
journey_arc tablosundan payload oku
if (!payload) {
  build_journey_arc() RPC ile ÜRET     ← 948 ms, kullanıcı bekliyor
}
```

**Ölçüm:** `journey_arc` tablo okuması 🟢 **2,0 ms** · `build_journey_arc` RPC
🟠 **948 ms** (en kötü 1933 ms).

**Ölçülen mevcut durum — tablo dolu, ama onu dolduran cron yok:**

| Kullanıcı | Dönem sayısı | Payload boyutu |
|---|---|---|
| 08850f96… | 4 dönem | 1240 byte |
| dde78cac… | 1 dönem | 556 byte |
| ae1a8193… | 1 dönem | 524 byte |

**Üç gerçek kullanıcının üçünde de kayıt var** (ölçüldü: `journey_arc` ∩
`recap_real_user_ids()` = 3, eksik 0). Yani bugün tablo **tam.**

⚠ **Ama bu, sistemin doğru çalıştığı anlamına gelmiyor — şans eseri dolu.**
Tabloyu dolduran bir cron yok; üç kullanıcının üçü de Journey sayfasını **açmış**
olduğu için kayıt oluşmuş. Yani:

> **Dördüncü gerçek kullanıcı geldiğinde 948 ms'lik üretim bedelini o ödeyecek.**

Ve bu bedel, ürünün en kritik anında ödenir: kullanıcı Journey'yi **ilk kez**
açtığında — Rosso'nun imza deneyimi, ilk izlenim. `recaps` ve
`user_taste_profile` cron tarafından **peşin** doldurulurken, `journey_arc`
"kullanıcı gelirse üretiriz" modelinde bırakılmış.

*Alegori:* Dergi rafta hazır (2 ms'de alınıyor) ama **ilk müşteri için matbaa
çalıştırılıyor.** İkinci müşteri hazır dergiyi alıyor. Birinci müşteri, sırf ilk
gelen olduğu için cezalandırılıyor.

**Ve bu ceza, ürünün en kritik anında ödeniyor:** Kullanıcı Journey'yi ilk kez
açıyor — Rosso'nun imza deneyimi, "unuttuğun hâlini hatırla" anı. İlk izlenim.

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. Cron peşin doldursun** | ZIP işlendiğinde / recap üretilirken arc da üretilir | ilk ziyaret 948 → **2 ms** | **Düşük** ⭐ |
| **B. Boş göster, arkadan doldur** | Sayfa hemen açılır, arc gelince güncellenir | hissedilen hız | Orta (anlatı katmanında "yarım ekran" kötü) |
| **C. Bırak** | Yalnız ilk ziyaret | 0 | İlk izlenim bedeli |

**Önerim: A.** Kullanıcının ZIP'i işlendiği anda (veya ilk recap üretilirken)
`build_journey_arc` çalıştırılır. Kullanıcı Journey'ye geldiğinde dergi rafta olur.

---

### 4.6 🟡 Bulgu 4.6-A — "Bugün" kartı için seri bir tur daha

`getJourneyArc` her çağrıda, payload cache'ten gelse bile, **ek bir sorgu** atıyor:

```
get_journey_last_played()   → 🟡 45,5 ms, SERİ
```

**Gerekçesi kodda yazılı ve haklı:**

> "Bugün" kartı (last_track) arc cache'inden BAĞIMSIZ, her zaman taze
> (2026-07-14, Efendim: 11 Temmuz'dan kalma şarkı görünüyordu).

Yani bu bilinçli bir karar — bayat veri göstermemek için. **Doğru karar.**

**Tek kusur:** Seri çalışıyor. `journey_arc` okuması (2 ms) ile paralel
çalışabilirdi, çünkü birbirlerine bağımlı değiller — biri payload'ı, diğeri son
şarkıyı getiriyor.

**Kazanç:** ~45 ms. Küçük, ama `Promise.all`'a almak tek satırlık değişiklik.

⚠ **Ama dikkat:** Bu 45 ms, 3303 ms'nin gölgesinde kalıyor. 4.3-A düzeltilmeden
bunu düzeltmek ölçülebilir bir fark yaratmaz. **Sıralama önemli.**

---

### 4.7 🟢 Doğru yapılmış olanlar

| Karar | Ölçüm | Neden korunmalı |
|---|---|---|
| **`JourneyView` `dynamic()` ile ayrı chunk** | — | Ağır `motion/react` bileşenleri diğer rotaların paylaşımlı bundle'ını şişirmiyor. Kodda B2.5 gerekçesi yazılı |
| **`journey_arc` payload cache'i** | 🟢 **2,0 ms** | Doğru model — sadece peşin doldurulmuyor (4.5-A) |
| **Kapaklarda `imageUrl` sunucudan hazır** | — | `CoverArt`'a `src` geçiliyor → lazy istek yok, "tak diye" geliyor (migration 0125, Efendim'in isteği) |
| **Kapak sorguları paralel** | 171 ms (7 kat değil) | `Promise.all` kullanılmış |
| **`get_journey_last_played` tazeliği** | 45 ms | Bayat veri göstermemek için bilinçli bedel |
| **Boş durum dürüstlüğü** | — | Yıl verisi yoksa uydurma ekran yok: *"Henüz yeterli dinleme yok"* |
| **Kilit/anket sisteminin kaldırılması** (FAZ D) | — | Ürün basitleştirmesi = sorgu silinmesi |

---

### 4.8 Bölüm 4 özeti — Journey faturası

| # | Bulgu | Şiddet | Ölçüm | Kazanç | Zorluk |
|---|---|---|---|---|---|
| 4.3-A | `get_journey_years` tüm geçmişi 7 kez tarıyor | 🔴 | **3303 ms** (max 5674) | → ~5 ms | Orta ⭐ |
| 4.4-A | N+1: yıl başına kapak sorgusu | 🟠 | 171 ms + ölçeklenmiyor | → ~30 ms | Düşük (4.3-A ile birlikte) |
| 4.5-A | İlk ziyarette arc üretimi kullanıcıyı bekletiyor | 🟠 | **948 ms** (max 1933) | → 2 ms | **Düşük** ⭐ |
| 4.6-A | "Bugün" kartı seri bekliyor | 🟡 | 45 ms | → ~0 | Çok düşük |

**Sayfanın açılışı bugün ~3,5 s** (ilk ziyarette ~4,5 s). 4.3-A + 4.4-A + 4.5-A
düzeltilirse **~250 ms**.

**Journey'nin özel durumu:** Bu, Rosso'nun **imza ürünü** — hafızadaki not bunu
"EN ÖNEMLİ" olarak işaretliyor (*"Journey = Pattern Recognition, geçmişi değiştirmez,
bakış açısını olgunlaştırır"*). Ve şu an projenin en yavaş sayfası, en kritik
anında (ilk ziyaret) en yavaş hâlinde.

*Ürün değeri ile teknik durum arasındaki bu uçurum, öncelik sıralamasında
belirleyici olmalı.*

---

## Bölüm 5 — `/gecmis` · `/mood` · `/mood/[key]`

### 5.0 Alegori: Beş kez matbaayı çalıştırmak

Bu bölümde belgenin **en kötü tek bulgusu** var, ve Journey'deki N+1 deseninin
daha ağır bir versiyonu.

Journey'de kurye yedi kez arşive gidiyordu ama her gidiş 171 ms sürüyordu — tahammül
edilebilir. `/mood` sayfasında ise kurye **beş kez** gidiyor ve her gidiş **1533 ms**
sürüyor. Ve bu beş gidişin tek amacı: ekranda beş kartın üzerinde **"kaç şarkı"**
yazan sayıyı göstermek.

*Alegori:* Beş dergi kapağında "bu sayıda 30 makale var" yazısını basmak için,
matbaayı beş kez çalıştırıp beş derginin tamamını baştan diziyorsunuz — sonra her
birinin sadece makale sayısını sayıp dergileri çöpe atıyorsunuz.

---

### 5.1 `/mood` (Anlar ızgarası)

**Dosya:** [src/app/(dashboard)/mood/page.tsx](src/app/(dashboard)/mood/page.tsx)
**Faz kilidi:** `canSeeMood` (Faz 3+)

**Sayfa açılışında ne oluyor:**

```
requireAuth() + phaseGuard()      → cache()'li ✅

MOODS.map(async (m) => {           ← 5 MOOD, her biri için:
  getMoodPlaylist(user, m.key, 30)   → mood_playlist RPC  🔴 1533 ms
})
Promise.all(...)                   ← paralel, ama 5 ağır sorgu birlikte
```

**Ekranda ne gösteriliyor:** Beş kart — `MOODS` listesindeki 5 an
(Gecenin Üçü, Gece Sürüşü, Gündüz Yakıtı, Sabah, Odak). Her kartta:
başlık, açıklama, üretilmiş SVG kapak, ve **şarkı sayısı**.

**Ölçüm:**

| Bölüm | Fonksiyon | Ortalama | En kötü | Günlük |
|---|---|---|---|---|
| Beş mood kartı (şarkı sayısı) | `mood_playlist` × **5** | 🔴 **1533 ms** | **3638 ms** | 3 |

**Sayfanın açılışı: ~1533 ms** (paralel oldukları için 5 kat değil) — ama bu, beş
ağır sorgunun aynı anda veritabanına yüklenmesi demek; en kötü durumda 3638 ms.

---

**🔴 Bulgu 5.1-A — 30 şarkılık playlist üretiliyor, sadece uzunluğu kullanılıyor**

Koda bakınca israf çıplak görünüyor:

```
const tracks = await getMoodPlaylist(user.id, m.key, 30)   ← 30 şarkı üret (1533 ms)
const data: PlaylistCardData = {
  ...
  track_count: tracks.length,                              ← YALNIZ uzunluk kullanılıyor
}
```

`mood_playlist` RPC'si o an'a uygun 30 şarkıyı **seçiyor, sıralıyor, döndürüyor** —
kullanıcının dinleme geçmişini saat/enerji/tür süzgeçlerinden geçirerek. Sayfa bu
30 şarkının **hiçbirini göstermiyor**, sadece `.length` okuyor.

Ve `.length` neredeyse her zaman **30** (limit değeri) — yani ekranda gösterilen
sayı bile bilgi taşımıyor, çoğu kartta aynı.

**Ölçülen mevcut durum — üç çağrı yeri, üç farklı limit:**

| Çağrı yeri | Limit | Sonucu kullanıyor mu? |
|---|---|---|
| `/mood` liste kartları | **30** | ❌ yalnız `.length` |
| `/mood/[key]` detay sayfası | **40** | ✅ tamamı gösteriliyor |
| `/api/mood/create-playlist` | **40** | ✅ tamamı Spotify'a yazılıyor |

Yani liste sayfası 30 şarkı üretip sayıyor, detay sayfası 40 gösteriyor. Kartta
yazan sayı, tıklayınca görülecek sayıyla **zaten tutarsız.**

---

#### ✅ KARAR — Efendim, 2026-07-30

> **"Şarkı sayısı sabit 50 olmalı zaten. Sabit olsun, her şeyi hesaplamaya
> gerek yok."**

**Uygulama:**

1. `/mood` liste sayfasında `getMoodPlaylist` çağrısı **tamamen kaldırılır** —
   `track_count: 50` sabit yazılır. Beş ağır sorgu siliniyor.
2. `getMoodPlaylist`'in varsayılan limiti **50** olur; `/mood/[key]` ve
   `create-playlist` de 50 kullanır — kartta yazan sayı ile sayfada görünen
   şarkı sayısı **tutarlı** hâle gelir (bugün 30 vs 40 tutarsızlığı var).

**Kazanç:** `/mood` sayfası **1533 ms → ~0 ms.** Sayfada faz kilidi dışında
veritabanı sorgusu kalmıyor.

**Neden bu doğru karar:** Sayı zaten bilgi taşımıyordu — limit değerini
gösteriyordu, kullanıcının verisini değil. Sabitlemek yalnız hızlandırmıyor,
ekrandaki **yanlış bilgiyi de düzeltiyor.**

*Bu, Bulgu 3.1-B'de gördüğümüz örüntünün aynısı: `JourneyCard`'ın kilit sistemi
kaldırılınca sorgusu da silinmişti. **En hızlı sorgu, atılmayan sorgudur.***

⚠ **Uygulanırken dikkat:** `/mood/[key]` ve `create-playlist` limiti 40 → 50'ye
çıkarken `mood_playlist` RPC'sinin 50 satır döndürebildiği doğrulanmalı. Az
veriye sahip kullanıcıda 50'den az dönebilir — kart yine "50" der, sayfa daha az
gösterir. Bu, kabul edilebilir bir tutarsızlık mı, yoksa kart "en fazla 50" mi
demeli? Uygulama turunda Efendim'e sorulacak küçük bir ayrıntı.

**Durum:** ✅ **UYGULANDI** — `/mood` liste sayfasında `getMoodPlaylist` çağrısı
kaldırıldı; `track_count: null` (sayı yerine mood tagline'ı gösteriliyor).
Sayfa DB'ye hiç sorgu atmıyor. (2026-08-02 taramasında doğrulandı.)

---

### 5.2 `/gecmis` (Dinleme Geçmişi)

**Dosya:** [src/app/(dashboard)/gecmis/page.tsx](src/app/(dashboard)/gecmis/page.tsx)
**Faz kilidi:** `canSeeHistory` (Faz 3+)
**İlham:** stats.fm "Top" ekranı (kodda yazılı, Efendim 2026-07-26)

**Sayfa açılışında ne oluyor:**

```
requireAuth() + phaseGuard()      → cache()'li ✅
searchParams → tab, period, sort, from, to

Promise.all([                      ← ÜÇ SLOT, ama YALNIZ BİRİ çalışıyor ✅
  tab === 'tracks'  ? getHistoryTopTracks(...)  : Promise.resolve([])
  tab === 'artists' ? getHistoryTopArtists(...) : Promise.resolve([])
  tab === 'albums'  ? getHistoryTopAlbums(...)  : Promise.resolve([])
])
```

**🟢 Bu desen doğru ve kodda gerekçesi yazılı:**

> Yalnız aktif sekmenin verisini çek — üç sekmeyi birden çekmek gereksiz sorgu.
> Sekme değişince URL değişir, sunucu yeni sekmeyi getirir.

Yani sayfa **tek sorgu** atıyor, üç değil. Doğru karar.

**Ölçüm:**

| Bölüm | Fonksiyon | Ortalama | **En kötü** | Limit |
|---|---|---|---|---|
| Şarkılar sekmesi | `history_top_tracks` | 🔴 **3205 ms** | 🔴 **7916 ms** | 100 |
| Sanatçılar sekmesi | `history_top_artists` | 🟠 **249 ms** | 1512 ms | 100 |
| Albümler sekmesi | `history_top_albums` | ölçülemedi\* | — | 100 |

\* *Çağrı sayısı `pg_stat_statements` eşiğinin altında — sekme az kullanılıyor.*

**Sayfanın açılışı: ~3205 ms** (varsayılan sekme `tracks`), en kötü **7916 ms.**

---

**🔴 Bulgu 5.2-A — `history_top_tracks`: en kötü tek ölçüm (7916 ms)**

**3205 ms ortalama, 7916 ms en kötü.** Belgedeki en yüksek ikinci tek süre
(birincisi `get_playlist_recommendations`, 7933 ms — §6.2-A). Sekiz saniye:
kullanıcı sekmeyi kapatır.

**Neden bu kadar ağır — ⚠ ilk turda YANLIŞ teşhis edilmişti, düzeltiliyor:**

Belgenin ilk turunda suçlu olarak **"limit 100"** gösterilmiş ve çözüm olarak
"100 → 25 + sayfalama, ~4× kazanç" önerilmişti. **Bu yanlıştı.**

**Neden yanlış:** Top-N toplama sorgusunda `LIMIT` **en sonda** uygulanır. 124 bin
satırın taranması, gruplanması ve sıralanması limitten **bağımsız** yapılır; limit
yalnız sıralanmış sonucun kuyruğunu kırpar. 100'den 25'e inmek ölçülebilir bir
fark yaratmaz.

**Belgenin kendi içinde kanıtı var** (§1.2): `recap_top_tracks` **aynı limit** (5)
ile ay penceresinde **308 ms**, tüm zamanlar penceresinde **1568 ms** — 5 kat fark.
Maliyeti belirleyen **tarih penceresi**, limit değil.

**Gerçek suçlular:**

1. **Pencere genişliği.** Varsayılan dönem `month` ama kullanıcı `alltime`
   seçebiliyor → 124 bin satır taranıyor.
2. **[Hastalık-T]** — `tracks` JOIN'i (bkz. Bulgu 1.4-A).

*Alegori:* Kütüphaneden "en çok okuduğum kitapları" istiyorsunuz. Kütüphaneci
124 bin okuma fişini ve 29 bin kitaplık kataloğu masaya yayıp elle eşleştiriyor —
sonra size **100 tane mi 25 tane mi** okuyacağı, o işin süresini değiştirmiyor.

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. [Hastalık-T] düzeltmesi** | `tracks` JOIN'ini indeksli hâle getir (Bulgu 1.4-A) | 9× (ölçüldü) | Düşük–Orta ⭐ |
| **B. Paketleme** | Sabit pencereler (ay/yıl/tümü) paketlenir | ~5 ms | ⚠ Sınırlı — bkz. aşağıdaki not |
| ~~C. Limit'i düşür~~ | ~~100 → 25~~ | **~0 (yanlış teşhis)** | ❌ Ürün gerilemesi: stats.fm ilhamı 100 satırlık liste üzerine kurulu |

**Önerim: A.** Bu sayfa [Hastalık-T]'nin en çok zarar verdiği yerlerden biri.

⚠ **`/gecmis` paketlemeyle TAM çözülemez — dürüst olmak gerekirse:**
Sayfa dört boyutlu: sekme (3) × dönem (3) × sıralama (2) × **özel tarih aralığı**.
Sabit dönemler paketlenebilir (18 kombinasyon), ama özel tarih aralığının
kombinasyon uzayı **sonsuz.** Yani `/gecmis`, 🔴 sayfalar arasında paket
mimarisinin **çözmediği tek sayfa.**

**Gerçekçi hedef:** [Hastalık-T] düzeltmesiyle 3205 ÷ 9 ≈ **~350 ms** (5 ms değil).
§11.8'in "50–250 ms" vaadi bu sayfayı **kapsamıyor.**

---

**🟡 Bulgu 5.2-B — Sekme/filtre değişimi tam sayfa yeniden çiziyor**

`/gecmis` sayfasının dört boyutu var: sekme (3) × dönem (3) × sıralama (2) ×
özel tarih aralığı. Her değişim URL'yi değiştiriyor → sunucu sayfayı baştan çiziyor
→ sorgu yeniden çalışıyor.

Bu, Bulgu 1.8-A'nın (dashboard dönem seçici) aynısı — **ama burada daha
savunulabilir**, çünkü:

- Sayfa **tek** sorgu atıyor (dashboard 13 atıyordu)
- Filtre değişince o sorgunun sonucu **gerçekten** değişiyor (dashboard'da 8 sorgu
  boşa gidiyordu)

**Yani buradaki maliyet meşru.** Tek sorun, o tek sorgunun 3205 ms olması —
yani 5.2-A düzeltilirse bu bulgu da kendiliğinden kapanır.

---

### 5.3 `/mood/[key]` (Tek an detayı)

Bu sayfa `getMoodPlaylist(user, key, 40)`'ı **bir kez** çağırıyor ve **40 şarkının
tamamını gösteriyor** — yani sorgunun ürettiği şeyin hepsi kullanılıyor.
(Efendim'in kararıyla bu **50** olacak; bkz. §5.1-A.)

**Ölçüm:** `mood_playlist` → 🔴 **1533 ms** (aynı RPC).

**🟢 Değerlendirme: Burada israf yok.** Sorgu ağır ama ürettiği veri tam olarak
kullanılıyor. Bu, `/mood` listesindeki durumun tam tersi.

**İyileştirme yolu:** Sorgunun kendisi ağır. `mood_playlist` içeriği bu turda
incelenmedi (öncelik listesinde alt sıralarda), ama 1533 ms'lik bir RPC muhtemelen
aynı hastalıkları taşıyor: `tracks` JOIN'i + tüm geçmiş taraması.

⚠ **Kayda geçiyorum:** `mood_playlist`'in `EXPLAIN ANALYZE` ile içi açılmadı.
Kapanış bölümünde "ölçülmesi gerekenler" listesine giriyor.

---

### 5.4 Bölüm 5 özeti

| # | Bulgu | Şiddet | Ölçüm | Kazanç | Zorluk | Durum |
|---|---|---|---|---|---|---|
| 5.2-A | `history_top_tracks` limit 100 + [Hastalık-T] | 🔴 | **3205 ms** (max **7916**) | 9× | Orta (genel T düzeltmesi) | ⬜ |
| 5.1-A | `/mood`: 5 ağır sorgu, yalnız `.length` kullanılıyor | 🔴 | **1533 ms** × 5 | → **0 ms** | **Çok düşük** ⭐ | ✅ **karar alındı** |
| 5.2-B | Filtre değişimi sayfa yeniliyor | 🟡 | 3205 ms | 5.2-A ile kapanır | — | — |

**Sayfa süreleri:** `/gecmis` → **~3205 ms** 🔴 · `/mood` → **~1533 ms** 🔴
(karar sonrası **~0 ms**) · `/mood/[key]` → **~1533 ms** 🔴

**⭐ Bulgu 5.1-A, belgenin en yüksek kazanç/emek oranına sahip bulgusu ve
ilk çözülen bulgusu:** Efendim'in tek bir ürün kararıyla (şarkı sayısı sabit 50)
beş ağır sorgu **tamamen siliniyor.** Hiçbir SQL yazılmıyor, hiçbir indeks
eklenmiyor, hiçbir cron kurulmuyor — ve ekrandaki yanlış bilgi de düzeliyor.

---

## Bölüm 6 — `/playlists` · `/playlists/[id]`

### 6.0 Alegori: Hızlı vitrin, yavaş kasa

Bu bölümde iki sayfa var ve **zıt karakterde**:

`/playlists` (liste) projedeki **en temiz sayfa** — dört hafif tablo okuması, hiç
ağır hesap yok. Vitrin gibi: raflar hazır, bakıyorsunuz, geçiyorsunuz.

`/playlists/[id]` (detay) ise **en yavaş sayfa** olabilir — içinde 6697 ms'ye kadar
çıkan bir öneri motoru var. Ve daha kötüsü: sayfa **üç aşamada sırayla** ilerliyor,
yani sorgular birbirini bekliyor.

*Alegori:* Vitrinde her şey hazır. Kasaya gelince kasiyer önce depoya gidiyor
(playlist + şarkılar), dönüyor; sonra arşive gidiyor (senkron kuralı), dönüyor;
sonra "size ne önerebilirim?" diye düşünmeye başlıyor — ve o düşünme 6 saniye
sürüyor.

---

### 6.1 `/playlists` (liste sayfası)

**Dosya:** [src/app/(dashboard)/playlists/page.tsx](src/app/(dashboard)/playlists/page.tsx)
**Faz kilidi:** `canSeePlaylists` (Faz 2+) — nav'da gizlenir, sayfa guard'ı yok

**Sayfa açılışında ne oluyor:**

```
requireAuth()                     → cache()'li ✅
triggerUserRefresh('playlists')   → fire-and-forget ⚠️ (bkz. 1.9-A)

Promise.all([                     ← DÖRT HAFİF SORGU, PARALEL ✅
  ① playlists                       → 141 satırlık tablo, indeksli
  ② platform_connections            → küçük tablo
  ③ auto_playlist_rules             → limit 1
  ④ sync_rules COUNT                → sayaç
])
```

**Ölçüm:**

| # | Bölüm (ekranda) | Kaynak | Ölçüm |
|---|---|---|---|
| ① | Playlist ızgarası + hero sayıları | `playlists` tablosu | 🟢 ~5 ms |
| ② | Bağlı platformlar | `platform_connections` | 🟢 ~3 ms |
| ③ | "Araçlar" → otomasyon durumu | `auto_playlist_rules` | 🟢 ~3 ms |
| ④ | "Araçlar" → aktif senkron sayısı | `sync_rules` COUNT | 🟢 ~3 ms |

**Sayfanın açılışı: ~5 ms.** 🟢

**🟢 Değerlendirme: Bu sayfa doğru yapılmış ve örnek alınmalı.**

Dikkat çeken nokta: hero'daki üç sayı (playlist sayısı, platform sayısı, toplam
şarkı) **veritabanında hesaplanmıyor** — ① sorgusunun sonucundan JavaScript'te
türetiliyor:

```
const totalTracks = list.reduce((sum, p) => sum + (p.track_count ?? 0), 0)
const platformCount = new Set(list.map((p) => p.platform)).size
```

141 satır üzerinde bu hesap **mikrosaniyeler** sürüyor. Aynı üç sayı için üç ayrı
`COUNT` sorgusu atılabilirdi — atılmamış. Doğru karar.

*Alegori:* Rafları görmek için zaten oraya gittiniz; kaç raf olduğunu saymak için
ikinci bir tur atmıyorsunuz, bakarken sayıyorsunuz.

⚠ **Ölçek notu:** `track_count` playlist tablosunda **hazır kolon** olarak duruyor
(sayaç değil, yazılmış değer). Bu yüzden 141 playlist'te de 10.000 playlist'te de
maliyet aynı kalır. Doğru şema kararı.

---

### 6.2 `/playlists/[id]` (detay sayfası)

**Dosya:** [src/app/(dashboard)/playlists/[id]/page.tsx](src/app/(dashboard)/playlists/[id]/page.tsx)

**Sayfa açılışında ne oluyor — üç seri aşama:**

```
isUuid(id) kontrolü               → DB'ye gitmeden 404 ✅ (P4 güvenlik)
requireAuth()                     → cache()'li ✅

AŞAMA 1  playlists + playlist_tracks + tracks (iç içe JOIN)   → 🟡 ~50 ms
           ↓ BEKLİYOR
AŞAMA 2  sync_rules okuma                                     → 🟢 ~3 ms
           ↓ BEKLİYOR
AŞAMA 3  getRecommendationMode()  → getPhaseState, cache()'li ✅ ücretsiz
           ↓ BEKLİYOR
AŞAMA 4  Promise.all([
           platform_connections                               → 🟢 ~3 ms
           getPlaylistRecommendations()                       → 🔴 2310–6697 ms
         ])
```

**Ölçüm — öneri motorunun üç varyantı:**

`pg_stat_statements`'ta `get_playlist_recommendations` **üç ayrı satırda** görünüyor
(farklı imza/parametre kombinasyonları — `p_mode` eklendiğinde imza değişti):

| Varyant | Ortalama | **En kötü** | Çağrı |
|---|---|---|---|
| 1 | 🔴 **2310 ms** | 6282 ms | 36 |
| 2 | 🔴 **6697 ms** | **7933 ms** | 21 |
| 3 | 🔴 **5583 ms** | 7550 ms | 19 |

**Ağırlıklı ortalama ≈ 4400 ms.** En kötü **7933 ms** — belgede ölçülen
**en yüksek tek süre** (`history_top_tracks`'in 7916 ms'sini geçiyor).

**Sayfanın açılışı: ~50 + 3 + 4400 ≈ 4450 ms**, en kötü **~8 saniye.**

---

**🔴 Bulgu 6.2-A — Öneri motoru: 5 satır için 4400 ms**

**Ne istiyor:** Playlist'in altındaki "Bunlar da buraya ait" bölümü — **5 şarkı
önerisi.**

**Ne yapıyor** ([recommendations.ts](src/lib/playlists/recommendations.ts) —
kodda ayrıntılı yazılı):

```
Skor = (IDF ağırlıklı tür yakınlığı) × ln(1 + çalma sayısı), sanatçı başına 1
```

Motor iki (Faz 2'de üç) öncelik katmanı hesaplıyor:
1. Kullanıcının **kendi dinleme geçmişinden** playlist DNA'sına uyanlar (`loved`)
2. Playlist'in top sanatçılarının **hiç dinlenmemiş** şarkıları (`artist_discovery`)
3. Faz 2'de: **global katalogdan** tür/dil yakınlığı (`catalog`)

Yani her sayfa açılışında: 124 bin dinleme kaydı + 31 bin şarkılık katalog + tür
IDF ağırlıkları hesaplanıyor, skorlanıyor, sıralanıyor — **5 satır** çıkarmak için.

*Alegori:* Kitapçıya girip bir rafa bakıyorsunuz. Görevli "size ne önerebilirim?"
diye düşünmeye başlıyor: mağazadaki 31 bin kitabı, sizin okuduğunuz 124 bin sayfayı,
her türün ne kadar yaygın olduğunu hesaplıyor, puanlıyor, sıralıyor — altı saniye
sonra beş kitap adı söylüyor. Her rafa baktığınızda baştan.

**Ve bu bölüm sayfanın en altında** — kullanıcı şarkı listesini okurken zaten
görmüyor.

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. `<Suspense>`'e al** | Sayfa hemen açılır, öneriler sonra akar | 4450 → **~55 ms** hissedilen | **Çok düşük** ⭐⭐ Desen projede zaten var (`InsightsRow`, `LoyalArtistsSection`) |
| **B. Önbelleğe al** | Playlist başına öneri günde bir hesaplanır | ~5 ms | Orta — playlist değişince bayatlar |
| **C. Motoru optimize et** | [Hastalık-T] + tarih penceresi | belki 2–3× | Yüksek — karmaşık skorlama mantığı |
| **D. İstemciden çek** | Sayfa açılır, bölüm görününce istek atar | en iyi hissedilen | Orta |

**Önerim: A, ve bu belgenin en kolay büyük kazancı.**

Neden: Bölüm sayfanın **en altında**, kullanıcı ona ulaşana kadar saniyeler geçiyor.
`<Suspense>` ile sarıldığında sayfa **~55 ms**'de açılır, öneriler arkadan gelir.
Motorun kendisine **hiç dokunmadan** kullanıcı deneyimi 80 kat düzelir.

Ve desen projede **zaten üç yerde kullanılıyor**: `InsightsRow` (dashboard),
`LoyalArtistsSection` (taste), her ikisi de kodda B2.4 gerekçesiyle yazılmış.
Aynı çözüm buraya uygulanmamış.

⚠ **Not:** A hissedilen hızı düzeltir, veritabanı yükünü düzeltmez. Motor yine
4400 ms çalışır ve diğer kullanıcıların sorgularıyla yarışır. Uzun vadede B veya
C gerekli — ama A **bugün, tek satırla** yapılabilir.

---

**🟠 Bulgu 6.2-B — Üç aşama sırayla bekliyor**

Sayfa dört aşamada ilerliyor ve ilk üçü **birbirini bekliyor**:

```
AŞAMA 1 (playlist + şarkılar)  →  AŞAMA 2 (sync_rules)  →  AŞAMA 3 (mode)  →  AŞAMA 4
```

**Ama bağımlılıklar gerçek mi?**

| Aşama | Neye bağımlı? | Gerçekten bağımlı mı? |
|---|---|---|
| 1 · playlist + şarkılar | `id` (URL'den) | — |
| 2 · `sync_rules` | `id` (URL'den) | ❌ **Hayır** — 1'i beklemesi gerekmiyor |
| 3 · `getRecommendationMode` | `user.id` | ❌ **Hayır** — ayrıca `cache()`'li, ücretsiz |
| 4 · bağlantılar + öneriler | `mode` (3'ten) | ✅ yalnız öneri için |

**İkisi boşuna bekliyor.** `sync_rules` sorgusu `id`'yi URL'den alıyor, playlist
verisine ihtiyacı yok — AŞAMA 1 ile paralel gidebilir.

*Alegori:* Kasiyer depoya gidiyor, dönüyor, sonra arşive gidiyor. İkisi farklı
odalar; iki görevli aynı anda gönderilebilirdi.

**Kazanç:** Bir ağ turu (~30–80 ms). 4400 ms'nin gölgesinde küçük, ama 6.2-A
(Suspense) uygulandıktan sonra sayfa ~55 ms olacağı için **o zaman oransal olarak
büyük** hâle gelir: 55 ms → ~25 ms.

**Sıralama önemli:** Önce 6.2-A, sonra bu.

---

**🟡 Bulgu 6.2-C — Şarkı listesi iç içe JOIN ile geliyor**

AŞAMA 1'deki sorgu üç tabloyu tek istekte çekiyor:

```
playlists
  → playlist_tracks (position)
      → tracks (id, title, artists, isrc, duration_ms, album, spotify_id)
```

**Ölçüm:** `playlist_tracks` tablosunda **2.165.348 indeks taraması** var (seq scan
yalnız 78) — yani bu JOIN **indeksli çalışıyor.** 🟢

**Değerlendirme: sorun yok.** Playlist başına ~40 şarkı, `playlist_tracks` 5.789
satır. PostgREST'in iç içe select'i burada doğru araç — üç ayrı sorgu atıp
JavaScript'te birleştirmekten hızlı.

⚠ **Tek dikkat noktası:** Bu sorgu **1000 satır tavanına** yakalanabilir
(`kural-veritabani-islemleri.md` §2 — Supabase REST ~1000 satırda sessizce kırpar). 1000+ şarkılı bir
playlist'te şarkılar sessizce eksik görünür. Bugün en büyük playlist bunun çok
altında, ama **ölçülmedi.** Kapanış bölümünde "ölçülmesi gerekenler"e giriyor.

---

### 6.3 Bölüm 6 özeti

| # | Bulgu | Şiddet | Ölçüm | Kazanç | Zorluk |
|---|---|---|---|---|---|
| 6.2-A | Öneri motoru sayfayı bloklıyor (5 satır için 4400 ms) | 🔴 | **4400 ms** (max **7933**) | → ~55 ms hissedilen | **Çok düşük** ⭐⭐ |
| 6.2-B | Üç aşama boşuna sırayla bekliyor | 🟠 | ~50 ms | → ~0 | Çok düşük |
| 6.2-C | 1000 satır tavanı riski (ölçülmedi) | 🔍 | — | — | ölçüm gerekli |

**Sayfa süreleri:** `/playlists` → **~5 ms** 🟢 · `/playlists/[id]` → **~4450 ms** 🔴
(en kötü ~8 s)

**⭐⭐ Bulgu 6.2-A, belgenin en kolay büyük kazancı:** Tek bir `<Suspense>` sarmalı
ile sayfa 4450 ms'den ~55 ms'ye iner. Sorgu mantığına dokunulmuyor, indeks
eklenmiyor, cron kurulmuyor. Ve desen projede zaten iki yerde çalışıyor — sadece
buraya uygulanmamış.

---

## Bölüm 7 — Sosyal katman: `/discover` · `/messages` · `/u/[username]` · `/profile`

### 7.0 Alegori: Doğru kurulmuş kat

Bu bölüm kısa olacak — çünkü **sosyal katman temiz.** Ölçülen en yavaş sorgu
**101 ms.** Dashboard'un 4684 ms'si, Journey'nin 3303 ms'si yanında bu katman
başka bir projeden gelmiş gibi duruyor.

Ve sebebi öğreticidir: sosyal katmanın verisi **doğası gereği küçük.**
`social_profiles` 34 satır, `follows` 10, `messages` 5, `conversations` 6. Ağır
hesap yapacak veri yok. Ama daha önemlisi — **ağır hesaplar zaten arka plana
alınmış** (`match_batch` cron'u, günde bir koşuyor).

*Alegori:* Bu kat, mimarın planı doğru uyguladığı kat. Ağır makineler bodruma
konmuş, kattaki odalar hafif.

---

### 7.1 🟢 Realtime WAL şüphesi kapandı — meşru kullanım

Bölüm 0'da 🔍 şüpheli olarak kaydettiğim bulguyu doğruladım.

**Şüphe:** `SELECT wal->>...` sorgusu günde **1012 kez**, ortalama **6,65 ms** —
altyapı sorgularının en pahalısı. Realtime kullanılmıyorsa boşa yanan motor.

**Ölçüm — kodda iki kullanım yeri bulundu:**

| Yer | Ne dinliyor | Tazelik sınıfı |
|---|---|---|
| [chat-client.tsx:53](src/app/(dashboard)/messages/[id]/chat-client.tsx#L53) | `messages` tablosu — sohbete gelen yeni mesaj | **A · Canlı** ✅ |
| [use-export-progress.ts:62](src/lib/export/use-export-progress.ts#L62) | `export_jobs` — KVKK dışa aktarma ilerlemesi | **A · Canlı** ✅ |

**Değerlendirme: ikisi de gerçekten A sınıfı.** Mesajın anlık gelmesi ürünün
gereği; export ilerleme çubuğunun canlı olması kullanıcıya "çalışıyor" demenin
tek yolu. Her ikisinde de `removeChannel` ile temizlik yapılmış (bellek sızıntısı
yok).

**Bulgu 0.1-B kapatıldı: meşru maliyet, dokunulmayacak.**

*Bu, tazelik çerçevesinin ters yönde de işe yaradığının kanıtı: her şeyi cron'a
almak değil, **doğru şeyi canlı bırakmak.***

---

### 7.2 `/discover` (Keşif)

**Dosya:** [src/app/(dashboard)/discover/page.tsx](src/app/(dashboard)/discover/page.tsx)

**Sayfa açılışında ne oluyor:**

```
requireAuth()                     → cache()'li ✅

Promise.all([                     ← ÜÇ SORGU, PARALEL ✅
  ① getMatchSlots()                 → get_match_slots RPC
  ② getSuggestions()                → get_suggestions RPC
  ③ getMatchFilters()               → user_match_filters RPC
])
```

**Ölçüm:**

| # | Bölüm (ekranda) | Fonksiyon | Ortalama | En kötü | Sınıf |
|---|---|---|---|---|---|
| ① | Günlük 5 eşleşme slotu | `get_match_slots` | 🟢 **23,7 ms** (varyantlar: 70,1 / 21,9) | 363 ms | **B · Günlük** ✅ |
| ② | Öneri havuzu | `get_suggestions` | 🟢 **101,5 ms** | 258 ms | **B · Günlük** |
| ③ | Filtre tercihleri | `user_match_filters` | 🟢 **1,1 ms** | 11 ms | **A · Canlı** ✅ |

**Sayfanın açılışı: ~101 ms.** 🟢

**🟢 Bulgu 7.2-A — Eşleşme motoru doğru sınıfta**

`get_match_slots` **23,7 ms** — çünkü ağır iş burada yapılmıyor. `match_batch`
cron'u (16 koşum, en son bu sabah 04:32) eşleşmeleri **önceden hesaplayıp**
`match_daily_slots` tablosuna yazıyor (1.586 satır). Sayfa yalnız okuyor.

**Bu, tam olarak Efendim'in tarif ettiği model** ve projede **çalışan hâliyle**
duruyor:

```
cron (günlük) → hesapla → tabloya yaz → UI okur (23 ms)
```

Dashboard/Taste/Journey'nin ihtiyacı olan şey bu — ve sosyal katmanda zaten var.

⚠ **Tek gözlem:** `get_suggestions` 101,5 ms ile bu katmanın en yavaşı ve
"öneri havuzu" da aslında **B sınıfı** (günlük yeterli — öneriler saatte bir
değişmek zorunda değil). Bugün 101 ms sorun değil, ama kullanıcı sayısı arttıkça
bu sorgu büyür (havuz = tüm kullanıcılar). Ölçek geldiğinde `match_batch`
cron'una eklenmeli.

---

### 7.3 🟢 Bulgu 7.3-A — Toplu imzalı URL: Bölüm 0'daki hatanın doğru hâli

[discover.ts](src/lib/social/discover.ts)'te dikkat çeken bir fonksiyon var:

```
const { data } = await supabase.storage
  .from(PHOTO_BUCKET)
  .createSignedUrls(unique, SIGNED_URL_TTL)     ← ÇOĞUL: createSignedUrls
```

Beş eşleşme slotundaki beş kullanıcının fotoğrafı için **tek bir Storage
çağrısı** yapılıyor. Ayrıca `new Set(...)` ile tekrarlanan path'ler ayıklanıyor —
aynı fotoğraf iki kez imzalanmıyor.

**Bunu özellikle kayda geçiriyorum çünkü Bulgu 0.2-C'nin tam tersi:**

| Yer | Ne yapıyor | Sonuç |
|---|---|---|
| **Sosyal katman** (burası) | `createSignedUrls` — **toplu**, tekilleştirilmiş | 🟢 1 Storage turu |
| **Dashboard layout** ([my-avatar.ts](src/lib/social/my-avatar.ts)) | `createSignedUrl` — **tekil**, her sayfa gezişinde | 🟡 her gezişte 1 tur |

Yani doğru desen projede **zaten yazılmış** — sadece layout'taki avatar ona
geçmemiş. Bulgu 0.2-C'nin çözümü burada duruyor.

---

### 7.4 `/messages` · `/messages/[id]` · `/u/[username]` · `/profile`

**Ölçüm — bu sayfaların dokunduğu tablolar:**

| Tablo | Satır | İndeks taraması | Seq scan | Değerlendirme |
|---|---|---|---|---|
| `social_profiles` | 34 | 5.480 | 1.772 | 🟢 küçük tablo |
| `conversations` | 6 | 1.454 | 7 | 🟢 indeksli |
| `messages` | 5 | 874 | **1.283** | 🟡 seq scan çoğunlukta |
| `follows` | 10 | 1.661 | 7 | 🟢 indeksli |
| `match_requests` | 4 | 7.480 | 7 | 🟢 indeksli |
| `profile_photos` | 68 | 1.487 | 229 | 🟢 küçük |

**`/messages` ve `/messages/[id]`: 🟢 < 50 ms** (tablolar 4–68 satır arasında).

---

**🔴 Bulgu 7.4-B — DÜZELTME: `/profile` ve `/u/[username]` temiz DEĞİL**

⚠ **Bu bölümü ilk yazdığımda "sosyal katman temiz" dedim. Yarısı yanlıştı.**
`/messages` ve `/discover` gerçekten temiz, ama profil sayfaları değil — çünkü
onlar sosyal tabloları değil, **dinleme analitiğini** okuyor.

`/u/[username]` ve `/profile` → `getProfileData()`
([queries.ts:420](src/lib/profile/queries.ts#L420)) → **sekiz paralel sorgu:**

| Sorgu | Ne gösteriyor | Ortalama | En kötü | Sınıf |
|---|---|---|---|---|
| `getListeningStats` → `user_listening_stats` | Mini istatistik şeridi | 🟠 **947 ms** | **7166 ms** | **B · Günlük** |
| `getLongestStreak` → `user_streaks` | En uzun dinleme serisi | 🟠 **1080 ms** | **7579 ms** | **C · Dönemsel** |
| `getGenreSpectrum` → `user_genre_primary_counts` | Tür haritası | 🔴 **1814 ms** | **6110 ms** | **B · Günlük** |
| `getHourlyBuckets` / `getPeakListeningHour` → `user_hourly_play_counts` | Saatlik desen + zirve saat | 🟠 **972 ms** | **7431 ms** | **B · Günlük** |
| `getTopFavorites` · `getLastPlayedTrack` · `getFeaturedPlaylist` | Favoriler, son şarkı, öne çıkan liste | 🟢 < 50 ms | — | A / B |

**Sayfanın açılışı: ~1814 ms** (en yavaş paralel sorgu), en kötü **~7,6 saniye.**

**Ve iki sorgu, başka sayfalarda ölçtüklerimizin aynısı:**

- `user_genre_primary_counts` → Bulgu 1.3-A (dashboard tür sayısı). **Aynı RPC**,
  burada farklı imzayla **1814 ms.** Günde toplam **15 + 1 = 16 çağrı.**
- `user_hourly_play_counts` → Bulgu 2.5-A (taste kronotip). **Aynı RPC**, günde
  **7 çağrı**, ortalama **972 ms.**

*Yani aynı iki ağır sorgu üç farklı sayfada tekrar tekrar çalışıyor:
dashboard, taste, profil.* Bu, "komponent paketi" mimarisinin neden doğru cevap
olduğunun en net kanıtı — **bir paket üç sayfayı birden besler.**

**🟢 Not:** `getProfileData` sekiz sorguyu `Promise.all` ile paralel çalıştırıyor,
seri değil. Doğru yapılmış — ama en yavaşı 1814 ms olduğu için sayfa o kadar
bekliyor.

**Çözüm:** `user_stats_pkg` + `user_pattern_pkg` + `user_taste_pkg` paketleri
(bkz. hedef mimari tablosu). Üç paket, üç sayfa birden düzelir.

**🟡 Bulgu 7.4-A — `messages` seq scan çoğunlukta (bugün zararsız, yarın değil)**

`messages` tablosunda **1.283 sequential scan** var, indeks taraması yalnız 874.
Yani sorguların çoğu tabloyu baştan sona okuyor.

**5 satırda bu tamamen zararsız** — Postgres 5 satırlık tabloda indeks
kullanmamayı doğru bulur, tarama daha hızlıdır.

⚠ **Ama bu sorgu her sayfa gezişinde çalışıyor** (Bulgu 0.2-B — layout'taki
okunmamış mesaj sayacı, `COUNT(exact)`). 50.000 mesajda aynı desen her sayfa
gezişinde tam tablo taraması yapar.

**Bugün önlem gerekmiyor, ama kayda geçmeli:** Mesaj sayısı ~10.000'i geçtiğinde
`messages(sender_id, read_at)` üzerinde kısmi indeks (`WHERE read_at IS NULL`)
gerekecek.

**Tazelik sınıfı:** Okunmamış sayacı **A · Canlı** — mesaj gelince rozetin
değişmesi gerekiyor. Yani cron'a alınamaz; **indeksle çözülür.**

---

### 7.5 Bölüm 7 özeti

| # | Bulgu | Şiddet | Ölçüm | Not |
|---|---|---|---|---|
| 7.4-B | `/profile` + `/u/[username]`: 8 sorgu, 3'ü ağır | 🔴 | **1814 ms** (max **7579**) | Aynı RPC'ler dashboard/taste'te de var |
| 0.1-B | Realtime WAL dinleyicisi | ✅ **kapandı** | 6,65 ms × 1012/gün | Meşru — iki A sınıfı kullanım |
| 7.2-A | Eşleşme motoru cron'da | 🟢 **örnek** | 23,7 ms | Efendim'in modelinin çalışan hâli |
| 7.3-A | Toplu imzalı URL | 🟢 **örnek** | 1 tur | Bulgu 0.2-C'nin çözümü burada |
| 7.4-A | `messages` seq scan | 🟡 | bugün ~0 | ~10k mesajda indeks gerekir |

**Sayfa süreleri:** `/discover` → **~101 ms** 🟢 · `/messages` → **< 50 ms** 🟢 ·
`/u/[username]` → **~1814 ms** 🔴 · `/profile` → **~1814 ms** 🔴

**Bu bölümün iki yüzü var — ve ikisi de öğretici:**

**Sosyal veriyi okuyan yüz temiz.** `match_batch` cron'u ağır işi geceye alıyor,
sayfa 23 ms'de okuyor. Realtime yalnız gerçekten canlı olması gereken iki yerde.
İmzalı URL'ler toplu. Bu, Efendim'in tarif ettiği mimarinin **çalışan hâli.**

**Dinleme analitiğini okuyan yüz kirli** — çünkü o veri paketlenmemiş. Profil
sayfası, dashboard ve taste ile **aynı üç ağır RPC'yi** çağırıyor.

*Sonuç: Rosso'da doğru mimari zaten var ve sosyal katmanda kanıtlanmış. Eksik olan,
onu **dinleme analitiğine** uygulamak — Dashboard, Taste, Journey, Profil, Geçmiş,
Mood ve Playlist detayı hepsi aynı paketlerden beslenebilir.*

---

## Bölüm 8 — Detay sayfaları: `/artist/[name]` · `/track/[id]` · `/data`

### 8.0 Alegori: Tek dosyayı çekmek

Detay sayfaları tazelik çerçevesinin **istisnasını** gösteriyor: burada paketleme
her zaman doğru cevap değil.

Sebep basit: Dashboard bir kullanıcının **tüm** verisinin özetini gösteriyor —
onu paketlemek mantıklı, çünkü 33 kullanıcı için 33 paket. Ama `/artist/[name]`
sayfası **bir kullanıcının bir sanatçısını** gösteriyor. Kullanıcının 5.135
sanatçısı var. Hepsini paketlemek 5.135 satır demek — ve kullanıcı bunların
belki 20'sine bakacak.

*Alegori:* Kütüphanenin envanter özetini panoya yazmak mantıklı (bir kere yaz,
herkes okusun). Ama her kitap için ayrı bir özet kartı hazırlamak — 29 bin kart —
kimsenin okumayacağı kartlar üretmek olur. Tek kitabı sorana o an rafa gidilir.

**Kural: paketleme, okuma sayısı yazma sayısından çok fazla olduğunda kazanır.**
Dashboard günde onlarca kez okunur, bir kez yazılır → paketle. Bir sanatçı detayı
ayda bir okunur → o an sor, ama **ucuz** sor.

---

### 8.1 `/artist/[name]` (Sanatçı detayı)

**Dosya:** [src/app/(dashboard)/artist/[name]/page.tsx](src/app/(dashboard)/artist/[name]/page.tsx)

**Sayfa açılışında ne oluyor:**

```
notFound() kontrolü               → isim uzunluğu (MAX_NAME_LENGTH) ✅ güvenlik
requireAuth()                     → cache()'li ✅

Promise.all([                     ← İKİ SORGU, PARALEL ✅
  ① getArtistDetail(user, name)     → get_artist_detail RPC
  ② getArtistTopTracks(user, name)  → limit 10
])
```

**Ölçüm:**

| # | Bölüm (ekranda) | Fonksiyon | Ortalama | En kötü | Sınıf |
|---|---|---|---|---|---|
| ① | İstatistik şeridi (4 kutu) + ilk keşif | `get_artist_detail` | 🟠 **621 ms** | 4000 ms | **B · Günlük** |
| ② | En çok dinlenen 10 şarkı | `getArtistTopTracks` | ölçülemedi\* | — | B |

\* *Çağrı sayısı eşiğin altında.*

**Sayfanın açılışı: ~621 ms** 🟠, en kötü **4 saniye.**

**🟠 Bulgu 8.1-A — 621 ms, dört sayı için**

Ekranda gösterilen: *"1.240 kez dinledin · 82 saat toplam süre · 47 farklı şarkı ·
ilk keşif 3 Mart 2019"*. Dört sayı.

Ve bu dört sayının **hiçbiri hızlı değişmiyor** — ilk keşif tarihi hiç değişmiyor
(C sınıfı), diğer üçü günlük ekleme ile güncellenebilir (B sınıfı).

**Çözüm yolları:**

| Yol | Ne yapar | Kazanç | Risk |
|---|---|---|---|
| **A. [Hastalık-T] düzeltmesi** | `tracks` JOIN'ini indeksli hâle getir | belki 9× | Düşük ⭐ |
| **B. Top-N sanatçı paketi** | En çok dinlenen ~50 sanatçı paketlenir, gerisi canlı | ~5 ms (paketlilerde) | Orta |
| **C. Olduğu gibi bırak** | 621 ms, nadiren açılıyor | 0 | — |

**Önerim: A.** Sanatçı sayısı (5.135) paketlemeyi zorlaştırıyor, ama sorgunun
kendisi [Hastalık-T]'den muzdarip — genel `tracks` düzeltmesi buraya da yarar.

⚠ **B'nin cazip yanı:** Kullanıcı en çok dinlediği sanatçılara bakar (uzun kuyruk
nadiren açılır). Top-50 paketlenirse okumaların çoğu 5 ms olur, gerisi 621 ms
kalır. Ama bu **ölçülmedi** — hangi sanatçı sayfalarının açıldığına dair veri yok.
Kapanış listesine giriyor.

---

### 8.2 `/track/[id]` (Şarkı detayı)

**Dosya:** [src/app/(dashboard)/track/[id]/page.tsx](src/app/(dashboard)/track/[id]/page.tsx)

```
isUuid(id) kontrolü               → DB'ye gitmeden 404 ✅ (P4 güvenlik)
requireAuth()                     → cache()'li ✅

Promise.all([                     ← İKİ SORGU, PARALEL ✅
  ① getTrackDetail(user, id)        → get_track_detail RPC
  ② getTrackTimeline(user, id)      → zaman çizelgesi
])
```

**Ölçüm:**

| # | Bölüm | Fonksiyon | Ortalama | En kötü |
|---|---|---|---|---|
| ① | İstatistikler + ilk çalma | `get_track_detail` | 🟢 **70,8 ms** | 304 ms |
| ② | Dinleme zaman çizelgesi | `getTrackTimeline` | ölçülemedi | — |

**Sayfanın açılışı: ~71 ms** 🟢

**🟢 Değerlendirme: sorun yok.** Ve neden `/artist` 621 ms iken `/track` 71 ms?

Çünkü **`track_id` bir UUID ve indeksli** (`idx_play_events_track_time`), oysa
sanatçı **isimle** aranıyor — `tracks.artists` dizisi içinde. `get_artist_detail`
`tracks` tablosunu tarayıp dizide isim eşleştirmek zorunda.

*Alegori:* Kitabı barkodundan aramak (anında) ile yazar adından aramak (raflarda
gezmek) arasındaki fark.

⚠ **Kayda geçiyorum:** `tracks.artists` üzerinde **GIN indeksi var**
(`idx_tracks_artists_gin`). `get_artist_detail`'in onu kullanıp kullanmadığı
ölçülmedi — kullanmıyorsa 8.1-A'nın çözümü indeks eklemek değil, **sorguyu GIN'i
kullanacak şekilde yazmak** olabilir. Kapanış listesine giriyor.

---

### 8.3 `/data` (Veri ve platform bağlantıları)

**Dosya:** [src/app/(dashboard)/data/page.tsx](src/app/(dashboard)/data/page.tsx)

```
requireAuth()                     → cache()'li ✅
Promise.all([
  getPlatformStatuses(user.id)      → platform_connections (küçük tablo)
  searchParams                      → sorgu yok
])
```

**Ölçüm:** 🟢 **~5 ms** — tek hafif tablo okuması.

**🟢 Değerlendirme: bu sayfa doğru yapılmış.** Ayrıca dikkat çeken bir sadeleşme
var: kodda *"2026-07-28 (plan 07): Rosso saf Spotify"* notu ve platform listesi tek
öğeye indirilmiş. Ürün sadeleşmesi = daha az sorgu.

⚠ **Not:** Bu sayfa ZIP yükleme arayüzünü barındırıyor (`SpotifyExport`). Hedef
mimaride (komponent paketleri) **paket üretiminin tetiklendiği yer** burası olacak
— ZIP işleme bitince paketler üretilir. Bugün böyle bir bağ yok.

---

### 8.4 Bölüm 8 özeti

| # | Bulgu | Şiddet | Ölçüm | Kazanç | Zorluk |
|---|---|---|---|---|---|
| 8.1-A | Sanatçı detayı 4 sayı için 621 ms | 🟠 | **621 ms** (max 4000) | 9× (T düzeltmesi) | Düşük |
| 8.2 | Şarkı detayı | 🟢 | 71 ms | — | — |
| 8.3 | `/data` | 🟢 | ~5 ms | — | — |

**Sayfa süreleri:** `/artist/[name]` → **~621 ms** 🟠 · `/track/[id]` → **~71 ms** 🟢 ·
`/data` → **~5 ms** 🟢

**Bu bölümün dersi:** Paketleme her yerde doğru cevap değil. Detay sayfaları
**okuma/yazma oranı düşük** olduğu için paketlenmeye uygun değil — onlar
**indeksle** çözülür. Tazelik çerçevesi bir kural değil, bir **karar aracı**:
her komponent için "kaç kez okunuyor, kaç kez değişiyor?" sorulur.

---

## Bölüm 9 — Ayarlar · `/onboarding` · auth sayfaları

### 9.0 Ölçüm ve değerlendirme

Bu sayfalar **form ağırlıklı** — veri okumaktan çok yazıyorlar. Tazelik çerçevesi
burada geçerli değil (yazma işlemleri paketlenmez).

**Ayarlar grubu (6 sayfa):**

| Sayfa | Ne okuyor | Ölçüm |
|---|---|---|
| `/settings` | `social_profiles` + avatar (128px→ büyütülmüş, bkz. not) | 🟢 ~10 ms |
| `/settings/platforms` | `platform_connections` | 🟢 ~5 ms |
| `/settings/privacy` | `user_consents` (105 satır) | 🟢 ~5 ms |
| `/settings/profile-info` | `social_profiles` + `profile_prompts` + `profile_interests` | 🟢 ~10 ms |
| `/settings/automations` | `auto_playlist_rules` + `sync_rules` | 🟢 ~5 ms |
| `/settings/export` | `export_jobs` (5 satır) + Realtime abonelik ✅ | 🟢 ~5 ms |

**Auth sayfaları** (`/login`, `/register`, `/forgot-password`, `/update-password`):
Sorgu atmıyorlar — Supabase Auth ile konuşuyorlar. 🟢

**`/onboarding`:** Form; `checkUsernameAvailable` RPC'si kullanıcı yazarken
çağrılıyor (SECURITY DEFINER, yalnız boolean döner — kime ait olduğunu sızdırmaz ✅).

**🟢 Değerlendirme: bu grupta performans sorunu yok.**

**🟡 Bulgu 9.0-A — `export_jobs` tablosunda 18.498 seq scan**

Ölçümde dikkat çeken tek satır: `export_jobs` **5 satır** ama **18.498 sequential
scan** almış (indeks taraması 11.326). Bu, tablonun sürekli yoklandığını gösteriyor
— muhtemelen worker'ın kuyruk kontrolü.

5 satırda zararsız. Ama kuyruk tabloları büyümeye eğilimlidir; işlenmiş kayıtlar
temizlenmiyorsa ileride `(status, created_at)` indeksi gerekir.

⚠ Bu bir **worker** konusu, sayfa konusu değil. Kapanış listesine not olarak
giriyor.

---

## Bölüm 10 — Marketing: `/` · `/pricing` · `/blog` · `/blog/[slug]` · `/help` · `/privacy`

### 10.0 Ölçüm ve değerlendirme

Bu sayfalar **giriş yapmamış ziyaretçiye** açık ve içerikleri statik.

**Veritabanı sorgusu: yok.** Blog yazıları kod içinde (`src/lib/marketing/`),
fiyatlandırma ve yardım metinleri bileşenlerde.

**🟢 Sayfa süreleri: ~0 ms (DB tarafı).**

**🔴 Ama Bulgu 0.1-A tam burada ısırıyor:**

Bu altı sayfa veritabanına hiç dokunmuyor, **ama her ziyaretçi middleware'de
Auth turu ödüyor** (~100–300 ms + 6 veritabanı sorgusu). Yani:

> Rosso'nun en hafif sayfaları, en gereksiz maliyeti ödüyor.

Efendim'in kararı (§0.1) tam olarak bunu çözüyor: *"kapıdan geçene kimlik
soramazsın."* Bu altı sayfa, o kararın **birincil kazanç alanı.**

**Ek gözlem — SEO ve ölçek:** Marketing sayfaları arama motoru botları tarafından
da taranıyor. Her bot ziyareti bugün bir Auth turu + 6 DB sorgusu üretiyor. Site
yayına açıldığında bu, kullanıcı trafiğinden **bağımsız** bir yük olur.

⚠ **Ölçülmedi:** Bu sayfaların şu an ne kadar trafiği var. `pg_stat_statements`
kullanıcı ile bot ayrımı yapamıyor. Vercel analitiği gerekir — belge dışı.

---

## Bölüm 11 — Çapraz Bulgular ve Öncelik Sıralaması

### 11.1 Tüm sayfaların tek tabloda hâli

⚠ **İki kolon var ve ikisi de gerekli** (II. tur düzeltmesi). İlk turda bu ayrım
yapılmamış, "en ağır kullanıcı" sayıları manşete taşınmıştı — sıralamayı çarpıtıyordu.

- **Ortalama:** `pg_stat_statements` — yüzlerce çağrının ortalaması, **gerçek
  kullanıcı deneyimi.** Öncelik sıralaması buna göre yapılır.
- **En ağır:** `EXPLAIN ANALYZE` — 124.934 kayıtlı kullanıcı. Ölçeklendiğinde
  herkesin göreceği hâl; **yapısal riski** gösterir.

⚠ **"Sonra" kolonu (IV. tur, 2026-07-30):** Uygulama turunda düzeltilenler.
Boş olanlar henüz dokunulmadı.

| Sayfa | **Ortalama** | En ağır kullanıcı | **Sonra** ✅ | En yavaş bileşen | Sınıf |
|---|---|---|---|---|---|
| `/playlists/[id]` | 🔴 **~4400 ms** | ~7900 ms | **~55 ms** (Suspense) | Öneri motoru | B |
| `/gecmis` | 🔴 **~3205 ms** | **8689 ms** | **~1398 ms** 🔧 | Top şarkılar | B (kısmî) |
| `/journey` | 🔴 **~3300 ms** | ~5700 ms | — | Yıl sinyalleri | B+C |
| `/profile` · `/u/[username]` | 🔴 **~1814 ms** | ~7580 ms | — | Tür haritası | B |
| `/mood` | 🔴 **~1533 ms** ×5 | ~3640 ms | **0 ms** ✅ | ~~Mood playlist~~ | **D** |
| `/mood/[key]` | 🔴 **~1533 ms** | ~3640 ms | — | Mood playlist | B |
| `/dashboard` | 🔴 **~1050 ms** | **~4700 ms** | — | Tür sayısı | B |
| `/taste` | 🔴 **~1050 ms** | ~1400 ms | ~%50 (2.4-A) | Tür DNA | B |
| `/artist/[name]` | 🟠 **~621 ms** | ~4000 ms | — | Sanatçı detayı | B / indeks |
| Faz 2 okumaları | 🔴 **897 ms** | — | **2,97 ms** ✅ | Kaynak süzgeci | — |
| Marketing (6 sayfa) | — | — | **Auth turu yok** ✅ | ~~middleware~~ | — |
| `/discover` | 🟢 **~101 ms** | 258 ms | — | Öneri havuzu | B ✅ |
| `/track/[id]` | 🟢 **~71 ms** | 304 ms | — | — | — |
| `/recap` | 🟢 **~26 ms** | 61 ms | — | — | — |
| `/messages` · ayarlar (6) · `/data` | 🟢 **< 50 ms** | — | — | — | — |

🔧 = kısmen çözüldü, paketleme değil sorgu düzeltmesiyle (paketlenemiyor).

**Kalan üç ağır sayfa — `/journey`, `/profile`, `/dashboard` — Aşama 3'ün
(komponent paketleri) konusu.** Üçü de sorgu düzeltmesiyle çözülemez; hesabın
kendisi pahalı (örn. `get_journey_years` 12 CTE, `ev` alt-sorgusu altı yerde
kullanılıyor). Çözüm hesabı kaldırmak, hızlandırmak değil.
| `/recap/[period]` | 🟢 **~1,7 ms** | — | — | C ✅ |
| Marketing (6 sayfa) | 🟢 **~0 ms** (DB) | — | — | Auth turu ödüyor 🔴 |

**Buna her dashboard sayfasında lobi maliyeti eklenir: ~250–600 ms** (Bölüm 0).

**⚠ Sıralama değişti — ve bu öncelik planını etkiliyor:**

Ortalamaya bakıldığında `/dashboard` **birinci değil, altıncı.** İlk turda 4684 ms
(en ağır kullanıcı) manşete taşındığı için birinci görünüyordu. Gerçek sıralama:
**playlist detayı → geçmiş → journey → profil → mood → dashboard.**

**İyi haber:** Aşama 1'de yapılan iş (6.2-A, playlist önerisi Suspense) zaten
listenin **birincisini** hedeflemişti — sezgisel olarak doğru sıralanmış, ama
gerekçesi belgede yazılı değildi. Şimdi yazılı.

⚠ **`/dashboard`'un 4684 ms'si yine de önemli:** Ortalama düşük çünkü çoğu
kullanıcının verisi az. Veri büyüdükçe **herkes** o sayıya yaklaşır — yani bu bir
"bugün acil değil ama yarın kesin" bulgusu.

---

### 11.2 Tek cümlelik teşhis

> **Rosso'nun verisi %99 statik, ama sayfaları %90 canlı davranıyor.**

Ölçümle: `spotify_export` verisinin **%99,4'ü 30 günden eski** ve bir daha
değişmeyecek. Canlı API günde 60–180 satır ekliyor. Ama sayfalar her açılışta
331 bin satırı baştan tarıyor.

**Aynı projede üç model yan yana çalışıyor:**

| Model | Örnek | Süre | Kim uygulamış |
|---|---|---|---|
| Donmuş payload | `/recap/[period]` | **1,7 ms** | `recap_refresh` cron'u |
| Hazır tablo | Keşif eşleşmeleri | **23,7 ms** | `match_batch` cron'u |
| Hazır tablo | Taste iki şerit | **5 ms** | `taste_refresh` cron'u |
| **Canlı hesap** | Dashboard tür sayısı | **4684 ms** | — |

İlk üçü çalışıyor ve doğru mimarinin kanıtı. Şikayet edilen yavaşlığın tamamı
dördüncü modelden geliyor.

---

### 11.3 Çapraz bulgu: aynı ağır RPC'ler birden fazla sayfada

Bu, "komponent paketi" mimarisinin neden tek tek sorgu optimizasyonundan iyi
olduğunun kanıtı:

| RPC | Ortalama | Günlük çağrı | Hangi sayfalarda |
|---|---|---|---|
| `user_genre_primary_counts` | **837 / 1814 ms** | **16** | Dashboard · Taste · **Profil** |
| `user_hourly_play_counts` | **972 ms** | **7** | Taste · **Profil** |
| `recap_listening_summary` | 1262 ms (önbelleksiz) | — | Dashboard · Geçmiş |
| `recap_top_tracks` / `_artists` | 755 / 647 ms | — | Dashboard · Recap üretimi |
| `mood_playlist` | **1533 ms** | 3 | `/mood` (×5) · `/mood/[key]` |

**Bir paket, üç sayfayı birden düzeltir.** `user_taste_pkg` yazılırsa Dashboard,
Taste ve Profil aynı anda hızlanır.

---

### 11.4 [Hastalık-T] — yapısal risk, ayrıca ele alınmalı

`tracks` tablosu **paylaşımlı katalog** ve JOIN'lerde tamamı taranıyor.

**Ölçülen kanıt:** Aynı sorgu, iki yazımla → **1954 ms** vs **215 ms** (9 kat).

**Neden ayrı bir mesele:** Paketleme bunu **gizler** ama çözmez. Paket üretimi de
aynı JOIN'i kullanacak — cron gece koşarken 1954 ms ödeyecek. Bugün kabul
edilebilir, ama:

| `tracks` satır | Tahmini seq scan |
|---|---|
| 31.631 (bugün) | 1656 ms |
| 100.000 | ~5 s |
| 300.000 | ~15 s |

**Ve bu, kullanıcı sayısıyla büyüyor** — kimse kendi verisini büyütmese bile.
Cron süreleri şişer, sonunda cron penceresine sığmaz.

**🔬 III. TUR — kapsayıcı indeks ölçüldü, hipotez ÇÜRÜTÜLDÜ**

II. turda "önce `EXPLAIN` ile sınanmalı" diye işaretlenmişti. Sınandı. Sonuç:
**kapsayıcı indeks kayda değer kazanç vermez.**

Temsili [Hastalık-T] sorgusunun (`play_events ⋈ tracks` → tür sayımı) gerçek plan
dökümü, 277 ms toplam:

| Plan adımı | Süre | Pay |
|---|---|---|
| `Parallel Index Scan` on `play_events` | **69 ms** | %25 |
| `Parallel Seq Scan` on `tracks` | **10,3 ms** | **%4** ⚠ |
| `Parallel Hash` (tracks'i belleğe alma) | 13,9 ms | %5 |
| `ProjectSet` (`unnest(genres)`, 115.589 satır üretiyor) | **141 ms** | **%51** 🔴 |

**Suçlanan `tracks` taraması toplam sürenin yalnız %4'ü.** En iyi ihtimalle
~7 ms kazanılırdı. Neden:

| Sebep | Ölçüm |
|---|---|
| `genres` kolonu küçük değil | ortalama **42,9 bayt**, 1,8 tür/şarkı |
| Kapsayıcı indeks boyutu | ~2,5 MB — heap zaten yalnız **1779 blok** (14 MB) |
| Disk baskısı yok | `shared hit=1779`, **`read=0`** — her şey bellekte |
| `tracks` toplam | 14 MB heap + 16 MB indeks — 14 indeks zaten var, 15.'si yazma maliyeti ekler |

**Asıl maliyet `unnest`.** Tür sayımı 115.589 ara satır üretiyor; bu, indeksle
çözülecek bir sorun değil — **paketlemeyle** çözülür (sonucu bir kez hesapla, sakla).

⚠ **II. turdaki "9 kat" rakamı yanıltıcıydı.** O ölçüm JOIN'in **skaler alt-sorguya
çevrilmesinden** geliyordu (1954 → 215 ms), kapsayıcı indeksten değil. İkisi farklı
düzeltme; belge ikisini aynı başlık altında birleştirmişti.

**🔺 ÖNCELİK — III. turda yeniden değerlendirildi:**

| II. turdaki gerekçe | III. tur ölçümü |
|---|---|
| "1.000 kullanıcıda gece işi ~10 saat, [Hastalık-T] çarpanı büyütür" | Gece işi **~3 saat** (ölçüldü), `tracks` payı **%4** |

**Sonuç:** [Hastalık-T] **Aşama 2'de kalıyor ama kapsayıcı indeks çözümü DÜŞTÜ.**
Aşama 2'de kalma gerekçesi artık `tracks` değil, `play_events(user_id, source,
played_at)` indeksi (Bulgu 1.6-A) — o gerçek ve ölçülmüş.

`tracks` seq scan'i **ölçek geldiğinde** (100 bin+ satır) yeniden bakılacak bir
Aşama 4 konusu; bugün için **bir sorun değil.**

---

#### 🔬 Postgres konfigürasyonu ÖLÇÜLDÜ — iki hipotez çürütüldü (II. tur)

İlk turda hiç `SHOW` çalıştırılmamıştı. İkinci turda ölçüldü ve **iki yaygın
hipotez elendi:**

| Ayar | Değer | Beklenen sorun | Ölçüm sonucu |
|---|---|---|---|
| `random_page_cost` | **1.1** | "4.0 (disk varsayımı) olabilir, o yüzden seq scan seçiliyor" | ❌ **Zaten SSD'ye ayarlı.** Bu hipotez yanlış |
| `work_mem` | 2184 kB | "Küçük, diske taşma bundan" | ⚠ Taşma gerçek, **ama suçlu değil** — bkz. aşağıda |
| `shared_buffers` | 224 MB | — | Tüm DB 183 MB → **sığıyor** |
| `effective_cache_size` | 384 MB | — | — |
| `max_parallel_workers_per_gather` | 1 | — | Düşük ama paralellik zaten nadir seçiliyor |

**`work_mem` doğrudan sınandı — ve sonuç şaşırtıcı:**

`SET LOCAL work_mem = '32MB'` ile aynı sorgu koşuldu. Diske taşma **bitti**
(`quicksort Memory: 3073kB`), ama süre **165 ms → 2365 ms**'ye çıktı. Yani taşma
ölçülen sürenin sebebi değil.

**Önbellek isabet oranı kesin cevabı verdi:**

| Tablo | `heap_blks_hit` | `heap_blks_read` | İsabet |
|---|---|---|---|
| `play_events` | 126.231.774 | **0** | **%100** |
| `tracks` | 84.540.400 | **0** | **%100** |

**Veri zaten bellekte, diskten hiç okunmuyor.** Dolayısıyla 749 ms'lik
`Seq Scan on tracks` disk yüzünden değil — **CPU yüzünden.**

**Sonuç:** [Hastalık-T]'nin kök nedeni konfigürasyon değil, **yapılan işin
miktarı**: 31.631 satırlık geniş tabloyu (dizi kolonlarıyla) belleğe alıp
karma tablosu kurmak, paylaşımlı CPU'da pahalı. Çözüm hâlâ aynı: **`tracks`'e
gereken satırlar için indeksten bakmak** (ölçülen 9 kat kazanç).

⚠ **`ANALYZE` tazeliği kontrol edildi:** `play_events` son otomatik analiz
2026-07-28, sonrasında yalnız 192 satır değişmiş; `tracks` 2026-07-29, 571 satır.
İstatistikler **taze** — yanlış plan seçimi bayat istatistikten değil.

---

### 11.5 Öncelik sıralaması

Sıralama ölçütü: **kazanç ÷ risk × etki alanı.**

#### ✅ Aşama 0 — UYGULANDI (2026-07-30, commit `b42f622`)

| # | İş | Hedef | Gerçekleşen |
|---|---|---|---|
| 5.1-A | Mood kart sayısı sabit 50 → 5 sorgu silinir | 1533 → 0 ms | ✅ **Sayfa DB'ye hiç gitmiyor** (kalan 2 await: auth + faz kilidi) |
| 0.1-A | Middleware: çerez yoksa Auth turu atlanır | Marketing + bot yükü | ✅ **11 test** ile kapatıldı |

**5.1-A'da karar uygulandı ama tarifi değişti — ölçüm zorladı.** "Sabit 50"
karta yazılacaktı; ölçüm gösterdi ki RPC her zaman 50 döndürmüyor (gerçek
kullanıcılarda 50/50/**32**/50/**47**; dinlemesi az olanlarda **0–1**). Sabit
sayı basmak verisi az kullanıcıya yalan olurdu. Çözüm: kartta sayı yerine
mood'un **kimliği** (tagline) gösteriliyor; gerçek sayı detay sayfasında.

⚠ **Üçüncü bir çağıran bulundu:** `api/mood/create-playlist` 40 istiyordu.
Düzeltilmeseydi kullanıcı 50 şarkı görüp Spotify'a **40** kaydederdi.
(§12.3'ün kuralı: silmeden/değiştirmeden önce **tüm** çağıranları ara.)

**0.1-A'da güvenlik yüzeyi değişmedi:** Çerez kontrolü kimlik doğrulama değil,
*"sormaya değer mi"* kapısı. Sahte çerez kapıdan geçer ama `getUser()`'a takılır.
Testler iki felaketi de kapatıyor: korumalı sayfa oturumsuz açılmasın, oturumlu
kullanıcı login'e atılmasın.

#### ⭐ Aşama 1 — Tek satırlık, büyük kazanç (risk neredeyse sıfır)

| # | İş | Kazanç |
|---|---|---|
| 6.2-A | Playlist önerilerini `<Suspense>`'e al | 4450 → **~55 ms** |
| 2.4-A | `user_era_shift` yerine `min/max(played_at)` | 1412 → **~2 ms** |
| 3.1-A | `list_recaps` tekrarını kaldır (4 çağrı → 2) | ~70 ms |
| 0.2-A | `shouldShowPhasePanel`'i `Promise.all`'a al | 30–80 ms × 28 sayfa |
| 0.2-C | Avatar imzalı URL'ini önbelleğe al (desen 7.3-A'da var) | 50–150 ms × 28 sayfa |
| 4.6-A | Journey "Bugün" kartını paralelleştir | ~45 ms |
| 6.2-B | Playlist detayında 3 seri aşamayı paralelleştir | ~50 ms |

*Yedi iş, hiçbiri yeni tablo/cron gerektirmiyor. Toplam etki: `/playlists/[id]`
80 kat, `/taste` ~%50, tüm dashboard sayfaları ~100 ms.*

#### 🔧 Aşama 2 — Yapısal temel (paketlerden ÖNCE)

⚠ **II. turda öne alındı, III. turda İÇERİĞİ DEĞİŞTİ.** Ölçüm, aşamanın
gerekçesini `tracks`'ten `play_events`'e kaydırdı (§11.4).

| # | İş | Hedef | Gerçekleşen |
|---|---|---|---|
| 1.6-A | `play_events` **kısmi** indeksi + RPC sabit yüklem dalı | Faz 2: 1609 → ~50 ms | ✅ **UYGULANDI** (`a729705`, migration 0155+0156) — aşağıda |
| 11.4 | [Hastalık-T] — JOIN → skaler alt-sorgu (**yalnız bu**) | 1954 → 215 ms | ⚠ Sorgu bazında, geniş tarama değil |
| ~~11.4~~ | ~~`tracks` kapsayıcı indeksi~~ | ~~9×~~ | ❌ **III. turda DÜŞTÜ** — ölçüldü, payı %4 |

##### ✅ 1.6-A uygulandı — hedefin üstünde, ama iki ders çıktı

**Ölçülen kazanç (canlı):**

| Sorgu | Önce | Sonra | Kat |
|---|---|---|---|
| Toplama (API verisi var) | 897 ms | **2,97 ms** | **302×** |
| Liste (API verisi yok) | 348 ms | **0,62 ms** | **561×** |
| `recap_listening_summary` RPC | 411 ms | **30 ms** | 13,7× |

**Ders 1 — kısmi indeks, tam indeksten iyiydi.** `api_realtime` toplam verinin
**%0,55'i** (1.837 / 333.084). Tam indeks 333 bin satırı kapsardı; `play_events`
indeksleri zaten **82 MB** (heap 45 MB'ın ~2 katı) ve her `INSERT` bunu öder.
Kısmi indeks **144 kB** — toplama %0,17 ekledi.

**Ders 2 — "indeks eklendi" ≠ "indeks kullanılıyor".** 🔴

İndeks eklendi ve doğrudan sorguda çalıştı. Ama **RPC üzerinden çağrıldığında
devreye girmedi** (411 ms). Sebep: yüklem `(p_source IS NULL OR pe.source =
p_source)` — **değişken**. Kısmi indeks yalnız yüklemin **sabiti** ima ettiği
durumda seçilebilir; planlayıcı bir değişkenin o sabite eşit olacağını
kanıtlayamaz.

⚠ Bu tuzak **0155'in kendi yorumunda öngörülmüştü** ama RPC gövdesi kontrol
edilmemişti. Migration 0156 `p_source = 'api_realtime'` için ayrı dal ekledi.

*Alegori:* Kütüphaneye yeni bir fihrist astınız. Ama görevliye "bana bir kitap
lazım, adı ne olursa" dediğiniz sürece fihristi açmıyor — raflara tek tek bakıyor.

**Kanıt EXPLAIN'dir (§4.1): indeksin varlığı değil, PLANIN onu seçmesi ölçülür.**

**Ders 3 — kanıtsız iş yapılmadı.** Aynı değişken-yüklem deseni **üç RPC'de daha**
var (`recap_top_tracks`, `recap_top_artists`, `user_genre_primary_counts`).
Ölçüldü: **9,8 / 15,1 / 10,2 ms** — zaten hızlılar, dokunulmadı.

**Doğruluk korundu:** Yeni dal ile eski dal birebir aynı sonuç (247.940.987 ms /
420 şarkı / 198 sanatçı). Faz 3+ yolu bozulmadı (6,7 ms, önbellekten).
`audit_secdef_anon_exec()` **boş** döndü (§4.5).

#### 🏗 Aşama 3 — Komponent paketleri (asıl çözüm)

Sıra, **ortalama** maliyete ve etki alanına göre (II. turda yeniden sıralandı —
ilk turda "en ağır kullanıcı" sayılarına göreydi):

| # | Paket | Düzelttiği sayfa | Ortalama maliyet | Gece yükü |
|---|---|---|---|---|
| 1 | ✅ **`journey_year_pkg`** | Journey | 🔴 **3303 ms** (+948 açığa çıkar) | 🟢 **aylık** — 10k kullanıcıda günde 333 |
| 2 | ✅ **`user_taste_pkg`** | Taste + **Profil** + `/u/…` | 🔴 423 ms × 3 sayfa | 🟠 günlük, tam hesap |
| 3 | ✅ **`user_pattern_pkg`** | **Dashboard** (yalnız — kapsam ölçümle daraldı) | 🟢 **187 ms** (belge 972 dedi, 5 kat abartı) | 🟢 günlük, tam hesap |
| 4 | ✅ **`user_stats_pkg`** | Dashboard + Profil | 🟢 **121–1276 ms** (belge 4684 dedi — bulunamadı) | 🟢 günlük, tam hesap |
| 5 | ✅ **`user_period_pkg`** (**1 pencere**, 4 değil) | Dashboard "Dinlemelerim" | 🔴 **2211 ms** (yalnız `alltime`) | 🟢 günlük, tam hesap |
| 6 | ✅ **`mood_pkg`** | `/mood/[key]` (yalnız — API RPC'de kalır) | 🟢 **~300 ms** (belge 1533 dedi; asıl dert liste sayfasıydı, o zaten çözülmüştü) | 🔴 günlük × 5 mood — **en pahalı gece yükü** |
| 7 | ✅ **`playlist_reco_pkg`** | Playlist detayı | 🔴 **6163 ms** (belge 4400 dedi — **düşük** kalmış) | 🟢 son 30 gün süzgeci + tavan → bugün ~6 sn |

⚠ **Sıra IV. turda DEĞİŞTİ** (2026-07-31, §12.4-C kararları):

- **Journey 2. → 1.** Efendim'in "aylık yeter" kararı gece yükünü 30 kat
  düşürdü; artık en yüksek kazanç/maliyet oranına sahip paket bu.
- **Playlist önerisi 1. → 7.** Kazancı en büyük ama **gece yükü de en ağır**
  (113 playlist × 4,5 sn). Önce `playlists.last_viewed_at` altyapısı gerekiyor
  (bugün yok). Sıranın sonunda olması onu değersizleştirmiyor — Aşama 1'de
  `<Suspense>` ile kullanıcıdan zaten gizlendi (4450 → ~55 ms).
- **Delta olanlar öne alındı** (3, 4, 5): gece yükü düşük, ölçekte kırılmıyor.

**3, 4 ve 5 birden fazla sayfayı besliyor** — bir paket üç sayfayı düzeltiyor.

⚠ **2 ve 4.5-A birlikte yapılmalı:** Journey yıl sinyalleri paketlenince
`build_journey_arc`'ın 948 ms'si gölgeden çıkar (§4.2).

⚠ **`/gecmis` bu listede yok** — özel tarih aralığı yüzünden paketlenemiyor
(§5.2-A). Tek çıkışı sorgunun kendisini düzeltmek.

##### ✅ Paket #1 `journey_year_pkg` UYGULANDI (2026-07-30, `9d9c7c2`, migration 0159+0160)

| Ölçüm | Önce | Sonra |
|---|---|---|
| Journey yıl kartları + kapaklar | **3303 ms + N sorgu** | **0,128 ms** (tek `select`) |

**Doğruluk birebir:** 7/7 yıl × 14 alan, 20/20 kapak (`INTERSECT`).

**Efendim'in "aylık yeter" kararı ölçüldü:** 19 paketin **16'sı donmuş**, yalnız
3'ü aylık tazeleniyor. 10.000 kullanıcıda günde **333** paket (~18 dk) — günlük
olsaydı 10.000. **30 kat** tasarruf.

Üretim: `worker/app/cron/journey_pkg.py` (`STALE_AFTER_DAYS = 30`,
`COVERS_PER_YEAR = 20`), 11 test. ⚠ **Railway cron'u henüz kurulmadı.**

##### ✅ Paket #2 `user_taste_pkg` UYGULANDI (2026-07-31, migration 0161+0162)

İki RPC tek pakete indi. Ölçüm **kimlikli** canlı sorgu (§11.5.2: `rows=0`
dönen ölçüm ölçüm değildir — `auth.uid()` bekçisi işi bloklar):

| RPC | Önce | Sonra |
|---|---|---|
| `user_genre_all_counts` | 290 ms | — |
| `user_hourly_play_counts` | 133 ms | — |
| **Paket okuma (toplam)** | **423 ms** | **0,102 ms** · buffer 4 · `Index Scan` |

**Doğruluk birebir:** 59/59 tür satırı, 24/24 saat kutusu (`INTERSECT`).

**Bu paket ÜÇ yüzeyi birden besliyor:** `/taste` (birincil), `/profile` ve
`/u/[username]` (yan bölüm).

⚠ **Bulunan sessiz israf:** `user_hourly_play_counts` profil sayfasında **iki
kez** çağrılıyordu — `getPeakListeningHour` ve `getHourlyBuckets`, *aynı*
`Promise.all` içinde, *aynı* 24 satır için. Paket tek okumayla ikisini besliyor.

**Ayrışma önlemi:** yüzde/eşik/etiket mantığı `toGenreDistribution` ve
`toChronotype`'a alındı; RPC yolu da paket yolu da bunları çağırıyor. Ayrı
kalsalardı aynı kullanıcı iki yüzeyde farklı yüzde görür ve **hiçbir test bunu
yakalamazdı**.

⚠ `/api/analytics/taste` (mobil) bilinçli olarak **eski RPC yolunda bırakıldı**
(§12.3: silmeden önce tüm çağıranları ara). ⚠ Railway cron'u **kurulmadı**.

##### ✅ Paket #3 `user_pattern_pkg` UYGULANDI (2026-07-31, migration 0163+0164)

Dashboard `insights-row` (saatlik bar chart + zirve saat + platform donut).

| Yol | Önce | Sonra |
|---|---|---|
| `recap_hourly_pattern` | **126 ms** · buffer 4.617 | — |
| `recap_platform_breakdown` | 61 ms | — |
| **Paket okuma (toplam)** | **~187 ms** | **0,016 ms** · buffer **2** · `Index Scan` |

**Doğruluk birebir (`INTERSECT`):** 24/24 saat kutusu, platform satırlarının
tamamı — 3 gerçek kullanıcının **üçünde de** eşleşme.

###### ⚠ Ölçüm belgeyi İKİ kez düzeltti

Bu bölüm bu paketi `user_hourly_play_counts` + `recap_hourly_pattern` diye
tanımlıyor ve **2330 ms** yazıyordu. İkisi de yanlıştı:

1. **`user_hourly_play_counts` zaten paketlenmişti** (0161, paket #2) — kapsamın
   yarısı çoktan çözülmüştü.
2. Kalan ikisinin kimlikli `EXPLAIN ANALYZE` maliyeti **1342 → 107 ms** ve
   **988 → 61 ms** çıktı. Belgedeki sayılar `pg_stat_statements`
   **ortalamalarıydı** — paylaşımlı CPU oynaklığı (§11.4). **14 kat abartılmış.**

Efendim'in kararı: *"168 ms de olsa iyileştirebiliyorsak yapalım."* Kazanç
küçük ama gerçek, ve Dashboard'un `<Suspense>` bloğunu **tamamen boşaltıyor.**

###### ⚠ Sözleşmedeki anahtar hatası düzeltildi

§12.4-B bu paketin anahtarını `user` yazıyordu **ama her iki RPC de dönem
parametresi alıyor** — gerçek anahtar `user × dönem` olurdu (4 kat gece yükü).

Çözüm şema şişirmekle değil **kapsam daraltmakla** geldi: `insights-row.tsx`
yalnız `'alltime'` çağırıyor (ölçüldü, tek çağıran). Dönemli çağrılar yalnız
mobil API rotalarından geliyor → onlar **RPC'de kalıyor** (§12.3'ün `getEraShift`
dersi: sayfa ucuz yola geçer, RPC mobil için durur). Paket böylece gerçekten
`user` anahtarlı ve sözleşme geçerli.

###### ⚠ Delta YAZILMADI — bilinçli

§12.4-B bu paketi *"✅ delta (saat kutuları toplanır)"* diye işaretliyor. Teknik
olarak doğru, **ama tam hesap 187 ms.** Delta altyapısı (gün bazlı ara ürün +
birleştirme) bu fiyata değmez — karmaşıklık kazançtan pahalı. Tam hesap seçildi.
**Delta paket #4/#5'te gerçekten gerekli olacak** (orada tam hesap 837–1000 ms).

###### 🔬 Ölçülen bir çelişki — kayda geçsin

`insights-row.tsx`'te *"çok platformluların oranı %91"* yorumu var. Canlı ölçüm
bunu **doğrulamadı**: 3 gerçek kullanıcının **üçü de tek platformlu** (yalnız
Spotify). `multiPlatform` dallanması **değiştirilmedi** — davranış korundu, ama
o dal bugün canlı veriyle sınanamıyor.

**Paket sözleşmesi (§12.4):** `user` anahtar · `ON DELETE CASCADE` (KVKK
otomatik) · `tz` damgası (zirve saat UTC'ye düşerse sessizce 3 saat kayar) ·
RLS okuma-yalnız · aday listesi `recap_real_user_ids()` (test profilleri
dışlanır) · **paket yoksa "hazırlanıyor"**, canlı hesaba asla düşmez.

Üretici **mevcut RPC'leri ÇAĞIRIYOR**, mantığı kopyalamıyor — saat/platform
kuralları tek yerde kalır, paket ile sayfa asla ayrışmaz (0159 + 0161 deseni).

**0164:** `run_type`'a `pattern_pkg` eklendi. Eklenmeseydi cron **çalışır ama
log yazarken patlardı** — ve bu, koşumu başarısız *göstermezdi* (log ayrı çağrı).

⚠ Railway cron'u **kurulmadı** — `journey_pkg`, `taste_pkg`, `pattern_pkg` üçü
birden bekliyor.

##### ✅ Paket #4 `user_stats_pkg` UYGULANDI (2026-07-31, migration 0165+0166)

Dashboard StatBar (4 kutu) + Profil tür haritası — iki yüzey, tek paket.

| Yol | Önce *(ölçüm: 2026-07-31)* | Sonra |
|---|---|---|
| `recap_listening_summary` (önbellek) | 17 ms | — |
| `user_genre_primary_counts` | **121 · 862 · 1276 ms** (3 kullanıcı) | — |
| **Paket okuma** | — | **0,015 ms** · buffer **2** · `Index Scan` |

**Doğruluk birebir (`INTERSECT`):** **129/129 tür** satırı + **3/3 özet** satırı —
üç gerçek kullanıcının hepsinde. Tür payda toplamları da eşit (118.454 /
73.528 / 117.326), yani Profil yüzdeleri kaymıyor.

###### ⚠ Belgedeki 4684 ms bulunamadı — §6.1'in ilk sınavı

`docs/README.md` «İnceleme belgesi» gereği bu bölümün sayısına güvenilmedi, **yeniden ölçüldü:**

| Kullanıcı | Olay | Tür | Ölçüm |
|---|---|---|---|
| `dde78cac` | 124.957 | 47 | **121 ms** · tekrar **189 ms** |
| `08850f96` | 124.259 | 50 | **1276 ms** |
| `ae1a8193` | 77.312 | 32 | **862 ms** |

**4684 ms hiçbir koşumda görülmedi.** Üstelik en ÇOK veriye sahip kullanıcı
EN HIZLISI — süre veri miktarıyla orantılı değil, §11.4'ün değişken CPU'su
baskın. Belgedeki sayı en kötü anı manşete taşımıştı.

⚠ İlk ölçümüm `rows=0` döndü — `user_genre_primary_counts`'un bekçisi bir
`WHERE` **koşulu** (`p_user_id = auth.uid() OR auth.role() = 'service_role'`),
yani yetkisiz çağrı hata vermez, **sessizce sıfır satır** döner. §11.5.2.

###### ⚠ Sözleşme yine iki yerde yanlıştı

§12.4-B bu paketi `user` anahtarlı + "✅ delta" yazıyordu; **ikisi de tutmadı.**

**1. Anahtar:** `getDashboardStats` RPC'ye `p_source` geçiyor ve iki yol farklı
sonuç veriyor — gerçek anahtar `user × source` olurdu:

| Yol | Tür | Şarkı | Süre |
|---|---|---|---|
| Faz 3+ (tam geçmiş) | 47 | 15.894 | 121–189 ms |
| Faz 2 (`api_realtime`) | **15** | **411** | 109–139 ms |

Ve teorik değil: `dde78cac` bugün **Faz 2 override'lı** (doğal fazı 3).

> **✅ KARAR (Efendim, 2026-07-31):** *"Karmaşıklaşmasın, hızlansın."*
> → **Yalnız Faz 3+ paketlenir; Faz 2 RPC'de kalır.**

Gerekçe ölçümle: Faz 2 penceresi ~20 gün ve küçük (411 şarkı, 109 ms) — orada
RPC zaten ucuz, üstelik veri günde 60–180 satır büyüdüğü için paketlense bile
sürekli bayatlardı. `user × source` gece yükünü **2 kat** artırırdı; zaten
ucuz olan yol için. ⚠ Dallanma **sayfaya değil** `getDashboardStats` içine
kondu — `page.tsx` tek satır bile değişmedi.

**2. Delta:** §12.4-C'nin kendi uyarısı bunu çürütüyor — *"tekil sayımlar
toplanamaz"*. Bu paketin ürünü tam da tekil sayımlar (kaç farklı şarkı/
sanatçı/tür). Delta için gün bazlı `track_id` kümesi gerekirdi; ölçülen
maliyet bunu haklı çıkarmıyor. **Tam hesap.**

###### 🔬 Sıfır test kapsamı bulundu

`getDashboardStats` ve `getGenreSpectrum`'un **hiç testi yoktu.** Davranışları
değiştirildiğinde 345 test geçmeye devam etti — yani o yol sınanmıyordu.
7 test eklendi; en kritiği `packageMissing` bayrağı **sabotajla doğrulandı**
(bayrak kaldırılınca 2 test kırmızıya döndü).

⚠ **`packageMissing` neden ayrı bir durum:** Paket yokken sayılar sıfır değil
**bilinmiyor**. `hasData` bunu sıfır sansaydı ZIP'i olan kullanıcıya *"Spotify
geçmişini yükle"* derdik — [page.tsx:190](src/app/(dashboard)/dashboard/page.tsx#L190)
satırının **üçüncü** kez aynı sınıf hataya düşmesi olurdu (ilk ikisini Efendim
yakalamıştı).
⚠ Faz 2'nin RPC `catch`'ine bu bayrak **konulmaz** — konsaydı Faz 2 kullanıcısı
sonsuza dek "hazırlanıyor" görürdü, çünkü onun paketi hiç üretilmeyecek.
Bu da teste bağlandı.

**Paket sözleşmesi (§12.4):** `user` anahtar · `ON DELETE CASCADE` (KVKK
otomatik) · RLS okuma-yalnız · aday `recap_real_user_ids()` · **paket yoksa
"hazırlanıyor"**. Saat dilimi damgası **yok** — tarih penceresi olmayan tek
paket bu (tüm zamanlar).

**0166:** `run_type`'a `stats_pkg` eklendi; §4.4 gereği test kaydıyla denendi,
sonra silindi.

⚠ Railway cron'u **kurulmadı** — dördü birden bekliyor.

##### ✅ Paket #5 `user_period_pkg` UYGULANDI (2026-07-31, migration 0167+0168)

Dashboard "Dinlemelerim": özet + top şarkılar + top sanatçılar.

| Yol *(ölçüm: 2026-07-31, `alltime`)* | Önce | Sonra |
|---|---|---|
| `recap_top_tracks` | **2211 ms** (tekrar 145 — 15 kat oynaklık) | — |
| `recap_top_artists` | **1424 ms** | — |
| `recap_listening_summary` | 17 ms (önbellekli) | — |
| **Paket okuma** | — | **0,012 ms** · buffer **2** · `Index Scan` |

**Doğruluk birebir (`INTERSECT`):** 15/15 şarkı + 15/15 sanatçı + 3/3 özet —
üç gerçek kullanıcının hepsinde (paketin ilk 5'i = canlı RPC top-5).

###### ⚠ Belgenin "4 pencere" şeması ölçümle çürüdü

§12.4-B bu paketi `user × dönem` (4 sabit satır) + delta diye tanımlıyordu.
Ölçüm maliyetin **tek pencerede** toplandığını gösterdi:

| Pencere | `recap_top_tracks` |
|---|---|
| Hafta | **6 ms** 🟢 |
| Ay *(sayfanın varsayılanı)* | **55 ms** 🟢 |
| Yıl | **43 ms** 🟢 |
| **Tüm Zamanlar** | **2211 ms** 🔴 |

Sebep: dar pencerelerde tarih indeksi satırları **önce** kesiyor. `alltime`'da
süzgeç düşünce 124 bin satır katalogla JOIN'lenip gruplanıyor ve `LIMIT 5`
**en sonda** uygulanıyor — [Hastalık-T] deseni.

> **✅ KARAR (Efendim, 2026-07-31):** yalnız `alltime` paketlenir.

- Kazancın **%97'si** tek pencerede
- Gece yükü 4 kat yerine **1 kat**
- Hafta/ay/yıl zaten hızlı **ve sık değişiyor** — paketlenselerdi kullanıcı dün
  dinlediğini bugün "bu hafta"da göremezdi. Bu **yanlış** olurdu, yalnız yavaş
  değil. Tazelik bütçesi burada hıza değil **doğruluğa** hizmet ediyor
- `alltime` ise donmuş veri (%99,4'ü 30 günden eski) — asıl uygun olan o

Anahtar böylece gerçekten `user` (tek satır), paket #4'ün aynı deseni.

⚠ Belgedeki **"~1000 ms/tık"** da yanlıştı — bu sefer **aşağı** yönlü. Gerçek
`alltime`: 2211 / 1701 / 866 ms (üç kullanıcı). Ve aynı sorgu ikinci koşumda
**145 ms** — 15 kat oynaklık (§11.4). Tek sayıya değil **büyüklük sırasına**
bakılmalı, belgenin kendi kuralı.

###### 📐 Top-50 tut, 5 göster

§12.4'ün top-N kuralı uygulandı: paket **50** satır tutuyor (payload 5,7 kB).
Yalnız top-5 tutulsaydı altıncı şarkı öne geçtiğinde paket bunu bilemez, baştan
hesap gerekirdi. UI 5'ini gösteriyor; fazlası ileride "daha fazla göster" için
hazır duruyor.

###### 🔬 İki mevcut test kırıldı — ve haklıydılar

`alltime sends undefined p_from` ve `maps summary row` testleri `alltime` ile
**RPC sözleşmesini** sınıyordu; o yol artık pakete gidiyor. İkisi de amacı
korunarak taşındı (biri Faz 2'ye — RPC'ye düşen tek `alltime` yolu, diğeri dar
pencereye). **Testler davranış değişikliğini doğru yakaladı.**

⚠ **Bu paket üç fonksiyonu birden etkiliyor** (`getTopTracks`, `getTopArtists`,
`getTotalListeningTime`) ve mobil API rotaları da (`/api/analytics/*`) `source`
vermeden çağırıyor — onlar da `alltime` istediklerinde paketten besleniyor.
Dönem/kaynak koşulu bozulursa hafta/ay/yıl da pakete düşer ve kullanıcı **bayat**
veri görür; "yanlış" olmadığı için hiçbir hata üretmez. 7 test bu koşulun bekçisi.

**Paket sözleşmesi (§12.4):** `user` anahtar · `ON DELETE CASCADE` (KVKK
otomatik) · RLS okuma-yalnız · aday `recap_real_user_ids()` · **paket yoksa boş
döner, canlı hesaba düşmez**. Saat dilimi damgası yok (tüm zamanlar).

⚠ Faz 2'de "Tüm Zamanlar" seçeneği zaten **kapalı** (`allowedPeriods` yalnız
hafta+ay), yani bu paket o yola hiç uğramıyor.

**0168:** `run_type`'a `period_pkg` eklendi; §4.4 gereği test kaydıyla denendi,
sonra silindi.

⚠ Railway cron'u **kurulmadı** — beşi birden bekliyor.

##### ✅ Paket #6 `mood_pkg` UYGULANDI (2026-08-01, migration 0169+0170+0171)

`/mood/[key]` an listeleri — beş sabit an, 50'şer şarkı.

| Yol *(ölçüm: 2026-08-01)* | Önce | Sonra |
|---|---|---|
| `mood_playlist` (`gece3`) | 3061 ms **soğuk** → tekrar **279 ms** | — |
| `mood_playlist` (diğer 4) | **283–351 ms** | — |
| **Paket okuma** | — | **0,071 ms** · buffer **2** · `Index Scan` |

**Doğruluk birebir:** **250/250** — 5 mood × 50 satır, **sıra dahil** tam eşleşme.

###### ⚠ Kapsamın yarısı zaten çözülmüştü

Belge bu paketi "🔴 1533 ms" diye tanımlıyordu ve asıl derdi `/mood` **liste**
sayfasıydı (5 × 1533 ≈ 7,6 sn). O sorun **Bulgu 5.1-A kararıyla zaten
çözülmüş**: liste sayfası artık `getMoodPlaylist` çağırmıyor (Efendim'in
"kart şarkı sayısı 50 sabit" ürün kararı, D sınıfı). Kalan tek yüzey detay
sayfasıydı ve orada maliyet **~300 ms**.

⚠ İlk ölçümüm 3061 ms gösterdi — **soğuk başlangıçtı**, tekrarında 279 ms.
Tek koşuma bakılsaydı bu paket 10 kat abartılı gerekçeyle yazılırdı (§11.4).

###### 🔴 Sessiz SIRA hatası — ölçümle yakalandı, forward-fix (0171)

0169'da üretici `order by m.score desc, m.play_count desc` yazıyordu. Bu,
§12.4'ün *"üretici mevcut RPC'yi ÇAĞIRIR, mantığını KOPYALAMAZ"* kuralının
ihlaliydi: `mood_playlist` eşit skorlu şarkılar için deterministik tie-breaker
taşımıyor, dolayısıyla kendi `ORDER BY`'ım sırayı RPC'ninkinden **ayırıyordu**.

| Mood | Sıra sıra eşleşme (0169) | 0171 sonrası |
|---|---|---|
| `gece3` · `odak` | 50/50 ✅ | 50/50 ✅ |
| `gunduz` | **45/50** 🔴 | 50/50 ✅ |
| `sabah` | **44/50** 🔴 | 50/50 ✅ |
| `gecesurus` | **38/50** 🔴 | 50/50 ✅ |

⚠ **İçerik DOĞRUYDU** — `track_id` + `play_count` 50/50 eşleşiyordu. Bozuk
olan yalnız **sıraydı**. Tam sessiz hata sınıfı: kullanıcı listeyi görür,
yanlış bir şey fark etmez, ama sayfadaki sıra ile Spotify'a yazılan sıra
**farklı** olurdu.

⚠ **Bunu `INTERSECT` yakalamadı** (küme semantiği mükerrer satırları teke
indiriyor); `with ordinality` ile **sıra sıra** karşılaştırınca çıktı.
Yeni paketlerde doğruluk kontrolü sıralı yapılmalı.

###### ⛔ `create-playlist` API'si PAKETE BAĞLANMADI — bilinçli

`mood_playlist`'in iki çağıranı var (§12.3 taraması):

| Çağıran | Karar | Gerekçe |
|---|---|---|
| `/mood/[key]` sayfası | ✅ **pakete geçti** | Sayfada bayat liste kabul edilebilir |
| `/api/mood/create-playlist` | ⛔ **RPC'de kaldı** | Kullanıcının **Spotify hesabına gerçek playlist yazıyor** |

Pakete bağlansaydı kullanıcı *"şu an"* değil *"gece yarısı üretilmiş"* listeyi
Spotify'a yazardı — **dış dünyaya taşan, geri alınamaz** bir bayatlık.

###### 🔬 Sıfır test kapsamı (yine)

`mood.ts`'in hiç testi yoktu. 10 test eklendi; "paket yoksa null döner"
koruması **sabotajla doğrulandı** (guard kaldırılınca test kırmızıya döndü).

**Paket sözleşmesi (§12.4):** `user × mood` anahtar (5 sabit) · `ON DELETE
CASCADE` · **`tz` damgası ZORUNLU** (mood seçimi saat dilimine bağlı —
`gece3` = 03:00 civarı; UTC'ye düşerse listeler 3 saat kayar) · RLS
okuma-yalnız · aday `recap_real_user_ids()` · **paket yoksa "hazırlanıyor"**.

⚠ **Gece yükü Aşama 3'ün en pahalısı:** kullanıcı başına **5 satır**. Bugün
3 kullanıcı = 15 paket; 10.000 kullanıcıda **50.000**. Kuyruk/batch
gerekliliği ölçekte burada başlar.

**0170:** `run_type`'a `mood_pkg` eklendi; §4.4 gereği test kaydıyla denendi,
sonra silindi.

##### ✅ Paket #7 `playlist_reco_pkg` UYGULANDI (2026-08-01, migration 0172+0173+0174)

**Aşama 3'ün SON paketi.** `/playlists/[id]` öneri bölümü.

| Yol *(ölçüm: 2026-08-01)* | Önce | Sonra |
|---|---|---|
| `get_playlist_recommendations` | **5979 ms** · tekrar **6163 ms** | — |
| **Paket okuma** | — | **0,081 ms** · buffer **2** · `Index Scan` |

**Doğruluk birebir:** 20/20 — **sıra dahil** (paket #6'nın 0171 dersi uygulandı).

###### ⚠ Belgenin sayısı bu kez DÜŞÜK kalmış

Belge "4400 ms (max 7933)" diyordu. Kimlikli ölçüm **5979 → 6163 ms**; ikinci
koşumda da aynı, yani **soğuk başlangıç değil, kalıcı maliyet**. Paket #6'da
tersi olmuştu (3061 → 279, soğuktu). **Tek koşuma asla güvenilmemeli** —
§6.1'in tam da söylediği şey.

Bu, Aşama 3'ün **en büyük tek kazancı**: 6163 ms → 0,081 ms.

###### 🔑 Ön koşul kuruldu: `playlists.last_viewed_at` (0172)

Efendim'in kararı (*"yalnız son 30 günde açılanlar"*) bu alan olmadan
uygulanamıyordu — bugün **yoktu**. Ölçüm kararı doğruladı:

| | Değer |
|---|---|
| Gerçek kullanıcı playlist'i | **113** (dağılım: **112 · 1 · 0**) |
| Hepsi paketlenirse | 113 × ~6 sn ≈ **11 dakika** |
| Son 30 gün süzgeci | bugün **1 aday** ≈ 6 saniye |

⚠ Dağılım çok dengesiz — **tek kullanıcı yükün %99'unu** üretiyor. Süzgeç
olmadan bu paket ölçekte kırılırdı.

**`touch_playlist_viewed()` RPC'si** damgayı yazıyor; **IDOR koruması canlıda
sınandı**: yabancı kimlikle çağrıldığında damga yazılmadı (`null`), sahibiyle
çağrıldığında yazıldı. Runner ayrıca `MAX_PACKAGES_PER_RUN = 40` tavanı taşıyor.

###### ⚠ Mod parametresi — paket #4'ün `p_source` dersi

`get_playlist_recommendations` `p_mode` alıyor (`personal` | `catalog`) ve mod
**faza bağlı**. İki mod farklı sonuç verir → gerçek anahtar
`user × playlist × mode` olurdu. Çözüm yine **kapsam daraltmak**: yalnız
`personal` paketlenir, `catalog` (Faz 2) RPC'de kalır — o modda kullanıcının
kendi geçmişi okunmadığı için sorgu zaten ucuz.

⚠ **"Yenile" aksiyonu da RPC'de kaldı** (`recommendations-action.ts`):
kullanıcı bilinçli olarak taze havuz istiyor, paket ona bayat veri veremez.

###### 🔬 Sessiz hata: kolon kayması (uygulamadan ÖNCE yakalandı)

RPC dönüşü `... play_count, score, reason` — yani `score` **`reason`dan önce**
geliyor. `with ordinality` kolon listesinde `score`'u atlasaydım `reason`
alanına **skor** yazılacaktı. Migration uygulanmadan önce
`pg_get_function_result` ile teyit edilerek yakalandı.

**Paket sözleşmesi (§12.4):** `user × playlist` anahtar · **çift CASCADE**
(`auth.users` + `playlists` — playlist silinirse paketi de gider) · RLS
okuma-yalnız · aday listesi DB'de (`playlist_reco_candidates()`, test
profilleri hariç) · **paket yoksa "hazırlanıyor"**.

⚠ **"Hazırlanıyor" ile "öneri yok" ayrımı korundu:** bileşen eskiden öneri
sıfırsa bölümü tamamen gizliyordu ("dürüstlük ilkesi"). Paket yokken sayı
sıfır değil **bilinmiyor** — gizlemek *"bu listeye önerimiz yok"* demek olurdu.
`preparing` bayrağı bu yüzden ayrı.

**0174:** `run_type`'a `playlist_reco_pkg` eklendi; §4.4 gereği test kaydıyla
denendi, sonra silindi.

---

#### 🏁 AŞAMA 3 TAMAMLANDI — 7/7 paket (2026-08-01)

| # | Paket | Migration | Önce → Sonra |
|---|---|---|---|
| 1 | `journey_year_pkg` | 0159+0160 | 3303 ms → **0,128 ms** |
| 2 | `user_taste_pkg` | 0161+0162 | 423 ms → **0,102 ms** |
| 3 | `user_pattern_pkg` | 0163+0164 | 187 ms → **0,016 ms** |
| 4 | `user_stats_pkg` | 0165+0166 | 121–1276 ms → **0,015 ms** |
| 5 | `user_period_pkg` | 0167+0168 | 2211 ms → **0,012 ms** |
| 6 | `mood_pkg` | 0169+0170+0171 | ~300 ms → **0,071 ms** |
| 7 | `playlist_reco_pkg` | 0172+0173+0174 | **6163 ms** → **0,081 ms** |

**Kapsanan sayfalar:** `/dashboard` · `/taste` · `/profile` · `/u/[username]` ·
`/journey` · `/mood/[key]` · `/playlists/[id]`

**§6.1'in bilançosu — belge 7 pakette 7 kez saptı:**

| Paket | Belge dedi | Ölçüm | Sapma |
|---|---|---|---|
| #3 | 1342+988 ms | 126+61 ms | **14 kat fazla** |
| #4 | 4684 ms | 121–1276 ms | **4 kat fazla** |
| #5 | ~1000 ms | 2211 ms | 2 kat **az** |
| #6 | 1533 ms | ~300 ms (+ yarısı zaten çözülmüş) | 5 kat fazla |
| #7 | 4400 ms | **6163 ms** | 1,4 kat **az** |

Ve **üç pakette sözleşmedeki anahtar yanlıştı** (`p_source`, dönem, mod
parametreleri gözden kaçmış). Hepsi şema şişirmeden, **kapsam daraltarak**
çözüldü — Efendim'in *"karmaşıklaşmasın, hızlansın"* ilkesi.

⚠ **Kalan tek iş: Railway cron'ları.** `mood_pkg` ve `playlist_reco_pkg`
kurulmadı (diğer beşi 2026-07-31'de kuruldu ve doğrulandı).

##### ✅ `/gecmis` ÇÖZÜLDÜ (2026-07-30, commit `e42f9b1`, migration 0157+0158)

Hedef ~350 ms'ti. Sonuç:

| RPC | Önce | Sonra | Kat | Buffer |
|---|---|---|---|---|
| `history_top_tracks` | **8689 ms** 🔴 | **1398 ms** | 6,2× | 307.935 → 5.130 |
| `history_top_artists` | 1666 ms | **184 ms** ✅ | 9× | 25.399 → 7.113 |

⚠ **8689 ms — belgedeki 3205 ms'nin iki buçuk katı.** O rakam
`pg_stat_statements` **ortalamasıydı**; ağır kullanıcıda gerçek maliyet çok daha
yüksek. §11.1'in "ortalama vs en ağır" ayrımının bir örneği daha.

**Tek bir desen iki sorunu da çözdü: ÖNCE DARALT, SONRA ZENGİNLEŞTİR.**

`history_top_tracks`'ta `JOIN tracks` **`GROUP BY`ın içindeydi** — 100 bin
dinleme katalogla birleşiyor, 5 kolonluk geniş anahtarla gruplanıyor,
sıralanıyor, **en sonda** `LIMIT 50` uygulanıyordu. 8.313 şarkının kataloğu
okunuyordu; ekranda 50 tanesi görünsün diye.

`history_top_artists`'ta aynı hata farklı kılıkta: görsel alt-sorgusu
`LIMIT`ten **önce** çalışıyor, 2.571 sanatçı için görsel aranıyordu.

*Alegori:* Bütün kitapları masaya yığıp kapaklarını inceledikten sonra
"aslında ilk elli tanesi yeterliydi" demek.

**Ve bir yan bulgu: `artists.name` indekssizmiş.** Düzeltmeden sonra bile plan
`Seq Scan` gösteriyordu — 6.180 satır × 50 döngü = toplam okumanın **%76'sı**.
Tabloda yalnız `name_normalized` üzerinde indeks vardı.

⚠ `name_normalized` kullanılamazdı: eşleşen değer `tracks.artists[1]`'den
geliyor (**ham ad**) ve normalize kuralının birebir aynı olduğu doğrulanmadı —
yanlış eşleşme sanatçı görselini **yanlış kişiye** bağlardı.

**§12.4.2 uygulandı:** `idx_scan = 51`, `idx_tup_read = 51` → satır başına tam
1 okuma (öncesinde 6.180).

**Toplam indeks maliyeti (0155 + 0158): 344 kB.**

#### 🔧 Aşama 4 — Ölçek geldiğinde

| # | İş | Ne zaman |
|---|---|---|
| **11.9-A** | **`reactivate_small_artist_pending` — 31 günde 43 dk CPU** 🔴 | ⚠ Aşağıda |
| 7.4-A | `messages` kısmi indeksi | ~10k mesajda |
| 9.0-A | `export_jobs` kuyruk indeksi | Worker konusu |
| 11.4 | `tracks` seq scan | `tracks` 100 bin satırı geçince |

#### 🔴 Bulgu 11.9-A — `reactivate_small_artist_pending` (IV. tur, yeni)

⚠ **Bu bulgu belgenin ilk üç turunda GÖRÜLMEDİ** çünkü sayfa yolunda değil.
`scripts/perf-watch.sql`'in **ilk çalıştırmasında** ortaya çıktı — aracın kendini
daha yazıldığı gün doğrulaması.

| Ölçüm | Değer |
|---|---|
| Toplam CPU (31 gün) | **2600 saniye ≈ 43 dakika** 🔴 |
| Çağrı | 7253 |
| Ortalama | 358 ms |

**Projedeki en pahalı tek iş.** Kıyas: tüm sayfa RPC'lerinin en pahalısı
(`recap_listening_summary`) 1171 sn — bunun **yarısından az**.

**Neden önemli:** Cron işi, kullanıcıyı doğrudan bekletmiyor. Ama Rosso ile
worker **aynı Postgres'i paylaşıyor** (§11.4'te ölçülen 14 kat CPU oynaklığının
muhtemel kaynaklarından biri). Kullanıcının hissettiği yavaşlığın bir kısmı
buradan geliyor olabilir.

*Alegori:* Salonda kimse beklemiyor gibi görünüyor, ama mutfakta bir aşçı
durmadan aynı tencereyi karıştırıyor ve ocağın tamamını kaplıyor.

⚠ **Ölçülmedi:** Ne yaptığı, neden 7253 kez çağrıldığı, gerçekten gerekli olup
olmadığı. Bu tur kapsamı dışı — ama **kayda geçti.** İncelenmeden "gereksiz"
denmez (§4.1).

---

### 11.5.1 🔗 Bağımlılık grafiği — hangi düzeltme hangisini açığa çıkarır

⚠ **II. tur eklemesi.** Bu mantık belgede üç yerde ayrı ayrı uygulanıyordu
(4.6-A, 6.2-B, 1.8-A) ama tek yerde toplanmamıştı. En çok emek kaybettiren şey bu.

```
1.3-A / 4.3-A düzeltilmeden   →  0.2-A · 0.2-C · 4.6-A · 6.2-B ÖLÇÜLEMEZ
                                  (30–150 ms'lik kazançlar 3300 ms'nin gölgesinde)

4.3-A düzeltilirse            →  4.5-A'nın 948 ms'si ORTAYA ÇIKAR
                                  (ikisi BİRLİKTE yapılmalı)

6.2-A (Suspense) ✅ yapıldı   →  6.2-B'yi oransal olarak BÜYÜTÜR
                                  (4450 ms → 55 ms olunca 50 ms artık %90)

2.4-A tek başına              →  /taste'i hızlandırmaz (Kronotip devralır)
                                  2.3-A + 2.5-A ile birlikte anlamlı

Aşama 2 (Hastalık-T)          →  Aşama 3'ün CRON süresini belirler
                                  Önce yapılmazsa paketler geceyi taşıramaz

TÜM DB düzeltmeleri bitince   →  LOBİ (~250–600 ms) TEK darboğaz olur
                                  ⚠ ve o HİÇ ÖLÇÜLMEDİ (§11.6)
```

**Son satır kritik:** Sayfalar 50–350 ms'ye indiğinde geriye kalan **ağ turları**
belgenin tamamı kadar pay tutacak. Vercel ile Supabase'in **aynı bölgede** olup
olmadığı tek sorguyla öğrenilir; farklıysa tek bölge taşıması, listedeki tüm
işlerin toplamı kadar kazanç verebilir.

---

### 11.5.2 ⚠ Az örnekli ölçümler — güven aralığı notu

II. tur uyarısı: bazı ortalamalar **çok az çağrıya** dayanıyor ve belge onları
kesin sayı gibi kullanıyordu.

| Fonksiyon | Çağrı (31 gün) | Günlük | Güven |
|---|---|---|---|
| `get_journey_years` | 42 + 37 | **1–2** | 🟡 düşük |
| `mood_playlist` | 104 | 3 | 🟡 düşük |
| `get_playlist_recommendations` | 36+21+19 = **76** | 1–2 | 🟡 düşük |
| `user_genre_primary_counts` | 469 + 27 | 16 | 🟢 makul |
| `user_hourly_play_counts` | 224 | 7 | 🟢 makul |

Sistemde **3 gerçek kullanıcı** var; bu ortalamalar birkaç oturumun izidir.

⚠ **Özellikle öneri motoru incelenmeli:** Üç varyantı **2310 / 5583 / 6697 ms** —
bu dağılım gürültü gibi değil, **parametre bağımlılığı** gibi duruyor
(`p_mode='catalog'` vs `'personal'`, farklı playlist boyutları). Hangi
parametrenin pahalı olduğu **ölçülmedi**; Aşama 3'te paket şeması yazılmadan
önce ölçülmeli.

---

### 11.6 ⚠ Ölçülmesi gerekenler — bu belgede yapılmadı

Dürüstlük gereği: aşağıdakiler **tahmin veya bilinmeyen**, karar öncesi ölçülmeli.

| Konu | Neden ölçülmedi | Nasıl ölçülür | Öncelik |
|---|---|---|---|
| **Ağ turu süreleri** | Chrome kullanılmadı (Efendim'in tercihi) | Vercel fonksiyon logları | 🔴 Yüksek |
| **`user_genre_vectors` ≟ `user_genre_all_counts`** | Aynı veri mi, emin değilim (Bulgu 2.3-A) | İki kaynağı aynı kullanıcı için karşılaştır | 🟠 Paket geçişinin ön koşulu |
| **`mood_playlist` içi** | `EXPLAIN` alınmadı | Fonksiyon gövdesini ayıklayıp ölç | 🟡 |
| **`get_artist_detail` GIN indeksini kullanıyor mu** | Ölçülmedi (Bulgu 8.2) | `EXPLAIN ANALYZE` | 🟡 |
| **Playlist 1000 satır tavanı** | Ölçülmedi (Bulgu 6.2-C) | 1000+ şarkılı playlist testi | 🟡 |
| **`triggerUserRefresh` gerçekten kesiliyor mu** | Vercel logu gerekir (Bulgu 1.9-A) | Fonksiyon süre logları | 🟡 |
| **Hangi sanatçı sayfaları açılıyor** | Analitik yok (Bulgu 8.1-A) | Vercel analitiği | ⬜ |
| **Marketing sayfa trafiği** | Bot/kullanıcı ayrımı yok | Vercel analitiği | ⬜ |

**II. turda ölçülüp KAPANANLAR:**

| Konu | Sonuç |
|---|---|
| ~~Postgres konfigürasyonu~~ | ✅ Ölçüldü — `random_page_cost` zaten 1.1, `work_mem` suçlu değil (§11.4) |
| ~~Önbellek/disk baskısı~~ | ✅ İsabet **%100**, diskten okuma sıfır — sorun CPU |
| ~~`ANALYZE` tazeliği~~ | ✅ İstatistikler taze (28–29 Temmuz) |
| ~~Realtime WAL meşru mu~~ | ✅ Meşru — iki A·Canlı kullanım (§7.1) |

**III. turda ölçülüp KAPANANLAR** (Efendim'in onayıyla, 2026-07-30):

| Konu | Sonuç |
|---|---|
| ~~Vercel ↔ Supabase aynı bölgede mi~~ | 🔴 **HAYIR — yeni bulgu, aşağıda §11.6.1** |
| ~~`tracks` kapsayıcı indeksinin etkisi~~ | ❌ Hipotez çürütüldü — `tracks` payı %4, asıl maliyet `unnest` (§11.4) |
| ~~Öneri motorunun hangi parametresi pahalı~~ | ✅ **Playlist boyutu** (doğrusal) + `p_mode`; `p_limit` **etkisiz** (aşağıda §11.6.2) |
| ~~Cron kullanıcı geçiş maliyeti~~ | ✅ **~0 ms** — kullanıcı listesi anında dönüyor (§Çerçeve) |
| ~~`refresh_user_taste` kullanıcı başına maliyeti~~ | ✅ **505 ms** (505 çağrı) — II. turdaki 5107 ms, 2 örneklik hatalı ölçümdü |

---

### 11.6.1 🔴 YENİ BULGU — Vercel ile Supabase ayrı kıtalarda

⚠ **III. turun en önemli bulgusu.** Bu belge boyunca tüm ölçümler *veritabanının
içinde* yapıldı. Ama uygulamanın ödediği fatura buna ek bir kalem içeriyor.

| Katman | Bölge | Ölçüm |
|---|---|---|
| **Vercel** (Next.js sunucusu) | `iad1` — **Washington D.C., ABD** | `get_deployment` API'si |
| **Supabase** (Postgres) | `2a05:d01c:…` — **Frankfurt, Almanya** | `inet_server_addr()` + DNS |

**Her sorgu Atlantik'i geçiyor.** Tipik ABD-doğu ↔ Frankfurt gidiş-dönüşü
**~90–110 ms**. Bu, sorgunun kendisine **ek**.

*Alegori:* Mutfak Frankfurt'ta, garson Washington'da. Yemek 5 dakikada pişse bile
garson her tabak için okyanusu geçiyor. Ve garson **her sorgu için ayrı gidiyor** —
menüyü sormak için bir sefer, siparişi vermek için bir sefer daha.

**Neden bu kadar önemli:** Belge boyunca "N ağı turu" diye saydığımız her tur
bu bedeli ödüyor. Bölüm 0'daki sayılara bakın — dashboard layout'u 4 tur atıyordu
(Aşama 1'de `Promise.all` ile 1'e indi). Ama hâlâ:

| Sayfa | Seri tur sayısı | Yalnız coğrafya bedeli |
|---|---|---|
| `/dashboard` | ~10 sorgu (çoğu paralel) | ~100–200 ms |
| `/playlists/[id]` | 3 aşama → 1'e indi ✅ | ~100 ms |
| Her dashboard sayfası | min. 2 (auth + veri) | **~200 ms taban** |

**Çözüm — üç seçenek, hiçbiri kod değişikliği değil:**

| Seçenek | Etki | Risk |
|---|---|---|
| **Vercel bölgesini `fra1`'e taşı** | ⭐ Ağ turu ~100 ms → **~5 ms** | Düşük — proje ayarı; Türkiye kullanıcısına da Frankfurt daha yakın |
| Supabase'i `us-east-1`'e taşı | Aynı kazanç | 🔴 Yüksek — veri taşıma, kesinti |
| Olduğu gibi bırak | — | Paketleme sonrası **kalan tek darboğaz bu olur** |

> **✅ KARAR — Efendim, 2026-07-30: *"taşınsın"***

**Uygulandı:** Repoya `vercel.json` eklendi (proje daha önce hiç bölge ayarı
tutmuyordu — `iad1` Vercel'in **varsayılanıydı**, bilinçli bir seçim değildi):

```json
{ "regions": ["fra1"] }
```

Ayar panelde değil **repoda** tutuluyor: git geçmişinde kayıtlı, gözden geçirilebilir
ve tek `revert` ile geri alınabilir. Dosyaya gerekçe notu da yazıldı — ileride biri
değiştirmeye kalkarsa önce Supabase bölgesine bakması gerektiğini görecek.

⚠ **Bağlayıcı kural:** Vercel bölgesi ile Supabase bölgesi **birlikte** değişir.
Biri taşınırsa diğeri de taşınmalı; ayrı kalmaları bu bulgunun tekrarıdır.

**Beklenen etki (henüz ölçülmedi):** Her ağ turundan ~90–110 ms. Kullanıcının
gördüğü kazanç sayfanın **seri** tur sayısıyla çarpılır — Aşama 1'de tur sayılarını
zaten düşürmüştük, bu ikisi birbirini güçlendirir.

**Doğrulama — dağıtım sonrası:** `get_deployment` çıktısındaki `regions` alanı
`["fra1"]` göstermeli. Gerçek kazanç Vercel fonksiyon loglarından ölçülecek
(§11.6'daki "ağ turu süreleri" maddesi hâlâ açık).

---

### 11.6.2 ✅ Öneri motoru — hangi parametre pahalı (ölçüldü)

Aynı kullanıcı, aynı oturumda, guard `set_config` ile taklit edilerek:

| Senaryo | Süre |
|---|---|
| personal · **201 şarkılık** playlist · limit 5 | **6485 ms** |
| personal · **100 şarkılık** playlist · limit 5 | **3459 ms** |
| catalog · 201 şarkılık · limit 5 | 2986 ms |
| catalog · 100 şarkılık · limit 5 | 1387 ms |
| personal · 201 şarkılık · **limit 24** | 2514 ms |

**Üç sonuç:**

1. **Playlist boyutu asıl sürücü — doğrusal.** 100→201 şarkı: personal 1,9×,
   catalog 2,2×. Paket tasarımı **playlist başına** anahtarlanmalı ve büyük
   playlist'ler için delta düşünülmeli.
2. **`p_mode` ikinci sürücü.** `personal` `catalog`'un ~2,2 katı — çünkü
   `play_events`'e (333 bin satır) dokunuyor, `catalog` dokunmuyor.
3. **`p_limit` ETKİSİZ.** 5 → 24'te süre *düştü* (6485 → 2514) — bu kazanç değil,
   §11.4'teki CPU oynaklığı. **Bu, §5.2-A'da düzelttiğimiz "limit suçlu değil"
   dersinin ikinci bağımsız kanıtı.**

⚠ Ayrıca `artist_tr` CTE'si ölçüldü: **95 ms**, tüm katalogu (31.631 satır)
sanatçıya göre gruplayıp regex çalıştırıyor — **her iki modda da**, playlist'ten
bağımsız. Paketlenirse veya kullanıcıdan bağımsız bir tabloya alınırsa her
çağrıdan 95 ms düşer. Küçük ama bedava.

---

### 11.7 ✅ Ürün kararları — Efendim, 2026-07-30 (KARARA BAĞLANDI)

Dördü de cevaplandı. Bunlar bağlayıcıdır; uygulama turunda tekrar sorulmaz.

#### ✅ 1. Kayan pencere tazeliği — kabul edilebilir

> *"Kullanıcı cron gece koşacağı için o koşudan sonraki en güncel şeyi görür.
> Bu çoğu sayfada zaten yeter. Yani kabul edilebilir."*

**Sonuç:** Paketler gece cron'unda üretilir; kullanıcı **son cron koşusundaki
hâli** görür. Gün içi dinlemeler hafta/ay toplamına ertesi gün yansır.
"Dün akşama kadar" gibi bir ara çözüm **aranmayacak** — gereksiz karmaşıklık.

⚠ İstisna: A·Canlı sınıfı komponentler (Son Dinlenenler, Journey "Bugün",
okunmamış mesaj) bu kuralın dışında, canlı kalır.

#### ✅ 2. ZIP işleme akışı — hammadde önce, işleme sonra + kullanıcıya bilgi

> *"ZIP biter, yani hammadde DB'ye yüklenir. Ondan sonra bizim dediğimiz o
> hammaddeyi işleme kısmı, kullanıcıya 'verilerin yüklendi, şu kadar kayıt,
> müzik geçmişin analiz ediliyor' şeklinde gösterilir."*

**Sonuç — iki ayrı aşama, ikisi de kullanıcıya görünür:**

```
AŞAMA 1  ZIP → play_events (hammadde)      → "Verilerin yüklendi · 124.371 kayıt"
AŞAMA 2  hammadde → komponent paketleri     → "Müzik geçmişin analiz ediliyor…"
AŞAMA 3  paketler hazır                     → sayfalar tak diye açılır
```

Yani paket üretimi ZIP yükleme süresine **eklenmez**; ZIP bitince kullanıcı
"yüklendi" bilgisini alır, analiz arka planda sürerken durum gösterilir.
Bu, Bulgu 4.5-A'nın (ilk açan 948 ms öder) yapısal çözümü.

#### ✅ 3. Mood playlist'leri — sabit 50, ürün kararı olarak

> *"Ben zaten Rosso'nun kullanıcıya hazırladığı bu playlist'lerin her birinin
> 50 adet olmasını istiyorum. Yani fix ve sabit 50 şarkı gösterilebilir,
> sorun yok."*

**Sonuç:** 50 yalnız kartta yazan bir sayı değil, **ürün tanımı** — her mood
playlist'i 50 şarkı içerir. `getMoodPlaylist` limiti her yerde 50 olur
(`/mood/[key]` 40→50, `create-playlist` 40→50). "En fazla 50" gibi bir ifade
gerekmez; hedef 50 şarkı üretmek.

⚠ Uygulama notu: `mood_playlist` RPC'si az verili kullanıcıda 50'den az
döndürebilir. Bu bir hata değil, veri azlığı — kart yine "50 şarkı" der
(ürün tanımı), liste elindekini gösterir.

#### ✅ 4. Bayatlık görünürlüğü — GÖSTERİLMEYECEK

> *"Hayır, kullanıcı neyin ne kadar taze olduğunu görmemeli. Hem zaten o bile
> bir hesaptır, işi daha da karışık hâle getirmesin."*

**Sonuç:** `FreshnessBar` deseni paketlenmiş bölümlere **yayılmayacak.** Paket
başına "en son şu zaman güncellendi" bilgisi ne tutulacak ne gösterilecek.

**Gerekçe (Efendim'in vurgusu):** Tazelik göstergesinin kendisi de bir hesap ve
ek karmaşıklık. Amaç sadeleştirmek; her bölüme zaman damgası eklemek ters yönde
çalışır.

⚠ Bu, mevcut `FreshnessBar`'ı (dashboard'daki "2 sa önce" — Spotify senkron
zamanı) **kaldırmak anlamına gelmez.** O, platform bağlantısının tazeliğini
gösteriyor ve yerinde kalır. Karar, **yeni** paketlere tazelik göstergesi
eklenmemesiyle ilgili.

---

### 11.8 Belgenin sonucu

Şikayet ettiğiniz yavaşlığın kök nedeni **tek tek yavaş sorgular değil, mimari bir
uyumsuzluk.** Daha önceki Lighthouse turlarının yetersiz kalması bundan: frontend
tarafında kırpılacak bir şey yoktu, sorun sunucunun veriyi her seferinde yeniden
üretmesiydi.

Ve çözüm **yeni bir şey icat etmek değil** — projede zaten çalışan üç örneği
(`recap_refresh`, `match_batch`, `taste_refresh`) kalan yüzeylere yaymak.

**Ölçülen toplam potansiyel — sayfa sayfa, dürüst hedefler** (II. turda düzeltildi;
ilk turdaki "hepsi 50–250 ms" vaadi `/gecmis`'i kapsamıyordu):

| Sayfa | Bugün (ortalama) | Hedef | Nasıl |
|---|---|---|---|
| `/playlists/[id]` | 4400 ms | **~55 ms** ✅ | Aşama 1'de yapıldı (Suspense) |
| `/journey` | 3300 ms | **~50 ms** | Aşama 3 · paket + cron |
| `/gecmis` | 3205 ms | **~350 ms** ⚠ | Yalnız Aşama 2 (Hastalık-T); **paketlenemiyor** |
| `/profile` · `/u/…` | 1814 ms | **~50 ms** | Aşama 3 · paket |
| `/mood` | 1533 ms | **~0 ms** ✅ | Efendim'in kararı (sabit 50) |
| `/dashboard` | 1050 ms (en ağır 4700) | **~50 ms** | Aşama 3 · paket |
| `/taste` | 1050 ms | **~150 ms** | Aşama 3 · üç paket birlikte |

⚠ **Ve bu hedeflere ulaşıldığında yeni darboğaz lobi olur** (~250–600 ms, Bölüm 0)
— ki o **hiç ölçülmedi.** Vercel↔Supabase bölge kontrolü, tüm bu işlerin toplamı
kadar önem taşıyabilir (§11.5.1).

---

## Bölüm 12 — Uygulama Sözleşmesi

⚠ **II. tur eklemesi.** Belge teşhis olarak tamamdı; eksik olan **uygulama
sözleşmesiydi.** 15+ düzeltme uygulanacaksa her birinin nasıl doğrulanacağı ve
**eski yolun ne zaman söküleceği** yazılı olmalı.

### 12.1 Neden bu bölüm var — 2.4-A'nın dersi

Bulgu 2.4-A'nın hikâyesi: "Dönemsel Evrim" bölümü 18 Temmuz'da kaldırıldı,
ama onu besleyen `user_era_shift` RPC'si **kaldı ve 8 ay boyunca her Taste
açılışında 1412 ms yedi.**

Aynı hata bugünkü planda tekrarlanmaya hazır: `user_genre_primary_counts`,
`user_hourly_play_counts`, `get_journey_years` paketlendikten sonra **silinecek**
diye hiçbir yerde yazılı değil. Yazılmazsa ölü kod canlı maliyet üretmeye devam eder.

### 12.2 Her düzeltme için zorunlu satır

Uygulama turunda her iş için bu altı alan doldurulur:

| Alan | Neden gerekli |
|---|---|
| **ID · dokunulan dosya/migration** | Ne değişecek |
| **Doğrulama sorgusu** | Eski yol ile yeni yolun **aynı sayıyı** döndürdüğü nasıl kanıtlanacak |
| **Öncesi / sonrası ölçüm** | Vaat edilen kazanç gerçekleşti mi |
| **Sökülen eski yol** | Hangi RPC/kolon/çağrı silinecek — *boş bırakılamaz* |
| **Geri alma** | Bozulursa ne yapılacak |
| **Tazelik sınıfı** | A/B/C/D — paket mi, indeks mi, sabit mi |

**Doğrulama kolonu EVRENSEL olmalı.** Belge bunu ilk turda yalnız 2.3-A için
istiyordu (`user_genre_vectors` ≟ `user_genre_all_counts`). Ama **her paket
geçişi aynı riski taşıyor**: 3 gerçek kullanıcı için eski sorgu ile yeni paket
yan yana koşturulup çıktı karşılaştırılmadan **eski yol silinmemeli.**

### 12.3 Emekliye ayrılacak RPC'ler — paketleme sonrası

Bu tablo, 2.4-A'nın tekrarlanmaması için **bağlayıcıdır.**

| Paket geldiğinde | Emekliye ayrılacak | Bugünkü maliyeti | Başka çağıran var mı? |
|---|---|---|---|
| ✅ `user_stats_pkg` | `user_genre_primary_counts` · `recap_listening_summary` **sayfa yolundan** çıktı | 121–1276 / 17 ms | ⚠ **SİLİNMEDİ** — Faz 2 (`p_source='api_realtime'`) hâlâ kullanıyor. Dashboard **ve** Profil ikisi de geçti ✅ |
| ✅ `user_pattern_pkg` | `recap_hourly_pattern` · `recap_platform_breakdown` **sayfa yolundan** çıktı | 126 / 61 ms | ⚠ **SİLİNMEDİ** — dönemli çağrılar: `/api/analytics/listening-pattern` + `/api/analytics/recap` (mobil). `user_hourly_play_counts` zaten paket #2'de çıkmıştı |
| `user_taste_pkg` | `user_genre_all_counts` | 1047 ms | Taste |
| `journey_year_pkg` | `get_journey_years` · `get_journey_year_covers` | 3303 / 171 ms | Journey |
| ✅ `user_period_pkg` | `recap_top_tracks` · `recap_top_artists` **`alltime` yolundan** çıktı | 2211 / 1424 ms | ⚠ **SİLİNMEDİ** — hafta/ay/yıl (6–55 ms) ve Faz 2 hâlâ kullanıyor |
| ✅ `playlist_reco_pkg` | `get_playlist_recommendations` **`personal` sayfa yolundan** çıktı | 6163 ms | ⚠ **SİLİNMEDİ** — `catalog` (Faz 2) + "yenile" aksiyonu kullanıyor |
| ✅ `mood_pkg` | `mood_playlist` **sayfa yolundan** çıktı | ~300 ms | ⚠ **SİLİNMEDİ** — `/api/mood/create-playlist` kullanıyor (Spotify'a yazıyor, bayat olamaz) |
| **Aşama 1'de yapıldı** | `user_era_shift` **sayfa yolundan** çıktı ✅ | 1412 ms | ⚠ `/api/analytics/taste` hâlâ kullanıyor → **SİLİNMEDİ** |

⚠ **`getEraShift` örneği doğru davranışı gösteriyor:** Sayfa ucuz yola geçti ama
RPC silinmedi, çünkü mobil API onu kullanıyor. **Silmeden önce her zaman
`grep` ile tüm çağıranlar aranmalı.**

### 12.4 Paket sözleşmesi — ✅ TAMAMLANDI (2026-07-31)

⚠ Bu tablo boş bırakılsaydı 7 paket **7 farklı tasarım kararıyla** doğardı.
Doldurulması Aşama 3'ün ön koşuluydu.

**Yedi alandan dördü ölçümle kendiliğinden çözüldü, üçü Efendim'in kararı.**

#### A. Tüm paketler için geçerli kurallar (bağlayıcı)

| Alan | Karar | Kaynak |
|---|---|---|
| **Paket yoksa davranış** | **"hazırlanıyor"** — asla canlı hesap | Efendim, §11.7-2 |
| **`is_test` politikası** | **üret, tazeleme** — cron test profiline dokunmaz | Efendim, §Çerçeve |
| **Faz politikası** | Faz geçişi **ilk üretimi tetikler**; modül **üretim bitince** açılır | Efendim, §Çerçeve |
| **`incognito_mode`** | **Her pakette zorunlu süzgeç** (`pe.incognito_mode = false`) | Gizlilik — donmuş veride hata kalıcı olur |
| **Saat dilimi** | **`Europe/Istanbul`** damgası şemada | UTC'ye düşerse ısı haritası sessizce 3 saat kayar |
| **KVKK** | ✅ **Otomatik — ek kod YOK** | Ölçüldü: purge `auth.users` CASCADE'ine dayanıyor (`account_purge_runner.py`) ve mevcut 6 paket tablosunun **hepsi** `ON DELETE CASCADE` taşıyor. Yeni tablolar aynı deseni kullanmak **zorunda** |

⚠ **KVKK'nın tek şartı:** her paket tablosu `user_id uuid references auth.users(id)
on delete cascade` taşımalı. Taşımazsa silinen kullanıcının türetilmiş verisi
geride kalır ve **kimse fark etmez.**

#### B. Paket bazlı sözleşme

| # | Paket | Anahtar | Tazelik | Toplanabilir mi | Kim yazar |
|---|---|---|---|---|---|
| 1 | ✅ `playlist_reco_pkg` | `user × playlist` (**yalnız `personal` mod**; `catalog` + "yenile" RPC'de kalır) | B · Günlük | ❌ tam hesap | cron (**yalnız son 30 günde açılanlar** — 0172 `last_viewed_at`) |
| 2 | `journey_year_pkg` | `user × yıl` | **C · Aylık** | ❌ tam hesap | cron (**yalnız açık yıl**) · faz geçişi |
| 3 | `user_taste_pkg` | `user` | B · Günlük | ❌ tam hesap | cron · faz geçişi |
| 4 | ✅ `user_pattern_pkg` | `user` (**yalnız `alltime`** — dönemli çağrılar RPC'de kalır) | B · Günlük | ⚠ delta **mümkün ama YAZILMADI**: tam hesap 187 ms, altyapı bu fiyata değmez | cron · faz geçişi |
| 5 | ✅ `user_stats_pkg` | `user` (**yalnız Faz 3+** — Faz 2 `p_source` yolu RPC'de kalır) | B · Günlük | ❌ **delta YAZILMADI**: ürünü tekil sayımlar, §12.4-C'nin "tekil sayımlar toplanamaz" uyarısı bunu çürütüyor | cron · faz geçişi |
| 6 | ✅ `mood_pkg` | `user × mood` (5 sabit) — **yalnız sayfa; `create-playlist` RPC'de kalır** | B · Günlük | ❌ tam hesap | cron · faz geçişi |
| 7 | ✅ `user_period_pkg` | **`user`** (tek satır — ölçüm `user × dönem`'i çürüttü: hafta/ay/yıl 6–55 ms, RPC'de kalır) | B · Günlük | ❌ **delta YAZILMADI**: top-N sıralaması + tekil sayımlar toplanamaz | cron · faz geçişi |

#### C. Efendim'in üç kararı — gerekçeleriyle

**① Journey: kapanmış yıl DONAR, açık yıl AYLIK tazelenir**

> *"Bence içinde bulunduğumuz yıl bile her gün tazelenmeye ihtiyaç duymuyor.
> Aylık bile yeter; sadece 'bugün' kısmı günlük tazelenir zaten."*

Ölçüm kararı destekliyor: kapalı yılların son kaydı **hep 31 Aralık** —
2025, 2024, 2023... hiçbiri değişmiyor.

| Yıl | Durum | Tazelik |
|---|---|---|
| 2026 (açık) | Büyüyor | **Aylık** |
| 2025 ve öncesi | Donmuş (son kayıt 31 Ara) | **Bir kez, sonra hiç** |
| "Bugün" kartı | Canlı | **A · Canlı** — `get_journey_last_played`, zaten paketlenmiyor |

**Cron etkisi ölçüldü:** Kullanıcı başına ayda 1 paket →

| Kullanıcı | Günlük paket |
|---|---|
| 3 (bugün) | **0,1** |
| 1.000 | 33 |
| 10.000 | **333** (~18 dk) |

⚠ Bu karar Journey'i **cron sorunu olmaktan çıkardı.** Günlük tazeleme
seçilseydi 10.000 kullanıcıda günde 10.000 paket olurdu — 30 kat fazla.

⚠ **Tek risk:** Geçmişe dönük ZIP yüklenirse kapalı yıl paketi bayat kalır.
Çözüm: ZIP işleme sonu **etkilenen yılların** paketini geçersiz kılar
(faz geçişi tetikleyicisiyle aynı kapı).

**② Dashboard "Dinlemelerim": delta (kayan pencere)**

Efendim'in özgün tarifi: *"son günü ekle, 1 hafta/1 ay'dan 1 gün eski olan
günü sil."*

| Pencere | Delta işlemi |
|---|---|
| Tüm zamanlar | eski toplam **+ bugün** |
| Yıl / Ay | + bugün, − pencereden çıkan gün |
| Hafta | + bugün, − 8 gün öncesi |

**Ölçüm:** Canlı API günde **~62 satır** ekliyor (7 günlük ortalama).
Delta 124 bin satır değil o 62 satırı işler — **2.000 kat az iş.**

⚠ **Şart:** Paket **birleştirilebilir ara ürün** tutmalı (§"Paket ne tutmalı").
Süre toplanabilir ✅ ama **tekil sayımlar toplanamaz** — bunun için gün bazlı
`track_id` kümesi veya HyperLogLog benzeri bir yapı gerekir. Aksi hâlde
"kaç farklı şarkı" değeri sessizce şişer.

**③ Playlist önerisi: yalnız son 30 günde açılanlar**

| | Değer |
|---|---|
| Toplam playlist (3 kullanıcı) | **113** |
| Hepsine paket üretilse | 113 × ~4,5 sn ≈ **8,5 dakika** |
| Son 30 günde açılanlar | ~15 → **~70 saniye** |

Açılmamış bir playlist'e girilirse *"hazırlanıyor"* görünür, gece hazır olur —
A grubundaki bağlayıcı kuralla uyumlu.

⚠ **Gereken altyapı:** Playlist açılışını kaydeden bir alan
(`playlists.last_viewed_at`). Bugün **YOK** — paketle birlikte eklenecek.

#### D. Kim okur / emekli ettiği RPC

§12.3'teki emeklilik tablosundan gelir; paket yazılırken oradan işlenir.

### 12.4.3 Görsel paketin bir ALANIDIR — Kat-1 kuyruğu (2026-08-05)

**Kural (Efendim):** *"Görsel ayrı bir dolgu işi değil, paketin bir alanı.
Paket üretilirken görseli de içine girer."*

Paket `image_url` taşırsa UI `<CoverArt src=…>` yolundan gider: **hiç istek
atmadan** boyar. Taşımazsa lazy yola düşer — görsel DB'de olsa bile en az bir
HTTP gidiş-dönüş. "DB'de kayıtlı" yeterli değil, **pakette gelmiş olmalı**.

| Paket | `image_url` |
|---|---|
| `user_period_pkg.top_tracks` / `.top_artists` | ✅ (migration 0214) |
| `journey_year_pkg.covers` · `mood_pkg` | ✅ |
| `user_taste_pkg` | — tür/saat verisi, görsel istemiyor |

**Aday kuyruğu — kör katalog DEĞİL** (migration **0221**):

```
paket_gorsel_adaylari_track(p_limit)     → {id, spotify_id}
paket_gorsel_adaylari_sanatci(p_limit)   → {id, name, bridge_track_spotify_id}
```

Bunlar `cover_backfill_runner` / `artist_image_backfill_runner`'ın
**varsayılan** aday kaynağıdır. Eski kör RPC'lerle birebir aynı dönüş şeklini
korurlar — runner mantığı (250ms geçit, `is_blocked`, 429'da durma) değişmedi.

⚠ **Neden dar kuyruk:** ölçüldü (2026-08-05) — kör kuyruk **25.948** track
döndürüyordu; runner günlerce dolaşıp Spotify cezası yiyor, paketlerdeki
gerçek eksikler bekliyordu. Kat-1 kuyruğu **61** satır: tek turda biter.

⚠ **Gerileme riski:** iki kuyruk aynı şekli döndürdüğü için varsayılanın
sessizce kör kuyruğa dönmesi hiçbir testi kırmazdı. 3 koruma testi bunu
kapatıyor (`test_cover_backfill_runner.py`, `test_artist_image_backfill_runner.py`).

⚠ `artists` tablosunda **`spotify_id` sütunu YOK** — sanatçı görseli ancak bir
şarkısı üzerinden (`bridge_track_spotify_id`) bulunur.

### 12.4.1 ⚠ "Yeşil build" commit'in derlendiğini KANITLAMAZ

⚠ **Bu ders bu belgenin kendi uygulama turunda, canlıda öğrenildi (2026-07-30).**

Aşama 1 commit'i (`04b977f`) `npm run build` EXIT 0 verdikten sonra atıldı.
Production'da **derlenmedi.** Sebep:

| | |
|---|---|
| `layout.tsx` (commit'te ✅) | `refreshPlatformTokensIfNeeded` import ediyordu |
| `token-refresh.ts` (commit'te ❌) | Fonksiyonun bulunduğu dosya, "başkasının işi" diye dışarıda bırakılmıştı |

**Lokal build geçti çünkü disk her iki dosyayı da görüyordu. Vercel yalnız
commit'lenenleri görür.**

*Alegori:* Evde prova ettiniz, her şey yerindeydi. Sahneye çıkarken yalnız
valizdekileri götürdünüz — ve piyano evde kaldı.

**Bağlayıcı kural — çalışma ağacı karışıkken commit atarken:**

1. Sahnele (`git add`)
2. **Sahnelenmemiş kod dosyalarını listele:**
   ```bash
   git status --short | grep -E "^( M|\?\?)" | grep -E "\.(ts|tsx|js|jsx|css)$"
   ```
3. Her biri için sor: **commit'lediğim dosyalardan biri buna bağlı mı?**
   (import, tip, RPC adı — `grep` ile ara)
4. Bağlıysa ya birlikte commit'le ya ikisini de dışarıda bırak — **ayırma**

⚠ Aynı hata **iki dağıtım** bozdu: benim commit'im ve hemen ardından gelen
Journey commit'i. Bir eksik dosya, sonraki masum commit'i de kırar — çünkü
kırık `main` üzerine bina ediyor.

**Bu kural §12.2'deki her düzeltme satırı için geçerlidir.** Paketleme turunda
7 paket × (migration + RPC + okuma katmanı + tip dosyası) commit'lenecek;
bağımlılık zinciri buradan çok daha uzun olacak.

### 12.4.2 ⚠ "İndeks eklendi" ≠ "indeks kullanılıyor"

⚠ **Uygulama turunda canlıda öğrenildi (2026-07-30, migration 0155 → 0156).**

Kısmi indeks eklendi, doğrudan sorguda **302 kat** kazandırdı. Ama ürünün
gerçekten kullandığı yolda — RPC üzerinden — **hiç devreye girmedi**:

| Çağrı biçimi | Süre |
|---|---|
| RPC ile (`p_source` parametresi) | 411 ms ❌ |
| Aynı sorgu, sabit yazılmış hâli | 7,6 ms ✅ |

Sebep: kısmi indeksin yüklemi `WHERE source = 'api_realtime'` bir **sabit**;
RPC'deki `(p_source IS NULL OR pe.source = p_source)` ise **değişken**.
Planlayıcı değişkenin sabite eşit olacağını kanıtlayamaz, indeksi eler.

**Bağlayıcı kural — her indeks/RPC düzeltmesinde:**

1. İndeksi ekle
2. `EXPLAIN ANALYZE` ile **doğrudan sorguyu** ölç
3. ⚠ **`EXPLAIN ANALYZE` ile ÜRÜNÜN ÇAĞIRDIĞI YOLU ölç** — RPC ise RPC'yi
4. Plan çıktısında indeks **adını** ara. Yoksa iş bitmemiştir
5. Süre kadar `Rows Removed by Filter` satırına da bak — kaybolmalı

**Bu, §12.2'deki "sökülen eski yol" sütununun ikizidir.** Orada soru *"eski yol
kaldı mı"*, burada *"yeni yol gerçekten kullanılıyor mu"*. İkisi de "yapıldı"
demeden önce **kanıt** ister.

⚠ Aynı ders paketleme turunda daha pahalıya patlar: paket tablosu yazılır, cron
doldurur, sayfa hâlâ eski RPC'yi çağırıyor olabilir — ve **hiçbir test bunu
yakalamaz** çünkü sonuç doğrudur, yalnız yavaştır. `scripts/perf-watch.sql`
(§12.5) tam bu yüzden var.

### 12.5 🔔 Regresyon alarmı — bu belgenin bayatlamaması için

⚠ **Uygulama turundan sonraki İLK iş bu olmalı.**

Belgenin kendi bulguları gerekçesi: 2.4-A **8 ay** yaşadı, `identity_blurb` kolonu
hiç yazıcısı olmadan aylarca durdu. İnsan denetimi bunları yakalamıyor.

**Çözüm — repoya tek SQL dosyası:**

```sql
-- scripts/perf-watch.sql  (haftalık çalıştırılır)
select
  round(mean_exec_time::numeric,1) as ort_ms,
  calls,
  round((calls / greatest(extract(day from now() - stats_reset),1))::numeric,0) as gunluk,
  substring(query from 'public"\."([a-z_]+)"') as rpc
from pg_stat_statements, pg_stat_statements_info
where calls > 20 and mean_exec_time > 200
order by mean_exec_time desc
limit 20;
```

Bu tek sorgu, paketlere geçildikten sonra **"hangi sorgu hâlâ canlı hesap
yapıyor"** sorusunu sürekli sorulabilir hâle getirir. 200 ms üstü bir RPC
listede beliriyorsa ya paketlenmemiş ya da paket bozulmuş demektir.

**Eşik önerisi:** `mean_exec_time > 200 ms` **ve** `calls > 20`. Bu iki filtre,
tek seferlik ölçüm gürültüsünü eler.

---

## İlerleme

| Bölüm | Durum |
|---|---|
| ⭐ Çerçeve · Tazelik bütçesi + Komponent paketleri | ✅ Efendim'in iki kararı + ölçümle doğrulandı |
| 0 · Ortak kabuk | ✅ yazıldı + ölçüldü (karar alındı) |
| 1 · `/dashboard` | ✅ yazıldı + ölçüldü |
| 2 · `/taste` | ✅ yazıldı + ölçüldü |
| 3 · `/recap` + `/recap/[period]` | ✅ yazıldı + ölçüldü |
| 4 · `/journey` | ✅ yazıldı + ölçüldü (cron sorusu cevaplandı) |
| 5 · `/gecmis` · `/mood` · `/mood/[key]` | ✅ yazıldı + ölçüldü (karar alındı) |
| 6 · `/playlists` · `/playlists/[id]` | ✅ yazıldı + ölçüldü |
| 7 · Sosyal (4 sayfa) | ✅ yazıldı + ölçüldü (Realtime şüphesi kapandı) |
| 8 · Detay (3 sayfa) | ✅ yazıldı + ölçüldü |
| 9 · Ayarlar (6) · onboarding · auth | ✅ yazıldı + ölçüldü |
| 10 · Marketing (6 sayfa) | ✅ yazıldı + ölçüldü |
| 11 · Çapraz bulgular + öncelik | ✅ yazıldı · **II. turda revize** |
| 12 · Uygulama sözleşmesi | ✅ **II. turda eklendi** |

**Kapsam: 37 sayfanın tamamı.** Ölçüm: `pg_stat_statements` (31 günlük gerçek
trafik) + `EXPLAIN ANALYZE` (canlı DB) + kod okuması.

---

## Revizyon geçmişi

### IV. tur — 2026-08-02 (uygulama turu · gece oturumu)

Belgedeki açık maddeler **yeniden ölçüldü** (§6.1: belge nereye bakacağımı
söyler, ne bulacağımı değil). Sonuç: iki madde çoktan kapanmış, üç yeni iş
çıktı.

**✅ Belgede "uygulanmadı" yazan ama ÇOKTAN YAPILMIŞ iki madde**

| Madde | Gerçek durum |
|---|---|
| **0.1-A** middleware çerez kapısı | `hasAuthCookie()` kodda — damga bayatmış |
| **5.1** `/mood` sabit `track_count` | Uygulanmış; sayfa DB'ye hiç gitmiyor |

**🔧 Ölçümle bulunan ve düzeltilen üç iş**

| İş | Ölçüm | Sonuç |
|---|---|---|
| `reactivate_small_artist_pending` (0194) | 387 ms · 8.067 çağrı · **52 dk CPU/34 gün** | **22 ms** · pending yoksa 0,144 ms |
| `/profile` dinleme dakikası (0195) | `recap_listening_summary` 1.262 ms · 777 çağrı | Paketten okunuyor · sayfa 0 sorgu |
| Mobil journey yıl kartları | `get_journey_years` **3.604 ms** | `journey_year_pkg` · web'de 0,13 ms |

**🔴 En değerli bulgu — paketleme "bitti" sanılmıştı ama bir tüketici geride
kalmıştı.** Web `journey_year_pkg`'e 31 Temmuz'da geçmiş; **mobil aynı ağır
RPC'yi çağırmaya devam ediyordu**. Belgedeki paket tablosu (§12) her satırda
"başka çağıran var mı?" diye soruyor — o sütun `journey_year_pkg` satırında
boştu. Soru sorulmuş ama cevaplanmamış.

**⚠ Kendi hatam, kayda geçsin:** `reactivate_small_artist_pending`'i
düzeltirken önce korelasyonlu alt sorgu yazdım — *"daha az satır tarar"* diye
**varsaydım, ölçmeden**. Sonuç **12.803 ms**, yani 450 kat yavaşlama (1.576
sanatçının her biri için ayrı `Seq Scan`). JOIN'e çevirince 22 ms. Bu belgenin
kendi §11.5.2 uyarısının bir kez daha doğrulanması.

**🟢 Alarm gibi görünüp ölçümde eleneni de yazayım:** `pipeline_runs` tablosu
**%85,4 sıralı tarama** yapıyor (22.305 satır). İndeks eksikliği sandım;
doğru indeksler zaten varmış. Toplam maliyet 34 günde **10 saniye** —
kovalamaya değmez. Yüksek oran tek başına sorun değildir.

**Kalan açık kalem:** `reactivate_small_artist_pending` artık ucuz ama hâlâ
**boşa çalışıyor** — 1.576 pending sanatçının hiçbiri 5-track eşiğini geçmiyor
(1.164'ü tek track'li). Kalıcı çözüm: ayrı `run_type` ile gerçek zamanlama ya
da olay tabanlı tetikleme. Kod tarafında "günde bir" denendi ve vazgeçildi
(gerekçe `genre_runner.py`'de: `pipeline_runs`'tan okunan koşul işi sessizce
tamamen durduruyordu).

### III. tur — 2026-07-30 (Efendim'in 4 kararı + 4 ölçüm onayı)

Efendim §11.6'daki açık ölçümleri onayladı ve bekleyen kararları verdi. **Ölçüm
sonuçları belgenin kendi iddialarından ikisini çürüttü.**

**✅ Efendim'in verdiği 4 karar:**

| Karar | İçerik |
|---|---|
| **`is_test`** | Test profilleri **statik** — paket bir kez üretilir, cron tazelemez. "Dışla/dışlama" ikilemi yanlış kurgulanmıştı; doğru ayrım *tazelensin mi* |
| **Faz geçişi** | Yalnız **ilk seferde** o kullanıcı için üretimi tetikler; modül **üretim bitince** açılır (kilit artık `phase>=3 AND paket_hazır`) |
| **ZIP → paket** | Paketler ZIP'ten **sonra**, arka planda. Yükleme erken biter, modül "hazırlanıyor" der |
| **Cron ölçek** | *"Şu an az kullanıcımız var ama olabilirmiş gibi sağlam temele oturtalım"* → delta tasarımı baştan, kuyruk ertelenebilir |

**🔬 Ölçülerek ÇÜRÜTÜLEN iki belge iddiası:**

| Belgenin iddiası (II. tur) | III. tur ölçümü |
|---|---|
| `tracks` kapsayıcı indeksi **9× kazandırır** | ❌ `tracks` payı toplam sürenin **%4'ü** (10,3 ms / 277 ms). Asıl maliyet `unnest` (%51). 9× rakamı **başka bir düzeltmeye** (JOIN→alt-sorgu) aitti, karıştırılmıştı |
| `refresh_user_taste` kullanıcı başına **5107 ms** | ❌ **505 ms** (505 çağrılık gerçek trafik). 5107, **2 örneklik** ölçümdü — §11.5.2'nin uyardığı hatanın belgenin kendi içinde tekrarı |

**→ Sonuç:** "1.000 kullanıcıda gece işi 10 saat" alarmı **~3 saate** indi.
Sorun kaybolmadı, **ertelendi** — 10.000'de hâlâ kırılıyor.

**🔴 YENİ BULGU — §11.6.1:** **Vercel `iad1` (Washington), Supabase Frankfurt.**
Her sorgu Atlantik'i geçiyor (~90–110 ms/tur). Bu belgedeki tüm ölçümler DB'nin
*içinde* yapıldığı için bu kalem hiç görünmemişti. Paketleme bitince **kalan tek
darboğaz bu olurdu.**
→ **✅ Efendim "taşınsın" dedi; `vercel.json` ile `fra1` sabitlendi.** Proje daha
önce hiç bölge ayarı tutmuyordu — `iad1` varsayılandı, seçim değildi.

**✅ Kapanan diğer ölçümler:**

- **Öneri motoru** (§11.6.2): sürücü **playlist boyutu** (doğrusal) + `p_mode`
  (personal, catalog'un 2,2 katı). **`p_limit` etkisiz** — "limit suçlu değil"
  dersinin ikinci bağımsız kanıtı. Ayrıca `artist_tr` CTE'si 95 ms, playlist'ten
  bağımsız → bedava kazanç
- **Cron geçiş maliyeti**: **~0 ms**. Bir cron tüm kullanıcıları `for` döngüsüyle
  sırayla işliyor (`taste_runner.py`); süre tamamen gerçek işte geçiyor

**Aşama 2 içeriği değişti:** `tracks` kapsayıcı indeksi düştü; aşamanın gerekçesi
artık `play_events(user_id, source, played_at)` indeksi (Bulgu 1.6-A).

---

### II. tur — 2026-07-30 (dış inceleme sonrası)

Belge bağımsız bir incelemeden geçirildi. **İddialar ölçülerek sınandı**; bir
kısmı doğrulandı, bir kısmı çürütüldü.

**Düzeltilen iki kritik hata:**

| # | Hata | Düzeltme |
|---|---|---|
| §5.2-A | "Limit 100 suçlu, 25'e indir" | ❌ Yanlış — `LIMIT` en sonda uygulanır. Gerçek suçlu: pencere genişliği + [Hastalık-T]. Çözüm C silindi (ürün gerilemesi olurdu) |
| §11.1 | 4684 ms (en ağır kullanıcı) manşete taşınmış | ✅ İki kolon eklendi: **ortalama** + **en ağır**. Sıralama değişti: `/dashboard` 1. değil 6. |

**Ölçülerek ÇÜRÜTÜLEN hipotezler:**

| İddia | Ölçüm |
|---|---|
| `random_page_cost` 4.0'dır, seq scan bundan | ❌ Zaten **1.1** (SSD'ye ayarlı) |
| `work_mem` küçük, diske taşma suçlu | ❌ 32MB'a çıkarınca taşma bitti ama süre **165→2365 ms** arttı |
| Veri diskten okunuyor | ❌ Önbellek isabeti **%100**, `heap_blks_read` = 0 |
| Bayat `ANALYZE` yanlış plan seçtiriyor | ❌ İstatistikler taze (28–29 Tem) |

**→ Yeni bulgu:** Asıl oynaklık **paylaşımlı CPU**. Aynı sorgu 165/795/2365 ms
(14 kat). Belgeye "sayıları okuma kuralı" olarak eklendi.

**Eklenen bölümler:**

- 🔴 **Cron bütçesi** — mimarinin en büyük açığıydı. 1.000 kullanıcıda gece işi
  ~10 saat. İki zorunlu karar: delta güncelleme + kuyruk/batch
- 🔒 **"Paket yoksa ne olur"** — tek bağlayıcı kural ("hazırlanıyor")
- ⚠ **Üç doğruluk riski** — `incognito_mode` · saat dilimi · KVKK
- ⚠ **Faz kilidi × paket** + `is_test` politikası (açık karar)
- 🔗 **§11.5.1 Bağımlılık grafiği** — hangi düzeltme hangisini açığa çıkarır
- ⚠ **§11.5.2 Güven aralığı** — bazı ortalamalar 1–3 çağrı/gün
- 📋 **Bölüm 12 · Uygulama sözleşmesi** — emeklilik tablosu + regresyon alarmı

**Öncelik değişikliği:** [Hastalık-T] Aşama 3 → **Aşama 2** (paketlerin önüne).
Gerekçe: paketleme onu gizler ama cron'a taşır; cron bütçesi buna dayanamaz.

**Düzeltilen tutarsızlıklar:** "en yüksek tek süre" çakışması · mood 30 vs 40 ·
Journey "ilk ziyarette +948" (paralel, gölgede) · §1.8-A paralel/seri karışıklığı ·
§2.8 kazanç hesabı · §1.11 iki farklı faz profilinin toplanması · sorgu sayımları
(11→10, 7→6) · tazelik tablosunda [Hastalık-T] çelişkisi · §11.8 `/gecmis` vaadi
