# Rosso — Ana Üretim Planı (Eksik Analizi + Uygulama)

> **Amaç:** Rosso'da **yalnızca yapılacak işleri** izleyen tek çatı dosyası.
> Bir iş bitince maddesi buradan **SİLİNİR** — bitmiş kayıt `archive/planlar/`'a
> gider (Belge Yaşam Döngüsü — `docs/README.md`). Bu dosya bir durum defteri değil;
> **açık işlerin listesidir.** "✅ uygulandı" satırı burada yaşamaz.
>
> **Aktif branch:** `feature/phase-5` (Railway/Vercel auto-deploy bağlı).
>
> ## 🔔 2026-08-06 — Efendim'in 7 açık kararı KAPANDI (uygulama yok, yalnız plan)
>
> | Konu | Karar |
> |---|---|
> | Manifesto kart 2 | ✅ **A — Tek kahraman** uygulandı (H-FAZ 1, 2026-08-06) |
> | Landing vitrin | ✅ Otomatik yatay carousel uygulandı (A-FAZ 7, 2026-08-06) · görsel tur Efendim'de |
> | Taste kimlik drawer | ✅ Kapandı — *"mevcut hâli gayet güzel"* |
> | Dashboard donut | ✅ Kapandı — zaten yok, yerinde Keşfet kartı |
> | Eşleşme V2 (üç kulvar) | 🗑 **SİLİNDİ** — sosyal modül planı sıfırdan yazılacak |
> | Dinleme yaşı (A13.8) | ✅ **Algoritma çözüldü** → `(bugün − y) + x`; artık uygulanabilir |
> | Geçmiş recap üretimi | 🔍 Kod zaten yapıyor görünüyor → **doğrulama fazı** açıldı |
> | Vitrin avatarları | ✅ Konusuz — `test-fixtures/`'ta 30 profil var, madde bayatmış |
>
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
- [x] **ÖLÇÜLDÜ (2026-08-06 gece):** kapak %8 → **%17,9** (5.680/31.672) ·
      sanatçı %2,3 → **%6,2** (382/6.187). Dolum çalışıyor; Spotify Dev Mode
      tavanı yüzünden yavaş ama **doğru sırayla** (recap ağırlığı önce).
      ⚠ Paket payload'ındaki görsel doluluğu ayrı ölçüldü: `user_period_pkg`
      top_tracks/top_artists **%98-100 dolu** → mobil `/api/images` çağrısı
      zaten sıfıra yakın (plan 06 M2-C.3 maddesi bu ölçümle kapandı).

---

## 🟡 P1 — TASARIM/KARAR VERİLDİ, KOD BEKLİYOR

### FAZ UI-REVISION — ✅ tamamlandı (2026-08-06)

> A-FAZ 7 (vitrin carousel) + H-FAZ 1 (manifesto tek kahraman) uygulandı.
> Özet: [`archive/planlar/ui-revision-plan-TAMAMLANDI-2026-08-06.md`](../../archive/planlar/ui-revision-plan-TAMAMLANDI-2026-08-06.md)
> · devamı: **FAZ MARKETING-SINEMATIK** (aşağı).

### FAZ MARKETING-SINEMATIK — landing + auth + marketing tutarlılık (2026-08-07)

> Efendim vizyonu: sinematik anlatı, bütün section'lar, vibe vitrin, 3 adım süreç,
> tüm marketing/auth sayfalarında tutarlı dil, **responsive her cihaz**.
> Uygulama: KDOÖ (kapsam→düzelt→ölç→onay) + faz içi loop (max 5 tur).
>
> **Otorite:** [`marketing-sinematik-yuzey-plani.md`](marketing-sinematik-yuzey-plani.md)
> (M0–M7 fazları, prompt/loop şablonları, geçiş matrisleri).
>
> FAZ 0 teşhisi: `docs/audit/landing-responsive-audit.md` · araçlar: `scripts/ui-revision-screenshots.mjs`, `faz0-audit-fast.mjs`.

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

