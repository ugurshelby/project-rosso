> ✅ **UYGULANDI (2026-07-27) — bu arşiv, otorite değil.** Efendim'in bu ham
> ilham metni frontend otomatik test sistemine dönüştü:
> - **Katman 1 (baseline'sız layout audit):** `e2e/layout-audit.spec.ts` — taşma/
>   binme/ekran-dışı/çökme/yatay-scroll, 6 public sayfa × masaüstü+mobil, 13/13 CANLI.
> - **Katman 2 (görsel regresyon):** `e2e/visual/visual-regression.spec.ts` —
>   piksel kıyası, baseline Efendim onaylı (`npm run e2e:visual:update` → onay).
> - Kural project rules §4.5'e kazındı: "istedikçe çalıştır, her faz sonu değil".
> - Komutlar: `npm run e2e` (audit) · `e2e:visual` · `e2e:visual:update`.
>
> Aşağısı Efendim'in orijinal notu (bağlam için saklandı).

---

çoğu kod işinde yaptığımız: worker test + web test + lint + type-check, sıfır regresyon tipi testleri görünce merak ettim aynı teslteri ui frontend ux gibi işlerde de yapabilir miyiz diye. Gemini'a sordum o da bana birkaç yöntem ve tip önerdi bunları incele, ek olarak şunlar da iyi ve bunlardan farklı olarak bunu yakalar dediğin testleri de ekle ve frontend işleri için de bir oto kontrol mekanizması kurmuş olalım. Bazen yaptığın işlerde kartlar birbirine yapışık olabiliyor, alakasız yerde bir buton olabiliyor, bir tasarımda yazı okunamıyor vs. Bu tür hatalar yakalanmış olur. Senden istediğim bu tür testleri her faz sonunda değil, ben istedikçe uygulaman. Ben örneğin sana büyük bir ui işi bıraktım gece oturumunda, sen tüm kodları vs yaptıktan sonra testi yaparsın tüm hataları görür düzeltirsin, her fazda yapmak işi gereksiz yavaşlatıyor. 

Frontend arayüzünün görsel bütünlüğünü korumak için kullanılan test tipine Visual Regression Testing (Görsel Regresyon Testi) denir.

İşte bu sistemin mantığı ve işleyişi:

Görsel Regresyon Testi (Visual Regression Testing)
Bu test tipi, koddaki mantık hatalarına değil, ekrandaki piksellere odaklanır. Senin örneğindeki gibi bir butonun yanlışlıkla margin-top: -500px alıp ekranın dışına çıkmasını veya bir görselin üstüne binmesini anında yakalar.

Nasıl Çalışır? (Baseline Mantığı)
Sistem bir "Kıyaslama Noktası" (Baseline) üzerine kuruludur:

Baseline (Referans) Oluşturma: Uygulamanın sağlıklı, arayüzünün düzgün olduğundan emin olduğun bir anında, test aracı tüm sayfaların veya bileşenlerin (component) ekran görüntülerini (screenshot) alır. Bunları "altın standart" olarak kaydeder.

Değişiklik ve Test: Sen kodda bir değişiklik yaparsın (örneğin CSS refactoring veya yeni bir özellik ekleme) ve testleri çalıştırırsın.

Karşılaştırma: Test aracı, uygulamanın yeni haliyle tarayıcıda gizlice açar, tekrar ekran görüntüleri alır ve bu yeni görüntüleri, kayıtlı Baseline görüntüleri ile piksel piksel karşılaştırır.

Hata Raporu (Diff): Eğer iki resim arasında, belirlenen toleransın üzerinde bir fark varsa test kalır. Araç sana iki resmi üst üste koyup farkı kırmızı/pembe renkle vurgulayan bir "Diff" (Fark) resmi sunar.

Örnek Senaryo: Absürt Buton Yerleşimi
Baseline: Giriş yap butonu, formun altında, ortalı ve mavi.

Hata: Yanlış bir CSS kuralı yüzünden buton sol üst köşeye kaydı ve pembe oldu.

Visual Test: Karşılaştırma yapar.

Sonuç: Test kalır. Fark raporunda butonun eski yerindeki boşluk ve yeni yerindeki pembe karaltı kırmızıyla işaretlenir. Agent veya QA mühendisi bu raporu görünce "Arayüz bozulmuş" der.

En Popüler Görsel Test Araçları
Bu testleri yapmak için frontend ekosisteminde yaygın kullanılan araçlar:

Playwright (Visual Comparisons): Modern E2E test aracıdır. Kendi içinde dahili olarak .toHaveScreenshot() fonksiyonu ile görsel karşılaştırma yapabilir.

BackstopJS: Sadece görsel regresyon testine odaklanan, açık kaynaklı ve çok güçlü bir araçtır.

Chromatic: Eğer Storybook (bileşen kütüphanesi) kullanıyorsanız, Chromatic bulut tabanlı bir görsel test hizmeti sunar. Her git push sonrasında bileşenleri görsel olarak tarar.

Percy (BrowserStack): Yine bulut tabanlı, yaygın kullanılan bir görsel test platformudur.

Frontend Test Piramidi (Özet)
Arayüzün sağlıklı olması için agent'ların yaptığı diğer frontend testlerini de hatırlayalım:
Test Tipi,Ne Kontrol Eder?,Örnek
Unit Test,En küçük kod parçası (fonksiyon/bileşen).,Butona basınca onClick fonksiyonu çalışıyor mu?
Integration Test,Bileşenlerin birlikte çalışması.,Form doldurulup butona basınca API'ye doğru veri gidiyor mu?
E2E Test (User Flow),Kullanıcının tüm akışı.,"Kullanıcı sepete ürün ekleyip, ödeme yapıp ""Başarılı"" sayfasını görüyor mu?"
Visual Test,Arayüzün görünümü ve düzeni.,"Buton doğru yerde, doğru renkte ve düzgün görünüyor mu?"