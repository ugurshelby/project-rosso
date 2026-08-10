# docs/design — Rosso Tasarım Kütüphanesi

> **Efendim (2026-07-20):** *"Bu benim için en önemli klasör çünkü amacı o
> harika frontend'i oluşturabilmek."*

---

## Nereden başlanır? (her frontend işinde)

```
1. HANGİ KATMAN?  →  katmanlar/<katman>-design.md   ★ BAĞLAYICI
2. Stil gerekiyorsa →  stiller/<stil>.md
3. Token/palet/font →  rosso-kimligi/
4. İş bitince      →  rosso-frontend skill'i ile DENETLE
```

**Çelişki sırası:** kod > katmanın design.md'si > `rosso-kimligi/rosso-design-system.md`
> `stiller/` > genel skiller.
**Skill kullanılsa bile skill design.md'ye biat eder** — onu ezemez.

---

## Klasör haritası

| Klasör | Ne var | Rolü |
|---|---|---|
| **`katmanlar/`** | 5 × `design.md` | ★ **BAĞLAYICI ANAYASA** |
| `rosso-kimligi/` | design-system, renk paleti, **renk-token-mimari**, renk denetimi, tipografi | Rosso'ya özel taban |
| `stiller/` | 10 stil uygulama rehberi | Nasıl uygulanır (tam güç) |
| `teknik/` | blur, loading, touch/hover, bildirim, context menu, autosave | Uygulama teknikleri |
| `referans/` | Encore, UX yasaları, trendler, mimari | Dış referans (otorite değil) |

### Beş katman

| Katman | Kapsam | Dosya |
|---|---|---|
| **Dashboard** (çapa) | dashboard, taste, playlists, settings, `/recap` **liste**, sosyal | [`katmanlar/dashboard-design.md`](katmanlar/dashboard-design.md) |
| **Recap & Journey** | `/recap/[period]` story ekranları, `/journey` | [`katmanlar/recap-journey-design.md`](katmanlar/recap-journey-design.md) |
| **Admin** | `apps/admin` | [`katmanlar/admin-design.md`](katmanlar/admin-design.md) |
| **Landing** | `/`, pricing, blog, help, hukuki | [`katmanlar/landing-design.md`](katmanlar/landing-design.md) · **frontend amaç:** [`katmanlar/landing-page-rehberi.md`](katmanlar/landing-page-rehberi.md) |
| **Mobil** | `apps/mobile` (Expo) | [`katmanlar/mobil-design.md`](katmanlar/mobil-design.md) — 🟧 **V3 (2026-08-07)**, yeniden kurulum hedefine bağlayıcı |

⚠ **En sık karışan sınır:** `/recap` liste sayfası **Dashboard**'dur.
Katman belirsizse Dashboard varsayılır.

---

## Yeni doküman eklendiğinde (Efendim'in akışı)

> Efendim: *"Instagram'da dolaşırken karşıma güzel içerikler, UI/UX fikirleri
> çıkıyor, bunları md hâline getirip design klasörüne ekliyorum. **Ben
> söylemesem bile her gün otomatik olarak taranıp** işlenmeli."*

Jarvis her oturum başında bu klasörü tarar ve yeni/değişmiş dosyaları sindirir:

1. **OKU** — ne bu? (stil / teknik / renk / tipografi / referans)
2. **KARAR** — yeni dosya mı, mevcut dosyaya bölüm mü?
   → **Varsayılan: BÖLÜM ekle.** Yeni dosya yalnız içerik bağımsız bir konuysa.
   - Renk kombinasyonu → `rosso-kimligi/renk-paleti.md` havuz bölümü
   - Font eşleşmesi → `rosso-kimligi/tipografi.md` havuz bölümü
   - Yeni tasarım tekniği → `teknik/` altında yeni dosya
   - Yeni tasarım stili → `stiller/` altında yeni dosya (stil iskeletiyle)
3. **YENİDEN YAZ** — uygulama formatına: somut değer + CSS örneği + DO/DON'T +
   Rosso'da nasıl uygulanır. **Tam güç kuralı geçerli.**
4. **ADLANDIR** — ad içeriği anlatsın (`IMG_2847.md` ❌ → `kinetik-tipografi.md` ✓)
5. **BAĞLA** — bu README'ye + gerekirse `kural-veritabani-islemleri.md` §4 tablosuna
6. **ARŞİVLE** — ham dosya `archive/tasarim/ham-ilham/`'a (silinmez)
7. **LOGLA** — `logs/` günlük dosyasına

---

## Kalıcı kurallar

1. **★ Katman anayasası:** Her iş, ait olduğu katmanın design.md'sine uyar.
   Skill kullanılsa bile skill ona biat eder.
2. **Tam güç:** Stil dosyası stili *tam gücüyle* uygulatabilmeli. Projede bugün
   kullanılmıyor olması dosyayı kısıtlamaz. Dozu Efendim seçer.
3. **Bölüm > yeni dosya:** Ayrı dosya olmayı hak etmeyen içerik, ait olduğu
   dosyaya bölüm olarak girer.
4. **Günlük sindirim:** Bu klasör her oturum başında taranır.

Detay: `local/project rules` §4.5
