# Rosso Renk Paleti ve UI Katman Revizyonu (2026-07-21)

> ## ✅ UYGULANDI (2026-07-25) — bu belge artık REFERANS
>
> - **P1** ✅ (renk token senkronu, Sweet Cream→Roland & Clay, `33f146b`)
> - **P2** ✅ katman kontrastı: bg-elevated 4 palette açıldı (Katman 2 turu,
>   `8f151da`) — "kütle birleşmesi" (§1) çözüldü; border keskinleştirildi.
> - **P2 landing** ✅ hero tek CTA + `leadEmphasis` tek imza + max-width (Katman 2).
> - **§7 WCAG AA** ✅ **hesapla doğrulandı** (2026-07-25): `src/app/palette-contrast.test.ts`
>   — 4 paletin birincil/ikincil metni ≥4.5, accent-fg ≥4.5, katman ayrışması
>   ≥1.18, border ≥1.10. 24/24 test geçiyor (göz kararı değil, ölçüldü — journey
>   paletindeki 1.9:1 dersini tekrarlamamak için kalıcı koruma).
>
> **Otorite:** uygulandı → referans (bağlayıcı değil). Yeni palet eklenirse
> aynı WCAG testine satır eklenmeli.
>
> **✅ P1 BİTTİ (2026-07-24 canlı doğrulandı):** Renk token senkronu + Sweet Cream
> → Roland & Clay geçişi kodda uygulandı (`33f146b`). `src/app/globals.css`,
> `palette-provider.tsx`, `palette-picker.tsx` → hepsi `palette-clay` içeriyor,
> `palette-latin` geriye-dönük eşlemesi korundu. **Kalan: P2 (§5.2) + WCAG AA
> doğrulaması (§7 checklist).**
>
> **Amaç:** Rosso uygulamasının temel 4 ana temasının (Amber Dark, Green Butter, Monochrome Shadow, Roland & Clay) güncellenme gerekçelerini, ekran görüntüsü analizlerini, 60:30:10 kuralının pratikteki uygulamasını ve kod ile senkronize edilecek yeni CSS token değerlerini içerir.
> **Otorite:** Bu metin, diğer tüm planlardan ve dokümanlardan ÜSTÜNDÜR. Çelişki olması durumunda bu metin geçerlidir.
> **Kapsam:** Tüm uygulama temaları, dashboard, landing page ve diğer UI katmanları

---

## 1. Mevcut Arayüz (Dashboard) Analizi ve Ekran Görüntüsü Çıkarımları

Dashboard ekran görüntüleri (Amber Dark, Green Butter, Monochrome Shadow ve Sweet Cream) yan yana incelendiğinde, kağıt üstünde tanımlanan renk kuralları ile canlı arayüzde karşılaşılan görsel sonuçlar arasında belirli uyumsuzluklar tespit edilmiştir:

- **Kütle Birleşmesi ve Katman Ayrışma Sorunu:** Ana zemin (`--color-bg`) ile kart zemini (`--color-bg-elevated`) arasındaki ton ve açıklık (lightness) farkının dar tutulması nedeniyle, ekranın %90'ı tek bir renk blok kütlesine dönüşmekteydi. Bu durum özellikle yeşil ve kırmızı zeminli temalarda görsel derinliği sıfırlamıştır.
- **Sınır Hatlarının (Border) Yetersizliği:** Kart ve divider border'larının son derece silik kalması, veri bloklarının ve istatistik kartlarının birbiri içerisine kaynamasına yol açmıştır.
- **Göz Yorgunluğu (Sweet Cream Kırmızı Dominasyonu):** Kırmızı zemin üzerine kurgulanan Sweet Cream temasında, %60'lık canvas alanının yüksek saturation ve hue değerine sahip vişne/kırmızı tonuyla kaplanması, arayüzü uzun süreli kullanımda yorucu hale getirmiştir.

---

## 2. 60:30:10 Kuralının Pratikteki Uygulaması ve İyileştirmeler

Arayüz tasarımında 60:30:10 kuralı (60% Zemin Canvas, 30% Yapı/Kart/Tipografi, 10% Tek Aksan Vurgusu) teorik olarak benimsenmiş olsa da, eski değerlerde 60% katmanı ile 30% katmanı arasındaki kontrast açıklığı yetersizdir. Bu durum, 30% katmanının (elevated kartlar) 60% katmanının (zemin) içinde erimesine neden olmuştur.