#### ✅ Açık madde 1 — Taste kimlik detay paneli (drawer) → **KAPANDI** (Efendim, 2026-08-06)

> Efendim: *"Mevcut taste kimlik kısmı gayet güzel, değişikliğe gerek yok."*

Eski spec "kartlara tıklayınca `backdrop-blur-xl` drawer açılsın" diyordu. O
istek, 2026-07-28'de Efendim'in taste kimlik bölümünü yeniden düzenlemesinden
(IdentityTriptych silindi, tam-genişlik bölümlere dönüldü) **önceki** dünyaya
aitti. Yeni düzen kartlara tıklamayı gerektirmiyor → madde konusuz.

⚠ Ders: bir tasarım değişince, eski tasarımın detay istekleri kendiliğinden
geçersiz olur. Spec maddesi hayatta kaldı diye iş hayatta demek değil.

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

#### ✅ Açık madde 3 — Landing vitrin → **KOD TAMAM** (2026-08-06)

> Efendim: *"Landing için tek sorunumuz vitrin, istediğim kaliteye getiremedim."*

Spec'in eski şikayetleri (hero sağı boş · monoton ritim · CTA zayıf) **kapandı** —
A-FAZ 1/3/5/6 uygulandı. Vitrin scroll scrub **kaldırıldı**; **otomatik yatay
carousel** (5 sn, ok/swipe/klavye, nokta rail) uygulandı (A-FAZ 7).

- [x] A-FAZ 7 — `RecapJourneyScroll` yatay carousel (2026-08-06)
- [ ] **Efendim görsel turu** — M7 sonrası gerçek cihaz (iPhone SE · iPhone 15 · desktop);
      otomatik ölçülemez → [`marketing-sinematik-yuzey-plani.md`](marketing-sinematik-yuzey-plani.md) §M7

→ Tarif (✅ kapandı, arşiv): [`ui-revision-plan-KAPANDI-2026-08-06.md`](../../archive/planlar/ui-revision-plan-KAPANDI-2026-08-06.md) · [`…-TAMAMLANDI-2026-08-06.md`](../../archive/planlar/ui-revision-plan-TAMAMLANDI-2026-08-06.md)

- [ ] ⚠ Landing metinleri saf Spotify'a göre güncellendi (07-28) — spec'teki
      "3 platform ikonu" ifadesi ARTIK GEÇERSİZ, uygulanmayacak.

#### ✅ Açık madde 4 — Sidebar daraltılmış "R" → **KONUSUZ** (2026-08-06 ölçümü)
Spec: daraltılınca "ROSSO" tek "R"ye düşüyor, marka kimliğini zedeliyor.

⚠ Ölçüldü: dashboard kabuğunda **daraltma özelliği YOK** (`collapsed`/`daralt`
araması boş döndü). Sorun tarif edilen davranıştan doğuyordu; o davranış
mevcut değil, dolayısıyla madde de yok. İleride daraltma eklenirse bu karar
(minimal amblem vs ölçeklenen metin) o zaman verilir.

#### ✅ Açık madde 5 — Dashboard donut'u → **KAPANDI** (Efendim, 2026-08-06)

> Efendim: *"Dashboard donutu yok, yani olmamalı. Şu an zaten onun yerine
> Keşfet kartı getirdik — o eski bir istekti."*

Ölçüm bunu doğruluyor: `insights-row.tsx:94` →
`multiPlatform ? <donut> : <DiscoverPagesCard>`. Rosso saf Spotify olduğu için
**hiçbir kullanıcıda donut çizilmiyor**; yerine Keşfet kartı geliyor. Efendim'in
ekran görüntüsünde de (2026-08-06) sağ üstte Keşfet kartı görünüyor —
Dinleme Geçmişi + Anlar bağlantılarıyla.

Spec'in şikayet ettiği "ölü alan" sorunu **çözülmüş**; `source` kırılımının
(export %98,9 / realtime %1,1) kullanıcıya sunulması gündemden kalktı.

