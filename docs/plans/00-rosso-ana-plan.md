# Rosso — Ana Üretim Planı (Açık İşler)

> **Amaç:** Rosso'da **yalnızca yapılacak işleri** izleyen tek çatı dosyası.
> Bir iş bitince maddesi buradan **SİLİNİR** — bitmiş kayıt `archive/planlar/`'a
> gider (Belge Yaşam Döngüsü — `docs/README.md`). Bu dosya bir durum defteri değil;
> **açık işlerin listesidir.** "✅ uygulandı" satırı burada yaşamaz.
>
> **Ana dal:** `master` — Efendim kararı (2026-08-08): tek dal, tek deploy,
> tek gerçek. `feature/phase-5` 736 commit ile master'a birleştirildi
> (`93f0771`); master 22 Haziran'dan beri güncellenmemişti.
>
> ✅ **Vercel geçişi TAMAM** (ölçüldü): Branch Tracking → `master`; üretim
> dağıtımı `githubCommitRef: master` · `sha 364366e` · `target: production` ·
> `alias: project-rosso.vercel.app`. Artık her `master` push'u üretime çıkar.
>
> ✅ **Railway geçişi TAMAM** — Efendim 19 servisi `master`'a çevirdi (ölçüldü:
> `e6486eb` üç servise de ulaştı). `rosso-admin` ayrı proje, Efendim onu da
> çevirecek.
>
> 🔴 **KURAL: bundan sonra TÜM push'lar `master`'a.** `feature/phase-5`
> Efendim'in kararıyla **duruyor** ama artık oraya push edilmez — edilirse
> üretime çıkmaz, preview'a düşer (sessiz kayıp).
>
> **Son temizlik:** 2026-08-08 — dosya kendi kuralına göre budandı (553 → ~230
> satır). Silinen her şey ya tamamlanmıştı ya konusuzdu; gerekçeleri
> `logs/` ve `archive/planlar/` tutuyor. **§6.1: buradaki bir maddeye
> güvenmeden önce koda/canlıya karşı yeniden ölç.**

> **Kuzey Yıldızı:** *"Spotify sana ne dinlediğini gösterir. Rosso ise bunu
> dinleyen insanı anlatır."* İmza: Journey. Yeni özellik varsayılan **hayır** —
> önce felsefe süzgeci. Tam metin: [`../vision/kuzey-yildizi.md`](../vision/kuzey-yildizi.md).

---

## 🔴 P0 — ŞU AN AÇIK

### 🔴 FAZ DASHBOARD-PERFORMANS — 10 rotanın 10'u LCP eşiği üstünde (YENİ)

**İlk kez ölçüldü** (2026-08-08, 390px · 4x CPU + Slow 4G · canlı üretim):

| Rota | LCP | Rota | LCP |
|---|---:|---|---:|
| /settings | 3.260 ms | /taste | 4.076 ms |
| /social | 3.372 ms | /data | 4.656 ms |
| /dashboard | 3.476 ms | /recap | 5.012 ms |
| /playlists | 5.588 ms | /gecmis | 6.932 ms |
| /profile | 7.156 ms | **/journey** | **7.260 ms** |

Eşik **2.500 ms** — hiçbiri geçmiyor. Landing'in aksine bu rotalar veri çekiyor;
kök neden ayrı ölçülmeli (paket mimarisi · sayfalama · görsel yükleme sırası).

- [x] **Kök neden ölçümü — KISMEN YAPILDI (2026-08-10)** →
      [`decisions/p0-lcp-kok-neden-olcumu.md`](../decisions/p0-lcp-kok-neden-olcumu.md)

      🔴 **Sunucu ELENDİ.** Landing TTFB 5 turda ölçüldü: ilk istek
      **1.758 ms** ama bu *soğuk başlangıç*; sıcak turlar **219–372 ms**.
      LCP bütçesinin (2.500 ms) yalnız **%15'i**. Tek turluk ölçüm alınsaydı
      yanlış kök nedene koşulurdu.

      Kalan aday: **cihaz CPU'su** (JS parse + hydration) — Lighthouse'un
      4x CPU kısıtlaması bunu büyütüyor. Yani bundle küçültmek hâlâ doğru
      yol ama sebebi "indirme" değil **"ayrıştırma"**.

      Bundle envanteri: 62 chunk / 3,2 MB · `recharts` zaten lazy ·
      `styled-components` üretim bundle'ında **0 eşleşme**.

      🔵 **Yan bulgu → ✅ ÇÖZÜLDÜ (2026-08-10, Efendim onayladı):**
      `src/components/design/` altındaki **20 ölü bileşen** +
      `styled-components` silindi (3.508 satır, 9 npm paketi).
      ⚠ "22'nin 20'si ölü" varsayımı silmeden önce ölçüldü ve **kısmen
      yanlış** çıktı: barrel hiç import edilmiyordu ama `ErrorCard`
      (giriş sayfası) ve `AcceptCookies` (çerez bandı) **canlıydı** —
      toptan silinseydi ikisi de kırılırdı. LCP'ye etkisi beklendiği
      gibi **sıfır**.

