# Şarkının Gerçek Karakteri — Dış Kaynak Kapsama Ölçümü

> **Soru:** Bir kullanıcının müzik zevki haritasını çıkarmak için bir şarkının
> "gerçek karakterini" (tür, his, tempo, doku) nereden öğrenebiliriz?
>
> **Yöntem:** Kataloğun gerçek bileşimi ölçüldü → temsili gruplar kuruldu →
> her gruptan 8 şarkı, 6 dış kaynağa canlı sorguyla soruldu.
>
> ⚠ **Ölçüm tarihi: 2026-08-01.** §6.1 gereği bu sayfadaki yüzdeler dondurulmuş
> ölçümdür. **Karar anında yeniden ölç** — kaynakların kapsamı zamanla değişir.
> Bu belgenin kalıcı değeri *yöntemde* ve *dört bulguda*, sayılarda değil.

---

## 1. Neyi ölçtük

Kullanıcının ISRC'si olan 2.935 şarkısı ISRC ülke koduna göre gruplandı:


| Grup                             | Şarkı | Pay   |
| -------------------------------- | ----- | ----- |
| TR                               | 1.238 | %42,2 |
| DAĞITIMCI (QM/QZ/US-dijital vb.) | 623   | %21,2 |
| ANGLO (US/GB)                    | 530   | %18,1 |
| FR                               | 365   | %12,4 |
| DİĞER                            | 179   | %6,1  |


Her gruptan 8 şarkı (toplam 40) şu kaynaklara soruldu:
Deezer · MusicBrainz · AcousticBrainz · Last.fm · iTunes Search · lyrics.ovh

---



## 2. Sonuç tablosu

Hücreler: o kaynağın o grupta **veri döndürme oranı**.


| Kaynak                     | TR     | FR     | DAĞITIMCI | ANGLO | DİĞER | **Toplam** |
| -------------------------- | ------ | ------ | --------- | ----- | ----- | ---------- |
| Deezer kayıt bulundu       | 100%   | 100%   | 100%      | 100%  | 100%  | **100%**   |
| Last.fm kayıt bulundu      | 100%   | 100%   | 100%      | 100%  | 100%  | **100%**   |
| **iTunes tür etiketi**     | 100%   | 100%   | 87%       | 100%  | 100%  | **97%**    |
| **Last.fm "benzer şarkı"** | 87%    | 100%   | 87%       | 100%  | 87%   | **92%**    |
| MusicBrainz eşleşme        | 75%    | 12%    | 37%       | 75%   | 75%   | 55%        |
| Şarkı sözü                 | 37%    | 0%     | 12%       | 50%   | 25%   | 25%        |
| **BPM (tempo)**            | 75%    | **0%** | **0%**    | 37%   | 0%    | **22%**    |
| AcousticBrainz mood        | 37%    | 0%     | 0%        | 50%   | 12%   | **20%**    |
| **Last.fm tür etiketi**    | **0%** | **0%** | **0%**    | 37%   | 12%   | **10%**    |


Last.fm dinleyici ortalaması: ANGLO **475.041** · DAĞITIMCI **13.419** → **35 kat fark.**

---



## 3. Dört bulgu



### 3.1 — ISRC ülkesi müziğin ülkesi değil, **dağıtımcının** ülkesi

Grup ayrımı bu yüzden yanıltıcı çıktı. "ANGLO" grubunda Mavi Gri, "FR" grubunda
Güneş, Motive ve BLOK3 vardı — hepsi Türkçe müzik. FR grubunun ölçüm profili
(BPM %0, tag %0) tam olarak TR grubununkiyle örtüştü.

**Kural:** Katalog segmentasyonu **dile** göre yapılır, ISRC ülke koduna göre değil.
ISRC ülkesi bir sinyal olarak kullanılacaksa "muhtemelen yerel dağıtım" ötesinde
anlam yüklenmez.

### 3.2 — Last.fm "bu şarkı nedir" diyemiyor ama "neye benziyor" diyebiliyor

Aynı kaynak, aynı 40 şarkı:

- Tür etiketi: **%10** (24 Türkçe şarkının hiçbirinde yok)
- Benzer şarkı listesi: **%92**

Bu iki yetenek ayrıdır. Etiket bir insanın elle yazmasını gerektirir; benzerlik
dinleme davranışından türetilir. Türkçe müzikte etiket yazan kalabalık yok, ama
**dinleyen kalabalık var**.

**Sonuç:** Last.fm'i etiket kaynağı olarak kullanmak bu katalog için işe yaramaz.
**Komşuluk grafiği** olarak kullanmak %92 kapsama verir.

### 3.3 — iTunes tek dayanıklı tür kaynağı, üstelik Türkçe'yi tanıyor

%97 kapsama ile en yüksek tür kaynağı. Diğerlerinin "Pop" dediği yerde iTunes
ayrım koyuyor:

`Turkish Pop` · `Turkish Rock` · `Turkish Alternative` · `Turkish Hip-Hop/Rap`

Bu, mevcut jenerik etiketlerimize göre anlamlı bir hassasiyet artışı. Ayrıca
anahtarsız ve ücretsiz.

### 3.4 — Ses analizi pratikte yok

BPM %22, mood %20. Kataloğun **yaklaşık %80'i için hiçbir dış kaynaktan ses
karakteri gelmiyor** — ve gelmeyecek. AcousticBrainz gönüllü katkıyla dolar;
Türkçe müzikte katkı yapan yok.