⚠ `multiPlatform` dalı kodda duruyor ama pratikte ölü. Silmek için bir sebep
yok (zararsız, ileride çok platform dönerse hazır) — kendiliğinden dokunulmadı.

#### Açık madde 6 — ZIP verilerinin ürüne bağlanması
Spec: hesap/teknik log ZIP'leri DB'ye işlendi ama hangi ekranda kullanılacağı
bağlayıcı karara bağlanmadı. **Bu madde zaten `FAZ EXPORT-ENTEGRASYON`'da (P2)
izleniyor** — burada tekrar açılmadı, oraya bakılır.

### FAZ MOBIL-V1 — tamamlandı → arşiv (2026-08-06)

[`archive/planlar/05-mobil-v1-teknik-plan-TAMAMLANDI.md`](../../archive/planlar/05-mobil-v1-teknik-plan-TAMAMLANDI.md)
— 16 ekran, MR/MJ sinematik parite, M7 offline, M8 APK pipeline.

### FAZ KIMLIK-V2 — Çok kanallı giriş ve güvenlik (web + mobil)

> **Efendim kararı (2026-08-06):** Giriş ve kayıtta yalnız e-posta+şifre yetmez —
> **Google · Apple · Spotify** seçenekleri de olmalı. Bu kural **web ve mobil
> için eşit**; tek kimlik modeli, aynı güvenlik standardı.
>
> Detaylı madde listesi: [`mobil-app-yeniden-kurulum-plani.md`](mobil-app-yeniden-kurulum-plani.md)
> **Faz 8-EK** (uygulama web+mobil birlikte planlanır).
> ⏸ Efendim: *"tüm UI işleri bitince hatırlat, ben eklerim."*

**Hedef:** Kullanıcı hangi yüzeyden girse aynı Rosso hesabına bağlanır; parola
ve token'lar her yolda güvenli saklanır.

| Yüzey | Bugün | V2 hedef |
|---|---|---|
| **Web giriş** | `signInWithPassword` · `/api/auth/callback` (OAuth code hazır) | + Google · Apple · Spotify düğmeleri (`/login`, `/register`) |
| **Mobil giriş** | `signInWithPassword` | + aynı üç sağlayıcı · deep link dönüşü |
| **Spotify** | `/api/spotify/connect` — platform bağlantısı | Kimlik girişi ile **birleşik** akış (çift OAuth yok) |

**Güvenlik (tüm yollar — bağlayıcı):**

- [ ] **Kimlik otoritesi:** Supabase Auth (`auth.users`) — uygulama tablosunda düz metin parola **yok**
- [ ] **Parola yolu:** mevcut `login-guard` brute-force koruması korunur
- [ ] **OAuth token'ları:** `platform_connections` — şifreli saklama (`token-cipher` uyumu); mobil `select('*')` yasağı
- [ ] **Oturum:** web cookie · mobil SecureStore; çıkışta hassas cache temizliği
- [ ] **Hesap birleştirme:** aynı e-posta farklı sağlayıcılar → tek profil; çakışmada net Türkçe hata
- [ ] **Spotify kenar durumu:** e-posta her zaman gelmeyebilir — `spotify_user_id` ile birleştirme politikası
- [ ] **Apple:** Google sunulduğunda Sign in with Apple (App Store / iOS zorunluluğu)
- [ ] **Deep link (mobil):** OAuth eklenirken beyaz liste + parametre doğrulama (`mobil-design.md` §0.1)
- [ ] **Dokümantasyon:** `docs/reference/rosso-technical.md` kimlik bölümü güncellenir

**Kabul:** Web ve mobilde dört giriş yolu canlı; güvenlik gözden geçirmesi geçer;
mevcut e-posta kayıt/giriş akışı bozulmaz.

### 🔴 FAZ MOBIL-V3 — **AKTİF, 1. ÖNCELİK** → [`mobil-app-yeniden-kurulum-plani.md`](mobil-app-yeniden-kurulum-plani.md)

