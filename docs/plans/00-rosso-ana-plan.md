# Rosso — Ana Üretim Planı (Açık İşler)

> **Amaç:** Rosso'da **yalnızca yapılacak işleri** izleyen tek çatı dosyası.
> Bir iş bitince maddesi buradan **SİLİNİR** — bitmiş kayıt `archive/planlar/`'a
> gider (Belge Yaşam Döngüsü — `docs/README.md`). Bu dosya bir durum defteri değil;
> **açık işlerin listesidir.** "✅ uygulandı" satırı burada yaşamaz.
>
> **Ana dal:** `master` — Efendim kararı (2026-08-08): tek dal, tek deploy,
> tek gerçek. 
>
> 🔴 **KURAL: bundan sonra TÜM push'lar** `master`**'a.** 
>
> **Son temizlik:** 2026-08-11 — Efendim'in uyarısıyla kural fiilen
> uygulandı: bitmiş her madde **silindi** (özet satırı da bırakılmadı).
> Ne yapıldığını `logs/` ve `decisions/` zaten anlatıyor; bu dosya
> yalnız **yapılacakları** taşır.
> **§6.1: buradaki bir maddeye güvenmeden önce koda/canlıya karşı yeniden ölç.**

> **Kuzey Yıldızı:** *"Spotify sana ne dinlediğini gösterir. Rosso ise bunu
> dinleyen insanı anlatır."* İmza: Journey. Yeni özellik varsayılan **hayır** —
> önce felsefe süzgeci. Tam metin: `[../vision/kuzey-yildizi.md](../vision/kuzey-yildizi.md)`.

---



## 🔴 P0 — ŞU AN AÇIK — SIRA (2026-08-12, Efendim: en az efor → en çok efor)

> 2026-08-12 turu: UI-4 (72px), PLAYLIST-DETAY-BIRLESTIRME (tutarlılık
> nöbetçisi), DB-INDEX E5, P6.9/P6.10 (A+B+C+F) bitti — koda/canlıya karşı
> doğrulandı, plandan silindi (`logs/2026-08-12.md`). Ayrıca tarayıcı
> gerektirmeyen web performans teknikleri uygulandı: router cache
> (`staleTimes`), `next/image` domain izinleri, statik varlık
> `Cache-Control`, `@next/bundle-analyzer` — bunlar açık iş değil, log'da.
>
> Kalan 2 madde Efendim'in aksiyonunu bekliyor (kod hazır, gözlem/onay
> lazım). Sıra dışı iki madde (CSP nonce, katalog kaynak kararı) Efendim
> kararı bekliyor, sıralamaya girmiyor.



### 🔴 1) FAZ DASHBOARD-PERFORMANS — kimlikli ölçüm kaldı

Eşik **2.500 ms**. Kod tarafı BİTTİ: iki tur düzeltme uygulandı (10 Ağu:
P0.1 `/taste` · P0.2 `/dashboard` · 11 Ağu: 5 düzeltme daha — `PhasePanel`
dynamic import, `/profile` fetchPriority, `/gecmis`+`/recap` eager
loading, landing CSS keyframes). Build/type-check/test doğrulandı
(`logs/2026-08-11.md`) → `[decisions/p0-lcp-kok-neden-olcumu.md](../decisions/p0-lcp-kok-neden-olcumu.md)`

- [ ] 🔴 **Kimlikli yeniden ölçüm** — kod hazır ama **canlı LCP/TBT
  ```
  rakamları hâlâ ölçülmedi**. Efendim'in tarayıcı erişimi gerekiyor
  (`lighthouse/11-08-2026/` gibi gizli sekmede kimlikli tur, 8 rota).
  ```
- [ ] **Kabul:** 4x CPU + Slow 4G'de LCP < 2.500 ms (3 tur, medyan);
  ```
  TBT < 200 ms (P0.3, ayrı madde değil — aynı turda ölçülür)
  ```



### 🔵 2) FAZ P6.9/P6.10 — Efendim görsel onayı kaldı

