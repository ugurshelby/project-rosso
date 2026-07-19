# Rosso — Recap & Journey Katmanı (anlatı / narrative)

> **Kapsam:** `recap/*` içindeki **anlatı ekranları** + `journey/*`. Not: Recap *sayfası*
> Dashboard'a aittir; yalnız içindeki anlatı yüzeyleri bu katmandır.
> **Kimlik (§1.5):** **Fraunces bold italic** büyük başlıklar (`--font-fraunces`, 700-900,
> "anlatıcı sesi") · Dashboard paleti + görsel-ağır kartlar.
> **Önce oku:** `shared-foundations.md`.

**Katman-özel kurallar:**
- **Fraunces yalnız burada** (+ marketing tek imza kelime): anlatı serifi dashboard'un
  veri yüzeylerine **sızmaz**. Font rolleri → `shared-foundations.md` §3.
- **Entity link istisnası:** recap & journey anlatı yüzeylerinde track/sanatçı adları
  linklenmez (anlatı akışı link gürültüsüyle bölünmez) — bkz. `dashboard.md` §6.3d.
- Aşağıdaki §8.1c (progressive blur) ve §8.3 (sayfa reveal) bu katmanın anlatı ritmini
  kurar. **§8.3 marketing Hero Reveal'i de içerir** (paylaşımlı blok; marketing.md buraya işaret eder).

---

### 8.1c Progressive Blur — görsel üstü metin (2026-07-16, kanonik uygulamalar)

Görsel + üstüne metin kompozisyonlarında kontrast **progressive blur + hizalı
gradyan** ile garanti edilir (`backdrop-filter: blur` + `mask-image: linear-gradient`).
Kanonik uygulamalar: `vibe-card-hero` (taste sahnesi), `public-profile-view`
galeri dots scrim'i. Yenisini eklerken: blur başlangıcı ile gradyanın opaklaşma
noktası hizalı olmalı (sert çizgi yasak), metin alt padding'i sıkı tutulur.
Kaynak teknik: `docs/design/design-techniques/progressive-blur-card-design.md`.


### 8.3 Sayfa Reveal Animasyonları (kanonik — commit 84ad4ed)

**Hero Reveal (marketing landing):**
- `HeroReveal` izole client bileşeni, 6 hero bölümü `delay: 0 → 0.30s` kaskad
- Spring: `{ stiffness: 280, damping: 36 }` — landing için biraz yavaş/ağır
- `initial: { opacity: 0, y: 18 }` → `animate: { opacity: 1, y: 0 }`

**Stagger Reveal (recap / veri sayfaları):**
- `StaggerReveal` + `StaggerItem` izole client bileşenleri
- `staggerChildren: 0.07s`, `delayChildren: 0.04s`
- Item spring: `{ stiffness: 300, damping: 38 }`
- `initial: { opacity: 0, y: 14 }` — daha sıkı (data sayfası ritmi)

Her iki durumda `prefers-reduced-motion` aktifse static render, animasyon sıfırlama.