- [x] ✅ **KİMLİKLİ ÖLÇÜM GELDİ (2026-08-10, Efendim koştu)** →
      `lighthouse/10-08-2026/` (dashboard · recap2025 · social · taste)

      Koşul: mobil form factor · 4x CPU · ~1.6 Mbps. **Oturum açık.**

      | Rota | Skor | FCP | **LCP** | TBT |
      |---|---:|---:|---:|---:|
      | /dashboard | 48 | 1,2 s | **7,4 s** | 1.300 ms |
      | /taste | 55 | 1,3 s | **4,2 s** | 1.620 ms |
      | /social | 63 | 1,3 s | **5,0 s** | 770 ms |
      | /recap/2025 | 60 | 1,4 s | **4,7 s** | 1.060 ms |

      🔴 **FCP mükemmel (1,2–1,4 s), LCP felaket (4,2–7,4 s).** Aradaki
      fark sunucudan veya indirmeden DEĞİL: `lcp-breakdown` TTFB'yi
      **74–84 ms** ölçtü. Gecenin "sunucu elendi" bulgusu kimlikli
      ölçümde de doğrulandı.

      🔴 **KÖK NEDEN İKİ SAYFADA TAMAMEN FARKLI ÇIKTI** — tek çare
      uygulansaydı biri düzelmezdi:

      **(a) `/taste` → görsel keşfi geç.** LCP elemanı vibe kartı
      görseli. `resourceLoadDelay` **3.331 ms**, indirme yalnız
      **84 ms** (18 KB). Yani dosya küçük ve hızlı — tarayıcı onu
      *geç öğreniyor*. Kanıt: istek 3.406 ms'de başlıyor.
      → `src/components/vibe-cards/vibe-card-art.tsx` içinde `priority`
        **yok**. LCP elemanına `priority` verilmeli (ya da `preload`).

      **(b) `/dashboard` → ana thread tıkalı.** LCP elemanı
      `<h1>Günaydın, …</h1>` — sunucuda basılıyor, HTML'de zaten var.
      `elementRenderDelay` **2.165 ms**: boyanamıyor çünkü ana thread
      meşgul. Ana thread toplam **10,1 s**; Script Evaluation **3.196 ms**,
      Style & Layout **1.466 ms**, Rendering **1.332 ms**.
      → Çare görsel değil **hydration yükü**: client bileşen sayısını
        azalt / ertele.

      ⚠ **Bundle büyüklüğü suçlu DEĞİL — ölçüldü.** Dashboard'da toplam
      JS **286 KB / 15 dosya**. 286 KB'ın 3,2 sn *çalışması* anormal;
      sorun indirme değil **çalıştırma**. "Bundle küçült" refleksi tek
      başına bu tabloyu açıklamıyor.

      ⚠ **Ölçüm kirliliği:** raporlarda `reader_mode.js` (37 KB,
      %97'si kullanılmıyor) görünüyor — bu **bizim kodumuz değil, bir
      Chrome eklentisi**. Sonraki turlar **gizli pencerede / eklentisiz
      profille** koşulmalı, yoksa "kullanılmayan JS" tablosu yanıltır.

- [x] **P0.1 — `/taste`: LCP görseline `priority`** (2026-08-10)

      ⚠ Plandaki "recap kapanış kartı" varsayımı **yanlış çıktı**:
      `placard-card.tsx` `VibeCardArt`'ı hiç kullanmıyor (arandı, sıfır
      eşleşme). Gerçek iki çağrı da `/taste` içinde ve **aynı görsel**.

      🔴 Daha önemlisi: LCP elemanı kartın net kopyası değil, sahnenin
      **arka plan dekoru** `img.plateArt` (raporda düğüm bazında sabit:
      378×755 px, `loading="lazy"`). "Dekor" olması onu kurtarmıyor —
      tarayıcı en büyük pikseli sayar. `priority` yalnız oraya verildi.
      `sizes` de düzeltildi: tek değer iki kabı da yanlış tarifliyordu.

