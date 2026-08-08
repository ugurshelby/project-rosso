> 🗄 **ARŞİV — 2026-08-07.** Bu plan `plans/mobil-app-yeniden-kurulum-plani.md`
> tarafından **devralındı**. M2-C (performans) → Faz 0/3 · M2-B (OAuth) +
> M2-A (iOS) → **Faz 8-EK** · kabul kriterleri ve deep link güvenliği yeni
> plana taşındı. Tarihsel kayıt için saklanıyor.

---

# 06 — Mobil V2: Çift Platform · OAuth · Performans · Sinematik UX

> **Durum:** 🔴 AÇIK (2026-08-06)
> **Önceki faz:** [`archive/planlar/05-mobil-v1-teknik-plan-TAMAMLANDI.md`](../../archive/planlar/05-mobil-v1-teknik-plan-TAMAMLANDI.md) *(tamamlandı, arşiv)*
> **Kapsam:** `apps/mobile` + web kimlik yüzeyleri (`src/app/(auth)/*`, `src/app/api/auth/*`)
>
> **Anayasa (bağlayıcı):**
> [`docs/design/katmanlar/mobil-design.md`](../../design/katmanlar/mobil-design.md) ·
> [`docs/design/katmanlar/recap-journey-design.md`](../../design/katmanlar/recap-journey-design.md) ·
> [`docs/design/katmanlar/dashboard-design.md`](../../design/katmanlar/dashboard-design.md) ·
> [`docs/vision/philosophy/rosso-creative-vision.md`](../../vision/philosophy/rosso-creative-vision.md)
>
> **Efendim kararı (2026-08-06):** *V1 bitti; APK şimdilik yenilenmez (daha çok iş var). Mobil hem Android APK hem
> iOS/Apple altyapısıyla sağlam kurulmalı. Giriş/kayıtta e-posta+şifreye ek
> Google · Apple · Spotify — **web ve mobil eşit kapsam** (ana plan: FAZ KIMLIK-V2).
> Performans ve sinematik UX web seviyesinde — mobilde daha hızlı olabiliriz. Fiziksel
> doğrulama Efendim tetikler.*

---

## 1. Sorun — V1 bitti, V2 gerekiyor

| Alan | V1 sonu (kod) | V2 hedef |
|---|---|---|
| **Dağıtım** | Yalnız Android APK pipeline | Android + **iOS (TestFlight/App Store yolu)** |
| **Kimlik** | E-posta + şifre (web + mobil) | + **Google · Apple · Spotify** (kayıt + giriş) |
| **Güvenlik** | SecureStore · persist blocklist (son düzeltmeler) | OAuth + tüm yollar aynı güvenlik standardı |
| **Performans** | Paket okuma · cache · bazı FlatList | **Kademeli yükleme** — sayfa anında, üst içerik önce |
| **UI/UX** | Recap/Journey sinematik | **Tüm yüzeyler** Rosso dilinde; web paritesi veya üstü |
| **Doğrulama** | Otomatik test matrisleri | Fiziksel tur + yeni build **Efendim onayıyla** |

⚠ V1 “tam” ama “kusursuz” değil — ürün cilası, iOS yolu ve OAuth bu planda.

---

## 2. Kapsam kararı

### ✅ Bu planda

| Blok | İçerik |
|---|---|
| **M2-0** | Ortak zemin: deep link güvenliği, env, performans bütçesi tanımı |
| **M2-A** | Çift platform build altyapısı (Android APK + iOS IPA/TestFlight) |
| **M2-B** | OAuth — Google · Apple · Spotify (web + mobil, tek kimlik modeli) |
| **M2-C** | Performans mimarisi — kademeli yükleme, istek optimizasyonu |
| **M2-D** | **UI/UX tasarım sistemi** — primitifler, chrome, auth yüzeyleri, ekran paketleri (D.5a–f), motion, durumlar, a11y *(performans/güvenlik uyumlu)* |
| **M2-E** | V1 sarı maddeler + görsel doluluk ölçümü |
| **M2-F** | Doğrulama matrisi *(build + fiziksel — Efendim tetikler)* |

### ❌ Bu planda değil (bilinçli)

| Madde | Neden |
|---|---|
| Apple Music platform entegrasyonu | Rosso **yalnız Spotify** (2026-07-28 kararı) |
| Yeni özellik furyası (push, biyometrik, widget…) | V2 = sağlam zemin + parite; özellik listesi değil |
| Sosyal motor revizyonu kodu | Plan 10 ayrı izlenir; mobil Keşif ona bağlı |
| Web `ui-revision-plan` tamamı | Web ayrı plan; mobil yalnız **native parite** maddeleri |
| APK/iOS build tetikleme | **Efendim demeden build yok** (bu planın kuralı) |

---

