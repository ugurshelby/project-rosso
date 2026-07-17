# `docs/design/` Envanteri & Katman Analizi

> **Amaç:** `rosso-frontend` skill'ini dört UI katmanına (Marketing / Dashboard /
> Recap&Journey / Admin) bölmeden önce, `docs/design/` altındaki her dosyanın
> güncelliğini, çelişkilerini ve ait olduğu katmanı netleştirmek.
> **Kapsam:** Salt-okuma envanter. Hiçbir dosya değiştirilmedi/taşınmadı.
> **Tarama tarihi:** 2026-07-17 · **Toplam:** 42 öğe (40 `.md` + 2 `.png`)

---

## 0. Yöntem & doğrulama

- Dosya listesi + `LastWriteTime` PowerShell ile alındı.
- Kopya şüpheleri **`Get-FileHash` ile bit-bazında** doğrulandı (6 çift = birebir aynı).
- Kanonik değerler **kod tabanıyla** karşılaştırıldı:
  - `src/app/globals.css` → `--color-accent: #F59E0B` (amber) **kanonik** ✓
  - `apps/admin/src/app/admin-theme.css` → `--admin-accent: #56b6c2` (ops-teal) ✓ (admin **ayrı servis olarak gerçekten var**)
  - `src/app/layout.tsx` → `--font-fraunces` (Fraunces) yüklü ✓
  - Route grupları: `src/app/(marketing)`, `(dashboard)`, `(auth)`, `onboarding` ✓
- "Katman" ataması `rosso-design-system.md §1.5` tanımına göre yapıldı. Recap
  **sayfası** Dashboard'a aittir; yalnız `recap/*` içindeki anlatı ekranları +
  `journey/*` = Recap&Journey katmanı.

