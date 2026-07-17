# Recap (Story Deck) — Tasarım Revizyonu Planı

> **Kaynak:** Efendim'in 5 kartlık recap ekranı üzerine detaylı tasarım eleştirisi
> (2026-07-13 gece).
> **Durum:** ✅ UYGULANDI (2026-07-13 gece) — kart-tipine sabit renk ailesi
> (`genre-geometry-field.tsx`), ambient desktop arka plan + yan oklar + paylaş/
> kapat yer tutucu (`story-deck.tsx`/`.module.css`), avatar `object-position` +
> padding, genre kartı tipografi hiyerarşisi. `type-check`/`lint`/test(344)/`build`
> temiz. Not: "5 farklı hikaye" hissinin gerçekten oluştuğu Efendim'in kendi
> gözlemiyle doğrulanacak — canlıda kontrol edilecek.
> **Hazırlayan:** Jarvis, 2026-07-13 (kod keşfi + `ui-ux-pro-max` skill ile).
> **İlgili dosyalar:** `src/components/story-deck/` (story-deck.tsx, cards/*, genre-geometry-field.tsx),
> `src/lib/story-deck/genre-geometry.ts`, `src/app/(dashboard)/recap/`.

---

## 1. Keşif Sonucu — Neyin Doğru Olduğu Netleşti

Efendim'in notlarından bazıları **eski/farklı bir bulguya** aitti, kod incelemesiyle
netleşti:

| Efendim'in notu | Kod durumu |
|---|---|
| "Sayı formatı tutarsız (3147 vs 3.147)" | ✅ **Zaten düzeltilmiş** — `volume-card.tsx` ve `closing-card.tsx` ikisi de `Intl.NumberFormat('tr-TR')` kullanıyor. Bu maddeye dokunulmayacak. |
| "Her kart aynı renk/doku" | ✅ **Doğru, ama nedeni farklı.** Mekanizma zaten var (`GenreGeometryField` her karta farklı `variant` kompozisyonu — açı/odak/opasite — veriyor), ama **renk ve şekil (`kind`) yalnızca dominant türe bağlı**. Tek dominant tür (örn. "pop") olduğunda 5 kart da aynı `gradientFrom/To` + aynı `GeometryShape` (`wave`/`concentric`/vb.) kullanıyor — yalnızca konum/opasite farklı. Kompozisyon çeşitliliği var ama **palet çeşitliliği yok**. |
| "Artist avatarları tutarsız kırpılmış" | Kısmen doğrulandı — `object-position` hiç set edilmemiş (varsayılan `center`), yüz-odaklı görsellerde bu tutarsız kırpmaya yol açar. |
| "Desktop'ta devasa boş alan" | ✅ **Doğru** — `.cardShell` sabit `max-width: 380px`, `.deckWrap` arkasında yalnızca sayfa zemini var, ambient/blur arka plan yok. |
| "İleri/geri ok kartla bağlantısız" | ✅ Doğru — `.deckControls` kartın **altında**, ayrı bir satır; `.navZones` (tıklama alanları) görünmez, yalnızca `.deckControlBtn` görünür ve kartla görsel bağı yok. |
| "Paylaş/indir/kapat yok" | ✅ Doğru — yalnızca `.deckExitLink` ("← Arşive dön") var, paylaşım/indirme hiç yok. |
| "Genre kartında pop/1/3 aynı ağırlıkta" | Kısmen — `.genreName` (tür adı) `clamp(2.6rem,18cqw,4.4rem)` w900, `.genreRatioNum` (oran) `clamp(2.6rem,16cqw,3.8rem)` w900 — tür adı biraz büyük ama fark küçük, ikisi de aynı kalınlık/font-family, göz gerçekten şaşırabilir. |

## 2. Kapsam — Uygulanacak Maddeler

### 2.1 Kart-tipine-özgü renk kimliği (§Genel Gözlem) — ✅ KARAR: Yol B

Efendim'in kararı: **kart tipine sabit ikincil renk ailesi**, dominant türden
bağımsız. Tür ne olursa olsun her kartın kendi kimliği var:

| Kart | Renk ailesi (öneri, uygulama sırasında netleşir) |
|---|---|
| Cover (intro) | Dominant türün kendi paleti korunur — "bu senin türün" hissi ilk kartta kalır |
| Volume (hacim) | Amber/altın — enerji, sayaç hissi |
| Top (şarkı+sanatçı) | Turuncu-gün batımı — zaten görselden bu yöne kayıyordu, bilinçli kullanılır |
| Genre (tür kimliği) | Mor/violet |
| Closing (kapanış) | Teal/yeşil ya da mevcut bordo tonu korunur — dosya netleşir |

`genre-geometry.ts`'teki tür→palet eşlemesi **yalnızca cover kartında** kullanılmaya
devam eder (o kart "bu senin türün" mesajını taşır); diğer 4 kart `FIELD_GEOMETRY`
tablosuna eklenecek sabit bir `variant→palette` eşlemesiyle kendi rengini alır —
`GeometryShape`'in `kind`'ı (wave/concentric/mosaic/sine) de aynı mantıkla karta
sabitlenebilir (türden bağımsız), bu da ek çeşitlilik katar.

### 2.2 GeometryShape çeşitliliği

`GenreGeometryField`'a üçüncü bir eksen ekle: aynı `kind` (örn. `wave`) farklı
kartlarda hafif rotasyon/ölçek varyasyonu alsın (`transform: rotate(Ndeg) scale(s)`,
N ve s `variant`'a göre sabit tablo) — palet kararından bağımsız, düşük riskli,
hemen uygulanabilir.

### 2.3 Artist avatar tutarlılığı

`src/components/media/cover-art.tsx` — yüz/sanatçı görsellerinde
`object-position: center top` uygula (şu an set edilmemiş, tarayıcı varsayılanı
`center` kullanıyor). Üç avatarın boyut/padding'i (`top-tracks-artists-card.tsx`)
tek bir sabit `44px` + tutarlı `gap` ile hizalanacak (spec zaten 44px diyor,
görsel sıkışıklık algısı `gap`/`padding`den kaynaklanıyor olabilir — CSS incelemesi
uygulama sırasında netleşir).

### 2.4 Desktop layout — ambient arka plan + kontrol yerleşimi

- `.deckWrap` arkasına, aktif kartın `genre-geometry` renk çiftinden türeyen
  **blur'lanmış ambient glow** eklenir (kartın kendi gradyanının büyütülmüş/
  bulanıklaştırılmış versiyonu) — boşluk dolsun, ama kart küçültülmeyecek
  (mobil-story formatı korunur, Efendim'in dediği gibi).
- İleri/geri butonları `.deckControls`'tan kartın **sol/sağ kenarına**, dikey
  ortalanmış, yalnızca `≥768px`'te görünür hâle taşınır (Instagram story deseni).
  Mobilde mevcut alt-kontrol + tam-ekran tıklama alanı (`.navZones`) korunur.
- Paylaş/indir + kapat (X) kontrolleri **yalnızca desktop'ta** (`≥768px`) sağ üst
  köşeye eklenir. ✅ Karar: bu planda yalnızca **yer tutucu** (buton UI'ı, tıklanınca
  "çok yakında" toast ya da no-op) — gerçek görsel export/link paylaşımı ayrı bir işe
  bırakılır.

### 2.5 Sayı formatlama

Kapsam dışı — zaten tutarlı (§1).

### 2.6 Genre kartı tipografi hiyerarşisi

`.genreName` boyutunu belirgin şekilde büyüt (`clamp(3.2rem, 22cqw, 5.2rem)` gibi),
`.genreRatioNum`'u küçült ve bir "eyebrow" stiline çevir (`text-transform` YASAK
kuralına uygun şekilde — büyük harf değil, küçük+ikincil renk+üstte konumlanma ile
hiyerarşi kurulur, design-system §6.0).

## 3. Uygulama Adımları

- [ ] `genre-geometry.ts` / `genre-geometry-field.tsx`: kart-varyantına sabit
      renk ailesi + `GeometryShape.kind` ataması ekle (cover hariç, o türe bağlı kalır)
- [ ] `cover-art.tsx`'e `object-position` düzeltmesi
- [ ] `story-deck.module.css`: ambient arka plan, yan ok butonları (desktop),
      paylaş/kapat yer tutucu kontrolleri (desktop)
- [ ] `genre-identity-card.tsx` + CSS: tipografi hiyerarşisi düzeltmesi
- [ ] Görsel doğrulama: 5 farklı dominant türle (pop/rock/electronic/hip-hop/jazz)
      canlı ekran görüntüsü karşılaştırması — "5 farklı hikaye" hissi gerçekten
      oluştu mu, ölçülerek doğrulanır (project rules §1.5)
- [ ] `npm run type-check` / `lint` / `test` / mobil+desktop görsel test