## 3. Mevcut durum (ölçüm — 2026-08-06)

| Konu | Bugün |
|---|---|
| Ekranlar | 16 (`apps/mobile/src/screens/`) |
| `eas.json` | Yalnız Android APK profilleri |
| `app.json` ios | `bundleIdentifier` var; tam dağıtım paketi yok |
| Web giriş | `signInWithPassword` · callback `/api/auth/callback` (OAuth code exchange hazır) |
| Mobil giriş | `signInWithPassword` · OAuth UI **yok** |
| Spotify | `/api/spotify/connect` — **platform bağlantısı**, kimlik girişi değil |
| Deep link | `rosso://` manifest'te; **işleyici + linking yok** (`mobil-design.md` §0.1) |
| Son APK | Build 28441546 — güvenlik/UX düzeltmeleri **öncesi** |

⚠ Karar anında yeniden ölç (`docs/README.md` «İnceleme belgesi»).

---

## 4. M2-0 — Ortak zemin (bloklayıcı)

Tüm sonraki fazlar bu sözleşmeye uyar.

### M2-0.1 — Kimlik sözleşmesi (web + mobil)

- [ ] Tek otorite: **Supabase Auth** (`auth.users`) — tüm giriş yolları buraya bağlanır
- [ ] Parola: uygulama DB'sinde **asla** düz metin; Supabase Auth yönetir (mevcut akış korunur)
- [ ] OAuth kullanıcıları: e-posta sağlayıcıdan veya hesap birleştirmeden; parola zorunlu değil
- [ ] Spotify API token'ları: `platform_connections` — **şifreli** (`worker` `token-cipher` ile uyumlu; mobil token seçmez)
- [ ] Dokümantasyon: `docs/reference/rosso-technical.md` kimlik bölümü güncellenir

### M2-0.2 — Deep link + OAuth güvenliği (mobil)

`mobil-design.md` §0.1 üçlü kural — OAuth eklenirken **aynı turda**:

- [ ] `NavigationContainer` `linking` config — beyaz liste host/şema
- [ ] `rosso://auth/callback` (veya eşdeğer) — parametre tip/uzunluk doğrulama
- [ ] Ham URL parametresi **doğrudan** `navigate()`'e verilmez
- [ ] Test: geçersiz şema/host reddedilir

### M2-0.3 — EAS env denetimi (çift platform)

- [ ] `EXPO_PUBLIC_SUPABASE_URL` · `EXPO_PUBLIC_SUPABASE_ANON_KEY` · `EXPO_PUBLIC_WEB_BASE` — preview + production
- [ ] iOS build için ek env gereksinimi listesi (OAuth redirect URI'ler EAS Secrets'ta, repo'ya girmez)
- [ ] `apps/mobile/EAS-ENV.md` iOS + OAuth maddeleri

### M2-0.4 — Performans bütçesi (yöntem, donmuş sayı değil)

| Katman | Kural | Kabul eşiği (ölçüm yöntemi) |
|---|---|---|
| Dokunma → ilk boya | Ekran shell + üst içerik | Orta segment cihaz, cache ısıtılmış: **algılanan < 300ms** (React Profiler / mark) |
| Ağ | Paralel istek; waterfall yasak | Tek ekranda seri 3+ bağımlı istek **yok** |
| Liste | `FlatList` + `React.memo` | `ScrollView` + `.map()` uzun listelerde **yok** |
| Görsel | Paket içi URL öncelikli | Görünür kapaklar `expo-image` `priority="high"` |

⚠ Sayılar ölçüm tarihiyle loglanır; kod yorumuna oran yazılmaz.

**M2-0 kabul:** Deep link güvenliği + kimlik sözleşmesi yazılı; env checklist tamam.

---

## 5. M2-B — OAuth kimlik (Google · Apple · Spotify)

> **Hedef:** Kayıt ve giriş ekranlarında dört yol: **e-posta+şifre** + üç dış sağlayıcı.
> Web ve mobil **aynı hesap**; güvenlik standardı her yolda eşit.

### M2-B.0 — Supabase + sağlayıcı konfigürasyonu

- [ ] Supabase Dashboard: Google provider açık, redirect URL'ler (prod + preview + mobil deep link)
- [ ] Supabase Dashboard: Apple provider açık (Apple Developer Services ID, key, team)
- [ ] Apple **Sign in with Apple** — iOS'ta Google sunuluyorsa App Store **zorunluluğu** (planlanır)
- [ ] Redirect URI listesi: web `origin/api/auth/callback` + mobil `rosso://…` + Expo dev

### M2-B.1 — Web yüzeyleri

Dosyalar: `src/app/(auth)/login/*`, `register/*`, `api/auth/callback/route.ts`

- [ ] Giriş formu: Google · Apple · Spotify düğmeleri (mevcut form korunur)
- [ ] Kayıt formu: aynı üç düğme + e-posta akışı
- [ ] Görsel dil: web `auth.module.css` ile mobil **M2-D.3** aynı hiyerarşi (marka · form · sağlayıcılar)
- [ ] `signInWithOAuth({ provider })` — Google/Apple
- [ ] Hata durumları: kullanıcıya Türkçe, teknik detay log (mevcut `ErrorCard` dili)
- [ ] `login-guard` brute-force — parola yolunda korunur; OAuth yolları ayrı değerlendirilir
- [ ] **Kabul:** Web'den Google/Apple ile giriş → dashboard; mevcut hesapla birleşme kuralları çalışır

### M2-B.2 — Spotify kimlik yolu (özel — Supabase native provider değil)

Spotify OAuth bugün **platform bağlantısı** (`/api/spotify/connect`). Kimlik girişi için **ayrı ama birleşik** akış:

- [ ] Teknik seçenekler belgesi (planda uygulama öncesi kısa karar notu):
  - **A)** API route: Spotify token → e-posta/profile eşleştir → Supabase `signInWithIdToken` / admin create user
  - **B)** Custom OIDC (Spotify desteklemiyorsa elenir)
