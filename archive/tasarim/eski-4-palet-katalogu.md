# Eski Uygulama Temaları Kataloğu (ARŞİV)

> ☆ **Referans — otorite DEĞİL.** 2026-08-01'de projede tek palete
> (Deep Violet) geçildi; palet seçici ve bu temaların tümü kaldırıldı.
> Güncel palet: `docs/design/katmanlar/dashboard-design.md` §3.
> Bu dosya bir kararın *neden* alındığını saklar, güncel gerçeği değil.

Aşağıdaki 15 tema `html.palette-*` class'larıyla seçilebiliyordu.
Dördü canlıydı (v1 Amber Dark, v2 Green Butter, alternative Monokrom,
clay Roland & Clay); kalanlar tür-bazlı taslaklardı.

---

## BÖLÜM 1 — Uygulama Temaları (App Palettes)

`html` elementine class eklenerek aktif edilir. Her tema dark-first; light/dark toggle yok.

### Token Haritası

| Token | Açıklama |
|---|---|
| `--color-accent` | Ana vurgu rengi — buton, link, aktif durum |
| `--color-accent-hover` | Hover durumu |
| `--color-accent-subtle` | Hafif arka plan tonu (badge, highlight) |
| `--color-accent-muted` | Çok hafif tint (hover overlay) |
| `--color-accent-fg` | Accent zemin üzerinde metin (WCAG AA garantili) |
| `--color-bg` | Ana sayfa zemini |
| `--color-bg-elevated` | Kart, modal, yükseltilmiş yüzey |
| `--color-bg-sunken` | Gömülü alan, input arka planı |
| `--color-border` | Normal border |
| `--color-border-strong` | Güçlü border, divider |
| `--color-text-primary` | Ana metin |
| `--color-text-secondary` | İkincil metin, alt başlık |
| `--color-text-tertiary` | Üçüncül metin, placeholder |
| `--color-text-inverse` | Koyu metin — accent zemin üstünde |
| `--color-nav-bg` | Navbar arkaplanı |
| `--color-nav-border` | Navbar border |

---

## BÖLÜM 1B — 60:30:10 Oran Rehberi

> Tam analiz ve Samurai Jack örnekleri: [`references/60-30-10-renk-kurali.md`](../referans/60-30-10-renk-kurali.md)

Her palet **üç katmana** ayrılır; token seçerken oran korunur:

| Katman | Oran | palette-v1 tokenları | Kullan |
|---|---|---|---|
| Zemin | ~60% | `--color-bg`, `--color-bg-sunken` | Sayfa canvas, boş alan |
| Yapı | ~30% | `--color-bg-elevated`, `--color-border`, `--color-text-*`, `--color-nav-bg` | Kart, liste, nav, metin |
| Vurgu | ~10% | `--color-accent`, nadiren `--color-accent-subtle` | **Tek** birincil aksiyon, aktif durum |

**Palet değiştirince:** Accent hue değişebilir (yeşil, mavi paletler); **oran değişmez**.
Yeni palet eklerken üç katmanı birlikte tanımla — yalnızca `--color-accent` değiştirmek yetmez.

**Cover art / albüm görselleri:** İçerik rengi 30% katmanında; accent bütçesine yazılmaz.
Bir ekranda çok sayıda kapak + çok sayıda amber öğe = görsel gürültü.

---

### palette-v1 — Amber Dark *(default)*

