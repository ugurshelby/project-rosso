# Öneri — Landing Sayfası (Gece Analizi, 2026-07-15/16)

> Bu doküman bir öneri listesidir, karar değildir. Efendim okuyup istediğini
> seçer, istediğini reddeder. Hiçbir kod değişikliği yapılmadı.
>
> **Neden bu doküman var:** Bugün eklenen iki felsefe dokümanı
> (`urun-felsefesi-kuzey-yildizi.md`, `yaratici-vizyon-ui-copy.md`) landing sayfası için
> net bir yön çiziyor ama şu anki gerçek landing sayfası o yöne göre değil,
> eski bir mantıkla yazılmış. Aradaki farkı somut olarak gösteriyorum.

---

## Şu an ne var (mevcut siteyi inceledim)

Ana sayfa (`src/app/(marketing)/page.tsx`) şöyle bir sırayla ilerliyor:

1. Büyük "ROSSO" başlığı + kısa açıklama
2. Ana buton: **"Müziğini taşımaya başla"**
3. Dört özellik kartı: Çalma listesi taşıma, Dinleme profili, Recap, Paylaşım
4. Bir örnek Recap kartı önizlemesi
5. Üç adımlı "nasıl çalışır" (platform bağla → hedef seç → hazır)
6. Kapanışta yine "Ücretsiz başla" butonu

## Bugünkü yeni vizyonla arasındaki fark

Efendim'in bugün yazdığı felsefe metni şunu söylüyor: *"Landing uygulamayı
anlatan yer değildir. Tek amacı kullanıcıyı 'Ben bunu görmek istiyorum'
noktasına getirmektir."* Yani landing bir özellik listesi değil, bir merak
uyandırma aracı olmalı.

Şu anki sayfa tam tersini yapıyor — daha ilk saniyede "playlist taşıma"yı öne
çıkarıyor ve dört özelliği art arda sıralıyor. Bu, teknik olarak doğru ama
duygusal olarak sönük: kullanıcı "bu bir taşıma aracı" diye algılayıp geçebilir,
oysa Rosso'nun asıl gücü ("seni anlatıyorum") hiç hissettirilmiyor.

Ayrıca dikkat çekici bir boşluk: Efendim'in "imza ürün" dediği **Journey**
(hayatının müzik üzerinden hikâyesi) landing sayfasında **hiç geçmiyor**.
Recap var, Journey yok.

## Önerilerim

### 1. Ana başlığı ve ilk cümleyi değiştir

Şu anki: *"Müzik geçmişin senin. Rosso onu anlatır — platformlar arasında
taşır, yıllardır dinlediğin müziği özetler..."*

Önerim, felsefe dokümanındaki cümlelerden birini merkeze almak, örneğin:

> **Spotify sana ne dinlediğini gösterir. Rosso, bunu dinleyen insanı anlatır.**

Bu cümle zaten Efendim'in kendi yazdığı metinlerde iki ayrı dokümanda geçiyor
— yani zaten onaylanmış bir cümle, sadece landing'e taşınmamış.

### 2. Ana butonu (CTA) yeniden düşün

Şu anki ana buton: *"Müziğini taşımaya başla"* — bu, "Rosso bir taşıma aracı"
mesajı veriyor.

Öneri: Ana butonu kimlik/keşif odaklı bir ifadeye çevir, örneğin
*"Müzik kimliğini keşfet"* veya *"Kendini gör"* gibi. Taşıma özelliği hâlâ
var ve önemli — ama ikinci sırada, ana kapı olmasın.

### 3. Journey'i landing'e ekle

Şu anki dört özellik kartı: Taşıma, Dinleme profili, Recap, Paylaşım.
Journey hiç yok. Eğer Journey gerçekten "imza ürün" olacaksa, landing'de
en az bir özellik kartı ya da ayrı bir bölüm hak ediyor. Belki şöyle bir
cümle: *"Yılların dinleme geçmişini, hayatının hikâyesi olarak oku."*

### 4. "Merak" bölümü ekle (yeni bir fikir)

Felsefe dokümanında şöyle bir örnek var (Efendim'in kendi taslağı):

> 2019 → İlk kez gece 03.00'te müzik dinlemeye başladın.
> 2021 → Hiç fark etmeden müzik zevkin değişti.
> 2024 → Bunu sen hatırlamıyorsun. Ama müziğin hatırlıyor.
> → Rosso → Müziğin üzerinden seni anlatıyoruz.

Bu tarz kısa, hikâye anlatan bir bölüm hero'nun hemen altına eklenebilir —
özellik listesinden önce, "bu neden ilginç" hissini vermek için. Şu anki
sayfada bu tür bir "duygusal giriş" bölümü yok, direkt özelliklere geçiliyor.

### 5. Recap önizlemesindeki metni gözden geçir

Şu anki önizleme kartında "En çok dinlediğin şarkı 41 kez çaldı. Bu ayın
kimliği bu." yazıyor — bu aslında iyi bir örnek, felsefenin istediği
"veri + anlam" ikilisine yakın. Bunu bozmaya gerek yok, sadece yanına
benzer bir Journey örneği eklenebilir.

## Ne yapmadım / karar sizin

- Hiçbir metni/kodu değiştirmedim.
- Kesin cümleleri yazmadım — bunlar örnek/yön, siz veya bir sonraki
  yazım turu netleştirir.
- Buton renginin/tasarımının nasıl olacağına girmedim, bu ayrı bir konu.

## Sıradaki adım (öneri)

Bu doküman onaylanırsa, gerçek copy (metin) yazımı ayrı bir iş olarak plana
eklenip yapılabilir — kod değişikliği küçük (birkaç metin satırı + belki bir
yeni bölüm bileşeni), riski düşük.
