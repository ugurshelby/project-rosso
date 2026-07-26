# Efendim'in Revizyon Notu — Blok 2-3 (☆ REFERANS, uygulandı)

> **Eski adı:** `big-changes.md`. Efendim'in 2026-07-19 tarihli 5 bloklu
> revizyon notunun **henüz uygulanmamış** bölümleri. Ham metin Efendim'in
> kendi kaleminden — **DOKUNULMAZ.**
>
> ✅ **Blok 2-3 UYGULANDI (2026-07-20, commit `9ebdc19`)** → belge yaşam
> döngüsü gereği `decisions/`'tan buraya taşındı ve **otorite olmaktan çıktı.**
> Artık referans: *"Efendim geçmişte şunu istemişti, benzer durumda aynı
> mantık."* Bağlayıcı değil, aydınlatıcı.
>
> Uygulama: `archive/planlar/02-icerik-felsefesi-ve-performans.md` ·
> Performans ölçüm raporu: `dashboard-performans-olcumu-2026-07-20.md`
>
> ## Beş bloğun akıbeti
>
> | Blok | Konu | Durum | Nerede |
> |---|---|---|---|
> | 1 | Musical Journey konsept | ✅ UYGULANDI | `archive/planlar/big-changes-journey-blogu-uygulandi.md` |
> | **2** | İçerik felsefesi + sanatçı görsel hatası | ✅ UYGULANDI (`9ebdc19`) | plan: [`archive/planlar/02-icerik-felsefesi-ve-performans.md`](../../archive/planlar/02-icerik-felsefesi-ve-performans.md) FAZ İ1/İ2 |
> | **3** | Performans ve hız optimizasyonu | ✅ FAZ P1 ölçüldü (rapor); P2 ölçüme bağlı | aynı plan → FAZ P1/P2 |
> | 4 | Mobil strateji ve UX | ✅ karara döküldü | referans: [`../reference/efendim-mobil-vizyonu.md`](../reference/efendim-mobil-vizyonu.md) |
> | 5 | Mobil bilgi mimarisi | ✅ karara döküldü | aynı referans |
>
> Aşağıdaki ham metin **yalnız blok 2 ve 3'tür**. Uygulanabilir faz hâli için
> plan dosyasına bakın — orası "ne yapılacak", burası "Efendim ne dedi".

---

# Genel Tasarım ve Ürün Yaklaşımı Güncellemesi

Bu görev yalnızca belirli ekranları değil, uygulamanın genel tasarım ve içerik yaklaşımını kapsar.

---

# 1. İçerik Felsefesi

Genel olarak uygulama içerisinde kuralsal, algoritmik ve uzun açıklama metinleri kullanılmamalıdır.

Amacımız:

- Veriyi yorumlamak değil,
- Veriyi estetik, anlaşılır ve etkileyici biçimde sunmaktır.

Bu nedenle mümkün olduğunca:

- Daha az metin,
- Daha güçlü tipografi,
- Daha iyi görsel hiyerarşi,
- Daha kaliteli veri görselleştirmesi

tercih edilmelidir.

Kullanıcı uygulamaya metin okumak için değil, kendi müzik verisini keşfetmek için geliyor.

---

# 2. Yapay Yorumlardan Kaçınılmalı

Sistem;

- Kullanıcının kişiliği,
- Hayatı,
- Duyguları,
- Davranışları

hakkında algoritmik yorumlar üretmeye çalışmamalıdır.

Odak her zaman doğrulanabilir müzik verisi olmalıdır.

---

# 3. Kimlik Kartları

Kalıcı Kimlik sayfasındaki yapı genel olarak başarılıdır.

Bu yaklaşım korunabilir.

Ancak kimlik ekranlarında bulunan açıklama kartları yeniden tasarlanmalıdır.

Örneğin:

- Kimliğin anlamı
- Kelimelerin açıklamaları
- Benzeri bilgi kartları

Şu anda:

- Kartlar fazla büyük,
- Metinler ise oldukça küçük kalıyor.

Yeni tasarımda:

- Daha zarif,
- Daha ince,
- Daha premium,
- Daha dengeli boşluklara sahip,
- Daha güçlü tipografi kullanan

bir tasarım dili benimsenmelidir.

---

# 4. Genel Ürün Yaklaşımı

Uygulamanın temel odağı şu olmalıdır:

- Basit,
- Hızlı,
- Anlaşılır,
- Kullanıcı dostu,
- Güçlü UI,
- Güçlü UX,
- Premium his veren,
- Gereksiz karmaşıklıktan uzak

bir deneyim sunmak.

Her yeni tasarım kararı bu prensiplere göre değerlendirilmelidir.

---

# 5. Sanatçı Görselleri (Kritik Hata)

Sanatçı detay sayfalarında bazı profil görselleri yanlış yükleniyor veya yanlış eşleştiriliyor.

Bu durum kontrol edilmelidir.

Örneğin:

- Kenan Doğulu profilinde sanatçı görseli doğru görünmüyor.
- Currents sanatçısında, Tame Impala'nın sanatçı görseli kullanılıyor.

Bu tür eşleşme hataları veri kaynağı veya görsel eşleme sürecinden kaynaklanıyor olabilir.

Bazı sanatçılar doğru çalışırken bazıları yanlış görsel gösteriyor.

Bu nedenle:

- Sanatçı görsellerinin hangi kaynaktan çekildiği,
- Eşleştirme mantığı,
- Cache mekanizması,
- Veri eşleme algoritması

