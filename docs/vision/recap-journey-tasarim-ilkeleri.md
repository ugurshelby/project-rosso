# Recap & Journey — Tasarım İlkeleri (Efendim gözden geçirmesi için)

> Kısa, kavramsal özet — teknik detay yok (RPC isimleri, migration numaraları,
> SQL şeması yok). Amaç: bu iki modülün **birlikte nasıl bir bütün oluşturduğunu**
> ve hangi tasarım ilkelerine bağlı kaldıklarını tek bakışta hatırlamak.
>
> **Ne zaman okunmalı:** Recap veya Journey'de herhangi bir değişiklik
> planlanmadan önce — ilkeler burada, uygulama detayı `docs/plans/`'ta.
>
> **İlgili:** `docs/vision/musical-journey-nedir.md` (Journey'nin
> kendi kavramsal tanımı, daha detaylı) · `docs/vision/urun-felsefesi-kuzey-yildizi.md`.

---

## Tek Cümlede

Recap bir **kutlama anı** ("bu ay/yıl ne dinledin"), Journey bir **arşiv**
("yıllar içinde nasıl bir insan oldun"). İkisi aynı görsel dilde (kart-kart,
tam ekran, tür renkleri) ama farklı ruh hâlinde konuşur — biri Wrapped
enerjisi, diğeri sakin bir gezinme.

---

## Ortak İlkeler (ikisi de bağlı)

### 1. Tekrar, en büyük düşman

Bir kullanıcı çok yüksek çeşitlilikte dinliyorsa (örn. Efendim), deterministik
etiketleme mantıkları her ay/yıl **aynı kelimeyi** üretebilir ("Eklektik Ayı"
gibi) — bu, gerçek bir bug değil ama ürün kalitesini düşüren bir tekrar
sorunu. Kural: tek-kelime/statik etiketler yasak; birden fazla olası ifadeden
seçim ya da farklı bir eksene (ruh hali/tempo gibi) geçiş tercih edilir.
Journey'nin anlatı motoru da aynı nedenle 24 modüllü — art arda okunan iki
yılın metni birbirine benzememeli.

### 2. Backend terminolojisi asla kullanıcıya sızmaz

"Persona", "Identity", "Frame", "Fusion", "Discovery Rate" gibi iç isimler
yalnızca kod içinde kalır — ekranda her zaman sade Türkçe karşılığı görünür.

### 3. Sayı tekrarı yasak

Aynı istatistik (örn. toplam dakika) birden fazla kartta aynı şekilde
tekrarlanmaz — her kart kendi açısını anlatır, önceki kartın söylediğini
tekrar etmez.

### 4. Instagram Stories navigasyon modeli

Alt kontrol butonları (ileri/geri) yerine ekranın sağına/soluna dokunma —
tüm ekran tıklanabilir nav-zone. Bu, hem Recap hem Journey'de, hem web hem
gelecekteki mobil app'te aynı mekanizma.

### 5. Tam viewport, sahte çerçeve yok

Masaüstünde mobil dar-dikey formatı zorla büyütmek yasak. Her iki modül de
gerçek masaüstü alanını kullanır — kart/çerçeve hissi değil, içeriğin arka
plan üzerine oturduğu tam ekran bir sahne (2026-07-19 kararı, Recap'in 3.
tur düzeltmesiyle netleşti).

---

## Recap — Kutlama Anı

- **Amaç:** Belirli bir dönemi (ay/yıl) kutlamak, "bu dönem böyleydin" demek.
- **Ruh hali:** Wrapped enerjisi — hızlı, görsel, paylaşılabilir.
- **Renk sistemi:** Her kart, o dönemin sıralı baskın türlerinden birinin
  paletini taşır (kart 1 → 1. en baskın tür, kart 2 → 2. tür, vb.) — hem
  kartları görsel olarak ayrıştırır hem "bu dönemin karakteri"ni anlatıya katar.
- **Kapanış kartı:** Sayı tekrarı yok, yalnız tek cümlelik özet + vibe görseli.
- **Tam ekran:** Opsiyonel bir aksiyon, zorunlu değil — Recap zaten kendi
  içinde bir "an", ek bir zorunluluk katmanına gerek yok.
- **Sosyal köprü:** Kapanış/vibe kartından Discover'a (keşfet) bir CTA —
  Recap'i bitiren kullanıcıyı sosyal keşfe yönlendirir.

## Journey — Arşiv

- **Amaç:** Çok yıllık dinleme geçmişini gezilebilir bir zaman çizgisine
  dönüştürmek, "yıllar içinde nasıl bir insan oldun" sorusuna cevap vermek.
- **Ruh hali:** Sakin, ritüelistik — kutlama değil, kendini tanıma.
- **Kilit + ritüel:** Journey varsayılan kilitli gelir; açmak için kullanıcı
  kendi hayatını birkaç sabit soruya (kariyer zirven, kaybolduğun yıl, kendini
  bulduğun yıl gibi) yıl atayarak cevaplar. Bir kez tamamlanınca kilit kalıcı
  açılır. Detay: `musical-journey-nedir.md`.
- **Tam ekran:** Zorunlu — sayfaya girildiğinde otomatik açılır, çıkış her
  zaman görünür/keşfedilebilir bir yolla (gizli jest yasak).
- **Renk sistemi:** Tür bazlı DEĞİL — yılın "evresine" (Sessizlik, İçe Dönüş,
  vb.) göre. Çünkü bazı kullanıcılar yıllarca aynı türü dinliyor, tür-bazlı
  renk hep aynı kalırdı; evre-bazlı renk gerçek bir zaman akışı hissi verir.
- **Anlatı motoru:** Deterministik, AI değil — kullanıcının kendi cevapladığı
  eksenleri (kariyer/aşk/sosyal çevre/genel hava) edebi bir paragrafa çevirir,
  asla "bunu müziğinden okuduk" demez.

---

## Ne Değil (ikisi için de)

- Rakiplerin dönemsel özetinin kopyası değil — Recap kutlar, Journey hikâyeleştirir,
  ikisi birlikte "kimsin" ve "ne dinledin" sorularını ayrı ayrı cevaplar.
- Hiçbiri AI/LLM kullanmıyor — tüm anlatı/etiketleme mantığı deterministik.
- Müzikten kişilik "okumuyorlar" — kullanıcının kendi verdiği sinyalleri
  (dinleme davranışı ya da kendi cevapları) güzel bir dille geri sunuyorlar.

---

## Kaynak

Bu doküman, 2026-07-14 tarihli büyük bir karar turunun (üç model — ChatGPT,
Gemini, Claude — geri bildirimi + Efendim'in 18 karar noktası) süzülmüş
ilkeler özetidir. O turun somut uygulaması (journey ritüeli, Instagram Stories
navigasyonu, tür→palet sistemi, backend terminoloji taraması) canlıya işlendi.
Uygulama sırasında ortaya çıkan somut görevler için `docs/plans/`'a
bakın — bu dosya yalnızca **ilkeleri** korur, görev listesi tutmaz.