**Konsept:** OLED siyah zemin + amber vurgu — Rosso orijinal dark kimliği.
Aged Copper (#C87F4A) jewel accent (2026-07-18, v2 desenine paralel).
**CSS Sınıfı:** `:root, html.palette-v1`

| Token | Değer |
|---|---|
| `--color-accent` | `#F59E0B` |
| `--color-accent-hover` | `#D97706` |
| `--color-accent-subtle` | `rgba(245, 158, 11, 0.15)` |
| `--color-accent-muted` | `rgba(245, 158, 11, 0.10)` |
| `--color-accent-fg` | `#3D1F00` |
| `--color-accent-gold` | `#C87F4A` *(jewel — progress bar, premium badge)* |
| `--color-bg` | `#0A0A0A` |
| `--color-bg-elevated` | `#111110` |
| `--color-bg-sunken` | `#050505` |
| `--color-border` | `#242420` |
| `--color-border-strong` | `#333330` |
| `--color-text-primary` | `#FAFAF8` |
| `--color-text-secondary` | `#A0998E` |
| `--color-text-tertiary` | `#6B6560` |
| `--color-text-inverse` | `#111110` |
| `--color-nav-bg` | `#0D0D0B` |
| `--color-nav-border` | `#1C1C18` |

---

### palette-v2 — Green Butter

**Konsept:** Koyu yeşil zemin (60) + tereyağı sarısı metin (30) + sıcak amber vurgu (10).
Aged Brass (#caa751) jewel accent.
**CSS Sınıfı:** `html.palette-v2`

> **Revizyon (2026-07-18):** Eski accent butter'dı (`#ffefb3`) ve `--color-text-primary`
> ile birebir aynıydı — %30 metin katmanı ile %10 vurgu kanalı aynı renge çöküyor,
> odak noktaları kayboluyordu (`references/60-30-10-renk-kurali.md` §1: "vurgu seyrek
> kullanıldığında güçlü olur"). Vurgu sıcak amber'e taşındı; butter metin kimliği
> olarak korunuyor. v1 amber'i (#F59E0B) değil, bir tık parlak #FFB020 seçildi —
> v2 zemini OLED siyah olmadığı için elevated yüzeyde (#025549) v1 amber'i 4.1:1'e
> düşüyordu (AA ✗); #FFB020: bg 6.6:1 ✓ · elevated 4.8:1 ✓ · accent-fg 8.2:1 ✓.
> Amber yalnız dikkat yönlendirir: primary CTA, aktif sekme, trend göstergesi,
> başarı rozeti, kritik veri noktası, grafik vurgusu, story kritik kelime.

| Token | Değer |
|---|---|
| `--color-accent` | `#FFB020` |
| `--color-accent-hover` | `#E8990C` |
| `--color-accent-subtle` | `rgba(255, 176, 32, 0.18)` |
| `--color-accent-muted` | `rgba(255, 176, 32, 0.12)` |
| `--color-accent-fg` | `#3D1F00` |
| `--color-accent-gold` | `#caa751` *(jewel — progress bar, premium badge)* |
| `--color-bg` | `#013e37` |
| `--color-bg-elevated` | `#025549` |
| `--color-bg-sunken` | `#012e2a` |
| `--color-border` | `#024d43` |
| `--color-border-strong` | `#1a4f47` |
| `--color-text-primary` | `#ffefb3` |
| `--color-text-secondary` | `#9cd1c7` |
| `--color-text-tertiary` | `#76a9a0` |
| `--color-text-inverse` | `#002622` |
| `--color-nav-bg` | `#012e2a` |
| `--color-nav-border` | `#024d43` |

---

### palette-jazz — Deep Ocean

**Konsept:** Navy Blue → Stone Beige. Derin, sofistike, dingin.
**CSS Sınıfı:** `html.palette-jazz`
**Gradyan adı:** [Deep Ocean → Coastal Sand](#1-deep-ocean--coastal-sand)

| Token | Değer |
|---|---|
| `--color-accent` | `#D1B28F` |
| `--color-accent-hover` | `#C4A07A` |
| `--color-accent-subtle` | `rgba(209, 178, 143, 0.18)` |
| `--color-accent-muted` | `rgba(209, 178, 143, 0.10)` |
| `--color-accent-fg` | `#000060` |
| `--color-bg` | `#000833` |
| `--color-bg-elevated` | `#0a1040` |
| `--color-bg-sunken` | `#000520` |
| `--color-border` | `#1a2460` |
| `--color-border-strong` | `#2a3470` |
| `--color-text-primary` | `#D1B28F` |
| `--color-text-secondary` | `#8B7A8A` |
| `--color-text-tertiary` | `#5D5186` |
| `--color-text-inverse` | `#000833` |
| `--color-nav-bg` | `#000520` |
| `--color-nav-border` | `#1a2460` |

---

### palette-blues — Crimson Eclipse

**Konsept:** Maroon (#800000) → Black. Ağır, derin, kırık kırmızı.
**CSS Sınıfı:** `html.palette-blues`
**Gradyan adı:** [Crimson Eclipse](#2-crimson-eclipse)

| Token | Değer |
|---|---|
| `--color-accent` | `#c4938b` |
| `--color-accent-hover` | `#b07870` |
| `--color-accent-subtle` | `rgba(196, 147, 139, 0.18)` |
| `--color-accent-muted` | `rgba(196, 147, 139, 0.10)` |
| `--color-accent-fg` | `#3D0000` |
| `--color-bg` | `#1a0000` |
| `--color-bg-elevated` | `#2a0000` |
| `--color-bg-sunken` | `#0d0000` |
| `--color-border` | `#550000` |
| `--color-border-strong` | `#6a0000` |
| `--color-text-primary` | `#f0d8d0` |
| `--color-text-secondary` | `#c4938b` |
| `--color-text-tertiary` | `#8f6060` |
| `--color-text-inverse` | `#1a0000` |
| `--color-nav-bg` | `#0d0000` |
| `--color-nav-border` | `#3a0000` |

---

### palette-metal — Frozen Mist

**Konsept:** Light Blue (#ADD8E6) → White. Krom/gümüş — buz gibi, steril, yoğun.
**CSS Sınıfı:** `html.palette-metal`
**Gradyan adı:** [Frozen Mist](#3-frozen-mist)

| Token | Değer |
|---|---|
| `--color-accent` | `#C0E1F1` |
| `--color-accent-hover` | `#ADD8E6` |
| `--color-accent-subtle` | `rgba(192, 225, 241, 0.20)` |
| `--color-accent-muted` | `rgba(192, 225, 241, 0.12)` |
| `--color-accent-fg` | `#0a1520` |
| `--color-bg` | `#1a2a35` |
| `--color-bg-elevated` | `#22333f` |
| `--color-bg-sunken` | `#111f28` |
| `--color-border` | `#2c4050` |
| `--color-border-strong` | `#3a5060` |
| `--color-text-primary` | `#E5F3FC` |
| `--color-text-secondary` | `#ADD8E6` |
| `--color-text-tertiary` | `#7aaabb` |
| `--color-text-inverse` | `#1a2a35` |
| `--color-nav-bg` | `#111f28` |
| `--color-nav-border` | `#2c4050` |

---

### palette-folk — Earth & Stone

**Konsept:** Brown (#A52A2A) → Stone Beige. Toprak, odun, akustik.
**CSS Sınıfı:** `html.palette-folk`
**Gradyan adı:** [Earth & Stone](#4-earth--stone)

| Token | Değer |
|---|---|
| `--color-accent` | `#D1B28F` |
| `--color-accent-hover` | `#C4A07A` |
| `--color-accent-subtle` | `rgba(209, 178, 143, 0.18)` |
| `--color-accent-muted` | `rgba(209, 178, 143, 0.10)` |
| `--color-accent-fg` | `#3D1010` |
| `--color-bg` | `#2a0808` |
| `--color-bg-elevated` | `#381010` |
| `--color-bg-sunken` | `#1c0505` |
| `--color-border` | `#6a3020` |
| `--color-border-strong` | `#8a4030` |
| `--color-text-primary` | `#D1B28F` |
| `--color-text-secondary` | `#BF7662` |
| `--color-text-tertiary` | `#8a5040` |
| `--color-text-inverse` | `#2a0808` |
| `--color-nav-bg` | `#1c0505` |
| `--color-nav-border` | `#5a2818` |

---

### palette-alternative — Monochrome Shadow

**Konsept:** Black (#000000) → Gray (#808080). Kasvetli, angular, belirsiz.
Steel Platinum (#9FB4C7) jewel accent (2026-07-18) — nötr griden hafifçe
mavimsi ayrışan "keskin metal" tonu, monokrom kimliği bozmaz.
**CSS Sınıfı:** `html.palette-alternative`
**Gradyan adı:** [Monochrome Shadow](#5-monochrome-shadow)

| Token | Değer |
|---|---|
| `--color-accent` | `#808080` |
| `--color-accent-hover` | `#969696` |
| `--color-accent-subtle` | `rgba(128, 128, 128, 0.18)` |
| `--color-accent-muted` | `rgba(128, 128, 128, 0.10)` |
| `--color-accent-fg` | `#000000` |
| `--color-accent-gold` | `#9FB4C7` *(jewel — progress bar, premium badge)* |
| `--color-bg` | `#000000` |
| `--color-bg-elevated` | `#0e0e0e` |
| `--color-bg-sunken` | `#000000` |
| `--color-border` | `#2a2a2a` |
| `--color-border-strong` | `#474747` |
| `--color-text-primary` | `#ffffff` |
| `--color-text-secondary` | `#808080` |
| `--color-text-tertiary` | `#555555` |
| `--color-text-inverse` | `#000000` |
| `--color-nav-bg` | `#000000` |
| `--color-nav-border` | `#1c1c1c` |

---

### palette-classical — Minimal Espresso *(tek açık tema)*

**Konsept:** White (#FFFFFF) → Chestnut Brown (#A52A2A). Zarif, krem, akademik. **Not:** Bu tek açık zemin temasıdır.
**CSS Sınıfı:** `html.palette-classical`
**Gradyan adı:** [Minimal Espresso](#6-minimal-espresso)

| Token | Değer |
|---|---|
| `--color-accent` | `#A52A2A` |
| `--color-accent-hover` | `#8a2020` |
| `--color-accent-subtle` | `rgba(165, 42, 42, 0.12)` |
| `--color-accent-muted` | `rgba(165, 42, 42, 0.07)` |
| `--color-accent-fg` | `#FFFFFF` |
| `--color-bg` | `#FAFAFA` |
| `--color-bg-elevated` | `#FFFFFF` |
| `--color-bg-sunken` | `#F0EDED` |
| `--color-border` | `#E0D0D0` |
| `--color-border-strong` | `#C8B0B0` |
| `--color-text-primary` | `#1a0808` |
| `--color-text-secondary` | `#6a3030` |
| `--color-text-tertiary` | `#9a6060` |
| `--color-text-inverse` | `#FFFFFF` |
| `--color-nav-bg` | `#F5F0F0` |
| `--color-nav-border` | `#DDD0D0` |

---

### palette-pop — Desert Rose

**Konsept:** Pink (#FFC0CB) → Stone Beige. Parlak, enerjik, feminen.
**CSS Sınıfı:** `html.palette-pop`
**Gradyan adı:** [Desert Rose](#7-desert-rose)

| Token | Değer |
|---|---|
| `--color-accent` | `#FFC0CB` |
| `--color-accent-hover` | `#FFB0BC` |
| `--color-accent-subtle` | `rgba(255, 192, 203, 0.20)` |
| `--color-accent-muted` | `rgba(255, 192, 203, 0.12)` |
| `--color-accent-fg` | `#3D0020` |
| `--color-bg` | `#2a0a14` |
| `--color-bg-elevated` | `#38101c` |
| `--color-bg-sunken` | `#1c0609` |
| `--color-border` | `#6a2040` |
| `--color-border-strong` | `#8a3050` |
| `--color-text-primary` | `#FFC0CB` |
| `--color-text-secondary` | `#E66787` |
| `--color-text-tertiary` | `#a03060` |
| `--color-text-inverse` | `#2a0a14` |
| `--color-nav-bg` | `#1c0609` |
| `--color-nav-border` | `#5a1a30` |

---

### palette-latin — Sweet Cream

**Konsept:** Cherry (#D2143A) → Vanilla (#F3E5AB). Sıcak, enerjik, dansçı.
Warm Copper (#D68C45) jewel accent (2026-07-18) — vanilya accent'ten
ayrışan sıcak bakır-altın ton, kiraz zeminle sıcak kontrast kurar.
**CSS Sınıfı:** `html.palette-latin`
**Gradyan adı:** [Sweet Cream](#8-sweet-cream)

| Token | Değer |
|---|---|
| `--color-accent` | `#F3E5AB` |
| `--color-accent-hover` | `#EDD990` |
| `--color-accent-subtle` | `rgba(243, 229, 171, 0.20)` |
| `--color-accent-muted` | `rgba(243, 229, 171, 0.12)` |
| `--color-accent-fg` | `#5a0010` |
| `--color-accent-gold` | `#D68C45` *(jewel — progress bar, premium badge)* |
| `--color-bg` | `#6a0018` |
| `--color-bg-elevated` | `#800020` |
| `--color-bg-sunken` | `#4e0010` |
| `--color-border` | `#a03040` |
| `--color-border-strong` | `#c04050` |
| `--color-text-primary` | `#F3E5AB` |
| `--color-text-secondary` | `#ECB1BA` |
| `--color-text-tertiary` | `#c07080` |
| `--color-text-inverse` | `#6a0018` |
| `--color-nav-bg` | `#4e0010` |
| `--color-nav-border` | `#8a2030` |

---

### palette-hip-hop — Midnight Static

**Konsept:** Near-Black (#0A0A0A) → Electric Indigo (#8888B8). OLED gece + mor pulse.
**CSS Sınıfı:** `html.palette-hip-hop`
**Gradyan adı:** [Midnight Static](#11-midnight-static)

| Token | Değer |
|---|---|
| `--color-accent` | `#8888B8` |
| `--color-accent-hover` | `#9999CC` |
| `--color-accent-subtle` | `rgba(136, 136, 184, 0.18)` |
| `--color-accent-muted` | `rgba(136, 136, 184, 0.10)` |
| `--color-accent-fg` | `#0a0a14` |
| `--color-bg` | `#0A0A0A` |
| `--color-bg-elevated` | `#111118` |
| `--color-bg-sunken` | `#050508` |
| `--color-border` | `#202034` |
| `--color-border-strong` | `#303050` |
| `--color-text-primary` | `#d4d4e8` |
| `--color-text-secondary` | `#8888B8` |
| `--color-text-tertiary` | `#5C5C84` |
| `--color-text-inverse` | `#0A0A0A` |
| `--color-nav-bg` | `#050508` |
| `--color-nav-border` | `#181826` |

---

### palette-electronic — Neon Circuit

**Konsept:** Deep Navy (#000814) → Electric Cyan (#00CCFF). Sinyal, devre, fütüristik.
**CSS Sınıfı:** `html.palette-electronic`
**Gradyan adı:** [Neon Circuit](#13-neon-circuit)

| Token | Değer |
|---|---|
| `--color-accent` | `#00CCFF` |
| `--color-accent-hover` | `#00AAEE` |
| `--color-accent-subtle` | `rgba(0, 204, 255, 0.18)` |
| `--color-accent-muted` | `rgba(0, 204, 255, 0.10)` |
| `--color-accent-fg` | `#000814` |
| `--color-bg` | `#000814` |
| `--color-bg-elevated` | `#001433` |
| `--color-bg-sunken` | `#000510` |
| `--color-border` | `#002C71` |
| `--color-border-strong` | `#0044AA` |
| `--color-text-primary` | `#b8f0ff` |
| `--color-text-secondary` | `#00AAEE` |
| `--color-text-tertiary` | `#0077DD` |
| `--color-text-inverse` | `#000814` |
| `--color-nav-bg` | `#000510` |
| `--color-nav-border` | `#001433` |

---

### palette-rnb — Velvet Dusk

**Konsept:** Deep Plum (#1A0022) → Dusty Rose (#EAD2D2). Kadifemsi, duygusal, soul.
**CSS Sınıfı:** `html.palette-rnb`
**Gradyan adı:** [Velvet Dusk](#14-velvet-dusk)

| Token | Değer |
|---|---|
| `--color-accent` | `#EAD2D2` |
| `--color-accent-hover` | `#D8BFBF` |
| `--color-accent-subtle` | `rgba(234, 210, 210, 0.18)` |
| `--color-accent-muted` | `rgba(234, 210, 210, 0.10)` |
| `--color-accent-fg` | `#1A0022` |
| `--color-bg` | `#1A0022` |
| `--color-bg-elevated` | `#2D0040` |
| `--color-bg-sunken` | `#0f0018` |
| `--color-border` | `#5A007A` |
| `--color-border-strong` | `#8A2A8A` |
| `--color-text-primary` | `#EAD2D2` |
| `--color-text-secondary` | `#BA7E7E` |
| `--color-text-tertiary` | `#8a5050` |
| `--color-text-inverse` | `#1A0022` |
| `--color-nav-bg` | `#0f0018` |
| `--color-nav-border` | `#40005E` |

---

### palette-arabesque — Anatolian Dusk

**Konsept:** Deep Teal (#00111A) → Warm Saffron (#FFAA00). Osmanlı, mistik, Anadolu.
**CSS Sınıfı:** `html.palette-arabesque`
**Gradyan adı:** [Anatolian Dusk](#15-anatolian-dusk)

| Token | Değer |
|---|---|
| `--color-accent` | `#FFAA00` |
| `--color-accent-hover` | `#E09500` |
| `--color-accent-subtle` | `rgba(255, 170, 0, 0.18)` |
| `--color-accent-muted` | `rgba(255, 170, 0, 0.10)` |
| `--color-accent-fg` | `#00111A` |
| `--color-bg` | `#00111A` |
| `--color-bg-elevated` | `#002233` |
| `--color-bg-sunken` | `#000d12` |
| `--color-border` | `#004455` |
| `--color-border-strong` | `#336655` |
| `--color-text-primary` | `#ffe8b0` |
| `--color-text-secondary` | `#CC9922` |
| `--color-text-tertiary` | `#667744` |
| `--color-text-inverse` | `#00111A` |
| `--color-nav-bg` | `#000d12` |
| `--color-nav-border` | `#003344` |

---

### palette-country — Eclipse Glow

**Konsept:** Dark Gray (#333333) → Amber (#FFBF00). Toz, prairie, altın gün batımı.
**CSS Sınıfı:** `html.palette-country`
**Gradyan adı:** [Eclipse Glow](#10-eclipse-glow)

| Token | Değer |
|---|---|
| `--color-accent` | `#FFBF00` |
| `--color-accent-hover` | `#E0A800` |
| `--color-accent-subtle` | `rgba(255, 191, 0, 0.18)` |
| `--color-accent-muted` | `rgba(255, 191, 0, 0.10)` |
| `--color-accent-fg` | `#1a1000` |
| `--color-bg` | `#1a1a1a` |
| `--color-bg-elevated` | `#242424` |
| `--color-bg-sunken` | `#111111` |
| `--color-border` | `#4B462E` |
| `--color-border-strong` | `#7B6D25` |
| `--color-text-primary` | `#F4CF0F` |
| `--color-text-secondary` | `#C4A818` |
| `--color-text-tertiary` | `#8a7010` |
| `--color-text-inverse` | `#1a1a1a` |
| `--color-nav-bg` | `#111111` |
| `--color-nav-border` | `#333322` |

---

### Semantik & Platform Renkleri

Tüm temalarda sabit — yalnızca `palette-v2` ve `palette-classical`'da hafif ayarlanmış.

| Token | Varsayılan | palette-v2 | palette-classical |
|---|---|---|---|
| `--color-success` | `#10B981` | `#16a34a` | `#16a34a` |
| `--color-warning` | `#F59E0B` | `#ca8a04` | `#d97706` |
| `--color-error` | `#EF4444` | `#dc2626` | `#dc2626` |
| `--color-error-hover` | `#DC2626` | `#b91c1c` | `#b91c1c` |
| `--color-info` | `#3B82F6` | `#0369a1` | `#2563eb` |
| `--color-spotify` | `#1DB954` | `#1DB954` | `#1DB954` |
| `--color-apple` | `#FC3C44` | `#FC3C44` | `#FC3C44` |
| `--color-yt-music` | `#FF0000` | `#CC0000` | `#FF0000` |

---
