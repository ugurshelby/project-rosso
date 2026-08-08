# Denetim Düzeltme Planı — Web + Mobil (2026-08-08)

> **Kaynak:** `../rosso-audit/2026-08-08-birlesik-rapor.md`
> **Durum:** ✅ **D1 ve D2 TAMAMLANDI** (2026-08-08 gece oturumu).
> Kalan iki madde bilinçli olarak **uygulanmadı** — gerekçeleri §D3'te.
>
> **Doğrulama:** web type-check + **513/513** test + build · mobil type-check +
> **148/148** · canlı/yerel geometri ölçümü **10 rotada 0 ihlal**.

---

## ✅ FAZ D1 — TAMAMLANDI

### D1.1 ✅ `/social` sekme şeridi taşması — ÇÖZÜLDÜ

**Önce:** `Sohbetler` düğmesi `x=326 + w=141 = 467px` · viewport 375px →
**%65'i ekran dışında.** Mobil kullanıcı sohbetlerine ulaşamıyordu.

**Kök neden:** `social.module.css:61` → `.tabs { display: inline-flex }`
sabit genişlik veriyordu; `max-width` ve sarma yoktu.

**Çözüm:** mobil `TabBar`'dan alındı — şerit `display: flex; width: 100%`,
segmentler `flex: 1` + `min-width: 0`, etiket `text-overflow: ellipsis`.
640px üstünde eski `inline-flex` davranışına döner (geniş ekranda şerit
içeriği kadar kalsın). İkon ve rozet `flex: 0 0 auto` — küçülmezler.

**ÖLÇÜM (yerel, 6 genişlik):**

| Genişlik | Sohbetler kutusu | Taşan | docOverflow | Yükseklik |
|---|---|:-:|:-:|:-:|
| 320px | x204 w80 | 0 | 0 | 44 |
| 375px | x241 w98 → **339px** | 0 | 0 | 44 |
| 430px | x277 w117 | 0 | 0 | 44 |
| 768-1440px | x562-622 | 0 | 0 | 44 |

Bonus: `min-height` 40 → **44px** (dokunma hedefi).

### D1.2 ✅ Auth kabuğunda `<main>` — EKLENDİ

`auth-shell.tsx:94` → `<div className={styles.rightPanel}>` **`<main>`** oldu.
Ölçüm: `/login`, `/register`, `/forgot-password` — üçünde de `<main>` var.

### D1.3 ✅ `<span aria-label>` → `role="img"` — 12 YER

Plan 10 yer diyordu; **ölçüm 12 buldu.** İlk `grep`'im tek satırlık desene
bakıyordu, iki yer çok satırlı yazılmıştı:

- `playlist-card.tsx:48` — `platformMicro`, **/playlists'te 113 adet**
- `message-tabs.tsx:315` — `affinityChip` (uyum yüzdesi)

⚠ **Ders:** JSX taramasında `grep '<span[^>]*aria-label'` çok satırlı
öznitelikleri **kaçırır**. Çok satırlı tarama (Python + `re.S`) yazıldı;
sonuç: kod tabanında **0 eksik**.

**ÖLÇÜM (10 rota, canlı yapı):** `role="img"` eksik **116 → 0**.

### D1.4 ✅ Çerez onayı — kontrast + başlık + palet

Üç sorun tek hamlede kapandı:

| Sorun | Önce | Sonra |
|---|---|---|
| Kontrast | `#634647`/`#ddad81` = **4.15** | `--color-accent-fg`/`--color-accent` = **13.46** |
| Başlık sırası | `<h5>` (sıra kırığı) | `<p>` + görsel stil |
| Palet | kahve-bej (Deep Violet dışı) | marketing token'ları |

Ayrıca iki düğmeye `min-h-11` (44px).

### D1.5 ✅ Dokunma hedefleri — 7 BİLEŞEN

Plan yalnız `dot` (7×7) diyordu. **Canlı ölçüm 6 bileşen daha buldu:**

| Bileşen | Görsel | Nerede | Adet |
|---|---|---|---|
| `dot` | 7×7 | profil carousel | 2 |
| `hideBtn` | 32×32 | /profile listesi | 10 |
| `navBtn` | 36×36 | carousel okları | 2 |
| `editPhotos` | 40×40 | profil fotoğrafı | 1 |
| `topAction` | 40×40 | **üst şerit — her sayfada** | 2 |
| `iconBtn` | 40×40 | /gecmis | 5 |
| `pastJobDeleteBtn` | 28×28 | /data — **SİLME** | 3 |
| `changeLink` | 40×15 | profil | 1 |

