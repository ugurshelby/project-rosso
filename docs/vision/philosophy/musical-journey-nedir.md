# Musical Journey Nedir? (Efendim gözden geçirmesi için)

> Kısa, kavramsal özet — teknik detay yok. Amaç: mevcut ürünün ne olduğunu
> tek bakışta hatırlamak/gözden geçirmek.
>
> **Ürün felsefesi:** Journey, Rosso'nun uzun vadeli **imza** adayıdır
> (`docs/vision/philosophy/rosso-philosophy.md` §4 · `docs/vision/philosophy/rosso-creative-vision.md` §5).
> Spotify Wrapped'ın kopyası değil; hayatının müzik üzerinden okunabilen versiyonu.
> milestone / ritüel / anlatı / dönem / hikâye — pazarlama süsü değil, altı dolu olmalı.
>
> **Bekleme:** 1–2 gün dezavantaj değil; "anında rapor" değil **"arşiv çözümleniyor /
> analiz yaşanıyor"** hissi. Sahte loading yok.

---

## Tek Cümlede

Musical Journey, kullanıcının **çok yıllık** dinleme geçmişini gezilebilir bir
zaman çizgisine dönüştürüp, her yıla **kullanıcının kendi anlattığı** bir
hayat hikâyesini (kariyer/aşk/sosyal çevre/genel hava) müzik verisiyle
harmanlayan bir arşiv sayfası.

Recap "bu ay/yıl ne dinledin" derken, Journey "yıllar içinde nasıl bir
insan oldun, müziğin buna nasıl eşlik etti" der.

**Neden imza?** Nostalji, kimlik hissi ve kendi gelişimini görme — Recap'ten
psikolojik olarak daha güçlü bir vaat. Rakipler dönemsel özet yapıyor; yılların
kişisel hikâyesini müzikten anlatan yok.

**Taste ile fark:** Taste = *"Bugün nasılsın?"* · Journey = *"Nasıl biri oldun?"*

---

## Neden Var

Recap tek bir dönemi (ay/yıl) anlatıyor. Ama Efendim'in 8+ yıllık dinleme
geçmişi var — bu, tek bir recap'e sığmayacak kadar büyük bir hikâye.
Journey bu büyük resmi gösteriyor: hangi yıl hangi türe geçtin, ne zaman
sessizliğe büründün, en büyük zevk kırılman ne zamandı, ilk şarkından bugüne
nasıl bir yolculuk geçirdin.

---

## Üç Katman

### 1. Kilit — Ritüel

Journey varsayılan **kilitli** gelir. Açmak için kullanıcı tam ekran bir
"ritüel" ekranına girer: 5 sabit soru sorulur (kariyer zirven, kaybolduğun
yıl, kendini bulduğun yıl, aşkı bulduğun yıl, içine kapandığın yıl) — her
soruya kullanıcı **bir veya birden fazla yıl** işaretler (2026-07-14'te
çoklu-yıl seçimine geçildi, çünkü tek yıl bazı sorulara yetmiyordu). 5 soru
bir kez cevaplanınca kilit **kalıcı** açılır — bir daha kapanmaz.

Bu, boş bir "giriş anketi" değil; kullanıcının kendi hayatını yıllara
etiketlemesi, sonraki katmanın (anlatı) girdisi.

### 2. Zaman Çizgisi — Yıl Yıl Sinyaller

Kilit açılınca, veri yeterli her yıl (≥500 dinleme, ≥3 aktif ay eşiği) kendi
bölümüyle listelenir: o yılın baskın türü, tür çeşitliliği, keşif oranı
(yeni sanatçı payı), sadakat, en çok dinlenen şarkı/sanatçılar (top-3 podyum
+ akan şerit). Bunların hepsi **gerçek dinleme verisinden** hesaplanır —
uydurma yok.

Ayrıca yıllar arasında "en büyük kırılma" tespit edilir: türün gerçekten
değiştiği (keşif oranı ciddi düştü veya hacim ciddi değişti) tek bir an —
"2019'da hip-hop dinliyordun, 2020'de pop'a geçtin" gibi.

### 3. Anlatı — Kullanıcının Kendi Hikâyesi (Ritüelden Farklı Bir Katman)

Bu katman ritüelin 5 sorusundan **ayrı**: her yıl için ayrıca (eski, hâlâ
duran) bir "milestones" anketi var — o yılın havası (dönüşüm/mücadele/
duraklama/keşif/ivme/yüzleşme), kariyeri (odaklı/kaotik/rölantide/arayış/
yeni başlangıç/tükenmiş), aşk hayatı (fırtınalı/huzurlu/kendi halinde/
karmaşık/yeni aşk/iyileşme), sosyal çevresi (yalnız/kalabalık/güvenli liman/
seçici/uzaklaşan/yeniden kurulan) — her eksende 1-2 seçim.

Bu cevaplar **birebir** ekranda tekrarlanmaz; bir "anlatı motoru" onları
edebi bir paragrafa çevirir (24 modül, kombinasyonlarla binlerce farklı
metin). Motor asla "bunu müziğinden okuduk" demez — kullanıcının kendi
anlattığı hikâyeyi güzel bir dille geri sunar, müzik verisinden bir iddia
üretmez. (Bu ayrım bilinçli: yanılsama ≠ yalan.)

**Önemli:** Ritüelin 5 sorusu (kilidi açan) ile milestones anketinin 4 ekseni
(anlatıyı besleyen) FARKLI şeyler — biri kilit tetikleyicisi, diğeri içerik
kaynağı. Karıştırılmamalı.

---

## Ayrıca Var

- **"Bugün" kartı** — sayfanın altında, kullanıcının **şu an** en son
  dinlediği şarkı (kapak görseliyle) — her sayfa yüklemesinde taze, cache'lenmiş
  bayat veri değil.
- **Renk/evre paleti** — her yıl, o dönemin "evresine" (Sessizlik, İçe Dönüş,
  vb. — pozisyon ve hacme göre) göre bir renk alır, tür bazlı değil (çünkü
  bazı kullanıcılar yıllarca aynı türü dinliyor, tür-bazlı renk hep aynı
  kalırdı).

---

## Ne Değil

- Recap'in büyütülmüş hali değil — farklı bir soru soruyor ("kimsin" vs "ne dinledin").
- AI/LLM kullanmıyor — anlatı motoru tamamen deterministik, kural + şablon.
- Müzikten kişilik "okumuyor" — kullanıcının kendi anlattığını süslüyor.

---

## Şu An Nerede

Backend + UI canlıda çalışıyor (`/journey`). Bu oturumda düzeltilenler: ritüele
çoklu-yıl seçimi eklendi, "Bugün" kartındaki bayat veri bug'ı giderildi, "en
büyük kırılma" kartı görsel olarak güçlendirildi (glassmorphism).