- [x] **P0.2 — `/dashboard`: hydration yükünü düşür** (2026-08-10)

      Ölçüm önce yapıldı: `/dashboard`'da `motion/react`'i bundle'a sokan
      **yalnız iki bileşen** var (`ListeningsContent` · `PeriodSelector`).
      Fold üstündeki hiçbir şey motion kullanmıyor — shell · Sidebar ·
      BottomNav · Toast · StatBar · FreshnessBar · CoverArt hepsi tarandı.

      Fold 823 px (Lighthouse viewport 412×823). Düğüm konumları:
      `<h1>` **102 px** · Son Dinlenenler 603–866 px · Dinlemelerim
      satırları **1.903 px**. İki bileşen `next/dynamic` + `ssr:true` ile
      ertelendi; fold üstü hiçbir şeye dokunulmadı.

      ⚠ `StatBar` **kasten ertelenmedi**: `<h1>`'in hemen altında, fold
      üstünde ve ağır bağımlılığı yok (yalnız React hook'ları) —
      ertelemek görünürü geciktirir, üstelik LCP'nin dibinde kayma riski.
- [ ] **P0.3 — TBT 770–1.620 ms** (eşik 200 ms). Dördü de sınıfta kaldı;
      (b) düzelirse bu da düşer, ayrıca ölçülecek.
- [ ] ⏸ Kalan rotalar (`/journey` · `/profile` · `/gecmis`) hâlâ
      kimlikli ölçüm bekliyor — 8 Ağu turunda en kötü üçüydüler.
- [ ] **Landing de bu fazda** — 6.116 ms (marketing M2-M7'de 6.508'den indi
      ama hedef tutmadı; kalan darboğaz **JS bundle 357 KB / 19 dosya**,
      CSS yalnız 43 KB → sorun sayfada değil **uygulama kabuğunda**)
- [ ] **Kabul:** 4x CPU + Slow 4G'de LCP < 2.500 ms (3 tur, medyan)

⚠ **Landing de aynı sınıfa girdi** (2026-08-09): marketing M2-M7'de font
preload ve görsel yükleme düzeltildi, LCP 6.508 → 6.116 ms **ama hedef
tutmadı**. Ölçülen kalan darboğaz: **JS bundle 357 KB / 19 dosya** (CSS
yalnız 43 KB). Yani sorun sayfa tasarımında değil, **uygulama kabuğunda** —
bu faz landing'i de kapsamalı.

### 🎨 FAZ RECAP-V2 — 13 ekranın yeniden tasarımı (YENİ, 2026-08-10)

**Efendim'in kararı:** recap ekranları **Cursor'a tek tek** tasarlatılacak;
ajan prompt kitini hazırlar, Efendim ekran ekran ilerletir ve arada
kendisi kontrol eder.

📄 Prompt kiti: [`recap-yeniden-tasarim-cursor-prompt.md`](recap-yeniden-tasarim-cursor-prompt.md)
📸 Ölçüm kaynağı: `lighthouse/app-gorsel-denetim/2026-08-10/`
(24 web PNG — 8 kart × 3 kırılım — + 12 APK ekran görüntüsü)

Bu bir **sunum katmanı** işi: veri kaynakları, sorgular ve hesaplama
mantığı değişmez. Tek istisna 11. ekran (kaldırılıp yerine yenisi gelir).

**Ekran görüntülerinden doğrulanan kırıklar** (Efendim'in tarifi + ajan
ölçümü):

| Ekran | Kart dosyası | Doğrulanan kırık |
|---|---|---|
| 2 | `manifesto-card` | mobilde hero rakam **iki yandan kesiliyor**; 3 tam cümle var |
| 4 | `top-tracks-card` | kapak blur/karartma dozu fazla, kapaklar tanınmıyor |
| 5 | `discovery-card` | sola hizalı, iki örnek görsel asimetrik ve **etiketsiz** |
| 6 | `streak-card` | web iyi, **mobil** sinematik hissi kaybetmiş |
| 7 | `peak-day-card` | sola hizalı, 3 şarkının sıralama olduğu anlaşılmıyor |
| 8 | `soundscape-card` | 🔴 **24 saatin tamamı yok** (eksen 00–18), üstte ölü alan |
| 9 | `mood-card` | progress bar istenmiyor; alt yarı tamamen boş |
| 10 | `obsession-card` | 🔴 **kapak görseli hiç kullanılmamış**, sağ yarı boş |
| 11 | `top-albums-card` | **kaldırılacak** — top-5 şarkıyla değer çakışması |
| 12 | `year-matrix-card` | "24.162" **satır ortasından kırılıyor**, ortada ölü alan |
| 13 | `placard-card` | kullanıcı adı gereksiz; Vibe Card tanınmayacak kadar blurlu |

⚠ **8. ekranda bayat yorum yakalandı:** `soundscape-card.tsx` başındaki
blokta *"Klasik saat kadranı/bar grafik REDDEDİLİR"* yazıyor ama ekranda
bar grafik var. Kod ile yorum çelişiyor → yorum gerçeğe uydurulacak.
(§2 "ölçüme güven, kaynağa değil".)

- [ ] Ekran 2 · 3 · 4 · 5 · 6 · 7 (Efendim tetikler, Cursor uygular)
- [ ] Ekran 8 — en ağır iş, görselleştirme sıfırdan
- [ ] Ekran 9 · 10 · 12 · 13
- [ ] Ekran 11 — önce **fikir sunumu**, Efendim seçer, sonra uygulama
- [ ] Akış sayaçları dinamik (`x / 13` hardcoded kalmayacak)
- [ ] **Kabul:** 12 ekran × 3 kırılım × 2 yüzey, taşma yok · açıklama
      cümlesi yok · 3↔4 ve 2↔12 kardeş

### 🧬 FAZ EŞLEŞME-V2 — motor sadeleştirme + öneri paketi (YENİ, 2026-08-10)

📄 [`eslesme-oneri-motoru-sadelestirme-plani.md`](eslesme-oneri-motoru-sadelestirme-plani.md)
📄 Anatomi ölçümü: [`decisions/eslesme-motoru-anatomisi-2026-08-10.md`](../decisions/eslesme-motoru-anatomisi-2026-08-10.md)

**Efendim'in kararı:** karmaşıklığı azalt, iki yüzeyi tek gece paketinde
üret, skoru tek ve anlaşılır yap. Öneriler de cron ile paket olsun —
**yeni Railway servisi AÇMADAN**, mevcut `match_batch` döngüsüne bağlı.

Kaldırılanlar: "şu an/değişmeyenler" ayrımı · güven çarpanı · üç kulvar
kotası · soğutma cezası · pas cezası · Spotify çıkarımları · "istek
gönderilmiş" filtresi. Kalanlar: ham ortak şarkı+sanatçı sayısı · tür
benzerliği · üç parametreli davranış (shuffle · saat · keşif).

**Ölçüm bulguları** (561 çift, canlı):
- ✅ Ham sayı doğru seçim: gerçek kullanıcılar 911/436/240, test <24
- ✅ "Sistem kendi güven çarpanını yaratır" doğrulandı — oransal
  normalizasyon **tersine bozuyor** (4 şarkılık profiller tepeye çıkıyor)
- ⚠ Ham skor ↔ küçük kütüphane korelasyonu **0,989**: küçük kütüphaneli
  kullanıcı hiç üst sıraya çıkamaz (Efendim'in kararıyla uyumlu, ama bilinçli)
- 🔴 Keşif formülü **zaten uygulanmış** (`exploration_rate` ile korelasyon
  1,000) — yeni tablo GEREKMİYOR, üç veri de `user_taste_profile`'da 33/33
- 🔴 Sosyal çevre **bugün boş**: 2. derece 0, 3. derece 0
- 🔴 Plansız bulgu: slot eskitme hiç çalışmamış (2.466 active / 0 expired)

- [ ] FAZ 1 ölçüm dondurma → FAZ 2 skor fonksiyonu (izole) →
      FAZ 3 kalibrasyon (`_affinity_pct_v2`, eskiye dokunmadan) →
      FAZ 4 parti sadeleştirme → FAZ 5 slot yaşam döngüsü →
      FAZ 6 öneri paketi → FAZ 7 red+onay → FAZ 8 okuma yüzeyleri →
      FAZ 9 temizlik
✅ **Dört karar da verildi (2026-08-10) — açık karar YOK, uygulanabilir:**
ham sayıda kalınacak (taban/kademe yok) · ağırlık `0.60/0.25/0.15` ·
sosyal derece `1.0`/`0.6` · `expired` **30 gün** sonra silinir.
⚠ Dördü de `algo_params`'ta tutulacak, koda gömülmeyecek.

🔵 **İlişkili ayrı iş:** test profillerinin gerçekçileştirilmesi
(organik kataloğa ek olarak sistemde olmayan şarkıların bulunması).
Bu plana dahil DEĞİL ama yapıldığında **FAZ 3 kalibrasyonu yeniden
ölçülmeli** — bugünkü havuzun %94'ü test profili.

### ⏸ CSP nonce — Efendim'in kararı bekliyor

`next.config.ts:11` → nonce **2026-07-08'de denenmiş**, Next 16'nın hydration
script'lerine uygulanamamış, **tüm client bileşenler donmuş**. Next 16.2.9'da
altyapı var (`get-script-nonce-from-header.js`) ama nonce **istek başına**
üretilmeli → statik başlık middleware'e taşınmalı = mimari değişiklik.
Yanlış giderse production beyaz ekran.

- [ ] Efendim kararı: ayrı faz olarak, tam doğrulamayla yapılsın mı?

> **Marketing sinematik yüzey TAMAMLANDI** (M0–M7, 2026-08-09) → arşiv:
> [`marketing-sinematik-yuzey-plani-TAMAMLANDI-2026-08-09.md`](../archive/planlar/marketing-sinematik-yuzey-plani-TAMAMLANDI-2026-08-09.md)
> · sonuç raporu `../rosso-audit/marketing-sinematik-sonuc-2026-08-09.md`.
> Denetim matrisi **30/30 hücre temiz** · hardcoded hex **0**.
>
> ⚠ Kalıcı ders: plandaki **10 iddiadan 6'sı bayat çıktı** — 140 "taşma"nın
> hepsi `overflow:hidden` ile kapsanmıştı. `faz0-audit-fast.mjs` ebeveyn
> overflow'unu saymadığı için **sahte kritik üretiyor**. M4·M5·M6'da hiç kod
> değişmedi: ölçüm sorunları çürüttü.

> **Denetim turu tamamlandı** (D1+D2) → arşiv:
> [`denetim-duzeltme-plani-TAMAMLANDI-2026-08-08.md`](../archive/planlar/denetim-duzeltme-plani-TAMAMLANDI-2026-08-08.md)
> · raporlar `../rosso-audit/`. Kazanım: `role="img"` 116→0 · dokunma ihlali
> 20→0 · çerez kontrastı 4.15→13.46 · mobil `accentFg` 4.35→4.56 ·
> `/social` sekmesi artık 320px'de bile taşmıyor.
>
> ⚠ Kalıcı ders: **ham veriyi okumadan rapora güvenme** — Cursor'un 3 kritik
> iddiasının 3'ü de yanlış sınıflandırılmıştı, gerçek kritik ham veride duruyordu.

### 🎨 RENK KAYMASI — Efendim'in görsel kararı bekliyor (YENİ, 2026-08-10)

Cursor `globals.css`'i **HEX → OKLCH**'ye çevirdi, *"görsel parity
korunur"* dedi. **Ölçüldü: iddia YANLIŞ.**

| Token | Eski HEX | OKLCH çıktısı | Fark (R,G,B) |
|---|---|---|---|
| `--accent` | `#7C5CFF` | `#625CFF` | **[-26, 0, 0]** |
| `--accent-hover` | `#9D84FF` | `#787FFF` | **[-37, -5, 0]** |

Ters doğrulama: `#7C5CFF`'in gerçek OKLCH'si **`oklch(59.9% 0.230
286.2)`**, Cursor **`277.5`** yazmış → **hue 8,7° kaymış** (hover 12,9°).
Marka moru maviye kayıyor; Deep Violet tek-palet anayasasına aykırı.

🔴 `npm run audit:colors` bunu **yakalamıyor** — betik yalnız hardcoded
hex arıyor, OKLCH dönüşümünün doğruluğunu kontrol etmiyor. Yeşil rapor
kanıt değil (§2).
🔴 **Web ile mobil ayrıştı:** `globals.css` OKLCH, `apps/mobile/.../
tokens.ts` HEX'te kaldı. `renk-paleti.md` de hâlâ `#7C5CFF` diyor.

- [ ] **Karar Efendim'de:** OKLCH değerleri gerçek hue'ya (286.2 /
      290.4) düzeltilsin mi, yoksa HEX'e geri mi dönülsün?
      ⚠ Ajan renk kararı veremez — göz onayı şart.
- [ ] Karar ne olursa olsun **üç yüzey hizalanmalı**: `globals.css` ·
      `apps/mobile/theme/tokens.ts` · `renk-paleti.md`
- [ ] `audit:colors` betiği OKLCH↔HEX parity kontrolü de yapsın

✅ Aynı turdaki **gerçek düzeltmeler doğru ve korunuyor**: `--faint`
AA'ya çekildi · `--on-accent` beyaz→koyu (4,35:1 ihlali) ·
`--color-error-hover` açılma · `mood-tints` web↔mobil senkron testi.

### 🔐 FAZ SQLI-SERTLEŞTİRME — denetim raporu okunup iyileştirmeler yapılacak (YENİ)

📄 **Denetim raporu (2026-08-10, kod + canlı ölçüm):**
[`decisions/sql-injection-denetimi-2026-08-10.md`](../decisions/sql-injection-denetimi-2026-08-10.md)

**Sonuç: SQL injection yüzeyi YOK — bu yapısal bir sonuç.** Uygulama ham
SQL yazmıyor; her şey PostgREST istemcisi + `SECURITY DEFINER` RPC
üzerinden, ikisi de girdiyi **parametre** olarak taşıyor.
Ölçüldü: `$queryRaw`/`.query()` **0 kullanım** · `.rpc()` şablon dizesi
**0** · `search_path` sabitleme **155/155** · RLS **66/66 tablo**.

Bulunan 3 zayıflık enjeksiyon değil **savunma derinliği** eksiği:

- [ ] 🔴 **S1 — `anon` rolünden yazma yetkilerini çek.** Giriş yapmamış
      ziyaretçi 64 tabloda **TRUNCATE dahil** tüm yetkilere sahip.
      Bugün RLS tutuyor (66/66 açık) ama **tek katman** kalmış; bir
      policy hatası doğrudan veri kaybına açılır.
      ⚠ **Önce ölç:** anon'un yazdığı bir akış var mı (kayıt öncesi form,
      çerez tercihi)? Ölçmeden uygulanırsa o akış kırılır.
- [ ] 🟡 **S2 — `.ilike()` → `.eq()`** (`social/profile.ts:155` ·
      `apps/mobile/.../public-profile.ts:87`). Canlı test: `' OR '1'='1`
      → 0 satır ✅ ama **`%` → 34 satır** (tüm profiller). Bugün
      `.maybeSingle()` hata verdiği için sızmıyor — **kazara koruma**.
- [ ] 🟡 **S3 — `.or()` sertleştirmesi** (`social/profile.ts:256`).
      Projedeki tek string-interpolasyonlu sorgu. Girdiler bugün
      oturumdan/DB'den geliyor (kullanıcı girdisi değil) ama desen riskli.
- [ ] 🟢 **S4 — 7 route `validateJsonBody`'ye geçsin.** 38 route'un
      13'ünde şema var. ⚠ "Zod yok = güvensiz" DEĞİL: `journey/ritual`
      beyaz liste + aralık kontrolü yapıyor, `export/delete` her sorguda
      `.eq('user_id', …)` ile sahiplik zorluyor. Gerçek boşluk yalnız
      `playlists/[id]/tracks` ve `export/upload`.
- [ ] 🟢 **S5 — Enjeksiyon regresyon testi** (`' OR '1'='1`, `%`, `_`).
      ⚠ **S2'den SONRA** yazılmalı, yoksa bugünkü kazara korumayı
      teste kilitler.

✅ **Token sızması kontrol edildi, temiz:** `data-export.ts`'in
`DIRECT_TABLES` listesinde `platform_connections` **yok**; token taşıyan
tablo kolonları tek tek sayılarak çekiliyor.

🚫 **Kontrol listesinin ilk 3 maddesi bize uymuyor** (prepared statement ·
ORM raw escape · `$1` placeholder) — ORM yok, ham SQL yok, parametreleme
istemci tarafından **zorunlu kılınıyor**.

⚠ S1 **DB-INDEX'ten yüksek öncelikli**: güvenlik katmanı eksikliği,
performans iyileştirmesinden önce gelir.

### 🗄 FAZ DB-INDEX — denetim raporu okunup iyileştirmeler yapılacak (YENİ)

📄 **Denetim raporu (2026-08-10, canlıda ölçüldü):**
[`decisions/veritabani-index-denetimi-2026-08-10.md`](../decisions/veritabani-index-denetimi-2026-08-10.md)

Efendim'in getirdiği standart "index audit" kontrol listesi Rosso'ya
karşı ölçüldü. **Dört maddenin ikisi bizde gerçek, biri farklı yerde,
biri sorun değil.** İstatistik penceresi 80 gün (`stats_reset`
2026-05-22) — sayılar anlık değil, dönemsel.

**Genel sonuç: veritabanı iyi durumda.** Kullanıcıya dönük yüksek
çağrılı sorguların hepsi **0,1 ms**; `play_events` örnek gösterilecek
şekilde indekslenmiş (HOT %99,1). Sorun kullanıcının hissettiği yerde
değil, **arka plan işlerinde**.

- [ ] **E1 — `tracks((artists[1]))` ifade index'i.** En büyük tek kalem:
      `reactivate_small_artist_pending` 80 günde **78 dakika** (10.323
      çağrı × 452 ms). `EXPLAIN` ile doğrulandı: `Seq Scan`, 31.703 satır.
      ⚠ Sonrasında yeniden ölç — 452 ms'nin ne kadarı SELECT, ne kadarı
      UPDATE ayrıştırılmadı.
- [ ] **E2 — Aynı cron'un çağrı sıklığı sorgulansın** (günde ~129).
      ⚠ Kök neden index olmayabilir, **gereksiz sık koşma** olabilir;
      E1'den ÖNCE sorulmalı yoksa yanlış sorun çözülür.
- [ ] **E3 — `idx_tracks_apple_id` silinsin** (sıfır kullanım, unique
      kardeşi var). `tracks` 14 index taşıyor ve **HOT oranı %7,8** —
      güncellemelerin %92'sinde 14 index birden yeniden yazılıyor.
- [ ] **E4 — Kullanıcıya dönük yavaş üçlü** `EXPLAIN` edilsin:
      `get_playlist_recommendations` **6,4 sn** ·
      `build_playlist_reco_pkg` 4,6 sn · `get_journey_years` 3,6 sn
- [ ] ⏸ **E5 — `artist_idf.listener_count` index'i BEKLESİN.**
      %99,7 sıralı tarama ama bu kolon FAZ EŞLEŞME-V2'de `rare_overlap`
      kaldırılırsa **gereksizleşir** → o planın FAZ 9'u beklenecek,
      yoksa ölü index eklemiş oluruz.
- [ ] 🟢 E6 — `pipeline_runs` %84,7 sıralı tarama (düşük öncelik)

🚫 **"Kullanılmayan index temizliği" bizde iş DEĞİL** — 15 kullanılmayan
index'in hepsi ≤16 KB, 9'u primary key. Toplam kazanç ~24 KB.
🚫 **`CREATE INDEX CONCURRENTLY` kullanılmayacak** — en büyük tablo 333
bin satır, normal `CREATE INDEX` saniyeler sürer; ayrıca transaction
içinde çalışmaz (Supabase migration'ları transaction'da koşar).

⚠ Bu faz **FAZ EŞLEŞME-V2'den düşük öncelikli**: orası kullanıcının
gördüğü yüzey, burası arka plan. E5 zaten o planın sonucunu bekliyor.

### FAZ ADMIN-GÖRÜNÜRLÜK v3 — Railway servis durumu

> v1 (`system_logs` hata akışı) ve v2 (22 cron tam envanteri) canlıda.

- [ ] **v3 — Railway servis durumu** — deploy state, crash, son log satırı.
      `RAILWAY_TOKEN` `.env.local`'de hazır; §1.6 gereği **okuma-yalnız**.

### Görsel doluluğu — izleme (kod tamam, dolum sürüyor)

Son ölçüm (2026-08-06): kapak **%17,9** (5.680/31.672) · sanatçı **%6,2**
(382/6.187). Dolum doğru sırayla çalışıyor (recap ağırlığı önce); Spotify
Dev Mode tavanı yüzünden yavaş. **İş yok, yalnız periyodik ölçüm.**

---

## 🟡 P1 — KARAR VERİLDİ, KOD BEKLİYOR

### 🔴 FAZ MOBIL-V3 — kod tarafı BİTTİ, **fiziksel doğrulama açık**

→ [`mobil-app-yeniden-kurulum-plani.md`](mobil-app-yeniden-kurulum-plani.md)

**FAZ 10–16 tamamen kapandı** (2026-08-09/10, üç tur).
Doğrulama: mobil **177/177 test** (148'den +29) · doctor 18/18 ·
lint 139 (baseline 141 altı) · `expo export` üretim bundle'ı **başarılı**.

#### 🔴 SİNEMATİK KİMLİK TURU (2026-08-10) — Efendim'in APK geri bildirimi

*"Web'de sinematik estetiğe vardık, mobilde çok büyük bir gecikme var."*
Fark **ölçüldü**, göz kararı değiştirilmedi:

| Katman | Web | Mobil (önce) |
| --- | --- | --- |
| Kimlik fontu | 4 display ailesi | **0** — hepsi sistem fontu |
| Grain (film tanesi) | %3,5 | **yok** |
| Atmosfer nefesi | 28s/34s drift | **yok** |
| Kart gölgesi | `0 12px 28px -18px` | sığ + sert |
| Tab bar | — | düz opak, içerik **kesiliyordu** |

Yapıldı: 3 kimlik fontu (`Archivo Black` · `Bebas Neue` · `Barlow Semi
Condensed`) · grain dokusu · iki ışığın ters yönlü nefesi · cam tab bar ·
gölge/kenarlık web reçetesine hizalandı · `FadeIn` sinematikleşti ·
kartlara basılma hissi (ölçek, opacity değil).

> 🔴 **Bu tur bir ÜRETİM BUILD KIRIĞI yakaladı:** `expo export` üretim
> bundle'ı `private properties are not supported` ile **derlenmiyordu**
> (Hermes ↔ Terser uyuşmazlığı). `expo-doctor` 18/18 "temiz" diyordu.
> Düzeltilmeseydi **APK hiç çıkmayacaktı**. Çözüm `metro.config.js`
> → minifier `ecma: 2015`.

Planda **kalan maddeler cihazda gözle**:

- [ ] Recap kartları — üst/alt kırpma · ellipsis · 360×640 taşma (4 madde)
- [ ] Tasarım §18 · performans hissi · içerik paritesi (3 madde)
- [ ] 🔴 **TalkBack/VoiceOver turu** — mobil erişilebilirlik **hiç ölçülmedi**
      (Lighthouse RN'de çalışmaz; kod taraması "ekran okuyucu doğru okuyor"
      demek değil)
- [ ] **"Web yan yana ikinci sınıf hissi yok"** — Efendim'in görsel onayı

APK: `cd apps\mobile && npm run build:apk`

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

### FAZ UI-4 — Playlist hero (kalan tek madde)

Stil kararı verildi: "Sakin Dev" + "Sessiz Şerit" — başlık 72px, sayılar sessiz
şerit; **yeni font/renk YOK**.

- [ ] Hero uygulaması

### FAZ P6.9/P6.10 — Taste kademeli açılım + L3 seviye UI

P6 çekirdeği canlı. Kalan: kademeli açılım UI (GenreDNA "hesaplanıyor %X",
L1 kilitli-önizleme), L3 seviye atlama kutlaması. Efendim görsel onayı bekliyor.
Detay: `docs/reference/sosyal-platform-kararlari.md` MODÜL 1.

---

## 🔵 P2 — TASARIM AŞAMASINDA

### FAZ AUTO-PL-V2 — Yıllık motor genişletme

- [ ] `top_year` "yalnız Ocak" — yıl ortasında açan kullanıcı Ocak'a dek üretim
      görmez (Efendim kabul etti; UI notu telafi eder)

### FAZ EXPORT-ENTEGRASYON — ZIP verilerinin ürüne bağlanması

- [ ] Hesap/teknik log ZIP'leri DB'ye işlendi; hangi ekranda kullanılacağı
      bağlayıcı karara bağlanmadı

### FAZ ADMIN-V2 — Kontrol kulesi

Rosso çökse bile admin ayakta kalmalı (ayrı hata sınırları), ölçeklenebilir
kullanıcı/iş/hata görünürlüğü. Uzun vadeli.

### FAZ GÜVENLİK-FABLE5 — Reverse-engineering + kırılganlık testi

Backend + dış servisler (SMTP, KVKK) oturunca sertleştirme turu.

### Ertelenenler (yeni bağımlılık/onay bekliyor)

- **9:16 Recap export/paylaşım** — yeni npm bağımlılığı; "çok yakında" toast korur
- **Yıllık recap 14 karta genişletme** — şu an 10 kart hedefli; Seasons+Evergreen v1.1
- **ISRC Katman 2 kalanı** — Deezer'da olmayan ~%63'e Spotify tekil uç + `/track/isrc:`

---

## ⚙ MANUEL / EFENDİM'E BAĞLI İŞLER

> Bunlar kod değil; Efendim'in panelden/hesaptan yapması gereken işler.

- ✅ ~~RAILWAY DAL AYARI~~ — **yapıldı ve ÖLÇÜLDÜ** (2026-08-08). Efendim
  19 servisi `master`'a çevirdi. Doğrulama: `e6486eb` (yalnız `master`'da olan
  commit) üç servise de ulaştı — Health **SUCCESS**, `spotify-recently-played`
  BUILDING, `stats-pkg` QUEUED.
  ⚠ **`rosso-admin` projesi ayrı** (tek servis, `apps/admin` izliyor): son 4
  dağıtımı **SKIPPED** — o commit'lerde `apps/admin` değişmediği için normal,
  ama dalı **henüz kanıtlanmadı**. Bir sonraki `apps/admin` değişikliğinde
  dağıtımın gelip gelmediği kontrol edilmeli.
- ✅ ~~Vercel Authentication'ı geri aç~~ — **yapıldı** (2026-08-08, ölçüldü:
  `ssoProtection.enabled: true`)
