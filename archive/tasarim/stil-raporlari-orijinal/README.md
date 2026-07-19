# `styles/` — Stil Rehberi İndeksi

Bu klasörde **10** production-grade stil spesifikasyonu var. Dosya adları kaynak
başlıklarıyla korunmuştur.

| Stil | Dosya | Kısa içerik |
|---|---|---|
| Bento Grid | `Bento Grid Design System_ A Production-Grade Framework for Modular UI.md` | Modüler tile grid, spatial weight |
| Brutalist | `Brutalist UI Design System_ A Technical and Strategic Framework.md` | Ham kontrast, “materials as found” |
| Card-Based | `Card-Based UI System_ Professional Design Specification.md` | Kart anatomisi, chunking, a11y |
| Dark Mode First | `Dark Mode First Design_ A Production-Grade System Specification.md` | Koyu-tema mimarisi, luminance |
| Editorial | `Editorial UI Design System_ The Architecture of Narrative Experience.md` | Anlatı, tipografi hakimiyeti |
| Glassmorphism | `Glassmorphism Design System_ Technical Specification.md` | Frosted glass, blur, alpha |
| Minimalism | `Minimalism Design System_ A Production-Grade Specification.md` | Negatif alan, sade hiyerarşi |
| Neo-Brutalism | `Neo-Brutalism Design System_ A Technical Specification.md` | Kalın outline, hard shadow |
| Neumorphism | `Neumorphism_ A Comprehensive Design System Specification.md` | Soft UI, çift gölge (a11y uyarılı) |
| Swiss | `Swiss Design System (International Typographic Style).md` | Grid, objektif tipografi |

**Rosso otoritesi:** Stil ilhamı buradan; ürün kuralları → [`../rosso-design-system.md`](../rosso-design-system.md).  
**Üst dizin haritası:** [`../README.md`](../README.md).

---

> ⚠️ **Rosso ile ÇELİŞEN stiller — yalnızca karşıt-örnek/ilham, hiçbir ekrana UYGULAMA:**
>
> Aşağıdaki üç stil Rosso'nun kimliğiyle **doğrudan çelişir** ve **hiçbir Rosso
> ekranına uygulanmamalıdır.** Yalnızca "ne yapılmaz" bilinci ve tarihsel arşiv
> için tutuluyorlar:
>
> - **Brutalist** — ham kontrast, "zero-radius" eğilimi. Rosso: `--radius-md` +
>   Liquid Glass yumuşak yüzey. ÇELİŞİR.
> - **Neo-Brutalism** — kalın outline, hard shadow. Rosso: ince iç kenarlık +
>   yumuşak `box-shadow`. ÇELİŞİR.
> - **Neumorphism** — çift gölgeli soft-UI, düşük kontrast (WCAG riski). Rosso:
>   erişilebilirlik pazarlık konusu değil (§7). ÇELİŞİR.
>
> Rosso ile **uyumlu** ilham kaynakları: Dark Mode First, Glassmorphism, Bento Grid,
> Card-Based, Editorial. Her hâlükârda son söz → `rosso-design-system.md`.
