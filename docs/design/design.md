# ROSSO DESIGN SYSTEM & INTERFACE CONSTITUTION (DESIGN.md)

Bu belge, Rosso platformunun görsel dilini, kullanıcı deneyimi (*UX*) standartlarını ve kodlama esnasında uyulması gereken tasarım prensiplerini tanımlar. Bu belgenin amacı, agent'a satır satır CSS dikte etmek değil; platformun premium karakterini koruyacak bir "Tasarım Zekası" (*Taste Skill*) kazandırmaktır.

---

## 1. TASARIM FELSEFESİ & KARAKTER (THE ROSSO AESTHETIC)

Rosso, jenerik yapay zekâ çıktılarından (*AI slop*) uzak, lüks ve minimalist bir dijital müzik arşividir. İlhamını **Dieter Rams'ın işlevselliğinden** ve **Apple'ın premium, sade çizgisinden** alır.

* **Zirve Anı Modeli (Peak-End Rule):** Kullanıcı platformdaki kritik aksiyonları (veri yükleme tamamlanması, playlist taşıma bitişi) tamamladığında, mikro-animasyonlar ve zarif görsel bildirimlerle rafine bir başarı hissi (*micro-celebration*) yaşamalıdır.
* **Halo Etkisi (Halo Effect):** Sayfaya girildiği ilk 50ms içinde kalite hissi verilmelidir. Bu, kusursuz hizalama, doğru negatif alan (*whitespace*) ve güçlü tipografi ile sağlanır. Stok görsel veya ucuz 3D illüstrasyonlar kesinlikle yasaktır.
* **Bilişsel Hafiflik (Cognitive Ease):** Ekrandaki her eleman bir amaca hizmet etmelidir. Kullanıcıya "Hesabını bağla" deniyorsa, bunun ona ne fayda sağlayacağı tek cümlelik rafine bir mikro-metinle (*microcopy*) açıklanmalıdır.

---

## 2. CORES TOKENS & KONTRAST (TYPOGRAPHY & COLORS)

Tüm arayüz **Tailwind 4 `@theme`** ve dinamik CSS custom property'ler üzerine kuruludur. Sabit renk kodları yerine semantic token'lar kullanılmalıdır.

### Tipografi Sistemi
* **Ana Font ailesi:** `Geist` (Sans-serif). Teknik ve keskin detaylar için `Geist Mono`.
* **Görsel Hiyerarşi (Visual Hierarchy):** Başlıklar (`h1`, `h2`, `h3`) her zaman `tracking-tight` veya `tracking-tighter` ile daraltılmalı, gövde metinleri ile başlıklar arasında net bir boyut ve ağırlık kontrastı olmalıdır.

### Kontrast ve Renk Anayasası
Beyaz üzerine açık gri metin gibi erişilebilirlik (*accessibility*) kurallarını ihlal eden düşük kontrastlı yerleşimler yasaktır.

| Mod | Arka Plan (`bg-background`) | Kartlar & Konteynerlar (`bg-card`) | Birincil Metin (`text-foreground`) |
| :--- | :--- | :--- | :--- |
| **Dark Mode** | Derin Siyah (`#0A0A0A`) | Rafine Koyu Gri (`#121212`) | Tam Opak Beyaz (`#FFFFFF`) |
| **Light Mode**| Kemik / Kâğıt Tonu (`#FBFBFA`) | Saf Beyaz (`#FFFFFF`) | Apple Jet Black (`#111111`) |

* **Accent Renk (Amber):** Amber (`#F59E0B`) platformun imzasıdır ancak **enflasyona uğratılmamalıdır**. Sayfa başına yalnızca tek bir birincil CTA veya aktif duruma (Örn: Aktif sidebar menüsü) atanmalıdır. Ekran turuncu butonlarla boğulmamalıdır.

---

## 3. COMPONENT-DRIVEN FRONTEND PRENSİPLERİ

