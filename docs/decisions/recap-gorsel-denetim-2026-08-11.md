# Recap görsel denetimi — 11 Ağustos 2026

**Kaynak:** `lighthouse/app-gorsel-denetim/2026-08-11/` — 26 PNG
(13 kart × mobil 375px + masaüstü 1440px), 11 Ağu 01:41'de canlıdan çekildi.
**Karşılaştırma turu:** `2026-08-10/` (aynı adlandırma).
**Yöntem:** 13 kart tek tek görüntülendi; şüpheli her kırık **canlıda
Playwright ile piksel olarak ölçüldü** — göz kararı teşhis konmadı.

---

## 1. Önce bir yanlış varsayım elendi

İlk bakışta "görseller eski olabilir" denebilirdi. Ölçüldü:

| | |
|---|---|
| Düzeltme commit'i (`b1becf4`) | 10 Ağu 22:26 |
| Vercel production deploy (`d96690f`) | 11 Ağu 01:15 · **READY** |
| Ekran görüntüleri | 11 Ağu 01:41 |

Görüntüler deploy'dan **26 dakika sonra** alınmış. Yani 10 Ağustos'taki
düzeltmelerin bir kısmı **gerçekten yetersizdi** — görsel bayat değildi.

> **Ders:** "düzelttim" demek yetmiyor; düzeltmenin *sonucu* ölçülmeli.
> Bu turda iki düzeltme koda girmiş, deploy olmuş, yine de kırık kalmıştı.

---

## 2. Kart kart sonuç

| # | Kart | Durum | Not |
|---|---|---|---|
| 01 | Kapak | ✅ | Hero kapak + "2025" temiz |
| 02 | Manifesto | 🔴 → düzeltildi | Hero rakam **51px taşıyordu** |
| 03 | Top sanatçı | 🔴 → düzeltildi | "Madriga**l**" bölünüyordu |
| 04 | Top şarkı | 🔴 → düzeltildi | "Nightcal**l**" bölünüyordu |
| 05 | Keşif ayı | ✅ | 10 Ağu düzeltmesi tuttu |
| 06 | Seri | ✅ | — |
| 07 | Zirve gün | 🔴 → düzeltildi | Ortada **~500px** boşluk |
| 08 | Yoğun saat | ✅ | 10 Ağu düzeltmesi tuttu |
| 09 | Duygular | ✅ | Küreler artık kesilmiyor |
| 10 | Takıntı | ✅ | — |
| 11 | #1'e ayrılan süre | ✅ | — |
| 12 | Yıl matrisi | 🔴 → düzeltildi | Kart 2'nin **kardeşi**, aynı taşma |
| 13 | Arşiv kapanış | ✅ | — |

**8 kart sorunsuz · 5 kartta 3 ayrı kök neden.**

---

## 3. Kırık 1 — hero rakam taşması (kart 2 + 12)

### Ölçüm (canlı, 375px)

```
kap    (clientWidth) : 319px
metin  (scrollWidth) : 370px   →  51px TAŞMA
font                 : 108,75px
```

### Kök neden

10 Ağustos'ta `36cqw → 29cqw` yapılmıştı. **Bu değer hesapla bulunmuştu**:
Archivo Black için "~0,62em/karakter" varsayımı. Ölçüm varsayımı çürüttü —
gerçek genişlik **~0,68em**, yani %10 fazla. `29cqw` hâlâ büyüktü.

`white-space: nowrap` yüzünden taşma **sessiz**: metin sarmıyor, yalnız
kenardan kesiliyor. Ekranda "24.16" görünüyordu.

### Düzeltme

`min(24cqw, clamp(2rem, 24cqw, 9rem))` — ölçümden türetildi:
`108,75 × (319/370) × 0,96 ≈ 90px` = kabın %24'ü.

### Doğrulama (canlıya enjekte edilerek, deploy beklemeden)

```
ÖNCE : clientW 319 · scrollW 370 · TASIYOR true  · font 108,75px
SONRA: clientW 306 · scrollW 306 · TASIYOR false · font  90px
```

⚠ Kart 12 kart 2'nin **kardeşi** — aynı kırığı ve aynı düzeltmeyi paylaşır.
`grep` ile doğrulandı, ikisi de değiştirildi.

---

## 4. Kırık 2 — isimler ortadan bölünüyor (kart 3 + 4)

### Ölçüm (canlı, 375px)

```
satır genişliği     : 375px
pul (.thumb)        : 114px
"524 ÇALMA"         :  67px
boşluk + padding    :  72px
────────────────────────────
metne kalan         : 122px      ("Madrigal" 27,6px fontta ~150px ister)
```