kontrol edilmeli ve hatalı eşleşmeler düzeltilmelidir.

Bu konu özellikle sanatçı profil deneyimi açısından kritik öneme sahiptir.

# Genel Performans ve Hız Optimizasyonu

Bu görev uygulamanın genel performansını, yüklenme sürelerini ve kullanıcı algısını iyileştirmeye yöneliktir.

Amacımız mevcut işlevleri değiştirmek değil; aynı deneyimi daha hızlı, daha akıcı ve daha kaliteli hâle getirmektir.

---

# 1. Performans Analizi (Kritik)

Öncelikle uygulamanın performans darboğazları tespit edilmelidir.

Varsayım üzerinden değil, ölçüm yapılarak hangi işlemlerin en fazla zaman aldığı belirlenmelidir.

Özellikle:

- Ağ istekleri
- Veritabanı sorguları
- API cevap süreleri
- Gereksiz yeniden hesaplamalar
- Gereksiz yeniden render işlemleri
- Büyük veri işleme süreçleri

tek tek incelenmelidir.

Amaç yalnızca optimizasyon yapmak değil, önce darboğazı doğru tespit etmektir.

---

# 2. İlk Öncelik: Ana Sayfa – "Dinlemelerim"

Şu anda en belirgin performans problemi ana sayfadaki **Dinlemelerim** bölümünde görülüyor.

Özellikle zaman filtreleri arasında geçiş yapılırken:

- Haftalık
- Aylık
- Yıllık
- Tüm Zamanlar

geçişleri birkaç saniye sürebiliyor.

Örnek gözlemler:

- Aylık → Haftalık yaklaşık 5 saniye
- Haftalık → Yıllık yaklaşık 3–4 saniye

Bu süreler kullanıcı deneyimi açısından uzun.

Araştırılması gerekenler:

- Her filtre değişiminde tüm veriler yeniden mi hesaplanıyor?
- Aynı sorgular tekrar tekrar mı çalışıyor?
- Hesaplanmış sonuçlar yeniden kullanılabilir mi?
- Gereksiz API istekleri yapılıyor mu?
- Veriler istemci tarafında önbelleğe alınabilir mi?

Bu bölümün performansı öncelikli olarak iyileştirilmelidir.

---

# 3. Önbellekleme Stratejisi

Uygulama genelinde daha güçlü bir önbellekleme yaklaşımı oluşturulmalıdır.

Araştırılması gereken konular:

- Hangi veriler cache'lenebilir?
- Hangi veriler her seferinde yeniden hesaplanmalıdır?
- Cache ne kadar süre geçerli olmalıdır?
- Cache hangi durumda yenilenmelidir?

Amaç:

Kullanıcının tekrar tekrar aynı veriyi beklememesidir.

---

# 4. Sayfa Yükleme Stratejisi

Kullanıcı uygulamaya girdiği anda hangi verilerin öncelikli olarak yüklenmesi gerektiği yeniden planlanmalıdır.

Her veri aynı önceliğe sahip değildir.

Belirlenmelidir:

- İlk ekranda mutlaka hazır olması gereken veriler
- Arka planda yüklenebilecek veriler
- Kullanıcı ihtiyaç duyduğunda yüklenebilecek veriler

Bu öncelik sıralaması yeniden tasarlanmalıdır.

---

# 5. Lazy Loading ve Progressive Loading

Uygulamanın uygun bölümlerinde aşağıdaki yaklaşımlar değerlendirilmelidir:

- Lazy Loading
- Progressive Loading
- Incremental Rendering
- Prefetching
- Background Fetching

Her ekran için en uygun strateji belirlenmelidir.

Amaç:

Kullanıcının mümkün olan en kısa sürede etkileşime başlayabilmesidir.

---

# 6. Kullanıcı Algısı

Gerçek performans kadar algılanan performans da önemlidir.

Yüklenmesi zaman alan içerikler için:

- Skeleton ekranlar
- Placeholder bileşenleri
- Akıcı yüklenme animasyonları
- Kademeli içerik gösterimi

gibi yöntemler değerlendirilmelidir.

Kullanıcı beklediğini hissetmek yerine içeriğin kademeli olarak hazırlandığını görmelidir.

---

# 7. Genel Kod ve Render Optimizasyonu

Uygulama genelinde aşağıdaki konular incelenmelidir:

- Gereksiz render işlemleri
- Gereksiz API çağrıları
- Gereksiz state güncellemeleri
- Gereksiz veri dönüşümleri
- Büyük listelerin render performansı
- Hesaplama maliyeti yüksek işlemler

Mevcut davranış bozulmadan performans artırılmalıdır.

---

# 8. Genel Amaç

Bu çalışma yalnızca belirli bir ekranı değil, uygulamanın tamamını kapsayan bir performans optimizasyonu sürecidir.

İstenen sonuç:

- Ölçüme dayalı performans analizi,
- Darboğazların tespit edilmesi,
- Gereksiz hesaplamaların ortadan kaldırılması,
- Güçlü bir önbellekleme stratejisinin oluşturulması,
- Akıllı yükleme sıralarının belirlenmesi,
- Lazy loading ve benzeri tekniklerin uygun yerlerde uygulanması,
- Gerçek ve algılanan performansın birlikte iyileştirilmesi,
- Hiçbir mevcut işlev bozulmadan uygulamanın daha hızlı, daha akıcı ve daha premium hissettiren bir deneyim sunmasıdır.
