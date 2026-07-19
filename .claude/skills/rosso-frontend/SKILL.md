---
name: rosso-frontend
description: Rosso frontend işlerinin MÜFETTİŞİ. Bir UI işi bittikten SONRA çalıştır — yapılan işin ait olduğu katmanın design.md anayasasına uyup uymadığını denetler. Estetik dayatmaz, üretim yapmaz; denetler ve sapmaları raporlar. Ayrıca iş BAŞLARKEN "hangi katmandayım, hangi design.md'yi okumalıyım" sorusunu cevaplar. Genel tasarım skilleri (ui-ux-pro-max, design-taste-frontend, high-end-visual-design vb.) SERBESTÇE kullanılır — bu skill onları engellemez, çıktılarını Rosso kimliğine göre denetler.
---

# Rosso Frontend — Müfettiş

> **Rolüm değişti (2026-07-20).** Eskiden "tek otorite / router" idim ve diğer
> tasarım skillerini *"bilinçli devre dışı"* ilan etmiştim. Bu yanlıştı ve
> frontend kalitesini düşürdü — Efendim fark etti. Artık **estetiği ben
> tanımlamıyorum**: onu `docs/design/katmanlar/*.md` tanımlar. Ben denetlerim.

## Ne zaman çalıştırılırım

| Aşama | Görevim |
|---|---|
| **İş BAŞLARKEN** | "Hangi katmandasın?" → doğru `design.md`'ye yönlendir |
| **İş BİTTİĞİNDE** | Denetim listesini çalıştır, sapmaları raporla |

Arada değil — arada serbestsin. `ui-ux-pro-max`, `design-taste-frontend`,
`high-end-visual-design`, `frontend-design`, `redesign-existing-projects`,
`react-best-practices`, `accesslint-*` ve diğerlerini **göreve göre serbestçe
kullan.** Hepsi canlı ve kullanılabilir.

---

## Adım 1 — Hangi katmandasın?

| Katman | Kapsam | ★ Oku (BAĞLAYICI) |
|---|---|---|
| **Dashboard** (çapa) | `/dashboard`, `/taste`, `/playlists`, `/data`, `/settings/*`, `/recap` **liste**, `/track`, `/artist` + sosyal (`/discover`, `/messages`, `/u/*`, `/profile`) | `docs/design/katmanlar/dashboard-design.md` |
| **Recap & Journey** | `/recap/[period]` story **ekranları**, `/journey` | `docs/design/katmanlar/recap-journey-design.md` |
| **Admin** | `apps/admin` | `docs/design/katmanlar/admin-design.md` |
| **Landing** | `/`, `/pricing`, `/blog`, `/help`, hukuki, `/login`, `/register` | `docs/design/katmanlar/landing-design.md` |
| **Mobil** | `apps/mobile` (Expo) | `docs/design/katmanlar/mobil-design.md` |

**Katman belirsizse → Dashboard varsayılır.**
⚠ En sık karışan sınır: `/recap` **liste sayfası Dashboard'dur**; yalnız
`/recap/[period]` içindeki story ekranları anlatı katmanıdır.

## Adım 2 — Destek dosyaları

- Katmanın **stil karması** hangi stilleri sayıyorsa → `docs/design/stiller/<stil>.md`
- Token/palet/tipografi → `docs/design/rosso-kimligi/`
- Teknik (blur, loading) → `docs/design/teknik/`

## Adım 3 — Otorite sırası (çelişkide)

```
kod  >  katmanın design.md'si  >  rosso-kimligi/rosso-design-system.md
     >  stiller/*  >  genel skiller
```

**Skill çıktısı design.md ile çelişirse design.md kazanır.** Genel skiller
Rosso'yu bilmez; onların işi kaliteli üretim, kimliği korumak benim işim.

---

## DENETİM LİSTESİ (iş bitince çalıştır)

### A. Katman-üstü (her katmanda)

- [ ] **Token:** Hardcoded hex/px var mı? (`#F59E0B` ❌ → `var(--color-accent)` ✓)
- [ ] **8pt:** Boşluklar `--space-*` katı mı? "Göz kararı" 13px var mı?
- [ ] **Kontrast:** Gövde ≥4.5:1, büyük metin ≥3:1
- [ ] **Motion:** Yalnız `transform`/`opacity`? `prefers-reduced-motion` var mı?
- [ ] **Yatay scroll:** Hiçbir viewport'ta sayfa gövdesi yatay kaymıyor mu?
      (Geniş tablo kendi `overflow-x:auto` kabında)
- [ ] **Durumlar:** loading / empty / error tasarlandı mı?
- [ ] **Uppercase:** `text-transform: uppercase` var mı? (mono eyebrow hariç YASAK)
- [ ] **AI slop:** Kart-içinde-kart-içinde-kart? 3 eşit kart yan yana?
      Generic template hissi?
- [ ] **Neumorphism:** Zeminle aynı renkte + çift gölge öğe var mı? (YASAK)

### B. Katmana özel — sızma denetimi

| Sızıntı | Nereye giremez |
|---|---|
| **Bodoni Moda Italic** | Journey dışına |
| **Bebas Neue** | Sosyal ve anlatı yüzeylerine |
| **Archivo Black** display | Dashboard'a |
| **ops-teal `#56B6C2`** | Ürüne (yalnız Admin) |
| **ürün amber/garnet** | Admin'e |
| **`.leadEmphasis` italik imza** | Landing dışına |
| **algoritmik yorum cümlesi** | Recap & Journey'ye |

### C. Katmanın kendi listesi

Her `design.md`'nin sonunda **§12 Denetim** bölümü var — onu da çalıştır.

---

## Rapor biçimi

Denetim sonucunu şöyle ver:

```
DENETİM — <katman> katmanı
✅ Geçen: token kullanımı, 8pt, motion, durumlar
⚠  Sapma: <somut madde> → <dosya:satır> → <önerilen düzeltme>
⛔ İhlal: <kural> → <neden kritik>
```

Sapma yoksa bunu açıkça söyle. "Muhtemelen uygundur" deme — **kontrol et.**

---

## Yöntem — brownfield (Rosso'nun varsayılan durumu)

Mevcut UI'ı yükseltirken:

1. **Keşfet:** İlgili kodu oku. Tailwind sürümünü `package.json`'dan doğrula.
   Mevcut token/desenleri çıkar. Yeni kütüphane eklemeden önce kontrol et.
2. **Teşhis:** Mevcut hâli **o katmanın** design.md'sine karşı denetle.
   Sapmaları listele — henüz düzeltme.
3. **Uygula:** Küçük, odaklı düzeltmeler. Sıfırdan yazma; olanı iyileştir.
4. **Doğrula:** `type-check` · `lint` · `test` · `build` — **sıfır regresyon.**

**Öncelik (düşük risk → yüksek etki):** token/renk tutarlılığı → tipografi
rolleri → hover/active/focus → layout & 8pt → generic desen değişimi →
loading/empty/error → son cila.

**Güvenlik:** stack migrasyonu yapma · fonksiyonu kırma · büyük refactor'dan
önce dur ve sor.
