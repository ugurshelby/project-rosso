---
name: rosso-frontend
description: Rosso'nun frontend/UI işi için tek tasarım otoritesi. Her Rosso web/mobil UI değişikliği, komponent, landing/dashboard/recap/journey ekranı, renk/tipografi/motion kararı öncesi bunu kullan. Estetik kaynak YALNIZCA Rosso'nun kendi design-system'idir (dark-first, amber accent, Archivo+Hanken+Fraunces+Geist Mono, 8pt, Liquid Glass, Framer Motion layoutId). Genel "taste" şablonu DEĞİL — Rosso'ya özgü.
---

# Rosso Frontend — Tasarım Otoritesi

> Bu skill Rosso'ya **özeldir**. Genel bir "premium UI" şablonu dayatmaz; Rosso'nun
> kendi tasarım anayasasına yönlendirir. Estetiği bu dosya icat etmez — otorite
> `docs/design/`'tır.

## Ne zaman
Rosso'da **herhangi** bir frontend/UI işine dokunmadan önce: yeni komponent, sayfa,
landing/dashboard/recap/journey ekranı; renk, tipografi, spacing, motion, yüzey,
erişilebilirlik kararı; ya da mevcut UI'ın yükseltilmesi.

## Otorite sırası (kesin)
1. **`docs/design/README.md`** — `docs/design/` haritası; ne nerede.
2. **`docs/design/rosso-design-system.md`** — **CANLI kanonik kaynak** (kod ile senkron, tek doğruluk kaynağı). Çelişkide bu kazanır.
3. **`references/design-system.md`** (bu skill içinde) — yukarıdaki dosyanın **birebir paketlenmiş kopyası**. `docs/design/`'a erişemediğinde bunu oku. Canlı doküman ile ayrışırsa **canlı doküman geçerlidir**.

> UI işine başlamadan önce `references/design-system.md`'yi (veya canlı `docs/design/rosso-design-system.md`'yi) **oku**. Aşağıdaki çapalar yalnızca hatırlatmadır; kural ve değerlerin tamamı orada.

## Hızlı çapalar (detay → references/design-system.md)
- **Dark-first.** Saf siyah/beyaz yasak; charcoal + off-white.
- **60-30-10 + tek accent:** `--color-accent: #F59E0B` (amber) tek kaynak. Bir viewport'ta "bağıran" tek birincil vurgu.
- **Renk = yalnız CSS token.** Bileşende hardcoded hex yasak.
- **Tipografi rolleri katı:** Archivo (display) · Hanken Grotesk (body) · Geist Mono (sayı/teknik, tabular) · **Fraunces** (YALNIZ recap/journey anlatı + marketing tek imza kelime). Anlatı serifi veri yüzeylerine sızmaz.
- **8pt iskelet** her zaman; asimetrik Bento; **3 eşit kart yasağı**; Canvas vs Index yoğunluk modu.
- **Yüzey:** Liquid Glass (dolgu + iç kenarlık + yumuşak gölge), skeuomorphic press. Her bileşen çerçevelenir (border/separator).
- **Motion:** Framer Motion `layoutId` pill; kanonik spring `{ type:'spring', stiffness:380, damping:34 }`. Amaçsız/kalıcı animasyon yok; `prefers-reduced-motion`'a saygı.
- **`text-transform: uppercase` yasak** (marka istisnaları hariç).
- **Tüm butonlar `--radius-md`** (pill nav/badge için `--radius-full`).
- **Erişilebilirlik pazarlık konusu değil:** WCAG kontrast, 44px dokunmatik hedef, görünür focus, renk+ikon+metin.
- **"AI slop" / generic template hissi kesinlikle yok.**

Değerler, hex kodları, komponent spec'leri, motion sabitleri ve PR öncesi tam
kontrol listesi için **references/design-system.md**'deki ilgili bölüme bak
(Bölüm 2 renk/token, 3 tipografi, 4 layout, 5 yüzey, 6 bileşen, 7 a11y, 8 motion,
ve sonundaki "Hızlı Kontrol Listesi").

## Yöntem (estetik-nötr — nasıl yaklaşılır)
> Bu bölüm bir *süreç*tir, bir zevk değil. NE'ye dönüştürüleceğinin cevabı her
> zaman yukarıdaki design-system'dir; buradaki adımlar yalnızca NASIL çalışılacağıdır.

**Mevcut UI'ı yükseltirken (brownfield — Rosso'nun varsayılan durumu):**
1. **Keşfet (Scan):** İlgili kodu oku. Framework, styling yöntemi (Tailwind sürümü — v3/v4 `package.json`'dan doğrula), mevcut token/desenleri çıkar. Yeni kütüphane import etmeden önce `package.json`'ı kontrol et.
2. **Teşhis (Diagnose):** Mevcut hâli design-system'e karşı denet. Sapmaları (yanlış token, eksik state, çelişen radius/tipografi, generic desen) **listele** — henüz düzeltme.
3. **Uygula (Fix):** Mevcut stack ile, **küçük ve odaklı** düzeltmeler. Sıfırdan yeniden yazma; olanı iyileştir. Fonksiyonu bozma — her değişiklikten sonra doğrula (build/test).

**Düşük risk → yüksek etki sırası (öneri):** önce token/renk tutarlılığı → tipografi
rolleri → hover/active/focus state'leri → layout & 8pt spacing → generic desen
değişimi → loading/empty/error state'leri → son cila. En riskli işi en sona bırak.

**Güvenlik kapıları:** stack/framework migrasyonu yapma; mevcut fonksiyonu kırma;
büyük refactor'a kaymadan önce dur ve sor (CURSOR.mdc / CLAUDE.md brownfield ilkesi
— sıfır regresyon).

## Bilinçli devre dışı
Eski `.claude/skills/` frontend/dizayn skill'leri (`design-taste-frontend`,
`gpt-taste`, `high-end-visual-design`, `industrial-brutalist-ui`, `minimalist-ui`,
`stitch-design-taste`, `image-to-code`, `imagegen-frontend-*`, `brandkit`,
`ui-ux-pro-max`, `redesign-existing-projects`) **kullanımdan kaldırıldı**
(`archive/skills-eski/`). Rosso'da kullanılmamışlardı, birbirleriyle çelişiyorlardı
ve bazıları design-system ile doğrudan çakışıyordu (örn. `industrial-brutalist-ui`
radius/gölge/gradient yasağı; `design-taste-frontend` Fraunces yasağı). Rosso
frontend işi için tek geçerli kaynak bu skill + `docs/design/`'tır.
