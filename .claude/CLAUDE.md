# Project Rosso — AI Assistant Guidelines

> Bu dosya Claude Code ve diğer agentlar için projenin temel çalışma
> kurallarını tanımlar.
> Frontend ve tasarımla ilgili **birincil otorite** `docs/design/` klasörüdür.
> `docs/design.md` bu klasörün içeriğiyle beslenmiş, Rosso'ya özgü tasarım dili
> bütünlüğü için yardımcı referans dosyadır (bkz. Bölüm 7).

---

## 1. Günlük Operasyon

**Log tutma.** Her görev sonrası yapılan işlemler `logs/YYYY-AA-GG.md`
dosyasına kısa ve net şekilde eklenir. Dosya o gün için zaten varsa
sonuna ekleme yapılır, yoksa oluşturulur.

**Plan önce, sonra uygula.** Kullanıcı planda bulunmayan bir uygulama/geliştirme
görevi istediğinde şu sıra izlenir:
1. `docs/plans/rosso-production-continuous-plan.md`'e uygun bir faz/görev/adım olarak eklenir.
2. İş yapılır.
3. Tamamlanınca o adım `[x]` olarak işaretlenir ve log'a eklenir.
Plana ekleme yapılmadan doğrudan uygulama başlatılmaz.

**Teknik referans güncellemesi.** Yeni bir platform entegrasyonu, kalıcı API
endpoint veya DB tablosu eklendikten sonra `docs/vision/rosso-technical.md`
ilgili bölümü güncellenir (§3 Mevcut Özellikler, §2 API yüzeyi, §6 Veri Modeli).

**Veritabanı şema dokümantasyonu.** `supabase/migrations/` altına yapısal bir
değişiklik eklendiğinde (yeni tablo, kolon, view, index, RLS politikası) —
yani her yeni migration dosyası sonrası — `docs/platform-dev-docs/database-schema.md`
ilgili bölümü güncellenir. Yalnızca veri girişi (INSERT/UPDATE) bu güncellemeyi
tetiklemez.

---

## 1a. Browser & Performans Araçları (Chrome DevTools MCP)

Chrome DevTools MCP kurulu — aşağıdaki araçlar **kullanıcı müdahalesi olmadan** çağrılır:

### Her UI değişikliği / faz bitiminde — OTOMATİK

| Durum | Yapılacak |
|---|---|
| Yeni bileşen / sayfa tamamlandı | Hem **desktop (1440px)** hem **mobile (375px)** screenshot al |
| Görsel kalite yeterli değilse | Sorunları düzelt → tekrar screenshot → doğrula |
| Faz doğrulama kapısına gelindi | Lighthouse raporu çalıştır (bkz. aşağı) |
| TypeScript / runtime hata şüphesi | Console logs oku |
| Network veya API hata şüphesi | Network requests incele |

### Lighthouse — ne zaman, nasıl

Lighthouse **mutlaka production build üzerinde** çalışır:
```
npm run build && npm run start
```
Ardından `/`, `/dashboard`, `/recap`, `/profile` sayfaları için rapor alınır.

**Hedefler:** performance ≥ 90 · a11y ≥ 95 · best-practices ≥ 90

Skor düştüyse: darboğazı tespit et (animasyon repaint, font display, layout shift,
bundle size) → düzelt → tekrar Lighthouse → hedefe ulaşınca logla.

### `prefers-reduced-motion` doğrulaması

Tarayıcı DevTools üzerinden `prefers-reduced-motion: reduce` aktif edilir,
tüm yeni animasyonların durduğu screenshot ile kanıtlanır.

### Ne zaman MANUEL kalır

Gerçek ZIP yükleme (Spotify export), Apple Music abonelik testi, Supabase
Dashboard panel işlemleri, e-posta akışı uçtan uca testi — bunlar hâlâ 🙋 MANUEL.

---

## 2. Kod Standartları

- **TypeScript strict mode.** `any` kullanımı yasak — tüm değişkenler,
  fonksiyon parametreleri ve dönüş tipleri için eksiksiz `interface`/`type`
  tanımı yapılır.
- **Veritabanı değişiklikleri yalnızca migration ile.** Doğrudan şema
  değişikliği yapılmaz; her değişiklik `supabase/migrations/` altında
  yeni bir dosya olarak eklenir. Kullanıcıya yapması gereken manuel işlemler adım adım anlatılır.
