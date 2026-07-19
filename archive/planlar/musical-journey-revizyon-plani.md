# Musical Journey — Tasarım + İçerik Revizyonu Planı

> **Kaynak:** Efendim'in yıl kartı + anlatı motoru üzerine detaylı eleştirisi
> (2026-07-13 gece).
> **Durum:** ✅ UYGULANDI (2026-07-13 gece) — kart başlıkları revize edildi
> ("Bu yılın türü", "Ne kadar yeniydin", "Ne kadar dinledin", "O Yıl" başlığı
> kaldırıldı), `.bento` grid `grid-auto-flow: dense` ile olası kesilme riski
> azaltıldı (canlıda doğrulanmalı), `data/narrative-modules.json`'daki 24 metin
> gözlemci tona yeniden yazıldı. `type-check`/`lint`/test(344)/`build` temiz.
> **Hazırlayan:** Jarvis, 2026-07-13 (kod keşfi + `ui-ux-pro-max` skill ile).
> **İlgili dosyalar:** `src/components/journey/journey-view.tsx` (+ .module.css),
> `src/lib/journey/narratives.ts`, `data/narrative-modules.json`, `src/lib/journey/palette.ts`.

---

## 1. Keşif Sonucu — İki Farklı Sorun Sınıfı

Efendim'in notları **iki bağımsız kategoriye** ayrılıyor, kod keşfi bunu netleştirdi:

**A) Saf CSS/tasarım sorunları** (doğrudan uygulanabilir):
- Kart isimlendirmesi ("Keşif İştahı", "Hacim", "Kimlik" — jenerik/AI-dashboard dili)
- "O Yıl" başlığının gereksizliği (üstte zaten büyük yıl sayısı var)
- Viewport/zoom kesilme şikayeti (uygulama sırasında doğrulanacak, bkz §2.1)

**B) İçerik/ürün kararı** (kod bug'ı DEĞİL, bilinçli bir tasarım sınırı):
- "O Yıl" paragrafının "somut veri yok, soyut/şiirsel" olması

§2.1'de B maddesinin **neden** böyle olduğunu ve hangi kararın gerektiğini açıklıyorum.

## 2. Bulgular

### 2.1 "O Yıl" paragrafı — kod bug'ı değil, tasarım sınırı

`src/lib/journey/narratives.ts` içindeki yorum (satır 15-18) şunu açıkça söylüyor:

> "Anket cevapları anlatıda BİREBİR tekrarlanmaz — motor onları edebi metne çevirir.
> Ama hiçbir yerde 'bunu müziğinden okuduk' diye AÇIK bir iddiada da bulunmayız."

Ve `journey-view.tsx:239` yorum satırı: *"Anlatı — anketten üretilir, veri iddiası YOK"*.

**Gerçek mekanizma:** Paragraf, kullanıcının **kendi doldurduğu anket** cevaplarından
geliyor (o yıl kariyerin nasıldı? aşk hayatın? sosyal çevren? genel hava?) — 4 eksen
× 6 sabit preset = 24 metin (`data/narrative-modules.json`). **Dinleme verisinden
(ay bazlı tür değişimi, tekrar oranı, keşif iniş-çıkışı) hiç türetilmiyor.**

Yani Efendim'in "kullanıcı hakkında hiçbir şey bilmeyen biri konuşuyor" eleştirisi
**yarı doğru**: motor kullanıcının kendi seçtiği kategoriyi biliyor (bilgisi var),
ama bunu hâlâ çok soyut/şiirsel bir dille ifade ediyor (üslup sorunu) — üstelik
dinleme verisiyle hiç harmanlamıyor (zenginlik eksikliği).

✅ **Karar:** Anket kaynağı korunur, yalnızca **üslup** sadeleştirilir — daha
kısa, daha az iddialı, "gözlemci" ton (Efendim'in örneği: *"Bazı geceler tek
şarkı tekrar tekrar çaldı. Bazı haftalar hiç aynı şarkıyı iki kez dinlemedin."*
tarzı). Bu, backend/RPC'ye hiç dokunmayan, yalnızca `data/narrative-modules.json`
içeriğini yeniden yazan düşük riskli bir iş.

### 2.2 Kart başlıkları — düşük risk, dağınık ama az sayıda

`journey-view.tsx` içinde JSX'e gömülü sabit string'ler (satır 163, 185, 201, 211,
222, 242, 256, 283) — merkezi bir `LABELS` objesi yok ama toplam 8 string, tek
dosyada. Efendim'in önerdiği revizyonlar (§Kart İsimlendirmeleri) doğrudan
uygulanabilir, düşük risk.

### 2.3 Viewport/zoom kesilme şikayeti

Kod incelemesi **sabit viewport height bulamadı** — `.yearBlock` content-driven
büyüyor, sayfa `overflow-x:hidden` dışında kısıtlama yok, doğal document scroll
kullanılıyor. Şikayet muhtemelen ya (a) eski bir sürüme ait, ya (b) belirli bir
ekran/zoom kombinasyonunda (Efendim'in ekran görüntüsündeki spesifik durum)
`.bento` grid'in içerik taşması gibi dar bir kenar durumu. **Kod öncesi canlı
doğrulama gerekiyor** (project rules §1.5 "ölçmeden karar verme") — uygulama
adımlarında ilk iş bu olacak.

### 2.4 Yıl bazlı renk teması + timeline + mozaik + badge — DOKUNULMAYACAK

Efendim'in kendisi bunları "gerçekten güzel çalışıyor" diye işaretledi. Kapsam
dışı bırakılıyor — mevcut `palette.ts` (`getJourneyYearColors`, evre bazlı
5-durak interpolasyon), `.rail` timeline, `.mosaic` grid'e dokunulmayacak.

## 3. Uygulama Adımları

### FAZ A — Düşük risk, hemen uygulanabilir (bu planda onay sonrası direkt yapılır)

- [ ] Viewport/zoom kesilme şikayetini canlı ortamda doğrula (%100 zoom, gerçek
      recap verisiyle) — gerçekse kök nedeni bul (muhtemelen `.bento` cell içerik
      taşması ya da belirli bir ekran genişliği kenar durumu), düzelt.
- [ ] Kart başlıklarını revize et (Efendim'in önerdiği yönde, nihai metin
      uygulama sırasında birlikte netleşir):
      - "Keşif İştahı" → daha az açıklayıcı/daha insan tonlu bir başlık
      - "Hacim" → daha az mühendislik dili
      - "Kimlik" → içerikle orantılı (basit tür dağılımı için daha mütevazı başlık)
      - "O Yıl" başlığı kaldırılır ya da paragraf direkt, başlıksız gelir
- [ ] `docs/reference/recap-journey-backend-mimarisi.md` ya da ilgili otorite dokümanı varsa
      yeni başlıkları kanonikleştir.

### FAZ B — Paragraf üslubu (✅ karar: Yol B)

`data/narrative-modules.json` içindeki 24 metnin tamamı yeniden yazılır — daha
kısa, daha az "şiirsel/terapi dili", daha "gözlemci" ton. Düşük risk, yalnızca
içerik (JSON) değişikliği — kod dokunmaz, `narratives.ts`'in `blend()`/`pick()`
mantığı aynen korunur (yalnızca modül metinleri değişir).

### FAZ C — Doğrulama

- [ ] `npm run type-check` / `lint` / `test`
- [ ] Gerçek kullanıcı verisiyle (Efendim'in kendi journey'i) canlı görsel kontrol
