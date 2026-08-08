> ## ✅ BU DOSYADAKİ ÇELİŞKİLER ÇÖZÜLDÜ (2026-07-25) — artık REFERANS/tarihsel
>
> Bu dosya 22 Temmuz kayıp-veri sonrası (21 Temmuz'daki plan içerikleri
> gitignore yüzünden kayboldu) Efendim'in tespit ettiği çelişkilerin listesiydi.
> **Hepsi ele alındı ve çözüldü:**
> - #1 Sosyal çevre (FAZ 3): Plan 03 UYGULANDI (get_suggestions'a entegre, canlı).
> - #2 SMTP/KVKK: SMTP bilinçli ⏸ (Efendim kararı); KVKK şimdilik mailto ile.
> - #3 UPPERCASE: mono eyebrow/etiket istisnası design.md'de netleşti (çelişki yok).
> - #4 Renk geçişi: journey'de framer useScroll EKLENMEDİ (perf), 1400ms CSS
>   easing tercih edildi — dosya 04 performans kuralına uyumlu.
> - Planlar 01-04 + bug raporu 06 UYGULANDI → hepsi `archive/planlar/`'da.
>
> Aşağısı o günkü ham teşhis — tarihsel, artık bağlayıcı değil.

Jarvis planlar klasörü çok karıştı, maalesef birlikte 21 temmuz ve öncesinde hazırladığımız plan içerikleri kayboldu ve yerine getirmeye çalıştım ama dosyalar gitignore da olduğu için kayboldu. O yüzden uygulamaya geçmeden önce durumu görmek gerçekte ne nasıl tespit etmek lazım. Ayrıca plans dışındaki diğer docs klasörleri içeriğinde bir sorun yok. Şuan elimizdeki en güncel ve hataları bilen üst otorite diyebileceğimiz dosya "C:\Users\ts\Desktop\Coding\project-rosso\project-rosso\docs\decisions\bug-error-mistake-report.md" dosyası, bunlar benim sayfayı incelerken tespit ettiğim sorunlar ve yine burda yazanları ölçüp görerek uygulamaya dökmen lazım. Herşeyden önemlisi docs/plans klasöründeki her plan dosyası şaibeli olduğu için baştan yazılmalılar ve öyle uygulanmalılar. Tespit edilen bazı çelişkileri yazıyorum:

1. Sosyal Çevre (FAZ 3) Durum Uyuşmazlığı
En kritik süreç uyuşmazlıklarından biri, öneri motorunun güncel durumu ile ilgilidir.

Ana plan dosyası olan 00, FAZ 3 (sosyal çevre/follows) kısmının henüz uygulamaya geçmediğini ve kod beklediğini açıkça belirtiyor.

Öneri motoru detaylarını barındıran dosya 03 ise FAZ 3 Sosyal Çevre RPC'sinin canlıda (CANLI) olduğunu ve tamamlandığını ifade ediyor.

Bu çelişki, UI entegrasyonu (FAZ UI-1) için backend'in hazır olup olmadığı konusunda net bir blokaj yaratıyor.

2. SMTP Altyapısı ve KVKK E-posta Gönderimi
Özellik talepleri ile altyapı dondurma kararları arasında doğrudan bir mantık çelişkisi bulunuyor.

Ana plan dosyası olan 00, SMTP geçişinin bekletildiğini, kodda hiç e-posta altyapısı olmadığını ve tetik gelene kadar bu konuya dokunulmayacağını kesin bir dille vurguluyor.

Hata ve onarım planlarını içeren dosya 06 ise P2 öncelikli işler altında, kullanıcı verilerini ZIP olarak hazırlayan ve e-posta ile gönderen bir tetikleyicinin worker tarafına bağlanmasını talep ediyor.

E-posta altyapısı (SMTP) bilinçli olarak durdurulmuşken, KVKK veri talebi için e-posta gönderen bir akışın inşa edilmesi teknik olarak imkansızdır.

3. Tipografi Kuralları ve UPPERCASE Yasağı
Tasarım anayasasını belirleyen dosyalar arasında bir "istisna" çelişkisi mevcut.

Kendisini diğer tüm planlardan üstün bir otorite olarak tanımlayan dosya 04, UI etiketlerinde "text-transform: uppercase" kullanımını istisnalar hariç kesinlikle yasaklıyor.

Journey tasarım dokunuşlarını içeren dosya 02 ise, Bento kutularının içindeki "DİNLEDİĞİN TÜRLER" veya "KEŞİF" gibi başlıkların tamamen UPPERCASE olması gerektiğini emrediyor.

Dosya 04 en üst otorite olduğuna göre, Dosya 02'nin Bento panellerindeki bu sert uppercase ısrarı sistemin genel UI anayasası ile doğrudan çelişiyor.

4. Animasyon Performansı ve Zemin Rengi Geçişleri
Rosso'nun performans bütçesi ile yaratıcı vizyonu arasında teknik bir çatışma var.

Otorite belge olan dosya 04, animasyonlarda yalnızca transform ve opacity özelliklerinin hareketlendirilmesini şart koşuyor ve layout tetikleyicilerini yasaklıyor.

Journey geliştirmelerini anlatan dosya 02, ekran kaydırıldıkça renklerin (arka plan gradyanlarının) piksel piksel birbirine bağlanmasını ve birbirinin içinde erimesini talep ediyor.

Tarayıcı render mekanizmasında arka plan rengi (background-color veya gradient) geçişleri opacity veya transform değildir; tarayıcıda paint (boyama) işlemlerini tetikleyerek performans maliyeti yaratır ve bu durum dosya 04'ün katı kurallarını ihlal eder.

