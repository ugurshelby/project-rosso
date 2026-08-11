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
> **Son temizlik:** 2026-08-11 — bitmiş fazlar (RECAP-V2 · DB-INDEX ·
> SQLI · EŞLEŞME-V2 · marketing · denetim · renk) tek satır özete indirildi;
> yalnız **açık madde ve Efendim'in kararı bekleyenler** kaldı.
> Gerekçeleri `logs/`, `archive/planlar/` ve `decisions/` tutuyor.
> **§6.1: buradaki bir maddeye güvenmeden önce koda/canlıya karşı yeniden ölç.**

> **Kuzey Yıldızı:** *"Spotify sana ne dinlediğini gösterir. Rosso ise bunu
> dinleyen insanı anlatır."* İmza: Journey. Yeni özellik varsayılan **hayır** —
> önce felsefe süzgeci. Tam metin: `[../vision/kuzey-yildizi.md](../vision/kuzey-yildizi.md)`.

---



## 🔴 P0 — ŞU AN AÇIK



### 🔴 FAZ DASHBOARD-PERFORMANS — 10 rotanın 10'u LCP eşiği üstünde (YENİ)

**İlk kez ölçüldü** (2026-08-08, 390px · 4x CPU + Slow 4G · canlı üretim):


| Rota       | LCP      | Rota         | LCP          |
| ---------- | -------- | ------------ | ------------ |
| /settings  | 3.260 ms | /taste       | 4.076 ms     |
| /social    | 3.372 ms | /data        | 4.656 ms     |
| /dashboard | 3.476 ms | /recap       | 5.012 ms     |
| /playlists | 5.588 ms | /gecmis      | 6.932 ms     |
| /profile   | 7.156 ms | **/journey** | **7.260 ms** |


Eşik **2.500 ms** — hiçbiri geçmiyor. Landing'in aksine bu rotalar veri çekiyor;
kök neden ayrı ölçülmeli (paket mimarisi · sayfalama · görsel yükleme sırası).

✅ **Kök neden ölçüldü, iki düzeltme uygulandı** (10 Ağu) →
`[decisions/p0-lcp-kok-neden-olcumu.md](../decisions/p0-lcp-kok-neden-olcumu.md)`
· kimlikli raporlar: `lighthouse/10-08-2026/`

Kimlikli tur (mobil · 4x CPU · ~1,6 Mbps, oturum açık):

| Rota | Skor | FCP | **LCP** | TBT |
|---|---:|---:|---:|---:|
| /dashboard | 48 | 1,2 s | **7,4 s** | 1.300 ms |
| /taste | 55 | 1,3 s | **4,2 s** | 1.620 ms |
| /social | 63 | 1,3 s | **5,0 s** | 770 ms |
| /recap/2025 | 60 | 1,4 s | **4,7 s** | 1.060 ms |

🔴 **Sunucu ELENDİ** — TTFB **74–84 ms**, bütçenin %3'ü. FCP iyi,
LCP kötü; aradaki fark indirme değil **çalıştırma**.

🔴 **Kök neden iki sayfada FARKLI** — tek çare uygulansaydı biri düzelmezdi:
- **`/taste`** → görsel geç keşfediliyor: `resourceLoadDelay` **3.331 ms**,
  indirme yalnız 84 ms. **P0.1**: `priority` verildi.
  ⚠ "Recap kapanış kartı" varsayımı yanlıştı — gerçek LCP elemanı arka
  plan dekoru `img.plateArt`'tı. Dekor olması kurtarmıyor; tarayıcı en
  büyük pikseli sayar.
- **`/dashboard`** → ana thread tıkalı: `elementRenderDelay` **2.165 ms**,
  Script Evaluation 3.196 ms. **P0.2**: `motion/react` çeken iki bileşen
  `next/dynamic` ile ertelendi; fold üstüne dokunulmadı.

