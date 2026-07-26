# Efendim'in Mobil Vizyonu — Revizyon Notu Blok 4-5 (referans)

> **Ne bu?** Efendim'in 2026-07-19 tarihli 5 bloklu revizyon notunun **mobil
> blokları** (4: strateji ve UX · 5: bilgi mimarisi ve navigasyon). Ham metin,
> Efendim'in kendi kaleminden — birebir korunuyor.
>
> **Neden `reference/`'ta?** Bu bloklar KARARA DÖNÜŞTÜ
> (`decisions/karar-mobil-uygulama-stratejisi.md`) — artık "bekleyen karar"
> değil. Belge yaşam döngüsü kuralı: `decisions/` ve `plans/` yalnız
> GÜNCELİ takip eder; uygulanan/karara bağlanan belgeler buraya geçer ve
> **referans** olur.
>
> **Nasıl kullanılır?** Mobil tarafında yeni bir soru çıktığında ("bottom nav'a
> 6. sekme eklesek?", "bu ekran mobilde gerekli mi?") burası Efendim'in özgün
> gerekçesini taşır — kararın ARKASINDAKİ akıl. Benzer durumlarda çıkarım
> yapmak için başvurulur, ama **otorite değildir**: güncel karar
> `decisions/karar-mobil-uygulama-stratejisi.md`'dedir.
>
> | Nerede | Ne için |
> |---|---|
> | `decisions/karar-mobil-uygulama-stratejisi.md` | ✅ Güncel karar (Expo, monorepo, APK önce) |
> | `plans/05-mobil-v1-teknik-plan.md` | ⬜ Uygulama planı (8 faz, M0-M8) |
> | **bu dosya** | 📖 Gerekçe/vizyon — "Efendim ne istemişti, neden" |

---

# Mobil Uygulama Stratejisi ve UX Yaklaşımı (Kritik)

Bu görev Rosso'nun en yüksek öncelikli geliştirme alanlarından biridir.

Artık odak noktası web deneyiminden çok mobil uygulama deneyimi olmalıdır.

---

# 1. Temel Yaklaşım

Rosso yalnızca bir web sitesi değildir.

Tıpkı Instagram gibi:

- Web sürümü bulunabilir.
- Ancak asıl ürün mobil uygulama olmalıdır.

Web sürümü destekleyici bir platform olarak kalırken, kullanıcı deneyiminin merkezinde mobil uygulama yer almalıdır.

Bunun nedeni:

Rosso'nun yalnızca müzik verisi gösteren bir platform olmaması;

- Sosyal medya,
- Mesajlaşma,
- Profil sistemi,
- Arkadaşlık ve keşif,
- Bildirimler,
- Etkileşimler

gibi özellikleri yoğun şekilde barındırmasıdır.

Bu özelliklerin doğal kullanım alanı mobil uygulamadır.

---

# 2. UX Referansları

Mobil uygulamanın kullanıcı deneyimi tamamen sıfırdan oluşturulmamalıdır.

İnsanların zaten yıllardır alışık olduğu başarılı kullanım alışkanlıklarından faydalanılmalıdır.

İki temel referans uygulama:

- Instagram
- Spotify

---

# 3. Instagram'dan Öğrenilecekler

Özellikle aşağıdaki deneyimler incelenmelidir:

- Mesajlaşma yapısı
- Sohbet ekranı
- Profil sayfası
- Profil düzenleme
- Fotoğraf ekleme akışı
- Takip ve etkileşim davranışları
- Bildirim yapısı
- Genel gezinme mantığı

Amaç bunları kopyalamak değil, kullanıcıların zaten alışık olduğu etkileşim kalıplarından faydalanmaktır.

---

# 4. Spotify'dan Öğrenilecekler

Spotify tarafında özellikle:

- Müzik odaklı deneyim
- Sanatçı ve albüm sayfaları
- Geçiş animasyonları
- Mini player davranışları
- Liste yapıları
- Görsel hiyerarşi
- Akıcı gezinme deneyimi

incelenmelidir.

Spotify'ın müzik deneyimi konusunda oluşturduğu kullanıcı alışkanlıkları Rosso için önemli bir referanstır.

---

# 5. Tasarım Felsefesi

Amaç Instagram ile Spotify arasında doğal bir denge kurmaktır.

Rosso;

- Sosyal tarafta kullanıcıya Instagram kadar tanıdık,
- Müzik tarafında ise Spotify kadar doğal hissettirmelidir.

Kullanıcı uygulamayı ilk kez açtığında:

- Butonların nerede olduğunu tahmin edebilmeli,
- Hareketlerin sonucunu öngörebilmeli,
- Gezinirken yabancılık hissetmemeli,
- Öğrenme süreci minimum seviyede olmalıdır.

Bu yaklaşım kullanıcı adaptasyon süresini önemli ölçüde azaltacaktır.

---

# 6. Kopyalamak Değil, Alışkanlıklardan Yararlanmak

Amaç herhangi bir uygulamayı birebir kopyalamak değildir.

Amaç:

- Başarılı UX kalıplarını analiz etmek,
- Kullanıcı alışkanlıklarını anlamak,
- Bu alışkanlıkları Rosso'nun tasarım dili içerisinde yeniden yorumlamaktır.

Rosso'nun kendine ait kimliği korunmalıdır.

---

# 7. Genel Amaç

Mobil uygulama tasarlanırken tüm kararlar şu prensibe göre verilmelidir:

Kullanıcı uygulamayı ilk kez açtığında;

- Büyük ölçüde tanıdık,
- Doğal,
- Öğrenmesi kolay,
- Akıcı,
- Modern,
- Premium

bir deneyim yaşamalıdır.

Rosso'nun mobil deneyimi; Spotify'ın müzik deneyimi ile Instagram'ın sosyal deneyiminden öğrenilen başarılı kullanıcı alışkanlıklarını kendi tasarım dili içinde birleştiren, özgün ve güçlü bir ürün olmalıdır.

# Mobil Uygulama – Bilgi Mimarisi ve Navigasyon (Kritik)

Bu görev mobil uygulamanın temel bilgi mimarisini ve kullanıcı akışını tanımlar.

Amaç web sürümünü olduğu gibi küçültmek değil; mobil platform için doğal, akıcı ve kullanıcı dostu bir deneyim oluşturmaktır.

---

# 1. Mevcut Altyapıyı Kullan

Mobil uygulama sıfırdan tasarlanmayacaktır.

Bugüne kadar geliştirilen:

- Responsive tasarımlar,
- Mobil arayüzler,
- UI bileşenleri,
- Front-end yapısı,
- Tasarım kararları

mümkün olduğunca yeniden kullanılmalıdır.

Ayrıca `docs/design` klasöründeki tüm tasarım dokümanları referans alınmalıdır.

İlerleyen süreçte ayrıca:

- Spotify referansları,
- Instagram referansları,
- UI örnekleri,
- Tasarım görselleri,
- UX dokümanları

da kullanılacaktır.

Tasarım ve kullanılabilirlik bu projenin en kritik önceliklerinden biridir.

---

# 2. Sayfa Yapısı

Web sürümünde bulunan tüm temel sayfalar mobil uygulamada da bulunmalıdır.

Örneğin:

- Ana Sayfa
- Keşif
- Mesajlar
- Recap
- Zevkin
- Çalma Listeleri
- Profil
- Ayarlar

ve diğer mevcut sayfalar.

Mobil sürümde herhangi bir temel özellik eksik bırakılmamalıdır.

---

# 3. İkincil Sayfalar

Bazı ekranlar doğrudan alt navigasyonda yer almak zorunda değildir.

Örneğin:

- Otomasyonlar
- Yardım
- Hesap yönetimi
- Hesabını sil
- Diğer ayar ekranları

gerektiğinde ilgili sayfalardan açılan alt ekranlar olarak çalışabilir.

Bazı işlemler ise uygun durumlarda web sürümüne yönlendirilebilir.

Örneğin:

- Yardım Merkezi
- Hesabını Sil
- Hukuki sayfalar
- Benzer yönetim ekranları

Mobil uygulamanın içinde gereksiz karmaşıklık oluşturmak yerine web üzerinden tamamlanabilir.

---

# 4. Bottom Navigation (Kritik)

Mobil uygulamanın en önemli tasarım kararlarından biri alt navigasyondur.

Mevcut durumda çok fazla temel sayfa bulunmaktadır.

Bu nedenle her ekranı doğrudan Bottom Navigation'a eklemek doğru değildir.

Hedef:

Bottom Navigation en fazla **5 ana sekmeden** oluşmalıdır.

Bu sınır korunmalıdır.

---

# 5. Bilgi Mimarisi

Bazı sayfalar doğal şekilde birleştirilebilir.

Örneğin:

- Keşif
- Mesajlar

tek bir ana bölüm altında toplanabilir.

Bu bölüm içerisinde:

- Toggle
- Segment kontrolü
- Sekmeli yapı
- Ya da benzeri doğal bir geçiş sistemi

kullanılarak iki deneyim arasında kolay geçiş sağlanabilir.

Benzer şekilde diğer bölümler de bilgi mimarisi açısından değerlendirilmelidir.

Amaç:

Kullanıcının mümkün olduğunca az ana sekme ile uygulamanın tamamına ulaşabilmesidir.

---

# 6. Navigasyon Tasarımı

Bottom Navigation yalnızca sayfa listesi olmamalıdır.

Tasarlanırken şu kriterler dikkate alınmalıdır:

- En sık kullanılan ekranlar
- Kullanıcı alışkanlıkları
- Tek elle kullanım
- Başparmak erişimi
- Öğrenme kolaylığı
- Gezinme hızı

Her sekmenin gerçekten gerekli olup olmadığı değerlendirilmelidir.

---

# 7. Mobil Öncelikli Yaklaşım

Mobil uygulama web sürümünün küçültülmüş bir kopyası olmamalıdır.

Her ekran şu sorularla yeniden değerlendirilmelidir:

- Mobilde gerçekten gerekli mi?
- Daha doğal bir akış oluşturulabilir mi?
- Başka bir ekranla birleştirilebilir mi?
- Kullanıcının daha az dokunuşla ulaşması sağlanabilir mi?

Mobil deneyim kendi kurallarına göre optimize edilmelidir.

---

# 8. Genel Amaç

Mobil uygulamanın bilgi mimarisi oluşturulurken amaç:

- Web sürümündeki tüm temel özellikleri korumak,
- Mevcut responsive tasarımlardan maksimum faydalanmak,
- `docs/design` içerisindeki tasarım kararlarını referans almak,
- Spotify ve Instagram'daki başarılı mobil kullanım alışkanlıklarından öğrenmek,
- Bottom Navigation'ı en fazla **5 ana sekme** ile sınırlandırmak,
- Gerektiğinde benzer sayfaları tek bir bölüm altında birleştirmek,
- İkincil ekranları alt akışlar veya web yönlendirmeleri ile çözmek,
- Kullanıcının uygulamanın tamamına hızlı ve doğal şekilde ulaşmasını sağlamak,
- Basit, modern, premium ve yüksek kullanılabilirliğe sahip bir mobil deneyim oluşturmaktır.

# Mobil Uygulama – Teknoloji Mimarisi ve Platform Stratejisi (Kritik)

Bu görev mobil uygulamanın teknik mimarisini ve geliştirme stratejisini belirlemek içindir.

Amaç mevcut sistemi yeniden kurmak değil; mevcut backend ve servis altyapısını en verimli şekilde kullanarak yüksek performanslı bir mobil uygulama oluşturmaktır.

---

# 1. Mevcut Backend Korunacak

Mobil uygulama için yeni bir backend oluşturulmayacaktır.

Mevcut altyapı korunmalıdır.

Mobil uygulama;

- Mevcut Backend
- Database
- API'ler
- Relay servisleri
- Kimlik doğrulama sistemi
- Depolama yapısı

ile aynı altyapıyı kullanmalıdır.

Web ile mobil aynı veri kaynağını paylaşmalıdır.

Admin paneli ise yalnızca web tarafında kalacaktır.

---

# 2. Teknoloji Seçimi (Kritik)

Mobil uygulama için kullanılacak teknoloji seçilirken öncelik:

1. Performans
2. Akıcılık
3. Güvenlik
4. Bakım kolaylığı
5. Geliştirme hızı

olmalıdır.

Rosso yalnızca içerik gösteren bir uygulama değildir.

Aynı zamanda:

- Sosyal medya
- Mesajlaşma
- Gerçek zamanlı etkileşim
- Büyük veri kümeleri
- Yoğun API kullanımı
- Sürekli veritabanı iletişimi

gibi senaryolar içerdiğinden teknoloji seçimi uzun vadeli ölçeklenebilirliği desteklemelidir.

Teknoloji önerisi yapılırken mevcut web teknolojileriyle uyum, geliştirici deneyimi ve uzun vadeli sürdürülebilirlik de değerlendirilmelidir.

---

# 3. Tasarım Önceliği

Bu projede öncelik sırası şu olmalıdır:

1. Performans
2. Hız
3. Güvenlik
4. Kullanılabilirlik
5. Tasarım

Görsel kalite önemlidir ancak performansın önüne geçmemelidir.

---

# 4. Web ile Mobil İlişkisi

Mobil uygulama web sürümünü temel alacaktır.

Bugüne kadar geliştirilen:

- Sayfalar
- Akışlar
- Tasarım sistemi
- UI bileşenleri
- Kullanıcı deneyimi

mobil uygulamanın temelini oluşturacaktır.

Bu nedenle mobil tarafta tamamen yeni bir ürün geliştirmek yerine, mevcut deneyim mobil platforma uygun şekilde yeniden yorumlanmalıdır.

---

# 5. Mobil Kimliği

Mobil uygulama web ile aynı ürün olmalıdır ancak aynı görünmek zorunda değildir.

Mobil platformun kendi kullanım alışkanlıkları dikkate alınmalıdır.

Bu nedenle:

- Navigasyon
- Sayfa geçişleri
- Animasyonlar
- Etkileşimler
- Yerleşim

mobil platforma uygun şekilde optimize edilmelidir.

Tasarım dili aynı kalırken deneyim mobil cihazlara özel hissettirmelidir.

---

# 6. Mobilin Sağladığı Ek Avantajlar

Web sürümünde mümkün olmayan veya sınırlı olan, ancak mobil uygulamada değerlendirilebilecek tüm platform özellikleri araştırılmalıdır.

Örneğin:

- Push bildirimleri
- Widget desteği
- Dinamik uygulama kısayolları
- Paylaşım uzantıları (Share Sheet)
- Derin bağlantılar (Deep Links)
- Kamera entegrasyonu
- Galeri entegrasyonu
- Mikrofon erişimi
- Haptik geri bildirim
- Yerel önbellekleme
- Arka plan senkronizasyonu
- Offline kullanım senaryoları
- Sistem paylaşım menüsü entegrasyonu
- Kilit ekranı ve canlı etkinlik benzeri platform özellikleri (uygun olduğu platformlarda)

Bu liste başlangıç niteliğindedir.

Mobil platformun sunduğu diğer yetenekler de araştırılmalı ve Rosso'ya değer katacak özellikler belirlenmelidir.

Ancak yalnızca gerçekten kullanıcı deneyimini iyileştiren özellikler tercih edilmelidir.

---

# 7. Araştırma Görevi

Mobil geliştirme sürecine başlamadan önce aşağıdaki konular araştırılmalıdır:

- Mevcut backend ile en uyumlu mobil mimari
- En uygun teknoloji yığını (stack)
- Performans açısından en doğru yaklaşım
- Güvenlik mimarisi
- Offline stratejisi
- Cache stratejisi
- Gerçek zamanlı veri yönetimi
- Platforma özel kullanıcı deneyimi fırsatları
- Uzun vadeli bakım maliyeti
- Ölçeklenebilirlik

Bu araştırmanın çıktıları mobil geliştirme sürecinin temelini oluşturacaktır.

---

# 8. Genel Amaç

Mobil uygulama;

- Mevcut backend altyapısını tamamen kullanmalı,
- Web ile aynı veri kaynağını paylaşmalı,
- Admin panelini web tarafında bırakmalı,
- Performansı ve akıcılığı en yüksek öncelik olarak ele almalı,
- Güvenliği tasarımın önünde tutmalı,
- Mobil platformun sunduğu yerel yeteneklerden anlamlı şekilde yararlanmalı,
- Web deneyimini mobil platforma uygun biçimde yeniden yorumlamalı,
- Uzun vadede sürdürülebilir, ölçeklenebilir ve yüksek performanslı bir mimari üzerine inşa edilmelidir.

Ayrıca, mobil platformun sunduğu ve web'de mümkün olmayan kullanıcı deneyimi fırsatları aktif olarak araştırılmalı ve Rosso'ya gerçek değer katacak özellikler geliştirme planına dahil edilmelidir.