- ✅ ~~Marketing gerçek cihaz görsel turu~~ — **Efendim yaptı** (2026-08-10):
  *"marketing sayfaları harika, sorun yok."* M7 tamamen kapandı.
- ⏸ **Yankı'nın Spotify e-postasını öğren + allowlist'e ekle** — Efendim
  *"sonra hatırlat"* dedi (2026-08-10); tetiği Efendim'de. — panelde
  `yankiboran06@gmail.com` yazıyor ama Spotify tanımıyor; hesabı **başka bir
  e-postaya** kayıtlı olabilir (Facebook/Apple girişi). Kapasite müsait (2/5).
  Çözülene dek Yankı'nın playlist + canlı takibi ölü.
- ✅ ~~Katalog Dolgu Cron'unu Railway panelinden sil~~ — **Efendim sildi**
  (2026-08-10). `apply_catalog_backfill` RPC'si ISRC cron'unda KALDI.
- 🟡 **YT Music cron servislerini Railway'den sil** — son kayıt 28 Tem, artık
  dönmüyorlar. Zarar vermiyor, düşük öncelik.
- **Auth "leaked password protection"** — yalnız Supabase dashboard'dan açılır
- ⏸ **SMTP → Resend** — Efendim bekletiyor (Gmail SMTP geçici iş görüyor).
  SMTP gelince KVKK export'u maile bağla + otomatik ZIP.