### Yeni Düzen ile Sağlanan İyileştirmeler:
- **Artırılmış Katman Kontrastı:** `--color-bg` ile `--color-bg-elevated` arasındaki kontrast oranı açılmıştır. Kartlar zemin üzerinde net bir şekilde yükselmektedir (elevation).
- **Keskinleştirilmiş Sınır Çizgileri:** `--color-border` ve `--color-border-strong` token'larının opaklık ve parlaklık değerleri artırılarak veri kartlarının mimari yapısı belirginleştirilmiştir.
- **Okunabilirlik (WCAG AA Garantisi):** İkincil tipografi (`--color-text-secondary`) ve aksan renklerinin zemin üzerindeki kontrast oranları gözden geçirilmiş, erişilebilirlik standartları yükseltilmiştir.

---

## 3. Sweet Cream → Roland & Clay Değişim Gerekçesi

Eski Sweet Cream (`palette-latin`) paleti, yüksek doygunluklu kırmızı/cherry zemini nedeniyle dashboard gibi yoğun bilgi içeren ekranlarda kullanıcıyı yoran bir yapıya sahipti. Bu paletin yerine **Roland & Clay (`palette-clay`)** seçilmiştir:
- **Editoryal ve Dengeli Sıcaklık:** French Open (Roland Garros) toprak kort renk paleti ile Anthropic / Claude arayüzünün editoryal krem-kiremit estetiğinden esinlenilmiştir.
- **Sakin Derinlik:** Zemin için koyu espresso tonu (#110A07) tercih edilerek gözü yormayan sıcak bir dark-mode hissiyatı yakalanmıştır.
- **Yüksek Tipografik Kalite:** Tipografide kullanılan fildişi/krem metinler (#F6EFE3) ve toprak kiremidi aksan (#D96B43), premium ve koleksiyoner bir görsel dil sunmaktadır.

---

## 4. Güncel 4 Ana Palet ve CSS Token Değerleri

Aşağıda yer alan 4 palet, uygulamanın tek otorite renk tanımlarıdır ve kod tarafındaki `src/app/globals.css` ile senkronize edilecek nihâi değerlerdir.

### 1. Amber Dark (palette-v1) — Orijinal Dark Kimliği
OLED zemin, yükseltilmiş kart yapısı ve ikonik amber vurgusu.
```css
html.palette-v1 {
  --color-accent: #F59E0B;
  --color-accent-hover: #D97706;
  --color-accent-subtle: rgba(245, 158, 11, 0.15);
  --color-accent-muted: rgba(245, 158, 11, 0.10);
  --color-accent-fg: #3D1F00;
  --color-accent-gold: #C87F4A;
  --color-bg: #080808;
  --color-bg-elevated: #141412;
  --color-bg-sunken: #030303;
  --color-border: #2E2E28;
  --color-border-strong: #42423B;
  --color-text-primary: #FAFAF8;
  --color-text-secondary: #B5AEA2;
  --color-text-tertiary: #7A736C;
  --color-text-inverse: #080808;
  --color-nav-bg: #0B0B0A;
  --color-nav-border: #242420;
}
```

### 2. Green Butter (palette-v2) — Derin Zümrüt & Butter
Derinleştirilmiş zümrüt zemin, ikonik butter metin ve sıcak turuncu aksan vurgusu.
```css
html.palette-v2 {
  --color-accent: #FFB020;
  --color-accent-hover: #E8990C;
  --color-accent-subtle: rgba(255, 176, 32, 0.18);
  --color-accent-muted: rgba(255, 176, 32, 0.12);
  --color-accent-fg: #3D1F00;
  --color-accent-gold: #caa751;
  --color-bg: #002B26;
  --color-bg-elevated: #024038;
  --color-bg-sunken: #001F1B;
  --color-border: #0C5C51;
  --color-border-strong: #1F7367;
  --color-text-primary: #ffefb3;
  --color-text-secondary: #A0D8CD;
  --color-text-tertiary: #6E9E95;
  --color-text-inverse: #001F1B;
  --color-nav-bg: #00201C;
  --color-nav-border: #0A4D43;
}
```

### 3. Monochrome Shadow (palette-alternative) — Mimari Monokrom
Saf siyaha yakın zemin, net ayrışan kartlar ve keskin steel-platinum vurgu.
```css
html.palette-alternative {
  --color-accent: #A3A3A3;
  --color-accent-hover: #C5C5C5;
  --color-accent-subtle: rgba(163, 163, 163, 0.18);
  --color-accent-muted: rgba(163, 163, 163, 0.10);
  --color-accent-fg: #0A0A0A;
  --color-accent-gold: #9FB4C7;
  --color-bg: #050505;
  --color-bg-elevated: #121212;
  --color-bg-sunken: #000000;
  --color-border: #2C2C2C;
  --color-border-strong: #4D4D4D;
  --color-text-primary: #FFFFFF;
  --color-text-secondary: #9E9E9E;
  --color-text-tertiary: #666666;
  --color-text-inverse: #050505;
  --color-nav-bg: #080808;
  --color-nav-border: #222222;
}
```

### 4. Roland & Clay (palette-clay) — Editoryal Toprak & Fildişi
Koyu espresso zemin, fildişi metinler ve Roland Garros kiremit aksanı.
```css
html.palette-clay {
  --color-accent: #D96B43;
  --color-accent-hover: #C25630;
  --color-accent-subtle: rgba(217, 107, 67, 0.18);
  --color-accent-muted: rgba(217, 107, 67, 0.10);
  --color-accent-fg: #1F0A04;
  --color-accent-gold: #D68C45;
  --color-bg: #110A07;
  --color-bg-sunken: #080504;
  --color-bg-elevated: #251A15;
  --color-border: #4A362D;
  --color-border-strong: #684C40;
  --color-text-primary: #F6EFE3;
  --color-text-secondary: #D2C0AF;
  --color-text-tertiary: #93816F;
  --color-text-inverse: #110A07;
  --color-nav-bg: #0A0605;
  --color-nav-border: #33241D;
}
```

---

## 5. Yapılacaklar (Aksiyon Maddeleri)

### 5.1 Yüksek Öncelik (P1)
1.  **Renk Paleti Senkronizasyonu:**
    - `src/app/globals.css` içindeki tüm palet tokenlarını yukarıdaki nihâi değerlerle güncelle
    - `PaletteProvider` ve `src/components/palette-provider.tsx`'ı yeni `palette-clay` (Roland & Clay) ile güncelle (Sweet Cream → Roland & Clay değişikliğini uygula)
    - Eski `palette-latin` referanslarını temizle veya `palette-clay` ile değiştir
2.  **Dashboard Kontrast ve Zemin Düzeltmeleri:**
    - Yeni tokenlarla kart ve zemin arasındaki kontrastı doğrula
    - Border tokenlarını yeni değerleriyle güncelle
3.  **Tipografi ve Erişilebilirlik:**
    - Tüm metin tokenlarının kontrastını WCAG AA ile doğrula
    - Tipografi sızıntılarını düzelt (Bodoni Moda, Archivo Black gibi fontları doğru katmanlara at)

### 5.2 Orta Öncelik (P2)
1.  **Landing Page İyileştirmeleri:**
    - `docs/design/katmanlar/landing-design.md` kurallarına uygun olarak:
      - Hero'da TEK CTA ve TEK italik imza kelimesi (`leadEmphasis`) olduğundan emin ol
      - Paragraf genişliğini `max-width: 65-70ch` olarak ayarla
      - Accent enflasyonunu kontrol et (bir sayfada TEK accent buton)
2.  **Dashboard Bento Düzeni:**
    - 3 eşit kart yan yana YASAK kuralını uygula
    - Kart boyutlarını önem derecesine göre ayarla (büyük = önemli)
3.  **Motion ve Animasyon:**
    - Tüm animasyonlarda `prefers-reduced-motion`'u destekle
    - Sadece `transform` ve `opacity` animate et (layout trigger yok)

---

## 6. DO / DON'T

| ✅ DO | ❌ DON'T |
|---|---|
| Yukarıdaki NİHAİ token değerlerini kullan | Eski token değerlerini kullanmaya devam et |
| `palette-clay` (Roland & Clay) kullan | `palette-latin` (Sweet Cream) kullanma |
| Bir viewport'ta TEK accent vurgu | Üç turuncu buton yan yana |
| 60-30-10 oranını koru | Accent'i her yere yay |
| Font rollerini doğru katmana ata | Journey fontlarını Dashboard'da kullan |
| Tüm butonlara `--radius-md` ver | Butonlara farklı radius ata |
| `prefers-reduced-motion`'u destekle | Kullanıcı tercihini yok say |

---

## 7. Başarı Kriterleri

- [ ] Tüm renkler yukarıdaki nihâi token değerleriyle tanımlı
- [ ] `palette-latin` → `palette-clay` değişikliği yapıldı
- [ ] Dashboard'da zemin ve kart arasındaki kontrast artırıldı
- [ ] Border tokenları güncellendi ve daha belirgin hale getirildi
- [ ] Tipografi sızıntıları yok (her katmanda doğru fontlar)
- [ ] Bir viewport'ta TEK accent buton/vurgu
- [ ] Tüm metin kontrastları WCAG 2.1 AA'yı geçiyor (gövde ≥4.5:1, büyük metin ≥3:1)
- [ ] Tüm butonlar `--radius-md` kullanıyor
- [ ] `text-transform: uppercase` UI etiketlerinde yok (istisnalar hariç)
- [ ] `prefers-reduced-motion` destekleniyor
