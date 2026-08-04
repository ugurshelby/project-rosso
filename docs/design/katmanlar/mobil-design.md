# Mobil (V2) — design.md (★ BAĞLAYICI)

> **Kapsam:** `apps/mobile` — React Native + Expo (managed), hedef Android APK.
> **Durum:** 🟩 **KOD CANLI — V2 (2026-08-04)**. Expo SDK 54, auth (secure-store),
> 5 sekme, **11 ekran**, kendi tasarım sistemi (`components/ui.tsx`) ve
> paket-tabanlı veri katmanı. Bu dosya **uygulanmış koda bağlayıcı** — sapma
> varsa düzeltilir.
>
> **İlişkili:** `plans/06-mobil-v2-tam-tesekkullu-plan.md` (güncel) ·
> `decisions/karar-mobil-uygulama-stratejisi.md` (mimari karar) ·
> `reference/efendim-mobil-vizyonu.md` (Efendim'in özgün gerekçesi)
>
> ★ Bu dosya bağlayıcıdır. Skill kullanılsa bile **skill buna biat eder.**

---

## 0. Uygulanmış yapı (V2 — 2026-08-04)

**Sekmeler (TAM 5, §5 sınırı):**
`Ana Sayfa · Zevkin · Recap · Listeler · Profil`

| Sekme | Stack içeriği | Web karşılığı |
|---|---|---|
| Ana Sayfa | Home → History | `/dashboard`, `/gecmis` |
| Zevkin | Taste → JourneyYears | `/taste`, `/journey` (veri hâli) |
| Recap | RecapList → RecapStory | `/recap`, `/recap/[period]` |
| Listeler | Playlists → PlaylistDetail | `/playlists`, `/playlists/[id]` |
| Profil | Profile → Settings · Data · Automations · Social | `/profile`, `/settings/*`, `/data` |

**Tasarım sistemi:** `src/components/ui.tsx` — `Card` · `PressableCard` ·
`Skeleton*` · `StatTile` · `SegmentedControl` · `ListRow` · `SettingRow` ·
`StatusPill` · `SectionHeader` · `EmptyState` · `PreparingState` · `FadeIn` ·
`useReduceMotion`. Kapak: `src/components/cover-art.tsx`.

**Veri:** paket tabloları okunur, **UI hesaplamaz** —
`user_stats_pkg` · `user_taste_pkg` · `user_period_pkg` · `user_pattern_pkg` ·
`journey_year_pkg`. Paket yoksa **boş döner, canlı hesaba düşmez** (§12.4-A);
ekran `PreparingState` gösterir.

🔒 **Güvenlik kırmızı çizgisi:** `platform_connections`'tan `access_token` /
`refresh_token` / `music_user_token` **asla seçilmez.** RLS "kendi satırın" der,
yani `select('*')` yazılırsa sorgu ÇALIŞIR ve token'lar telefona iner — hata
vermez, sessizce sızar. Her sorgu kolonlarını açıkça sayar (`src/lib/library.ts`).

**Kapsam dışı (bilinçli, V2):** yazma işlemleri (hesap silme, veri dışa aktarma,
otomasyon kuralı aç/kapa, platform bağlama) web'e yönlendirilir — geri alınamaz
veya dış etkili (Spotify'a playlist yazar). Okuma turu tamam; yazma kendi turunu
bekliyor.

### 0.1 Üretim sertleştirmesi (2026-08-04 denetimi) — BAĞLAYICI

APK öncesi 7 katmanlı denetimde kurulan ve **korunması gereken** ayarlar:

| Alan | Kural | Nerede |
|---|---|---|
| **İzinler** | APK'da YALNIZ `INTERNET`. Yeni bir izin ancak onu gerektiren bir özellik gelirse eklenir | `app.json` → `blockedPermissions` (8 izin engelli) |
| **Yedekleme** | `allowBackup: false` — oturum SecureStore'da, Android yedeği buluta taşımasın | `app.json` |
| **Ağ** | `usesCleartextTraffic: false` — HTTP tamamen yasak | `expo-build-properties` |
| **Mimari** | Yalnız `armeabi-v7a` + `arm64-v8a`. x86 emülatör içindir, APK'yı iki katına çıkarır | `expo-build-properties` → `buildArchs` |
| **Küçültme** | R8 + `shrinkResources` AÇIK; `keep` kuralları korunur | `expo-build-properties` |
| **Hata sınırı** | `ErrorBoundary` en dışta — sağlayıcıların hatasını da yakalamalı | `src/App.tsx` |
| **Depolama** | SecureStore çağrıları try/catch'li; okuma hatası = "oturum yok" | `src/lib/supabase.ts` |
| **Açılış** | `getSession()` daima `.catch().finally()` — yoksa açılışta sonsuz kilit | `src/lib/auth.tsx` |
| **İkonlar** | `scripts/generate-icons.js` üretir, paletten türetir. Palet değişirse `node scripts/generate-icons.js` | `assets/` |

**Liste kuralı:** sınırsız büyüyebilen hiçbir liste `ScrollView` + `.map()` ile
çizilmez → `FlatList` + sanallaştırma + `React.memo`. (Recap her ay bir satır
ekler; journey kartı 10 kapak görseli taşır.)

**Test kuralı:** saf mantık (biçimlendirme, renk, türetme) React Native'e
bağımlı modüllerden AYRI tutulur — RN'in Flow sözdizimi Node test ortamında
parse edilemez. Örnek: `chronotype.ts` (test edilir) ↔ `packages.ts` (RN çeker).

**Deep link — henüz İŞLENMİYOR (bilinçli):** `rosso://` şeması manifest'te
kayıtlı (`autoVerify: false`, App Links iddiası yok) ama kodda **hiçbir
işleyici yok** — `NavigationContainer`'da `linking` prop'u da yok. Yani gelen
link uygulamayı yalnızca AÇAR, hiçbir parametre okunmaz; şu an enjeksiyon
yüzeyi bulunmuyor.

⚠ Şema OAuth dönüşü için ileride gerekecek. **İşleyici eklendiği gün** şu üçü
aynı turda yapılır, yoksa dışarıdan gelen URL doğrudan gezinme parametresine
dönüşür: ① gelen URL'in şeması ve host'u beyaz listeye karşı doğrulanır,
② parametreler tip/uzunluk kontrolünden geçirilir, ③ hiçbir ham parametre
doğrudan `navigate()`'e verilmez.

**Doğrulama komutları** (kökten): `npm run mobile:check` — type-check + 46 test
+ `expo-doctor` (18/18 beklenir). İkonlar palet değişince: `npm run mobile:icons`.

---

## 1. Katmanın kimliği

Efendim'in konumlandırması (revizyon notu blok 4-5):

> *"Rosso 'yalnızca web sitesi' değil — Instagram gibi, web destekleyici,
> **asıl ürün mobil uygulama.**"*

Yani mobil, web'in küçültülmüş hâli **değil**. Sosyal/mesajlaşma/profil/keşif/
bildirim doğal olarak mobile ait; mobil bunların **evi**.

### Öncelik sırası (Efendim'in kesin sıralaması)

> **Performans > Hız > Güvenlik > Kullanılabilirlik > Tasarım**

Bu, bu dosyadaki her estetik kararın üstündedir. Güzel ama takılan bir ekran,
sade ama akıcı olana yenilir. **Tasarım listenin sonunda — ama listede.**

### Alışkanlık transferi (Dashboard'la aynı ilke)

| Kaynak | Ne alınır |
|---|---|
| **Instagram** | Mesajlaşma/sohbet ekranı · profil (görüntüleme+düzenleme) · fotoğraf ekleme akışı · takip/etkileşim · bildirim yapısı · genel gezinme mantığı |
| **Spotify** | Müzik odaklı deneyim · sanatçı/albüm sayfaları · geçiş animasyonları · mini-player davranışı · liste yapıları · görsel hiyerarşi |

**Hedef:** kullanıcı ilk açılışta *"nereye dokunacağını tahmin edebilmeli."*
**Kopyalama değil** — alışkanlıktan yararlanma.

---

## 2. Stil karması

| Stil | Oran | Nerede | Dosya |
|---|---|---|---|
| **Card-Based** | %50 | Liste satırı, profil kartı, sohbet balonu | `stiller/card-based.md` |
| **Dark Mode First** | %30 | Zemin — OLED ekranda pil + kontrast | `stiller/dark-mode-first.md` |
| **Bento Grid** | %20 | Ana sayfa istatistik blokları | `stiller/bento-grid.md` |

⚠ **Glassmorphism mobilde ölçülü kullanılır** — `backdrop-filter` RN'de pahalı;
performans önceliği gereği yalnız sabit yüzeylerde (tab bar, header), liste
öğelerinde **asla**.

---

## 3. Renk — TEK PALET: Deep Violet

**Palet seçici YOKTUR** (2026-08-01, web ile birlikte kaldırıldı).
Token kaynağı: `apps/mobile/src/theme/tokens.ts` — değerler web
`globals.css` Deep Violet paletinden birebir alınır. Tasarım sistemi ortak,
arayüz kodu platforma özel (karar-8).

```
bg #0A0910 · surface #16141F · surfaceHi #1F1C2C · border #2A2637
textPrimary #F4F4F5 · textSecondary #A5A0B5 · textTertiary #6E6980
accent #7C5CFF · accentHover #9D84FF · accentFg #FFFFFF
dataRamp[5] — grafik/bar/ısı haritası
categoryColors{6} — yalnız veri görselleştirmede
```

- Dark-first zorunlu: OLED'de gerçek siyaha yakın zemin pil tasarrufu sağlar,
  ama **saf siyah (#000) değil** — `bg` tonu korunur. Nötr griler kasıtlı
  olarak morun içine kaydırılmış; nötr karşılıklarıyla değiştirme.
- **Accent disiplini web ile aynı** (`dashboard-design.md` §3.1): mor yalnız
  *nerede olduğunu* ve *ne yapabileceğini* işaretler. İstatistik sayıları,
  sıra numaraları, oklar ve dekoratif ikonlar accent almaz.
- **Işık tek yönlü** (§3.2): kart yüzeyinde üstten gelen gradyan + alta düşen
  gölge. Her yöne yayılan accent glow yasak. React Native'de gradyan için
  `expo-linear-gradient`, iç ışık için üstte 1px `rgba(255,255,255,.05)` şerit.
- **Sayılar mono + tabular**, `tr-TR` binlik ayraçla (§3.5).
- **Kapaksız içerik** deterministik gradyan alır (§3.7) — mantık
  `src/lib/cover-fallback.ts` ile aynı; mobilde port edilir.
- **Ops-teal yasak.**

---

## 4. Tipografi

Web'deki rol dağılımı korunur, ama **mobil ölçekte**:

| Rol | Font | Not |
|---|---|---|
| UI iskelet | Geist | Sistem fontuna düşüş kabul edilebilir (performans) |
| Sayısal | Bebas Neue | Büyük istatistikler |
| Sosyal başlık | Barlow Semi Condensed | Profil/keşif |
| Mono | Geist Mono | Tabular sayı |

**Minimum dokunulabilir metin: 14px.** Mobilde 12px gövde metni okunmaz.
Font yükleme maliyeti performans bütçesine dahildir — gereksiz ağırlık yüklenmez.

---

## 5. Layout — Bottom Navigation (KESİN kural)

Efendim'in kesin sınırı:

> **En fazla 5 ana sekme. Bu sınır aşılmaz.**

- Doğal birleşmeler aranır — örnek: **Keşif + Mesajlar** tek sekme, içeride
  segment/toggle ile geçiş.
- Her sekme şu kriterlerle değerlendirilir: en sık kullanım · alışkanlık ·
  **tek elle/başparmak erişimi** · öğrenme kolaylığı · gezinme hızı.
- Her ekran şu sorularla test edilir: *Mobilde gerçekten gerekli mi? Daha doğal
  bir akış var mı? Başka ekranla birleşebilir mi? Daha az dokunuşla ulaşılır mı?*

**Başparmak bölgesi:** birincil eylemler ekranın alt yarısında. Üst köşeler
yalnız ikincil/nadir eylemler için.

**Dokunma hedefi minimum 44×44pt** — pazarlık yok.

### Menü kalıpları — hangisi nerede

Bottom Navigation **birincil** yoldur; ikincil işler için hangi kalıbın
kullanılacağı `teknik/mobile-design.md` → *"Navigation Patterns — the 8
mobile menu layouts"* bölümünde tablolaştırıldı (2026-07-20).

Özet: **Tab Bar** (birincil) · **Sheet** (bağlam koruyan ikincil eylem) ·
**Three Dots** (kart içi taşma menüsü) · **Drawer** (yalnız ayarlar/yardım
gibi ikincil linkler).

🚫 Rosso'da kullanılmayanlar ve gerekçeleri: **Grid** (3 eşit kart yasağı) ·
**Rectangular** (başparmak erişimini bozar) · **Rudder** (merkezî "+",
içerik-üretme vaadi verir — Rosso *hatırlama* ürünü, üretim ürünü değil).

---

## 6. Bileşen temelleri

| Öğe | Değer |
|---|---|
| Kart yarıçapı | `--radius-lg` (16px) — mobilde yumuşaklık iyi hisseder |
| Buton | `--radius-md` (12px) · min yükseklik 48px |
| Dokunma hedefi | **min 44×44pt** |
| Liste satırı | min 56px yükseklik |
| Safe area | `env(safe-area-inset-*)` her zaman hesaba katılır |

---

## 7. Kontrast

- Web ile aynı eşikler (gövde ≥4.5:1) **ama dış mekân faktörü**: mobil güneş
  altında kullanılır → sınırda kalma, cömert davran.
- Düşük kontrastlı "zarif" gri metin mobilde okunmaz.

---

## 8. Motion

- **Performans önceliği gereği:** yalnız native driver ile çalışan animasyonlar
  (`transform`, `opacity`). RN'de layout animasyonu pahalı.
- Geçiş süreleri web'den bir tık **kısa**: 200–250ms (mobilde beklemek daha
  çok can sıkar).
- Spring değerleri web ile aynı ailede: `{ stiffness: 380, damping: 34 }`
- **`prefers-reduced-motion` karşılığı:** RN `AccessibilityInfo.isReduceMotionEnabled`
  — onurlandırılır.
- **60fps altına düşen animasyon kaldırılır**, iyileştirilmez. Öncelik sırası.

---

## 9. Efekt & gölge

- Gölge RN'de platform-bağımlı (`elevation` Android / `shadow*` iOS) — token
  katmanında soyutlanır.
- **Blur maliyetlidir:** yalnız sabit yüzeylerde, liste içinde asla.
- Glow minimum.

---

## 10. Offline & yükleme durumu (mobile özgü)

Karar-8: *kısmi offline + cache baştan mimarinin parçası.*

- Görüntülenmiş içerik, profil, son recap, temel istatistik **offline
  erişilebilir** olmalı → tasarım "veri yok" durumunu değil, "**önbellekten**"
  durumunu göstermeli.
- Her liste/ekran için **üç durum tasarlanır**: yükleniyor (skeleton) · boş ·
  hata. Mobilde ağ kopması normaldir, istisna değil.
- Skeleton, gerçek içeriğin iskeletini taklit etmeli (spinner değil).

---

## 11. DO / DON'T

| ✅ DO | ❌ DON'T |
|---|---|
| 5 sekme sınırına uy | 6. sekmeyi "sığdır" |
| Başparmak bölgesine birincil eylem | Üst köşeye ana CTA |
| 44×44pt dokunma hedefi | Küçük ikon butonlar |
| Native driver animasyon | Layout animasyonu |
| Offline durumunu tasarla | Yalnız "bağlantı var" hâlini tasarla |
| Instagram/Spotify davranışı | Onların görünüşü |
| Skeleton (içerik iskeleti) | Ortada dönen spinner |

---

## 12. Sızma yasağı

**Buraya GİRMEZ:** ops-teal · web'in Index yoğunluk modu (mobilde çok sıkı) ·
liste içinde glassmorphism.
**Web'den MİRAS ALINIR:** palet token'ları · tipografi rolleri · 8pt · spring
ailesi · Bodoni/Bebas sızma yasakları.

---

## 13. Denetim

- [ ] Bottom nav 5 sekmeyi aşıyor mu?
- [ ] Dokunma hedefleri ≥44×44pt mi?
- [ ] Birincil eylemler başparmak bölgesinde mi?
- [ ] Animasyonlar native driver kullanıyor mu? 60fps mi?
- [ ] Offline/boş/hata durumları tasarlandı mı?
- [ ] Minimum metin boyutu 14px mi?
- [ ] Safe area hesaba katıldı mı?
- [ ] Liste içinde blur var mı? (performans)
- [ ] "Bu Instagram klonu" hissi var mı?
