# Rosso — Ürün Kimliği ve Yaratıcı Vizyon

> **Bu dosya nedir?** Felsefenin **uygulamalı** yüzü: vaat, katmanlar, landing,
> ZIP/Journey bekleme, ürün dili, anlatıcı. UI/kod yazmadan önce buraya bak.
>
> **Kuzey yıldızı (amaç / risk / yakınlık):** `docs/vision/urun-felsefesi-kuzey-yildizi.md`
> **Konumlandırma / marka sesi:** `docs/vision/konumlandirma-ve-narratif.md`
> **Kimlik ilkeleri:** `docs/vision/kimlik-ve-ilkeler.md`
>
> **Teşhis (2026-07):** Sorun özellik eksikliği değil — anlatılan hikâyenin
> ürünün her yerine aynı güçle yansımaması.
>
> **Kaynak:** Efendim, 2026-07-15 (felsefe sonrası yaratıcı/uygulamalı notlar).
> **Son güncelleme:** 2026-07-15

---

## 1. Temel vaat

Rosso, Spotify'ın alternatifini yapmak değildir.

| Spotify | Rosso |
|---|---|
| Müzik verini gösterir | O verinin anlattığı **insanı** gösterir |
| Yılını anlatır | **Kendini** anlatır |

**Özet cümleler (kısa forma izinli):**

> Spotify sana yılını anlatıyor. Rosso sana kendini anlatıyor.

> Spotify sana ne dinlediğini gösterir. Rosso ise bunu dinleyen insanı anlatır.

> Rosso'nun amacı müzik istatistikleri üretmek değil; insanların unuttukları
> hâllerini, müzik aracılığıyla yeniden hatırlatmak.

**Önemli:** Sevilen istatistikleri kaldırma. Top artist, dakika, top şarkı,
top genre, paylaşılabilir kartlar — insanlar bunları ister (eğlence + sosyal).
Rosso bunları **daha büyük bir hikâyenin ilk katmanı** yapar; son durak değil.

---

## 2. Üç katman — Veri → Anlam → Kimlik

Ürün mimarisi (her yüzey bunu yansıtmalı):

```
Veri  →  Anlam  →  Kimlik
```

**Örnek (Spotify burada durur; Rosso devam eder):**

Top Artist: Manifest  
↓  
Manifest'i bu yıl keşfettin.  
↓  
Bundan önce yıllarca hiç rap dinlememiştin.  
↓  
Kasım'da zevkin değişmeye başladı → ~14 hafta sürdü.  
↓  
Sonra eski karakterine döndün.  
↓  
Bu yüzden Manifest kalıcı zevkin değil — **bu dönemin sembolü**.

Her metrik için sor: *Anlam katmanı var mı? Kimlik cümlesi var mı?*

---

## 3. Gerçek rakip

Rakip Spotify değildir. **Rakip insanın kendi hafızasıdır.**

Spotify veri gösterir. Rosso unuttuğun bir versiyonunu geri gösterir.

**Ürün dilinin etrafında döneceği fikir:**

> Müziğin hafızası senden daha güçlü olabilir.

Slogan olabilir; ürün içinde sürekli farklı versiyonları yaşamalı:

- Bu şarkıyı tam 67 kez dinledin.
- Burada bir şey değişmişti.
- Bu yılı özleyeceksin.
- Bu dönem seni sandığından daha çok değiştirdi.
- O yıl bunu neden bu kadar dinlediğini hatırlıyor musun?
- Bazı alışkanlıkların hiç değişmedi. Bazıları tamamen kayboldu.

---

## 4. Landing — Amaç ve bağımsızlık

Landing **uygulamayı anlatan yer değildir.**

**Tek amaç:** Kullanıcıyı *"Ben bunu görmek istiyorum."* noktasına getirmek.

Landing uygulamadan **bağımsız** düşünülebilir: kendi dili, kendi motion'ı,
kendi hikâye anlatımı. İlk 20–30 sn'de tüm özellikleri anlatmak zorunda değil —
önemli olan **merak**.

**Örnek iskelet (yaratıcı referans, kilitli copy değil):**

2019 → İlk kez gece 03.00'te müzik dinlemeye başladın.  
2021 → Hiç fark etmeden müzik zevkin değişti.  
2024 → Bunu sen hatırlamıyorsun. Ama müziğin hatırlıyor.  
→ Rosso → Müziğin üzerinden seni anlatıyoruz.

**Feature listesi bundan sonra gelir** — önce merak, sonra özellik.

Mevcut gerilim (kod): CTA hâlâ taşıma odaklı; Journey landing'de yok.
Hedef: vitrin, beynin hikâyesiyle hizalı olsun.

---

## 5. Journey — İmza ürün

Journey yıllık Recap değildir. **Hayatının müzik üzerinden okunabilen
versiyonudur.**

Bu yüzden şu kelimeleri **hak eder** (pazarlama süsü değil; altı dolu olmalı):

milestone · ritüel · anlatı · dönem · hikâye

Detay: `musical-journey-nedir.md`, `recap-journey-backend-mimarisi.md`.

### 5.1 Bekleme süresi avantaj olabilir

1–2 günlük hazırlık dezavantaj gibi görünmesin. Journey **anında rapor** gibi
hissettirmemeli — **bir arşivin çözümlenmesi** gibi hissettirmeli.

Örnek aşamalar (gerçek işlere bağlanmalı):

Geçmişin alındı → Dinleme geçmişin inceleniyor → Dönemlerin ayrıştırılıyor →
Kırılma noktaları aranıyor → Alışkanlıkların belirleniyor → Hikâyen oluşturuluyor.