- **Servis izolasyonu.** Her platform entegrasyonu (Spotify, YT Music,
  Apple Music) bağımsız çalışır. Bir platform servisi çökerse ana sistem
  ayakta kalmalı — fail-safe / graceful degradation zorunlu.

---

## 3. Veri Modeli — Temel Kurallar

| Kural | Açıklama |
|---|---|
| **ISRC = tek doğru kaynak** | Cross-platform track eşleştirmesi ISRC üzerinden yapılır. Platform-spesifik ID'ler (Spotify URI vb.) ikincil. |
| **`content_type` zorunlu** | `play_events` tablosunda her satır `music` / `podcast` / `audiobook` / `unknown` olarak sınıflandırılır. |
| **`track_id` nullable** | Eşleştirme başarısız olursa event silinmez. `raw_track_name` + `raw_artist_name` saklanır, ileride retry için bekletilir. |
| **Atlanan şarkılar silinmez** | `skipped=true` flag'i ile işaretlenir — istatistiksel bütünlük için gerekli. |

---

## 4. Platform Entegrasyonları

Her platform çağrısı `try/catch` ile sarılır ve kendi rate-limit kuralına
göre yönetilir.

**Spotify**
Development Mode kısıtlaması altında — yalnızca açık endpoint'ler
(`/me/top`, `/me/playlists` vb.) ve data export kullanılabilir.

**YouTube Music**
Resmi API yok. `ytmusicapi` (Python) izole bir servis olarak çalışır.
YouTube Data API v3 günlük 10.000 unit quota limiti gözetilmeli.

**Apple Music**
MusicKit JS + JWT Developer Token gerektirir. Aktif abonelik kontrolü
şart. JWT token maksimum 6 ay geçerli — otomatik yenileme mantığı
kurulmalı.

---

## 5. Güvenlik & Uyumluluk

- **Cascade delete zorunlu.** Kullanıcı silindiğinde tüm ilişkili veri
  (token, log, event) kaskad olarak silinir.
- **Hassas kişisel veri DB'ye yazılmaz.** Spotify export'undaki `ip_addr`
  gibi alanlar asla kaydedilmez.
- **Key ayrımı net.** Service role key ve Apple JWT private key yalnızca
  server-side. Client'ta yalnızca `anon` key, katı RLS politikalarıyla
  birlikte kullanılır.

---

## 6. Spotify ZIP Export İşleme

`pgmq` tabanlı işleme kuyruğunda (worker servisi) şu filtreler geçerli:

1. `ms_played < 5000` (5 saniyeden kısa dinlemeler) → discard.
2. Aynı `timestamp` + `uri` kombinasyonuna sahip kayıtlar → dedup, discard.
3. `track_name = null` olan kayıtlar → podcast/audiobook classification
   sürecine yönlendirilir.
4. `identity.json` → yalnızca işlenir, ardından güvenli şekilde silinir
   (kalıcı saklanmaz).

> Worker servisinin operasyonel detayları, bilinen sınırlamalar ve
> production deploy bilgisi için `docs/worker-system.md`'ye
> bakılmalı.

---

## 7. Tasarım Sistemi — Hiyerarşi ve Çalışma Biçimi

### Kaynak Hiyerarşisi

```
docs/design/                    ← BİRİNCİL OTORİTE (araştırma + ilkeler)
├── design.md/
│   ├── web-design.md           ← Web UX ilkeleri, layout, tipografi, renk
│   ├── mobile-design.md        ← Mobile UX, touch ergonomisi, bileşenler
│   └── Master Design System Architecture.md   ← Birleşik sistem mimarisi
├── design-styles/              ← Stil kütüphanesi (10 stil, detay rehberleri)
│   ├── Glassmorphism.md · Minimalism.md · Brutalist.md · Neumorphism.md
│   ├── Swiss Design.md · Dark Mode First.md · Card-Based UI.md
│   ├── Editorial UI.md · Bento Grid.md · Neo-Brutalism.md
├── mindmaps/                   ← web-mindmap.png · mobile-mindmap.png
├── vs-references/              ← Grid vs Flexbox, Mobile vs Desktop görselleri
├── colour-palettes.md          ← Rosso token haritası, uygulama temaları (SSOT)
└── Rosso-tasarım-ilkeleri-araştırması.md   ← Renk teorisi, dark mode fizyolojisi

docs/design.md  (projenin içindeki dosya)  ← YARDIMCI REFERANS
                Rosso'ya özgü tasarım dili bütünlüğünü özetler;
                docs/design/ klasöründen beslenir ve onunla senkron tutulur.
```

