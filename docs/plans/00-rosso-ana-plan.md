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



### 🎬 FAZ FRONTEND-PREMIUM — 5 katman denetimi, sıralı uygulama (2026-08-12)

> Kaynak: [`docs/plans/2026-08-12-frontend-premium-denetimi-design.md`](2026-08-12-frontend-premium-denetimi-design.md)
> — mobil app + Journey/Recap/Dashboard/Marketing'in kendi `design.md`
> anayasalarına karşı kod denetimi, Efendim onaylı. Her katmanın
> `design.md`'si kod > design.md > `rosso-kimligi/` sırasıyla otorite —
> bir madde uygulanırken ilgili design.md paragrafı da okunur.
> **Sıra: en az efor → en çok efor** (spec §7.2). Madde biterken burada
> işaretlenip silinir, kaynak spec'te de ✅ işaretlenir.

**Düşük efor (1-8):**

- [x] 1) **Mobil:** 5 ekranda (`SettingsScreen`, `DataScreen`,
  ```
  `AutomationsScreen`, `HistoryScreen`, `JourneyYearsScreen`)
  `atmosphere={false}` kaldırıldı — atmosfer artık `Screen` varsayılanına
  döndü (8 çağrı noktası, error/loading/empty/normal state'lerin hepsi).
  Spec §1.2.

  ⚠ Başlık fontu kısmı UYGULANMADI: bu 5 ekranın sayfa başlıkları kendi
  dosyalarında değil, React Navigation native stack header'ında tanımlı
  (`options={{ title: 'Ayarlar' }}` — `HomeNavigator.tsx`). Native header
  `Text` component'inin `variant` sistemine tabi değil; Bebas Neue'ye
  geçirmek `headerTitleStyle` ile stack-genelinde ayrı bir iş, kapsam
  büyütür. Efendim kararı (2026-08-12): bu turda atlandı, ayrı madde:
  ```
- [ ] 1b) **Mobil:** Native stack header font'u — 5 ekranın (ve
  ```
  tutarlılık için muhtemelen ilgili stack'lerin geri kalanının)
  `headerTitleStyle`'ı Bebas Neue'ye çevrilir. Ayrı, küçük bir tur.
  ```
- [x] 2) **Marketing:** `.featureGrid` (`marketing.module.css:1474`) ve
  ```
  `.steps` (`:1948` medya sorgusu) — sütun sayısı `repeat(3,1fr)` kaldı
  (içerik 6 eşit-önemli özellik / 3 sıralı adım, boyut hiyerarşisi yapay
  olurdu) ama orta kart/adım `nth-child(2)` ile dikeyde zig-zag kayar
  (`margin-top: var(--space-8)`), saf simetri kırılır. `align-items:
  stretch → start` değişti. Spec §5.4.
  ```
- [x] 3) **Marketing:** `marketing.module.css:108-128` navbar
  ```
  glassmorphism tam kanonik CSS'e çekildi — `blur(24px) saturate(1.4)`,
  `background: color-mix(in srgb, var(--color-bg-elevated) 72%,
  transparent)`, `border: 1px solid rgba(255,255,255,0.07)`,
  `box-shadow: inset 0 1px 0 rgba(255,255,255,0.06)` — Efendim onayıyla
  `--color-bg-elevated` dahil birebir uygulandı (Marketing'in kendi
  `--color-bg-sunken` tonu değil). Radius/padding/positioning Marketing'e
  özel kaldı. Efendim kararı 2026-08-12. Spec §5.3.
  ```
- [x] 4) **Recap:** `globals.css:297` `html:has(body.recap-deck-open)`
  ```
  kuralı `html:has(body.recap-stage-open)`'a güncellendi — gerçek bileşen
  (`recap-stage.tsx`) `recap-stage-open` sınıfını kullanıyordu, kural ölü
  adı hedeflediği için `html` kilidi hiç çalışmıyordu (body'deki kilit
  `recap-stage.module.css:40`'ta ayrıca zaten doğruydu). Spec §3.2.
  ```
- [x] 5) **Dashboard:** `dashboard.module.css`'teki kullanılmayan
  ```
  "Legacy" `.actionsGrid { repeat(3,1fr) }` bloğu silindi (TSX'te 0
  referans doğrulandı). Spec §4.2.
  ```
- [x] 6) **Dashboard:** `.actionCard`/`.lastPlayedCard` hardcoded
  ```
  `border-radius: 2px` → `--radius-lg` (gövde kartı), `.actionIcon` →
  `--radius-md` (küçük ikon kutusu). Spec §4.3.
  ```
- [x] 7) **Marketing:** `marketing-surfaces.css:103` (`.mkt-btn-primary`) +
  ```
  `marketing.module.css:1229` (`.navCta`/`.ctaPrimary`) hardcoded
  `border-radius: 6px` → `--radius-md` token'ına çevrildi. Spec §5.2.
  ```
- [x] 8) **Belge güncellemeleri** (kod dokunulmaz):
  ```
  `rosso-kimligi/rosso-design-system.md` §2.1-2.2'deki Amber
  referansları (2 yer: %10 dağılım paragrafı + "codebase kanonik
  accent'i" bloğu) kaldırılıp `dashboard-design.md` §3'e (Deep Violet)
  yönlendirme koyuldu — token bloğunun tamamı yeniden yazılmadı, "ilham
  kaynağı" uyarısı eklendi (spec §6.1) · `recap-journey-design.md` §3
  genre-palettes cümlesi güncellendi — kod hem Recap'te hem Journey'de
  bu modülü hiç import etmiyor, doğrulandı (spec §2.4) · aynı belgenin
  §1.5 katman tablosunda Marketing VE Dashboard satırları düzeltildi
  (ikisi de "Amber accent" diyordu — Marketing artık gümüş/rose/violet/
  wine, Dashboard Deep Violet) (spec §5.1).
  ```

