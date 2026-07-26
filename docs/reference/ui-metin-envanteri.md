# UI Metin Envanteri — Faz 1 Teşhis

> **Ne bu?** Arayüzdeki tüm metinlerin ekran-ekran envanteri — yeni metin
> yazarken "burada zaten ne yazıyor?" sorusunun cevabı. Kural tablosu için
> [`ui-terim-sozlugu.md`](ui-terim-sozlugu.md).
> 2026-07-19'da `superpowers/reports/`'tan buraya taşındı.
>
> Tarih: 2026-07-10 · Yöntem: 60 ekran görüntüsü (30 desktop 1440×900 + 30 mobile 390×844) + 4 rota için kod okuması
> Özgün spec (arşiv): `archive/oturum-notlari/2026-07-10-cursor-ui-metin-kalitesi-spec.md`
> Ton hedefi: `docs/vision/kimlik-ve-ilkeler.md`, `docs/vision/konumlandirma-ve-narratif.md`

---

## Özet

| Metrik | Değer |
|---|---|
| İncelenen rota | **34** (spec'teki tam liste; cookie banner ayrı satır) |
| Ekran görüntüsü olan | **30** rota |
| Ekran görüntüsü olmayan | **4** (`/blog/[slug]`, `/update-password`, `/onboarding`, `/messages/[id]`) |
| P0 (pazarlama / ilk izlenim) | **6** sayfa + cookie banner |
| P1 (çekirdek uygulama) | **17** sayfa |
| P2 (ayarlar / admin) | **11** sayfa |

**En kritik 5 bulgu (tüm ürün):**

1. **Cookie banner tamamen İngilizce** — tüm pazarlama sayfalarında hero'yu kesiyor (P0).
2. **Teknik anahtar sızıntısı** — dashboard platform grafiğinde `api_inactive` / `not_realtime` kullanıcıya görünüyor (P1).
3. **Dekoratif İngilizce jargon** — login `VAULT ACCESS MODULE`, register `INITIATION PROTOCOL` (P1).
4. **`Musical Journey` İngilizce başlık** — recap sayfasında Türkçe eyebrow ile çelişiyor (P1).
5. **Alfa/ücretsiz mesajı 3–5 yerde tekrar** — landing + pricing + blog CTA bandları (P0).

**Referans iyi örnek:** `/discover` boş durumu — tek mesaj, net ton, jargon yok.

---

## Ekran görüntüsü kapsamı

| Durum | Rotalar |
|---|---|
| Desktop + mobile PNG var | `/`, `/pricing`, `/blog`, `/help`, `/privacy`, `/login`, `/register`, `/forgot-password`, `/dashboard`, `/taste`, `/recap`, `/playlists`, `/playlists/[id]`, `/migrate`, `/discover`, `/messages`, `/profile`, `/u/[username]`, `/data`, `/settings`, `/settings/*` (5 alt sayfa), `/admin/*` (5 alt sayfa) |
| PNG yok — kod incelendi | `/blog/[slug]`, `/update-password`, `/onboarding`, `/messages/[id]` |

---

## Ana envanter tablosu

| Sayfa | Amaç (1 cümle) | Bölümler | Metin sorunları | Minimalizm / gürültü | Öncelik |
|---|---|---|---|---|---|
| `/` | Rosso'nun ne yaptığını anlatır ve kayıt olmaya davet eder. | Nav · hero (eyebrow, H1, lead, CTA×2, platform şeridi) · istatistik şeridi (3 sütun) · identity marquee · özellikler (4 kart) · önizleme kartı · süreç (3 adım) · alt CTA bandı · footer | Cookie banner İngilizce. Marquee'de İngilizce etiketler (`Nomad Listener`, `Loyal Custodian`). Footer © yılı desktop'ta 2024 / spec'te 2026 tutarsızlığı. Mobil: alt bandda anlamsız metin (`SİMGELEK SÜRESİZ` benzeri OCR/üretim hatası), `Paylaşın` (siz) diğer bölümlerdeki sen tonuyla çelişir. Boş/yükleme/hata: yok (statik pazarlama). | **Yüksek gürültü:** nav CTA + hero CTA + alt band `Rosso'yu dene` tekrarı; özellik kartlarında tag+başlık+açıklama üçlüsü; istatistik şeridi 3 ayrı iddia; hero 2 cümle lead. Squint: ROSSO + sarı buton yarışıyor. | **P0** |
| `/pricing` | Alfa döneminde ücretsiz olduğunu ve plan farklarını gösterir. | Nav · hero (eyebrow, H1, lead, rozet×2) · Free/Pro kartları · karşılaştırma tablosu · alt CTA · footer | Cookie banner İngilizce. `Şimdilik ücretsiz` + `Alfa aşaması` + `ÜCRETSİZ` rozet tekrarı. Pro özelliklerinde her satırda `PLANLANAN` etiketi. İngilizce plan adları (`Free`, `Pro`, `Top 50`). `gece senkronu` teknik hissi. Boş/hata: yok. | Squint: H1 + sarı CTA + cookie modal 3 odak. Tablo zaten ayrım yapıyor — PLANLANAN rozetleri gereksiz. | **P0** |
| `/blog` | Ürün kararlarını anlatan yazı listesini sunar. | Nav · hero (`Notlar`, lead, yazı sayısı) · öne çıkan kart · arşiv listesi · alt CTA · footer | Cookie banner İngilizce. Eyebrow `Blog` / H1 `Notlar` çift etiket. Alt CTA metni landing/pricing ile neredeyse aynı. Boş: yazı yoksa **EKSİK** (kodda POSTS sabit). | Orta: `03 YAZI` dekoratif sayı iyi ama eyebrow+H1 ikili. Tek CTA — iyi. | **P0** |
| `/blog/[slug]` | Tek bir blog yazısını okutur. | Geri link · meta (konu, tarih, okuma süresi) · H1 · lede + gövde · önceki/sonraki nav · alt CTA | PNG yok. İçerik `posts.ts`'den — teknik yazılarda `ISRC`, `export` bilinçli. UI sabitleri Türkçe ve tutarlı. 404: `Yazı bulunamadı` metadata. Yükleme: **EKSİK** (SSG). | Düşük gürültü: tek H1, tek CTA bandı. Squint: başlık net. | **P0** |
| `/help` | SSS ve destek iletişimini verir. | Nav · breadcrumb · H1 · SSS (5 soru) · iletişim · footer | Cookie banner İngilizce. SSS'te `recap`, `taste`, `re-login` karışık dil. Ayarlar'a yönlendirme iyi. Boş/hata: yok. | Düşük: tek H1, düz liste. | **P0** |
| `/privacy` | Veri işleme politikasını açıklar. | Nav · breadcrumb · H1 · intro · veri tablosu · toplanmayanlar · haklar · iletişim · footer | Cookie banner İngilizce. Tabloda teknik alan adları (`play_events`, `token'ları`). AMAÇ sütunu ekranda kesilmiş (layout). `identity.json` kullanıcıya görünür. | Orta: tablo yoğun ama gerekli; cookie modal gürültü. | **P0** |
| **Cookie banner** (pazarlama layout) | Çerez onayı alır. | Başlık · gövde · Privacy Policy link · Decline / Accept | **Tamamen İngilizce** (`Your privacy is important to us`, `Decline`, `Accept`). `aria-label` Türkçe (`Çerez bildirimi`) — içerikle çelişir. | Hero'yu kesen modal — premium algıyı kırıyor. Squint: tek İngilizce kutu tüm sayfayı domine eder. | **P0** |
| `/login` | Mevcut kullanıcı girişi. | Sol panel (jargon, H1, 3 madde, güven satırı) · form (hoş geldin, e-posta, şifre, CTA, linkler) | `VAULT ACCESS MODULE` dekoratif İngilizce jargon. Sol panel özellik listesi landing ile tekrar. Formda `<label>` var — iyi. Hata/yükleme: kodda var, PNG'de görünmüyor. | Yüksek: sol büyük H1 + sağ form başlığı + sarı buton — 3 odak. Sol panel landing tekrarı. | **P1** |
| `/register` | Yeni hesap oluşturma. | Sol panel (`INITIATION PROTOCOL`, büyük H1) · form (görünen ad, e-posta, şifre, CTA, giriş linki) | `INITIATION PROTOCOL` İngilizce jargon. Placeholder `sen@ornek.com` — sen tonu tutarlı. `Bio` etiketi onboarding'de de var. Hata: kodda. | Orta: sol dekoratif metin gürültü; form sade. | **P1** |
| `/forgot-password` | Şifre sıfırlama e-postası ister. | Form kartı (başlık, alt başlık, e-posta, CTA, linkler) | Placeholder `sen@ornek.com`. Buton ALL CAPS (`SIFIRLAMA BAĞLANTISI GÖNDER`) diğer sayfalardan farklı. Kart sol üstte — geniş ekranda garip (**yapısal**). Başarı/hata durumu PNG'de yok. | Düşük metin gürültüsü; layout sorunu var. | **P1** |
| `/update-password` | Sıfırlama linkinden yeni şifre belirler. | Form (başlık, 2 alan, hata, CTA) | PNG yok. Metinler Türkçe ve iyi: `Şifreler eşleşmiyor`, `bağlantı süresi dolmuş olabilir`. Yükleme: `Güncelleniyor…`. Label'lar mevcut. | Düşük — tek odak. | **P1** |
| `/onboarding` | Sosyal profil kurulum sihirbazı. | Sol rail (adımlar) · 8 adımlı form (kullanıcı adı → rıza) | PNG yok. `Bio` İngilizce etiket. `Non-binary` İngilizce. `Rosso Social'a hoş geldin` — ürün adı karışık. Rıza metinleri birinci çoğul (`izin veriyorum`) — tutarlı. Yükleme: `Kontrol ediliyor…`, `Yükleniyor`. Hata: toast. | Orta: 8 adım uzun; rail + step başlığı. Squint: adım başlığı net. | **P1** |
| `/dashboard` | Giriş sonrası dinleme özetini gösterir. | Karşılama · 4 metrik · son dinlenenler · recap kartları · dönem istatistikleri · top 5 · saat grafiği · platform grafiği · 3 keşfet kartı | `ARTIST` İngilizce (alt bölümde `SANATÇI`). `0 FAVORİ TÜR` olumsuz çerçeve. Platform legend: `api_inactive` / `not_realtime` teknik sızıntı. Recap: `Export` İngilizce. `1s önce` kısaltması belirsiz. Boş recap: `Hazırlanıyor` var. Hata: **EKSİK** (veri yüklenemezse). | Yüksek: 4 büyük metrik + 54 Saat + 3 alt kart; recap eyebrow nav ile tekrar. Squint: çok sayı yarışıyor. | **P1** |
| `/taste` | Müzikal kimliği ve dinleme DNA'sını anlatır. | Hero (eyebrow, otomatik başlık, meta, açıklama, kimlik etiketleri) · Şu an / Değişmeyenler · Kronotip · Tür DNA · Dönemsel · Yılın sanatçıları · export CTA | Uzun şiirsel hero + yoğun meta (`BIP-HOP` OCR/veri). `Export yükle` teknik. Tür adları ham (`underground hip hop`). Süre formatı tutarsız (`dk` vs `sa`). Otomatik üretilmiş başlık (`Öğle Flow Taşıyıcısı`) — kalite değişken. Boş: export CTA var. | Yüksek: sayfa çok uzun, 6+ bölüm başlığı. Squint: hero başlığı + alt metin yarışır. | **P1** |
| `/recap` | Tamamlanan aylık/yıllık özetleri listeler. | Başlık · En son (2 kart) · arşiv (toggle) · Musical Journey kilit kartı | `Musical Journey` İngilizce H2; eyebrow `MÜZİKAL YOLCULUK` Türkçe. `Spotify export yükle` karışık dil. Boş durumlar iyi ve açıklayıcı. Yükleme: `hazırlanıyor`. Hata: **EKSİK**. | Orta: eyebrow `RECAPLERİN` = nav tekrarı. Journey kartı ikinci güçlü başlık. | **P1** |
| `/playlists` | Kütüphanedeki playlistleri listeler ve oluşturur. | Başlık + istatistik · oluşturucu · sync banner · filtre/arama · grid | `Bir platform seçin` (siz). Önizleme `Keyfini çıkarın` (siz). Otomatik playlist adları İngilizce ay (`August 2023`). `Recap`/`Taste` nav İngilizce. Boş grid: **EKSİK** görünmedi (103 playlist dolu). | Yüksek: oluşturucu + banner + grid — çok kontrol. Squint: `Playlist Oluştur` ve sarı `Oluştur` yarışır. | **P2** |
| `/playlists/[id]` | Tek playlist detayı ve track listesi. | Kapak · meta · başlık · aksiyonlar (platformda aç, senkron) · track tablosu · senkron paneli | Albüm ve Süre sütunları `—` (veri eksik — kullanıcıya anlamsız). `Senkron pasif` belirsiz (buton mu durum mu). Track index 0'dan başlıyor. Hata: **EKSİK**. | Düşük metin; tablo boş sütunlar gürültü. | **P2** |
| `/migrate` | Playlist taşıma sihirbazı. | Breadcrumb · başlık · 3 adımlı stepper · kaynak/hedef platform seçimi | Platform durum noktaları (yeşil/kırmızı) etiketsiz — ne anlama geldiği yazılmıyor. İlerleme butonu görünmüyor (adım 1). Hata/boş: **EKSİK** (kod incelemesi gerekir). | Düşük — tek mesaj, bol boşluk. | **P2** |
| `/discover` | Müzik zevkine yakın kişileri gösterir. | Eyebrow · başlık · alt metin · Eşleşme/Öneri toggle · boş durum kartı | Eyebrow `KEŞİF` = nav tekrarı. Boş durum **referans kalite**: `Bugünlük eşleşme yok` + ne zaman döneceği. Ton samimi (`uğra`). | Düşük — squint tek mesaj. İyi örnek. | **P2** |
| `/messages` | Sohbet ve tanışma istekleri listesi. | Başlık · sekmeler (Sohbetler / Tanışma İstekleri) · boş durum | Boş durum açıklayıcı ve iyi. Tanışma sekmesi PNG'de görünmüyor — **EKSİK** inceleme. Hata: **EKSİK**. | Düşük. | **P1** |
| `/messages/[id]` | Tek sohbet thread'i. | Üst bar (geri, peer, menü) · mesaj balonları · composer · modaller | PNG yok. Boş thread: `Henüz mesaj yok. İlk mesajı sen yaz.` Bitmiş: `Bu sohbet sonlandırıldı.` Peer avatar `alt=""` — erişilebilirlik sorunu. Hata: `res.error` (jenerik olabilir). | Düşük — DM standardı. | **P1** |
| `/profile` | Kendi profil panosu. | Kimlik kartı · 12 widget (dinleme, sanatçılar, şarkılar, sözler, ilgiler, vb.) | `sports` İngilizce küçük harf (ilgi alanları). Widget yoğunluğu yüksek. `müzikal kimlik` tekrarı. Paylaş butonu var. Boş widget: kısmen `—`. | Yüksek gürültü: 12 kart, squint okunmaz. Bilgi mimarisi sorunu (**yapısal**). | **P1** |
| `/u/[username]` | Başkasının public profili. | Profil kartı · dinleme kartı · ilgi alanları · aksiyonlar (takip, tanış, paylaş, engelle) | Dinleme: `— dakika` boş çerçeve. `~0 km` teknik. `Karşılıklı takip mesajı açar` iyi. Fotoğraf galerisi tek görsel. Hata (kullanıcı yok): **EKSİK** PNG. | Orta: az widget, iyi. Boş dinleme metriği olumsuz. | **P1** |
| `/data` | Platform bağlantıları ve export yükleme. | Platform kartları · ZIP dropzone · geçmiş yüklemeler | YouTube kartı: kırmızı nokta ama `Bağlantıyı kes` — durum/metin çelişkisi. `export`, `ZIP`, `max 500 MB` teknik. Dosya adı `my_spotify_data` ham. Silme onayı: kodda. | Düşük-orta. | **P1** |
| `/settings` | Hesap ve tercih merkezi. | Görünüm (palet) · hesap · gizlilik toggle · yönlendirme kartları · platformlar · tehlike bölgesi | Palet adları İngilizce (`GREEN BUTTER`). `Ortak playlist sync` İngilizce. Tehlike bölgesi başlık+açıklama **iki kez** tekrar. Uzun uyarı paragrafı. | Orta-yüksek: çok kart, tekrarlayan silme metni. | **P2** |
| `/settings/platforms` | Platform bağlantı yönetimi. | 3 platform satırı (durum + aksiyon) | YouTube: kırmızı ikon + `Bağlı` çelişkisi. `Kes` kısa/keskin. Alt açıklama yok. | Düşük — tek görev. | **P2** |
| `/settings/privacy` | Keşif, rıza ve engel listesi. | Keşfedilebilirlik · veri rızaları (3) · engellenenler | `kullanınız` (siz) diğer `sen` metinlerinden kopuk. `KRİTİK` etiketi açıklamasız. Engellenenler boş durumu iyi. | Düşük. | **P2** |
| `/settings/export` | Spotify ZIP içe aktarma. | Dropzone · geçmiş liste | `/data` ile içerik tekrarı. Metadata satırı çok yoğun (tarih aralığı + yükleme + boyut + şarkı). | Orta: tekrar eden sayfa. | **P2** |
| `/settings/automations` | Aylık playlist ve senkron kuralları. | Aylık top playlist · senkron kuralları · son çalışmalar | Playlist adı UUID (`a69f2ebb..`). `completed +0/-0` İngilizce ve kırmızı (hata rengi). `sync`, `yt_music` jargon. `HER AYIN 1'İNDE` ayrı etiket. | Yüksek teknik gürültü — geliştirici paneli hissi. | **P2** |
| `/settings/profile-info` | Kişisel bilgi sihirbazı (ayarlar içi). | Breadcrumb · çok adımlı form (konum vb.) | Onboarding ile metin tekrarı. `Atla` / `Devam` iyi. Şehir açıklaması net. | Düşük — odaklı sihirbaz. | **P2** |
| `/admin` | Sistem sağlığı özeti (iç kullanım). | Metrik kartları · enrichment · worker · kotalar | `PLAY EVENTS`, `TRACKS`, `QUEUE`, `EXPORT` İngilizce. `empty` İngilizce değer. `429_quota`, `genre_429` ham kod. | Düşük (iç kullanım); yine de okunabilirlik zayıf. | **P2** |
| `/admin/users` | Kullanıcı listesi. | Tablo (e-posta, sosyal, rol, platform, export, kayıt) | `Jobs` nav İngilizce. `yt_music` slug. `TEST` badge. Rol `user` İngilizce. | Düşük — veri tablosu. | **P2** |
| `/admin/jobs` | Export ve pipeline logları. | Export jobs tablosu · pipeline log listesi | Başlık `Jobs & Worker` İngilizce. `completed`, `success`, `empty` İngilizce. Detay sütunu ham log (`events_written=2`). 403 hata metni ham API. | Çok yüksek gürültü — log duvarı. | **P2** |
| `/admin/system` | API kotaları ve enrichment. | Kotalar tablosu · enrichment kartları · Railway link | `Provider`, `Enrichment`, `empty` İngilizce. `429_quota` tekrar. Railway URL ham. | Orta teknik yoğunluk. | **P2** |
| `/admin/platform-sync` | Cron ve senkron durumu. | Cron tablosu · bağlantı sayıları · kurallar · Railway kurulum notu | Açıklama paragrafı aşırı teknik (`CRUD`, `cron`, `nightly_sync`, `worker/RAILWAY.md`). `success` İngilizce. `(sync_rules)` DB adı. | Yüksek — geliştirici dokümantasyonu UI'da. | **P2** |

---

## Mobil özgü bulgular (desktop'ta görünmeyen)

| Sayfa | Mobil sorun |
|---|---|
| `/` | Alt CTA bandında anlamsız/garip metin; hero istatistikleri desktop'tan farklı (`5 MİLYON ŞARKI` vs `100% eşleştirme`) |
| `/dashboard` | Recap alt metni kesik (`Esnek yüklemenin hazırlanı…`); alt nav 5 öğe — metin sıkışması |
| `/playlists` | Oluşturucu dikey stack — kontrol etiketleri sıkışık |
| `/taste` | Uzun sayfa — bölüm başlıkları küçük ekranda kaybolur |
| Genel | Sidebar → hamburger; ikon-only nav'da `aria-label` kritik |

---

## Durum mesajları matrisi (özet)

| Sayfa | Boş | Yükleme | Hata |
|---|---|---|---|
| Pazarlama | n/a | n/a | n/a |
| `/dashboard` | Recap hazırlanıyor ✓ | **EKSİK** | **EKSİK** |
| `/recap` | ✓ iyi | hazırlanıyor ✓ | **EKSİK** |
| `/discover` | ✓ referans | **EKSİK** | **EKSİK** |
| `/messages` | ✓ | **EKSİK** | **EKSİK** |
| `/data` | kısmen | upload sırasında **EKSİK** PNG | **EKSİK** |
| Admin | `empty` İngilizce | n/a | ham API metni |

---

## A) Faz 2'de metin katmanında düzeltilebilecekler

### P0 — Pazarlama

**`/`, nav, footer, cookie banner**
- Cookie banner'ı Türkçeleştir: başlık, gövde, `Decline`→`Reddet`, `Accept`→`Kabul et`, `Privacy Policy`→`Gizlilik politikası`.
- Landing: nav/footer `Rosso'yu dene` tekrarını azalt — hero'da güçlü CTA kalsın.
- Feature kartları: `Playlist`/`Taste`/`Recap`/`Social` tag'lerini kaldır veya başlığa birleştir.
- İstatistik şeridini tek satıra indir: örn. `3 platform · tek arşiv`.
- Marquee İngilizce etiketleri Türkçeleştir veya kaldır.
- Mobil: `Paylaşın` → `Paylaş`; alt band garip metni düzelt.

**`/pricing`**
- `Şimdilik ücretsiz` + rozet tekrarını tek ifadeye indir: `Alfa — ödeme yok`.
- Pro özellik `PLANLANAN` etiketlerini kaldır (tablo yeterli).

**`/blog`, `/blog/[slug]`, `/help`, `/privacy`**
- Cookie banner (ortak).
- Blog alt CTA metnini landing ile farklılaştır.

### P1 — Çekirdek uygulama

**`/login`, `/register`**
- `VAULT ACCESS MODULE` → kaldır veya `Güvenli giriş`.
- `INITIATION PROTOCOL` → kaldır veya `Ücretsiz başla`.
- Sol panel madde listesini 1 cümle değer önerisine indir.

**`/dashboard`**
- `ARTIST` → `Sanatçı`.
- `api_inactive` / `not_realtime` → `Diğer` veya gizle (**veri kaynağı mantığı raporda — metin yalnızca yeterli değilse rapor**).
- `0 Favori Tür` → `Henüz belirlenmedi` veya metrikten çıkar (**mantık gerekebilir → rapor**).
- Recap kartı: `Export yüklenince` → `Dinleme geçmişini yükleyince`.

**`/taste`**
- Hero alt metnini 2 cümleye kısalt.
- Footer: `Export yükle` → `Dinleme geçmişini yükle`.

**`/recap`**
- `Musical Journey` → `Müzikal yolculuk`.
- `Spotify export yükle` → `Spotify geçmişini yükle`.

**`/discover`**
- Eyebrow `KEŞİF` kaldır veya farklı bilgi ver.

**`/playlists`**
- `Bir platform seçin` → `Bir platform seç`.
- `Keyfini çıkarın` → `Keyfini çıkar`.

**`/profile`**
- `sports` → `Spor`.

**`/data`, `/settings/platforms`**
- Bağlantı durumu ile buton metnini eşleştir (YT Music çelişkisi).

**`/messages/[id]`**
- Peer avatar için anlamlı `alt` (yapısal erişilebilirlik — metin + attribute).

**`/forgot-password`**
- Buton cümle case: `Sıfırlama bağlantısı gönder`.

### P2 — Ayarlar & admin

**`/settings`**
- Tehlike bölgesi tekrar eden başlığı birleştir.
- `Ortak playlist sync` → `Ortak çalma listesi eşitlemesi`.
- Palet adları: Türkçe kısa adlar veya sadece renk.

**`/settings/privacy`**
- `kullanınız` → `kullanırız` veya `kullan` (sen tonu).

**`/settings/automations`**
- `completed` → `Tamamlandı`; UUID yerine playlist adı göster (**mantık gerekebilir**).
- `+0 / -0` → `Değişiklik yok`.

**Admin sayfaları**
- Metrik başlıklarını Türkçeleştir (`PLAY EVENTS` → `Dinleme olayları`).
- `empty` → `Veri yok` veya `—`.
- `success` / `completed` → `Başarılı` / `Tamamlandı`.
- Platform slug'ları → `YouTube Music` vb.

---

## B) Yapısal / CSS / mantık gerektirenler (SPEC DIŞI — yalnızca rapor)

| Konu | Sayfa | Not |
|---|---|---|
| IdentityMarquee kaldırma veya statikleştirme | `/` | Animasyonlu şerit — metin değil layout |
| Landing ambient orb / dekorasyon | `/` | Görsel gürültü |
| Cookie modal pozisyonu (hero kesmesi) | Pazarlama | UX/layout |
| Dashboard bilgi mimarisi — bölüm birleştirme | `/dashboard` | 4 metrik + grafikler `/data`'ya taşınabilir |
| Taste sayfa uzunluğu / bölüm sayısı | `/taste` | İçerik mimarisi |
| Playlists oluşturucu sadeleştirme | `/playlists` | Çok kontrol grubu |
| Profile 12 widget → azaltma | `/profile`, `/u/[username]` | Bento yoğunluğu |
| `text-transform: uppercase` nav ihlalleri | Global | Design system §6.0 |
| Forgot-password kart ortalaması | `/forgot-password` | Layout |
| Privacy tablo AMAÇ sütunu kesilmesi | `/privacy` | CSS genişlik |
| Playlist detay boş Albüm/Süre sütunları | `/playlists/[id]` | Veri + UI |
| Migrate platform durum noktası açıklaması | `/migrate` | State + label |
| Settings renk paleti seçici sadeleştirme | `/settings` | 5 tema kartı |
| `/data` vs `/settings/export` birleştirme | Ayarlar | Yinelenen sayfa |
| Admin log detay formatı | `/admin/jobs` | Parser/formatlama mantığı |
| Admin platform-sync Railway kurulum bloğu | `/admin/platform-sync` | İç dokümantasyon ayrı dosyada kalmalı |
| `not_realtime` veri kaynağı gizleme | `/dashboard` | lib katmanı etiket eşlemesi |
| Otomatik playlist adlandırma (İngilizce ay) | `/playlists` | Üretim mantığı |

---

## Terim tutarsızlıkları (Faz 4 sözlük önizlemesi)

| Kavram | Kullanılan varyantlar | Öneri |
|---|---|---|
| Playlist | `Playlist`, `Playlist'ler`, `çalma listesi` | `playlist` (loanword, tutarlı) |
| Export | `export`, `Export yükle`, `ZIP` | `dinleme geçmişi` / `geçmiş dosyası` |
| Senkron | `sync`, `senkron`, `senkronizasyon`, `eşitleme` | `eşitleme` (kullanıcı metni) |
| Recap | `Recap`, `recap`, `özet` | `recap` (marka terimi) |
| Hitap | `sen` / `siz` / `siz` (`Paylaşın`, `çıkarın`) | `sen` (spec + identity) |

---

## Sonraki adım

Faz 2 onayı sonrası öncelik sırası: **cookie banner → landing/pricing → dashboard teknik sızıntı → auth jargon → recap/taste → ayarlar/admin**.
