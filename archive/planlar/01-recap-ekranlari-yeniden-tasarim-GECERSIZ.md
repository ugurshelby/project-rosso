# 01 — Recap Ekranları Yeniden Tasarım

> **Efendim (2026-07-20):** *"Journey ekranı güzel, recap ekranları rezalet.
> RECAP EKRANI TAM VİEWPORT KULLANIR SCROLL OLMAZ. Tüm ekranlar açıkça bunu
> ihlal ediyor, tasarımları berbat, tek kelime fiyasko. Tamamen yeniden
> tasarlanmalı kendi design.md'sine göre."*
>
> Ve: *"Olay sadece viewport ve boyut değil, **kartların içeriği de iğrenç.**"*
>
> ★ Bağlayıcı otorite: `docs/design/katmanlar/recap-journey-design.md`
> ★ Referans (çalışan örnek): `/journey` ekranı — Efendim onayladı.

---

## 0. Neden bu plan var — dürüst özet

2026-07-19'da "FAZ A: çerçevesiz tam viewport" uygulandı, testler geçti,
build başarılı oldu, **tamamlandı** diye işaretlendi. Ama **görsel doğrulama
hiç yapılmadı.** Ertesi gün Efendim ekran görüntüsü gönderdi: kartlar
viewport'un ~%25'ini kullanıyor, altta devasa boşluk var, sayfa kayıyor.