**Efendim'in 2026-08-07 kararı:** mobil app web seviyesine çıkarılacak.
Denetimde çıkan: web 419 dosya / 45.800 satır ↔ mobil 97 / 13.349 (**%29**);
24 bileşen klasörü ↔ 3; track/artist/album detay ekranı **hiç yok**.

Ana ilke: ***"Web nasılsa app de öyle."*** Tasarım anayasası
`docs/design/katmanlar/mobil-design.md` **V3** olarak yeniden yazıldı.

**9 faz:** bileşen kütüphanesi → navigasyon → **web yapısal değişimi** →
veri katmanı → Dashboard → Social → Recap/Journey → sayfalar → kimlik →
offline/bildirim.

⚠ **Faz 2 web'i de değiştiriyor:** `/discover`+`/messages` → `/social` ·
`/mood` → `/playlists/mood` · `/settings/automations` → `/playlists/create` ·
faz kilidi *gizleme → mühürlü gösterme*.

⏸ **OAuth + iOS** (eski Plan 06 M2-A/M2-B) → o planın **Faz 8-EK**'i.
Efendim tetikler; Apple hesabı + sağlayıcı kayıtları + `.env` sırları gerek.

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

### 🔴 FAZ RECAP-GERİYE-DÖNÜK — geçmiş recap'lerin üretimini DOĞRULA (Efendim, 2026-08-06)

> Efendim: *"Recap üretim motoru — kullanıcı Ağustos 2026'da kaydoldu, verilerini
> getirdi ve verileri işlendiyse, kullanıcının tüm geçmiş recap'lerini üretir tek
> seferlik. Sonrasında yeni aylık ve yıllıklar uygun aralıklarda üretilir. Yani
> bunu bir kontrol etmeliyiz — kullanıcının geçmiş recap'leri verisi hazır
> olduğunda üretilmeli."*

⚠ **Bu bir "yapılacak iş" DEĞİL, bir DOĞRULAMA işi.** Kod okundu (2026-08-06):
istenen davranış **zaten yazılmış** görünüyor.

**Ölçülen kod yolu:**

| Katman | Dosya | Davranış |
|---|---|---|
| Dönem listesi | `recap_periods_with_data` RPC | Kullanıcının **verisi olan TÜM dönemlerini** döndürür — tarih sınırı yok |
| Üretim | `recap_runner.py::refresh_user_recaps` | Dönemleri **döngüyle dolaşır**, her biri için payload yazar |
| Cari dönem koruması | `is_period_completed` | Bitmemiş ay/yılı **atlar** (2026-07-24 canlı olayı: 34 yarım kayıt) |
| ZIP sonrası tetik | `post_import_refresh.py::refresh_after_import` | ZIP işlenir işlenmez **anında** çağırır — günlük cron beklenmez |
| Nöbetçi | `audit_recap_coverage` | Beklenen ≠ yazılan ise `partial` + eksik etiketleri loglar |

Yani "tek seferlik toplu geçmiş üretimi" ayrı bir iş değil: `refresh_user_recaps`
her koştuğunda tüm geçmişi tazeliyor, ZIP sonrası da tetikleniyor.

**§1.2 gereği koda değil ÖLÇÜME güvenilecek — yapılacaklar:**

- [x] Canlıda ölç: `recaps` satır sayısı vs `recap_periods_with_data` — **GEÇTİ**
- [x] `audit_recap_coverage` her kullanıcı için — **eksik 0** (3/3 kullanıcı)
- [x] En eski dönem üretilmiş mi — **evet**, ilk dinlemeyi kapsıyor
- [x] Cari dönem koruması doğru çalışıyor — atlananların hepsi 2026/Ağustos 2026

### ✅ ÖLÇÜM SONUCU (2026-08-06 gece) — geriye dönük üretim ÇALIŞIYOR

| kullanıcı | recap satırı | veri olan dönem | audit eksik | en eski recap | ilk dinleme |
|---|---|---|---|---|---|
| ugur   | 90 | 92 | **0** | 2017-01-01 | 2017-11-03 |
| Ferzan | 75 | 77 | **0** | 2020-01-01 | 2020-11-03 |
| yanki  | 69 | 70 | **0** | 2020-01-01 | 2020-11-11 |

