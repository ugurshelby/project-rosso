# Günaydın Efendim — Gece Boyu Yaptığım İnceleme

> Bu gece hiçbir şeye dokunmadım, hiçbir kod değiştirmedim. Yalnızca
> okudum, düşündüm ve size öneriler hazırladım. Aşağıda ne bulduğumu,
> ne önerdiğimi ve nereden devam edebileceğinizi anlatıyorum. Karar
> tamamen sizin — burada yazılanların hiçbiri "yapıldı" demek değil.

---

## Neden bu gece bunu yaptım

Dün siz Cursor ile birlikte Rosso'nun **neden var olduğunu** yeniden
yazdınız — iki yeni doküman ortaya çıktı ve bunlar şunu söylüyor:

> *Sorun özellik eksikliği değil. Sorun, bu güzel hikâyenin ürünün her
> köşesine aynı güçle yansımaması.*

Ben de geceyi, bu cümleyi ciddiye alıp gerçek uygulamayı (landing sayfası,
yükleme ekranı, ana panel, fiyat sayfası) tek tek gezerek geçirdim.
Amacım şuydu: *"Söylediğimiz şey ile gösterdiğimiz şey arasında ne kadar
fark var?"*

---

## En özet hali (30 saniyede)

Genel olarak iyi bir noktadayız — ama dört yerde net bir fark var:

1. **Ana sayfanın (landing) ilk cümlesi ve butonu hâlâ "taşıma aracı"
   diyor**, oysa yeni hikâye "seni anlatan bir ayna" diyor.
2. **Journey (Yolculuk)**, sizin "imza ürünümüz" dediğiniz özellik,
   ana sayfada **hiç görünmüyor**.
3. **Zevkin (Taste) sayfası** çok teknik/bilimsel kelimeler kullanıyor
   ("Kimlik", "DNA", "Kronotype", "Evrim") — oysa Journey sayfası zaten
   çok daha sıcak bir dilde ("Yolculuk", "hikâyen").
4. **ZIP yükleme beklerken** ekranda tek bir sabit cümle var ("Verilerin
   analiz ediliyor") — dün yazdığınız vizyon, bu bekleme süresinin
   gerçek ilerlemeyi anlatan, değişen cümlelerle desteklenmesini istiyor.

Bunların hepsi için ayrı, detaylı öneri dosyaları hazırladım (aşağıda linkler var).

---

## Ayrıca: eski dokümanlarımızı da tarattım

Sizin isteğinizle, tüm doküman arşivimizi (yaklaşık 90 dosya) tek tek
gözden geçirdim — hangileri güncel, hangileri artık yanlış bilgi taşıyor.
En önemli bulgu şu:

**Bir araştırma notumuz, geçmişte bize 6,4 saatlik bir cezaya mal olan
bir yöntemi hâlâ "iyi fikir" olarak öneriyor.** Kod bu yanlış öneriye
uymuyor (biz doğrusunu yapıyoruz), ama dosyanın kendisi hâlâ orada duruyor
ve biri ileride yanlışlıkla ona bakıp aynı hatayı tekrarlayabilir.

Bunun gibi 4-5 tane daha küçük tutarsızlık buldum (bir tasarım dosyası
artık kullanılmayan bir renk şeması taşıyor, birkaç plan dosyasında
"henüz yapılmadı" yazan ama aslında bitmiş işler var). Detaylı liste
aşağıda.

---

## Hazırladığım dosyalar (okumak isterseniz)

Her biri kısa, tek bir konuya odaklı:

1. **[`oneri-landing-sayfasi.md`](../../docs/vision/oneri-landing-sayfasi.md)** —
   Ana sayfanın başlığı, butonu ve Journey'in neden hiç görünmediği.
2. **[`oneri-zip-bekleme-deneyimi.md`](../../docs/vision/oneri-zip-bekleme-deneyimi.md)** —
   Veri yüklerken bekleme ekranının nasıl daha "canlı" hissettirebileceği.
3. **[`oneri-statik-sayfalar.md`](../../docs/vision/oneri-statik-sayfalar.md)** —
   Fiyatlandırma ve Yardım sayfalarındaki küçük dil sorunları.
4. **[`oneri-urun-dili-ve-jargon.md`](../../docs/vision/oneri-urun-dili-ve-jargon.md)** —
   Zevkin (Taste) sayfasındaki teknik kelimelerin listesi ve alternatifleri.
5. **[`gece-turu-dokuman-envanteri.md`](gece-turu-dokuman-envanteri.md)** —
   Hangi eski dokümanların artık güncel olmadığı, tam liste.

---

## Bir şey daha fark ettim (bilginize, öneri değil)

Birkaç gün önce eklediğiniz görsel klasörünü (`design-components/art-images/`)
kontrol ettim — merak etmeyin, buradaki tüm görseller (vibe kartları ve
11 tanesi ek olarak) zaten uygulamada kullanılıyor, kayıp bir şey yok.
Bu bir kaynak arşivi, doğru şekilde bağlanmış durumda.

---

## Sizden bir şey istemiyorum — ama isterseniz

Bu dosyaların hiçbiri acil değil. İsterseniz birini okuyup "bunu yap"
dersiniz, ben uygularım. İsterseniz hepsini bir kenara koyup başka bir
şeyle devam ederiz. Ben yalnızca gördüklerimi dürüstçe yazdım.

İyi uyanışlar Efendim.