**Katman kısaltmaları:** M=Marketing · D=Dashboard · RJ=Recap&Journey · A=Admin ·
O=Ortak (tüm katman) · ?=Belirsiz (Efendim'e sorulacak)

---

## 1. Dosya-dosya envanter

### Kök dosyalar

| Dosya | Değişiklik | design-system'de anılıyor? | Kopya/deprecated? | Çelişki? | Katman | Kod izi |
|---|---|---|---|---|---|---|
| `README.md` | 2026-07-17 | — (haritanın kendisi) | Hayır — güncel indeks | Yok | O | Doküman |
| `rosso-design-system.md` | 2026-07-17 | **Kanonik kaynak** | Hayır — otorite | Yok (kaynağın kendisi) | O (dört katmanı tanımlar) | Kod ile senkron ✓ |
| `universal-design-principles.md` | 2026-07-14 | Dolaylı (evrensel taban) | Hayır | Yok — stil dikte etmez | O | Doküman |
| `ux-laws-reference.md` | 2026-07-16 | Dolaylı | Hayır | Yok | O | Doküman |
| `premium-design-philosophy.md` | 2026-07-14 | Hayır | Hayır | Hafif — "aşırı boşluk" eğilimi; design-system iki yoğunluk moduyla dengeliyor | M (eğilim) / O | Doküman |
| `tasarim-skilleri-rehberi.md` | 2026-07-14 | Hayır | **Şüpheli** — arşivlenen skiller + başka projeler (Apex, FinPilot, Obsession) hakkında | Dolaylı — artık `.claude/skills`'te olmayan skilleri anlatıyor | ? (meta, Rosso katmanı değil) | Doküman |

### `tokens/`

| Dosya | Değişiklik | Anılıyor? | Kopya? | Çelişki? | Katman | Kod izi |
|---|---|---|---|---|---|---|
| `colour-palettes.md` | 2026-07-10 | **Evet** (token otoritesi) | Hayır — "tek otorite, kod ile senkron" | Yok (`#FFBF00` = *Country genre gradyanı* ucu, global accent değil) | O (palet otoritesi) | `genre-palettes.ts`, `palette-provider.tsx` ✓ |

### `colours/` · `references/` (60-30-10 çifti)

| Dosya | Değişiklik | Anılıyor? | Kopya? | Çelişki? | Katman | Kod izi |
|---|---|---|---|---|---|---|
| `colours/60-30-10-renk-kurali.md` | 2026-07-14 | Dolaylı | **KOPYA** = `references/60-30-10` (hash aynı) | Yok (Apex örneği = ilham, başka proje) | O | Doküman |
| `references/60-30-10-renk-kurali.md` | 2026-07-14 | **Evet** (design-system §2.1 buna link verir → kanonik konum) | Kopyanın "resmi" tarafı | Yok | O | Doküman |
| `colours/best-colour-combos.md` | 2026-07-17 | Hayır | Hayır — güncel | Yok — palet ilhamı | O | Doküman |

### `typography/`

| Dosya | Değişiklik | Anılıyor? | Kopya? | Çelişki? | Katman | Kod izi |
|---|---|---|---|---|---|---|
| `cinematic-fonts-reference.md` | 2026-07-14 | Evet (`typography/`) | Hayır | Yok — display/anlatı font ilhamı | RJ / M (anlatı+display) | Doküman |
| `best-font-pairings.md` | 2026-07-16 | Evet (`typography/`) | Hayır | Hafif — Rosso font **rolleri sabit** (Archivo/Hanken/Geist/Fraunces); serbest eşleşmeler yalnız keşif amaçlı, dashboard'a uygulanmamalı | O (ilham) | Doküman |

### `trends/`

| Dosya | Değişiklik | Anılıyor? | Kopya? | Çelişki? | Katman | Kod izi |
|---|---|---|---|---|---|---|
| `2026-design-trends-ui-uyarlama.md` | 2026-07-16 | Hayır | Hayır | Yok ama **"commit etme"** notlu (README §3) — sadece ilham | ? (ilham, otorite değil) | Doküman |

### `design-techniques/`

| Dosya | Değişiklik | Anılıyor? | Kopya? | Çelişki? | Katman | Kod izi |
|---|---|---|---|---|---|---|
| `loading-states-process-feedback.md` | 2026-07-14 | Evet (§8.2 bağlamı) | Hayır | Yok | O (özellikle D + ZIP bekleme) | Skeleton shimmer + `loading.tsx` kodda ✓ |
| `progressive-blur-card-design.md` | 2026-07-14 | **Evet** (§8.1c kaynak) | Hayır | Hafif — "GSAP" anıyor; Rosso Framer Motion kullanır (teknik framework-agnostik) | RJ + D (görsel-üstü kart) | Progressive blur kodda ✓ |

### `foundations/` (Rosso giriş noktaları)

| Dosya | Değişiklik | Anılıyor? | Kopya? | Çelişki? | Katman | Kod izi |
|---|---|---|---|---|---|---|
| `web.md` | 2026-07-14 | **Evet** (§giriş tablosu) | Hayır | Yok | O (web) | Doküman |
| `mobile.md` | 2026-07-14 | **Evet** | Hayır | Yok (mobil app ayrı plan — karar-8) | O (mobil) | Doküman |
| `mobile-principles.md` | 2026-06-27 | Dolaylı | **KOPYA** = `design.md/Universal Mobile…` | Yok | O (mobil) | Doküman |
| `master-architecture.md` | 2026-06-27 | Dolaylı | **KOPYA** = `design.md/Master…` | Yok (Radix+Tailwind ownership) | O (mimari) | Doküman |

### `systems/` (jenerik UX)

| Dosya | Değişiklik | Anılıyor? | Kopya? | Çelişki? | Katman | Kod izi |
|---|---|---|---|---|---|---|
| `web-design.md` | 2026-07-14 | Dolaylı | **KOPYA** = `design.md/web-design` | Yok | O | Doküman |
| `mobile-design.md` | 2026-07-14 | Dolaylı | **KOPYA** = `design.md/mobile-design` | Yok | O | Doküman |
| `design-system-kurulum-rehberi.md` | 2026-07-14 | Dolaylı | **KOPYA** = `design.md/kurulum` | Yok | O / meta | Doküman |

### `design.md/` — **tüm klasör kopya**

> design-system.md satır 19 + README "AYNI" tablosu bunu açıkça KOPYA ilan ediyor.
> `systems/` + `foundations/` mimari dosyalarının eski-adlı ikinci nüshası. Özgün içerik yok.

| Dosya | Değişiklik | Kopya kaynağı |
|---|---|---|
| `web-design.md` | 2026-06-27 | = `systems/web-design.md` |
| `mobile-design.md` | 2026-06-27 | = `systems/mobile-design.md` |
| `design-system-kurulum-rehberi.md` | 2026-06-27 | = `systems/design-system-kurulum-rehberi.md` |
| `Universal Mobile UI_UX … Foundation for \`design.md\`.md` | 2026-06-27 | = `foundations/mobile-principles.md` |
| `Master Design System Architecture (design.md)_ ….md` | 2026-06-27 | = `foundations/master-architecture.md` |

**Katman:** O (hepsi kopya) · **Kod izi:** yok · **Not:** temizlik adayı (Adım 1'de dokunulmadı).

### `styles/` (10 stil + README) — **ilham, otorite değil**

> `styles/README.md` + design-system: "Stil ilhamı buradan; ürün kuralları →
> rosso-design-system.md". Katı uygulanırsa bazıları Rosso ile **çelişir**.

| Dosya | Değişiklik | Rosso ile ilişki | Katman |
|---|---|---|---|
| `Dark Mode First …` | 2026-06-27 | ✓ Uyumlu (dark-first) | O / D |
| `Glassmorphism …` | 2026-06-27 | ✓ Uyumlu (Liquid Glass) | O / D |
| `Bento Grid …` | 2026-06-27 | ✓ Uyumlu (asimetrik Bento) | D |
| `Card-Based …` | 2026-06-27 | ✓ Uyumlu (kart anatomisi) | D |
| `Editorial …` | 2026-06-27 | ✓ Uyumlu (anlatı tipografisi) | RJ |
| `Minimalism …` | 2026-07-10 | ~ Kısmi — Index yoğunluk moduyla dengelenmeli | O |
| `Swiss …` | 2026-06-27 | ~ Kısmi — grid iyi, ama katı uygulanırsa soğuk | O |
| `Brutalist …` | 2026-06-27 | ✗ **Çelişir** — ham kontrast, zero-radius eğilimi | ? (ilham) |
| `Neo-Brutalism …` | 2026-06-27 | ✗ **Çelişir** — kalın outline, hard shadow (Rosso: radius-md + yumuşak gölge) | ? (ilham) |
| `Neumorphism …` | 2026-06-27 | ✗ **Çelişir** — çift gölge/soft-UI, düşük kontrast (a11y riski) | ? (ilham) |
| `README.md` | 2026-07-16 | İndeks — güncel | O |

**Kod izi:** yok (hiçbir stil imzası `src`'de bulunmadı — önceki skill taramasıyla tutarlı).

### `references/` (dış ürün / ekran)

| Dosya | Değişiklik | Anılıyor? | Kopya? | Çelişki? | Katman | Kod izi |
|---|---|---|---|---|---|---|
| `ui-referans-ekran-spec.md` | 2026-07-10 | Dolaylı | Hayır | Yok — "ilham, kopya değil" (stats.fm/makromusic/Spotify) | O / referans | Doküman |
| `spotify-encore-design-system.md` | 2026-07-01 | Dolaylı | Hayır | Yok — Spotify Encore token arşivi (yalnız entegrasyon yüzeyi) | O / referans | §2.3 Source Colors ile ilişkili |
| `figma-spotify-kit/album-ekrani.png` | 2026-07-10 | Hayır | Hayır | — | referans | Görsel |
| `figma-spotify-kit/playlist-ekrani.png` | 2026-07-10 | Hayır | Hayır | — | referans | Görsel |

### `research/`

| Dosya | Değişiklik | Anılıyor? | Kopya? | Çelişki? | Katman | Kod izi |
|---|---|---|---|---|---|---|
| `tasarim-ilkeleri-research.md` | 2026-07-10 | Hayır | Hayır | ✗ **ÇELİŞİR ama "otorite değil" işaretli** — birincil accent'i **Garnet #733635** + Amber'i sadece uyarı diyor; **Instrument Serif** öneriyor. Kanonik: accent **amber #F59E0B**, serif **Fraunces** (Instrument Serif 2026-07-17'de terk edildi). | ? (arka plan, otorite değil) | Doküman |

---

## 2. Genel özet

**Sayılar (42 öğe):**
- **Kanonik/güncel otorite:** 2 (`rosso-design-system.md`, `tokens/colour-palettes.md`) + haritalar (`README.md`, `styles/README.md`)
- **Güncel destek dokümanı (çelişkisiz):** ~14 (foundations girişleri, systems, techniques, 60-30-10, typography, colours, ux-laws, universal, references ekran/encore)
- **Birebir kopya (silinebilir aday):** **11 dosya** → tüm `design.md/` (5) + `colours/60-30-10` (1) + `foundations/mobile-principles`&`master-architecture` (2) + `systems/*` (3). *Not: her çiftin bir tarafı kanonik, diğeri fazlalık.*
- **Şüpheli / otorite-değil / çelişen:** 5 → `research/tasarim-ilkeleri-research.md` (garnet+Instrument Serif, açıkça otorite değil), `styles/` içinden brutalist+neo-brutalism+neumorphism (çelişki, ilham-only), `tasarim-skilleri-rehberi.md` (arşivlenen skiller + başka projeler)
- **Görsel (png):** 2

**Katman dağılımı (kritik bulgu):**

| Katman | Dosya sayısı | Not |
|---|---|---|
| **Ortak (O)** | ~26 | Dokümanların **ezici çoğunluğu** katman-üstü/temel |
| **Dashboard (D)** | ~7 (çoğu O ile örtüşük) | colour-palettes, bento, card, loading, techniques |
| **Recap&Journey (RJ)** | ~4 | editorial style, cinematic fonts, progressive-blur, page reveal |
| **Marketing (M)** | ~2 (eğilim) | premium-design-philosophy, display/leadEmphasis |
| **Admin (A)** | **0** | ⚠ **Hiçbir docs/design dosyası admin'e ait değil** — admin kimliği yalnız `§1.5` + kod (`apps/admin/admin-theme.css`)'te yaşıyor |
| **Belirsiz (?)** | ~5 | trends, research, tasarim-skilleri-rehberi, brutalist stiller |

**En önemli üç sonuç:**
1. **`docs/design/` katmana göre örgütlenmemiş.** Dört-katman ayrışması neredeyse tamamen `rosso-design-system.md §1.5` + kod route-gruplarında yaşıyor. Yani Adım 2'deki bölme işi **esas olarak design-system.md'nin kendisini** katmanlara dağıtacak; alt klasörler destek referansı olarak kalacak.
2. **Admin'in yazılı tasarım otoritesi yok.** `admin.md` sıfırdan yazılacak; tek kaynak `§1.5 admin satırı` + `apps/admin/src/app/admin-theme.css` (ops-teal #56b6c2, mavi-tonlu charcoal, gerçek semantik renkler; amber/Fraunces/ritüel YOK).
3. **Tek gerçek içerik-çelişkisi** `research/…` dosyasında (garnet accent + Instrument Serif) ve zaten "otorite değil" damgalı. Kalan "çelişkiler" `styles/`'in ilham-only doğasından; kanonik kural her zaman design-system.md.

**Belirsiz kalıp Efendim'e sorulacaklar (§4).**

---

## 3. EK — Adım 2 için bölüm→katman eşleme TASLAĞI (yalnız plan; uygulanmadı)

> Kaynak: `rosso-design-system.md` (760 satır). Hedef: `.claude/skills/rosso-frontend/references/`
> altında `shared-foundations.md · marketing.md · dashboard.md · recap-journey.md · admin.md`.
> Bu tablo **taslaktır** — Efendim onaylamadan bölme yapılmayacak.

| design-system.md bölümü | Hedef dosya | Gerekçe |
|---|---|---|
| §0 Çelişki çözümü & öncelik | `SKILL.md` (router) + `shared` | Otorite sırası her katmanda geçerli |
| §1 Vibe & Konsept | `shared-foundations` | Marka kimliği tabanı |
| §1.5 Dört UI Katmanı | **`SKILL.md`** (yönlendirici tablo) + her katman dosyasının başına özeti | "Hangi katmandasın?" kararının kalbi |
| §2 Renk & Tokens (2.1 60-30-10, 2.2 Canonical tokens, 2.4 Glow) | `shared-foundations` | Token mimarisi + 60-30-10 tüm katmanlarda |
| §2 accent uygulaması | `marketing`+`dashboard` (amber), `admin` (ops-teal), `recap-journey` (dashboard paleti) | Accent kimliği katmana göre değişir |
| §2.3 Platform Source Colors | `dashboard` (+shared) | Kaynak rozeti çoğunlukla dashboard veri yüzeyi |
| §3 Tipografi (roller + tip ölçeği) | `shared-foundations` | Archivo/Hanken/Geist rolleri ortak |
| §3 Fraunces satırı | `recap-journey` (+ `marketing` tek imza kelime) | Anlatı serifi yalnız bu katmanlar |
| §4.1 8pt grid | `shared-foundations` | Her katman |
| §4.2 Asimetrik Bento, §4.3 İki yoğunluk modu | `dashboard` (+ `marketing` hero) | Bento/density çapası dashboard |
| §5 Yüzeyler & Liquid Glass, §5.2 Frame/Separator | `shared-foundations` | Glass + çerçeve tüm üründe |
| §5.1 Glassmorphism Navbar | `dashboard` | Ürün navbar'ı |
| §6.0 Uppercase yasağı | `shared-foundations` | Global kural |
| §6.1 Buton hiyerarşisi, §6.4 Source attribution | `shared-foundations` (+`dashboard`) | Buton dili ortak |
| §6.2 Formlar, §6.3/6.3b/6.3c/6.3d (müzik bileşenleri, tab selector, profile sphere, entity link) | `dashboard` | Ürün-özel bileşenler |
| §7 Erişilebilirlik | `shared-foundations` | Pazarlıksız, tüm katman |
| §8.1 Spring, §8.1b Navigation, §8.2 Skeleton, §8.4 Perpetual | `shared-foundations` (+`dashboard`) | Motion tabanı ortak |
| §8.1c Progressive Blur | `recap-journey` (+`dashboard` görsel kart) | Görsel-üstü anlatı |
| §8.3 Sayfa Reveal | `recap-journey` (+shared temel) | Anlatı reveal'i imza |
| §9 Agentic UX | `dashboard` | AI pattern'leri ürün içi |
| §10 Forgiving UI & State | `shared-foundations` | Global state disiplini |
| §11 Frontend mimarisi & kodlama | `shared-foundations` | Kod standardı ortak |
| Hızlı Kontrol Listesi (PR öncesi) | `SKILL.md` + `shared` | Her PR'da |
| **YENİ — admin** | **`admin.md`** | Kaynak: §1.5 admin + `apps/admin/admin-theme.css`. **760 satırda yok → yeni yazım.** Yalnız işlevsel: hız, okunabilirlik, ops-teal; amber/Fraunces/ritüel YOK |

**Destek klasörlerinin rolü (bölünmeyecek, referans link kalacak):**
`shared` → foundations/, systems/, references/60-30-10, tokens/, universal, ux-laws, a11y ·
`dashboard` → tokens/colour-palettes, styles/bento+card, design-techniques/loading ·
`recap-journey` → styles/editorial, typography/cinematic-fonts, design-techniques/progressive-blur ·
`marketing` → premium-design-philosophy, styles/editorial ·
`admin` → (docs yok) yalnız kod `admin-theme.css`.

---

## 4. Efendim'e sorular (belirsizler — tahmin yürütülmedi)

1. **`design.md/` + diğer 10 kopya:** Envanter bunları "birebir kopya" olarak
   doğruladı. Bölme işiyle birlikte bu fazlalıkları **temizleyeyim mi**, yoksa
   dokunmadan bırakayım mı? (Ayrı karar; Adım 2 kapsamında değil.)
2. **`research/tasarim-ilkeleri-research.md`:** Kanonikle çelişiyor (garnet+Instrument
   Serif) ama "otorite değil" damgalı. Kalsın mı, yoksa "SUPERSEDED" notu ekleyeyim mi?
3. **`tasarim-skilleri-rehberi.md`:** Artık arşivlenen skilleri + başka projeleri
   (Apex, FinPilot…) anlatıyor. Rosso `docs/design/`'ında kalması doğru mu, yoksa
   arşive mi taşınmalı?
4. **`styles/` çelişen üçlü** (brutalist / neo-brutalism / neumorphism): Rosso'ya
   uymuyor. "İlham arşivi" olarak kalsın mı, yoksa Rosso-uyumlu olanları (dark/glass/
   bento/card/editorial) ayrı mı işaretleyeyim?
5. **`admin.md` kaynağı:** Admin'in yazılı tasarım dokümanı yok. `admin.md`'yi
   `§1.5` + `apps/admin/admin-theme.css`'ten türetmemi onaylıyor musunuz, yoksa
   admin kapsamı bu skill dışı mı kalsın?