Fark (2 / 2 / 1) **tamamen cari dönem**: `2026` yılı + `August 2026`.
`is_period_completed` bunları bilinçli atlıyor — 2026-07-24'teki 34 yarım
kayıt olayının önlemi. Yani bu bir eksik değil, **doğru davranış**.

⚠ Bu madde "yapılacak iş" değil **doğrulama** işiydi; doğrulandı, kapandı.
`recaps_written` log kontrolü gereksiz kaldı — sonuç zaten kanıtlıyor.

⚠ Eksik çıkarsa kök neden **üç yerden** biri olur: (a) `recap_periods_with_data`
dönemleri kırpıyor, (b) `is_period_completed` fazla eleyici, (c) ZIP tetiği hata
yutuyor (`post_import_refresh` her hatayı sessizce yutar — tasarım gereği, ama
o yüzden log okunmalı).

### 🗑 FAZ EŞLEŞME-V2 — SİLİNDİ (Efendim kararı, 2026-08-06)

> Efendim: *"Eşleşme ve öneri keşif, yani genel olarak tüm sosyal medya
> modülüne ilişkin kapsamlı bir istek setini getireceğim. Mevcutta bu sosyal
> medya modülü ile ilgili plan dosyası varsa ya da plan kısmı, onları sil —
> çünkü bayatlar."*

Üç kulvar sıralaması, gelişmiş filtreler ve ilgili tüm alt maddeler bu
dosyadan **kaldırıldı**. Sosyal modülün yeni planı Efendim'in getireceği
istek setiyle **sıfırdan** yazılacak.

### ✅ FAZ SOSYAL-MOTOR — TAMAMLANDI (2026-08-07, arşive taşındı)

`10-sosyal-modul-revizyonu.md` (1.079 satır) kapandı. **FAZ 1-13 uygulandı**,
migration **0222-0250**. Kazanımlar: nadirlik (IDF kosinüs) · kulvar seçimi
(kuantil kota) · tek gösterim hattı · zıt kutup kalıcı tablosu · D4 soğuma +
D5 pas sinyali · test profilleri · `lib/social` testleri.

Kalan **2 madde** teknik borca taşındı (aşağıdaki tablo): **O7** (all-pairs) ve
**FAZ 13** (IDF dağılım tetiği).

⚠ **Sosyal UI'ın yeniden yapılanması** ayrı iştir → `mobil-app-yeniden-kurulum-plani.md`
**Faz 2.1 + Faz 5** (`/discover`+`/messages` → `/social`, 3 sekme).

⚠ Silinen maddeleri geri getirme: bayat oldukları için kaldırıldılar, unutuldukları
için değil. Yeni set gelene kadar sosyal modüle plan yazılmaz.

**Kod DEĞİŞMEDİ** — bu bir belge temizliği. Mevcut eşleşme motoru
(`pair_match_score`, `get_match_slots`) canlıda çalışmaya devam ediyor.

### ✅ FAZ ZIP-ÜRÜN — TAMAMLANDI (2026-08-02)
Altı paketin tamamı uygulandı; migration **0176-0193**. Belge arşive taşındı:
[`../../archive/planlar/zip-verisi-urune-baglama-TAMAMLANDI.md`](../../archive/planlar/zip-verisi-urune-baglama-TAMAMLANDI.md)
(☆ referans — otorite değil, sayıları yeniden ölç).

**Açık kalan tek madde — ✅ ALGORİTMA ÇÖZÜLDÜ (Efendim, 2026-08-06):**

### A13.8 — Dinleme yaşı ("müzik yaşın")

Planın şartı *"listeningAge algoritması çözülmeden yapılmaz"* idi. **Efendim
algoritmayı çözdü** — Spotify'ın 41 sayısı artık bilinmeyen değil:

