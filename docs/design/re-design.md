# ROSSO PREMIUM REDESIGN PLAN (FAZ 2.7)

Bu plan, Rosso uygulamasını jenerik "AI slop" görünümünden kurtarıp, "Taste Skill" ve "Frontend Design Skill" prensipleriyle Apple-esque, minimalist ve lüks bir müzik arşiv platformuna dönüştürmek için hazırlanmıştır.

---

## BÖLÜM 1: Kullanıcının Manuel Alacağı Aksiyonlar (Tasarım Seçimleri)

Agent'a işi vermeden önce aşağıdaki rafine kararları netleştirmemiz gerekiyor:

1. **Renk Paletinde Akromatik Kontrast Ayarı:**
   - *Sorun:* Light mode'da göz yoran saf beyaz arka plan ve okunmayan gri metinler.
   - *Seçim:* Light mode arka planını saf beyaz (`#FFF`) yerine kemik/kâğıt tonu olan rafine bir fildişi (`#FBFBFA` veya `#F5F5F7` Apple Gray) olarak sabitleyin. Metinleri ise `#111111` veya `#1D1D1F` (Apple Jet Black) yapın.
   
2. **"Amber" Accent Yoğunluk Kararı:**
   - *Sorun:* Turuncu butonların ve aktif ögelerin ekranda parlayarak lüks hissiyatını (quiet luxury) bozması.
   - *Seçim:* Amber (`#F59E0B` veya `#D97706`) rengini sadece ve sadece kritik tetikleyicilerde (Progress tamamlanma anı, ana CTA) kullanın. Navigasyon ikonlarının aktif durumlarını amber yerine saf siyah (light mode) veya saf beyaz (dark mode) yapıp, yanına minimalist bir mikro nokta (dot) yerleştirin.

3. **Kısıtlayıcı Eşleme Kuralının Esnetilmesi:**
   - *Karar:* `project rules` içinde agent'a verilen *"boyut ve layout'a dokunma"* emrini iptal ediyoruz. Bunun yerine componentlerin içindeki gölge, animasyon eğrisi (`easing`) ve estetik detayları koruyup; flex/grid düzenini, padding oranlarını (8px grid sistemi) Tailwind 4 kurallarına göre esnekçe dağıtma yetkisi veriyoruz.

---

### YAPILACAK GÖREVLER (FAZ 2.7 — PREMIUM UI REDESIGN)

#### Görev 1: Global Token ve Kontrast Revizyonu (`src/app/globals.css`)
- Light mode ve Dark mode renk paletlerini `design.md` ve `project rules`'deki yeni premium değerlere göre güncelle.
- Beyaz arka plan üzerindeki tüm açık gri metin elemanlarının kontrastını WCAG AAA standartlarına (`#111111` veya minimum `#333333`) getir.
- `next-themes` ile class geçişi tetiklendiğinde tüm sınır çizgilerinin (`border-border`) ve kart arka planlarının kusursuz şekilde kontrast değiştirdiğini doğrula.

#### Görev 2: Çekirdek UI Componentlerinin "Taste Skill" ile Yeniden İşlenmesi
- `src/components/ui/` altındaki `card.tsx`, `button.tsx`, `input.tsx` ve `toggle.tsx` bileşenlerini elden geçir.
- Sadece renk değiştirmekle kalma; `design-components/` içindeki lüks hissiyatı veren gölge (`box-shadow`), animasyon süreleri (`transition-all duration-300 ease-in-out`) ve kenar oval hatlarını (`rounded-xl` / `rounded-2xl`) bu primitive componentlere entegre et.
- Butonlardaki aşırı parlak amber yoğunluğunu azalt; ikincil butonları soft border'lı yap.

#### Görev 3: Dashboard Layout & Sidebar İyileştirmesi (`src/components/nav/sidebar.tsx`)
- Sol menüyü (Sidebar) tamamen temizle ve Apple kalitesinde minimalize et.
- Aktif nav item'ı vurgularken kaba turuncu arka planlar veya kalın çizgiler yerine; metni/ikonu tam opak yap, yanına/altına 4px büyüklüğünde zarif bir amber `dot` (nokta) yerleştir. Pasif ögeleri `opacity-50` seviyesine çek.
- Sol alttaki profil ve tema değiştirme (light/dark toggle) alanının dikey hizalamasını, padding değerlerini sabitle ve `light-dark-mode-toggle.css` animasyon mekanizmasını kusursuzca oturt.

#### Görev 4: Boş Durum (Empty State) Tasarımlarının Dönüşümü (`src/components/ui/skeleton.tsx` ve Sayfalar)
- `settings/automations` gibi boş ekran barındıran yerlerdeki orantısız küçük ikon sorununu çöz.
- İkon boyutunu büyüt, opaklığını azalt (`opacity-20`), başlık ve açıklama arasındaki dikey boşluğu (`space-y-3`) rafine hale getir.
- Kullanıcıyı aksiyona davet eden butonların etrafındaki negatif alanı (margin/padding) genişleterek sayfaya bir "müze/arşiv" havası kat.

#### Görev 5: Test ve Derleme Kontrolü
- Yapılan estetik değişikliklerin Next.js App Router yapısını, routing mekanizmasını ve mevcut 34 adet testi kırmadığını doğrula.
- `npm run build` komutunu çalıştırarak lint ve type-check hataları olmadığından emin ol.