**Yöntem:** görsel boyut **değişmedi** — görünmez `::after` (44×44) ile
dokunma alanı genişletildi. `transform` kullanılmadı: `dot`, `navBtn` ve
hover durumları onu zaten kullanıyor.

`changeLink` metin bağlantısı olduğu için `min-height: 32px` verildi
(44px kuralı metin içi bağlantılara birebir uygulanmaz).

**ÖLÇÜM:** ikon dokunma ihlali **20 → 0** (10 rota).

---

## ✅ FAZ D2 — TAMAMLANDI

### D2.1 ✅ Dashboard ölçümü — İLK KEZ YAPILDI

⚠ Plan "test kimliği yok" diyordu — **yanlıştı.** `.env.local:41-42`'de
`ROSSO_EMAIL`/`ROSSO_PASSWORD` zaten vardı; `TEST_USER`/`E2E_*` aradığım
için bulamamıştım. **Ders: bir şeyin yokluğunu ilan etmeden önce birkaç
ad varyantı dene.**

**10 dashboard rotası ölçüldü** (390px, 4x CPU + Slow 4G):

| Rota | LCP | Rota | LCP |
|---|---:|---|---:|
| /settings | 3.260 ms | /taste | 4.076 ms |
| /social | 3.372 ms | /data | 4.656 ms |
| /dashboard | 3.476 ms | /recap | 5.012 ms |
| /playlists | 5.588 ms | /gecmis | 6.932 ms |
| /profile | 7.156 ms | /journey | 7.260 ms |

🔴 **10 rotanın 10'u da 2.500 ms eşiğini aşıyor.** Bu ölçüm daha önce hiç
yapılmamıştı → yeni açık madde (§D3.3).

Bu tur ayrıca D1.3 ve D1.5'in gerçek kapsamını ortaya çıkardı (kod taraması
12 yerine 2, dokunma 1 yerine 7 bileşen göstermişti).

### D2.2 ✅ Mobil kontrast — İLK KEZ HESAPLANDI

`apps/mobile/src/theme/tokens.ts` tüm çiftleri WCAG'a karşı ölçüldü.

**Metin × zemin (18 çift): hepsi ≥ 4.5** ✅