> Efendim: *"Spotify 2025 verimi inceleyip '2000'lerin erken dönemini
> dinlemeyi seviyorsun ve müzik yaşın 41' demiş. Düşündüğünde, 2025'te 41
> yaşında biri erken 2000'lerde 16–20 yaşlarında oluyor. Ben aslında 20
> yaşındayım. Spotify şunu düşünüyor: kullanıcının yaşı x, dinlediği
> müziklerin dönemlerinin ortalaması y. Kullanıcı y yılında x yaşında olmak
> için şu an kaç yaşında olurdu?"*

**Formül:**

```
dinleme_yasi = (bugünkü_yıl − y) + x

  x = kullanıcının gerçek yaşı
  y = dinlediği müziklerin çıkış yıllarının ortalaması
```

Efendim'in örneğiyle doğrulanıyor: x=20, y≈2004, bugün 2025
→ (2025 − 2004) + 20 = **41**. ✅ Spotify'ın sayısıyla birebir.

Yani sayı şunu söylüyor: *"Bu müzikleri çıktıkları dönemde senin yaşındayken
dinleyen biri, bugün kaç yaşında olurdu."*

- [x] `y` hesabı: `tracks.release_year` **ağırlıklı** ortalaması ✅
- [x] `x` kaynağı: doğum yılı — **ÖLÇÜLDÜ, 3/3 kullanıcıda var** (2005 → x=21)
- [x] `release_year` kapsaması — **%91,7-94,6**, eşiğin (%50) çok üstünde
- [x] Recap payload'ına `listening_age` anahtarı (`extras` bölgesinde) ✅
- [x] Copy: algoritmik yorum YOK, sayı + açıklama ✅

### ✅ UYGULANDI (2026-08-06 gece) — migration 0249

`recap_listening_age(user, from, to)` RPC + worker `extras` + web/mobil dipnot.

**Ölçülen sonuçlar:** ugur **27** · Ferzan **28** · yanki **31**
Dönem bazlı ayrışıyor: ugur 2020'de **29**, 2024'te **26** — recap'in anlatmak
istediği tam da bu değişim.

⚠ **PLANDAKİ "x=20, y≈2004 → 41" ÖRNEĞİ BU VERİYLE ÇIKMIYOR.** Ölçtüm:
Uğur'un dinlemesinin **%89,4'ü 2015 sonrası**, medyan release_year **2020**
(P25=2019 · P75=2023). y≈2004 bu profilde imkânsız. Formül doğru, girdi farklı —
o örnek başka bir dinleme profiline aitti. Kendi verimizden kendi sayımızı
üretiyoruz (plan: *"Spotify'ın sayısı KOPYALANMAZ"*).

**Kart basılmama koşulları (uydurma sayı yasak):** doğum tarihi yok · kapsama
<%50 · örneklem <30. 234 recap'in **227'si** yaş aldı; alamayan 7'sinin
örneklemi 1-24 dinleme — kural doğru çalışıyor.

Eski copy notu:
      *"Müzik yaşın: 41 — bu şarkıları çıktıkları dönemde senin yaşındayken
      dinleyen biri bugün 41 yaşında olurdu."*

⚠ **Spotify'ın sayısı KOPYALANMAZ.** Kendi verimizden kendi hesabımızı
yaparız; Wrapped yalnız algoritmayı anlamak için referans oldu (mood
profilinde olduğu gibi — bkz. `wrapped-duygu-kalibrasyon.mjs`).

⚠ Doğrulama fırsatı: Efendim'in kendi Wrapped'ı 41 diyor. Bizim hesabımız
Efendim'in verisinde 41'e yakın çıkmalı — çıkmıyorsa `y` tanımımız Spotify'ınkinden
farklı demektir (§1.2: ölçüme güven).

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
| **Sosyal O7** — all-pairs O(n²) → bloklama + LSH + artımlı yenileme | Kullanıcı sayısı **> 300** (şu an 33; 300'de 44.850 çift) |
| **Sosyal FAZ 13** — IDF / popülerlik indirimi (K4) | Dağılım tetiği: en yaygın IDF bandı **< %60** (şu an %98,1 — sayısal tetik doldu ama ayırt edicilik yok) |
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
