# PROJECT ROSSO — RECAP & MUSICAL JOURNEY MASTER SPECIFICATION

> **Amaç:** Rosso'nun iki ana anlatı yüzeyi olan **Recap** (Aylık/Yıllık Özet) ve **Musical Journey** (Müzikal Otobiyografi) modüllerinin arayüz mimarisi, animasyon koreografisi, veri modeli ve karakterizasyon kurallarının tek otorite belgesidir.
> **Geliştirici Notu:** Bu döküman, Claude Code ile projede yürütülecek geliştirmelerin, veritabanı şemalarının ve UI bileşenlerinin tasarımında mutlak rehber (ground truth) olarak kullanılacaktır.

---

## 1. STRATEJİK YÖNELİM & ORTAK FELSEFE

Rosso, `stats.fm` ve `Spotify Wrapped` gibi servislerin mekanik, soğuk ve kullanıcıyı yoran pratiklerini reddeder. 

- **Temel Motto:** *"Wrapped bir parti, Rosso bir günlük."*
- **Lehine Çerçeveleme (Beneficial Framing):** Veriler kullanıcıyı yargılamak veya etiketlemek için değil, onun müzikal tercihlerini edebi ve felsefi bir dille kutlamak için işlenir.
- **Tasarım Bağımsızlığı (Autonomous UI):** `/recap` ve `/journey` modülleri, Rosso'nun ana uygulamasındaki tasarım dilinden görsel olarak tamamen **özgür ve bağımsızdır**. Burası gradyan patlamalarının, dinamik tipografinin ve senkronize animasyonların yer aldığı özerk bir festival alanıdır.

---

## 2. Genel Sayfa Kararları ve yeniden düzenleme işlemleri (recap modülünden bağımsız) 

Kullanıcı deneyimini yoran ve mobil ergonomiyi bozan **sağa-sola kaydırma (side scroll) hamleleri Rosso'da tamamen yasaklanmıştır**. Tüm Recap sayfası, hem mobil hem desktop platformlarda dikey akışta çözümlenen keskin bir **Bento Grid** yapısıyla inşa edilir. Şuan Recap sayfası: "**HaftalıkAylıkYıllıkTüm Zamanlar"olarak** Toplam Dinleme Suresi, **Şarkı, Sanatçı ve** Playlistsayılarını gösteriyor en başta, ek olarak seçili zaman dilimine bağlı **En Çok Dinlenen şarkılar gösteriliyor. Bunlar tamamen sayfamızın Home yani dashboard sayfasında olmalı, burası recaplerin ve musical journey kapsülünün bulunacağı sayfa olarak tasarlanmalı. En başta aktif olarak ikili kart (last monthly recap ve last yearly recap) bulunmalı. Örneğin ben 26 haziran 2026 tarihinde girdiğimde Mayıs 2026 ve 2025 recaplerini görmeliyim, tamamlanmış son ay ve tamamlanmış son yıl gibi düşün, bir yıl veya ay tamamlanmadan recap oluştuurlmaz gösterilmez. Dinleme Dağılımı ve Platform Dağılımı ve Müzik Zevkin TASTE sayfasına yönelndirme yapan kartlar da yine recap sayfamıza değil dashboard sayfamıza ait olmlaı. Bu öğeler birebir taşınabilir, sayfanın mecut hallndeki layout ve tasarım güzel. ama yeri recap sayfası değil. Dediğim gibi recap sayfasında ikili kart şeklinde aylık ve yıllık recapler, archive section içerisinde de (yıllık ve aylık toggle ile görünüm ve recapler değişmeli, tıpkı top songs/top artist gibi yaptığımız gibi) geçmiş recapler olmalı güzel bir asimetrik bento grid ile her recap bir kart olarka tasarlanmalı ve gösterilmeli. mevcut dashboard sayfamız zaten çok eksik ve anlamsız sadece "**Genel Bakış ve merhaba yazısı kalmalı" ne de olsa bu bir homepage, recapten taşınmasını istediğim kısımlar buraya gelmeli. ek olarak aşağıda bahsettiğimiz 

