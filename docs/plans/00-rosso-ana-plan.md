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



## 🔴 P0 — ŞU AN AÇIK


### 🔴 FAZ PLAYLIST-DETAY-BIRLESTIRME — 3 yüzey tek tasarıma

Efendim: playlist detay sayfasının (kapak+hero+track listesi) genel
tasarımını beğeniyor, ama üç yüzey ŞU AN farklı: web playlist detay
(`PlaylistDetailHero` — doğru kaynak, az önce düzenle/kapak/sırala
eklendi), web mood detay (`MoodHero`/`mood.module.css` — ayrı bileşen,
ayrı görsel dil), mobil (`PlaylistDetailScreen`/`MoodDetailScreen` —
eski `CinematicCard` küçük kart deseni, büyük kapak/gradient yok).
Efendim: "playlist sayfasındaki playlistlerim ile mood sayfasındaki
Rosso'nun önerilen playlistleri detay sayfaları olarak aynı tasarımı
kullanmalı" + mobil app'te de "birebir web gibi en yeni ve güncel
tasarım" isteniyor.

**Tek doğru kaynak: `PlaylistDetailHero` mimarisi** (büyük kare kapak,
kapaktan sızan gradient zemin, hero action strip, "..." menüsü). Mood'un
kendine özgü kısımları (Spotify'a ekle CTA'sı, haftalık senkron toggle'ı,
SVG/vibe-cards kapak) korunur ama GÖRSEL İSKELET aynılaşır.

- [ ] Web: `MoodHero`'yu `PlaylistDetailHero` ile aynı DOM/CSS iskeletine
      (`playlist-detail.module.css` sınıfları) taşı — kapak boyutu,
      gradient zemin, action strip hizası, tipografi ölçeği birebir aynı
      olmalı. Mood'a özel CTA'lar (ekle/senkron) action strip içinde kalır.
- [ ] Mobil: `PlaylistDetailScreen`'i web'in Spotify-hero hiyerarşisine
      göre yeniden kur (büyük kapak, kapaktan türeyen atmosfer zemin —
      `Screen artworkUrl` zaten var, hero KARTI kaldırılıp tam-genişlik
      sahne yapılmalı).
- [ ] Mobil: `MoodDetailScreen`'i aynı hiyerarşiye göre yeniden kur
      (şu an kapak bile yok — yalnız eyebrow/title/tagline metni).
- [ ] Üç yüzey arası tutarlılık testi/nöbetçi (ör. ortak sınıf/stil
      kontratı) eklenmeli mi, karar iş sırasında netleşir.


### 🔴 FAZ DASHBOARD-PERFORMANS — 8 rotanın 8'i LCP eşiği üstünde

Eşik **2.500 ms**, hiçbir rota geçmiyor. İki tur düzeltme uygulandı
(10 Ağu: P0.1 `/taste` · P0.2 `/dashboard` · 11 Ağu: 5 düzeltme daha) →
`[decisions/p0-lcp-kok-neden-olcumu.md](../decisions/p0-lcp-kok-neden-olcumu.md)`

📄 **11 Ağu kimlikli tur** (`lighthouse/11-08-2026/`, 8 rota) — ortak kök
neden bulundu: `PhasePanel` (Supabase client) her dashboard sayfasında
render ediliyordu, paylaşılan chunk 8 rotanın hepsinde 800-1100ms scripting
yiyordu → `next/dynamic(ssr:false)` ile ertelendi. Ayrıca `/profile`
(en kötü skor 0.46), `/gecmis` (LCP 8.7s), `/recap` (LCP 8.6s), landing
için ayrı kök nedenler bulunup düzeltildi (ayrıntı `logs/2026-08-11.md`).

- [ ] 🔴 **Kimlikli yeniden ölçüm** — 11 Ağu'daki 5 düzeltme kod tarafında
      doğrulandı (build+test), ama **canlı LCP/TBT rakamları henüz
      ölçülmedi**. Efendim'in tarayıcı erişimi gerekiyor
      (`lighthouse/11-08-2026/` gibi gizli sekmede kimlikli tur).
- [ ] **P0.3 — TBT 770–1.620 ms** (eşik 200 ms) — yukarıdaki düzeltmeler
      sonrası yeniden ölçülecek, ayrı madde olarak takip edilmeyecek.
