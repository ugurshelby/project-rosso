# Skill Haritası — Rosso

> **Amaç:** Görev türüne göre hangi skill'in yükleneceğini tanımlar.
> Skill dosyaları `local/skills/<isim>/SKILL.md` altındadır; bu belge yalnızca indekstir.
>
> **Kural:** Skill'ler ihtiyaç anında yüklenir — `project rules`'ye kopyalanmaz.

---

## Tetikleyici → Skill

### ★ iOS hissi / Apple tasarım dili — ÖNCELİKLİ

| Görev | Skill |
|---|---|
| **iOS hissi · fluid arayüz · spring motion · materyal/derinlik** | **`apple-design`** ⭐ |
| Tek bir animasyonu sıfırdan kurma | `animate` |
| Mevcut motion'ı eleştirme / denetleme | `review-animations`, `improve-animations` |
| "Şu zıplama efektinin adı ne?" | `animation-vocabulary` |
| UI cilası, görünmez detaylar | `emil-design-eng` |
| Animasyon fırsatı arama (kod tabanında) | `find-animation-opportunities` |
| Toast / bildirim (Sonner) | `ask-sonner` |

> **`apple-design` neden yıldızlı (2026-08-13, Efendim'in talimatı):**
> *"asıl istediğim iOS hissi, apple design language."* Bu skill Rosso'nun
> **frontend varsayılan dili** oldu — dashboard, sosyal, journey, playlists
> ve mobil turlarında bu skill yüklenerek çalışıldı. Bir UI işine
> başlarken katman `design.md`'sinden SONRA ilk bakılacak yer burasıdır.
>
> İçerik özeti: response (pointer-down'da geri bildirim) · 1:1 direct
> manipulation · **interruptibility** (en kritik ilke) · spring
> parametreleri (`damping 1.0` varsayılan, bounce yalnız momentum
> taşındığında) · velocity handoff · momentum projeksiyonu ·
> rubber-banding · materyal & derinlik (`backdrop-filter` katmanları) ·
> boyuta bağlı tipografi (tracking/leading) · reduced-motion.

### Genel tasarım

| Görev | Skill |
|---|---|
| Yeni bileşen / sıfırdan UI | `high-end-visual-design` |
| Tasarım review / denetim | `ui-ux-pro-max` |
| Mevcut sayfayı premium'a çekme | `redesign-existing-projects` |
| Estetik yön / "templated değil" | `frontend-design`, `design-taste-frontend` |
| GSAP motion + editorial | `gpt-taste` |
| Data-heavy dashboard / brutalist | `industrial-brutalist-ui` |
| Temiz minimal arayüz | `minimalist-ui` |
| Web / mobil referans görsel | `imagegen-frontend-web`, `imagegen-frontend-mobile` |
| Görselden kod | `image-to-code` |
| Marka kimliği | `brandkit` |
| Hızlı prototip | `prototype` |
| UI kütüphanesi seçimi | `pick-ui-library` |

### Teknik

| Görev | Skill |
|---|---|
| React / Next perf, bundle | `react-best-practices`, `composition-patterns` |
| Supabase (DB, Auth, RLS, migration) | `supabase`, `supabase-postgres-best-practices` |
| Placeholder'sız tam dosya çıktısı | `full-output-enforcement` |

---

## Görsel doğrulama — skill değil, BETİK

| Araç | Ne yapar |
|---|---|
| `scripts/sayfa-goruntusu.mjs` | Canlı/yerel siteye giriş yapıp sayfayı **viewport viewport** kaydeder |

```bash
MSYS_NO_PATHCONV=1 node scripts/sayfa-goruntusu.mjs --rota /journey,/playlists
```

- Cihazlar: desktop 1920×1080 · tablet 1024×1366 · mobil 430×932 (zoom %100)
- Kimlik `.env.local` → `ROSSO_EMAIL` / `ROSSO_PASSWORD`
- Çıktı `scripts/` klasörü altına atılır ve test bitiminde temizlenir (`.gitignore` kapsamındaydı)
- ⚠ Git Bash'te `MSYS_NO_PATHCONV=1` şart — yoksa `/journey` Windows
  yoluna çevrilir

> **Neden `fullPage` değil:** Playwright'ın tek uzun görüntüsü kimsenin
> gördüğü şey değildir — sticky başlıklar tek yerde donar, `100dvh`
> bölümler ezilir. Bu betik gerçek viewport'ta gerçek scroll yapar.
>
> ⚠ **Bu araç bir tasarım turunun parçasıdır, süs değil.** 2026-08-13
> Journey/Playlists turunda build+test+type-check ÜÇÜ DE yeşilken üç
> görsel kusur yalnız kareler incelenerek yakalandı (tekrar eden sayı,
> kaybolan `%` işareti, yarım kalan hero dokusu). Bkz.
> `logs/2026-08-13.md` → FAZ SİNEMATİK.

---

Skills repoda yoksa global skill dizinlerine bak; yine yoksa görevi skillsiz sürdür.
