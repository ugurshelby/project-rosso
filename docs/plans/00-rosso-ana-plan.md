# Rosso — Ana Üretim Planı (Eksik Analizi + Uygulama)

> **Amaç:** Rosso'da **yalnızca yapılacak işleri** izleyen tek çatı dosyası.
> Bir iş bitince maddesi buradan **SİLİNİR** — bitmiş kayıt `archive/planlar/`'a
> gider (Belge Yaşam Döngüsü, project rules §4.5). Bu dosya bir durum defteri değil;
> **açık işlerin listesidir.** "✅ uygulandı" satırı burada yaşamaz.
>
> **Aktif branch:** `feature/phase-5` (Railway/Vercel auto-deploy bağlı).
> **Son ekleme:** 2026-07-29 — Efendim'in iki kesin kararı faz olarak eklendi:
> **FAZ ADMIN-GÖRÜNÜRLÜK** ("her hata panelde görülebilmeli") ve **FAZ
> SPOTIFY-EPOSTA** (bağlantıda Spotify e-postası iste). Tetikleyen canlı olay:
> `system_logs`'ta 62 hata birikmiş, panel o tabloya hiç bakmıyor; Yankı'nın
> 403'ü 29 kez tekrarlamış, kimse görmedi. Ayrıca ölçülen 2 P0 (playlist cron
> 403'te çöküyor, `spotify_user_id` dolumu) + 3 manuel iş eklendi. **Uygulama
> YOK — yalnız plan.**
> **Son temizlik:** 2026-07-28 — **YT Music + Apple Music + playlist taşıma
> KALDIRILDI** (plan 07, Rosso saf Spotify); ilgili tüm P0/P1/manuel maddeler
> silindi. Ayrıca eklendi/bitti: KVKK "Verilerimi talep et" export (canlı),
> `account_purge` + ZIP-sonrası anında recap/taste tetikleme, genre log(0) fix
> (0142), auth onay→/login. Her "bitti" iddiası koda/canlıya karşı ölçüldü (§1.5).

> **Kuzey Yıldızı:** *"Spotify sana ne dinlediğini gösterir. Rosso ise bunu
> dinleyen insanı anlatır."* İmza: Journey. Yeni özellik varsayılan **hayır** —
> önce felsefe süzgeci. Tam metin: [`../vision/urun-felsefesi-kuzey-yildizi.md`](../vision/urun-felsefesi-kuzey-yildizi.md).

---

## 🔴 P0 — ŞU AN AÇIK, ÖLÇÜLMÜŞ İŞLER

### FAZ PAKET — Komponent paketleri (Aşama 3) · 5/7 BİTTİ, 2 kaldı

> Otorite: [`../reference/performans-anatomisi.md`](../reference/performans-anatomisi.md) §12.4
> Yöntem kuralı: **project rules §6.1** — belgedeki sayıya güvenme, o kısmı yeniden ölç.

**Biten paketler** (hepsi canlı, doğruluk `INTERSECT` ile birebir doğrulandı):

| # | Paket | Migration | Kazanç |
|---|---|---|---|
| 1 | `journey_year_pkg` | 0159+0160 | 3303 ms → 0,128 ms |
| 2 | `user_taste_pkg` | 0161+0162 | 423 ms → 0,102 ms |
| 3 | `user_pattern_pkg` | 0163+0164 | 187 ms → 0,016 ms |
| 4 | `user_stats_pkg` | 0165+0166 | 121–1276 ms → 0,015 ms |
| 5 | `user_period_pkg` | 0167+0168 | 2211 ms → 0,012 ms |

**Dashboard artık tamamen paketlerden besleniyor** (StatBar · Dinlemelerim ·
saatlik dağılım · platform donut). `/journey`, `/taste`, `/profile` de öyle.

- [ ] 🔴 **Railway cron'ları kurulmadı — BEŞİ birden bekliyor.**
      `journey_pkg` · `taste_pkg` · `pattern_pkg` · `stats_pkg` · `period_pkg`.
      Paketler bugünkü hâllerinde **donmuş**; her gün biraz daha bayatlıyorlar.
      *Efendim 2026-07-31: "Railway hâlâ sıkıntılı" — çözülünce ilk iş bu.*
      Hepsi `python -m app.cron.<ad>`, günlük (journey aylık mantığı runner'da).
- [ ] **Paket #6 `mood_pkg`** — `/mood/[key]`, belge 1533 ms diyor (⚠ §6.1:
      önce yeniden ölç). Anahtar `user × mood` (5 sabit).
