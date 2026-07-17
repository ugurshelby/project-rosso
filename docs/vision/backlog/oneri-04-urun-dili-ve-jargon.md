# Öneri — Ürün Dili ve Jargon Temizliği (Gece Analizi, 2026-07-15/16)

> Öneri listesi, karar değil. Kod değişikliği yapılmadı.
>
> Bugünkü felsefe dokümanı (`rosso-creative-vision.md` §8) şunu net söylüyor:
> "Öne çıkar: hikâye, dönem, değişim, iz, anı, yolculuk, alışkanlık, ses.
> Mümkün olduğunca görünmez: identity, analysis, insight, behavioral signals,
> profile." Bu ilkeyi gerçek ekranlarda taradım — hem hangi sayfaların zaten
> bu dile uygun olduğunu hem de nerede tersine düştüğünü buldum.

---

## İyi haber: Journey sayfası zaten doğru dilde

Journey (Yolculuk) sayfasında kullanılan başlıklar tam istenen tonda:
**"Müzikal Yolculuk"**, **"Senin hikâyen"** gibi ifadeler zaten kullanılıyor.
Burada değişiklik önermiyorum — bu sayfa diğerlerine örnek olabilir.

## Asıl gerilim: Taste (Zevkin) sayfası

Taste sayfası, tam tersi yönde — teknik ve bilimsel bir dil taşıyor:

| Şu anki başlık | Nerede | Neden dikkat çekici |
|---|---|---|
| "Müzikal Kimlik" | Zevkin sayfası en üst başlık | "Kimlik" kelimesi, felsefenin "görünmez olsun" dediği "identity"nin doğrudan Türkçesi |
| "Kimliğin" | Aynı sayfa, rozet bölümü | Aynı sorun, "Kataloğun işlendikçe kimliğin derinleşiyor" cümlesinde |
| "Tür DNA'sı" | Genre bölümü başlığı | "DNA" bilim/teknoloji çağrışımı yapıyor, hikâye dilinden uzak |
| "Kronotype analizi" | Gün ritmi bölümü (ekran okuyucularda duyuluyor) | Hem yabancı kelime ("Kronotype") hem "analiz" bir arada — en teknik ikisi |
| "Dönemsel Evrim" | Zaman çizgisi bölümü | "Evrim" biyoloji kelimesi, "dönem" kısmı iyi ama "evrim" garip duruyor |
| "Kalıcı Kimlik" | Vibe kartı üstü | Yine "kimlik" |
| "Zevk profili" | Gizlilik ve Keşif sayfalarında | "Profil" kelimesi teknik-hissi taşıyor, "zevk" ile biraz yumuşatılmış ama tam çözmüyor |

## ZIP yükleme ekranında da bir örnek var

`spotify-export.tsx` sayfasındaki bekleme mesajı doğrudan **"Verilerin analiz
ediliyor"** diyor — bu da felsefenin istemediği "analiz" kelimesini kullanıcıya
gösteriyor. (Bu konuyu ayrıca `oneri-02-zip-bekleme-deneyimi.md` dosyasında da
ele aldım, orada mesajın aşamalı hale getirilmesini önermiştim — burada ek
olarak "analiz" kelimesinin kendisinin de değişmesini öneriyorum.)

## Önerilerim

### 1. "Kimlik" kelimesini Taste sayfasında gözden geçir

Şu an neredeyse her başlıkta "kimlik" var. Alternatif öneriler (örnek, kesin
değil):
- "Müzikal Kimlik" → "Müzik Karakterin" ya da doğrudan "Sen"
- "Kalıcı Kimlik" → "Değişmeyen Yanın"

### 2. "DNA" ve "Kronotype" kelimelerini değerlendir

Bunlar İngilizce/bilimsel kelimeler, Türkçe karşılıkları daha sıcak durabilir:
- "Tür DNA'sı" → "Tür Karışımın" ya da "Neyi Ne Kadar Dinliyorsun"
- "Kronotype analizi" (yalnızca ekran okuyucuda duyuluyor ama yine de önemli)
  → "Gün İçindeki Ritmin"

### 3. "Evrim" yerine "değişim" kullan

Felsefe dokümanı zaten "değişim" kelimesini öne çıkarılacaklar listesinde
sayıyor. "Dönemsel Evrim" → "Zaman İçinde Değişimin" gibi bir başlık hem
dokümanla örtüşür hem daha doğal okunur.

### 4. "Zevk profili" için bir alternatif düşünülebilir

Bu kelime iki farklı yerde (Gizlilik sayfası, Keşif sayfası) geçiyor.
"Profil" kelimesi hafif teknik ama "zevk" ile zaten yumuşatılmış — bu,
diğerlerine göre daha az acil bir değişiklik. İsterseniz "senin zevkin"
gibi daha kişisel bir ifadeye çevrilebilir.

### 5. Genre Identity Card'ın alt metni çevrilmemiş

`genre-identity-card.tsx` içinde bir görsel açıklaması hâlâ İngilizce kalmış:
`alt="Genre Identity"`. Bu, ekran okuyucu kullanan kullanıcılar için görünür
(duyulur) bir metin — küçük ama gerçek bir eksik, düzeltilmesi kolay.

## Neden bu kadar önemli olabilir

Taste sayfası aslında Rosso'nun en güçlü özelliklerinden biri (zevk analizi
gerçekten iyi kurulmuş), ama dili şu an "bilimsel bir rapor okuyorum" hissi
veriyor. Journey sayfası aynı derinlikteki veriyi "seni anlatan bir hikâye"
gibi sunuyor. Bu iki sayfa arasındaki dil farkı, Efendim'in bugün yazdığı
"hikâyenin her yüzeye aynı güçle yansımaması" teşhisinin tam somut örneği.

## Sıradaki adım (öneri)

Bu bir metin (copy) değişikliği — kod riski düşük, çoğu değişiklik tek
satırlık başlık güncellemesi. İsterseniz önce Taste sayfasının başlıklarını
(en görünür olanlar) tek bir turda güncelleyip sonucu görebiliriz.