### Kök neden

10 Ağustos'ta `overflow-wrap: anywhere → break-word` yapılmıştı.
**Doğruydu ama yetersizdi.** `break-word` da sığmayan *tek* kelimeyi böler —
122px'e sığmayan "Madrigal" için bölmekten başka seçenek yok.

Asıl sorun sarma kuralı değil, **sütunun darlığı**.

### Düzeltme — sütun genişletildi

1. **Pul** `14cqh → 12cqh` (114px → ~96px) — kapak hâlâ rahat okunuyor
2. **"ÇALMA"** mobilde görsel olarak gizlendi (~40px kazanç)
3. **Font** `3.4cqh → 3.1cqh`

🔴 `display: none` **kullanılmadı** — o, kelimeyi ekran okuyucudan da siler
ve "524" tek başına anlamsız kalırdı. Görsel gizleme deseni (`clip-path`)
kullanıldı: metin erişilebilirlik ağacında durur, yalnız boyanmaz.
≥900px'te kelime görünür hâline döner.

### Doğrulama

| İsim | Önce | Sonra |
|---|---|---|
| Madrigal | 2 satır (bölünmüş) | **1 satır** |
| Nightcall | 2 satır (bölünmüş) | **1 satır** |
| Lil Revive | 2 satır | 1 satır |
| Palaye Royale | 2 satır | 2 satır (kelime sınırından — doğru) |

Sütun `122px → 138px` (kart 3) · `129px → 146px` (kart 4).

### 📱 Mobil uygulama — kırık DEĞİL, dokunulmadı

`apps/mobile/.../recap-rank-row.tsx` ölçüldü: pul **48px** (web'de 114px)
ve `RecapBigText` metni sığdırmak için otomatik küçültüyor. Web'in sorunu
RN'de yok. *Aynı isimli dosya ≠ aynı kırık.*

---

## 5. Kırık 3 — ortada dev boşluk (kart 7)

### Ölçüm

Başlıkla liste arasında **~500px** boşluk — 812px ekranın **%35'i**.

### Kök neden — düzeltmeyi sessizce geçersiz kılan `flex: 1`

10 Ağustos'ta dış kap `space-between → center` yapılmıştı. Doğruydu ama
**etkisizdi**: `.listSection` üzerindeki `flex: 1` kalan dikey alanın
tamamını o kaba veriyordu. Kap şişince kendi `justify-content: center`'ı
listeyi *şişkin alanın* ortasına koyuyordu.

> **Ders:** dıştaki hizalama, içteki `flex: 1` tarafından sessizce
> geçersiz kılınır. Düzeltmeyi görselle doğrulamadan "oldu" sayma.

### Düzeltme

`.listSection`'dan `flex: 1` kaldırıldı → kap yalnız içeriği kadar yer
kaplar, dış `center` gerçekten kümeyi ortalar.

### ⚠ Aynı desen başka kartlarda var mı?

Tarandı — **dış `center` + iç `flex:1` + kendi `justify-content`** üçlüsü
3 yerde daha çıktı (`cover-card .issueLabel`, `obsession-card .hero`,
`placard-card .layout`). **Üçü de görselle kontrol edildi: sağlıklı.**
Kod deseni tek başına kanıt değil — dokunulmadı.

---

## 6. Doğrulama

| | |
|---|---|
| `npm run build` | ✅ 2.2 dk, 67/67 sayfa |
| `npm run type-check` | ✅ temiz |
| `npm test` | ✅ **529/529** |
| `npm run lint` | 94 (taban 169 — değişmedi) |
| Yatay taşma (375px) | ✅ yok (`scrollW 375 = clientW 375`) |
| Mobil uygulama | dokunulmadı (kırık değil, ölçüldü) |

---

## 7. Efendim'in kararını bekleyen — dokunulmadı

**Kart 2 ile kart 12 aynı rakamı gösteriyor.** İkisi de "24.162 DAKİKA"
ve ikisinde de üstte büyük boş çerçeve var. Bu bir *kırık* değil, bir
**tasarım kararı sorusu**: iki kart aynı sayıyı iki kez göstermeli mi?

Kırık olmadığı için düzeltilmedi — tahminle kart içeriği değiştirilmez.

Ayrıca **kart 9'da üstte geniş boşluk** sürüyor (içerik ~%40'ta başlıyor).
Küreler artık kesilmiyor (10 Ağu düzeltmesi tuttu) ama dikey denge
tartışılabilir. Bu da ölçüyle değil zevkle verilecek bir karar.