- [ ] Spotify'dan e-posta **her zaman gelmeyebilir** — birleştirme politikası:
  - E-posta var → mevcut `auth.users` ile link veya yeni hesap
  - E-posta yok → Spotify `user_id` ile `auth.identities` / metadata eşlemesi
- [ ] Başarılı Spotify girişi → `platform_connections.spotify` **otomatik aktif** (çift OAuth önlenir)
- [ ] Token yazımı: şifreli; mobil `select('*')` yasağı korunur
- [ ] **Kabul:** Spotify ile ilk giriş hesap oluşturur; tekrar giriş aynı hesaba döner

### M2-B.3 — Mobil yüzeyler

Dosyalar: `apps/mobile/src/screens/LoginScreen.tsx`, kayıt ekranı (yoksa eklenir), `lib/auth.tsx`

- [ ] `expo-auth-session` + `expo-web-browser` (veya Expo 54 eşdeğeri) — Google/Apple
- [ ] Deep link dönüşü → `supabase.auth.exchangeCodeForSession` (web callback ile aynı mantık)
- [ ] Spotify: web API route üzerinden veya AuthSession ile — **M2-B.2 kararına bağlı**
- [ ] Oturum: mevcut SecureStore + `PersistQueryClientProvider` — logout'ta cache temizliği korunur
- [ ] UI: `mobil-design.md` §6 — düğmeler ≥44pt; detaylı auth yüzeyi → **M2-D.3**
- [ ] **Kabul:** Mobilde üç dış sağlayıcı + e-posta; cold start sonrası oturum persist

### M2-B.4 — Hesap birleştirme ve kenar durumlar

- [ ] Aynı e-posta: Google kayıt + sonra parola → tek profil (Supabase link identity)
- [ ] Sağlayıcı hesabı zaten başka Rosso hesabına bağlı → net Türkçe hata
- [ ] E-posta doğrulama akışı — OAuth'ta genelde atlanır; parola kayıtta korunur
- [ ] Hesap silme (`api/account/delete`) — tüm kimlik yollarında çalışır

### M2-B.5 — Test ve güvenlik

- [ ] Unit: redirect URI doğrulama, `safeNextPath`, Spotify link politikası
- [ ] Entegrasyon: mock OAuth callback (web route handler)
- [ ] Güvenlik gözden geçirme: token sızıntısı, persist blocklist (`auth`, `session`, `messages`…)
- [ ] `docs/reference/rosso-technical.md` OAuth bölümü

**M2-B kabul:** Dört giriş yolu canlı (web+mobil); DB'de parola/token standardı korunur.

---

## 6. M2-C — Performans mimarisi

> **İlke:** Kullanıcı sayfaya tıkladığında **sayfa gelir**; en üst içerik hemen,
> alt bölümler peşinden. Web'deki “paket içi görsel” modeli mobilde **genişletilir**.

### M2-C.1 — Kademeli yükleme şablonu (her ekran)

Standart ekran katmanları (sıra zorunlu):

```
1. Shell (layout + skeleton)     — navigasyon animasyonuyla eşzamanlı
2. Above-the-fold (hero / özet)  — ilk paralel istek paketi
3. Below-the-fold (listeler)    — lazy / `enabled: screenFocused`
4. Görseller                    — görünür = high priority; geri kalan low
```

**Tasarım kuralı (performansla çelişmez):** Skeleton = gerçek layout iskeleti
(`mobil-design.md` §10) — ortada spinner yasak. Shimmer yalnız `opacity` /
native driver; liste içinde eşzamanlı 6+ shimmer yok. `prefers-reduced-motion`
→ statik skeleton, animasyon kapalı. Boş flash yok (`backgroundColor` sabit `bg`).

