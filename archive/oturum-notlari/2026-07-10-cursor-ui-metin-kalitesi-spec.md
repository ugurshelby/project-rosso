# Cursor Görev Spec'i — UI Metin & İçerik Kalitesi

> Tarih: 2026-07-10 · Hedef: **Cursor (multi-agent)**
> Paralel yürütülür: Claude backend'de çalışırken Cursor **yalnız UI/metin** katmanında çalışır.

---

## 🚧 ÇAKIŞMA KURALI — EN ÖNEMLİ BÖLÜM

Bu iş, Claude'un aynı anda yürüttüğü **backend düzeltmeleriyle paralel** ilerler.
Çakışmayı önlemek için sınırlar keskindir.

### Cursor'un DOKUNABİLECEĞİ yerler
- `src/app/**` — yalnız **JSX içindeki görünen metinler**, `metadata` başlıkları
- `src/components/**` — yalnız **görünen metinler**, `aria-label`, `placeholder`, `alt`
- `docs/reference/marketing-metin-envanteri.md`
- Yeni oluşturacağı rapor dosyaları (`docs/archive/superpowers-gecmis/…`)

### Cursor'un ASLA DOKUNMAYACAĞI yerler
| Yol | Neden |
|---|---|
| `worker/**` | Claude'un aktif çalışma alanı (cron/pipeline düzeltmeleri) |
| `supabase/migrations/**` | DB şeması — yalnız Claude |
| `src/lib/**` | İş mantığı, veri erişimi, API çağrıları |
| `src/app/api/**` | Sunucu uçları |
| `src/types/database.ts` | Üretilen tipler |
| `.env*`, `package.json`, `.gitignore` | Yapılandırma |
| Herhangi bir `*.test.ts`, `*.test.py` | Test mantığı |

### Ek kurallar
1. **Mantık değiştirme.** Bir metni düzeltmek için state/props/koşul değiştirmen gerekiyorsa
   → **yapma**, rapora yaz.
2. **Yeni bağımlılık ekleme.** `npm install` yok.
3. **Bileşen yapısını yeniden kurma.** Bu iş metin + içerik kalitesi; refactor değil.
4. Her fazın sonunda `npm run type-check` ve `npm run lint` **temiz** olmalı.
5. Commit mesajları Türkçe, `content(...)` veya `ui(...)` öneki ile.
   Örn: `content(taste): sayfa metinleri profesyonelleştirildi`

---

## Bağlam: Rosso nedir?

Müzik dinleme analitiği + sosyal keşif platformu. Spotify / YouTube Music / Apple Music
bağlanır; dinleme geçmişinden **müzikal kimlik** çıkarılır; kullanıcılar bu kimlik
üzerinden birbirini keşfeder, playlist taşır, yıllık/aylık **recap** görür.

**Marka tonu:** Türkçe. Sıcak ama ciddi. Şiirsel olabilir, **asla yapay/AI-slop değil**.
Kullanıcıya "efendim" veya "sen" değil — **doğal, samimi "sen" dili**.
Abartılı pazarlama dili yok ("devrim niteliğinde", "inanılmaz" ❌).

Otorite dosyalar (okunmalı, değiştirilmemeli):
- `docs/vision/kimlik-ve-ilkeler.md` — marka tonu, ilkeler
- `docs/vision/konumlandirma-ve-narratif.md` — anlatı dili
- `docs/design/README.md` → `rosso-design-system.md` — tasarım dili
- `docs/design/styles/Minimalism Design System_ A Production-Grade Specification.md` — premium/minimalizm lensi
- `docs/reference/marketing-metin-envanteri.md` — mevcut metin envanteri

---

## 📸 Ekran görüntüleri hazır (60 adet)

Canlı ortamdan (`project-rosso.vercel.app`), giriş yapılmış hâlde, tam sayfa, 2× çözünürlük:

- `docs/archive/superpowers-gecmis/screens/desktop/` — **30 dosya**, 1440×900
- `docs/archive/superpowers-gecmis/screens/mobile/` — **30 dosya**, 390×844

**Kodu okumadan önce görüntüye bak.** Metnin nasıl durduğunu, taştığını, boş kaldığını
ancak orada görürsün. Mobil görseller ayrı bir sorun sınıfı içerir (kısalan başlıklar,
sığmayan butonlar, üst üste binen etiketler).