---

## 🧰 TEKNİK BORÇ (tetikleyici olay bekliyor, kendiliğinden dokunma)

| Madde | Tetik |
|---|---|
| **Sosyal O7** — all-pairs O(n²) → bloklama + LSH + artımlı yenileme | Kullanıcı **> 300** (şu an 33) |
| **Sosyal FAZ 13** — IDF / popülerlik indirimi (K4) | En yaygın IDF bandı **< %60** (şu an %98,1) |
| `rules.py::nostalgia` bug'lı (`top_year` ile aynı sorgu) | `nostalgia` UI'ya çıkmadan önce |
| ISRC Aşama C hasadı — 3.752 track'in `catalog_backfill_at` damgası | Efendim damga temizliği onayı |
| SBA-6 kaydedilen playlist'ler (owner filtresi) | Spotify Extended Access |
| Spotify Extended Access başvurusu | İlk 10 gerçek kullanıcı |
| TimescaleDB geçişi | `play_events` 10M+ satır |
| CI/CD migration otomasyonu | GitHub Actions billing |
| Railway çoklu replica | Concurrent kullanıcı yükü |
| AcoustID entegrasyonu | Entity resolution son çare |

---

## 📚 REFERANS DOSYALAR (otorite — bağlayıcı bilgi)

| Dosya | İçerik |
|---|---|
| `docs/design/rosso-design-system.md` | Rosso özgü token, Bento, motion |
| `docs/design/katmanlar/mobil-design.md` | Mobil tasarım anayasası (V3) |
| `docs/design/katmanlar/recap-journey-design.md` | Recap & Journey tasarım otoritesi |
| `docs/vision/kuzey-yildizi.md` | Kuzey yıldızı, felsefe süzgeci |
| `docs/vision/uygulamali-vizyon.md` | UI/copy/motion uygulamalı vizyon |
| `docs/vision/gerilimler.md` | Vizyon ↔ ürün boşlukları |
| `docs/vision/recap-journey-ilkeleri.md` | Recap & Journey ürün ilkeleri |
| `docs/reference/teknik-mimari-referansi.md` | Stack, mimari, API yüzeyi, veri modeli |
| `docs/reference/sosyal-platform-kararlari.md` | Sosyal platform mimari kararları |
| `docs/reference/export-zip-sistemi.md` | Worker mimarisi, 3 ZIP tipi, pipeline |

> **Tamamlanmış fazların özeti** bu dosyada tutulmaz →
> [`archive/planlar/rosso-tamamlanan-fazlar-ozeti.md`](../../archive/planlar/rosso-tamamlanan-fazlar-ozeti.md).
