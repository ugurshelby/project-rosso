# Rosso — Ana Üretim Planı (Eksik Analizi + Uygulama)

> **Amaç:** Rosso'da **yalnızca yapılacak işleri** izleyen tek çatı dosyası.
> Bir iş bitince maddesi buradan **SİLİNİR** — bitmiş kayıt `archive/planlar/`'a
> gider (Belge Yaşam Döngüsü — `docs/README.md`). Bu dosya bir durum defteri değil;
> **açık işlerin listesidir.** "✅ uygulandı" satırı burada yaşamaz.
>
> **Aktif branch:** `feature/phase-5` (Railway/Vercel auto-deploy bağlı).
> **Son ölçüm:** 2026-08-02 — plan **koda/canlıya karşı tarandı** (§6.1: belgedeki
> maddeye güvenme, yeniden ölç). **Beş P0/P1 maddesi ölçümde ZATEN ÇÖZÜLÜ çıktı**
> ve plandan silindi: playlist cron 403 guard'ı (`skipped_users:1` ile canlıda
> doğrulandı) · `spotify_user_id` dolumu (Ferzan'ınki yazılmış) · AUTO-PL Ocak
> notu (`auto-playlist-rule.tsx:59`) · AUTO-PL kapsam (yalnız 2 varyant çıkıyor) ·
> sidebar amblemi (`.logoMark`). **FAZ PAKET 7/7** de arşive taşındı.
> Yeni biten: **ADMIN-GÖRÜNÜRLÜK v1**.
>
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
> önce felsefe süzgeci. Tam metin: [`../vision/kuzey-yildizi.md`](../vision/kuzey-yildizi.md).

---

## 🔴 P0 — ŞU AN AÇIK, ÖLÇÜLMÜŞ İŞLER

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
- [x] ✅ **v1 — `system_logs` hata akışı panelde** (2026-08-02). Sistem
      sayfasının EN ÜSTÜNDE: `operation + error_code` ile gruplanmış hata
      listesi, tekrar sayısı, **etkilenen kullanıcı sayısı**, son görülme.
      Sıralama: önce ciddiyet, sonra TAZELİK (çok tekrarlayan ama durmuş bir
      sorun, yeni başlayanın üstünde durmasın). Sorgu patlarsa "hata yok"
      DEMEZ — panelin kör olduğunu söyler. 8 test, sabotajla doğrulandı.
      ⚠ Ölçüm: 7 günde **331 kayıt**, 14 farklı sorun. En büyüğü Yankı'nın
      allowlist 403'ü — **126 kez**.
- [x] ✅ **v2 — Tüm cron'lar tek tabloda** (2026-08-06). `/admin/platform-sync`
      sayfasına **tam envanter** tablosu eklendi: her tür + durum + son çalışma
      (mutlak saat *ve* "N saat önce") + **son hata mesajı**.

      ⚠ **Ölçüm planı düzeltti:** plan "16 tür" diyordu, canlıda **22 tür** var.
      Panel yalnız **7'sini** izliyordu (`TRACKED_RUN_TYPES` seçkisi).
      Görünmeyenler arasında 7 paket cron'u, `recap_refresh`, `match_batch`,
      `account_purge` vardı — biri ölse panelde hiçbir iz olmazdı.

      Liste **dinamik**: yeni bir cron türü eklendiğinde panel kendiliğinden
      görür, kod değişikliği gerekmez. Son hata ayrı aranıyor — son tur
      başarılı olsa bile "arada patlıyor" durumu görünsün.

      2 test eklendi (admin 45 → 47): seçki değil tam envanter döndüğü ·
      her tür için tek satır (en son koşum) geldiği.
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

- [x] E-posta adımı **uygulandı (2026-08-06)** — OAuth dönüşünde ayrı ekran
      DEĞİL, `/settings/platforms`'taki bekleme uyarısının içinde inline form.
      Gerekçe: ayrı adım OAuth akışını böler; kullanıcı zaten "sıradasın"
      notunu okuduğu yerde soruluyor, bağlam kaybı yok.
- [x] Girilen adres `spotify_allowlist_requests.spotify_email`'e yazılır
      (`src/lib/spotify/eposta-action.ts`). ⚠ `status`'a DOKUNULMAZ — onay
      Efendim'in kararı, kullanıcı kendini onaylayamaz.
- [x] `/v1/me` başarılıysa sorulmaz: `spotifyEpostasiBiliniyorMu()` kapısı
      (4 test). E-posta doluysa form hiç render edilmez.
- [x] Geriye dönük: Ferzan yeniden bağlanınca dolar; ek olarak artık **elle
      de girebiliyor** — yeniden bağlanmayı beklemeye gerek yok.

**Canlı ölçüm (2026-08-06):** 3 kayıttan **2'sinde `spotify_email` NULL**,
biri `pending`. Yani Efendim'in Dashboard'a ekleyeceği adres hiçbir yerde
yoktu; kullanıcı sırada kalıyor, sebebi görünmüyordu.

### Görsel doluluğu — ✅ öncelik uygulandı, dolum sürüyor (izleme)
Sıralama düzeltildi: **0147** (sanatçı) + **0148** (track kapağı) recap
ağırlığına göre "kullanıcının gördüğü önce" doldurur. 0148 ayrıca ağır bir
performans tuzağını kapattı (3.057 ms → **70 ms**). Plan
[`archive/planlar/01-dinleme-gecmisi-sayfasi-TAMAMLANDI.md`](../../archive/planlar/01-dinleme-gecmisi-sayfasi-TAMAMLANDI.md)'e taşındı.
- [ ] **Birkaç gün sonra ÖLÇ:** öncelikli küme doldu mu, sonraki aşamaya geçildi
      mi? Başlangıç: kapak %8 · sanatçı %2,3. (Dev Mode tavanı → yavaş ama doğru sırayla.)

---

## 🟡 P1 — TASARIM/KARAR VERİLDİ, KOD BEKLİYOR

### FAZ UI-REVISION — çoğu uygulandı, 2 kalem Efendim'de (2026-08-02)

> Plan: [`ui-revision-plan.md`](ui-revision-plan.md)
> Kapsam: landing vitrin · auth · taste Genre DNA · settings hesap · data
> Spotify · mesajlaşma mobil · playlist kütüphane · recap story-deck ·
> journey podyum/shift/finale

**Biten:** B-1 · C-1 · D-1 · E-1,2 · F-0,1,2 · G-0..4 · H-0,3,4 · I-0..4 ·
A-0.2, A-0.3, A-1, A-3, A-5, A-6 → `logs/2026-08-02.md`

**Kalan (ikisi de Efendim'in kararına bağlı):**

1. **A-FAZ 0.1 / 2 / 4 — avatar varlıkları.** Repoda gerçek profil fotoğrafı
   yok; vitrin avatar yerine vibe kartı kullanıyor — planın kuzey yıldızı
   #3'ünün doğrudan ihlali. 4 avatar dosyası gerekiyor, görsel üretilemez.
   Keşfet ve Profil/Mesajlar mockup'ları buna bağlı.
2. **H-FAZ 1 — manifesto kart 2.** Planın kendi onay kapısı: A/B/C yaratıcı
   yön seçimi Efendim'de.

Ayrıca **görsel doğrulama** bekliyor (§5.2): uygulanan tüm yüzeyler Efendim'in
ekran görüntüsüyle denetlenecek.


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

#### ✅ Açık madde 2 — Recap arşiv katmanlaması → **UYGULANMIŞ** (2026-08-06 ölçümü)
Spec: *"arşiv düz monoton liste olmamalı; yıllık recap'ler poster kartları,
aylık'lar kompakt rozet/filmstrip"*.

⚠ Bu madde **bayattı**: "ikisi de aynı kart" ölçümü artık geçerli değil.
`ArchiveByYear` bileşeni (`archive-by-year.tsx`) yıl bölümlerine ayırıyor:
- [x] Yıllık = geniş poster kart (`.yearlyArchiveCard`, tam genişlik + eyebrow)
- [x] Aylık = kompakt bento ızgara (`.archiveBento` / `.archiveBentoCard`)
- [x] Dönemsel ayırıcılar — `.yearRule` yıl başlıkları arasında

Ayrıca veri yetersiz yıllarda placeholder gösterilmiyor (yalnız içinde
bulunulan yıl "henüz hazırlanacak" der) — spec'in ötesinde bir incelik.

#### Açık madde 3 — Landing "WOW" ritmi ve Wrapped vurgusu
Spec: hero sağı boş · monoton görsel ritim · Wrapped odağı sönük · kartlar düz ·
CTA/footer zayıf. Ölçüm: `(marketing)/page.tsx`'te mockup/floating/waveform izi
var ama spec'in istediği **stack kart + devasa Wrapped sahnesi** doğrulanmadı.
- [ ] Landing katmanı denetimi (§4.5: `landing-design.md` BAĞLAYICI +
      `design-taste-frontend` + `high-end-visual-design`), sonra eksikler.
- [ ] ⚠ Landing metinleri saf Spotify'a göre güncellendi (07-28) — spec'teki
      "3 platform ikonu" ifadesi ARTIK GEÇERSİZ, uygulanmayacak.

#### ✅ Açık madde 4 — Sidebar daraltılmış "R" → **KONUSUZ** (2026-08-06 ölçümü)
Spec: daraltılınca "ROSSO" tek "R"ye düşüyor, marka kimliğini zedeliyor.

⚠ Ölçüldü: dashboard kabuğunda **daraltma özelliği YOK** (`collapsed`/`daralt`
araması boş döndü). Sorun tarif edilen davranıştan doğuyordu; o davranış
mevcut değil, dolayısıyla madde de yok. İleride daraltma eklenirse bu karar
(minimal amblem vs ölçeklenen metin) o zaman verilir.

#### Açık madde 5 — Dashboard kronotip kartı (BİLİNÇLİ KALDIRILDI, karar gerek)
Spec "Platform Dağılımı yerine Kronotip kartı" istiyordu. Ölçüm:
`insights-row.tsx:62` — kart **2026-07-27'de Efendim kararıyla kaldırıldı**
(yandaki "Dinleme Ritmi" ile çakışıyordu); yerinde Platform Dağılımı donut'u
duruyor. Ama Rosso artık **saf Spotify** → donut her kullanıcıda %100 Spotify
gösteriyor, yani spec'in şikayet ettiği "ölü alan" sorunu **geri döndü**.
- [ ] Karar: donut kaldırılsın mı (saf Spotify'da içgörü sıfır), yerine ne gelsin?
      Kronotip taste'te zaten var (`heatmap-chrono`) — tekrar olmamalı.
      **ÖLÇÜLDÜ 2026-08-02:** donut `source` kırılımı gösteriyor, platform değil
      — Efendim'de `spotify_export` **%98,9** · `api_realtime` **%1,1**. Yani
      neredeyse tam daire; şikayet edilen "ölü alan" ölçümle doğrulandı.
      ⚠ Karar Efendim'in: bu bir tasarım tercihi, kendiliğinden değiştirilmedi.

      **YENİ ÖLÇÜM (2026-08-06):** kod zaten korunuyor —
      `insights-row.tsx:94` `multiPlatform ? <donut> : <DiscoverPagesCard>`.
      Yani **tek platformlu kullanıcıda donut hiç çizilmiyor**, yerine "Keşfet"
      kartı geliyor. Saf Spotify'da "ölü alan" sorunu pratikte YOK.
      Geriye yalnız şu kalıyor: donut'un `source` kırılımı (export vs realtime)
      kullanıcıya bir şey anlatıyor mu? Bu hâlâ Efendim'in kararı.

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

### ✅ FAZ ZIP-ÜRÜN — TAMAMLANDI (2026-08-02)
Altı paketin tamamı uygulandı; migration **0176-0193**. Belge arşive taşındı:
[`../../archive/planlar/zip-verisi-urune-baglama-TAMAMLANDI.md`](../../archive/planlar/zip-verisi-urune-baglama-TAMAMLANDI.md)
(☆ referans — otorite değil, sayıları yeniden ölç).

**Açık kalan tek madde — Efendim'in kararı bekliyor:**
**A13.8** (dinleme dönemi metaforu). Planın kendi şartı: *"listeningAge
algoritması çözülmeden yapılmaz."* Wrapped ham verisi
`{listeningAge: 41, windowStartYear: 2000, decadePhase: "early"}` — 41'in
ne olduğu bilinmiyor. Kendi `release_year` ortalamamızdan metafor uydurmak,
Spotify'ın söylediğinden başka bir şeyi onun diliyle söylemek olur.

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
- 🟡 **YT Music cron servislerini Railway'den sil** — ÖLÇÜM (2026-08-02):
  `ytmusic_history`/`ytmusic_liked` son kayıt **28 Tem**, artık dönmüyorlar.
  Zarar vermiyor; silme işi düşük öncelik oldu.
- 🔴 **Katalog Dolgu Cron'unu Railway panelinden sil** — işini `isrc_backfill`
  devraldı; MCP `remove_service` çalışmıyor, panelden. (`apply_catalog_backfill`
  RPC'si ISRC cron'unda KALIYOR.)
- **Auth "leaked password protection"** — yalnız Supabase dashboard'dan açılır.
- ⏸ **SMTP → Resend** — Efendim "bekletecek" dedi (Gmail SMTP geçici iş görüyor).
  SMTP gelince KVKK export'u maile bağla + otomatik ZIP.
- **`account_purge` cron servisi Railway'e kur** — ✅ ÖLÇÜM (2026-08-02): kuruldu,
  04:01'de dönüyor. (Bu satır bir sonraki temizlikte silinebilir.)

**✅ Ölçümle kapanan manuel işler (2026-08-02):** `recap_refresh` zamanlaması
ÇALIŞIYOR (1 Ağu 03:04'te döndü — "21 Tem'den beri kayıt yok" teşhisi artık
geçersiz) · Efendim'in Spotify bağlantısı yenilendi (`spotify_user_id` +
`spotify_email` doldu, canlı `/me` probu 200).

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
| `docs/vision/kuzey-yildizi.md` | Kuzey yıldızı, felsefe süzgeci |
| `docs/vision/uygulamali-vizyon.md` | UI/copy/motion uygulamalı vizyon |
| `docs/vision/gerilimler.md` | Vizyon ↔ ürün boşlukları |
| `docs/reference/teknik-mimari-referansi.md` | Stack, mimari, API yüzeyi, veri modeli |
| `docs/reference/sosyal-platform-kararlari.md` | Sosyal platform mimari kararları |
| `docs/vision/recap-journey-ilkeleri.md` | Recap & Journey ürün ilkeleri |
| `docs/design/katmanlar/recap-journey-design.md` | Recap & Journey tasarım otoritesi |
| `docs/reference/export-zip-sistemi.md` | Worker mimarisi, 3 ZIP tipi, pipeline |

> **Tamamlanmış fazların özeti** bu dosyada tutulmaz →
> [`archive/planlar/rosso-tamamlanan-fazlar-ozeti.md`](../../archive/planlar/rosso-tamamlanan-fazlar-ozeti.md).