- [ ] `ScreenProgressive` yardımcısı veya ekran başına aynı pattern (abartılı abstraction yok)
- [ ] `useFocusEffect` + `prefetchQuery` — sekme öncesi ısıtma (Ana · Recap · Zevkin)
- [ ] `placeholderData` — persist cache'ten anında gösterim (M7 üzerine)
- [ ] Detaylı skeleton kuralları → **M2-D.4**

### M2-C.2 — İstek haritası denetimi

Her ekran için tablo (uygulama öncesi doldurulur, sonra `[x]`):

| Ekran | Bugünkü istekler | Hedef |
|---|---|---|
| Ana Sayfa | `user_stats_pkg` + `user_period_pkg` … | Paralel; hero önce |
| Zevkin | taste + pattern paketleri | Paralel; Genre DNA üst band önce |
| Recap liste | `list_recaps` | Liste skeleton → satırlar |
| Recap story | `get_recap_by_label` | Tek istek; kartlar client |
| Journey immersive | arc + year_pkg | arc/header önce; yıllar FlatList |
| Listeler | playlists tablo | İlk 20 satır önce |
| Profil / Ayarlar | profil RPC | Statik shell anında |

- [ ] Waterfall kaldırma (bir isteğin sonucu diğerinin `enabled`'ını gereksiz bekletmesin)
- [ ] `staleTime` / `gcTime` ekran bazlı tuning dokümantasyonu (`query-client.ts`)

### M2-C.3 — Görsel hız (paket önceliği)

Plan 08 sonrası ölçüm (`archive/planlar/08-gorsel-mimarisi-…` tamamlandı):

- [x] Paket payload'ında `image_url` doluluğu **ÖLÇÜLDÜ (2026-08-06 gece)**:
      `user_period_pkg.top_tracks` **50/50** · `top_artists` **48-50/50**
      (ugur · Ferzan **%100**, yanki %96) → kapaklar paketten geliyor,
      mobilde `/api/images/*` çağrısı zaten sıfıra yakın.
      ⚠ Katalog geneli daha düşük (track %17,9 · sanatçı %6,2) ama paketler
      **recap ağırlığına göre** dolduğu için kullanıcının GÖRDÜĞÜ yüzey dolu.
- [ ] Dashboard/Taste/Liste: kapaklar paketten — `/api/images/*` mobilde **sıfıra yakın**
- [ ] `expo-image`: `cachePolicy` + `priority` + `placeholder` (blur hash veya genre renk)
- [ ] Recap/Journey: mevcut sinematik kapaklar korunur

### M2-C.4 — Liste ve bellek

- [ ] Uzun liste audit: History, Messages, Playlist tracks → `FlatList` + `windowSize` ayarı
- [ ] `React.memo` satır bileşenleri — gereksiz re-render ölçümü
- [ ] Journey/Recap: ağır animasyon yalnız `transform`/`opacity`

### M2-C.5 — Performans regresyon testleri

- [ ] Saf mantık modülleri Node'da test (RN import yok — `mobil-design.md` kuralı)
- [ ] Query key + persist policy testleri genişletilir
- [ ] İsteğe bağlı: ekran bazlı timing fixture (CI'da yumuşak eşik)

**M2-C kabul:** En az 5 ana ekranda kademeli şablon; waterfall yok; paket-görsel öncelikli.

---

## 7. M2-D — UI/UX tasarım sistemi ve yüzey cilası

> Recap/Journey sinematik katman V1'de yapıldı. V2: **geri kalan yüzeyler** web
> dashboard dili + Rosso felsefesi — ama **performans ve güvenlik öncelik sırasının
> altında kalır** (`mobil-design.md`: Performans > Hız > Güvenlik > Kullanılabilirlik > Tasarım).
>
> **Tasarım ≠ yavaşlatma:** blur liste içinde yok · layout animasyonu yok · spinner
> yerine layout-skeleton · glass yalnız tab bar / sabit chrome.

### M2-D.0 — Referans tur ve denetim öncesi (her ekran partisi öncesi)

Uygulama başlamadan önce o partinin web referansı netlenir; kod yazılırken sapma olmaz.

- [ ] **Web ↔ mobil yan yana envanter** — 16 ekran × web rotası eşlemesi (boş hücre = bilinçli mobil-only)
- [ ] Her partide `rosso-creative-vision.md` kontrol listesi (hikâye dili · jargon yasağı · müzik anlatıcı)
- [ ] `dashboard-design.md` §1 alışkanlık testi: *"biliyorum"* ama *"bu Instagram klonu"* değil
- [ ] Genişlik hedefleri: **320 · 393 · 428** pt — tasarım QA'da zorunlu (`ui-revision-plan` mobil maddeleriyle çakışanlar işaretlenir)
- [ ] **Ölçüm notu:** ekran görüntüsü envanteri tarih damgası; uygulama sonrası aynı matris yeniden doldurulur

### M2-D.1 — Tasarım sistemi sertleştirme (`ui.tsx` + `tokens.ts`)

Performans/güvenlik uyumlu primitive katmanı — yeni ekranlarda dağılma önlenir.

- [ ] **Token denetimi:** `apps/mobile/src/screens/**` içinde hardcoded hex **yok** (`tokens.ts` tek kaynak)
- [ ] **Accent disiplini** (`dashboard-design.md` §3.1): mor yalnız etkileşim/nerede olduğun; istatistik sayıları ve sıra numaraları accent almaz
- [ ] **Işık tek yönlü:** kart üst şerit `rgba(255,255,255,.05)` — her yöne glow yasak
- [ ] **Kapak yedek:** `cover-fallback.ts` — genre tint gradient; boş kare gri kutu yasak
- [ ] Eksik primitifler (gerektiğinde, minimal):
  - [ ] `AuthProviderButton` — ≥48px yükseklik, ≥44pt genişlik, sağlayıcı ikon + metin
  - [ ] `ScreenSkeleton` ailesi — `StatTile` / liste satırı / kapak kolaj iskeleti
  - [ ] `SectionChrome` — `SectionHeader` + isteğe bağlı alt çizgi ritmi (dashboard §layout)
- [ ] **Glass/blur:** yalnız tab bar ve sabit chrome (`mobil-design.md` §2) — liste satırında **asla**
- [ ] **Kabul:** Yeni UI hardcoded renk eklemez; primitifler dokunma hedefini garanti eder

### M2-D.2 — Chrome ve gezinme (tüm uygulama)

- [ ] **Tab bar:** aktif sekme accent + ikon+metin ritmi; iOS 88pt / Android padding (`tab-bar-styles.ts`) korunur
- [ ] **Stack header:** geri düğmesi ≥44pt; başlık hiyerarşisi tutarlı (Ana Sayfa büyük başlık vs detay orta)
- [ ] **Geçişler:** 200–250ms · yalnız `opacity`/`transform` (`screen-options.ts` ile uyum)
- [ ] **Offline şeridi:** banner içerikle çakışmaz; cached içerik normal tipografi (panik kırmızısı yok)
- [ ] **OAuth dönüşü:** deep link işlenirken tam ekran beyaz flash yok — koyu zemin + kısa durum metni (`M2-0.2` güvenliği bozulmaz)
- [ ] **Kabul:** Sekme değişimi akıcı; immersive çıkışta tab bar sızıntısı yok (V1 testleri yeşil kalır)

### M2-D.3 — Kimlik yüzeyleri tasarımı (M2-B ile **aynı PR**)

Güvenlik UX'i: net hata, sağlayıcı kimliği şeffaf, parola yolu görünür kalır.

- [ ] **Düzen:** üstte marka anı (kısa, abartısız) · ortada e-posta formu · altta sağlayıcılar (**başparmak bölgesi**)
- [ ] **Kayıt = giriş görsel dili** — ayrı "ucube kayıt sayfası" yok; `RegisterScreen` yoksa oluşturulurken aynı şablon
- [ ] **Sağlayıcı sırası:** Google · Apple · Spotify — eşit görsel ağırlık; birincil mor düğme yalnız e-posta "Giriş yap"
- [ ] **Ayırıcı:** ince "veya" — üçüncü şerit veya gereksiz kutu yok
- [ ] **Hata:** `ErrorCard` / `styles.success` dili; teknik kod kullanıcıya gösterilmez
- [ ] **Yükleme:** OAuth browser açılırken düğme disabled + inline durum; çift tıklama ile çift OAuth **yok** (güvenlik)
- [ ] **Erişilebilirlik:** her sağlayıcı `accessibilityLabel` ("Google ile giriş yap" …)
- [ ] **Kabul:** Dört yol bir bakışta anlaşılır; güvenlik kuralları (login-guard, token) bozulmaz

### M2-D.4 — Kademeli yükleme × tasarım (M2-C ile **ayrılmaz**)

| ❌ Yasak (perf + UX) | ✅ Rosso pattern |
|---|---|
| Ortada `ActivityIndicator` | Layout-iskelet skeleton |
| Tüm ekran blur | Statik chrome hemen |
| Veri gelene kadar boş beyaz | Cache'ten soluk içerik + üstte ince güncelleme |
| 10+ eşzamanlı shimmer | Görünür bölümde ≤4 shimmer |

- [ ] `PreparingState` / `EmptyState` — spinner yerine iskelet veya müzik-anlatıcı kısa metin
- [ ] Stale-while-revalidate: eski veri görünür kalır; üstte hafif "güncelleniyor" (tam ekran reload yok)
- [ ] `prefers-reduced-motion`: shimmer kapalı, skeleton statik
- [ ] Liste: `FlatList` `ListEmptyComponent` iskelet — `ScrollView` içinde sahte liste yok

### M2-D.5 — Ekran tasarım paketleri (web referans → RN)

Her paket: **hiyerarşi · ritim · kapak · boş/hata** — sadece "veri bağla" yetmez.

#### D.5a — Ana Sayfa (`HomeScreen` · `/dashboard`)

- [ ] Bento ritmi: istatistik kutuları — büyük sayı `Bebas`/mono tabular, etiket `textSecondary` (güneş altında `textTertiary` zayıf kalır — §7 kontrast)
- [ ] Dönem bandı: web `user_period_pkg` kolajı — 3–5 kapak overlap, dominant tür rengi zemin
- [ ] Dinleme geçmişi girişi: başparmak bölgesinde net satır (Spotify liste ergonomisi)
- [ ] Faz / paket yok: `PreparingState` — "hazırlanıyor" sistem dili değil, müzik bekleme dili

#### D.5b — Zevkin (`TasteScreen` · `JourneyYearsScreen` · `/taste`)

- [ ] Genre DNA: bar genişliği sqrt easing (web `barVisualWidth`); yüzde okunaklı mobil `text-base`
- [ ] Saat grafiği 320px'te etiket çakışması yok
- [ ] `JourneyYearsScreen`: veri kartları vs **"Tam yolculuk"** portal kartı görsel olarak ayrışır (CTA = kapı, sıradan `Button` değil)
- [ ] Journey immersive giriş CTA — V1 copy korunur; görsel önizleme bandı (tek kapak strip veya gradient)

#### D.5c — Listeler (`PlaylistsScreen` · `PlaylistDetailScreen`)

- [ ] Izgara: 2 sütun, kapak **dominant**; liste modu grid'den ayırt edilir (toggle görsel geri bildirim)
- [ ] Detay: satır min 56px · kapak contain 1:1 · başlık 2 satır clamp · süre mono sağda
- [ ] Uzun liste: `FlatList` sanallaştırma (performans); pull-to-refresh varsa accent tint yalnız indicator'da

#### D.5d — Profil yığını (`ProfileScreen` · Ayarlar · Veri · Otomasyonlar)

- [ ] Profil üstü: avatar + vibe / handle hiyerarşisi (Instagram **davranışı**, görünümü değil)
- [ ] Ayarlar: `SettingRow` grupları `SectionHeader` ile — web settings gruplama ritmi
- [ ] Web'e yönlendirme satırları: net Türkçe subtitle; ölü link yok (`EXPO_PUBLIC_WEB_BASE`)
- [ ] Veri ekranı: platform durumu `StatusPill` — yanlış "bağlı değil" panik rengi yok

#### D.5e — Sosyal (`DiscoverScreen` · `MessagesScreen` · `ChatScreen`) — Plan 10 hazır olduğunda

- [ ] Keşif kartı: büyük kapak / vibe halkası bozulmaz (`ui-revision` E3/K1 mobil)
- [ ] Mesaj listesi: Instagram akış **davranışı** — avatar, önizleme, saat sağda
- [ ] Sohbet: balon spacing, klavye `KeyboardAvoidingView` iOS, input bar safe-area; okundu işareti kontrastlı

#### D.5f — Recap + Journey sürdürme (sinematik katman)

- [ ] Arşiv: öne çıkan recap kartı story'ye **önizleme** verir (vibe kapak, dönem tipografisi)
- [ ] Story: alt sayaç/footer safe-zone SE 320 (`recap-card-chrome` padding)
- [ ] Journey: chapter rail aktif yıl; hero accent scroll titremesi yok (V1 fix korunur)
- [ ] Regresyon: `story-deck-policy` · `journey-immersive-scroll` testleri yeşil

### M2-D.6 — Motion ve mikro-etkileşim

- [ ] `PressableCard`: hafif scale/opacity — native driver; reduced-motion'da statik
- [ ] Sekme geçişi: ağır shared-element yok; opacity yeterli
- [ ] Haptic: yalnız birincil CTA'da isteğe bağlı hafif (her dokunuşta yok — pil/perf)
- [ ] Recap story auto-advance: V1 kuralları; reduced-motion kapalı
- [ ] **Yasak:** liste öğesi layout animasyonu, parallax scroll (Journey blend opacity hariç — V1)

### M2-D.7 — Durum tasarımı (boş · hata · faz kilidi)

`mobil-design.md` §10 — üç durum **her liste/ekran**:

- [ ] **Yükleniyor:** skeleton (D.4)
- [ ] **Boş:** `EmptyState` — müzik anlatıcı copy; özellik listesi değil
- [ ] **Hata:** ağ vs yetki vs faz kilidi **ayırt edilir**; hepsi aynı kırmızı ünlem değil
- [ ] `PhaseLockedScreen`: web `phaseGuard` eşdeğeri metinleri; kilit = merak, ceza değil
- [ ] Offline: banner yeterli; içerik grileştirilmez (cache güven verir)

### M2-D.8 — Erişilebilirlik ve kontrast

- [ ] Gövde metin ≥14px (`mobil-design.md` §4)
- [ ] Kontrast: dış mekân senaryosu — `textSecondary` on `surface` ölçülür (güneş altında)
- [ ] `accessibilityLabel` / `accessibilityRole`: OAuth, recap tap-zone, tab bar
- [ ] VoiceOver: story sol/sağ tap bölgeleri anlamlı etiket
- [ ] Dynamic Type: kritik ekranlarda +1 kademe kırılma yok (aşırı büyüme clamp veya `maxFontSizeMultiplier`)

### M2-D.9 — Tasarım QA matrisi (M2-F öncesi)

| Kontrol | Yöntem |
|---|---|
| 320 / 393 / 428 genişlik | Emulator veya layout test sabitleri |
| Web yan yana | Aynı hesap, aynı veri — hiyerarşi kaybı var mı? |
| "Instagram klonu" kokusu | `mobil-design.md` §11 smell test |
| Performans geri adım | Yeni blur/liste animasyonu eklenmedi |
| Güvenlik geri adım | Token seçimi · OAuth çift tıklama · deep link beyaz liste |
| Sinematik regresyon | MR/MJ otomatik testler |

- [ ] Sonuçlar `docs/reference/mobil-ekran-denetimi-*.md` yenilemesine girdi (M2-E)

**M2-D kabul:** Efendim web ile yan yana koyduğunda mobil **ikinci sınıf** hissi kalkmış;
performans bütçesi (M2-0.4) ve güvenlik maddeleri bozulmamış; 320px'te kırık layout yok.

---

## 8. M2-A — Çift platform dağıtım (Android + iOS)

> **Altyapı bu fazda kurulur.** Build tetikleme **M2-F**'de Efendim onayıyla.

### M2-A.1 — `eas.json` genişletme

- [ ] `preview` profili: `android.buildType: apk` (mevcut) + **`ios.simulator: false`**, internal distribution
- [ ] `production` profili: Android AAB veya APK kararı + iOS App Store
- [ ] `development` profili: iOS simulator build (isteğe bağlı, geliştirici hızı)

### M2-A.2 — `app.json` / iOS paketi

- [ ] `ios.infoPlist` — gerekli usage description'lar (yalnız kullanılan izinler)
- [ ] Privacy manifest (Apple gereksinimleri — 2024+)
- [ ] Associated domains / Sign in with Apple entitlement (M2-B ile birlikte)
- [ ] Icon + splash — mevcut `assets/` paylaşımlı veya iOS özel gereksinim kontrolü
- [ ] `supportsTablet` politikası (bugün `false` — bilinçli mi, yeniden onay)

### M2-A.3 — Script ve dokümantasyon

- [ ] `npm run mobile:build:apk` (mevcut)
- [ ] `npm run mobile:build:ios` — `eas build --platform ios --profile preview`
- [ ] `IOS-NASIL-ALINIR.md` — TestFlight veya doğrudan IPA (Efendim akışı)
- [ ] Apple Developer: team, bundle ID, EAS credential yönetimi notları

### M2-A.4 — Android sürdürme

- [ ] Mevcut sertleştirme korunur (`mobil-design.md` §0.1 tablo)
- [ ] `.easignore` güncel
- [ ] Yeni bağımlılık (OAuth) sonrası `expo-doctor` 18/18

**M2-A kabul:** Efendim tek komutla iOS build kuyruğa alabilir; Android pipeline bozulmaz.

---

## 9. M2-E — Ürün cilası ve bağımlılıklar

- [ ] **Görsel doluluk ölçümü** — Plan 08 sonrası paket kapak oranları (tarihli log)
- [ ] **`mobil-ekran-denetimi`** yenileme — MR/MJ + OAuth + performans sonrası
- [ ] **Sosyal/Keşif** — Plan 10 motor sağlıklı olduğunda mobil Keşif regresyon turu
- [ ] **Ayarlar yazma işleri** — hesap silme/KVKK hâlâ web; mobilde durum net (bilinçli veya V3)
- [ ] **docs/README.md** mobil durum satırı güncel

---

## 10. M2-F — Doğrulama (Efendim tetikler)

> ⚠ **Kural:** Bu bölümdeki build ve fiziksel testler **Efendim açıkça
> istemeden başlatılmaz.**

### M2-F.1 — Otomatik (her uygulama turunda)

- [ ] `npm run mobile:check` (type-check + test + doctor)
- [ ] Kök `npm run type-check` + `npm test` regresyon
- [ ] OAuth redirect + persist policy testleri

### M2-F.2 — Build (Efendim onayı)

- [ ] Yeni Android APK — tüm M2 maddeleri kapandıktan sonra
- [ ] İlk iOS preview build → TestFlight internal
- [ ] Build notları: hangi maddeler dahil, bilinen sınırlar

### M2-F.3 — Fiziksel matris (Efendim + cihazlar)

| Test | Android | iOS |
|---|---|---|
| Dört giriş yolu | APK | TestFlight |
| Offline + cache | Uçak modu checklist | Aynı |
| Recap story SE 320px | | iPhone SE |
| Journey immersive scroll | Gesture nav | iOS safe area |
| Deep link OAuth dönüşü | `rosso://` | Aynı |
| Tasarım QA 320/393/428 | Layout test + emulator | Aynı |
| Web yan yana hiyerarşi | `mobil-ekran-denetimi` | Aynı |
| VoiceOver / TalkBack spot | İsteğe bağlı | **Önerilir** |

Checklist kaynağı: `APK-NASIL-ALINIR.md` genişletilir → `MOBIL-DOGULAMA.md`

**M2-F kabul:** Efendim her iki platformda günlük kullanım turunu onaylar.

---

## 11. Önerilen uygulama sırası

```
1. M2-0    Ortak zemin (kimlik · deep link · env · bütçe)
2. M2-D.0  Referans tur + D.1 primitif/skeleton (bloklayıcı tasarım zemin)
3. M2-B    OAuth — web+mobil + M2-D.3 auth yüzeyi (aynı PR)
4. Parti 1 — Ana Sayfa + Zevkin: M2-C kademeli yükleme + M2-D.5a/b (tek tur)
5. Parti 2 — Listeler + Profil yığını: M2-C + M2-D.5c/d
6. Parti 3 — Sosyal (Plan 10 hazır): M2-D.5e + performans
7. Parti 4 — Recap/Journey sürdürme: M2-D.5f + görsel doluluk ölçümü
8. M2-D.2  Chrome gezinme + D.6 motion + D.7 durumlar (regresyon taraması)
9. M2-D.8  Erişilebilirlik + D.9 tasarım QA matrisi
10. M2-A   iOS/Android eas (OAuth redirect'ler bilindikten sonra)
11. M2-E   Denetim belgesi yenileme
12. M2-F   Build + fiziksel — yalnız Efendim "build al" dediğinde
```

**Kural:** Performans (C) ve tasarım (D) **aynı ekranda ayrı PR olmaz** — spinner
ekleyerek hızlandırma veya blur ekleyerek güzelleştirme yasak.

Paralel izlenebilir:
- Plan 10 sosyal motor (Keşif için)
- Web `ui-revision-plan` (web tarafı mobil bloklamaz)

---

## 12. Başarı kriterleri — V2 kabul

- [ ] **Çift platform:** Android APK + iOS TestFlight yolu kurulu ve dokümante
- [ ] **Kimlik:** E-posta+şifre + Google + Apple + Spotify — web ve mobil
- [ ] **Güvenlik:** Parola/token standardı; OAuth token'ları şifreli; mobil token sızıntısı yok
- [ ] **Performans:** Kademeli yükleme ana ekranlarda; waterfall yok; paket-görsel öncelik
- [ ] **UX / tasarım:** M2-D.9 QA geçer; 320px kırık layout yok; skeleton/spinner yasağı; web yan yana ikinci sınıf hissi yok
- [ ] **Süreç:** Build/fiziksel doğrulama Efendim kontrolünde; plan maddeleri `[x]` ile izlenir

---

## 13. Riskler ve bağımlılıklar

| Risk | Önlem |
|---|---|
| Spotify e-posta vermez | Metadata `spotify_user_id` birleştirme; UI'da net akış |
| Apple Sign in zorunluluğu | Google sunulursa Apple da sunulur (M2-B.0) |
| OAuth deep link karmaşası | M2-0.2 beyaz liste; tek callback path |
| Performans iyileştirmesi regresyon | Ekran bazlı checklist + test |
| Tasarım perf geri adımı | M2-D.9 QA; blur/liste animasyonu yasak listesi |
| Skeleton yerine spinner | M2-D.4 + mobil-design §10 denetimi |
| Eski APK beklentisi | Efendim'e "build öncesi iş listesi" net (bu plan) |

---

*Plan oluşturuldu: 2026-08-06. Uygulama başlamadı — yalnızca plan.*
