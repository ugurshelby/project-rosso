---
name: rosso-frontend
description: Rosso'nun frontend/UI işi için tek tasarım otoritesi ve katman router'ı. Her Rosso web/mobil UI değişikliği, komponent, landing/dashboard/recap/journey/admin ekranı, renk/tipografi/motion kararı öncesi kullan. Rosso DÖRT UI katmanı taşır (Marketing / Dashboard / Recap&Journey / Admin) ve bunlar birbirine sızmaz — bu skill önce "hangi katmandasın?" diye sorar, sonra doğru referans dosyasına yönlendirir. Estetik kaynak yalnızca Rosso'nun kendi design-system'idir; genel "taste" şablonu değildir.
---

# Rosso Frontend — Katman Router'ı & Tasarım Otoritesi

> Bu skill Rosso'ya **özeldir**. Genel bir "premium UI" şablonu dayatmaz; Rosso'nun
> kendi tasarım anayasasına yönlendirir. Estetiği bu dosya icat etmez — otorite
> `docs/design/`'tır.

## Ne zaman
Rosso'da **herhangi** bir frontend/UI işine dokunmadan önce: yeni komponent, sayfa,
landing/dashboard/recap/journey/admin ekranı; renk, tipografi, spacing, motion,
yüzey, erişilebilirlik kararı; ya da mevcut UI'ın yükseltilmesi.

## Adım 1 — HANGİ KATMANDASIN? (önce bunu belirle)

Rosso tek marka, ama **dört ayrı yüzey kişiliği** taşır. Her katman aynı 60:30:10
ve 8pt disiplinine uyar; ayrışma **ton + tipografi imzasıyla** kurulur (`rosso-design-system.md` §1.5):

