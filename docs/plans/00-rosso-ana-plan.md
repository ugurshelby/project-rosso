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

### 🔵 FAZ DASHBOARD-REDESIGN (2. tur) — kod bitti, Efendim görsel onayı kaldı

> Efendim kararı (2026-08-13, aynı sayfaya ikinci ekran görüntüsü turu):
> ilk FAZ DASHBOARD-REDESIGN (3-kolon grid + glassmorphism, `082b283`) zaten
> canlıydı; bu ek düzenleme talimatıydı. Uygulandı ve doğrulandı
> (`logs/2026-08-13.md`): `dashboard.module.css`, `insights-row.tsx`,
> `dashboard-atmosphere.css`, `recent-played-section.tsx` (yeni),
> `recap.module.css` (paylaşılan `.heroDisplay`).
>
> **Yapıldı:** 12-kolon `repeat(12,1fr)` gerçek ızgara (hero/mid/aside
> `span 4/5/3`) + `align-items:stretch` (satır hizası) · Dinleme Dağılımı
> dead-space düzeltmesi (`data-single` — tek platformlu kullanıcıda kart tam
> genişliğe açılır, `%91`'i etkiliyordu) · arka plan katmanlaşması
> güçlendirildi (konum sol-üst mor/sağ-alt indigo'ya çevrildi, opaklık/boyut
> artırıldı — gerçek `blur(140px)` yerine performanslı radial-gradient
> tekniği korundu) · glassmorphism kart blur 14→20px · Dynamic Album Art
> Accent (yeni `RecentPlayedSection` client component, `useCoverPalette`
> hook'uyla — server component'te client-only hook kullanılamayacağı için
> ayrıştırıldı, cursor-glow RSC hatasından ders) · eyebrow/sectionLabel
> kontrastı secondary'e yükseltildi · **Efendim onayıyla** TASTE+70 SAAT
> hero değerleri accent aldı (design.md §3.1 "sayılara accent verilmez"
> kuralına bilinçli istisna eklendi, belge de güncellendi — `.heroDisplay`
> `/dashboard` VE `/recap`de paylaşıldığı için ikisinde de değişti).
>
> build+test(552/552)+type-check+lint temiz.

- [ ] Efendim görsel onayı — 12-kolon Bento, arka plan/glass derinliği,
      "70 SAAT" + TASTE'in yeni mor tonu gerçek cihazda gözden geçirilir.

---



### 🔴 Railway token'ları GEÇERSİZ — Efendim'in panel işi

> 2026-08-13 ölçümü: `.env.local`'deki **her iki** Railway token'ı da
> (`RAILWAY_TOKEN`, `RAILWAY_ADMIN_TOKEN`) GraphQL API'ye karşı
> `Not Authorized` dönüyor; Railway MCP de `Unauthorized`. Hafızadaki
> *"token hazır"* kaydı artık geçerli değil.

ADMIN-GÖRÜNÜRLÜK v3'ün omurgası bu yüzden `pipeline_runs` üzerine kuruldu
ve **çalışıyor** — Railway katmanı ek bir sinyal olarak sonradan takılır.

- [ ] Efendim: Railway'de yeni token üretip `.env.local`'e yazması
      (v3'e deploy state / crash / son log satırı eklenebilmesi için).

---



## 🟡 P1 — KARAR VERİLDİ, KOD BEKLİYOR



### 🔴 FAZ KIMLIK-V2 — kod BİTTİ, Efendim'in panel kurulumu kaldı

> 2026-08-13'te web + mobil tamamen uygulandı, test edildi, canlıda.
> **Sağlayıcılar Supabase panelinde açılmadığı için kapalı** —
> bayrak `true` olmadan düğmeler görünmüyor (bilinçli: sağlayıcı hazır
> değilken düğme göstermek kullanıcıyı hata sayfasına düşürür).
>
> Uygulananlar: sağlayıcı envanteri (`src/lib/auth/providers.ts`) ·
> `/api/auth/oauth/[provider]` (beyaz liste + açık yönlendirme koruması
> + rate-limit) · login/register düğmeleri · hata kodu sözlüğü ·
> mobil `deep-link.ts` (§14'ün üç şartı) + `signInWithProvider` +
> deep-link dinleyicisi. Test: web 21 · mobil 14.
>
> **Spotify bilinçli olarak giriş sağlayıcısı DEĞİL** — 9 scope'u giriş
> ekranında istemek + aynı token'ı `auth.identities` ve
> `platform_connections`'ta ayrı ayrı yönetmek anlamına gelirdi.
> Bağlantı akışı (`/api/spotify/connect`) hiç değişmedi. Bu karar
> planın "Spotify kenar durumu / e-posta gelmeyebilir" maddesini de
> gereksiz kıldı.

- [ ] 🔴 **Efendim:** Google Cloud OAuth client + Apple Services ID/`.p8`
      + Supabase provider'larını aç + redirect URL'lere
      `rosso://auth-callback` ekle + iki bayrağı `true` yap.
      **Adım adım kılavuz:** `[docs/reference/kimlik-v2-kurulum.md](../reference/kimlik-v2-kurulum.md)`

---



## 🔵 P2 — TASARIM AŞAMASINDA



### FAZ GÜVENLİK — iki tur bitti, üçüncüsü tetiğe bağlı

> **1. tur (2026-08-13 sabah):** CSP nonce web+admin
> (`docs/decisions/csp-nonce-kok-neden-ve-cozum.md`) · admin login
> brute-force koruması · admin bundle-secrets nöbetçisi · yüzey taraması.
>
> **2. tur (2026-08-13 gece):** `platform_connections` token kolonları
> istemciden kapatıldı (migration 0275+0276, canlıda `permission denied`
> ile doğrulandı) · `anon` gereksiz SELECT'i kaldırıldı ·
> `authenticated`'ın `TRUNCATE` yetkisi alındı (RLS'i bypass ediyordu) ·
> token okuyan tek dosya service client'a taşındı.
>
> ⚠ Ölçüm iki hipotezi çürüttü: token'lar **zaten AES-256-GCM şifreli**
> (düz metin sanılmıştı) ve admin'in **zaten** güvenlik başlıkları +
> PIN rate-limit'i vardı.

- [ ] Reverse-engineering + kırılganlık testi — backend + dış servisler
      (SMTP, KVKK) oturduktan sonra üçüncü tur.

### Ertelenenler (yeni bağımlılık/onay bekliyor)

- **9:16 Recap export/paylaşım** — yeni npm bağımlılığı; "çok yakında" toast korur
- **ISRC Katman 2 kalanı** — Deezer'da olmayan ~%63'e Spotify tekil uç + `/track/isrc:`

---



## ⚙ MANUEL / EFENDİM'E BAĞLI İŞLER

> Bunlar kod değil; Efendim'in panelden/hesaptan yapması gereken işler.

- [ ] 🔴 **KİMLİK-V2 sağlayıcı kurulumu** — kod bitti, yalnız panel işi
  ```
  kaldı: Google Cloud OAuth client · Apple Services ID + .p8 key ·
  Supabase'de provider'ları aç · redirect URL'lere
  `rosso://auth-callback` ekle · en son iki bayrağı `true` yap.
  Adım adım: docs/reference/kimlik-v2-kurulum.md
  ```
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