A+B+C+F (mixed-ZIP bug + L1 önizleme + "DNA hesaplanıyor %X" rozeti + L3
kutlama toast'ı) uygulandı ve doğrulandı (`logs/2026-08-12.md`,
`docs/superpowers/specs/2026-08-12-taste-kademeli-acilim-design.md`). D
zaten bitmişti, E ayrı faza bırakıldı.

- [ ] Efendim görsel onayı — `/taste` sayfasını gerçek hesapla (L1/L2/L3
  ```
  farklı durumlarda) gözden geçirmesi gerekiyor. Detay:
  docs/reference/sosyal-platform-kararlari.md MODÜL 1.
  ```

---



### 🔵 FAZ PROFİL-REDESIGN — kod bitti, Efendim görsel onayı kaldı

> Efendim kararı (2026-08-13): profil sayfası masaüstü+mobil ekran görüntüsü
> incelemesi sonrası doğrudan talimat (Desktop = editorial Bento profile,
> Mobile = curated profile with tabs). Uygulandı ve doğrulandı
> (`logs/2026-08-13.md`): `src/components/social/public-profile-view.tsx`
> + `.module.css` — `/profile` ve `/u/[username]` ikisi de aynı bileşeni
> kullandığı için tek yerden düzeltme yeterliydi.
>
> **Yapıldı:** Desktop (≥900px) Hero Anchor (galeri 320→360px, güçlü gölge,
> sticky) + Bento boyut varyasyonu (`.cardWide` span 2: Dinleme Yoğunluğu,
> Seri&Tür Spektrumu) + whitespace artışı (`--space-4`→`--space-5/6`) ·
> Mobil (<720px) Tab Composition (Özet/Müzik/İstatistik, `motion layoutId`
> pill — `PeriodSelector` deseni) + Horizontal Carousel (En Çok Dinlenen
> Sanatçı/Şarkı, `scroll-snap`, kendi `overflow-x` kabında) + Sticky Compact
> Header (`IntersectionObserver` sentinel, scroll listener değil — proje
> performans deseni) · Touch target 44px (`identityWord`, `countBtn`
> `::after` genişletme) · Data viz dinamizmi (Tür Haritası en baskın tür
> için doygun gradient + dar/kırpılı glow).
>
> **`rosso-frontend` denetiminde bulunan ve aynı turda giderilen kritik
> bug:** tab panel wrapper'larına hem `className={tabPanelHidden}` hem
> `style={{display:'contents'}}` birlikte veriliyordu — inline style CSS
> class'ından her zaman önceliklidir, `display:none` hiç çalışmazdı (mobil
> tab'lar hiçbir şey gizlemezdi). Düzeltme: `.tabPanel` (her zaman
> `display:contents`, CSS'te) + koşullu `.tabPanelHidden` class'ı — kaynak
> sırası ikincisini kazandırır.
>
> build(exit 0, `/profile`+`/u/[username]` sorunsuz)+test(552/552)+
> type-check+lint (0 yeni hata/uyarı) temiz.

- [ ] Efendim görsel onayı — Bento (desktop) + Tab composition (mobil)
      gerçek cihaz/DevTools'ta gözden geçirilir (tarayıcı erişimi olmadan
      doğrulanamadı).
- [ ] **Mobil app (apps/mobile):** ayrı iyileştirme adımı — bu turda
      kodlanmadı, web'deki Tab composition (Özet/Müzik/İstatistik) ve
      Horizontal Carousel dilinden ilham alınarak profil ekranına uyarlanır.
      Web'deki `PublicProfileView` React Native'e taşınmaz, yalnız desen
      (segmented tab + yatay kaydırılabilir top-list kartları) referans
      alınır.

---

### 🔴🔴 FAZ DASHBOARD-REDESIGN — Efendim'in doğrudan talimatı (ikinci tur), EN YÜKSEK OTORİTE