**Orta efor (9-13):**

- [x] 9) **Mobil:** Tür DNA barı yeni `components/charts/genre-dna-bar.tsx`
  ```
  (`GenreDnaBar`) bileşenine taşındı — üst ışık çizgisi (tek yönlü, her
  yöne glow değil) + iç gölgeli/kenarlıklı track + `detail` prop
  verilirse dokunarak genişleme (LayoutAnimation, reduce-motion'a
  saygılı). `TasteScreen.tsx`'teki eski `genreTrack`/`genreFill`/
  `genreHead`/`genrePct` stilleri silindi. Kapsam kararı (Efendim):
  web'in tam kart-ızgara+accordion yapısı BİREBİR taşınmadı — mevcut
  satır-bazlı liste korunarak zenginleştirildi. type-check+lint temiz.
  Spec §1.3.
  ```
- [x] 10) **Recap:** `peak-day-card.module.css` `.glow` katmanı eklendi
  ```
  (manifesto/obsession ile aynı dil, TEK katman radial-gradient — design.md
  §3/§9 "kirli leke" yasağına uygun). Kart temasına uygun: tepeden gelen
  accent glow, imza bloğunun arkasında. `peak-day-card.tsx`'e `.glow` div'i
  eklendi, `.content`'e `position:relative;z-index:1` verildi. Spec §3.3.
  ```
- [x] 11) **Journey:** `.yearCover` (`journey-view.tsx`) `motion.div`'e
  ```
  çevrildi — `whileInView` + kanonik spring (`{stiffness:380, damping:34}`),
  `viewport={{once:true, margin:'-15% 0px'}}`, reduce-motion'da `duration:0`.
  `motion/react` importu eklendi (Journey'de daha önce hiç yoktu). Spec §2.2.
  ```
- [x] 12) **Journey:** `.cell` `journey-view.module.css:145-156` artık
  ```
  `--glass-fill`/`--glass-border` kullanıyor + hover state eklendi.
  ⚠ Kapsam genişledi: bu token'lar `rosso-design-system.md`'de kanonik
  tanımlıydı ama globals.css'te HİÇ YOKTU (yalnız belgede yazıyordu) —
  Efendim onayıyla önce `globals.css`'e (`--glow` tanımının hemen altına)
  eklendi, sonra Journey bağlandı. `cellDiscovery`/`cellVolume` eşit 3/3
  span'ı asimetrik 2/4'e çevrildi (Volume daha fazla veri taşıyor).
  Podyum/shift'teki "yükselen öğe" deseni bento hücrelerine YAYILMADI —
  kapsam dışı bırakıldı, ayrı gözlem gerektirir. Spec §2.3.
  ```
- [ ] 13) **Marketing:** Pricing (`pricing.module.css:26-63, 465+`)
  ```
  local `.eyebrow`/`.ctaBand*`/`.planCta` class'ları kaldırılıp
  `marketing-surfaces.css` primitiflerine geçirilir (blog'un yaptığı
  gibi). Spec §5.5.
  ```

**Yüksek efor (14-15):**

- [ ] 14) **Dashboard:** Görünür CTA'lar (`.ctaCTA`, `.recapCardCTA`,
  ```
  `.actionCard`, bento ok ikonları) kademeli olarak merkezi
  `button.module.css` component'ine taşınır; `playlist-library-toolbar.tsx`
  toggle'larına `layoutId` kayan gösterge eklenir. Spec §4.5.
  ```
- [x] 15) **Mobil:** Double-Bezel tekniği — `Card` ve `CinematicCard`'a
  ```
  opsiyonel `bezel` prop'u eklendi (dış kabuk: `bgSunken` zemin +
  hairline + `radius.xl` + `space[1]` padding; iç çekirdek: mevcut kart
  gövdesi, `radius.lg`, concentric eğriler). `PressableCard` prop'u
  ilettiği için basılma animasyonu korunuyor. Uygulandığı yerler:
  `SettingsScreen` (BentoTile + Bağlantılar kartı), `DataScreen`
  (platform bağlantıları + otomasyon geçiş kartı — uyarı şeridi HARİÇ,
  o bilinçli farklı amaçlı), `AutomationsScreen` (otomatik listeler +
  eşitleme kuralları kartı). Spec §1.6.
  ```

**Ayrıca (düşük öncelik, sırayla değil, fırsat oldukça):**

- [x] Mobil: `list.tsx:171-172` `StatusPill` hardcoded rgba →
  ```
  `tokens.ts`'e `warningSubtle`/`errorSubtle` eklendi, `list.tsx` ona
  geçti. Spec §1.5.
  ```
- [x] Mobil: `TrackDetailScreen`/`ArtistDetailScreen`'a `ArtworkAtmosphere`
  ```
  — kontrol edildi, ikisi de zaten `Screen artworkUrl={...}` kullanıyordu
  (spec taramasından sonra düzelmiş ya da tarama hatası). Ek iş
  gerekmedi. Spec §1.2.
  ```
- [x] Mobil: `HistoryScreen` ızgara hücrelerine hairline kenarlık +
  ```
  üstten hafif ışık — `coverBorder`/`coverBorderRound` stilleri eklendi
  (kapağın kendi radius'una uyan, `colors.border` hairline overlay).
  Spec §1.4.
  ```
- [ ] Dashboard: `.ctaCTA`/`recapQuickCard`/`insightCard` üst-çizgi accent
  ```
  kullanımı gözden geçirilir — ikisi nötr kenarlığa döner. Spec §4.4.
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