### Görsel → Rota → Kod eşlemesi

| Görsel (`.png`) | Rota | Kod |
|---|---|---|
| `landing` | `/` | `src/app/(marketing)/page.tsx` |
| `pricing` | `/pricing` | `src/app/(marketing)/pricing/` |
| `blog` | `/blog` | `src/app/(marketing)/blog/` |
| `help` | `/help` | `src/app/(marketing)/help/` |
| `privacy` | `/privacy` | `src/app/(marketing)/privacy/` |
| `login` | `/login` | `src/app/(auth)/login/` |
| `register` | `/register` | `src/app/(auth)/register/` |
| `forgot-password` | `/forgot-password` | `src/app/(auth)/forgot-password/` |
| `dashboard` | `/dashboard` | `src/app/(dashboard)/dashboard/` |
| `taste` | `/taste` | `src/app/(dashboard)/taste/` |
| `recap` | `/recap` | `src/app/(dashboard)/recap/` |
| `playlists` | `/playlists` | `src/app/(dashboard)/playlists/` |
| `playlist-detay` | `/playlists/[id]` | `src/app/(dashboard)/playlists/[id]/` |
| `migrate` | `/migrate` | `src/app/(dashboard)/migrate/` |
| `discover` | `/discover` | `src/app/(dashboard)/discover/` |
| `messages` | `/messages` | `src/app/(dashboard)/messages/` |
| `profile` | `/profile` | `src/app/(dashboard)/profile/` |
| `public-profile` | `/u/[username]` | `src/app/(dashboard)/u/[username]/` |
| `data` | `/data` | `src/app/(dashboard)/data/` |
| `settings` | `/settings` | `src/app/(dashboard)/settings/` |
| `settings-platforms` | `/settings/platforms` | `…/settings/platforms/` |
| `settings-privacy` | `/settings/privacy` | `…/settings/privacy/` |
| `settings-export` | `/settings/export` | `…/settings/export/` |
| `settings-automations` | `/settings/automations` | `…/settings/automations/` |
| `settings-profile-info` | `/settings/profile-info` | `…/settings/profile-info/` |
| `admin`, `admin-users`, `admin-jobs`, `admin-system`, `admin-platform-sync` | `/admin/*` | `src/app/(admin)/admin/` |

### Ekran görüntüsü OLMAYAN sayfalar (koddan incele)

`/blog/[slug]` · `/update-password` · `/onboarding` · `/messages/[id]`
→ Bunlar dinamik/akış sayfaları. Koddan oku, envantere yine de dahil et.

> ⚠ `/recap` ekranı **boş durumda** — recap cron'u henüz koşmadı. Bu bir hata değil;
> boş durumun metni tam da incelemen gereken şey.