`design-components/` klasöründeki referans tasarımlar React bileşenlerine dönüştürülürken aşağıdaki esneklik protokolü uygulanır:

### Esneklik Protokolü (The Flexibility Rule)
> **Kural:** Bileşenlerin animasyon hızları (`easing`), gölge derinlikleri (`box-shadow`), mikro etkileşim geçişleri ve oval hatları (`rounded-xl` / `rounded-2xl`) **birebir korunur**. Ancak, bileşenlerin genişlik/yükseklik (`width/height`) gibi sabit boyut dayatmaları kırılmalı; flex, grid ve responsive layout kararları Tailwind'in dinamik yapısına bırakılmalıdır.

### Çekirdek UI Kuralları
1.  **Butonlar (Buttons):** Birincil butonlar amber solid; ikincil butonlar soft border'lı (`border-border`) ve arkası hafif transparan olmalıdır. *Ghost button* sadece navigasyonda veya çok önemsiz üçüncü derece aksiyonlarda kullanılabilir, birincil CTA olarak kullanımı yasaktır.
2.  **Giriş Alanları (Inputs):** Odaklanma durumunda (`:focus-visible`), kaba bir çerçeve yerine 2px kalınlığında zarif bir amber halka (`ring-2 ring-amber-500`) belirmeli ve diğer tüm içerikler hafifçe geri plana itilmelidir.
3.  **Boş Durumlar (Empty States):** Henüz veri yüklenmemiş ekranlarda orantısız küçük ikonlar kullanılmamalıdır. İkon boyutu geniş tutulmalı, opaklığı düşürülmeli (`opacity-20`), başlık ve açıklama arasındaki dikey boşluk (`space-y-3`) nefes almalıdır. Kullanıcıyı aksiyona davet eden butonun etrafında geniş bir negatif alan bırakılmalıdır.

---

## 4. HAREKET & ANİMASYON (MOTION TOKENS)

Platformdaki tüm hareketler organik ve premium hissettirmelidir. Doğrusal (*linear*) veya abartılı, sonsuz döngüye giren retro animasyonlar (CRT, ağır Matrix efektleri) tasarım anayasası gereği yasaklanmıştır.

* **Giriş Animasyonları (Entry):** Sayfa içi geçişler, modallar ve kart hover efektleri maksimum `250ms` veya `350ms` sürmeli; `cubic-bezier(0.16, 1, 0.3, 1)` (Apple style ease-out) eğrisi kullanılmalıdır. Elemanlar ekrana gelirken hafif bir `translateY` (aşağıdan yukarıya akış) ve `opacity` geçişiyle gelmelidir.
* **Erişilebilirlik (Reduced Motion):** Kullanıcının işletim sistemi düzeyindeki hareket kısıtlama tercihi `@media (prefers-reduced-motion: reduce)` bloğu ile yakalanmalı ve bu durumda tüm animasyonlar anında sıfırlanmalıdır.

---

## 5. SAYFA YAPISI & DÜZEN (LAYOUT SYSTEMS)

* **Sidebar Navigasyon (Desktop):** Sabit 240px genişlikte, arka planı ana içerikten bir ton farklı veya transparan bulanık (*backdrop-blur*) olmalıdır. Aktif menü elemanını belirtmek için kaba, kalın bloklar yerine; metni tam opak yapıp yanına zarif bir amber `dot` (nokta) yerleştirmek premium estetiği destekler. Pasif elemanlar `opacity-50` seviyesinde kalmalıdır.
* **Mobile Navigation:** Mobil cihazlarda (<768px) hamburger menü karmaşası yerine ekranın en altında sabitlenen, temiz, 5 elemanlı bir *bottom-nav* düzeni kurulmalıdır.
* **Grid ve Boşluk Sistemi:** Sayfa içi tüm yerleşimlerde 8px katları (`space-y-8`, `p-6`, `gap-4`) esnek biçimde kullanılmalı, elemanlar birbirine yapışık olmamalıdır.