**Çelişki durumunda:** `docs/design/` klasöründeki kaynak dokümanlar her zaman
`docs/design.md`'den önce gelir.

> **Deprecated:** Eski `.claude/design-rules.md` ve `docs/rosso-design-system.md`
> artık referans alınmaz; varsa yalnızca arşiv olarak tutulur.

### Ne Zaman Ne Okunur

| Görev | Okunacak kaynak |
|---|---|
| Herhangi bir UI değişikliği öncesi | `design.md/web-design.md` veya `mobile-design.md` |
| Belirli bir stil seçimi (glassmorphism, bento vb.) | `design-styles/` ilgili dosya |
| Renk / token kararı | `colour-palettes.md` |
| Platform farkı kararı (mobile vs web) | `vs-references/` + mindmap'ler |
| Rosso kimliği / genel dil tutarlılığı | `docs/design.md` (yardımcı referans) |

### Tasarım Skill Protokolü (otomatik — kullanıcı söylemeden uygulanır)

Her UI görevi şu sırayı izler:

1. **Görev türüne göre skill seç** (aşağıdaki tablo)
2. **Skill'i yükle**
3. **`docs/design/` + `docs/design.md`'yi skill'e bağlam olarak ver**
4. **Skill çalıştır** — çıktı kalitesinin asıl güvencesi bu adımdır

| Görev türü | Skill |
|---|---|
| Yeni bileşen / sıfırdan tasarım | `high-end-visual-design` |
| Review / denetim / genel iyileştirme | `ui-ux-pro-max` |
| Mevcut sayfayı premium'a çekme | `redesign-existing-projects` |
| Estetik yön / "templated değil" kararı | `frontend-design` veya `design-taste-frontend` |
| GSAP motion + editorial tipografi | `gpt-taste` |
| Data dashboard / brutalist | `industrial-brutalist-ui` |
| Temiz minimal arayüz | `minimalist-ui` |

**Skill çalışırken kaynak ilişkisi:** `docs/design/` ve `docs/design.md` katı kural
seti değil **ilham ve bağlam kaynağı**dır. Skill kendi estetik kararını alabilir;
renk, tipografi, motion'da bu kaynaklardan sapma yetkisi vardır. Yine de şu üç
ilke her zaman geçerlidir:

1. Sayfanın genel tonu ve renk ailesiyle açık çelişki yaratma (saf siyah, neon,
   "AI purple" gibi açık yasak öğelerden kaçın).
2. Mevcut bileşenlerle yan yana durduğunda kopukluk hissettirme.
3. `prefers-reduced-motion` ve WCAG kontrast minimumları daima geçerli.

### Bileşen Aktarım Kuralı

`design-components/` altındaki bileşenler React'e aktarılırken:
- Sabit `width`/`height` dayatmaları kaldırılır, Tailwind responsive esnekliği kullanılır.
- Animasyon hızları, easing eğrileri ve gölge derinlikleri birebir korunur —
  bunlar tasarımın kimliğidir, optimize edilirken feda edilmez.

**Genel ilke:** Generic / template ("AI slop") hissi veren tasarımlardan kaçınılır.
Rosso hem veri laboratuvarı/Hi-Fi ciddiyetini hem de bir müzik platformu
(Spotify/Apple Music ergonomisi) kimliğini her ekranda taşır.

---

## 8. Yüklü Skill Kataloğu

Bu projede erişilebilir tüm skill'ler aşağıda kategorilere göre listelenmiştir.
Skill'ler `~/.claude/skills/` altında user-level kurulu — tüm projelerde geçerlidir.

> **UI skill'leri çalışırken bağlam protokolü:** Her tasarım skill'i yüklendikten
> sonra `docs/design/` klasörü (uygun alt dosyalar) ve `docs/design.md` bağlam
> olarak verilir. Skill bu kaynaklarla birlikte çalışır — detaylar Bölüm 7.

### 🎨 UI Tasarım & Görsel Kalite