- [ ] **Kabul:** 4x CPU + Slow 4G'de LCP < 2.500 ms (3 tur, medyan)



### ⏸ CSP nonce — Efendim'in kararı bekliyor

`next.config.ts:11` → nonce **2026-07-08'de denenmiş**, Next 16'nın hydration
script'lerine uygulanamamış, **tüm client bileşenler donmuş**. Next 16.2.9'da
altyapı var (`get-script-nonce-from-header.js`) ama nonce **istek başına**
üretilmeli → statik başlık middleware'e taşınmalı = mimari değişiklik.
Yanlış giderse production beyaz ekran.

- [ ] Efendim kararı: ayrı faz olarak, tam doğrulamayla yapılsın mı?

### 🗄 FAZ DB-INDEX — kalan tek madde

📄 Denetim raporu: `[decisions/veritabani-index-denetimi-2026-08-10.md](../decisions/veritabani-index-denetimi-2026-08-10.md)`

- [ ] ⏸ **E5 —** `artist_idf.listener_count` index'i **BEKLESİN.**
      %99,7 sıralı tarama, ama bu kolon `rare_overlap` kaldırıldığı için
      gereksizleşmiş olabilir. Önce **kullanımı ölçülmeli** — yoksa ölü
      index eklenmiş olur.

🚫 "Kullanılmayan index temizliği" bizde iş DEĞİL (15 index'in hepsi
≤16 KB, 9'u primary key, toplam kazanç ~24 KB).
🚫 `CREATE INDEX CONCURRENTLY` kullanılmayacak — Supabase migration'ları
transaction'da koşar, orada çalışmaz.

### Katalog tür kapsaması — ikinci kaynak kararı (Efendim)

2.064 track (**katalogun %6,5'i**, 9 kullanıcı, dinlemelerin %2,7'si)
türsüz. Bunlar Deezer'da **aranıp bulunamadı** — eşik sorunu değil,
kaynak sorunu; eşiği düşürmek geri getirmez.

- [ ] **Karar:** ikinci tür kaynağı (Last.fm / MusicBrainz) eklensin mi?
      Yeni dış bağımlılık → §6 "dur ve sor".

### FAZ ADMIN-GÖRÜNÜRLÜK v3 — Railway servis durumu

> v1 (`system_logs` hata akışı) ve v2 (22 cron envanteri) canlıda.

- [ ] **v3** — deploy state, crash, son log satırı.
      `RAILWAY_TOKEN` `.env.local`'de hazır; §1.6 gereği **okuma-yalnız**.

### Görsel doluluğu — izleme (kod tamam, iş yok)

Son ölçüm (2026-08-06): kapak **%17,9** · sanatçı **%6,2**. Dolum doğru
sırayla çalışıyor; Spotify Dev Mode tavanı yüzünden yavaş.
**İş yok, yalnız periyodik ölçüm.**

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
- **ISRC Katman 2 kalanı** — Deezer'da olmayan ~%63'e Spotify tekil uç + `/track/isrc:`

---



## ⚙ MANUEL / EFENDİM'E BAĞLI İŞLER

> Bunlar kod değil; Efendim'in panelden/hesaptan yapması gereken işler.

- [ ] ⏸ **Yankı'nın Spotify e-postasını öğren + allowlist'e ekle** — Efendim
      *"sonra hatırlat"* dedi (2026-08-10), tetik Efendim'de. Panelde
      `yankiboran06@gmail.com` yazıyor ama Spotify tanımıyor; hesap **başka
      bir e-postaya** kayıtlı olabilir (Facebook/Apple girişi). Kapasite
      müsait (2/5). Çözülene dek Yankı'nın playlist + canlı takibi ölü.
- [ ] **Auth "leaked password protection"** — yalnız Supabase dashboard'dan
      açılır.
- [ ] ⏸ **SMTP → Resend** — Efendim bekletiyor (Gmail SMTP geçici iş görüyor).
      SMTP gelince KVKK export'u maile bağla + otomatik ZIP.
- [ ] **`rosso-admin` dağıtım dalı kanıtlanmadı** — ayrı Vercel projesi,
      son 4 dağıtımı SKIPPED (o commit'lerde `apps/admin` değişmemişti,
      normal). Bir sonraki `apps/admin` değişikliğinde dağıtımın gelip
      gelmediği kontrol edilmeli.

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

