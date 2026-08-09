# Mobil App Yeniden Kurulum — Uygulama Planı

> **Kaynak kararlar:** `mobil-web-yapi-kararlari.md` (Efendim onayladı)
> **Tasarım anayasası:** `docs/design/katmanlar/mobil-design.md` **V4** ★ BAĞLAYICI
> (V4 = V3 + **§19 SİNEMATİK DİL**, 2026-08-09'da eklendi)
> **Ana ilke:** *"Web nasılsa app de öyle."*
>
> **Durum (2026-08-09):** FAZ 0–9 uygulandı ve **APK üretildi**. Efendim APK'yı
> gerçek cihazda baştan sona test etti → **FAZ 10–16 açıldı.** Aşağıdaki
> "9 faz" bölümü artık **tarihsel kayıt**tır; aktif iş **FAZ 10+**'dadır.

---

## 🔴 APK TURU SONRASI — buradan başla

**Kanıt üçgeni** (üçü birlikte okunur):

| Kaynak | Ne var |
| --- | --- |
| `decisions/mobil-app-yeniden-kurulum-doğrulama.md` | Efendim'in cihaz turu — **2.697 satır**, ekran ekran istek |
| `decisions/mobil-gorsel-denetim-jarvis-bulgulari.md` | Aynı turun **kök neden** analizi (kodda doğrulandı) |
| `lighthouse/app-gorsel-denetim/09-08-26/` | **52 ekran görüntüsü** (23:11–23:20) |

> 📸 **Görsel iş yaparken bu klasörü aç.** Bir maddenin *neden* yanlış olduğu
> çoğu zaman ekran görüntüsünde tek bakışta görülür; metin tarifi yetmez.
> Örnek: "metin kırpılıyor" demek yerine `23:16:43` karesine bakmak, `4.780`
> sayısının **üst yarısının** kesildiğini gösterir.

### Efendim'in tek cümlelik hedefi

> *"Mobil app 'işlevsel bir mobil uygulama' olmaktan çıkıp **'premium,
> sinematik, modern bir müzik deneyimi'** hissine yaklaşmalı."*

### Değişmeyen üç kırmızı çizgi

| # | Kural | Neden |
| --- | --- | --- |
| 1 | **Çalışan fonksiyonu bozma** | Efendim açıkça yazdı; navbar · Geçmiş süzgeci · playlist detayı · logout **iyi** |
| 2 | **Efekt bombardımanı değil** | *"neon gaming UI"* yasak; hedef *"düz dikdörtgen"* ile *"neon tabela"* arası **premium orta nokta** |
| 3 | **Web = mobil, aynı ürünün iki yüzü** | Mobilde özellik **kaybolmaz**; yalnız sunum adapte edilir |

### Kök nedenler — 20+ belirti, 6 sebep

Yüzeydeki onlarca hata bu altıya iniyor. Faz sıralaması **buna göre** kuruldu:

| # | Kök neden | Kaç yüzey | Faz |
| --- | --- | --- | --- |
| **K1** | `WEB_BASE` APK'da boş → tüm dış bağlantılar ölü | 5 giriş | **10** |
| **K2** | Bildirim ikonu `navigate('Settings')` | 1 (ama güven kırıcı) | **10** |
| **K3** | `usePeriodPackage()` **dönem almıyor** — paket yalnız *alltime* | Ana Sayfa | **11** |
| **K4** | 6 ekran **20–27 satırlık boş iskelet**, sahte "hazırlanıyor" | 6 ekran | **12** |
| **K5** | Recap kartlarında `adjustsFontSizeToFit` **0 kullanım** | 11 metin stili | **13** |
| **K6** | Ortak bileşen yok → aynı sorun her ekranda ayrı | Tüm segmented control'ler | **14** |

---

---

## 🎨 TASARIM ÇERÇEVESİ (her fazda geçerli)

`mobil-design.md` V3 olarak yeniden yazıldı. Plandaki her iş bu belgeye tabidir.
Uygulama sırasında **sürekli açık tutulacak** maddeler:

| Kural | Nerede | Neden kritik |
| --- | --- | --- |
| **§0 Web↔mobil eşitliği** | Her ekran | Section listesi ve sıra web'den kopyalanır |
| **§6.3 Safe area zorunlu** | Tam ekran sahneler | B1'in kök nedeni |
| **§7 Faz kilidi = mühürlü göster** | Her kilitli yüzey | Gizleme düzeni bozar |
| **§8 BEŞ durum** | Her liste/ekran | yükleniyor·boş·hata·hazırlanıyor·çevrimdışı |
| **§9.1 Chrome↔içerik sözleşmesi** | Recap/Journey | Yorum iddia ediyorsa kod yapmalı |
| **§5 Ellipsis yasağı** | Her metin | `…` = tasarım hatası işareti |
| **§14 Token kırmızı çizgisi** | Her sorgu | `select('*')` sessizce sızdırır |

### Katman sınırı

| Ekran | Hangi design.md |
| --- | --- |
| Dashboard · Social · Playlists · History · Profil · Ayarlar · **Recap listesi** | `dashboard-design.md` + `mobil-design.md` |
| Recap **story** · Journey immersive | `recap-journey-design.md` + `mobil-design.md` §9 |

⚠ En sık karışan sınır: `/recap` **liste** Dashboard katmanıdır, story değil.

### UX yasaları — hangi fazda hangisi

| Faz | Öne çıkan yasa | Uygulaması |
| --- | --- | --- |
| 0 | **Fitts** #10 | 44pt hedef sistemi, `touchTargetCompact` deseni |
| 1 | **Jakob** #13 · **Hick** #1 | Nav konumları tahmin edilebilir · 5 sekme sınırı |
| 4 | **Serial Position** #8 | Dashboard: önemli olan başta ve sonda |
| 5 | **Hick** #1 · **Miller** #11 | Social 3 sekme (5 değil) · liste 3–6 kırpma |
| 6 | **Peak-End** #20 | Kapak açar, plaket kapatır |
| 7 | **Progressive Disclosure** #4 | Kütüphane klasörleri kapalı başlar |
| 8 | **Endowed Progress** #18 | Onboarding ilerlemesi sıfırdan başlamaz |
| 9 | **Recognition > Recall** #12 | Offline'da eylem gizlenmez, pasifleşir |

🚫 **Trust kategorisi kullanılmaz** (Social Proof · Scarcity · Loss Aversion) —
Rosso'nun *"manipülatif dönüşüm taktiklerini reddet"* ilkesi.

---

## 📊 Derin okuma bulguları

### Ölçek farkı

| | Dosya | Satır |
| --- | --- | --- |
| Web (`src/`) | **419** | **45.800** |
| Mobil (`apps/mobile/src/`) | **97** | **13.349** |
| Oran | %23 | **%29** |

### Bileşen klasörü kıyası

Web'de **24 klasör**, mobilde **3** (+ 2 tekil dosya).

| Web klasörü | Mobil karşılığı |
| --- | --- |
| `journey/` | ✅ **var** (10 bileşen) |
| `recap/` | ✅ **var** (13 kart + 5 çerçeve) |
| `ui/` | ⚠ tek dosyada (`ui.tsx`, 971 satır, 22 bileşen) |
| `phase/` | ⚠ yalnız tam-ekran kilit |
| `charts/` · `history/` · `playlists/` · `social/` · `profile/` · `taste/` · `settings/` · `catalog/` · `library/` · `media/` · `mood/` · `automations/` · `auth/` · `export/` · `dashboard/` · `nav/` · `user-avatar/` · `vibe-cards/` · `design/` · `marketing/` | ❌ **YOK** |

⚠ **Düzeltme:** Önceki yüzeysel taramada "Journey mobilde yok" demiştim —
**yanlıştı**. `JourneyImmersiveScreen` 476 satır, `JourneyYearsScreen` 235
satır, 10 bileşen var. Eksik olan **Recap'ten giriş kartı**.

---

## 🔴 BULGULAR — kök nedenleriyle

### B1. Recap story: chrome içeriği eziyor *(Efendim'in 2.3 şikayeti)*

**Kanıt:**
- `recap-story-chrome.tsx` → `StyleSheet.absoluteFillObject`, `zIndex: 2`
- `RecapStoryScreen` → kartlar `<View style={{ width, flex: 1 }}>` içinde
- `recap-card-frame.tsx` yorumu: *"chrome overlay ile uyumlu padding"* →
  **kodda hiç padding YOK** (`flex: 1` + `overflow: hidden`)
- **13 kartın hiçbirinde** `useSafeAreaInsets` kullanımı yok (ölçüldü: 0 dosya)
- Kartlarda `paddingTop` / `paddingBottom` tanımı yok (ölçüldü: 0 eşleşme)

**Sonuç:** Story-bar (üstte, `insets.top + 44pt`), kapatma düğmesi ve
footer (`1/13`) kartın üstünde yüzüyor; kart tam ekranı kapladığı için
metinler **üstten ve alttan kırpılıyor**. Yorum bir şey iddia ediyor,
kod yapmıyor.

### B2. Detay sayfaları hiç yok

**Kanıt:** `src/screens/` altında `track|artist|album` eşleşmesi **0 dosya**.
Rota envanteri: `Automations · Chat · Data · History · Home · HomeMain ·
JourneyImmersive · JourneyYears · Library · PlaylistDetail · PlaylistsMain ·
Profile · ProfileMain · Recap · RecapList · RecapStory · Settings · Social ·
SocialMain · Taste · TasteMain` → **track/artist/album YOK**.

**Tıklanabilirlik ölçümü:**

| Ekran | `onPress` sayısı |
| --- | --- |
| `HistoryScreen` | **0** |
| `PlaylistDetailScreen` | **0** |
| `HomeScreen` | 4 (yalnız "Tümü" bağlantıları) |
| `ProfileScreen` | 4 |
| `TasteScreen` | 7 |

Yani Efendim'in *"app'te hiçbir şekilde açılmıyor"* tespiti **birebir doğru**.

### B3. Faz kilidi felsefeye aykırı

`phase-locked.tsx` → **tam ekran engel** döndürüyor (başlık + açıklama + CTA).
Efendim'in kararı: *"blur + mühür, düzen bozulmaz, kilit titreşir, congrats
ile açılır."* Mevcut kod tam tersini yapıyor. ⚠ **Web'de de aynı sorun**:
`{caps.canSeeX && ...}` ile bölüm tamamen gizleniyor.

### B4. Social 2 sekme, olması gereken 3

`SocialScreen` → `'discover' | 'messages'`. Karar: **Eşleşme · İstekler ·
Sohbetler**. Ayrıca:
- Öneri kartları **tıklanamıyor** (profil açılmıyor)
- Aksiyon yok (Tanış / Geç / Kabul / Reddet)
- Filtre paneli yok
- Rozet yalnız sohbet satırında, sekme başlığında yok

### B5. Dashboard 8 bölümden 3'ü var

Karar tablosu (Bölüm 1) uyarınca eksikler: FreshnessBar · StatBar'ın 2 metriği ·
Son Dinlenenler · Recaplerin · dönem seçici · Dinleme Dağılımı · Taste CTA.
Fazlalıklar (silinecek): Türler · En çok şarkılar · En çok sanatçılar.

### B6. Veri katmanı dar

Web `src/lib/` **37 alan**, mobil **28 dosya** ama çoğu journey/recap.
Mobilde **hiç olmayan** alanlar: `catalog` · `playlists` (öneri/üretim) ·
`social` (aksiyonlar) · `profile` (düzenleme) · `analytics` · `export` ·
`spotify` · `images` · `security` · `logging` · `observability`.

### B7. Kimlik akışı yarım

Mobilde yalnız `LoginIntro` + `LoginScreen`. Yok: **kayıt · şifremi unuttum ·
şifre yenileme · onboarding · pricing**.

### B8. Offline tanımsız

`OfflineBanner` var (NetInfo ile çalışıyor, ince şerit). Ama:
- Cache tek süre (24 saat) — tip ayrımı yok
- `messages` + `conversations` blocklist'te → **9.3 kararıyla çelişiyor**
- "Connection lost paneli" (9.5) **yok**
- Online'a bağlı özelliklerin offline davranışı tanımsız

### B9. Ayarlar bento değil

`SettingsScreen` 256 satır, düz liste. Karar: **bento grid** (web'deki gibi).

### B10. Bildirim altyapısı sıfır

DB'de `notifications` tablosu **yok**. `unread.ts` yalnız sayı döndürüyor.
Ne panel var, ne ikon, ne olay kaydı — **web'de de yok**.

---

## 🔧 MÜHENDİSLİK DENETİMİ (2026-08-07, ölçülmüş)

Plana yazılım mühendisi gözüyle bakıldığında çıkan bulgular. Tasarım
bulgularından **ayrı** tutuldu; bunlar performans/güvenlik/kod kalitesi.

### ✅ İyi durumda olanlar

| Alan | Ölçüm |
| --- | --- |
| **Token kırmızı çizgisi** | `select('*')` **0 ihlal**; `platform_connections` kolonları açıkça sayılmış (`library.ts:174`) |
| **Retry politikası** | `retry: 2` + üstel geri çekilme (max 5sn); mutasyonlarda `retry: 0` — doğru |
| **Bağımlılık yüzeyi** | 25 paket, hepsi Expo SDK 54 uyumlu; gereksiz ağırlık yok |
| **Hata yutma** | 8 `catch` bloğu, hepsi **gerekçeli** (örn. okundu işareti sohbeti bozmamalı) |

### 🔴 M1 — Sayfalama HİÇ YOK

**Ölçüm:** `queries.ts`'te 3 limit var, hepsi **sabit**: `p_limit: 12` ·
`p_limit: 100` · `p_limit: limit`. `useInfiniteQuery` **0 kullanım**,
`.range()` **0 kullanım**.

**Risk:** History/Playlists/Social listeleri büyüdükçe tek seferde 100 satır
çekilir; 8.341 şarkısı olan kullanıcıda ilk açılış yavaşlar, bellek şişer.
Web'de sunucu bileşeni bunu absorbe ediyor, mobilde **cihaz** ödüyor.

**Çözüm → FAZ 3'e madde:** `useInfiniteQuery` + `.range()` ile sayfalama;
`FlatList` `onEndReached` ile bağlanır.

### 🔴 M2 — Liste sanallaştırma kuralı ihlali (design.md §13)

**Ölçüm:** `ScrollView` + `.map()` birlikte kullanan **6 dosya**:

| Dosya | Sınırsız büyür mü |
| --- | --- |
| `SocialScreen.tsx` | ✅ **evet** — sohbet/öneri listesi |
| `JourneyYearsScreen.tsx` | ✅ **evet** — yıl sayısı artar |
| `JourneyImmersiveScreen.tsx` | ⚠ bölüm sayısı sabit değil |
| `journey-chapter-rail.tsx` · `journey-cover-strip.tsx` | ⚠ kapak sayısı |
| `ui.tsx` | ❌ hayır (sabit içerik) |

**Çözüm → FAZ 5/6'ya madde:** Sınırsız olanlar `FlatList`'e çevrilir.

### 🔴 M3 — Veri katmanının TAMAMI testsiz

**Ölçüm:** 16 test dosyası var, **108 test geçiyor** — ama hepsi saf mantıkta
(format, renk, parse). Test **olmayan** kritik dosyalar:

`queries.ts` (613 satır) · `packages.ts` · `library.ts` (378) · `auth.tsx` ·
`supabase.ts` · `phase.ts`

**Risk:** Faz 3'te veri katmanı büyük ölçüde değişecek (sayfalama, yeni
sorgular, cache tipleri). Testsiz refactor = sessiz regresyon.

**Çözüm → FAZ 3'e ön koşul:** Değiştirilecek her fonksiyon için önce
karakterizasyon testi. RN bağımlılığı sorun çıkarırsa saf mantık ayrılır
(mevcut `chronotype.ts` deseni).

### 🟡 M4 — Cache politikası dağınık

**Ölçüm:** 5 farklı `staleTime` değeri elle serpiştirilmiş
(30sn · 60sn · 2dk · 5dk · 10dk), `gcTime` ise **tek** (`24 saat`).

**Sorun:** Kararlaştırdığımız **tip bazlı süreler** (recap 30 gün · paket
24 saat · social 1 saat · mesaj 7 gün) bu yapıya oturmaz — `gcTime` tekse
30 günlük recap cache'i 24 saatte çöpe gider.

**Çözüm → FAZ 3'e madde:** Merkezî `CACHE_POLICY` sözlüğü; her sorgu
tipini oradan alır. Elle `staleTime` yazımı yasak.

### 🟡 M5 — `React.memo` neredeyse yok

**Ölçüm:** Yalnız 2 dosyada (`JourneyYearsScreen`, `RecapScreen`).
`ListRow`, `CoverArt` gibi liste içi bileşenlerde **yok**.

**Risk:** FlatList satırları her render'da yeniden çizilir → kaydırmada
frame düşer. design.md §13 `React.memo` diyor, kod uygulamıyor.

**Çözüm → FAZ 0'a madde:** Liste bileşenleri `memo` ile sarılır, prop'lar
stabil tutulur (`useCallback`).

### 🟡 M6 — Bildirim altyapısı: ölçek riski

`notifications` tablosu Faz 9'da kurulacak. Mühendislik gereksinimleri
plana yazılmalı:

| Konu | Gereksinim |
| --- | --- |
| **Yazma yükü** | Olay üretimi trigger mı, cron mu? Trigger her mesajda satır yazar |
| **Okundu işareti** | Toplu güncelleme (`mark_all_read`) — satır satır değil |
| **Temizlik** | Eski bildirim silme cron'u — tablo sınırsız büyümez |
| **Gruplama** | *"x kişisinden mesaj"* → **DB'de** gruplanır, UI'da değil |
| **RLS** | Yalnız `user_id = auth.uid()` okur |
| **Realtime** | Supabase realtime mi, polling mi? Pil maliyeti farklı |

### 🟢 M7 — Faz 2 (web değişimi) geri alma stratejisi

Rota değişimi geniş: `/discover` + `/messages` → `/social`, `/mood` →
`/playlists/mood`, `/settings/automations` → `/playlists/create`.

**Gereksinim:**
- Eski rotalar **301 redirect** ile korunur (yer imi/paylaşılan link kırılmaz)
- Değişiklik **tek commit'te** değil, rota rota
- Her adımda `build` + `test` + `lint` + `type-check`
- ⚠ `middleware.ts` rota korumasını da güncelle — yeni rota kilitli kalabilir

---

## 🗺 FAZ 10–16 — APK turu sonrası (★ AKTİF)

> **Sıralama gerekçesi:** Önce **kırık** (kullanıcı erişemiyor), sonra **yalan**
> (yanlış veri/mesaj), sonra **eksik** (ekran yok), sonra **çirkin** (görsel).
> Bir kullanıcı yanlış veriye kızar, çirkin arayüze alışır — ama ikisi de
> olmamalı. Görsel iş **en sona** konmadı; **12'den itibaren** her fazın
> içinde §19 uygulanıyor, çünkü ekranı iki kez yazmak israftır.
>
> Her faz sonunda: `npm run mobile:check` (type-check + test + doctor 18/18).
> ⚠ Efendim'in görsel onayı olmadan bir faz "bitti" sayılmaz.

---

### 🔴 FAZ 10 — Erişim kırıkları *(kullanıcı duvara çarpıyor)*

**Neden ilk:** Bunlar estetik değil, **erişim** sorunu. Kullanıcı KVKK
verisine, yardıma, gizlilik politikasına **ulaşamıyor**.

| # | İş | Kök neden (ölçüldü) |
| --- | --- | --- |
| 10.1 | `WEB_BASE`'i EAS build'e geçir | `eas.json`'da **hiçbir profilde `env` yok**; `app.json extra`'da `webBase` yok → APK'da `''` |
| 10.2 | `WEB_BASE` yoksa **açılışta uyar**, sessiz kalma | Şu an hata ancak kullanıcı tıklayınca çıkıyor |
| 10.3 | Hata mesajını dürüstleştir | *"tarayıcı bulunamadı"* yanlış suçlama — sebep yapılandırma |
| 10.4 | Bildirim ikonu → **bildirim paneli** | `HomeScreen.tsx:135` → `navigate('Settings')` |
| 10.5 | Okunmamış rozeti bağla | `TopBar` rozeti **hazır**, `unreadCount` hiç geçilmiyor |
| 10.6 | Web'de de bildirim rotasını denetle | Efendim: *"web'de de yanlışsa düzelt"* |
| 10.7 | Geri yığını denetimi | Ayarlar→Veri→Geri **Listeler**'e atıyor |

**Doğrulama (cihazda):**
`Ayarlar → 5 girişin 5'i` açılıyor · `Bildirim → panel` (Ayarlar **değil**) ·
`Ana Sayfa→Ayarlar→Veri→Geri→Ayarlar→Geri→Ana Sayfa`

> ⚠ 10.1 **`.env`/build yapılandırması** — project rules §6 gereği Efendim'e
> sorulur, tek başıma değiştirmem.

---

### 🔴 FAZ 11 — Yanlış veri *(app yalan söylüyor)*

**Neden ikinci:** Kullanıcı yanlış sayıya **güvenir**, sonra güveni kırılır.
Çirkinlikten daha zararlıdır.

#### 11.1 Dönem süzgeci — kök neden bulundu

```
HomeScreen.tsx:119   topTracks = p?.top_tracks         ← p = usePeriodPackage()
packages.ts:152      usePeriodPackage()                ← parametre YOK
                     queryKey: ['pkg','period']        ← tek statik paket
PeriodPackage        { summary, top_tracks, top_artists }  ← dönem boyutu YOK
```

Web'in kendi kodu sebebi yazıyor (`src/lib/analytics/engine.ts:132`):

> *"⚠ **YALNIZ `alltime`** + tam geçmiş. … Efendim'in kararı: hafta/ay/yıl
> **RPC'de kalır** — zaten hızlılar VE sık değişiyorlar; paketlenselerdi
> kullanıcı dün dinlediğini bugün 'bu hafta'da göremezdi."*

**Yani mobil, paketi tek veri kaynağı sanıyor ve RPC yolunu hiç çağırmıyor.**

| # | İş |
| --- | --- |
| 11.1a | `alltime` → paket (mevcut hızlı yol **korunur**) |
| 11.1b | hafta/ay/yıl → `recap_top_tracks(p_user_id, p_from, p_to, p_limit)` |
| 11.1c | `queryKey`'e dönem ekle — yoksa React Query **aynı cevabı** verir |
| 11.1d | Tarih aralığı **İstanbul günü** ile hesaplanır (`rosso_bugun()` dersi) |

#### 11.2 Diğer veri/mesaj yalanları

| # | İş | Belirti |
| --- | --- | --- |
| 11.2 | Şarkı/Sanatçı toggle'ı ekle | `top_artists` **pakette zaten var**, UI hiç çizmiyor |
| 11.3 | Sosyal boş-durum çelişkisi | 1 eşleşme kartı var, altında *"Şimdilik öneri yok"* |
| 11.4 | Playlist varsayılan sıralaması | `useState<SortKey>('name')` → **`'recent'`** olmalı |
| 11.5 | Sıralamanın gerçekten çalıştığını ölç | Ada/Boyuta/Yeni üçü de doğrulanır |

**Doğrulama:** Haftalık ≠ Aylık ≠ Yıllık ≠ Tüm Zamanlar — **sayılar farklı**.
⚠ Haftalık listede 249 çalma **matematiksel olarak imkânsız**; kabul ölçütü bu.

---

### 🟠 FAZ 12 — Boş iskeletler *(vaat edilen ama olmayan ekranlar)*

**Ölçülen gerçek:** 6 ekran 20–27 satır ve `PreparingState` gösteriyor —
*"Dinleme verin işlendikçe belirecek, birkaç saat sürebilir."*
**Kullanıcının 113 listesi var.** Mesaj yalan.

| # | Ekran | Şu an | Web karşılığı |
| --- | --- | --- | --- |
| 12.1 | `AlbumDetailScreen` | 20 satır iskelet | albüm sayfası |
| 12.2 | `LikedSongsScreen` | 20 satır iskelet | `/playlists/liked` |
| 12.3 | `MoodScreen` + `MoodDetailScreen` | 20+24 satır | `/playlists/mood/*` |
| 12.4 | `CreatePlaylistScreen` | 20 satır | `/playlists/create` |
| 12.5 | `PublicProfileScreen` | 27 satır | `/u/[username]` — **Social profil açılmamasının sebebi** |
| 12.6 | Otomasyonlar rotası | Playlist Oluştur'a gidiyor | semantik yanlış |

**Kural (mobil-design §19.7):**

| Durum | Yüzey |
| --- | --- |
| Paket üretilmedi | `PreparingState` ✅ |
| Kullanıcının verisi yok | `EmptyState` |
| **Ekran yazılmadı** | 🚫 rota **açılmaz** — ya yaz, ya girişi kaldır |

⚠ 12.6: Automations backend yoksa **Playlist Oluştur'u Automations diye
kullanma**; dürüst "yakında" durumu göster ama **rota semantiği doğru olsun**.

---

### 🟠 FAZ 13 — Recap & Journey sinematiği *(imza yüzey)*

**Neden burada:** Recap ürünün imzası; okunamıyorsa geri kalan her şey boşa.

#### 13.1 Metin kırpılması — K5

```
components/recap/cards/*  → fontSize ≥ 30 olan 11 stil
                            adjustsFontSizeToFit: 0 kullanım
streak 96 · cover 64 · manifesto 60 · obsession 48 · discovery 42 …
```

RN'de `Text` **kendiliğinden küçülmez**; web'deki `clamp()` porta taşınmamış.
Çözüm `mobil-design.md` §19.6.

| Kart | Görüntü kanıtı | Belirti |
| --- | --- | --- |
| 1/12 kapak | `23:16:41` | `JULY 2026` kırpık |
| 2/12 | `23:16:43` | `4.780` üst yarısı yok · `ŞARKI` ikiye bölünmüş |
| 10/12 | `23:16:56` | `SEHRIME BOMBALAR` — **Ş/İ kaybı** + kırpılma |
| 12/12 | `23:16:59` | plaket sıkışık |

⚠ Türkçe karakter kaybı ayrı bir bulgu: `ŞEHRİME` → `SEHRIME`. Font
fallback devrede — ölçekleme düzeltilirken **bu da doğrulanır**.

#### 13.2 Journey — scrim sırası (K3'ün görsel kardeşi)

```jsx
<View style={styles.stage}> … kimlik kartı + başlık … </View>
<View style={styles.scrim} />        ← absoluteFill, İÇERİKTEN SONRA
```

RN'de sonraki kardeş **üstte** boyanır → perde sahneyi bastırıyor
(`journey-hero.tsx`). Doğru sıra `mobil-design.md` §19.3.

| # | İş |
| --- | --- |
| 13.3 | Journey yıl seçici — *"sayfaya yapıştırılmış şerit"* hissi giderilir |
| 13.4 | **Endless loop** — web'de var, mobilde yok (otomatik + gesture) |
| 13.5 | Journey navigasyon zinciri **düzleştirilir** → `Taste → Journey` |
| 13.6 | Recap → *"Müzikal Yolculuk"* kartı Journey önizlemesi olur |
| 13.7 | Ana Sayfa Recap kartlarına **vibe görseli** gelir |
| 13.8 | 2026 yıllık arşiv kartına görsel |

⚠ **Korunacak:** *"O yılın yüzleri"* podyumu · *"Yolculuğun başladığı an"* ·
Recap arşiv kartlarının kare vibe düzeni — Efendim üçünü de **iyi** buldu.

---

### 🟠 FAZ 14 — Ortak bileşen sistemi *(K6 — tek seferde çöz)*

**Neden tek faz:** Aynı problem 8+ ekranda tekrar ediyor. Tek tek düzeltmek
hem israf hem de **zamanla birbirinden kopan** implementasyonlar üretir.

| # | Bileşen | Bugün nerede kırık |
| --- | --- | --- |
| 14.1 | `SegmentedControl` | Dönem · Şarkı/Sanatçı · Sıralama · Social 3 sekme · History **3 süzgeç** |
| 14.2 | `CinematicBackground` | Hiç yok — her ekran düz zemin (§19.1) |
| 14.3 | `CinematicCard` | Kartlar zeminden ayrışmıyor (Listeler·Ayarlar·Ana Sayfa) |
| 14.4 | `ActionButton` | Tanış/Geç/Kabul/Reddet *"çok kaba"* |
| 14.5 | `Avatar` tek kaynak | Social'da hep baş harf çıkıyor |
| 14.6 | `TimeDistribution` | Ana Sayfa **ve** Taste aynı grafiği ayrı çiziyor |
| 14.7 | `VibeCard` | Taste kimlik kartı **ve** Journey hero aynı olmalı |
| 14.8 | `ArtworkAtmosphere` | Detay sayfaları için (§19.4) |

**Kabul:** Bir bileşen düzeldiğinde **tüm çağıranlarda** düzelir. İki ayrı
implementasyon kalmışsa faz bitmemiştir.

---

### 🟡 FAZ 15 — Ekran bazlı sinematik geçiş

FAZ 14'ün bileşenleri ekranlara **bağlanır**. Sıra Efendim'in öncelik
listesinden:

| # | Ekran | Ana iş |
| --- | --- | --- |
| 15.1 | **Onboarding** | Efendim'in 1. önceliği — *"web marketing'e kıyasla çok geride"* |
| 15.2 | Ana Sayfa | istatistik kartları · dağılım grafiği · Taste CTA kartı |
| 15.3 | Taste | hero + **Tür DNA tıklanabilir** · *"Nereden dinliyorsun"* kartı **kaldırılır** |
| 15.4 | Listeler | kart ayrışması · **arama** (yok) · klasörler · grid/list |
| 15.5 | Detay sayfaları | Playlist·Şarkı·Sanatçı·Albüm ortak hero mimarisi |
| 15.6 | Social | aksiyon butonları · profil geçişi · **sohbet yatay kayması** |
| 15.7 | Sohbet | klavye davranışı (header kayboluyor) · balon/input inceltme |
| 15.8 | History | 3 büyük toggle → kompakt süzgeç · **"Playlist oluştur"** CTA'sı |
| 15.9 | Ayarlar | Bento **korunur**, sinematik hale gelir · Hesabım düzenlenebilir |
| 15.10 | Profil | web parite section'ları |

⚠ **15.3 dikkat:** *"Nereden dinliyorsun · Spotify %100"* kartı kaldırılıyor —
tek platform varken bilgi taşımıyor. Boşluk **doldurulmaz**, spacing düzeltilir.

⚠ **15.6 yatay kayma:** `23:18:45` karesinde sohbet ekranı yatay kaymış
(solda sekme şeridi parçası görünüyor). 🚫 Yatay scroll **bağlayıcı yasak**.

---

### 🟡 FAZ 16 — Görsel dolum + son denetim

| # | İş |
| --- | --- |
| 16.1 | **Artwork fallback fetch** — web'de `/api/images/{artist,track,playlist}` **var**, mobil bu yolu **hiç çağırmıyor** (ölçüldü: 0 kullanım) |
| 16.2 | Profil fotoğrafları — Social'da hep baş harf çıkıyor |
| 16.3 | Playlist detayında **süre tutarsızlığı** (bazı şarkıda var, bazısında yok) |
| 16.4 | Sürüm etiketi stratejisi (`Rosso 0.1.0`) |
| 16.5 | `mobil-design.md` **§18 + §19** tam denetimi |
| 16.6 | 360×640 + reduce-motion senaryoları |
| 16.7 | **TalkBack turu** (hiç yapılmadı) |

> ⚠ 16.1 kök neden **ölçülmeli**: web'in API rotaları Spotify'a canlı gidiyor.
> Mobilin aynı rotayı çağırması mı, yoksa cron backfill'e bırakması mı doğru —
> **karar ölçümden sonra**. Rate-limit dersi (400 istek/gün) burada geçerli.

---

## 📸 Görsel referans kullanımı

`lighthouse/app-gorsel-denetim/09-08-26/` — 52 kare, dosya adı **zaman damgalı**.

> ⚠ Bu klasör **gitignore'da** (`/lighthouse/`, 32 MB) — repoda değil, yalnız
> Efendim'in diskinde. Başka bir makinede plan uygulanacaksa kareler ayrıca
> alınmalı. *(Kasıtlı: 772 MB'lık ekran görüntüsü push'u 2026-08-08'de
> GitHub sınırını aşmıştı; denetim görselleri artık repoya girmiyor.)*

| Konu | Kare |
| --- | --- |
| Onboarding 3 adım | `23:11:48` → `23:12:02` |
| Ana Sayfa tam | `23:13:10` |
| Dönem süzgeci (4 sekme, **aynı veri**) | `23:13:24` → `23:13:29` |
| Taste | `23:13:56` |
| Journey yıllar / immersive | `23:14:20` · `23:14:56` |
| Recap story 12 kart | `23:16:41` → `23:16:59` |
| Listeler + boş iskeletler | `23:17:48` → `23:18:18` |
| Social 3 sekme + sohbet | `23:18:45` → `23:19:11` |
| Geçmiş süzgeçleri (**doğru çalışıyor**) | `23:19:30` → `23:20:02` |
| Ayarlar + ölü bağlantılar | `23:20:09` → `23:20:34` |

---

## ✅ Bozulmaması gerekenler *(regresyon koruması)*

Efendim bunları **iyi** buldu. Her faz sonunda kontrol edilir:

- **Navbar** — 5 sekme, sıra, vurgulama, geçiş hızı *(Efendim: "yeniden tasarlama")*
- **Geçmiş süzgeçleri** — 3 boyut **doğru çalışıyor** (Ana Sayfa'nın aksine)
- **Playlist detay şarkı listesi** · **Son Dinlenenler** · **Recap arşiv kartları**
- **Journey "O yılın yüzleri"** podyumu · **"Yolculuğun başladığı an"**
- **Ayarlar Bento düzeni** · **Logout** · **Eşleşme veri akışı**

---

## 🗺 UYGULAMA PLANI — 9 faz *(TARİHSEL — FAZ 0-9, tamamlandı)*

> ⚠ Bu bölüm **arşiv kaydıdır**, aktif iş listesi değil. APK turu bazı
> "tamamlandı" iddialarını çürüttü — örneğin §KABUL "Detay ✅ Album ekranı var"
> diyor ama ekran **20 satırlık boş iskelet** (bkz. FAZ 12).
>
> Ders: *"Ekran dosyası var"* ≠ *"ekran çalışıyor"*. Rota sayımı parite ölçmez.

> Sıra bağlayıcı: her faz kendi doğrulamasını geçmeden sonrakine geçilmez.
> Faz sonunda: `type-check` + `test` + (mobil) `doctor`.

---

### ✅ FAZ 0 — TAMAMLANDI (2026-08-07)

**Doğrulama:** mobil type-check temiz · **137/137 test** (108'den +29) ·
`expo-doctor` **18/18** · web type-check temiz.

| # | Çıktı | Not |
| --- | --- | --- |
| 0.1 | `ui.tsx` 971 satır → `components/ui/` **10 modül** | barrel ile 46 çağıran dosya değişmedi |
| 0.2 | `HourlyBarChart` · `PeakRow` · `lib/chart-scale.ts` | recharts YOK, saf `View`; **20 test** |
| 0.3 | `PeriodSelector` | kilitli dönem **mühürlü görünür**, gizlenmez |
| 0.4 | `FreshnessBar` | 5sn cooldown · offline'da pasif |
| 0.5 | `TabBar` | 3+ sekmede **taşmaz**, rozet destekli |
| 0.6 | `BentoGrid` · `BentoRow` | **3 eşit kart yasağı kodda** (`__DEV__` uyarısı) |
| 0.7 | `CatalogRow` | **`onPress` ZORUNLU** — B2'nin panzehiri |
| 0.8 | `UserAvatar` | foto tabanlı; baş harf accent almaz |
| 0.9 | `LockedShell` | blur+mühür → titreşim → congrats (§7) |
| 0.10 | `ConnectionLost` · `OfflineNotice` | Efendim 9.4/9.5 |
| 0.11 | `StageFrame` · `StageContent` | **B1'in yapısal çözümü** (§9.1) |
| 0.12 | *(beş durum `states.tsx`'te mevcuttu)* | `PagedList` üçünü yönetiyor |
| 0.13 | `React.memo` liste bileşenlerinde | M5 |
| 0.14 | `PagedList` | FlatList + `onEndReached` — M1/M2 |
| 0.15-16 | `CACHE_POLICY` · `expo-image` politikası | M4; **9 test** |

⚠ **Bileşenler yazıldı, ekranlara BAĞLANMADI** — bağlama Faz 1+ işidir.

---

### FAZ 0 — Temel: tasarım sistemi + bileşen kütüphanesi *(referans)*

**Neden önce:** Efendim'in kararı — *"önce bileşenler, sonra sayfa yolları,
sonra bağlama."* Her fazın malzemesi burada üretilir.

| # | İş | Çıktı |
| --- | --- | --- |
| 0.1 | `ui.tsx`'i klasöre böl (971 satır → `components/ui/`) | bakım yapılabilir yapı |
| 0.2 | **Grafik bileşenleri** — 24 saat çubuk grafiği, oran çubuğu, spark | `components/charts/` |
| 0.3 | **Dönem seçici** (hafta/ay/yıl/tüm zamanlar, faz kilitli) | `components/ui/period-selector` |
| 0.4 | **FreshnessBar** (son güncelleme + Yenile) | `components/ui/freshness-bar` |
| 0.5 | **Sekme şeridi** — 3+ sekme, taşmayan, rozet destekli | `components/ui/tab-bar` |
| 0.6 | **Bento grid** bileşeni | `components/ui/bento` |
| 0.7 | **Liste satırı** varyantları (şarkı/sanatçı/albüm, tıklanabilir) | `components/catalog/` |
| 0.8 | **Avatar** (foto tabanlı, fallback baş harf) | `components/user-avatar` |
| 0.9 | **Kilit kabuğu** — blur + mühür + titreşim + congrats *(B3)* | `components/phase/locked-shell` |
| 0.10 | **Connection lost paneli** *(9.5)* | `components/offline/` |
| 0.11 | **Sahne çerçevesi** — chrome yüksekliğini yayınlayan kap *(§9.1)* | `components/scene/stage-frame` |
| 0.12 | **Beş durum sarmalayıcısı** *(§8)* | `components/ui/state-boundary` |
| 0.13 | **Liste bileşenleri `React.memo`** + stabil prop *(M5)* | `ListRow` · `CoverArt` · kart bileşenleri |
| 0.14 | **Sayfalanabilir liste kabuğu** — `FlatList` + `onEndReached` *(M1/M2)* | `components/ui/paged-list` |
| 0.15 | **Kademeli yükleme şablonu** — `placeholderData` ile persist cache'ten anında gösterim *(06 M2-C.1)* | `components/ui/progressive-screen` |
| 0.16 | **`expo-image` politikası** — `cachePolicy` + `priority` + placeholder (genre rengi) *(06 M2-C.3)* | `cover-art.tsx` genişletme |

### 🎨 Tasarım gereksinimleri (bileşen bazlı)

| Bileşen | Bağlayıcı kural |
| --- | --- |
| **Grafik (0.2)** | `dataRamp[5]` · accent **almaz** (§4 disiplini) · veri görselleştirme dışında `categoryColors` kullanılmaz |
| **Dönem seçici (0.3)** | Kilitli dönemler **mühürlü görünür**, gizlenmez (§7) |
| **Sekme şeridi (0.5)** | 3+ sekmede **taşmaz** — daha önce yakalanmış kırık; rozet desteği zorunlu |
| **Bento (0.6)** | 3 eşit kart **yasak** — asimetrik düzen (§ boyut = önem) |
| **Liste satırı (0.7)** | min 56px · **tıklanabilir** · detay rotasına gider (B2'nin panzehiri) |
| **Avatar (0.8)** | Foto yoksa deterministik gradyan + baş harf; baş harf **accent almaz** |
| **Kilit kabuğu (0.9)** | Blur gerçek içeriği örter — **sahte önizleme yok** (§7 dürüstlük şartı) · reduce-motion'da titreşim yerine statik vurgu |
| **Sahne çerçevesi (0.11)** | Chrome üst/alt yüksekliğini **ölçer ve yayınlar**; kart padding'i buradan gelir |

**Doğrulama:** Her bileşenin kendi testi + `mobil-design.md` §18 denetim
listesi. Ayrıca **360×640** (küçük ekran) ve **reduce-motion açık** iki
senaryoda kontrol.

---

### ✅ FAZ 1 — TAMAMLANDI (2026-08-07)

**Doğrulama:** mobil type-check temiz · **137/137** · doctor **18/18** ·
web type-check temiz.

| # | Çıktı |
| --- | --- |
| 1.1-1.3 | Bottom-nav **5 sekme**: `Playlists · Recap · [Dashboard] · Social · History`; Taste ve Profil sekmeden çıktı |
| 1.4 | `TopBar` — bildirim (rozetli) · ayarlar · **avatar** |
| 1.5 | Dashboard **merkezde ve her zaman vurgulu** (accent değil — o yalnız aktif sekmenin) |
| 1.6 | **27 rota**; yeni: `TrackDetail` · `ArtistDetail` · `AlbumDetail` · `PublicProfile` · `CreatePlaylist` · `Mood` · `MoodDetail` · `LikedSongs` |
| 1.7 | Detaylar stack push · Recap story + Journey immersive tam ekran (tab bar gizli) |
| 1.8 | `goBack()` bağlı · kaydırma jesti açık · Android donanım tuşu RN varsayılanı |
| + | `cross-tab.ts` — sekmeler arası gezinme, tip daraltma tek yerde |
| + | Journey **Recap'e taşındı** (eski Zevkin sekmesi kalktı) |

⚠ **Ekranlar henüz eski içerikle** — yeni bileşenler Faz 4+ ile bağlanacak.

---

### FAZ 1 — Navigasyon iskeleti *(referans)*

| # | İş |
| --- | --- |
| 1.1 | Bottom-nav'ı **5 sekmeye** çevir: Playlists · Recap · **Dashboard** · Social · History |
| 1.2 | Taste sekmesini kaldır *(S1: yalnız Dashboard'da CTA)* |
| 1.3 | Profil sekmesini kaldır → **üst şeride avatar** |
| 1.4 | Üst şerit: **bildirim · ayarlar · avatar** |
| 1.5 | Dashboard sekmesi **vurgulu** |
| 1.6 | Yeni rotalar: `Track` · `Artist` · `Album` · `Mood` · `MoodDetail` · `Create` · `Liked` · `PublicProfile` |
| 1.7 | Detay rotaları **stack push**, Recap/Journey **tam ekran** *(6.2)* |
| 1.8 | Android donanım geri tuşu + kaydırma jesti *(6.3)* |

**Doğrulama:** Her rotaya gidilebiliyor, geri dönülebiliyor; tab bar
immersive ekranlarda gizleniyor.

---

### ✅ FAZ 2 — TAMAMLANDI (2026-08-07) · commit `833e18c`

| # | Çıktı |
| --- | --- |
| 2.1 | `/discover` + `/messages` → **`/social`** (3 sekme, her biri rozetli) |
| 2.2-2.3 | `/mood` → `/playlists/mood` · `/settings/automations` → `/playlists/create` |
| 2.4 | Playlists hero **3 kart**: Create · Mood · Liked (Mood renkte ayrışır) |
| 2.5-2.6 | Date/Music toggle **kaldırıldı** · nav statik 5 madde · bildirim ikonu eklendi |
| 2.7 | Dashboard: Keşfet kartı + Playlistlerim CTA kaldırıldı |
| 2.8 | Journey **zaten Recap'in en üstündeymiş** — ölçümle doğrulandı |
| 2.10-2.12 | `ROUTE_CAPABILITY`'ye taşınan rotalar eklendi (M7) · 308 redirect |

**Doğrulama:** type-check temiz · 513/513 · **build geçti**.

### ✅ FAZ 3 — TAMAMLANDI (2026-08-07)

| # | Çıktı |
| --- | --- |
| 3.1-3.2 | `lib/catalog.ts`: `useRecentPlays` · `useTrackDetail` · `useArtistDetail` — şema **canlıda ölçüldü** (10/10 kolon) |
| 3.6+3.9 | **`CACHE_POLICY` bağlandı** — 14 elle `staleTime` merkezîleşti, `gcTime` tip bazlı (M4) |
| 3.7 | Mesajlar önbelleğe girdi; cache anahtarı **v2** · test eski davranışı koruyordu, düzeltildi |
| 3.8 | **Sayfalama** — migration 0254 (`p_offset`) + `useInfiniteQuery` (M1) |
| + | **B2 panzehiri**: `HistoryScreen` ve `PlaylistDetailScreen` artık tıklanabilir |

⚠ **Nöbetçi ilk denemede yakaladı:** `CREATE OR REPLACE` yeni parametre
eklemeye yetmiyor — PostgreSQL bunu **aşırı yükleme** olarak yaratır, eskisi
yaşamaya devam eder, PostgREST belirsizlikten (PGRST203) kırılırdı.
`DROP` + yeniden yaratma ile çözüldü.

**Ölçüldü:** sayfa 1 ↔ sayfa 2 **çakışma 0**.
**Doğrulama:** mobil 140/140 · doctor 18/18 · web type-check temiz ·
migration 0001-0254 boşluksuz, disk = canlı.

---

### FAZ 2 — Web tarafı yapısal değişiklikler *(referans)*

> ⚠ Mobil değil **web** işi, ama mobil ondan türeyecek — önce web oturmalı.

| # | İş |
| --- | --- |
| 2.1 | `/discover` + `/messages` → **`/social`** (3 sekme) |
| 2.2 | `/mood` → `/playlists/mood` |
| 2.3 | `/settings/automations` → `/playlists/create` (üstte manuel, altta otomasyon) |
| 2.4 | Playlists hero: 2 buton → **3 kart** (Create · Mood · Liked) |
| 2.5 | Sidebar: ☰ → logo → Dashboard · Social · Playlists · Recap · History |
| 2.6 | Bottom-nav (web mobil): Date/Music toggle **kaldır**, statik 5'li |
| 2.7 | Dashboard: Keşfet kartı **sil**, Playlistlerim CTA **sil**, sıra düzelt |
| 2.8 | Recap: Journey kartını **en üste hero** taşı *(2.1 kararı)* |
| 2.9 | Faz kilidi: gizleme → **mühürlü göster** *(B3)* |
| 2.10 | Eksik detay bağlantılarını tamamla *(6.1: "web'de bir iki yerde eksik")* |
| 2.11 | **`middleware.ts` rota koruması** güncelle *(M7)* — yeni rotalar kilitli kalmasın |
| 2.12 | **301 redirect** eski rotalardan yenilere |

### ⚠ Uygulama disiplini *(M7)*

- Değişiklik **rota rota**, tek dev commit değil
- Her adımda `build` + `test` + `lint` + `type-check`
- Eski rotalar 301 ile korunur — yer imi ve paylaşılan link kırılmaz
- `isRouteUnlocked()` faz kilidi listesi yeni rotalarla güncellenir

**Doğrulama:** web `build` + `test` + `lint` + `type-check`; eski rotalardan
yenilere yönlendirme (301) çalışıyor; faz kilidi yeni rotalarda doğru davranıyor.

---

### FAZ 3 — Mobil veri katmanı

| # | İş |
| --- | --- |
| 3.1 | Eksik sorgular: son dinlenenler · recap arşivi · platform · katalog detay |
| 3.2 | `catalog` modülü — track/artist/album detay verisi |
| 3.3 | `social` aksiyonları — istek gönder/kabul/reddet/geç/engelle |
| 3.4 | `playlists` — oluşturma, öneri, mood |
| 3.5 | `profile` — düzenleme, foto yükleme |
| 3.6 | Cache süreleri tip bazlı — **merkezî `CACHE_POLICY`** *(M4)* |
| 3.7 | `messages` blocklist'ten **çıkar** *(9.3)*, 7 gün |
| 3.8 | **Sayfalama** — `useInfiniteQuery` + `.range()` *(M1)* |
| 3.9 | `gcTime` tip bazlı — tek değer kalkar *(M4)* |
| 3.10 | **Waterfall denetimi** — bir isteğin sonucu diğerinin `enabled`'ını gereksiz bekletmesin *(06 M2-C.2)* |
| 3.11 | **`useFocusEffect` + `prefetchQuery`** — sekme öncesi ısıtma *(06 M2-C.1)* |

### ⚠ Ön koşul — karakterizasyon testleri *(M3)*

Veri katmanının **tamamı testsiz** (`queries.ts` 613 satır · `library.ts` 378 ·
`packages.ts` · `auth.tsx` · `supabase.ts` · `phase.ts`). Bu faz onları büyük
ölçüde değiştiriyor.

**Kural:** Değiştirilecek her fonksiyon için **önce** mevcut davranışı
donduran test yazılır, sonra değiştirilir. RN bağımlılığı engel olursa saf
mantık ayrılır (`chronotype.ts` deseni).

**Doğrulama:** Her sorgu **kimlikli** olarak canlıda ölçülür
*(ders: kimliksiz RPC ölçümü yanıltır — `rows=0` "yetki yok" olabilir)*.
Sayfalama için: 100+ satırlı listede ilk açılış süresi ölçülür.

---

### ✅ FAZ 4 — TAMAMLANDI (2026-08-07)

8 bölüm web ile **birebir** bağlandı: Genel Bakış · FreshnessBar ·
StatBar (**2 → 4 metrik**) · Son Dinlenenler · Recaplerin · Dinlemelerim +
dönem seçici · Dinleme Dağılımı · Taste CTA.

Kaldırılan: Türler · En çok şarkılar · En çok sanatçılar *(web'de `/gecmis`'te)*.
Son Dinlenenler ve Dinlemelerim satırları **tıklanabilir** (B2).

⚠ `MyProfile`'da `avatar_url` yok (ölçüldü) — `UserAvatar` gradyan çiziyor,
boş kutu değil. Foto desteği Faz 7'de.

### ✅ FAZ 5 — TAMAMLANDI (2026-08-07)

3 sekme: **Eşleşme** (eşleşmeler → öneriler alt alta) · **İstekler**
(eşleşme → tanışma) · **Sohbetler**. Her sekme kendi rozetiyle.

Önceki hâl: 2 sekme · kartlar tıklanamıyor · **hiçbir aksiyon yok**.
Artık **Tanış · Geç · Kabul Et · Reddet** çalışıyor.

Yeni veri katmanı `lib/social.ts` — 7 hook.

🔴 **RPC adı tahminim yanlış çıktı:** `request_match` yazmıştım, gerçek ad
**`send_match_request`**. Canlı imza ölçümü düzeltti — ölçüm olmasa "Tanış"
sessizce çalışmayan bir düğme olurdu.

**Doğrulama:** mobil type-check temiz · **140/140** · doctor **18/18** ·
web type-check temiz.

---

### FAZ 4 — Dashboard *(referans)*

Karar tablosundaki **8 bölüm**, sırasıyla:

```
1. Genel Bakış + selamlama    5. Recaplerin
2. FreshnessBar               6. Dinlemelerim + dönem seçici
3. StatBar (4 metrik)         7. Dinleme Dağılımı
4. Son Dinlenenler            8. Taste CTA
```

Silinecek: Türler · En çok şarkılar · En çok sanatçılar *("web neyse mobil o")*.

### 🎨 Tasarım notları

| Konu | Kural |
| --- | --- |
| **Serial Position** #8 | En önemli bilgi **başta** (StatBar) ve **sonda** (Taste CTA) — orta unutulur |
| **Bento** | StatBar 4 metrik: 3 eşit kart yasağı → **asimetrik** (2+2 ya da 1 büyük + 3) |
| **Hero** | Tek büyük sayı = kimlik anı; `display` tipografi yalnız burada |
| **Taste CTA** | Faz kilitliyse **mühürlü görünür**, gizlenmez (§7) |
| **Dinleme Dağılımı** | `dataRamp` ile; zirve saat **accent** alabilir (o "nerede olduğun" bilgisi) |
| **FreshnessBar** | "Yenile" birincil eylem değil → üst bölgede kalabilir, ama 44pt |

---

### FAZ 5 — Social *(en karmaşık ekran)*

| Sekme | Üst bölüm | Alt bölüm |
| --- | --- | --- |
| **Eşleşme** | Eşleşmeler | Öneriler |
| **İstekler** | Eşleşme İstekleri | Tanışma İstekleri |
| **Sohbetler** | — | — |

+ Filtre paneli · her sekmede kendi rozeti · kartlar profile tıklanabilir ·
tüm aksiyonlar (Tanış/Geç/Kabul/Reddet/Engelle).

### 🎨 Tasarım notları

| Konu | Kural |
| --- | --- |
| **Sekme şeridi** | 3 sekme + rozet — **taşmamalı** (daha önce yakalanmış kırık) |
| **Hick** #1 | 5 iç görünüm 3 sekmeye indirildi; sekme içinde **kaydırma** ile bölüm geçişi |
| **Adlandırma** | "Eşleşme" (aday) ↔ "Eşleşme İstekleri" (gelen) **ayrı sekmelerde** → karışma yok |
| **Filtre paneli** | **Sheet** kalıbı — bağlam korunur, sayfa değişmez |
| **Aksiyonlar** | Başparmak bölgesinde; Tanış birincil (accent), Geç ikincil |
| **Uyum yüzdesi** | Sayı **accent almaz** (§4: istatistik accent değil) |
| **Boş durum** | "Öneri yok" değil — *ne zaman geleceğini* söyle (Zeigarnik) |

---

### ✅ FAZ 6-9 — TAMAMLANDI (2026-08-07)

| Faz | Çıktı |
| --- | --- |
| **6** | **B1 yapısal çözümü** — chrome yüksekliğini `StageFrame` yayınlıyor, `RecapCardFrame` padding olarak alıyor. 13/13 kart kapsandı; 4 karttaki elle `space[16]`/`space[20]` yamaları kaldırıldı (çift boşluk olurdu). Journey hero Recap'in **en üstüne** eklendi |
| **7** | Playlists hero **3 kart** (Create·Mood·Liked) · Ayarlar **bento grid** · TrackDetail + ArtistDetail gerçek veriye bağlandı |
| **8** | `signUpWithPassword` + `sendPasswordReset` · `RegisterScreen` · `ForgotPasswordScreen` — LoginScreen'de mod dallanması (ayrı navigator değil) |
| **9** | `offline-policy.ts` (saf) + `useOnlineStatus` (abonelik). Eşleşme/İstekler → panel; **Mesajlar istisna** — geçmiş okunur, composer pasif, panel çıkmaz |

### 🔍 DENETİM — kabul kriterleri ölçüldü, **2 eksik bulundu ve kapatıldı**

| Kriter | Sonuç |
| --- | --- |
| B2 tıklanabilirlik | ✅ History 2 · PlaylistDetail 2 · Home 9 · Social 7 · TrackDetail 2 · ArtistDetail 1 *(önceden 0'dı)* |
| Güvenlik `select('*')` | ✅ 0 ihlal |
| Skeleton/spinner | ✅ spinner yalnız sayfalama + gönderme (meşru) |
| Beş durum | ✅ Home 10 · Social 13 kullanım |
| **M4 elle `staleTime`** | 🔴 `library.ts`'te **5 tane kalmış** → merkezîleştirildi, artık 0 |
| **M2 `ScrollView`+`.map()`** | 🔴 `SocialScreen` **sınırsız liste çiziyordu** → `FlatList`'e çevrildi |

⚠ `JourneyYears` ve `JourneyImmersive` de tarandı: ilkinde `.map()` sabit
10 kapaklık şeritte, ikincisinde yalnız hesaplama — **ihlal değil**.

⚠ **§14 test kuralını bizzat çiğnedim:** offline kararını `NetInfo` çeken
dosyaya koydum, test `SyntaxError` ile çöktü. Saf mantık ayrıldı.

**Doğrulama:** mobil type-check temiz · **148/148** · doctor **18/18** ·
web type-check temiz · **build geçti**.
⚠ Web'de 2 test timeout verdi; izole koşuda **7/7** geçti (2,3sn vs 127sn)
— yük altında flakiness, kod sorunu değil.

---

### FAZ 6 — Recap + Journey *(referans)*

| # | İş |
| --- | --- |
| 6.1 | **Kart çerçevesine chrome payı** — safe-area + story-bar + footer yüksekliği |
| 6.2 | 13 kartı tek tek doğrula: kırpma yok, taşma yok |
| 6.3 | Recap arşivi **hiyerarşik liste** *(2.2)* |
| 6.4 | **Journey hero kartı en üstte** *(2.1)* |
| 6.5 | Journey ekranlarını web ile hizala |

### 🎨 Tasarım notları — bu fazın kalbi

**B1'in yapısal çözümü** (`mobil-design.md` §9.1):

1. Chrome üst/alt yüksekliğini **ölçer ve yayınlar**
2. Kart çerçevesi bu değeri **padding olarak alır** — sabit tahmin değil
3. Hiçbir kart kendi başına safe-area hesaplamaz
4. Yorum ne iddia ediyorsa **kod onu yapar** *(V2'de yorum "padding var" diyordu)*

| Konu | Kural |
| --- | --- |
| **Peak-End** #20 | Kapak kartı açar, plaket kapatır — ikisi en çok hatırlanan |
| **Ellipsis** | **Yasak.** Kırpma varsa boyut/satır ayarlanır |
| **Sahne** | Kart çerçevesi yok — sahne ekranın kendisi |
| **Scroll** | **Yok** — kart kart ilerler (web ile aynı) |
| **Tab bar** | Gizlenir (`useImmersiveTabBar`) |
| **Çıkış** | ✕ ile; Android geri tuşu da çalışır |
| **Journey hero** | Recap'in **en üstünde** — "imzamız, parlatacağız" (2.1 kararı) |

**Doğrulama — 13 kart TEK TEK:**

**Yapısal kanıt ✅ (2026-08-08, koddan ölçüldü):**
- [x] **13/13 kart** `RecapCardFrame` kullanıyor — istisna yok
- [x] Çerçeve chrome payını **fiilen uyguluyor**
      (`recap-card-frame.tsx:53` → `paddingTop: chrome.top`)
- [x] Kartlarda **elle safe-area yaması 0** — çift boşluk riski yok
- [x] `ellipsizeMode` **0 kullanım**

⚠ `numberOfLines={2}` **3 yerde** var (`top-artists`, `top-tracks`,
`recap-featured`). Bu tek başına ihlal DEĞİL — kural *"kırpma varsa
boyut/satır ayarlanır"* diyor, iki satır kasıtlı olabilir. **Ama kırpmanın
gerçekten oluşup oluşmadığı ancak cihazda görülür.**

**Cihazda gözle — Efendim:**
- [ ] Üst kırpma yok (story-bar altında)
- [ ] Alt kırpma yok (sayaç üstünde)
- [ ] Ellipsis oluşmamış — özellikle o 3 `numberOfLines={2}` alanında
- [ ] **360×640**'ta taşma yok

Sonunda Efendim ekran görüntüsü ile onaylar *(görsel doğrulama kuralı)*.

---

### FAZ 7 — Playlists · History · Profil · Ayarlar

| # | İş |
| --- | --- |
| 7.1 | Playlists hero 3 kart + kütüphane ızgarası *(klasör kapalı · en altta · son değiştirme · en kompakt)* |
| 7.2 | `/playlists/create` · `/playlists/mood` · `/playlists/liked` |
| 7.3 | History: 3 sekme + dönem + sıralama, **satırlar tıklanabilir** |
| 7.4 | Profil: web'in 11 kartı, tam-ayna |
| 7.5 | Ayarlar: **bento grid** *(B9)* |
| 7.6 | Track / Artist / Album detay ekranları *(B2)* |

### 🎨 Tasarım notları

| Konu | Kural |
| --- | --- |
| **Playlists hero 3 kart** | Yapı/boyut/tipografi **aynı**; Mood yalnız renkte ayrışır *(§4.1 Von Restorff)* |
| **Kart başlıkları** | `Create` · `Mood` · `Liked` — tek kelime, İngilizce, butonun **üstünde** |
| **Kütüphane ızgarası** | Klasörler **kapalı** *(Progressive Disclosure #4)* · en altta · son değiştirme · en kompakt |
| **History satırları** | **Tıklanabilir** — B2'nin doğrudan panzehiri |
| **Profil** | Web'in 11 kartı, aynı sıra; tam-ayna korunur |
| **Ayarlar bento** | 3 eşit kart yasağı → web'deki gibi 2 geniş + 4 link oranı |
| **Detay ekranları** | Stack push · geri oku + donanım tuşu · bottom-nav **görünür** kalır |

---

### FAZ 8 — Kimlik + Onboarding

| # | İş |
| --- | --- |
| 8.1 | Kayıt · şifremi unuttum · şifre yenileme ekranları |
| 8.2 | Pricing ekranı *(7.1 kararı)* |
| 8.3 | **Mobile özel onboarding** — Spotify bağlama + izinler *(web kopyası değil)* |
| 8.4 | ⏸ OAuth — Efendim'e hatırlatılacak *(7.3)* |

### ⏸ FAZ 8-EK — OAuth + iOS *(Plan 06'dan devralındı, Efendim tetikler)*

> Bu iki blok **UI işleri bittikten sonra** açılır. Efendim: *"tüm UI vs
> işleri bitince bunları hatırlat ben eklerim."*

**OAuth (eski M2-B):**

| # | İş |
| --- | --- |
| 8E.1 | Supabase + sağlayıcı konfigürasyonu (Google · Apple · Spotify) |
| 8E.2 | Web yüzeyleri (login/register OAuth düğmeleri) |
| 8E.3 | **Spotify özel yolu** — Supabase native provider **değil**, kendi akışımız |
| 8E.4 | Mobil yüzeyler + deep link dönüşü |
| 8E.5 | **Hesap birleştirme** — aynı e-posta farklı sağlayıcı |
| 8E.6 | Güvenlik testleri |

⚠ **Deep link güvenliği (eski M2-0.2) — OAuth'un ön koşulu.** `rosso://`
şeması manifest'te kayıtlı ama **işleyici yok**. İşleyici eklendiği gün üçü
aynı turda: ① şema/host beyaz liste ② parametre tip/uzunluk kontrolü
③ ham parametre asla doğrudan `navigate()`'e verilmez.

**iOS (eski M2-A):**

| # | İş |
| --- | --- |
| 8E.7 | `eas.json` iOS profili |
| 8E.8 | `app.json` iOS paketi + bundle id |
| 8E.9 | TestFlight internal dağıtım |
| 8E.10 | Android sürdürme (regresyon) |

🔴 **Efendim'in sağlaması gerekenler:** Apple Developer hesabı · sağlayıcı
kayıtları · `.env` sırları. Agent bunlara giremez (project rules §6).

---

### FAZ 9 — Offline + Bildirim

| # | İş |
| --- | --- |
| 9.1 | Ekran bazlı offline politikası *(statik açılır, dış kaynağa muhtaç olan panel gösterir)* |
| 9.2 | Mesaj geçmişi offline okunur, **gönderme pasif** — panel çıkmaz *(istisna)* |
| 9.3 | Uyarı ikonu + "bağlantı kopuk" |
| 9.4 | **`notifications` tablosu** + RLS + okundu işaretleme |
| 9.5 | Olay üretimi: mesaj · istekler · takip · faz kilidi · ZIP bitişi · platform kopması · şifre/kullanıcı adı değişimi · playlist tamamlanması |
| 9.6 | Panel (web + mobil) · rozet kuralı *(panel kişi başına 1, Social rozeti adet sayar)* |
| 9.7 | Ayarlar → Bildirim Tercihleri kartı |
| 9.8 | ⏸ Push bildirimi **yok** *(8.5)* |

### ⚠ Bildirim altyapısı — mühendislik gereksinimleri *(M6)*

| Konu | Karar gerekiyor |
| --- | --- |
| **Olay üretimi** | Trigger her mesajda satır yazar → yük. Cron gecikmeli ama ucuz. **Ölçülecek.** |
| **Gruplama** | *"x kişisinden mesaj"* **DB'de** gruplanır (rozet kuralı 8.4), UI'da değil |
| **Okundu işareti** | Toplu RPC (`mark_all_read`) — satır satır UPDATE yasak |
| **Temizlik** | Eski bildirim silme cron'u — tablo sınırsız büyümez |
| **RLS** | `user_id = auth.uid()`; `SECURITY DEFINER` RPC yalnız gerekirse |
| **Realtime vs polling** | Realtime pil yer, polling gecikir. **Ölçülüp karar verilecek.** |
| **Indeks** | `(user_id, created_at DESC)` + `(user_id, read_at)` kısmi indeks |

---

## ⚠ Riskler

| Risk | Önlem |
| --- | --- |
| **Faz 2 web'i kırabilir** — rota değişimi geniş | Eski rotalardan 301; her adımda `build`+`test` |
| **Mesaj cache'i gizlilik kararını değiştiriyor** | Cihaz kilidi tek koruma; Efendim onayladı |
| **Bildirim altyapısı ayrı proje büyüklüğünde** | Faz 9'a bırakıldı, UI önce |
| **13 recap kartı tek tek doğrulanmalı** | Ekran görüntüsü ile Efendim onayı |
| **Journey zaten var ama web'le farkı ölçülmedi** | Faz 6.5'te kıyas |
| **Faz kilidi felsefesi web'i de değiştiriyor** | Faz 2.9; gizleme→mühür geçişi her kilitli yüzeyi etkiler |
| **Ellipsis yasağı geriye dönük kırık üretebilir** | Mevcut `numberOfLines` kullanımları taranacak — kırpmayı gizliyor olabilir |
| **Bento'da 3 eşit kart yasağı** | StatBar 4 metrik: asimetrik düzen şart |
| **Veri katmanı testsiz refactor** *(M3)* | Faz 3 ön koşulu: karakterizasyon testi önce |
| **Sayfalamasız liste büyür** *(M1)* | Faz 0.14 kabuğu + Faz 3.8 sayfalama |
| **Bildirim tablosu sınırsız büyür** *(M6)* | Temizlik cron'u Faz 9'a dahil |
| **Realtime pil tüketimi** *(M6)* | Realtime vs polling **ölçülüp** karar verilecek |

---

## 📐 Kod kalitesi sözleşmesi (her fazda)

| Kural | Gerekçe |
| --- | --- |
| `any` **yasak** | project rules kısıtı |
| Elle `staleTime` yazımı **yasak** | Merkezî `CACHE_POLICY`'den gelir *(M4)* |
| Sınırsız liste `ScrollView`+`.map()` **yasak** | `FlatList` + memo *(M2/M5)* |
| `select('*')` **yasak** | Token sızıntısı — kolonlar sayılır |
| Sessiz `catch` **gerekçesiz olamaz** | Mevcut 8 bloğun hepsi gerekçeli, standart korunur |
| RPC sözleşmesi **tahmin edilmez** | Alan adları canlıdan doğrulanır |
| Migration **önce diske** | `apply_migration` diske yazmaz |

**Faz kapanış kontrolü:** `npm run mobile:check` (type-check + test +
`expo-doctor` 18/18) · web tarafı için `build`+`test`+`lint`+`type-check`.

---

## ✅ KABUL KRİTERLERİ *(Plan 06'dan devralındı)*

Bu plan şu maddeler sağlandığında **bitmiş** sayılır:

**Ölçülebilir olanlar — ✅ doğrulandı (2026-08-08):**

- [x] **Güvenlik:** Token sızıntısı yok. Ölçüldü: kodda `select('*')` **0**
      (tek geçtiği yer `library.ts:13`'teki *uyarı yorumu*); hiçbir sorguda
      `access_token`/`refresh_token`/`music_user_token` kolonu **geçmiyor**.
- [x] **Test:** Veri katmanı korunuyor — **19 test dosyası**, 148/148 geçiyor
      (`cache-policy` · `offline-policy` · `journey-*` · `chronotype` · …)

**Cihazda gözle doğrulanacaklar — Efendim'in APK testi:**

- [x] **Skeleton/spinner** ✅ **DÜZELTİLDİ (2026-08-08)** — ölçümde 4 ekran
      ihlal ediyordu: `SocialScreen`'in **üç sekmesi de** ve `ChatScreen`
      ekran ortasında `<Loading />` (`size="large"` spinner) gösteriyordu.
      Hepsi `SkeletonCard`'a çevrildi.
      ⚠ `<Loading />` **meşru olduğu yerlerde bırakıldı**: `App.tsx` açılış
      kapısı · `RecapStoryScreen` · `JourneyImmersiveScreen` — onlar tam ekran
      sinematik sahne, iskelet anlatıyı bölerdi. Ayrım: **liste mi, sahne mi.**
- [x] **Parite (sayısal)** ✅ — web `(dashboard)` **27 sayfa** ↔ mobil **27 ekran**
      ⚠ Sayı eşitliği sıra/section eşitliği DEĞİL; içerik paritesi cihazda görülür.
- [x] **Offline** ✅ — `offline-policy.ts` saf mantık + testi var;
      `ConnectionLost` (panel) ve `OfflineNotice` (şerit) ayrımı uygulanmış.
      Yalnız *online-only* yüzeyler panel gösteriyor (Social·Chat) — 9.3/9.5
      kararlarına uygun.
- [ ] **Detay** 🔴 **İDDİA ÇÜRÜTÜLDÜ (2026-08-09, APK turu)** — "Track·Artist·
      Album ekranları var" demiştim. **Album ekranı 20 satırlık boş iskelet**;
      açılınca `PreparingState` gösteriyor. Aynısı `LikedSongs` · `Mood` ·
      `MoodDetail` · `CreatePlaylist` · `PublicProfile` için de geçerli —
      **6 ekran**. `onPress` sayımı doğruydu ama **gittiği yer boştu**.
      → FAZ 12
      ⚠ **Ders:** Dosya varlığı ve rota sayımı **parite ölçmez**. Ölçü,
      ekranın *ne gösterdiğidir*. Bu, "yazılıyor ama okunmuyor" hatasının
      yeni bir sınıfı: **rota var ama ekran yok**.

**Cihazda gözle — Efendim:**

- [ ] **Tasarım:** `mobil-design.md` §18 denetimi; 360×640'ta kırık layout yok
- [ ] **Performans:** Kademeli yükleme; waterfall yok; sayfalama akıcı
- [ ] **Parite (içerik):** Web'deki her section mobilde **aynı sırada** mı (§0)
- [ ] **"Web yan yana ikinci sınıf hissi yok"** — Efendim'in görsel onayı

**🔴 YENİ — mobil erişilebilirlik hiç ölçülmedi (2026-08-08 denetim boşluğu):**

Web'de Lighthouse ile 8 rota tarandı ve gerçek bulgular çıktı (`role="img"`
eksikliği, kontrast, `<main>`). **Mobilde bunun karşılığı hiç yapılmadı** —
Lighthouse React Native'de çalışmaz.

Kod taraması iyi görünüyor (41 tıklanabilir ↔ 65 `accessibilityLabel` +
49 `accessibilityRole`; kontrast düzeltildi: `accentFg` 4.35 → **4.56**)
ama **kod taraması "ekran okuyucu doğru okuyor" demek DEĞİL**.

- [ ] **TalkBack (Android) turu** — odak sırası · etiket doğruluğu ·
      dokunma hedefleri · gezinme mantığı
- [ ] iOS'a geçilirse **VoiceOver** turu (Faz 8-EK sonrası)

---

## 📚 Devralınan kaynaklar

Bu plan üç belgeyi birleştirdi (2026-08-07, arşive taşındı):

| Kaynak | Ne alındı |
| --- | --- |
| `06-mobil-v2-teknik-plan.md` | M2-C performans maddeleri → Faz 0/3 · M2-B OAuth + M2-A iOS → Faz 8-EK · kabul kriterleri · deep link güvenliği |
| `mobil-web-yapi-kararlari.md` | Efendim'in tüm yapı kararları → plan boyunca |
| `10-sosyal-modul-revizyonu.md` | Sosyal motor **tamamlandı** (FAZ 1-13); kalan teknik borç → `00-rosso-ana-plan.md` |

---

## 🎨 Tasarım denetimi — her faz sonunda

`mobil-design.md` §18 listesi koşulur. Ek olarak **iki senaryo**:

| Senaryo | Neden |
| --- | --- |
| **360×640 küçük ekran** | Taşma ve kırpma burada görünür |
| **Reduce-motion açık** | Titreşim/congrats animasyonu onurlandırmalı |

⚠ **Görsel doğrulama Efendim'in ekran görüntüsüyle yapılır** — screenshot
skill'i kaldırıldı, agent kendiliğinden görsel üretmez.

---

## 📌 Sonraki adım

**FAZ 0–9 bitti, APK üretildi, Efendim cihazda test etti.**
Aktif iş: **FAZ 10** (erişim kırıkları).

⚠ FAZ 10.1 (`WEB_BASE` → EAS build yapılandırması) **Efendim'in onayını
bekler** — project rules §6: `.env`/build yapılandırması sorulmadan değiştirilmez.
Fazın diğer 6 maddesi onay beklemeden ilerleyebilir.

Her faz sonunda ölçüm sonucu sunulur, onay alınıp devam edilir.

---

## 🧭 Planın kendi denetimi (2026-08-09)

Bu plan yazıldıktan sonra kendi içinde denetlendi:

| Kontrol | Sonuç |
| --- | --- |
| Efendim'in 2.697 satırlık raporundaki her başlık bir faza düştü mü? | ✅ 6 bölüm → FAZ 10–16 |
| Kök nedenler **kodda doğrulandı** mı, iddia olarak mı duruyor? | ✅ 6/6 dosya+satır ile |
| Sıralama savunulabilir mi? | ✅ kırık → yalan → eksik → çirkin |
| "Bozma" listesi var mı? | ✅ regresyon koruması bölümü |
| Görsel kanıt plana **bağlandı** mı? | ✅ zaman damgalı kare tablosu |
| Onay gerektiren maddeler işaretli mi? | ✅ 10.1 · 16.1 |
| Çürütülen eski iddialar düzeltildi mi? | ✅ KABUL "Detay ✅" → 🔴 |

**Bilinçli kapsam dışı:** Performans. Efendim *"performans anlamında bir sorun
yaşamadım"* dedi; ölçüm yok, dolayısıyla **iddia da yok**. Bir faz açmak
ölçülmemiş bir sorunu varsaymak olurdu.
