# Journey — Soft Touches

> **Amaç**: Journey'nin "lüks" köşesini tasarım dokümanlarındaki kilit noktalardan hareketle iyileştirmek.
>
> ---
>
> ## ✅ UYGULANDI (2026-07-25, gece oturumu) — bu belge artık REFERANS
>
> Belge yaşam döngüsü: kod tarafı bitti, belge `archive/planlar/`'a taşındı;
> bundan sonra bağlayıcı değil, *aydınlatıcı* (gelecekte journey'e dokunurken
> "Efendim bu tarzı istemişti").
>
> | Madde | Uygulama |
> |---|---|
> | §6 Şablon çöplüğü | ✅ `buildMicroMilestones` → yalnız gerçek rekor damgası (cümle değil) |
> | §7 Felsefi ihlal (AÇLIK/YERLEŞME) | ✅ `era` → `eraLabelFromYear`: veri etiketi (MAKSİMUM HACİM / KEŞİF PATLAMASI / SADAKAT DÖNEMİ / `<TÜR> DÖNEMİ`). Renk konumda kaldı. +5 test (yasak kelime koruması). |
> | §3 O yılın yüzleri fade-out | ✅ `mask-image` kenar + opacity 0.82 |
> | §4 Renk erimesi | ✅ 900→1400ms yumuşak easing (framer eklemeden, §1.5) |
> | §2 Bento glass | ✅ zaten glass panel (`.cell` blur 14px) — korundu |
> | §5 Kırılma glow | ✅ zaten `.shift` accent glow'lu — korundu |
> | §8.3 Tür hero ölçek | ✅ üst sınır 3rem→2.4rem (payı ezmesin) |
>
> Kalan tek şey: **Efendim'in canlı görsel onayı** (Jarvis ekran göremez —
> project rules §4). Kod işi yok.

---

## 1. "Senin Hikayen" Giriş Ekranı (İlk Karşılaşma)

**Mevcut Durum**:
- "Senin hikayen" başlığı ve altındaki "3 Kasım 2017 günü..." metni çok standart duruyor.
- 2017-2019 "Sessizlik" bloğu havada asılı kalmış.

**Öneri (Sinematik Başlangıç)**:
- Bu alan bir veri paneli değil, bir kitabın önsözü gibi olmalı.
- **Tipografi**: "Senin hikayen" başlığı Bodoni Moda Italic ile muazzam bir zarafete sahip, ancak altındaki gövde metni ve 2017-2019 yılları bu zarafeti desteklemiyor. O yıllar Barlow SC 900 ile yazılmalı.
- **Layout (Boşluk)**: "Sessizlik" metnini sıradan bir paragraf gibi yazmak yerine, ekranın ortasına devasa bir boşlukla (whitespace) yerleştirin. Kullanıcı o "sessizliği" kaydırırken hissetsin.

---

## 2. Yıllar ve Kart Düzeni (Bento Yapısı)

**Mevcut Durum**:
- 2020, 2022, 2024, vb. yılların içindeki kartlar çok "kutu kutu" (boxy) duruyor.
- Dinlenen Türler, Keşif, Dinleme Panelleri ve "O Yılın Yüzleri" tamamen aynı köşe ovalliklerine ve arka plan renklerine sahip. Bu durum görsel hiyerarşiyi öldürüyor.

**Öneri (Asimetrik Bento)**:
- **Dış Çerçeve Yasağı**: Tasarım dokümanında belirtildiği gibi "sahne çerçevesi (dış kart) yok" kuralını esnetmemeliyiz. Panellerin kendi zeminleri (--color-bg-elevated veya glass panel) olabilir ama hepsi aynı gri kutular gibi durmamalı.
- **Glassmorphism Dokunuşu**: "Dinlediğin Türler" ve "Keşif" gibi veri kartlarını, o yılın arkaplan gradyanından hafifçe renk alan Glassmorphism (yarı saydam, blurlu) panellere dönüştürün.
- **Yıl Başlığı**: 2020, 2023 gibi yıl rakamları Barlow SC 900 ile ekranın solunda değil, tam ortasında veya çok daha devasa bir boyutta asimetrik bir şekilde konumlandırılmalı.

---

## 3. "O Yılın Yüzleri" (Sonsuz Döngü Şeridi)

**Mevcut Durum**:
- Üç büyük albüm kapağı (Hero) güzel duruyor, altlarındaki şerit ise çok düzgün çalışıyor.

**Öneri (Odaklanma ve Derinlik)**:
- Bu kısmı daha da parlatmalıyız.
- **Görsel Hiyerarşi**: Alt kısımdaki kayan şerit, üstteki üç "Hero" albümle yarışmamalı. Şeridin boyutunu biraz daha ufaltıp, opasitesini (saydamlığını) hafifçe düşürebilirsiniz.
- **Maskeleme (Fade-out)**: mask-image özelliğini bu şeridin sağ ve sol kenarlarına uygulayarak kapakların karanlıkta kaybolmasını sağlayın. Bu, "sonsuz döngü" (endless loop) hissini sinematik bir seviyeye çıkaracaktır.