| Katman | Kapsam | Tipografi imzası | Renk kimliği |
|---|---|---|---|
| **Marketing** | landing, pricing, blog, help | Archivo display + **tek** serif-italik imza kelime (`.leadEmphasis`) | Amber accent, sıcak charcoal — davetkâr |
| **Dashboard** (çapa) | dashboard, taste, playlists, data, settings, sosyal | Archivo + Hanken + Geist Mono — DEĞİŞMEZ referans | Amber accent, nötr Hi-Fi |
| **Recap & Journey** (anlatı) | recap/*, journey | **Fraunces bold italic** büyük başlıklar (`--font-fraunces`, 700-900) — "anlatıcı sesi" | Dashboard paleti + görsel-ağır kartlar |
| **Admin** (operasyon) | `apps/admin` (ayrı servis) | Sans + mono eyebrow | **Ops-teal accent (#56B6C2)** + mavi-tonlu soğuk charcoal + gerçek semantik renkler — `admin-theme.css` |

**Kurallar:**
1. Anlatı serifi dashboard'a **sızmaz** — veri yüzeylerinde grotesk kalır.
   Marketing'de yalnız tek vurgu kelimesi (yaygınlaştırma = vurgu enflasyonu).
2. Admin, ürün amber'ini **hiç kullanmaz** — "yanlışlıkla üründe miyim?"
   karışıklığı sıfır olmalı. Ters yönde de geçerli: ops-teal üründe kullanılmaz.
3. Yeni bir sayfa hangi katmana aitse o katmanın imzasını alır; **katman
   belirsizse Dashboard (çapa) varsayılır.** (Recap *sayfası* Dashboard'a aittir;
   yalnız `recap/*` içindeki anlatı ekranları + `journey/*` = Recap&Journey.)

## Adım 2 — DOĞRU DOSYAYI OKU

**Her zaman önce** `references/shared-foundations.md` (katman-üstü taban), **sonra** katmanın dosyası:

| Katman | Oku |
|---|---|
| Hepsi (önce) | `references/shared-foundations.md` — §0 öncelik, §1 vibe, §2 renk/token, §3 tipografi rolleri, §4.1 8pt, §5 Liquid Glass, §6.0/6.1 buton, §6.4 source, §7 a11y, §8 motion tabanı, §10 state, §11 mimari, PR listesi |
| Marketing | `references/marketing.md` |
| Dashboard | `references/dashboard.md` — Bento, yoğunluk modları, navbar, formlar, müzik bileşenleri, agentic |
| Recap & Journey | `references/recap-journey.md` — Fraunces anlatı, progressive blur, sayfa reveal |
| Admin | `references/admin.md` — ops-teal, soğuk charcoal, gerçek semantik; amber/Fraunces/ritüel YOK |

## Otorite sırası (kesin)
1. **`docs/design/rosso-design-system.md`** — **CANLI kanonik kaynak** (kod ile senkron, tek doğruluk kaynağı). Çelişkide bu kazanır.
2. `docs/design/README.md` — `docs/design/` haritası.
3. Bu skill'in `references/*.md` dosyaları — yukarıdaki dokümanın katmanlara **birebir bölünmüş** çalışma kopyası. `docs/design/`'a erişemediğinde bunları oku; canlı doküman ile ayrışırsa **canlı doküman geçerlidir**.

## Hızlı çapalar (detay → shared-foundations.md)
- **Dark-first.** Saf siyah/beyaz yasak; charcoal + off-white.
- **60-30-10 + tek accent:** ürün `--color-accent: #F59E0B` (amber), admin ops-teal `#56B6C2`. Bir viewport'ta tek "bağıran" birincil vurgu.
- **Renk = yalnız CSS token.** Bileşende hardcoded hex yasak.
- **Tipografi rolleri katı:** Archivo (display) · Hanken Grotesk (body) · Geist Mono (sayı/teknik, tabular) · **Fraunces** (YALNIZ recap/journey + marketing tek imza kelime).
- **8pt iskelet** her zaman; asimetrik Bento; **3 eşit kart yasağı**; Canvas vs Index yoğunluk modu.
- **Yüzey:** Liquid Glass; her bileşen çerçevelenir (border/separator).
- **Motion:** Framer Motion `layoutId` pill; kanonik spring `{ type:'spring', stiffness:380, damping:34 }`; `prefers-reduced-motion`'a saygı.
- **`text-transform: uppercase` yasak** (marka istisnaları hariç). Tüm butonlar `--radius-md`.
- **Erişilebilirlik pazarlık konusu değil.** **"AI slop" / generic template hissi yok.**

## Yöntem (estetik-nötr — nasıl yaklaşılır)
> Bir *süreç*tir, zevk değil. NE'ye dönüşeceğinin cevabı her zaman yukarıdaki katman + design-system'dir.

Mevcut UI'ı yükseltirken (brownfield — Rosso'nun varsayılan durumu):
1. **Keşfet (Scan):** İlgili kodu oku. Framework, styling (Tailwind sürümünü `package.json`'dan doğrula), mevcut token/desenleri çıkar. Yeni kütüphane eklemeden önce kontrol et.
2. **Teşhis (Diagnose):** Mevcut hâli **o katmanın** kurallarına karşı denet. Sapmaları listele — henüz düzeltme.
3. **Uygula (Fix):** Mevcut stack ile küçük ve odaklı düzeltmeler. Sıfırdan yazma; olanı iyileştir. Fonksiyonu bozma — her değişiklikten sonra doğrula (build/test).

Düşük risk → yüksek etki sırası: token/renk tutarlılığı → tipografi rolleri →
hover/active/focus → layout & 8pt → generic desen değişimi → loading/empty/error →
son cila. **Güvenlik:** stack migrasyonu yapma; fonksiyonu kırma; büyük refactor'dan
önce dur ve sor (sıfır regresyon).

## Bilinçli devre dışı
Eski `.claude/skills/` frontend/dizayn skill'leri (`design-taste-frontend`,
`gpt-taste`, `high-end-visual-design`, `industrial-brutalist-ui`, `minimalist-ui`,
`stitch-design-taste`, `image-to-code`, `imagegen-frontend-*`, `brandkit`,
`ui-ux-pro-max`, `redesign-existing-projects`) **kullanımdan kaldırıldı**
(`archive/skills-eski/`). Rosso'da kullanılmamışlardı, birbirleriyle çelişiyorlardı
ve bazıları design-system ile doğrudan çakışıyordu. Rosso frontend işi için tek
geçerli kaynak bu skill + `docs/design/`'tır.