### A. Recently Played (Son Dinlenenler) Hücresi

- Yana kayan kartlar yerine, dikey sıralanmış, kompakt ve temiz bir **Son 5 Şarkı** listesi.

### B. Your Recaps (Hızlı Erişim) Hücresi

- Karmaşık arşiv yığınları yerine sadece iki vurgulu kapak kartı: **Son Aylık Recap** ve **Son Yıllık Recap**. Tıklandığı an ilgili dönemin tam ekran *story-deck* akışını tetikler.

bu sectionlar da olmalı. Böylece dashboard sayfasında: Recently Played section, Your Recaps section (Hızlı Erişim) Hücresi, Your Listenings section (ki bu recap sayfasında zaten zaman dilimi seçilebilir halde var olan kısım, şuan Toplam Dinleme Suresi saat olarak var, Şarkı,Sanatçı sayıları var (playlist sayısı da var ama onu kaldıralım gereksiz) **En Çok Dinlenen top 5 songs var yine bir toggle ile top 5 artists de olmlaı. Profile sayfamızdaki En İyi kartı zaten tam olarak bunu yapıyor, bunun sadece zaman dilimi seçildiğinde günclelenen versiyonu gibi düşünelim.), Dinleme Dağılımı section ve Platform Dağılımı sectionları olacak. yukarıda bahsettiğim şuan recap sayfasında olan Müzik Zevkin TASTE sayfası yönlendirme kartının tasarımı ve temsil ettiği şey de güzel, bu kart tabiki recapten dashboarda taşınacak fakat şöyle: [recap sayfamıza zaten](http://localhost:3847/recap)** Your Recaps section sayesinde gidebiliyoruz (recap direkt açılıyor ama bittiğinde ya da kapatıldığında artık dashboardda değil recap sayfasında olmalıyız), taste, Playlists ve Profile sayfaları için dashboard sayfamızda tıpkı şuan recapte taste sayfası için olan gibi yönlendirme kartları olmlaı o sayfaya özel hazırlanmış en altta. Ve bence taşı sayfası playlists sayfasına taşınabilir bir section olarak. hatta öyle olmalı direkt. ayarlar sayfasında açılan otomasyonlar yönlendirmesi kalsın ama otomasyonlar sayfası yine playlists sayfasından da açılabilir olmalı bu taşı sayfası oraya section olarak eklenecek ya, onun altında veya yanında (bu playlist sayfasındaki layout tamamen sana kalmış) orda olur. 

---

## 3. AYLIK RECAP MİMARİSİ

Aylık Recap, kullanıcının taze bir dönemdeki müzikal durumunu donduran estetik bir **fotoğraftır**. Haftalık recap mantığına karşıyız, aylık ve yıllık yeterli. 

### A. Kart Dizilimi (Story-Deck Layout)

1. **Kapak (Start Screen):** Büyük takvim adı (Örn: *"Mayıs 2026"*) + **Karakteristik Füzyon Başlığı** (Örn: *"Uykusuz Indie Ayı"*).
2. **Hacim (Volume):** Toplam dinleme dakikası ve bunu insani zaman birimlerine çeviren çerçeve cümlesi.
3. **Top Songs (Geçişli Ritim):** Dönemin en çok dinlenen 5 şarkısı.
4. **Top Artists (Geçişli Ritim):** Dönemin en çok dinlenen 5 sanatçısı.
5. **Tür Kimliği (Persona):** Dominant üst türün gradyan paleti ve soyut geometrik şekli.
6. **Kapanış (Summary Card):** Tek bir kompakt ekranda Top Song ve Top Artist özeti + Paylaşım (Export) CTA.

---

## 4. YILLIK RECAP MİMARİSİ

Yıllık Recap, koca bir senenin felsefi kapanışını, büyük kırılmalarını ve otobiyografik özetini sunan ağır, prestijli ve arşivlik bir **makro hikayedir**.

### A. Kart Dizilimi (Story-Deck Layout)

1. **Kapak (Start Screen):** Yıl adı (Örn: *"2026"*) + Yıllık Karakteristik Füzyon Başlığı.
2. **Hacim & Peak Day:** Toplam dinleme süresi + Yılın dakika bazında rekor kırılan mutlak zirve günü (*"21 Haziran, tam 537 dakika"*).
3. **Top Songs (Geçişli Ritim):** Yılın en iyi 5 şarkısı.
4. **Top Artists (Geçişli Ritim):** Yılın en iyi 5 sanatçısı.
5. **Top Albums (Yıllık Özel):** Aylık recap'lerde olmayan, sadece yıllık recap'e özel **Top 5 Albüm** listesi.
6. **Your Obsessions (Yıllık Takıntılar — Top 3):** Yılın genel listesinde kaybolan, ancak belli bir zaman bloğunda (2-3 hafta) kullanıcının aşırı yüksek frekansla üst üste dinleyip sonra bıraktığı şarkı/sanatçı/albümlerin `Top 3` kırılımı.
7. **Seasonal Aura Shift:** Yılın 4 mevsiminin (İlkbahar, Yaz, Sonbahar, Kış) dominant üst türlerini ve renk paletlerini karşılaştıran dairesel renk çarkı (*chromatic wheel*).
8. **The Unveiled Skips (Hafif Mizahi):** Uygulama içi eğlence amaçlı, o yıl ilk 5 saniyesinde en çok atlanan şarkı/sanatçı listesi.
9. **The Evergreen Set (Zamansızlar):** Yılın ilk aylarından son aylarına kadar istikrarlı şekilde listede kalan, zamana direnen en sadık 3 şarkı.
10. **Interactive Milestones (Giriş Anketi):** Zaman çizelgesini şekillendirecek animasyonlu mikro anket ekranı.
11. **The Summary Card (3-Card Rule):** Kapanış ve çoklu story export ekranı.

---

## 5. PERSONA MOTORU & KARAKTERİZASYON MATRİSİ

Kullanıcıların dönem başlıklarında göreceği füzyon tanımlar (Örn: *"Uykusuz Indie Ayı"*), LLM veya harici yapay zeka servislerine ücret ödemeden, tamamen veritabanı seviyesinde çalışan deterministik bir **Karakterizasyon Matrisi** ile hesaplanır:

- **Baskın Tür & Çeşitlilik (Shannon Entropy):** Kullanıcının dinleme geçmişinin ne kadar odaklı veya ne kadar dağınık (Eklektik) olduğunu ölçer.
- **Zaman Desenleri (Temporal Core):** Dinlemelerin yoğunlaştığı yerel saat aralıkları (Gece Kuşu, Şafak Dinleyicisi).
- **Yoğunluk vs. Keşif Katsayısı:** * *Sınırlı sayıda şarkıyı yüzlerce kez döndürenler:* **"The Loyal Custodian"** (Sadık Muhafız).
  - *Sürekli yeni şarkı tarayıp az tekrar edenler:* **"The Nomad Listener"** (Göçebe Dinleyici).

---

## 6. INTERACTIVE MILESTONES & MUSICAL JOURNEY BAĞLANTI KİLİDİ

### A. Soru Akış Mekaniği

Yıllık Recap'in içerisine gömülen nostalji anketi kullanıcıyı yormayacak bir koreografiyle akar:

- Sorular toplu liste olarak gösterilmez. Ekrana tek bir soru gelir.
- Hazır kelime butonlarından birine tıklandığı an, soru akıcı bir *fade-out* ile sahneden çekilir ve bir sonraki kategori sorusu ekrana *slide* eder.
- **4 Temel Kategori Preseti:** `Kariyer/Akademi`, `Aşk Hayatı`, `Aile/Arkadaşlıklar` ve `Genel Vibe`.

### B. Geçiş Kilidi (The Gatekeeper Rule)

Kullanıcının tüm geçmişini bir film şeridi gibi izleyeceği **Musical Journey** (Müzikal Otobiyografi) modülündeki düğümün (kilidin) açılması için, kullanıcının tüm Yıllık Recap'lerini sonuna kadar izlemiş ve bu 4 soruyu cevaplamış olması **zorunludur**. Tüm yıllık recapler tamamlandığında ve musical journey sectiona gelindiğinde kilitli duran section kartı animasyon ile tüm ekranı kaplayarak açılacak.(evet recap sayfasında bir section olcak ve buradan yönlendirme ile kilit açıldığında kendi sayfasına gidilip izlenecek) 

### C. Şaşırtma Faktörü ve Gizli Matris (The Hidden Matrix)

Kullanıcının anket esnasında seçtiği hazır kelimeler, Musical Journey'nin edebi metinlerinde **birebir kullanılmaz**. Arka planda bir *Vibe Sözlüğü* çalışır. 

- *Mekanizma:* Kullanıcı `[ Fırtınalı ]` ve `[ Kaotik ]` seçeneklerini işaretlediyse, sistem Journey durağında bu kelimeleri tekrar etmez. Bunun yerine kelimelerin aurasını müzik verisiyle (Örn: Heavy/Dark türler) eşleştirerek şu sinematik cümleyi üretir: *"Zihnindeki gürültüyü bastırmak için sesin volümünü en çok açtığım, o fırtınanın tam ortasında kendi ritmini aradığın dönem."* Kullanıcı Rosso'nun onun ruhunu doğrudan müzikten okuduğunu sanarak büyülenir.

## (7-8-9-10 gemini tarafından önerilen fikirlerdir, geliştirilebilir)

---

## 7. GÖRSEL DİL, GEOMETRİ VE ANİMASYON KOREOGRAFİSİ

- **Mobile ($9:16$ Story Format):** Tek ekran, kaydırmasız. `flex-col justify-between` yerleşimi ile üstte story-bar, merkezde ana animasyon sahnesi, altta minimal aksiyon alanı.
- **Desktop ($16:9$ Panoramic Bento):** `grid grid-cols-12 gap-8 h-screen` yapısı. Sol sütun (Cols 1-5) sabit asil tipografi ve istatistik Bento hücrelerini içerirken; sağ sütun (Cols 6-12) mobil dikey ekran simülasyonunu premium bir Canvas çerçevesi içinde yaşatarak cross-platform tutarlılığı sağlar.

### B. Kontrollü Canlılık & Geometrik Primitifler

Ekranların %60'ı her zaman derin zemin rengi olarak kalır. Kalan alanlarda türlere ait hover efektli ve loop animasyonlu soyut geometriler yaşar:

- **Indie/Alternative:** Akışkan, parametrik dalga (*parametric waves*) formları.
- **Elektronik/Techno:** İç içe geçmiş, fare hover'ı ile merkezkaç kuvvetiyle genişleyen hipnotik halkalar (*concentric circles*).
- **Rap/Hip-Hop:** Nabız gibi ritmik büyüyen keskin bento küpleri (*pulsing cubes*).
- **Mouse Tracker:** Masaüstünde fare geometrik şekle yaklaştığında şekil manyetik bir çekim kuvveti (`magnetic spring force`) uygulayarak imlece doğru meyleder ve renk doygunluğu %15 artar.

### C. Senkron Kapanış Animasyonu ("Nihai An" / The Ultimate Lock)

Girişteki tüm hareketli ögeler başıboş dönmez. Gözü yormayan ve odağı dağıtmayan tam **$1200\text{ ms}$ ($1.2\text{ saniye}$)** zaman matrisine kilitlenir:

1. **0 - 300 ms (Giriş):** Arka plan gradyan glow efekti ve geometri ekrana nefes alarak girer.
2. **300 - 700 ms (Zirve):** 1 numaralı büyük Hero öge (şarkı/sanatçı) ekranda devasa büyüyerek tüm sahneyi kaplar.
3. **700 - 1000 ms (Dönüşüm):** Hero öge akıcı bir spring yaylanmasıyla küçülerek üstteki sırasına geçer, kalan 4 liste elemanı aşağıdan yukarıya doğru ritmik olarak dizilir.
4. **1000 - 1200 ms (Nihai An):** Tüm hareket sönümlenir. Geometriler mikro bir salınıma (`ambient idle loop`) geçer, listeler çakılır. Ekran gözü yormayan, asil ve okunaklı **statik görsel uyumuna** kavuşur.

### D. Yay Formülü Matrisi

Animasyonların sönümlenerek tam $1200\text{ ms}$'de durması için Framer Motion / WebGL üzerinde şu yay formülü parametreleri kilitlenmiştir:
$$\text{SPRINGCONFIG} =  \text{stiffness}: 380, \text{damping}: 34 $$

---

## 8. TIPOGRAFİ MATRİSİ (CSS CLAMP)

Metinlerin mobile ve desktop arasında taşma yapmadan esnekçe ölçeklenmesi için `clamp` fonksiyonları sabitlemiştir:

- **Dönem / Yıl Başlığı (Display):** `font-family: Archivo Display; size: clamp(2.5rem, 6vw, 4.5rem);` *Bold, uppercase.*
- **Füzyon Alt Başlık (Aura Subtitle):** `font-family: Geist Sans; size: clamp(1.1rem, 2vw, 1.5rem);` *Medium, tracking-tight.*
- **Sayılar ve Sıralamalar (Tabular Metrics):** `font-family: Geist Mono; size: clamp(1.2rem, 2.5vw, 2rem);` Animasyon esnasında sayıların titrememesi için kesinlikle `tabular-nums`.
- **Liste Elemanları / Şarkı İsimleri:** `font-family: Geist Sans; size: clamp(1rem, 1.5vw, 1.2rem);` *Semi-bold.*

---

## 9. CLIENT-SIDE IMAGE EXPORT (THE 3-CARD RULE)

Sunucuya yük bindirmemek ve harici render maliyetlerini sıfırlamak adına tüm hikaye görselleri kullanıcının kendi tarayıcısında/cihazında **HTML5 Canvas / SVG-to-PNG** motoruyla üretilir. Yıllık recap bittiğinde paylaşıma hazır varsayılan **3'lü Premium Story Serisi (1080x1920)** üretilir:

1. **Card 1: Identity Kartı:** Yılın birleşik karakteristik ismi (Örn: *Eklektik Gezgin*) ve merkezde nefes alan **Living Avatar Sphere** (Canlı Renk Küresi).
2. **Card 2: Top Matrix Kartı:** Yılın Top Şarkı, Top Sanatçı ve Top Albüm verilerinin asil, temiz, yan yana yerleşimi.
3. **Card 3: Journey Hero Kartı:** Yılın başından sonuna uzanan zevk kayma çizgisi (**The Great Shift**) ve kullanıcının anketle eklediği hayat notlarının minimal bayrak/pin izdüşümleri.

---

## 10. VERİTABANI MODELİ & CLAUDE CODE TARTIŞMA AJANDASI (⚙️ İŞARETLENDİ)

Verinin güvenliği, tek seferlik hesaplanıp kilitlenmesi (`frozen payload`) ve sorgu optimizasyonu için aşağıdaki tablolar Supabase şemasına eklenir:

```sql
-- Tek seferlik hesaplanan dondurulmuş recap payload tablosu
CREATE TABLE public.recaps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    period_type VARCHAR(10) CHECK (period_type IN ('month', 'year')),
    period_label VARCHAR(50), -- 'Mayıs 2026', '2026'
    status VARCHAR(10) DEFAULT 'live' CHECK (status IN ('live', 'frozen')),
    serialized_payload JSONB NOT NULL, -- Tüm kart metrikleri, füzyon isimleri, şablon verileri
    generated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, period_type, period_label)
);
```

