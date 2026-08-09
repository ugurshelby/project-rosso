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

- [ ] Kök neden ölçümü — hangi katman: RSC mi, paket sorgusu mu, görsel mi?
- [ ] En kötü üçten başla (`/journey` · `/profile` · `/gecmis`)
- [ ] **Kabul:** 4x CPU + Slow 4G'de LCP < 2.500 ms (3 tur, medyan)

⚠ **Landing de aynı sınıfa girdi** (2026-08-09): marketing M2-M7'de font
preload ve görsel yükleme düzeltildi, LCP 6.508 → 6.116 ms **ama hedef
tutmadı**. Ölçülen kalan darboğaz: **JS bundle 357 KB / 19 dosya** (CSS
yalnız 43 KB). Yani sorun sayfa tasarımında değil, **uygulama kabuğunda** —
bu faz landing'i de kapsamalı.

### ⏸ CSP nonce — Efendim'in kararı bekliyor

`next.config.ts:11` → nonce **2026-07-08'de denenmiş**, Next 16'nın hydration
script'lerine uygulanamamış, **tüm client bileşenler donmuş**. Next 16.2.9'da
altyapı var (`get-script-nonce-from-header.js`) ama nonce **istek başına**
üretilmeli → statik başlık middleware'e taşınmalı = mimari değişiklik.
Yanlış giderse production beyaz ekran.

- [ ] Efendim kararı: ayrı faz olarak, tam doğrulamayla yapılsın mı?

> **Denetim turu tamamlandı** (D1+D2) → arşiv:
> [`denetim-duzeltme-plani-TAMAMLANDI-2026-08-08.md`](../archive/planlar/denetim-duzeltme-plani-TAMAMLANDI-2026-08-08.md)
> · raporlar `../rosso-audit/`. Kazanım: `role="img"` 116→0 · dokunma ihlali
> 20→0 · çerez kontrastı 4.15→13.46 · mobil `accentFg` 4.35→4.56 ·
> `/social` sekmesi artık 320px'de bile taşmıyor.
>
> ⚠ Kalıcı ders: **ham veriyi okumadan rapora güvenme** — Cursor'un 3 kritik
> iddiasının 3'ü de yanlış sınıflandırılmıştı, gerçek kritik ham veride duruyordu.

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

### 🔴 FAZ MOBIL-V3 — 9 faz bitti, **fiziksel doğrulama açık**

→ [`mobil-app-yeniden-kurulum-plani.md`](mobil-app-yeniden-kurulum-plani.md)

Kod tarafı tamamlandı (mobil 148/148 · doctor 18/18 · web build geçti).
2026-08-08'de ölçülebilir 4 madde daha kapandı (güvenlik · test · parite ·
offline · skeleton). Planda **10 madde açık**, hepsi **cihazda gözle**:

- [ ] Recap kartları — üst/alt kırpma · ellipsis · 360×640 taşma (4 madde)
- [ ] Tasarım §18 · performans hissi · içerik paritesi (3 madde)
- [ ] 🔴 **TalkBack/VoiceOver turu** — mobil erişilebilirlik **hiç ölçülmedi**
      (Lighthouse RN'de çalışmaz; kod taraması "ekran okuyucu doğru okuyor"
      demek değil)
- [ ] **"Web yan yana ikinci sınıf hissi yok"** — Efendim'in görsel onayı

APK: `cd apps\mobile && npm run build:apk`

### ✅ FAZ MARKETING-SINEMATIK — **M0–M7 BİTTİ** (2026-08-09)

→ [`marketing-sinematik-yuzey-plani.md`](marketing-sinematik-yuzey-plani.md)
📄 Sonuç raporu: `../rosso-audit/marketing-sinematik-sonuc-2026-08-09.md`

**M0–M7 tamamlandı.** Denetim matrisi **30/30 hücre temiz** (10 sayfa × 3
genişlik) · müfettiş A bölümü temiz · marketing katmanında hardcoded hex **0**.

⚠ **Planın en büyük dersi:** 10 iddiadan **6'sı bayat çıktı** — 140 "taşma"nın
hepsi `overflow:hidden` ile kapsanmış, floatCards gizli değil, `scale(0.82)`
kaldırılmış, `125dvh` yok. `faz0-audit-fast.mjs` ebeveyn overflow'unu
saymadığı için **sahte kritik üretiyor**.

**Kalan iki madde:**

- [ ] 🔴 **LCP < 2.500 ms KARŞILANMADI** — 6.508 → **6.116 ms** (kontrol grubu
      `/pricing` 2.032 ms ✅). Kazanılan: font preload 4→2, hero görselleri
      lazy, FCP ~3,0 s. **Kalan darboğaz JS bundle**: 357 KB / 19 dosya
      (CSS yalnız 43 KB). Landing 4 client bileşeni kullanıyor — ağırlık
      sayfadan değil **uygulama kabuğundan**. → **ayrı faz** (route-level
      code splitting · provider gözden geçirme)
- [ ] **Efendim'in gerçek cihaz görsel turu** — otomatik ölçülemez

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
- 🔴 **Yankı'nın Spotify e-postasını öğren + allowlist'e ekle** — panelde
  `yankiboran06@gmail.com` yazıyor ama Spotify tanımıyor; hesabı **başka bir
  e-postaya** kayıtlı olabilir (Facebook/Apple girişi). Kapasite müsait (2/5).
  Çözülene dek Yankı'nın playlist + canlı takibi ölü.
- 🔴 **Katalog Dolgu Cron'unu Railway panelinden sil** — işini `isrc_backfill`
  devraldı; MCP `remove_service` çalışmıyor. (`apply_catalog_backfill` RPC'si
  ISRC cron'unda KALIYOR.)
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
