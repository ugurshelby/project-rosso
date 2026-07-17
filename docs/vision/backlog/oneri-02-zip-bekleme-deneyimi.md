# Öneri — ZIP Yükleme Bekleme Ekranı (Gece Analizi, 2026-07-15/16)

> Öneri listesi, karar değil. Kod değişikliği yapılmadı.

---

## Şu an ne var

Kullanıcı Spotify verisini (`/data` sayfasından) yüklediğinde, işlem sürerken
ekranda şunlar görünüyor:

- Bir animasyon (Matrix tarzı, 0/1 rakamları akan bir görsel — zaten var ve güzel)
- Sabit bir başlık: **"Verilerin analiz ediliyor"**
- Sabit bir açıklama: **"Bu işlem biraz sürebilir — tamamlandığında burada
  göreceksin. Sayfadan ayrılabilirsin."**
- Dosya adı ve tarih aralığı (varsa)

İşlem sırasında bu mesaj **hiç değişmiyor** — kullanıcı 5 dakika sonra da,
30 dakika sonra da aynı cümleyi görüyor.

## Bugünkü vizyonla fark

Efendim'in bugün yazdığı yaratıcı vizyon dokümanı şunu net söylüyor:

> Mesajlar **gerçekten yapılan analizlere** dayanmalı. Sahte loading yok.

Ve örnek olarak şöyle bir akış veriyor:

> Müzik geçmişin okunuyor… → 18.432 dinleme bulundu → İlk müzik dönemin
> bulundu → Gece alışkanlıkların analiz ediliyor → Yıllardır değişmeyen
> parçaların bulundu → İlk hikâyen hazırlanıyor.

Yani mesajın zamanla **değişmesi** ve gerçekten **o an ne olduğunu** anlatması
bekleniyor. Şu anki tek-cümlelik statik mesaj bu hedeften uzak.

**İyi haber:** Bunu gerçek verilerle yapmak mümkün, çünkü sistem zaten arka
planda kaç kaydın işlendiğini sayıyor (worker tarafında `processed_events`,
`total_events` gibi sayılar zaten tutuluyor — yani "sahte" bir sayı
uydurmaya gerek yok, gerçek ilerleme zaten ölçülüyor).

## Önerilerim

### 1. Mesajı aşamalara böl, gerçek sayılarla besle

Şu anki tek mesaj yerine, işlem ilerledikçe değişen 3-5 aşamalı bir mesaj
dizisi önerebiliriz, örneğin:

1. "Dosyan alındı, okunmaya başlıyor…"
2. "X bin dinleme kaydı bulundu" (gerçek sayı, sistem zaten biliyor)
3. "Şarkılar ve sanatçılar eşleştiriliyor…"
4. "Neredeyse hazır — hikâyen derleniyor…"

Bunun için worker'ın zaten hesapladığı ilerleme sayısını ekrana yansıtan
küçük bir bağlantı gerekir — büyük bir değişiklik değil, orta boy bir iş.

### 2. "Sayfadan ayrılabilirsin" mesajını yumuşat

Şu anki cümle doğru bilgi veriyor ama "biraz sürebilir" ifadesi biraz
özür diler gibi duruyor. Felsefe dokümanı bekleme süresini bir **dezavantaj
değil, bir ritüel/deneyim** olarak çerçevelemek istiyor:

> "1–2 günlük hazırlık dezavantaj gibi görünmesin. Journey anında rapor gibi
> hissettirmemeli — bir arşivin çözümlenmesi gibi hissettirmeli."

Bu, özellikle **Journey'nin uzun (1-2 gün süren) hazırlığı** için geçerli —
oysa şu anki ZIP yükleme ekranı bunu "aksaklık" gibi anlatıyor
("biraz sürebilir"). Öneri: dili "bekle, hazırlanıyoruz" yerine
"geçmişin şu an derinlemesine okunuyor" tonuna çevirmek.

### 3. Journey'nin kendi bekleme ekranı (ayrı, henüz yok)

Şu anki bekleme ekranı yalnızca ZIP yükleme (`/data`) sayfasında var. Journey
sayfası için ayrı bir "hazırlanıyor" ekranı olup olmadığını kontrol ettim —
Journey mevcut verilerle **anında** hesaplanıyor (bekleme yok), yani bu öneri
şu an için yalnızca ZIP yükleme ekranına uygulanabilir. Eğer ileride Journey
için ayrı, uzun süren bir hazırlık adımı eklenirse (felsefe dokümanı bunu
öneriyor: "1-2 günlük hazırlık"), o ekran için de aynı aşamalı-mesaj mantığı
kullanılmalı.

## Ne yapmadım

- Worker tarafına dokunmadım, hiçbir ilerleme-hesaplama kodu yazmadım.
- Kesin metinleri netleştirmedim, bunlar örnek.

## Sıradaki adım (öneri)

Bu fikir onaylanırsa iki parçalı bir iş olur: (1) worker'ın zaten hesapladığı
ilerlemeyi arayüze aktaran küçük bir bağlantı, (2) aşamalı mesaj metinleri.
İlk parça biraz teknik iş gerektirir, ikincisi yalnızca metin değişikliği.
