# Skill Haritası — Rosso

> **Amaç:** Görev türüne göre hangi skill'in yükleneceğini tanımlar.
> Skill dosyaları `local/skills/<isim>/SKILL.md` altındadır; bu belge yalnızca indekstir.
>
> **Kural:** Skill'ler ihtiyaç anında yüklenir — `project rules`'ye kopyalanmaz.

---

## Tetikleyici → Skill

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
| React / Next perf, bundle | `react-best-practices`, `composition-patterns` |
| Supabase (DB, Auth, RLS, migration) | `supabase`, `supabase-postgres-best-practices` |
| Placeholder'sız tam dosya çıktısı | `full-output-enforcement` |
| Kullanıcı-gözü ekran görüntüsü (`/screenshots`) | `screenshots` — Chrome DevTools MCP ile giriş yapıp sayfayı viewport dilimleri halinde çeker, `screenshots/<tarih>/` altına kaydeder |

Skills repoda yoksa global skill dizinlerine bak; yine yoksa görevi skillsiz sürdür.