⚠ Deezer BPM ile AcousticBrainz BPM çelişebiliyor (Blinding Lights: Deezer 170,8 —
AcousticBrainz 85,5; biri diğerinin yarısı, yaygın "half-time" belirsizliği).
İki kaynak birleştirilecekse çelişki çözümü gerekir.

---



## 4. Bunun anlamı

Aranan "şarkının gerçek karakteri" dış kaynaklardan **gelmeyecek.** 9-10 bin
şarkının çoğu için tempo, his ve tonalite verisi mevcut değil.

Ama bizde onlarda olmayan bir şey var: **333 bin dinleme olayı.**


| Dış kaynağın söylediği | Bizim verimizin söyleyebileceği                  |
| ---------------------- | ------------------------------------------------ |
| BPM 135                | Bu şarkı günün hangi saatinde açılıyor           |
| mood: sad              | Sonuna kadar mı dinleniyor, atlanıyor mu         |
| tag: electropop        | Hangi şarkılarla ardışık çalınıyor               |
| danceable              | Shuffle'da mı geliyor, bilinçli mi seçiliyor     |
| —                      | Kaç yıldır dinleniyor, hangi dönemde zirve yaptı |
| —                      | Tekrar tuşuna basılıyor mu                       |


Somut kanıt: kullanıcının Nirvana kaydında 95 çalmanın yalnız **2'si**
tamamlanmış. Hiçbir dış kaynak bunu söyleyemez — ama bu, o şarkının o kullanıcı
için ne olduğunu her dış etiketten daha iyi anlatıyor.

---



## 5. Önerilen model — üç katman



### Katman 1 — Kimlik (dış · %97-100)

iTunes türü · süre · yayın yılı · albüm · sanatçı · kapak.
Her şarkıda var, her grupta çalışıyor. **Temel katman.**

### Katman 2 — Komşuluk (dış · %92)

Last.fm benzerlik grafiği. Tür etiketi olmayan Türkçe şarkı bile "neye
benzediğini" söylüyor. Bu bir **ilişki ağı** kurar — düz tür etiketinden zengin,
çünkü kataloğun kendi içindeki kümeleri ortaya çıkarır.

### Katman 3 — Davranış (kendi verimiz · %100)

Tamamlanma oranı · tekrar yoğunluğu · saat imzası · ardışıklık (co-occurrence) ·
shuffle oranı · yıllara yayılım · dönemsel zirve.

**Zevk haritasının asıl omurgası burasıdır.** Diğer iki katman onu konumlandırır.

### Ses özellikleri (BPM/mood)

Varsa bonus olarak kullanılır, **yoksa model çalışmaya devam eder.**
NULL ≠ 0 sözleşmesi geçerli: ölçülemeyen ağırlık almaz.

---



## 6. Kalite ve güvenlik standardı

Bu bulgular koda dökülürse:


| #   | Kural                                                                                                                       |
| --- | --------------------------------------------------------------------------------------------------------------------------- |
| 1   | **`kural-veritabani-islemleri.md` §1** — her dış kaynak döngüsünde ≥250ms geçit, 429'da cooldown DB'ye, tur başında `is_blocked`                |
| 2   | MusicBrainz politikası **1 istek/sn** — diğerlerinden daha sıkı, ayrı geçit gerekir                                         |
| 3   | iTunes ve Last.fm anahtarsız/ucuz; **MusicBrainz + AcousticBrainz pahalı ve düşük getirili** — toplu doldurmada son sıraya  |
| 4   | Kapsama oranı düşük alanlar (BPM, mood) **NULL bırakılır**, tahminle doldurulmaz                                            |
| 5   | Yeni toplu iş yazarken sorulacak: "Bu kaç istek atıyor?" — 40 şarkı × 6 kaynak = 240 istek; 10.000 şarkı × 6 = 60.000 istek |
| 6   | §4.3 — kullanıcı listesi çıkarılacaksa DB-taraflı `DISTINCT` RPC                                                            |


---

bence üç katmanlı sistemi benim üstümden deneyelim: top 100 şarkım, top 20 sanatçım ve top 20 albümümü seç. Bu örneklemimiz olsun: bu örneklemde dinleme geçmişi+dış kaynaklar&spotify api+technical logs&account data zip paketleri bunları hep birlikte örneklemde deneyelim. Sadece bu örneklemde bile kişinin müzik zevkini büyük ölçüde çıkartabiliriz. Bunu algoritmik ve deterministik bir çalışma gibi yürütmelisin günün sonunda anlam ve sentez çıkartabileceğimiz bir veri olur: dinleme karakterim, dinleme zamanlamam, dinleme sıklığım, tür zevkim, br şarkıyı dinleme oranım, ne kadar süreye yaygın dinlediğim vs bunların çoğu çıkacaktır. Ek olarak bu şarkı sanatçı ve albümlerin de birbirine yakınlığı çıkabilir dış kaynaklrdan. ilişki ağı kullanılır, çıkış yılı vs üstünden hangi dönem ağırlıklı dinliyorum vs. Bunu örneklemde deneyim elimizde nasıl bir veri çıkıyor ve bu veriden neler sentezleyebilir, neler yapabiliriz ona bakalım. Mevcutta veri üstünden bir çok anlam ve özellik yaptık bile zaten. O yüzden bu yeni katmanlı sistemde odağımız ürettiğimiz anlam ve özellikler hangi noktada iyileştirilebilir, daha önce yapmadığımız yeni anlam ve özellikler neler olabilir buna odaklanalım.