> Yenilemek gerekirse: `node scripts/capture-screens.mjs`
> (kimlik bilgileri `.env.local`'den okunur). Klasör `.gitignore`'da — commit'lenmez.

---

## Faz 1 — Sayfa Envanteri ve Teşhis (yazma yok, sadece okuma)

> Bu fazda **hiçbir dosya değiştirilmez.** Çıktı tek bir rapordur.

**36 sayfa** var. Her biri için şunu üret:

`docs/reference/ui-metin-envanteri.md`

Her sayfa için tablo satırı:

| Sayfa | Amaç (1 cümle) | Bölümler | Metin sorunları | Öncelik |
|---|---|---|---|---|

**Sayfa listesi (rota → dosya):**

*Pazarlama (herkese açık — en yüksek öncelik):*
`/` · `/pricing` · `/blog` · `/blog/[slug]` · `/help` · `/privacy`

*Kimlik:*
`/login` · `/register` · `/forgot-password` · `/update-password` · `/onboarding`

*Uygulama (giriş yapmış kullanıcı):*
`/dashboard` · `/taste` · `/recap` · `/playlists` · `/playlists/[id]` · `/migrate` ·
`/discover` · `/messages` · `/messages/[id]` · `/profile` · `/u/[username]` · `/data`

*Ayarlar:*
`/settings` · `/settings/platforms` · `/settings/privacy` · `/settings/export` ·
`/settings/automations` · `/settings/profile-info`

*Admin (düşük öncelik, iç kullanım):*
`/admin` · `/admin/users` · `/admin/jobs` · `/admin/system` · `/admin/platform-sync`

**Her sayfa için sor:**
1. Bu sayfa kullanıcının hangi sorusunu cevaplıyor?
2. Hangi bölüm (section) hangi işi görüyor?
3. Her metin parçası **neden orada**? Boş/genel/otomatik-üretilmiş hissi veren var mı?
4. Boş durum (empty state), yükleme, hata mesajları var mı — yoksa **eksik** olarak işaretle.

**Özellikle ara:**
- Yer tutucu metin ("Lorem", "TODO", "Açıklama buraya")
- İngilizce sızıntısı (`Loading…`, `Submit`, `No data`)
- Jenerik hata mesajları ("Bir hata oluştu")
- Teknik jargon sızıntısı ("RPC", "cron", "payload", "sync")
- Tutarsız hitap (bir yerde "siz", başka yerde "sen")
- Eksik `aria-label`, boş `alt=""` (anlamlı görselde)

### Premium minimalizm lensi (Faz 1 teşhisine eklenti)

> Kaynak: minimalizm design spec + `rosso-design-system.md` + canlı ekran görüntüleri
> (`docs/archive/superpowers-gecmis/screens/`). Bu bölüm Faz 1 envanterine **ek sütun** olarak işlenir;
> yapısal/CSS değişiklik gerektiren maddeler yalnızca rapora yazılır (çakışma kuralı §1).

**Çekirdek ilke:** Ucuz markalar bağırır, premium markalar fısıldar. Metin katmanında bu;
aynı mesajın tekrarı, abartılı pazarlama dili, dekoratif jargon ve gereksiz üst-etiket (eyebrow)
birikimine karşı anlamına gelir.

**Faz 1 tablosuna ek sütun:** `Minimalizm / metin gürültüsü`

**Her sayfa için ek sorular:**
1. Aynı mesaj birden fazla yerde mi söyleniyor? (badge + başlık + alt metin tekrarı)
2. Bölüm etiketi (eyebrow) sidebar/nav ile tekrar ediyor mu?
3. Sayfada kaç birincil CTA metni var? (ideal: 1; ikincil linkler ayrı)
4. Boş veya sıfır değerler büyük tipografiyle mi sunuluyor?
5. Squint testi: bulanık bakınca tek mesaj mı okunuyor, yoksa 3+ başlık mı yarışıyor?

**Metin katmanında düzeltilebilir (Faz 2 kapsamı):**

| Sayfa | Sorun | Öneri |
|---|---|---|
| `/` (landing) | Hero + footer + nav'da "Rosso'yu dene" tekrarı | Nav veya footer'da ikincil dil; hero'da tek güçlü CTA metni kalsın |
| `/` | Feature kartlarında tag + başlık + açıklama (Playlist/Taste/Recap/Social) | Tag metnini kaldır veya başlığa birleştir; açıklamayı 1 cümleye indir |
| `/` | 3 istatistik satırı (3 Platform / 100% / 0 Veri kaybı) | Tek satır özet: "3 platform, tek arşiv" benzeri |
| `/pricing` | "Şimdilik ücretsiz" + ALFA + ÜCRETSİZ badge tekrarı | Tek ifade: "Alfa — ödeme yok" |
| `/pricing` | Her Pro özelliğinde "PLANLANAN" etiketi | Etiketleri kaldır; tabloda zaten ayrım var |
| `/login` | "VAULT ACCESS MODULE" dekoratif jargon | Kaldır veya "Güvenli giriş" gibi işlevsel tek satır |
| `/login` | Sol panel 3 maddelik özellik listesi landing ile tekrar | 1 cümle değer önerisi + "Bağlantı güvenli" yeter |
| `/dashboard` | `0 Favori Tür` büyük metrik olarak | "Henüz belirlenmedi" veya metrikten çıkar (mantık gerekiyorsa → rapor) |
| `/dashboard` | Platform grafiğinde `not_realtime` | Kullanıcı dili: "Diğer" veya gizle (veri kaynağı → rapor) |
| `/recap` | "Musical Journey" İngilizce başlık | "Müzikal yolculuk" |
| `/discover` | "KEŞİF" eyebrow nav ile tekrar | Eyebrow kaldır veya kısalt |
| `/taste` | Uzun şiirsel hero alt metni + meta satır yoğun | Alt metni 2 cümleye indir; meta tek satır |
| Cookie banner | İngilizce metin tüm pazarlama sayfalarında | Türkçe, sade, marka tonuyla uyumlu metin |

**Yalnızca rapora yaz (bu spec kapsamı dışı — yapı/CSS/mantık):**
- Landing `IdentityMarquee` kaldırma veya statikleştirme
- Landing ambient orb dekorasyonu
- Dashboard bilgi mimarisi (bölüm birleştirme, grafikleri `/data`'ya taşıma)
- Taste sayfa uzunluğu / bölüm sayısı azaltma
- Playlists oluşturucu sihirbazlaştırma
- `text-transform: uppercase` CSS ihlalleri (design system §6.0)
- 4 eşit feature kartı → asimetrik bento (layout)
- Settings renk paleti seçici sadeleştirme

**Sayfa bazlı öncelik (metin envanterine işlenecek):**

| Öncelik | Sayfa | Gerekçe |
|---|---|---|
| P0 | `/`, `/pricing` | İlk izlenim; badge/CTA/tekrar en yoğun |
| P0 | Cookie banner (pazarlama layout) | İngilizce + hero'yu kesiyor |
| P1 | `/dashboard`, `/login` | Teknik sızıntı + tekrarlayan metrik metinleri |
| P1 | `/taste`, `/recap` | Uzun anlatı + İngilizce başlık |
| P2 | `/discover`, `/playlists`, `/settings` | Küçük eyebrow/tekrar; playlists araç metinleri yoğun |
| Referans (iyi örnek) | `/discover` boş durum | Tek mesaj + tek ton — diğer sayfalara model |

---

## Faz 2 — Metin Kalitesi (uygulama)

Faz 1 raporundaki önceliğe göre sayfa sayfa ilerle.

### 2.1 Hata ve boş-durum mesajları (EN YÜKSEK ÖNCELİK)

Bu, Efendim'in açık talebi:
> *"Bir yerden hata çıksa dahi kullanıcıya hata olduğunu belli etmeyen,
> en güvenli ve dürüst biçimde."*

**Dürüstlük ilkesi:** Kullanıcıya yalan söyleme, ama teknik kusma da yapma.

| ❌ Kötü | ✅ İyi |
|---|---|
| "Bir hata oluştu" | "Spotify'a şu an ulaşamıyoruz. Birkaç dakika sonra tekrar dene." |
| "Error: 403 Forbidden" | "Spotify hesabın bu uygulamaya kayıtlı değil." |
| "Veri yok" | "Henüz yeterli dinleme geçmişin yok. Birkaç gün müzik dinle, buraya geri dön." |
| (sessizce boş sayfa) | Açıklayıcı boş durum + ne yapması gerektiği |

Her hata mesajı **üç şeyi** söylemeli: (1) ne oldu, (2) kimin sorunu, (3) ne yapmalı.

### 2.2 Sayfa metinleri
- Başlıklar: kısa, iddiasız, net.
- Açıklamalar: kullanıcının dilinde, teknik terim yok.
- Butonlar: fiil + nesne ("Playlist oluştur", "Spotify'ı bağla") — "Tıkla" ❌
- `metadata.title` / `description`: her sayfaya özgü, SEO-uyumlu.

### 2.3 Türkçe kalitesi
- Ek uyumu, kesme işareti (`Spotify'a`, `Rosso'nun`)
- Yabancı kelime yerine Türkçesi varsa Türkçesi (ama zorlama değil: "playlist" kalır, "senkronizasyon" → "eşitleme")
- Sayılar: `1.234` (binlik nokta), tarih: `10 Temmuz 2026`

### 2.4 Premium minimalizm — metin kuralları (Faz 1 bulgularından)

Bu kurallar Faz 2'de her metin düzenlemesinde kontrol listesi olarak kullanılır:

| ❌ Bağırma (ucuz algı) | ✅ Fısıldama (premium algı) |
|---|---|
| Aynı mesaj 3 yerde (badge + H1 + alt metin) | Mesaj bir kez, en güçlü konumda |
| "Devrim niteliğinde", "inanılmaz", "MEGA" tonu | Sakin, iddiasız, kanıta dayalı ifade |
| Dekoratif jargon ("VAULT ACCESS MODULE") | İşlevsel dil ("Güvenli giriş") |
| Eyebrow nav ile aynı kelime (KEŞİF / Recaplerin) | Eyebrow kaldır veya farklı bilgi ver |
| 3+ birincil CTA aynı sayfada | 1 primary buton metni; diğerleri secondary/link |
| İngilizce UI sızıntısı | Türkçe; marka adları (Spotify, Rosso) hariç |
| Teknik etiket kullanıcıya görünür (`not_realtime`) | Kullanıcı dili veya gizleme (mantık → rapor) |
| Boş metrik büyük tipografi (`0 Favori Tür`) | Pozitif çerçeve veya ikincil satır |

**Squint testi (metin):** Sayfadaki tüm H1/buton metinlerini listele. 2'den fazla
"ana aksiyon" hissi veren ifade varsa → sadeleştir veya rapora yaz.

---

## Faz 3 — Referans Analizi ve Pazarlama İçeriği

Efendim şu uygulamaların ekran görüntülerini sağlayacak:
**makromusic · stats.fm · Spotify (Wrapped) · Bumble**

> Ekran görüntüleri gelmeden bu faza başlama. Geldiğinde:

1. Her referans için: hangi bölüm, hangi metin, **neden işe yarıyor**?
2. Rosso'ya **özel** çıkarım yap — kopyalama. Rosso'nun kimliği müzik-merkezli;
   Bumble'ın flört dili birebir alınamaz.
3. `/` (landing) ve `/pricing` sayfalarının içeriğini bu çıkarımlarla güçlendir.
4. Çıktı: `docs/reference/ui-referans-analizi.md` + uygulanmış sayfalar.

⚠ **Landing redesign taslağı zaten var** (`rosso-landing-page-redesign-spec/`, uygulanmadı).
Önce onu oku; çelişki varsa rapora yaz, kendi başına karar verme.

---

## Faz 4 — Erişilebilirlik & Tutarlılık Taraması

- Her ikon-butonun `aria-label`'ı var mı?
- Anlamlı her görselin `alt`'ı var mı?
- Form alanlarının `label`'ı var mı?
- Aynı kavram her yerde aynı kelimeyle mi anılıyor? (Sözlük çıkar:
  "çalma listesi" mi "playlist" mi? — birini seç, her yerde kullan.)

Çıktı: `docs/reference/ui-terim-sozlugu.md` — terim sözlüğü.

---

## Multi-agent önerisi (paralel yürütme)

Cursor'un çoklu ajanı için doğal bölünme:

| Ajan | Kapsam | Çakışma riski |
|---|---|---|
| A | Pazarlama sayfaları (`(marketing)/**`) | yok |
| B | Uygulama sayfaları (`(dashboard)/**`) | yok |
| C | Kimlik + onboarding (`(auth)/**`, `onboarding/`) | yok |
| D | Bileşen metinleri (`src/components/**`) | ⚠ B ile çakışabilir → **B bitince başlat** |

Faz 1 (envanter) **tek ajanla** yapılmalı — bütünlüklü görüş gerekir.

---

## Teslim kriteri

- [ ] `npm run type-check` temiz
- [ ] `npm run lint` yeni hata yok
- [ ] `npm run build` geçiyor
- [ ] 3 rapor dosyası üretildi (envanter, referans analizi, sözlük)
- [ ] Faz 1 envanterinde `Minimalizm / metin gürültüsü` sütunu dolduruldu (§ Faz 1 eklentisi)
- [ ] Yapısal/CSS gerektiren minimalizm maddeleri envanterde **"rapor — spec dışı"** olarak işaretlendi
- [ ] **`worker/`, `supabase/`, `src/lib/`, `src/app/api/` dosyalarında SIFIR değişiklik**
      (`git status` ile doğrula — bu şart)