- [ ] **Paket #7 `playlist_reco_pkg`** — belge 4400 ms diyor. **Ön koşul:**
      `playlists.last_viewed_at` alanı YOK, paketle birlikte eklenecek
      (Efendim kararı: yalnız son 30 günde açılan playlist'lere paket üretilir).

⚠ **Ölçüm belgeyi her pakette düzeltti** — sayılar 14 kat abartıdan 2 kat
eksiğe kadar sapıyordu; iki pakette sözleşmedeki **anahtar** yanlıştı
(`p_source` / dönem parametresi gözden kaçmış). Kalan iki pakette de aynısı
beklenmeli.

### FAZ ADMIN-GÖRÜNÜRLÜK — "Her hata panelde görülebilmeli" (Efendim kararı, 2026-07-29)

> Efendim: *"Admin servisimizin göremeyeceği bir hata olması inanılmaz büyük bir
> sorun. Benim admin panelinden her şeyi görebilmem, özellikle hataları eksikleri
> görebilmem lazım ki 'aha burada bu var, bu nedir nasıl çözeriz' diyebileyim.
> Railway servisleri olsun, backend olsun, API olsun her şey her hata orada
> gözlemlenebilir olmalı."*

**Tetikleyen canlı olay (§1.5 ölçüldü):** `system_logs` tablosu 7 günde **62 hata**
biriktirmiş, admin paneli bu tabloya **hiç bakmıyor** (kod taraması: `system_logs`
admin kaynağında geçmiyor). Yankı'nın 403'ü `spotify_recently_played`'de **29 kez**
tekrarlamış (son: 2026-07-29 07:04) — kimse görmedi. `recap_refresh` cron'u 8 gündür
ölü, çünkü panelin izlediği 5 cron arasında değil.

**Panelin ölçülen kör noktaları:** `system_logs` hiç okunmuyor · 16 cron'dan yalnız
5'i izleniyor · cron'un hata gövdesi görünmüyor (yalnız "kaç saat önce döndü") ·
Railway deploy/crash durumu yok (RAILWAY_TOKEN `.env.local`'de mevcut ama kullanılmıyor).

§1.7 gereği katman katman — her katman kendi başına doğrulanır:
- [ ] **v1 — `system_logs` hata akışı panelde.** Son hatalar, tekrar sayısı,
      severity/operation filtresi. *En büyük kazanç, en küçük iş; tek başına
      bugünkü olayı görünür kılardı.*
- [ ] **v2 — Tüm cron'lar tek tabloda** (5 değil, `pipeline_runs`'taki 16 tür) +
      her birinin son hata mesajı + beklenen tur aralığına göre ölü/sağlıklı damgası.
- [ ] **v3 — Railway servis durumu** (deploy state, crash, son log satırı).
      Token hazır; §1.6 gereği okuma-yalnız.

### FAZ SPOTIFY-EPOSTA — Bağlantıda Spotify e-postasını iste (Efendim kararı, 2026-07-29)

> Efendim: *"Kullanıcı Spotify bağlantısı yaparken önce Spotify bağlantısı için
> onay verir, sonra mail adresi istenir, ikisini de alınca 'bağlandı' deriz."*

**Kök neden (canlı ölçüldü):** Dev Mode allowlist dışındaki kullanıcıda `/v1/me`'nin
**kendisi 403** veriyor ("The user is not registered for this application") → e-postayı
öğrenmenin tek yolu kapalı. Kısır döngü: *e-posta için erişim · erişim için allowlist ·
allowlist için e-posta.* Yankı bu yüzden 28 Tem'den beri `pending`, e-postası NULL.
Kod tarafı doğru kurulmuş (`user-read-email` scope + `fetchSpotifyIdentity` +
`callback/route.ts:84` yazıyor) — eksik olan, 403 hâlinde **kullanıcıya sormak**.

- [ ] OAuth dönüşünden sonra **e-posta adımı**: "Spotify hesabının e-posta adresi"
      (Spotify → Ayarlar → Hesap'ta yazan). İkisi tamamlanmadan "bağlandı" denmez.
- [ ] Girilen adres `spotify_allowlist_requests.spotify_email`'e yazılır →
      admin panelde kopyalanabilir görünür (Efendim Dashboard'a elle ekler, B17).
- [ ] `/v1/me` **başarılıysa** e-posta zaten otomatik gelir — kullanıcıya sorma,
      yalnız 403 yolunda sor (gereksiz sürtünme yaratma).
- [ ] Geriye dönük: Ferzan (10 Tem, kod öncesi bağlanmış → `spotify_email` NULL)
      yeniden bağlanınca kendiliğinden dolar; ayrı veri işi gerekmez.

### AUTO-PL — kural motoru (kalan: UI notu + kapsam)
İndex bug'ı **çözüldü** (migration 0132) ve `auto_playlist_rules` artık **2 satır**
— kural kaydedilebiliyor. **Spotify'a playlist YAZMA da çalışıyor:** 2026-07-29
canlı ölçümde `playlists` tablosunda **74 Rosso imzalı playlist** var (2020/2025
yıllıkları 100'er şarkı, 2021 ayları 50'şer). Eski plandaki "hiç denenmedi"
maddesi **yanlıştı** — Efendim düzeltti, ölçümle doğrulandı.
- [ ] UI'da **"Ocak'ta üretilecek" notu** görünmeli — Temmuz'da yıllık kural açan
      kullanıcı "kaydettim ama boş" sanmasın (Wrapped ritmi bilinçli).
- [ ] Kapsam yalnız **aylık + yıllık**; diğer 4 kural motorda bekler, UI'ya çıkmaz.

### Playlist cron dayanıklılığı — 403 tüm turu kırıyor (2026-07-29 ölçüldü)
Erişilemeyen tek kullanıcı (Yankı, allowlist dışı) yüzünden `playlist_refresh`
cron'u **çöküyor** → Ferzan'ın ve Efendim'in playlist'leri de tazelenmiyor.
Railway log: `Crashed` · `/me` 403 → `/me/playlists` 403 → tur biter.
Kodda liste bazlı 403 guard'ı var (B1/B6) ama **kullanıcı seviyesindeki**
`/me/playlists` 403'ü yakalanmamış.
- [ ] 403 → kullanıcıyı atla, turu sürdür, `skipped` olarak raporla.
      *Yankı'nın e-postasından bağımsız; sebep ne olursa olsun doğru davranış.*
- [ ] Aynı kusur `spotify_recently_played`'de de var mı — ölç (29 hata kaydı).

### `spotify_user_id` dolumu — gereksiz `/v1/me` isteği (küçük, §1.6)
Ferzan'ın `spotify_user_id`'si NULL olduğu için cron **her turda** fazladan bir
`/v1/me` atıyor; oysa çağrı başarılı, sonucu yazılabilir. Ölçülen gerçek ID:
`9vrq6p8v8xevf1lwwj4k213vc`.
- [ ] `/me` başarılıysa `spotify_user_id`'yi kaydet, bir daha sorma.

### Görsel doluluğu — ✅ öncelik uygulandı, dolum sürüyor (izleme)
Sıralama düzeltildi: **0147** (sanatçı) + **0148** (track kapağı) recap
ağırlığına göre "kullanıcının gördüğü önce" doldurur. 0148 ayrıca ağır bir
performans tuzağını kapattı (3.057 ms → **70 ms**). Plan
[`archive/planlar/01-dinleme-gecmisi-sayfasi-TAMAMLANDI.md`](../../archive/planlar/01-dinleme-gecmisi-sayfasi-TAMAMLANDI.md)'e taşındı.
- [ ] **Birkaç gün sonra ÖLÇ:** öncelikli küme doldu mu, sonraki aşamaya geçildi
      mi? Başlangıç: kapak %8 · sanatçı %2,3. (Dev Mode tavanı → yavaş ama doğru sırayla.)

---

## 🟡 P1 — TASARIM/KARAR VERİLDİ, KOD BEKLİYOR

### FAZ BUG-SPEC-KALAN — bug/hata raporunun açık maddeleri (2026-07-29 ölçüldü)

> Kaynak: [`archive/spec-tasarim/bug-error-mistake-report-UYGULANDI.md`](../../archive/spec-tasarim/bug-error-mistake-report-UYGULANDI.md)
> (referans, otorite değil). Belgedeki ~25 madde + 12 görev promptu **koda karşı
> tek tek ölçüldü** — "UYGULANDI" damgası çoğunda DOĞRU çıktı. Aşağıdakiler
> ölçümde **gerçekten açık** bulunanlar; damgaya değil koda bakılarak yazıldı.

**Ölçümde ZATEN ÇÖZÜLÜ çıkanlar (yeniden yapılmayacak):** geri butonu · dinleme
ritmi grafiği · son-güncelleme metriği · erken recap guard'ı · filtre skeleton ·
ayarlar ikonu offset · AccountSummary · sabitlenmiş liste grid · playlist sıralama
boşluğu · playlist hero · otomasyon grid · sync-rules kimliği · kişisel bilgi
sihirbazı · palet duplikasyonu · admin jobs pagination + danger zone · KVKK export +
30 gün soft-delete · SSR streaming/Suspense · **auth iki-sütun** (`AuthShell` tüm
sayfalarda, `forgot-password` dahil — sol panel kaybolmuyor).

#### Açık madde 1 — Taste kimlik detay paneli (drawer) YOK
Spec 3 ayrı görev promptunda "kartlardan birine tıklayınca `backdrop-blur-xl`
detay paneli açılsın" diyordu. Ölçüm: `src/components/taste/` altında drawer
bileşeni yok; `taste/page.tsx:130`'da yalnız *yorum* olarak "Modal açılıyor
(drawer deseni)" yazıyor.
- [ ] Karar: Modal deseni yeterli mi, yoksa spec'teki drawer yazılacak mı?
      *(Efendim'in taste kimlik bölümü 2026-07-28'de yeniden düzenlendi —
      IdentityTriptych silindi, tam-genişlik bölümlere dönüldü. Drawer isteği o
      düzenle çelişebilir; önce bu netleşmeli.)*

#### Açık madde 2 — Recap arşiv katmanlaması (yıllık poster vs aylık kompakt)
Spec: *"arşiv düz monoton liste olmamalı; yıllık recap'ler poster kartları,
aylık'lar kompakt rozet/filmstrip"*. Ölçüm: `recap/page.tsx` 102 satır, yıllık/
aylık ayrımı var ama **görsel boyut/prestij farkı yok** — ikisi de aynı kart.
- [ ] Yıllık = geniş poster kart · Aylık = kompakt gruplanmış ızgara.
- [ ] Dönemsel ayırıcılar + edebi başlıklar (`yaratici-vizyon-ui-copy.md` §8 tonu).

#### Açık madde 3 — Landing "WOW" ritmi ve Wrapped vurgusu
Spec: hero sağı boş · monoton görsel ritim · Wrapped odağı sönük · kartlar düz ·
CTA/footer zayıf. Ölçüm: `(marketing)/page.tsx`'te mockup/floating/waveform izi
var ama spec'in istediği **stack kart + devasa Wrapped sahnesi** doğrulanmadı.
- [ ] Landing katmanı denetimi (§4.5: `landing-design.md` BAĞLAYICI +
      `design-taste-frontend` + `high-end-visual-design`), sonra eksikler.
- [ ] ⚠ Landing metinleri saf Spotify'a göre güncellendi (07-28) — spec'teki
      "3 platform ikonu" ifadesi ARTIK GEÇERSİZ, uygulanmayacak.

#### Açık madde 4 — Sidebar daraltılmış "R" harfi
Spec: daraltılınca "ROSSO" tek "R"ye düşüyor, marka kimliğini zedeliyor.
- [ ] Minimal amblem mi, ölçeklenen metin mi — karar + uygulama. *(Ölçümde
      `src/components/layout/sidebar.tsx` bulunamadı; bileşen yolu önce tespit
      edilmeli — dosya taşınmış olabilir.)*

#### Açık madde 5 — Dashboard kronotip kartı (BİLİNÇLİ KALDIRILDI, karar gerek)
Spec "Platform Dağılımı yerine Kronotip kartı" istiyordu. Ölçüm:
`insights-row.tsx:62` — kart **2026-07-27'de Efendim kararıyla kaldırıldı**
(yandaki "Dinleme Ritmi" ile çakışıyordu); yerinde Platform Dağılımı donut'u
duruyor. Ama Rosso artık **saf Spotify** → donut her kullanıcıda %100 Spotify
gösteriyor, yani spec'in şikayet ettiği "ölü alan" sorunu **geri döndü**.
- [ ] Karar: donut kaldırılsın mı (saf Spotify'da içgörü sıfır), yerine ne gelsin?
      Kronotip taste'te zaten var (`heatmap-chrono`) — tekrar olmamalı.

#### Açık madde 6 — ZIP verilerinin ürüne bağlanması
Spec: hesap/teknik log ZIP'leri DB'ye işlendi ama hangi ekranda kullanılacağı
bağlayıcı karara bağlanmadı. **Bu madde zaten `FAZ EXPORT-ENTEGRASYON`'da (P2)
izleniyor** — burada tekrar açılmadı, oraya bakılır.

### FAZ MOBIL-V1 — kalan işler → [`05-mobil-v1-teknik-plan.md`](05-mobil-v1-teknik-plan.md)
Uygulama canlı (Expo SDK 54, 5 sekme, gerçek RPC). Kalan: **M8 APK build**
(Efendim'in EAS hesabı) · **Playlist + Ayarlar ekranları yazılmamış** (2026-07-29
ölçüldü — "kod %100 bitti" damgası yanlıştı) · **kalıcı offline cache** yok ·
recap story-deck kalan kartları. Detay alt planda.

### FAZ UI-4 — Playlist sayfası hero (kalan)
Stil kararı verildi ("Sakin Dev" + "Sessiz Şerit" — başlık 72px, sayılar sessiz
şerit; yeni font/renk YOK).
- [ ] Hero: "Sakin Dev" + "Sessiz Şerit" uygulaması.
      _(`/migrate` → `/playlists` birleştirme 2026-07-27'de bitti: sayfa
      permanentRedirect'e çevrildi. Taşıma zaten MigratePanel ile /playlists
      içindeydi; /migrate terk edilmiş ikinci giriş noktasıydı — §1.5 ölçüldü.)_

### FAZ P6.9/P6.10 — Taste kademeli açılım + L3 seviye UI
P6 çekirdeği canlı. Kalan: kademeli açılım UI (GenreDNA "hesaplanıyor %X", L1
kilitli-önizleme), L3 seviye atlama kutlaması. Efendim görsel onayı bekliyor.
Detay: `docs/reference/sosyal-platform-kararlari.md` MODÜL 1.

---

## 🔵 P2 — TASARIM AŞAMASINDA (henüz kod yok)

### FAZ AUTO-PL-V2 — Yıllık motor genişletme
Yıllık motor (`top_year`) zaten canlı ve doğru. Genişletme işi:
- [ ] `top_year` "yalnız Ocak" — yıl ortasında açan kullanıcı Ocak'a dek üretim
      görmez (Efendim kabul etti; UI notu telafi eder — bkz. AUTO-PL P0).

### FAZ EŞLEŞME-V2 — Üç kulvar sıralama + gelişmiş filtreler
Kulvarlar (Şu An / Değişmeyenler / Nadir-Ortak) ayrı sıralanacak, ortalama
alınmayacak. Filtreler (yaş/şehir/cinsiyet/ilgi, ters-ilgi dahil) öneri motoruyla
aynı altyapıyı paylaşacak.
- [ ] Önce mevcut motoru canlı ölç (`pair_match_score`, `get_match_slots`).
- [ ] Üç kulvar ayrı sıralama tasarımı → onay → kod.

### FAZ ZIP-ÜRÜN → [`02-zip-verisi-urune-baglama.md`](02-zip-verisi-urune-baglama.md)
**Kararlar KAPANDI (2026-07-29), kod bekliyor.** Sıra **kronolojik ve bağlayıcı**:
**P0 FAZ KİLİDİ** (ilk adım — DB'den faz hesabı + capabilities + UI guard +
bilgilendirme paneli) → P1 Playlist&Beğeni → P2 Taste → P3 Journey → P4 Worker →
P5 Motor → P6 Recap v2. P0 bitmeden diğerleri başlamaz.

4 katman test matrisi **canlıda hazır**: uguracielma1@=Faz1 · Ferzan=Faz2
(override ile, **veri silinmeden**) · Yankı=Faz3 · Efendim=Faz4.
⚠ Faz 4 verisi bugün **tek kullanıcıda** — A4 eşikleri yeniden kalibre edilmeli.
Gerekçe arşivi: [`../reference/zip-verisi-karar-gerekceleri.md`](../reference/zip-verisi-karar-gerekceleri.md)

### FAZ ADMIN-V2 — Kontrol kulesi
Rosso çökse bile admin ayakta kalmalı (ayrı hata sınırları), ölçeklenebilir
kullanıcı/iş/hata görünürlüğü. Uzun vadeli.

### FAZ GÜVENLİK-FABLE5 — Reverse-engineering + kırılganlık testi
Backend + dış servisler (SMTP, KVKK) oturunca sertleştirme turu.

### Ertelenenler (yeni bağımlılık/onay bekliyor)
- **9:16 Recap export/paylaşım** — yeni npm bağımlılığı; "çok yakında" toast korur.
- **Yıllık recap 14 karta genişletme** — şu an 10 kart hedefli; Seasons+Evergreen v1.1.
- **ISRC Katman 2 kalanı** — Deezer'da olmayan ~%63'e Spotify tekil uç + `/track/isrc:`.

---

## ⚙ MANUEL / EFENDİM'E BAĞLI İŞLER

> Bunlar kod değil; Efendim'in panelden/hesaptan yapması gereken işler.

- 🔴 **Yankı'nın Spotify e-postasını öğren + allowlist'e ekle** (2026-07-29).
  Panelde `yankiboran06@gmail.com` yazıyor ama Spotify tanımıyor ("The user is
  not registered") — Spotify hesabı **başka bir e-postaya** kayıtlı (Facebook/
  Apple ile giriş olabilir). Yankı'dan: Spotify → Ayarlar → Hesap'taki adres.
  Kapasite müsait (2/5). Bu çözülene dek Yankı'nın playlist + canlı takibi ölü.
- 🔴 **`recap_refresh` cron'una Railway'de zamanlama** — servis var, kod doğru,
  ama `pipeline_runs`'ta **21 Tem'den beri tek kayıt yok** (deploy log'u da boş).
  Zamanlama alanı gerçekten kayıtlı değil; `0 3 * * *` tekrar kontrol edilmeli.
- 🔴 **YT Music cron servislerini Railway'den sil** — Rosso saf Spotify oldu ama
  `ytmusic_history` + `ytmusic_liked` hâlâ gece dönüp hata yazıyor (system_logs'ta
  24 kayıt).
- 🔴 **Katalog Dolgu Cron'unu Railway panelinden sil** — işini `isrc_backfill`
  devraldı; MCP `remove_service` çalışmıyor, panelden. (`apply_catalog_backfill`
  RPC'si ISRC cron'unda KALIYOR.)
- **Auth "leaked password protection"** — yalnız Supabase dashboard'dan açılır.
- ⏸ **SMTP → Resend** — Efendim "bekletecek" dedi (Gmail SMTP geçici iş görüyor).
  SMTP gelince KVKK export'u maile bağla + otomatik ZIP.
- **`account_purge` cron servisi Railway'e kur** — modül hazır (2026-07-28), 30
  gün dolan soft-delete hesapları siler. Env: SUPABASE_URL + SERVICE_ROLE_KEY.

---

## 🧰 TEKNİK BORÇ (tetikleyici olay bekliyor, kendiliğinden dokunma)

| Madde | Tetik |
|---|---|
| `rules.py::nostalgia` bug'lı (`top_year` ile aynı sorgu, "ilk duyulan" değil) | `nostalgia` UI'ya çıkmadan önce |
| ISRC Aşama C hasadı — 3.752 track'in `catalog_backfill_at` damgası | Efendim damga temizliği onayı |
| SBA-6 kaydedilen playlist'ler (owner filtresi) | Spotify Extended Access veya yeni ürün fikri (Efendim "dokunmayalım") |
| Spotify Extended Access başvurusu | İlk 10 gerçek kullanıcı |
| TimescaleDB geçişi | `play_events` 10M+ satır |
| CI/CD migration otomasyonu | GitHub Actions billing çözülünce |
| Railway çoklu replica | Concurrent kullanıcı yükü |
| AcoustID entegrasyonu | Entity resolution son çare |

---

## 📚 REFERANS DOSYALAR (otorite — bağlayıcı bilgi)

| Dosya | İçerik |
|---|---|
| `docs/design/rosso-design-system.md` | Rosso özgü token, Bento, motion |
| `docs/vision/urun-felsefesi-kuzey-yildizi.md` | Kuzey yıldızı, felsefe süzgeci |
| `docs/reference/teknik-mimari-referansi.md` | Stack, mimari, API yüzeyi, veri modeli |
| `docs/reference/sosyal-platform-kararlari.md` | Sosyal platform mimari kararları |
| `docs/reference/recap-journey-backend-mimarisi.md` | Recap & Journey modül kararları |
| `docs/reference/export-zip-sistemi.md` | Worker mimarisi, 3 ZIP tipi, pipeline |

> **Tamamlanmış fazların özeti** bu dosyada tutulmaz →
> [`archive/planlar/rosso-tamamlanan-fazlar-ozeti.md`](../../archive/planlar/rosso-tamamlanan-fazlar-ozeti.md).