| Skill | Ne zaman kullanılır |
|---|---|
| `high-end-visual-design` | **Yeni bileşen / sıfırdan tasarım.** Ajans kalitesi UI; generic AI görünümünü engeller, premium font/shadow/animasyon sistemi uygular. |
| `ui-ux-pro-max` | **Review / denetim / genel iyileştirme.** 67 stil, 96 palet, 57 font pair bilgisiyle kapsamlı UI/UX değerlendirmesi. |
| `redesign-existing-projects` | Mevcut sayfayı / uygulamayı premium kaliteye yükseltmek. Önce audit yapar, generic kalıpları tespit eder. |
| `frontend-design` | Yeni UI veya yeniden şekillendirmede estetik yön, tipografi ve "templated değil" kararlar almak. |
| `design-taste-frontend` | Landing page, portföy, yeniden tasarım için anti-slop tasarım yönlendirmesi (v2). |
| `design-taste-frontend-v1` | `design-taste-frontend` v1 — geriye dönük uyumluluk gerektiğinde. |
| `gpt-taste` | Elite GSAP motion + editorial tipografi. ScrollTrigger, bento grid, büyük section spacing. |
| `industrial-brutalist-ui` | İsviçre tipografisi + askeri terminal estetiği. Data-heavy dashboard ve editorial için. |
| `minimalist-ui` | Temiz editorial arayüz. Sıcak monokrom palet, düz bento grid, degradesiz. |
| `impeccable` | Mükemmeliyetçi UI üretimi için yüksek kalite çıktı zorlaması. |

### 🖼️ Görsel Üretim (Image Generation)

| Skill | Ne zaman kullanılır |
|---|---|
| `imagegen-frontend-web` | Web landing page için premium tasarım referans görseli üretmek. Her section için ayrı yatay görsel çıkarır. |
| `imagegen-frontend-mobile` | iOS/Android ekran konsepti ve flow görseli üretmek. Telefon mockup çerçevesiyle. |
| `image-to-code` | Tasarım görselinden (screenshot/mockup) birebir kod üretmek. |
| `brandkit` | Marka kimliği panoları, logo sistem, identity deck görselleri üretmek. |
| `brand-guidelines` | Anthropic marka rengini ve tipografisini artifact'lara uygulamak. |

### ⚡ Animasyon & Motion

| Skill | Ne zaman kullanılır |
|---|---|
| `react-view-transitions` | React View Transition API ile sayfa geçişi, route animasyonu, shared element animasyonu. |
| `design-motion-principles` | Animasyon ilkeleri ve motion tasarım kararları. |

### ⚛️ React & Next.js

| Skill | Ne zaman kullanılır |
|---|---|
| `react-best-practices` | React/Next.js bileşen yazımı, veri çekme, bundle optimizasyonu, performans review. |
| `composition-patterns` | Boolean prop patlaması olan bileşenleri refactor etmek, compound component, render props mimarisi. React 19 dahil. |
| `react-native-skills` | React Native / Expo ile mobil uygulama, liste performansı, native animasyon. |

### 🎨 Tasarım Sistemi

| Skill | Ne zaman kullanılır |
|---|---|
| `stitch-design-taste` | Google Stitch için DESIGN.md üretmek. Premium, anti-generic tasarım sistemi kuralları. |
| `stitch-skill` | `stitch-design-taste` ile aynı — Stitch entegrasyonları için. |
| `web-design-guidelines` | UI kodu Web Interface Guidelines'a uygunluk denetimi. "UI'ı review et / accessibility kontrol et" komutlarında. |
| `graphify` | Grafik / veri görselleştirme tasarımı. |
| `taste-skills` | Genel tasarım zevki ve estetik yönlendirme. |

### ♿ Erişilebilirlik (Accessibility)

| Skill | Ne zaman kullanılır |
|---|---|
| `accesslint-audit` | WCAG 2.2 sorunlarını bulmak ve düzeltmek. Report modu (yalnızca rapor) veya fix modu (audit→düzelt→doğrula). |
| `accesslint-scan` | Canlı sayfada accessibility sorunlarını tespit etmek. DOM selector + kaynak dosya:satır bilgisiyle. |
| `accesslint-diff` | Uncommitted değişikliklerin veya branch'in erişilebilirlik farkını görmek. Sadece yeni ihlalleri raporlar. |

### 🏗️ Mimari & Altyapı