🔴 **Bir ihlal:** `accentFg` (#FFFFFF) / `accent` (#7C5CFF) = **4.35** —
mor birincil düğmedeki her etiketi etkiliyordu.

**Çözüm:** web zaten çözmüş — `globals.css` → `--on-accent: #0A0910`.
Mobil sapmıştı, web'e hizalandı → **4.56** ✅

Yan etki kontrol edildi: `tab-bar` aktif rozeti `accentFg`'yi *zemin* olarak
kullanıyor → o çift de **4.35 → 4.56** çıktı (iyileşme).

Sınır kontrastları düşük (`border`/`bg` = 1.35) ama bunlar dekoratif
ayırıcı; WCAG 3.0 eşiği yalnız **işlevsel** bileşen sınırları için geçerli.

### D2.3 ✅ `PAGE_HUNG` — TEKRAR ETMEDİ

**5 tur ölçüm: 0/5 hung.** Yani `PAGE_HUNG` **kalıcı kırık değil** —
Lighthouse'un kendi yükü altında oluşan kararsızlık.

Masaüstü LCP soğuk önbellekte tutarlı: **1.100-1.400 ms** ✅

Ama **gerçek telefon bulgusu KESİNLEŞTİ** (3 tur, medyan):

| Sayfa | LCP medyan | Turlar |
|---|---:|---|
| **landing /** | **6.508 ms** | 6.268 · 6.508 · 6.820 |
| pricing (kontrol) | 2.232 ms | 2.048 · 2.232 · 2.244 |

Kontrol grubu eşiği geçiyor, landing **2,9 katı**. Tekrarlanabilir.

---

## ⏸ FAZ D3 — UYGULANMADI (gerekçeli)

### D3.1 ⏸ Landing düzen maliyeti → `marketing-sinematik-yuzey-plani.md` M2/M3

**Neden bu oturumda değil:** `showcase-mockups` (2.918 satır CSS, 117 hex,
727 sabit px) ve `RecapJourneyScroll` yeniden yazılacak bileşenler. Marketing
planının M2/M3 fazı bu işi zaten kapsıyor; gece oturumunda 3.000 satırlık
bir bileşeni yeniden yazmak **"açık, kırık, hata istemiyorum"** talimatıyla
çelişir.

✅ **Kabul kriterleri M2/M3'e TAŞINDI** (2026-08-08) —
[`marketing-sinematik-yuzey-plani.md`](marketing-sinematik-yuzey-plani.md)
§M2 (marquee → `transform`, LCP < 2.500 ms) ve §M3 (`content-visibility`,
DOM derinliği). Ölçüm sayıları oraya işlendi.

⚠ Burada **tekrar listelenmiyor** — belge yaşam döngüsü: bir madde tek yerde
yaşar. Bu bölüm yalnız *neden orada* olduğunu açıklar.

### D3.2 ⏸ CSP `script-src 'unsafe-inline'` — RİSKLİ, DOKUNULMADI

**Araştırdım ve bilinçli bir karar buldum.** `next.config.ts:11-14`:

> *"Nonce-tabanlı CSP denendi (2026-07-08) ama Next.js 16'nın kendi
> hydration inline-script'lerine nonce uygulanamadı → tüm client
> component'ler (Motion/hero animasyonları) donuyordu."*

**Yeni ölçümüm:** Next **16.2.9**'da nonce altyapısı **var** —
`get-script-nonce-from-header.js` CSP başlığından nonce okuyup hydration
akışına (`App`, `getFlightStream`) geçiriyor. Yani durum Temmuz'dan farklı
olabilir.

**Ama uygulamadım.** Gerekçe: nonce istek başına üretilmeli, yani statik
`next.config.ts` başlığı kaldırılıp middleware'e taşınmalı — **her isteğin
güvenlik başlığını değiştiren mimari değişiklik**. Temmuz'da aynı deneme
tüm client bileşenleri dondurmuş. Yanlış giderse production'da beyaz ekran.

→ **Efendim'in kararı.** Ayrı bir faz olarak, tam doğrulamayla yapılmalı.

`img-src https:` daraltmayı da değerlendirdim: Spotify CDN alan adları
değişken (`image-cdn-fa`, `image-cdn-ak`, …), daraltmak kapakları kırma
riski taşıyor. Dokunulmadı.

### D3.3 🔴 YENİ — Dashboard LCP: 10 rotanın 10'u eşik üstü

D2.1'de **ilk kez** ölçüldü. En kötüler `/journey` 7.260 ms · `/profile`
7.156 ms · `/gecmis` 6.932 ms.

Bu ayrı bir performans fazı gerektiriyor (paket mimarisi, sayfalama,
görsel yükleme sırası). Kapsam bu planın dışında — ana plana taşındı.

---

## Bu oturumda ayrıca yapılan

### Görsel çıktılar repo dışına alındı

`shots/` **772 MB** tutuyordu; `gecmis-1920.png` tek başına **52 MB**
(GitHub sınırı 50). Git geçmişi kalıcı olduğu için commit **yeniden kuruldu**
(`4365045` → `0a3d90c`).

- Görüntüler → `../rosso-audit-shots/<TARIH>/` (repo dışı)
- `.auth-state.json` (canlı Supabase token'ı) → repo dışı
- `.gitignore`: `**/.auth-state.json` · `../rosso-audit/**/shots/` ·
  `../rosso-audit/**/*.png` · `../rosso-audit/**/*run*.log`
- Betikteki **sabit tarih kaldırıldı** — her tur kendi klasörünü açar
  (İstanbul günü)
- Raporlardaki 33 görüntü yolu güncellendi

⚠ **`git push --force` ENGELLENDİ** (geçmiş yeniden yazma). Uzakta hâlâ
ağır `4365045` duruyor. **Efendim'in onayı gerekiyor.**
Yedek dal: `yedek-shots-oncesi-4365045`.

### Ölçülen ama dokunulmayan

**Lint: 170 sorun / 102 hata** — `git stash` ile kanıtlandı: **değişikliklerimden
ÖNCE de birebir aynı.** 97'si tek desen: *"Cannot access refs during render"*.
Benim eklediğim **0**. Kapsam dışı, ayrı bir iş olarak durmalı.