Burada "loading" değil — **analiz yaşanıyor**. Psikolojik fark kritik.

---

## 6. ZIP yükleme deneyimi

Bekleme boş ekran olmamalı. Tam ekran, minimal, sinematik olabilir.

Örnek aşamalar:

Müzik geçmişin okunuyor… → 18.432 dinleme bulundu → İlk müzik dönemin bulundu →
Gece alışkanlıkların analiz ediliyor → Yıllardır değişmeyen parçaların bulundu →
İlk hikâyen hazırlanıyor.

**Kural:** Mesajlar **gerçekten yapılan analizlere** dayanmalı. Sahte loading yok.
(Ölçüm disipliniyle uyumlu: iddia → canlıda doğrula.)

---

## 7. Taste — Yapı korunur, anlatı güçlenir

Büyük yapı değişikliği gerekmez. Güçlü olan: **Şu An / Değişmeyenler**.

Güçlendirilecek: verilerin **hikâyeleştirilmesi**.

| Bölüm | His |
|---|---|
| Şu An | Geçici ruh hali — *"Bugün nasılsın?"* |
| Değişmeyenler | Değişmeyen karakter |

**Taste:** Bugün nasılsın?  
**Journey:** Nasıl biri oldun?

---

## 8. Ürün dili

Rosso teknik konuşmamalı. Kullanıcıya "analiz yaptığını" değil, **"onu
anladığını"** hissettirmeli.

**Öne çıkar:** hikâye · dönem · değişim · iz · anı · yolculuk · alışkanlık ·
ses · iz bırakan şarkılar

**Mümkün olduğunca görünmez:** identity · analysis · insight · behavioral
signals · profile · (AI/jargon çağrışımı)

UI metin envanteri ve copy işleri bu listeyi süzgeç yapar.

---

## 9. Anlatıcı — Müziğin sesi

En güçlü anlatıcı sistem değil; **müziğin kendisi** olabilir.

Örnek ton:

- Seni ilk kez 2019 baharında fark ettim.
- Bu şarkıyı uzun süre bırakmamıştın.
- Burada bir şey değişmişti.
- O yıl kendine yeni bir ses arıyordun.
- Bu alışkanlığın hâlâ seninle.

Veriyi konuşan anlatıcı ürünü karakteristik kılar. Journey/Recap/Taste
metinleri bu sese yaklaşmalı (deterministik şablonlar dahil).

---

## 10. En önemli tasarım ilkesi

Rosso hiçbir zaman **sadece veri** göstermemeli.

1. Her veri → bir **anlam** üretmeli.  
2. Her anlam → kullanıcı hakkında **yeni bir şey** söylemeli.

**Amaç cümlesi:**

> İnsanlara müzik geçmişlerini göstermek değil; müzik geçmişleri üzerinden
> kendilerini yeniden keşfetmelerini sağlamak.

Recap, Journey, Taste, eşleşme, playlist transfer — hepsi tek amaçta birleşir:
**müziği merkez alarak insanın hikâyesini anlatmak.**

---

## 11. Agent kontrol listesi (UI / copy / motion)

1. Bu yüzey Veri'de mi duruyor, yoksa Anlam / Kimlik'e çıkıyor mu?
2. İstatistik sevilen ilk katman mı, yoksa son durak mı bırakılmış?
3. Landing merak mı üretiyor, yoksa özellik listesi mi okutuyor?
4. Bekleme (ZIP / Journey) sahte mi, gerçek analiz mi?
5. Metinde yasaklı jargon var mı? (§8)
6. Anlatıcı "sistem" mi, "müzik" mi? (§9)

---

## 12. Kimlik Anlatısı Yüzeyi — Süregelen Yön (todo değil)

> **Bu bir vizyon/ton listesidir, haftalık "yapılacaklar" değil.** Her UI/copy/motion
> işine başlarken buradaki yöne göre hizala; tek tek "bitir ve kutula" mantığıyla
> okuma. Somut bir iş çıkarsa günlük envantere (`plans/bekleyen-isler-envanteri.md`)
> taşınır. (Önceden ana plandaki "FAZ KALİTE" checklist'iydi; ton dosyasına alındı.)

- **Landing** — "Ben bunu görmek istiyorum" merakı; app'ten bağımsız dil/motion; feature listesi merakın sonrasında; taşıma-CTA hiyerarşisi.
- **ZIP bekleme** — tam ekran sinematik; mesajlar gerçek analiz adımlarına bağlı (sahte loading yok).
- **Journey bekleme** — "arşiv çözümleniyor / analiz yaşanıyor" hissi.
- **Veri→Anlam→Kimlik** — istatistik sonrası anlam cümlesi (Recap / Taste / Dashboard).
- **Ürün dili** — jargon gizle (identity/analysis/insight…); öne çıkar (hikâye/dönem/iz…).
- **Anlatıcı tonu** — müzik sesi ("Seni 2019'da fark ettim…") şablonlara.
- **Taste anlatısı** — Şu An = ruh hali · Değişmeyenler = karakter.
- **Journey görünürlüğü** — imza olarak landing + nav hiyerarşisi.
- **Yakınlık takibi** — anlamlı sprint sonrası `urun-felsefesi-kuzey-yildizi.md` §10 güncelle.

---

*Felsefe + risk disiplini → `urun-felsefesi-kuzey-yildizi.md`.*  
*Günlük bekleyen işler → `plans/bekleyen-isler-envanteri.md`.*