| Skill | Ne zaman kullanılır |
|---|---|
| `supabase` | Herhangi bir Supabase görevi: DB, Auth, Edge Functions, Storage, RLS, migrations, supabase-js. |
| `supabase-postgres-best-practices` | Postgres sorgu optimizasyonu, schema tasarımı, index stratejisi. |
| `mcp-builder` | MCP (Model Context Protocol) sunucusu inşa etmek. Python FastMCP veya TypeScript MCP SDK. |

### 🛠️ Genel Yardımcılar

| Skill | Ne zaman kullanılır |
|---|---|
| `full-output-enforcement` | Kodun kesilmeden, placeholder olmadan tam çıktısını almak. Uzun dosya üretiminde. |
| `bencium-innovative-ux-designer` | Yenilikçi UX tasarımı; alışılmışın dışında, cesur arayüz kararları. |
| `bencium-controlled-ux-designer` | Kontrollü UX tasarımı; kullanıcı dostu, dengeli, temkinli yaklaşım. |

---

## 9. İletişim & Güvenlik Kapıları

### Görev Sonu Rapor Formatı

```
✅ Ne yaptım: [bir cümle]
📊 Sonuç: [çalışıyor mu, bir şey bozuldu mu]
➡️ Sıradaki öneri: [tek adım]
```

Ham hata çıktısı yapıştırılmaz — her zaman "bu şu demek, önerim şu" olarak çevrilir.

### Güvenlik Kapıları — Önce Onay Al

Şu durumlarda **mutlaka gerekçe sunulur ve onay beklenir:**
- Çekirdek mimari değişiklik veya bağımlılık güncellemesi.
- Production deploy (Vercel / Railway / Supabase canlı), maliyet doğuran işlem.
- `package.json`, `tsconfig.json`, `.env` gibi kritik config değişikliği.
- Büyük çaplı silme / çok dosyada toplu değişiklik / Storage objesi silme.
- Görev kapsamı **dışına** çıkacak her dokunuş — önce "neden gerekli" açıklanır.
- Birden fazla makul yol varsa ve tercih belirsizse.

Kapsam dışına sessizce çıkılmaz; istenmeden refactor yapılmaz.

---

## 10. Çalışma Döngüsü & Doğrulama Disiplini

Bir sorun, hata, istek veya hedef geldiğinde — kullanıcı ayrıca söylemese bile —
şu döngü işletilir:

```
KEŞFET → PLANLA → UYGULA → DOĞRULA → YİNELE (gerekirse)
```

- **Keşfet:** İlgili dosyaları, geçmişi ve bağlamı oku. Hafızadaki (memory) geçmiş
  hata ve kararları göz önüne al. Kullanıcının kısıtlarını çıkar.
- **Planla:** Adımları ve **dokunulmayacak yerleri** belirle. Büyük/çok adımlı işlerde
  planı göster; kısa işlerde onay beklemeden ilerle (§1 "Plan önce" kuralı geçerli —
  uygulama/geliştirme görevleri önce plana eklenir).
- **Uygula:** Planı uygula, her adımı kısaca logla.
- **Doğrula:** Testler/lint/type geçiyor mu? Belirtilen kısıtlara uyuldu mu?
- **Yinele:** Kriter karşılanmadıysa neyin eksik olduğunu açıkla ve döngüyü tekrarla.

### Hedef formatı

Kullanıcı bir hedef belirttiğinde içinden şu bilgileri çıkar (belirsizse makul bir
öneri sun ve devam etmeden önce netleştir):

```
HEDEF: [ne yapılacak]
ÖLÇÜT: [nasıl doğrulanacak — test, lint, metrik, gözlem]
SINIR: [ne yapılMAyacak, hangi dosyalara dokunulmayacak]
```

### Bağımsız hakem kontrolü

Her döngünün sonunda **ayrı bir gözle** — *"yapan gözle değil, denetleyen gözle"* —
şunları kontrol et (kullanıcı istemese bile):
1. Değişiklikler hedefle tutarlı mı?
2. Beklenmedik yan etki var mı?
3. Hangi varsayım test edilmedi?
4. Kriterlerin **tamamı** mı karşılandı, yoksa yalnızca bir kısmı mı?

### Durakla ve sor

Döngüyü durdur ve onay bekle — tetikleyiciler için bkz. **§9 Güvenlik Kapıları**.

> **Not:** Memory yönetimi, skill yükleme ve push-için-onay kuralları harness/memory
> sistemi ve §1–§9'da zaten tanımlı — bu bölüm yalnızca çalışma disiplinini netleştirir,
> onları tekrarlamaz.