---

## 4. Renk Geçişleri (Dinamik Scroll)

**Mevcut Durum**:
- Renklerin sayfa kaydırıldıkça aniden değişmesi (pat diye maviden kırmızıya geçmesi) en büyük sorun.

**Öneri (Kusursuz Akış)**:
- renk-paleti.md'deki 10'lu döngüyü (Monochrome Shadow'dan Anatolian Dusk'a) useScroll ve useTransform (Framer Motion) ile piksel piksel birbirine bağlamalıyız. Ekran kaydıkça renkler birbirinin içinde erimelidir.

---

## 5. "En Büyük Kırılma" Paneli (En Alttaki Görsel)

**Mevcut Durum**:
- Panel çok şık, ortadaki geçiş (2024 -> 2025) güzel düşünülmüş.

**Öneri (Vurgu)**:
- Bu panel bir "kırılma" anıysa, tasarımı da standart kartlardan kırılmalı. Belki dış çerçevesine ince bir glow (box-shadow) veya arka planına daha yoğun bir kontrast verilebilir.

---

## 6. Metin İçeriği ve "Şablon" Çöplüğü (Kritik Hata)

**Mevcut Durum**:
- Görsellerde hem 2020'de hem de diğerlerinde "Bu yıl X farklı tür dinledin — yolun en çeşitli yılı" yazıyor. Her yıl "en çeşitli yıl" olamaz.
- Ayrıca, hemen aşağıdaki "Keşif" kutusunda zaten "641 sanatçının 608 tanesi senin için yeniydi" diyerek aynı veriyi ikinci kez veriyorsun.

**Çözüm (Brutalist Veri)**:
- Yılların altındaki o madde imli (bullet point) şablon cümleleri tamamen silin.
- Sadece o yıla özel, gerçek bir "Kırılma (Milestone)" varsa yazın.
  - Yanlış: "İlk kez bu yıl 608 farklı sanatçı dinledin."
  - Doğru: Eğer o yıl gerçekten keşif rekoru kırıldıysa, sadece `TÜM ZAMANLARIN KEŞİF REKORU: 608 YENİ SANATÇI` yazın. Rekor değilse hiçbir şey yazmayın. Bırakın boşluk (whitespace) konuşsun.

---

## 7. "İçe Dönüş", "Açlık", "Yerleşme" Etiketleri (Felsefi İhlal)

**Mevcut Durum**:
- Bu kelimeler tam olarak design.md dosyasında yasaklanan "Kişilik/hayat yorumu (Kaotik ama arayışta)" kuralına giriyor.
- Sistemin 2022'ye "AÇLIK", 2024'e "YERLEŞME" demesi çok Spotify-vari ve yapay hissettiriyor. Kullanıcı "Sana ne benim yerleşmemden?" diyebilir.

**Çözüm**:
- Duygusal AI yorumları yerine, verinin adını koyun.
  - "AÇLIK" yerine -> `MAKSİMUM HACİM` (En çok dinlenen yılsa)
  - "YERLEŞME" yerine -> `SADAKAT DÖNEMİ` (En az yeni sanatçı keşfedilen yılsa)
- Veya sadece dönemin müzikal karakterini yazın: `HİP-HOP DOMİNANTI`

---

## 8. Genel Tipografi Değerlendirmesi

**Doğrular**:
- Bodoni Moda Italic ("Senin hikâyen") ve Barlow SC 900 (Devasa "2020" rakamları) zıtlığı tam olarak Journey'nin retro-sinematik kimliğine oturmuş. Çok şık duruyor.

**Sorunlar**:
1. **Gövde Metinleri Çok Zayıf**: O devasa 2020 rakamının altındaki madde imli metinler (Geist ile yazılmış) çok küçük ve zayıf kalmış. Dev rakam ile minik metin arasındaki hiyerarşik uçurum çok sert. O metinleri silecekseniz sorun yok, ama kalacaksa font boyutu biraz daha büyütülmeli ve satır arası (line-height: 1.5) açılmalı.
2. **Kutu İçi Tipografi**: Bento kutularının içindeki "DİNLEDİĞİN TÜRLER", "KEŞİF", "DİNLEME" gibi başlıklar Geist Mono karakterini taşımalı, tamamen UPPERCASE olmalı ve geniş bir harf aralığına (letter-spacing: 0.1em) sahip olmalı ki "teknik bir panel" gibi dursun. Şu an fazla yumuşak ve sıradan duruyorlar.
3. **Tür İsimleri**: Sol taraftaki "Hip-Hop" başlığı çok devasa kalmış. Orası bir istatistik paneli, türün adı rakamı (%48) ezmemeli.

---

## Sonuç

Bu maddeler ışığında, Journey'nin o "nostaljik ama teknolojik" yapısını koda dökmek için:
1. Önce Bento kartlarının ve "O Yılın Yüzleri"nin yapısal CSS düzeltmeleriyle başlanabilir.
2. Sonra Framer Motion ile pürüzsüz renk geçişleri kurgulanabilir.