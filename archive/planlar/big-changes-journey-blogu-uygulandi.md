# efendim-revizyon-notu-blok-2-3.md — Journey Bloğu (UYGULANDI, arşiv)

> Efendim'in `docs/decisions/efendim-revizyon-notu-blok-2-3.md` belgesindeki **1. blok** (Musical
> Journey konsept güncellemesi). 2026-07-19'da tamamen uygulandı → ana
> belgeden çıkarıldı, orijinal metin burada birebir korunuyor.
>
> **Uygulama:** commit `a59fcd0` + `a02d14b`. Plan:
> `recap-journey-anlati-kaldirma-ve-tam-viewport-plani.md` (§C Recap 12→10 kart,
> §D Journey anlatı motoru + anket + kilit sistemi kaldırma).
> **Kalan:** `/screenshots` ile görsel doğrulama.
>
> Neden saklanıyor: uygulama kararlarının GEREKÇESİ burada — "bunu neden böyle
> yaptık?" sorusunun cevabı.

---

# Musical Journey – Genel Konsept Güncellemesi

Bu görev yalnızca mevcut ekran düzenini değil, Musical Journey deneyiminin temel yaklaşımını değiştirir.

Öncelik Musical Journey ekranlarıdır. Bu yaklaşım ileride benzer deneyimlere de referans olabilir.

---

# 1. Temel Felsefe Değişikliği (Kritik)

Musical Journey artık bir **hikâye anlatma deneyimi** olmaktan çıkmalı ve bir **müzikal evrim deneyimi** hâline gelmelidir.

Amaç:

- Kullanıcının hayatını yorumlamak değil,
- Müzik zevkinin yıllar içerisindeki değişimini göstermek.

Odak noktası artık:

- Dinleme alışkanlıkları,
- Tür değişimleri,
- Yeni keşifler,
- Müzikal kırılma noktaları,
- Evrim,
- Geçişler,
- Dinleme karakterindeki değişimler

olmalıdır.

Kullanıcının hayatına dair çıkarımlar yapan anlatım dili kullanılmamalıdır.

---

# 2. Yapay Hikâye Metinleri Kaldırılmalı

Her yıl için kullanılan büyük açıklama metinleri tamamen kaldırılmalıdır.

Örneğin:

> "Sakin bir yıl, büyük sıçramalar yok, hep aynı ritimde gitti."

ve benzeri algoritmik yorumlar artık bulunmamalıdır.

Bunun nedeni:

- Yapay zekâ kullanılmadan bu metinler yeterince kaliteli üretilemiyor.
- Algoritmik üretim doğal hissettirmiyor.
- Hikâye anlatmak yerine yapay yorum üretiyor.

Bu nedenle bu bölüm tamamen kaldırılmalıdır.

---

# 3. Korunacak Bölümler

Aşağıdaki veri kartları mevcut hâliyle başarılıdır ve korunmalıdır.

Örneğin:

- Sessiz Günler
- İlk kez dinlediğin sanatçılar
- Tür dağılımı
- Keşifler
- Dinleme istatistikleri
- O yılın yüzleri
- Diğer veri odaklı kartlar

Bu bölümler doğrudan müzik verisini anlattığı için deneyimin önemli parçaları olmaya devam etmelidir.

---

# 4. Hikâye Yerine Müzikal Evrim

Metin anlatımı yerine müzik odaklı bir yaklaşım benimsenmelidir.

Örneğin sistem şunları gösterebilir:

- Tür geçişleri
- Baskın tür değişimleri
- Yeni keşif dönemleri
- Dinleme alışkanlığındaki kırılmalar
- En büyük değişim yaşanan yıllar
- Yeni sanatçı keşiflerinin yoğunlaştığı dönemler

Yani odak:

**"Hayat hikâyen" değil, "Müzikal evrimin" olmalıdır.**

---

# 5. Anket Sistemi

Musical Journey şu anda ankete bağlı çalışıyor.

Bu bağımlılık kaldırılmalıdır.

Journey deneyimi:

- Herhangi bir anket gerektirmemeli.
- Kullanıcının müzik verileri üzerinden doğrudan oluşturulmalıdır.

---

# 6. Kilit Sistemi

Journey ekranı şu anda belirli koşullara bağlı olarak kilitli kalabiliyor.

Bu davranış kaldırılmalıdır.

Yeni akış:

- Kullanıcının tüm Recap'leri oluşturulduktan sonra,
- Musical Journey arka planda otomatik hazırlanmalı,
- Hazır olduğunda doğrudan erişilebilir olmalıdır.

Ekstra bir kilit açma sürecine gerek yoktur.

---

# 7. Genel Amaç

Musical Journey'nin yeni amacı:

- Kullanıcının hayatını anlatmaya çalışmak değil,
- Müzik zevkinin zaman içerisindeki değişimini göstermek,
- Tamamen veri odaklı kalmak,
- Yapay ve algoritmik yorumlardan uzak durmak,
- Daha doğal,
- Daha güvenilir,
- Daha müzik merkezli,
- Daha uzun ömürlü bir deneyim sunmaktır.

Musical Journey bundan sonra bir **kişisel hikâye anlatıcısı** değil, kullanıcının yıllar boyunca oluşan **müzikal evrimini** gösteren görsel ve veri odaklı bir deneyim olarak konumlandırılmalıdır.