**Ders (project rules §1.5'in frontend karşılığı):** Bir UI işinde "test geçti +
build başarılı" **doğrulama değildir.** Görsel iş görsel olarak doğrulanır.
Bu plan bitmeden önce Efendim'den ekran görüntüsü/Lighthouse istenecek.

---

## 1. FAZ R1 — Viewport kırılması (kök neden bulundu)

### R1.1 Yükseklik zinciri kopuk ⚠ EN KRİTİK

`.cardStage` doğru yüksekliği hesaplıyor. Ama araya **Framer Motion'ın
`motion.div`'i** giriyor ve o hiçbir yükseklik almıyor:

```
.cardStage    → calc(100dvh - …)   ✓ doğru
  motion.div  → (yükseklik YOK)    ✗ ZİNCİR BURADA KOPUYOR
    .cardShell → height:100%       → sıfırın %100'ü = sıfır
```

Kartlar bu yüzden viewport'a değil **kendi içeriklerine göre** büzülüyor.

`story-deck.module.css`'te *"araya giren AnimatePresence/motion.div katmanı"*
diye bu katmanın farkında olunduğu yazılı — ama yükseklik zinciri kontrol
edilmemiş. Klasik "biliyordum ama ölçmedim" hatası.

- [ ] `motion.div`'e `className={styles.cardMotion}` ver;
      `.cardMotion { width:100%; height:100%; }`
- [ ] Aynı düzeltme **iki deck'te de** gerekli: `story-deck.tsx` (aylık) +
      `yearly-story-deck.tsx` (yıllık). Aylık deck'e bakılmamıştı.
- [ ] `.cardStage`'e `min-height` değil `height` kaldığından emin ol

### R1.2 Sayfa hâlâ kayıyor

`.deckWrap` `position:fixed` + `overflow:hidden` olmasına rağmen ekran
görüntüsünde sağda kaydırma çubuğu var.

- [ ] `body.recap-deck-open` (globals.css:350) gerçekten uygulanıyor mu ölç
- [ ] Uygulanıyorsa: taşan öğe hangisi? (`.deckWrap` dışında bir kap olmalı)
- [ ] `html` seviyesinde de `overflow:hidden` gerekiyor mu kontrol et

### R1.3 Doğrulama kapısı — bu plan için ZORUNLU

- [ ] Efendim'den ekran görüntüsü iste: masaüstü + mobil, 2-3 kart
- [ ] Kaydırma çubuğu **yok** mu?
- [ ] Kart sahnesi viewport'un **tamamını** dolduruyor mu?
- [ ] ✋ Bu kapı geçilmeden R2'ye geçilmez

---

## 2. FAZ R2 — İçerik denetimi (Efendim: "içeriği de iğrenç")

Yıllık deck'in 10 kartı **tek tek** denetlenecek. Ölçüt: bu kart bir
kullanıcıya ne söylüyor, ve söylediği şey **doğru** mu?

### R2.1 Kart 05 — debug satırı canlıda ⚠ ACİL

Kartın altında şu yazıyor:

```
// dominant_genre: pop · ratio: 0.32
```

Bu bir **geliştirici notu**, kullanıcı arayüzü değil. `.genreLegend`
sınıfı ("mühendislik notu hissi" gerekçesiyle eklenmiş) — gerekçe ne olursa
olsun canlıda ham değişken adı gösterilmez.

- [ ] `.genreLegend` ve ürettiği metni kaldır
- [ ] Aynı desenin başka kartta olup olmadığını tara

### R2.2 Kart 10 — sayı yanlış ⚠ VERİ HATASI

Kapanış kartı **"5 SANATÇI"** diyor. Ama kart 07 "220 yeni sanatçı"
gösteriyor. Bir yılın toplam sanatçısı 5 olamaz.

Sebep muhtemel: `artistCount` alanına `top_artists.length` (yani 5)
besleniyor, gerçek `artist_count` değil.

- [ ] Canlı SQL ile gerçek değeri ölç — tahminle düzeltme
- [ ] `yearly-closing-card` besleme zincirini takip et
- [ ] Aynı hatanın `track_count`/`genreCount`'ta da olup olmadığını kontrol et
      (2.220 şarkı ve 8 tür makul görünüyor ama ölçülmeli)

### R2.3 Kart 02 "Yolculuğun" — anlatmıyor

Üç renkli yatay çubuk, üstlerinde okunmayan minik etiket (`hip-hop`, `rock`,
`pop`). Kullanıcı ne göreceğini bilmiyor.

- [ ] Ne anlatmak istiyor netleştir: yıl içinde türlerin **zaman içindeki**
      değişimi mi, yoksa sadece dağılım mı?
- [ ] Dağılımsa: kart 05 ile **tekrar** demektir → ya birleştir ya kaldır
- [ ] Zaman ekseniyse: eksen görünür olmalı (aylar), etiketler okunmalı

### R2.4 Kart 07 "Keşfin" — boş form görünümü

İki kocaman boş kutu, ortalarında birer sayı. Editorial değil, tablo.

- [ ] Bu katmanın stil karmasına göre yeniden kur (Editorial %50)
- [ ] "220 yeni sanatçı" bir **poster** gibi sunulmalı, kutu içinde değil
- [ ] "En çok keşif yaptığın ay: Aralık" alt satırda kaybolmuş — bu ilginç
      bir veri, hak ettiği ölçekte sunulmalı

### R2.5 Kalan kartların denetimi

- [ ] Kart 01 Hero — başlık dev ama altı boş; kompozisyon dengesiz
- [ ] Kart 03/04 Podyum — iki kart **birebir aynı düzen** (şarkı/sanatçı).
      design.md'nin kurucu ilkesi: *"her kart AYRI bir kompozisyon"* → ihlal
- [ ] Kart 06 Zirve — görselin üstündeki metnin scrim'i yeterli mi?
- [ ] Kart 08 Kişilik — ekran görüntüsünde yok, ayrıca bakılacak
- [ ] Kart 09 İmza Anı — "122 gün üst üste" iyi; ölçek büyütülebilir

### R2.6 Aylık deck (5 kart)

- [ ] Yıllık deck'le aynı denetimden geçir — şimdiye kadar hiç bakılmadı

### R2.7 Boş dönem recap'leri — soluk kart + bilgi kutusu

> **Efendim (2026-07-20):** *"Yeterli dinleme olmadığı için boş olan recapler
> direkt recap sayfasında gösterilsin ama dolu olanlara nazaran soluk dursun,
> tıklanınca da bir bilgi kutucuğu açsın: 'bu dönemde dinlemen olmadığı için
> recapin yok' diye. Böylesi daha iyi."*

Bugün boş dönemler ya listede hiç yok ya da tıklanınca içi boş bir deck
açıyor. Ölçüldü: 2018 gerçekten sıfır dinleme (veri hatası değil), 2017 ve
2019 çok düşük (6 ve 31 sanatçı).

- [ ] Boş/yetersiz dönem eşiğini belirle (öneri: `track_count = 0` boş;
      çok düşük olanlar normal gösterilir — kullanıcı 6 şarkılık yılını da
      görmeyi hak eder)
- [ ] Liste kartı soluk durumda render edilir (opacity/doygunluk azaltma —
      **gri-out değil**, Dashboard katmanının kendi token'larıyla)
- [ ] Tıklanınca deck açmak yerine bilgi kutusu: *"Bu dönemde dinleme
      kaydın olmadığı için recap'in yok."*
- [ ] ⚠ Katman: bu **Dashboard**'dur (`/recap` liste sayfası), story ekranı
      değil → `docs/design/katmanlar/dashboard-design.md` bağlayıcı
- [ ] Erişilebilirlik: soluk kart yalnız renkle anlatılmaz (`aria-disabled`
      + metin ipucu), kontrast AA korunur

---

## 3. FAZ R3 — design.md uyumu

Her kart §12 denetim listesinden geçirilir:

- [ ] Şablon-cümle/yorum metni kalmış mı? (FAZ C'de temizlendi, doğrula)
- [ ] Kart çerçevesi geri gelmiş mi?
- [ ] Görsel üstündeki **her** metnin scrim'i var mı?
- [ ] Tipografi bu katmana yakışacak kadar büyük mü? (§4: "büyük olmalı")
- [ ] Progressive blur tek katman mı? (`progressive-blur` standardı)
- [ ] `prefers-reduced-motion` otomatik ilerlemeyi durduruyor mu?
- [ ] Ops-teal sızmış mı? (§11 sızma yasağı)

**Skill akışı (project rules §4.5):**
Katman = Recap & Journey → `design-taste-frontend` ile uygula →
`rosso-frontend` (müfettiş) ile denetle.

---

## 4. FAZ R4 — Palet uygulaması (Efendim onayladı, 2026-07-20)

Green Butter için onaylandı:
- accent `#FFB020` → **`#FF8F6B`** (mercan)
- elevated `#025549` → **`#024a40`**

- [ ] Green Butter'a uygula
- [ ] **Diğer paletler için aynı ton-mesafesi denetimini yap** — Efendim:
      *"Diğer paletler için de aynısını yaptın mı? Onlar için de 3 renk lazım."*
      Her palette accent/metin/zemin ton farkı ölçülür; 8°'den yakın olan
      her çift düzeltilir. Her palet **3 ayrık renk** taşımalı.
- [ ] Kontrast (WCAG AA) her palet için yeniden ölçülür
- [ ] `palet-denetimi-2026-07-20.md` güncellenir

---

## 5. Yapılmayacaklar (kapsam sınırı)

- Journey ekranına **dokunulmaz** — Efendim: *"Journey ekranı güzel."*
  Aksine Journey bu işin **referansı**.
- Yeni kart eklenmez; mevcut 10 kart düzeltilir (gerekirse birleştirilir).
- Algoritmik yorum cümlesi geri gelmez (kalıcı felsefe kararı).
- `/screenshots` skill'i kullanılmaz — Efendim: *"inanılmaz yavaş,
  kullanmayalım."* Görsel doğrulama Efendim'in ekran görüntüleri ve
  Lighthouse raporlarıyla yapılır.

---

## 6. Sıra

```
R1 (viewport) → ✋ Efendim'in görsel onayı → R2 (içerik) → R3 (denetim) → R4 (palet)
```

R1 önce, çünkü kartların gerçek boyutunu görmeden içerik kompozisyonu
tasarlanamaz — bugünkü tasarım kararları yanlış bir tuvalde alınmış olabilir.