⚠ **Bundle büyüklüğü suçlu değil** — dashboard'da toplam JS 286 KB.
286 KB'ın 3,2 sn *çalışması* anormal; "bundle küçült" refleksi bu tabloyu
açıklamıyor.
⚠ **Ölçüm kirliliği:** raporlardaki `reader_mode.js` bizim kodumuz değil,
bir Chrome eklentisi. Sonraki turlar **eklentisiz profille** koşulmalı.
⚠ Yan iş: 20 ölü bileşen + `styled-components` silindi. Silmeden önce
ölçüldü ve iyi ki: `ErrorCard` ile `AcceptCookies` **canlıydı**.
- [ ] **P0.3 — TBT 770–1.620 ms** (eşik 200 ms). Dördü de sınıfta kaldı;
  ```
  (b) düzelirse bu da düşer, ayrıca ölçülecek.
  ```
- [ ] ⏸ Kalan rotalar (`/journey` · `/profile` · `/gecmis`) hâlâ
  ```
  kimlikli ölçüm bekliyor — 8 Ağu turunda en kötü üçüydüler.
  ```
- [ ] **Landing de bu fazda** — 6.116 ms (marketing M2-M7'de 6.508'den indi
  ```
  ama hedef tutmadı; kalan darboğaz **JS bundle 357 KB / 19 dosya**,
  CSS yalnız 43 KB → sorun sayfada değil **uygulama kabuğunda**)
  ```
- [ ] **Kabul:** 4x CPU + Slow 4G'de LCP < 2.500 ms (3 tur, medyan)

⚠ **Landing de aynı sınıfa girdi** (2026-08-09): marketing M2-M7'de font
preload ve görsel yükleme düzeltildi, LCP 6.508 → 6.116 ms **ama hedef
tutmadı**. Ölçülen kalan darboğaz: **JS bundle 357 KB / 19 dosya** (CSS
yalnız 43 KB). Yani sorun sayfa tasarımında değil, **uygulama kabuğunda** —
bu faz landing'i de kapsamalı.

### 🎨 FAZ RECAP-V2 — 13 ekran yeniden tasarlandı, **2 tasarım kararı açık**

Cursor 13 ekranı uyguladı; ajan iki tur görsel denetim yaptı.
📄 Prompt kiti: `[recap-yeniden-tasarim-cursor-prompt.md](recap-yeniden-tasarim-cursor-prompt.md)`
📄 **Son denetim (11 Ağu):** `[decisions/recap-gorsel-denetim-2026-08-11.md](../decisions/recap-gorsel-denetim-2026-08-11.md)`

**Durum: 13 kartın 13'ü görsel olarak temiz.** İki turda toplam 8 kırık
düzeltildi (10 Ağu 5 + 11 Ağu 3). İki tasarım kararı Efendim'e soruldu
ve **ikisi de kapandı** (11 Ağu):

- ✅ **Kart 2 = kart 12 aynı rakam** — Efendim: *"sorun değil."* Bırakıldı.
- ✅ **Kart 9 yeniden tasarlandı** — Efendim: *"sinematik estetik ve anlamı
  veren bir tasarım."* Dört küre yerine **tek dikey ışık sütunu**: her
  duygu payı kadar yer kaplar, oran yüzde okunmadan görülür; baskın duygu
  hem en geniş bant hem başlık. Masaüstünde yatay spektruma dönüşür.
  Web + mobil aynı fikir.
  ⚠ Kontrast ölçümü **gerçek kırık yakaladı**: ilk renk setinde COŞKU
  bandı beyaz metinle 2,15:1 (eşik 4,5:1). Dördü yeniden hesaplandı.
  ⚠ İki yüzey arasında 17-19 kanal renk farkı da ölçümle yakalandı;
  web OKLCH'leri mobil RGB'den ters dönüşümle üretildi.

⚠ **Kalıcı ders (11 Ağu):** 10 Ağustos'taki üç düzeltme koda girdi,
deploy oldu, **yine de kırık kaldı** — çünkü değerler *hesapla*
konmuştu. Üçü de canlıda piksel ölçülünce çözüldü. Ayrıntı ve rakamlar
denetim raporunda; en önemlisi: dıştaki `justify-content` içteki
`flex: 1` tarafından **sessizce geçersiz kılınıyor**.



> ✅ **FAZ EŞLEŞME-V2 TAMAMLANDI** (2026-08-10, 9/9 faz + FAZ 7 UI) →
> plan: [`eslesme-oneri-motoru-sadelestirme-plani.md`](eslesme-oneri-motoru-sadelestirme-plani.md)
> · migration **0257–0262** · anatomi:
> [`decisions/eslesme-motoru-anatomisi-2026-08-10.md`](../decisions/eslesme-motoru-anatomisi-2026-08-10.md)
>
> Tek skor (0.60 müzik · 0.25 tür · 0.15 davranış) · üç kulvar, soğutma,
> pas cezası, güven çarpanı **kaldırıldı** · öneriler gece paketi ·
> ortak noktası olmayan çift **yüzde göstermiyor**.
>
> ✅ **İlk gerçek cron turu DOĞRULANDI** (11 Ağu 02:41, Efendim tetikledi):
> `match_batch` · **34 kullanıcı · 0 hata** · `suggestion_written: 34`
> (yeni sayaç ilk kez göründü) · 2.467 eski slot `expired` ·
> bugün **76 slot + 408 öneri**. Skorlar 0,16–0,62, hepsi sıfır üstü.

### ⏸ CSP nonce — Efendim'in kararı bekliyor

`next.config.ts:11` → nonce **2026-07-08'de denenmiş**, Next 16'nın hydration
script'lerine uygulanamamış, **tüm client bileşenler donmuş**. Next 16.2.9'da
altyapı var (`get-script-nonce-from-header.js`) ama nonce **istek başına**
üretilmeli → statik başlık middleware'e taşınmalı = mimari değişiklik.
Yanlış giderse production beyaz ekran.

- [ ] Efendim kararı: ayrı faz olarak, tam doğrulamayla yapılsın mı?

> ✅ **Yakın geçmişte kapananlar** (ayrıntı: `logs/` + `archive/planlar/`)
>
> - **Marketing sinematik yüzey** (M0–M7, 9 Ağu) — 30/30 denetim hücresi temiz.
> - **Denetim turu D1+D2** (8 Ağu) — `role="img"` 116→0 · dokunma 20→0 ·
>   çerez kontrastı 4,15→13,46.
> - **Renk kayması** (10 Ağu) — OKLCH token'ları HEX'ten yeniden hesaplandı,
>   fark 0; `audit:colors` parity kontrolü **kasten bozularak sınandı**.
> - **FAZ SQLI-SERTLEŞTİRME** (10 Ağu, migration 0266) →
>   [`decisions/sql-injection-denetimi-2026-08-10.md`](../decisions/sql-injection-denetimi-2026-08-10.md)
>   S1 `anon` yazma yetkisi çekildi (64 tablo → yalnız SELECT) · S2 `.ilike()`
>   → `.eq()` · S3 `.or()` kapısı · S4 Spotify id kapısı · S5 6 regresyon testi.
>
> ⚠ Bu dördünün **ortak dersi**: rapora değil ham veriye/ölçüme güven.
> Marketing'de 10 iddianın 6'sı, denetimde Cursor'un 3 kritiğinin 3'ü,
> SQLI'da `export/upload` **yanlış alarmdı**; buna karşılık gerçek kritik
> (anon yazma yetkisi) hiçbir raporda öne çıkmamıştı.

### 🗄 FAZ DB-INDEX — denetim raporu okunup iyileştirmeler yapılacak (YENİ)

📄 **Denetim raporu (2026-08-10, canlıda ölçüldü):**
`[decisions/veritabani-index-denetimi-2026-08-10.md](../decisions/veritabani-index-denetimi-2026-08-10.md)`

Efendim'in getirdiği standart "index audit" kontrol listesi Rosso'ya
karşı ölçüldü. **Dört maddenin ikisi bizde gerçek, biri farklı yerde,
biri sorun değil.** İstatistik penceresi 80 gün (`stats_reset`
2026-05-22) — sayılar anlık değil, dönemsel.

**Genel sonuç: veritabanı iyi durumda.** Kullanıcıya dönük yüksek
çağrılı sorguların hepsi **0,1 ms**; `play_events` örnek gösterilecek
şekilde indekslenmiş (HOT %99,1). Sorun kullanıcının hissettiği yerde
değil, **arka plan işlerinde**.

**E1 · E2 · E3 · E6 uygulandı** (migration 0263–0265). En büyük kazanç:
`pipeline_runs` **555 ms → 4,7 ms (119 kat)**. Ayrıntı denetim raporunda.

- [x] ✅ **E4-KARAR ÇÖZÜLDÜ (11 Ağu) — yapılacak iş YOK.**
      Ölçüldü: **Journey zaten paketli.** `/journey` (web) ve mobil,
      ikisi de `journey_year_pkg`'den okuyor; `getJourneyYears` canlı
      hesabı yalnız **paket üreticisinin** dayandığı yol.
      `journey_pkg` cron'u her gün koşuyor ve `empty` dönüyor — bu
      **doğru davranış**: Efendim'in "aylık yeter" kuralı gereği
      30 günden yeni paket bayat sayılmıyor.
      → Yani "1,4 sn" hiçbir kullanıcının gördüğü yol değil.
      `work_mem`'e dokunmaya da gerek kalmadı.
      ⚠ 10 Ağu'daki "Journey'i paketle" önerim **gereksizdi** — mevcut
      mimariyi ölçmeden öneri yazmışım.
- [x] ✅ **E2 yan bulgusu ÇÖZÜLDÜ (11 Ağu, migration 0267).**
      Efendim'in kararı: *"katalog genişlemediyse denenip durmasın."*
      Kapı **zamana değil kataloğa** bakıyor — bekleyen sanatçılara son
      taramadan beri yeni track gelmediyse RPC hiç taramaz.
      Ölçüldü: kapı açık **32,4 ms**, kapalı **12,9 ms**.
      ⚠ `algo_params` kullanılamadı: `value` kolonu `real` ve epoch
      yazınca 4.127 sn ileri kayıyor (ölçüldü) → yeni
      `maintenance_watermark` tablosu, gerçek `timestamptz`.
      🚫 Eşik (5) değişmedi: bu kayıtlar zaten aranıp Deezer'da
      bulunamamış — eşik değil **kaynak** sorunu. Kalıcı çözüm ikinci
      kaynak (Last.fm) eklemek olur; yeni dış bağımlılık, ayrı karar.
- [ ] ⏸ **E5 —** `artist_idf.listener_count` index'i **BEKLESİN.**
      %99,7 sıralı tarama ama bu kolon `rare_overlap` kaldırıldığı için
      gereksizleşmiş olabilir — önce kullanımı ölçülmeli, yoksa ölü
      index eklenir.

🚫 **"Kullanılmayan index temizliği" bizde iş DEĞİL** — 15 kullanılmayan
index'in hepsi ≤16 KB, 9'u primary key. Toplam kazanç ~24 KB.
🚫 `CREATE INDEX CONCURRENTLY` **kullanılmayacak** — en büyük tablo 333
bin satır, normal `CREATE INDEX` saniyeler sürer; ayrıca transaction
içinde çalışmaz (Supabase migration'ları transaction'da koşar).

#### §E2 — Small-artist kuyruğu (kapandı, kayıt için)

**Sistem:** şarkının türü Deezer'dan çekilir. Sanatçının **5'ten az**
şarkısı varsa isim araması güvenilmez (isim çakışması riski) → şarkı
bekletilir. Ayrı bir backfill turu sanatçı bazında yeniden dener;
bulamazsa `small_artist_no_match` damgası vurup **bir daha seçmez**.
`reactivate_small_artist_pending` sanatçı 5 şarkıyı geçince damgayı siler.

**Ölçüm (11 Ağu):** 2.064 track · 1.576 sanatçı bekliyor; **%74'ü tek
şarkılı**, en çoğu 4 → eşiği geçen **0**. Etki: katalogun %6,5'i,
9 kullanıcı, dinlemelerin %2,7'si türsüz.

**Yapılan (0267):** katalog kapısı — boşuna tur bitti. Eşik değişmedi.
**Kalıcı çözüm** ikinci kaynak (Last.fm/MusicBrainz) eklemek olur;
sorun eşik değil Deezer'ın bu sanatçıları tanımaması. Yeni dış
bağımlılık olduğu için ayrı karar (§6 "dur ve sor").

### FAZ ADMIN-GÖRÜNÜRLÜK v3 — Railway servis durumu

> v1 (`system_logs` hata akışı) ve v2 (22 cron tam envanteri) canlıda.

- [ ] **v3 — Railway servis durumu** — deploy state, crash, son log satırı.
  ```
  `RAILWAY_TOKEN` `.env.local`'de hazır; §1.6 gereği **okuma-yalnız**.
  ```



### Görsel doluluğu — izleme (kod tamam, dolum sürüyor)

Son ölçüm (2026-08-06): kapak **%17,9** (5.680/31.672) · sanatçı **%6,2**
(382/6.187). Dolum doğru sırayla çalışıyor (recap ağırlığı önce); Spotify
Dev Mode tavanı yüzünden yavaş. **İş yok, yalnız periyodik ölçüm.**

---



## 🟡 P1 — KARAR VERİLDİ, KOD BEKLİYOR



### 🔴 FAZ MOBIL-V3 — kod tarafı BİTTİ, **fiziksel doğrulama açık**

→ `[mobil-app-yeniden-kurulum-plani.md](mobil-app-yeniden-kurulum-plani.md)`

**FAZ 10–16 tamamen kapandı** (2026-08-09/10, üç tur).
Doğrulama: mobil **177/177 test** (148'den +29) · doctor 18/18 ·
lint 139 (baseline 141 altı) · `expo export` üretim bundle'ı **başarılı**.

#### 🔴 SİNEMATİK KİMLİK TURU (2026-08-10) — Efendim'in APK geri bildirimi

*"Web'de sinematik estetiğe vardık, mobilde çok büyük bir gecikme var."*
Fark **ölçüldü**, göz kararı değiştirilmedi:


| Katman              | Web                 | Mobil (önce)                     |
| ------------------- | ------------------- | -------------------------------- |
| Kimlik fontu        | 4 display ailesi    | **0** — hepsi sistem fontu       |
| Grain (film tanesi) | %3,5                | **yok**                          |
| Atmosfer nefesi     | 28s/34s drift       | **yok**                          |
| Kart gölgesi        | `0 12px 28px -18px` | sığ + sert                       |
| Tab bar             | —                   | düz opak, içerik **kesiliyordu** |


Yapıldı: 3 kimlik fontu (`Archivo Black` · `Bebas Neue` · `Barlow Semi Condensed`) · grain dokusu · iki ışığın ters yönlü nefesi · cam tab bar ·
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
  ```
  (Lighthouse RN'de çalışmaz; kod taraması "ekran okuyucu doğru okuyor"
  demek değil)
  ```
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
  ```
  görmez (Efendim kabul etti; UI notu telafi eder)
  ```



### FAZ EXPORT-ENTEGRASYON — ZIP verilerinin ürüne bağlanması

- [ ] Hesap/teknik log ZIP'leri DB'ye işlendi; hangi ekranda kullanılacağı
  ```
  bağlayıcı karara bağlanmadı
  ```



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
⚠ `rosso-admin` **projesi ayrı** (tek servis, `apps/admin` izliyor): son 4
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