> **Efendim kararı (2026-08-13, ikinci Dashboard turu):** önceki
> FAZ DASHBOARD-REDESIGN (3-kolon grid + glassmorphism, `082b283`'e kadar)
> zaten canlıda; bu, Efendim'in AYNI sayfaya ekran görüntüsü sonrası verdiği
> **ek** düzenleme talimatı — üstündeki maddeler bitene kadar SİLİNMEZ.
> Sıradaki iş: Profil fazı görsel onay dışında bitince buna geçilir.



Desktop tarafındaki yerleşim problemlerinin ana nedeni, CSS Grid mimarisinin dikey ölçeklenmeyi dikkate almaması ve sayfanın sağ/alt alanlarında ciddi boşluklar (*dead space*) bırakması. Siyahlığın kırılmaması ise kart kontrastlarının ve işıklandırma katmanlarının yetersizliğinden kaynaklanıyor.

### 1. Desktop Layout & Sıkışıklık Çözümü

- **Asimetrik Bento Grid Yapısı:** Ekrandaki tüm bileşenler `grid-template-columns: repeat(12, 1fr)` esasına göre dağıtılmalı.
  - **Sol Kolon (4 Fr):** *"Günaydın"* başlığı, 4'lü KPI bloğu ve hemen altına *Dinleme Dağılımı* grafiği. Böylece sol taraf dikeyde tam bir blok oluşturur.
  - **Orta Kolon (5 Fr):** *Son Dinlenenler* ve *En Çok Dinlenenler* listeleri. Bu iki liste dikeyde üst üste yerine, sekme (tab) yapısıyla veya dengeli dikey akışla ortalanmalı.
  - **Sağ Kolon (3 Fr):** *Recap* kartları dikey olarak üst üste konumlandırılmalı, altına da *TASTE* kartı sabitlenmeli.
- **Vertical Space Utilization:** *Dinleme Dağılımı* grafiği kartı enine dar ama boyuna çok uzun kaldığı için yanında devasa bir boşluk oluşturuyor. Bu kartın eni genişletilmeli veya *70 SAAT* metriği ile aynı hizada yatay bir grafiğe dönüştürülmeli.
- **Row-Gap ve Alignment:** Kartların üst ve alt sınır çizgileri aynı hizada değil. CSS Grid'de `align-items: stretch` kullanılarak aynı satırdaki kartların boyları eşitlenmeli.

### 2. Siyahlık ve Sıkıcılığı Kırma (Visual Refinement)

- **Arka Plan Katmanlaşması (Background Layering):**
  - Saf zifiri siyah (`#000000`) arka plan yerine, arka plana `%3` ila `%5` opaklıkta derin bir **radial mesh gradient** eklenmeli (Örn: `#0d0b14` ile `#050508` arası geçiş).
  - Ekranın arkasına `position: fixed` olarak atanmış, `blur(140px)` uygulanmış 2 adet dairesel ışık odağı eklenmeli: Sol üstte mor/kırmızı, sağ altta koyu indigo.
- **Glassmorphism & Glass Border:**
  - Kart arka planları `background: rgba(255, 255, 255, 0.03)` ve `backdrop-filter: blur(20px)` yapılarak yarı saydam hale getirilmeli.
  - Kartların etrafına `border: 1px solid rgba(255, 255, 255, 0.08)` çekilmeli. Üst kenarlara uygulanan hafif beyaz yansıma (*top-border highlight*) karta cam hissi verir.
- **Dynamic Album Art Accent (Dinamik Renkler):**
  - *Son Dinlenenler* listesinde çalınan son şarkının albüm kapağındaki ana renk tespit edilip, o kartın arkasına yumuşak bir dış ışıma (`box-shadow: 0 0 30px rgba(color, 0.2)`) vurmalı.
- **Typography & Contrast:**
  - "GENEL BAKIŞ", "SON DİNLENENLER" gibi ikincil etiket yazılarının rengi çok sönük. Font renkleri `rgba(255, 255, 255, 0.7)` seviyesine çekilerek okunabilirlik artırılmalı.
  - *TASTE* ve *70 SAAT* gibi odak noktalarında doğrudan daha parlak mor/kırmızı neon tonlar vurgulanmalı.

---



### ⏸ CSP nonce — Efendim'in kararı bekliyor

`next.config.ts:11` → nonce **2026-07-08'de denenmiş**, Next 16'nın hydration
script'lerine uygulanamamış, **tüm client bileşenler donmuş**. Next 16.2.9'da
altyapı var (`get-script-nonce-from-header.js`) ama nonce **istek başına**
üretilmeli → statik başlık middleware'e taşınmalı = mimari değişiklik.
Yanlış giderse production beyaz ekran.

- [ ] Efendim kararı: ayrı faz olarak, tam doğrulamayla yapılsın mı?



### FAZ ADMIN-GÖRÜNÜRLÜK v3 — Railway servis durumu

> v1 (`system_logs` hata akışı) ve v2 (22 cron envanteri) canlıda.

- [ ] **v3** — deploy state, crash, son log satırı.
  ```
  `RAILWAY_TOKEN` `.env.local`'de hazır; §1.6 gereği **okuma-yalnız**.
  ```

---



## 🟡 P1 — KARAR VERİLDİ, KOD BEKLİYOR



### FAZ KIMLIK-V2 — Çok kanallı giriş (web + mobil)

> **Efendim kararı (2026-08-06):** e-posta+şifre yetmez — **Google · Apple ·
> Spotify** de olmalı. Web ve mobil için **eşit**; tek kimlik modeli.
> ⏸ *"tüm UI işleri bitince hatırlat, ben eklerim."*
> Madde listesi: `mobil-app-yeniden-kurulum-plani.md` **Faz 8-EK**.

- [ ] **Kimlik otoritesi:** Supabase Auth — uygulama tablosunda düz metin parola yok
- [ ] **Parola yolu:** mevcut `login-guard` brute-force koruması korunur
- [ ] **OAuth token'ları:** `platform_connections` şifreli; mobil `select('*')` yasağı
- [ ] **Oturum:** web cookie · mobil SecureStore; çıkışta hassas cache temizliği
- [ ] **Hesap birleştirme:** aynı e-posta farklı sağlayıcılar → tek profil
- [ ] **Spotify kenar durumu:** e-posta gelmeyebilir → `spotify_user_id` ile birleştirme
- [ ] **Apple:** Google sunulduğunda Sign in with Apple (App Store zorunluluğu)
- [ ] **Deep link (mobil):** beyaz liste + parametre doğrulama (`mobil-design.md` §0.1)
- [ ] **Dokümantasyon:** `docs/reference/rosso-technical.md` kimlik bölümü

**Kabul:** dört giriş yolu canlı; güvenlik gözden geçirmesi geçer; mevcut
e-posta akışı bozulmaz.

---



## 🔵 P2 — TASARIM AŞAMASINDA



### FAZ ADMIN-V2 — Kontrol kulesi

Rosso çökse bile admin ayakta kalmalı (ayrı hata sınırları), ölçeklenebilir
kullanıcı/iş/hata görünürlüğü. Uzun vadeli.

### FAZ GÜVENLİK — Reverse-engineering + kırılganlık testi

Backend + dış servisler (SMTP, KVKK) oturunca sertleştirme turu.

### Ertelenenler (yeni bağımlılık/onay bekliyor)

- **9:16 Recap export/paylaşım** — yeni npm bağımlılığı; "çok yakında" toast korur
- **ISRC Katman 2 kalanı** — Deezer'da olmayan ~%63'e Spotify tekil uç + `/track/isrc:`

---



## ⚙ MANUEL / EFENDİM'E BAĞLI İŞLER

> Bunlar kod değil; Efendim'in panelden/hesaptan yapması gereken işler.

- [ ] ⏸ **Yankı'nın Spotify e-postasını öğren + allowlist'e ekle** — Efendim
  ```
  *"sonra hatırlat"* dedi (2026-08-10), tetik Efendim'de. Panelde
  `yankiboran06@gmail.com` yazıyor ama Spotify tanımıyor; hesap **başka
  bir e-postaya** kayıtlı olabilir (Facebook/Apple girişi). Kapasite
  müsait (2/5). Çözülene dek Yankı'nın playlist + canlı takibi ölü.
  ```
- [ ] **Auth "leaked password protection"** — yalnız Supabase dashboard'dan
  ```
  açılır.
  ```
- [ ] ⏸ **SMTP → Resend** — Efendim bekletiyor (Gmail SMTP geçici iş görüyor).
  ```
  SMTP gelince KVKK export'u maile bağla + otomatik ZIP.
  ```
- [ ] `rosso-admin` **dağıtım dalı kanıtlanmadı** — ayrı Vercel projesi,
  ```
  son 4 dağıtımı SKIPPED (o commit'lerde `apps/admin` değişmemişti,
  normal). Bir sonraki `apps/admin` değişikliğinde dağıtımın gelip
  gelmediği kontrol edilmeli.
  ```

---



## 🧰 TEKNİK BORÇ (tetikleyici olay bekliyor, kendiliğinden dokunma)


| Madde                                                               | Tetik                                       |
| ------------------------------------------------------------------- | ------------------------------------------- |
| **Sosyal O7** — all-pairs O(n²) → bloklama + LSH + artımlı yenileme | Kullanıcı **> 300** (şu an 33)              |
| **Sosyal FAZ 13** — IDF / popülerlik indirimi (K4)                  | En yaygın IDF bandı **< %60** (şu an %98,1) |
| `rules.py::nostalgia` bug'lı (`top_year` ile aynı sorgu)            | `nostalgia` UI'ya çıkmadan önce             |
| ISRC Aşama C hasadı — 3.752 track'in `catalog_backfill_at` damgası  | Efendim damga temizliği onayı               |
| SBA-6 kaydedilen playlist'ler (owner filtresi)                      | Spotify Extended Access                     |
| Spotify Extended Access başvurusu                                   | İlk 10 gerçek kullanıcı                     |
| TimescaleDB geçişi                                                  | `play_events` 10M+ satır                    |
| CI/CD migration otomasyonu                                          | GitHub Actions billing                      |
| Railway çoklu replica                                               | Concurrent kullanıcı yükü                   |
| AcoustID entegrasyonu                                               | Entity resolution son çare                  |


---



## 📚 REFERANS DOSYALAR (otorite — bağlayıcı bilgi)


| Dosya                                           | İçerik                                 |
| ----------------------------------------------- | -------------------------------------- |
| `docs/design/rosso-design-system.md`            | Rosso özgü token, Bento, motion        |
| `docs/design/katmanlar/mobil-design.md`         | Mobil tasarım anayasası (V3)           |
| `docs/design/katmanlar/recap-journey-design.md` | Recap & Journey tasarım otoritesi      |
| `docs/vision/kuzey-yildizi.md`                  | Kuzey yıldızı, felsefe süzgeci         |
| `docs/vision/uygulamali-vizyon.md`              | UI/copy/motion uygulamalı vizyon       |
| `docs/vision/gerilimler.md`                     | Vizyon ↔ ürün boşlukları               |
| `docs/vision/recap-journey-ilkeleri.md`         | Recap & Journey ürün ilkeleri          |
| `docs/reference/teknik-mimari-referansi.md`     | Stack, mimari, API yüzeyi, veri modeli |
| `docs/reference/sosyal-platform-kararlari.md`   | Sosyal platform mimari kararları       |
| `docs/reference/export-zip-sistemi.md`          | Worker mimarisi, 3 ZIP tipi, pipeline  |


> **Tamamlanmış fazların özeti** bu dosyada tutulmaz →
> `[archive/planlar/rosso-tamamlanan-fazlar-ozeti.md](../../archive/planlar/rosso-tamamlanan-fazlar-ozeti.md)`.

