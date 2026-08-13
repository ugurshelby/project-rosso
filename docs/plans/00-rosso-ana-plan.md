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

Bu da benim direkt eklediğim bir iş ve bu promptu unutmayalım diye ekliyorum:

"proil sayamızın mobil ve desktop görünümlerini ekran görüntüüs olarak incele. Bu veb taraı tabiki ama ilerde mobil uygulama için de bu sayanın tasarımı bu belirteceğim yenilik ve düzenlemelerden ilham alacaklar yani ana plana moibl app için iyileştirme adımı ekle ama veb için direkt uygulamaya başla. Bu yenilik ve düzenleme istekleri şuan en büyük otoritedir, diğer tüm otorite kural vs ikincil plandadır. temel problem şu:  Şu an bir “profil” değil, profilin içine gömülmüş bir analytics dashboard gibi duruyor. 1. Mobile UX ve Layout Stratejisi  Endless Stack Problemi: Desktop'taki Bento Grid yapısını mobilde doğrudan tek kolon halinde üst üste yığmak (vertical stacking), sayfayı aşırı uzun ve yorucu bir doomscrolling deneyimine dönüştürüyor.  Tab / Segmented Control Yapısı: Mobilde tüm widget'ları aynı anda listelemek yerine Segmented Control (Örn: Özet, Müzik, İstatistikler) veya mantıksal kategorilere ayıran bir tab yapısı kullanılmalı.  Horizontal Carousel (Snap Scroll): En Çok Dinlenen Sanatçılar ve En Çok Dinlenen Şarkılar gibi ikincil veriler dikey yer kaplamak yerine yatayda kaydırılabilir (horizontal scroll/snap-carousel) kartlara dönüştürülmeli.  Sticky Compact Header: Profil kartı mobilde ilk açılışta çok fazla viewport alanı kaplıyor. Kullanıcı aşağı scroll ettikçe profil fotoğrafı ve isminin küçülüp üstteki Navigation Bar'a entegre olduğu bir collapsing header efekti uygulanmalı.  2. Visual Hierarchy ve Information Architecture (Desktop)  Hero Anchor Eksikliği: Sol taraftaki profil kartı dikeyde çok baskın dururken, sağdaki Bento kartları benzer boyutta olduğu için gözün ilk odaklanacağı bir Visual Anchor (ana odak noktası) bulunmuyor.  Bento Grid Sizing: Kart boyutlarında değişkenlik artırılmalı. Önemli veriler (Öne Çıkanlar, Keşif Skoru veya Dinleme Yoğunluğu) 2x2 veya 2x1 grid alanları kapsayacak şekilde span edilmeli; ikincil metrikler ise daha küçük tile boyutlarına çekilmeli.  Whitespace ve Density: Kartlar arasındaki gap değeri ve kart içi padding oranları biraz sıkışık. Elemanlara nefes aldıracak whitespace eklenerek visual noise azaltılmalı.  3. Component Polish ve Micro-Interactions  Contrast ve Readability: Koyu mor arka plan üzerinde ikincil metinlerin (caption text) ve pasif ikonların kontrast oranı erişilebilirlik (WCAG standards) açısından sınırda. Metin renkleri ve arka plan arasında kontrast biraz artırılmalı.  Data Visualization: Dinleme Yoğunluğu grafiği ve Tür Haritası progres barları oldukça statik. Bu barlara daha dinamik bir hava katmak için gradient fills, hover anında beliren tooltips veya mikro line-chart kombinasyonları entegre edilebilir.  Touch Target Size: Mobilde kart köşelerindeki gizleme/sabitleme butonları ve etiketler (badges) parmak dokunuşu (touch target) için fazla küçük. Minimum 44x44px tıklama alanı standardı gözetilmeli. Desktop = editorial Bento profile Mobile = curated profile with tabs İki platformda da aynı içerik hiyerarşisi, farklı sunum. Desktop ve mobile için iki ayrı page yazmazdım.  Aynı veri/component sistemi:  Desktop → Bento composition Mobile  → Tab composition  şeklinde responsive olarak farklı layout strategy kullanır. ve tabi diğer cihaz tipleri ve responsive olması adına çeşitli ekran boyutları da düşünülmeli." bu bir prompt, ana plana dahil bir iştir silinmemeli. 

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



### 🎬 FAZ FRONTEND-PREMIUM — 15/15 ana madde bitti, 2 küçük madde kaldı

> Kaynak: `[docs/plans/2026-08-12-frontend-premium-denetimi-design.md](2026-08-12-frontend-premium-denetimi-design.md)`
> (tüm 15 madde ✅ işaretli) — mobil app + Journey/Recap/Dashboard/Marketing
> denetimi + uygulaması tamamlandı (`logs/2026-08-12.md`, `logs/2026-08-13.md`).
> Kalan 2 madde düşük öncelik, ayrı küçük turlar:

- [ ] 1b) **Mobil:** Native stack header font'u — 5 ekranın (Ayarlar/
  ```
  Veri&Bağlantılar/Otomasyonlar/Geçmiş/Journey listesi, ve tutarlılık için
  muhtemelen ilgili stack'lerin geri kalanının) `headerTitleStyle`'ı Bebas
  Neue'ye çevrilir. React Navigation native header `Text` component'inin
  `variant` sistemine tabi değil, ayrı bir iş.
  ```
- [ ] Dashboard: `.ctaCTA`/`recapQuickCard`/`insightCard` üst-çizgi accent
  ```
  kullanımı gözden geçirilir — ikisi nötr kenarlığa döner (spec §4.4).
  ```

**Kabul:** Her madde bittiğinde ilgili katmanın `design.md`'sindeki denetim
listesine karşı doğrulanır (`rosso-frontend` müfettişi); büyük iş sonunda
`build`+`test`+`lint`+`type-check` (project rules §1).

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

