# Design — Otorite Haritası

> Bu klasör iki katmandan oluşur: **Rosso'ya özgü** kararlar (üstte, her zaman
> kazanır) ve **proje-agnostik referans kütüphanesi** (altta, Efendim'in diğer
> projeleriyle de paylaşılır — Apex, FinPilot, EVEREST, Obsession, The Origin).
> Çelişki olursa Rosso'ya özgü katman kazanır; referans kütüphanesi sadece
> destekler/somutlaştırır.

## 0. Rosso'ya Özgü (her zaman önce buraya bak)

| Kaynak | Rol | Ne zaman okunur |
|---|---|---|
| [`rosso-design-system.md`](rosso-design-system.md) | Rosso özgü token, Bento, motion, istisnalar | Her UI değişikliği |
| [`foundations/web.md`](foundations/web.md) | Web UX giriş noktası (otorite sırası) | Web bileşenleri |
| [`foundations/mobile.md`](foundations/mobile.md) | Mobil UX giriş noktası (otorite sırası) | Mobil bileşenler |
| [`foundations/master-architecture.md`](foundations/master-architecture.md) | Genel design system mimarisi | Sistem düzeyi kararlar |
| [`foundations/mobile-principles.md`](foundations/mobile-principles.md) | Mobil UI/UX ilkeleri | Mobil foundation |
| [`tokens/colour-palettes.md`](tokens/colour-palettes.md) | Token haritası, palet listesi | Renk kararı |
| [`styles/`](styles/) | Stil rehberleri (bento, brutalist, glassmorphism, …) | Stil seçimi |
| [`references/images/`](references/images/) | Grid / spacing karşılaştırma görselleri | Platform farkı |
| [`references/ui-referans-ekran-spec.md`](references/ui-referans-ekran-spec.md) | stats.fm · makromusic · Spotify ekran referansı → Rosso çıkarımı | Faz 3 referans analizi |
| [`references/60-30-10-renk-kurali.md`](references/60-30-10-renk-kurali.md) | 60:30:10 kuralı — Samurai Jack örnekleri + Rosso sayfa denetimi | Renk/oran kararı, squint testi |
| [`references/mindmaps/`](references/mindmaps/) | Web / mobil zihin haritaları | Yapı kararı |
| [`research/tasarim-ilkeleri-research.md`](research/tasarim-ilkeleri-research.md) | Tasarım ilkeleri araştırması | Derinlemesine referans |

**Öncelik:** `rosso-design-system.md` → `foundations/` → `tokens/` → `styles/`.

---

## 1. Proje-Agnostik Referans Kütüphanesi

> Efendim'in birden fazla projesinde ortak kullanılan, stilden bağımsız
> tasarım bilgisi. Rosso'ya özgü hiçbir şeyle çelişmez — çelişirse §0 kazanır.

| Katman | Kaynak | Rol |
|---|---|---|
| Taban ilkeler | [`universal-design-principles.md`](universal-design-principles.md) | Hiyerarşi, bilişsel yük, sistemleştirme, tutarlılık, erişilebilirlik, geri bildirim, kısıtlama disiplini — hangi stil seçilirse seçilsin geçerli |
| Premium dil | [`premium-design-philosophy.md`](premium-design-philosophy.md) | Az gürültü, hassasiyet, altın oran, sınırlı palet |
| Skill seçimi | [`tasarim-skilleri-rehberi.md`](tasarim-skilleri-rehberi.md) | Claude Code tasarım skill'lerinin ne zaman/nasıl kullanılacağı |
| Tipografi | [`typography/cinematic-fonts-reference.md`](typography/cinematic-fonts-reference.md) | Editorial/premium display font koleksiyonu |
| Teknik | [`design-techniques/loading-states-process-feedback.md`](design-techniques/loading-states-process-feedback.md) | Skeleton + işlem geri bildirimi (drag, progress, retry) |
| Teknik | [`design-techniques/progressive-blur-card-design.md`](design-techniques/progressive-blur-card-design.md) | Görsel üzerine metin: progressive blur + gradient fill kontrastı |
| Sistem kurulumu | [`systems/design-system-kurulum-rehberi.md`](systems/design-system-kurulum-rehberi.md) | Sıfırdan kurulum (5 adım) + mevcut projeye retrofit |
| Sistem kurulumu | [`systems/web-design.md`](systems/web-design.md) | Web UX jenerik kaynak (bilgi yoğunluğu, 12 kolon, DO/DON'T) |
| Sistem kurulumu | [`systems/mobile-design.md`](systems/mobile-design.md) | Mobil UX jenerik kaynak (thumb zone, 4 kolon, 8pt, DO/DON'T) |
| Stil kitabı | [`styles/`](styles/) | 10 estetik dilin production-grade spesifikasyonu (Brutalist, Neo-Brutalism, Minimalism, Glassmorphism, Neumorphism, Swiss, Dark Mode First, Bento Grid, Card-Based, Editorial) |

### Karar Tablosu (Referans Kütüphanesi)

| Görev / Durum | Bakılacak dosya(lar) |
|---|---|
| "Premium/lüks hissettirsin" isteniyor | `premium-design-philosophy.md` |
| Hangi Claude Code tasarım skill'ini kullanmalıyım? | `tasarim-skilleri-rehberi.md` |
| Başlık/display fontu seçimi (editorial, cinematic) | `typography/cinematic-fonts-reference.md` |
| Sayfa/bileşen yüklenirken ne gösterilmeli | `design-techniques/loading-states-process-feedback.md` |
| Görsel üzerine metin, kontrast sorunu var | `design-techniques/progressive-blur-card-design.md` |
| Yeni bir projede design token/sistem kurmam gerekiyor | `systems/design-system-kurulum-rehberi.md` |
| Web UX kararı (grid, container width, hover/focus) — Rosso dışı jenerik | `systems/web-design.md` |
| Mobil UX kararı (thumb zone, touch target) — Rosso dışı jenerik | `systems/mobile-design.md` |
| Brutalist / Neo-Brutalist bir arayüz | `styles/Brutalist UI Design System...md`, `styles/Neo-Brutalism...md` |
| Minimalist / sade bir arayüz | `styles/Minimalism Design System...md` |
| Glassmorphism / frosted glass efekt | `styles/Glassmorphism Design System...md` |
| Neumorphism / soft-UI | `styles/Neumorphism...md` |
| Swiss / uluslararası tipografik stil | `styles/Swiss Design System...md` |
| Dark-mode-first bir proje kuruyorum | `styles/Dark Mode First Design...md` |
| Bento grid / modüler kart düzeni | `styles/Bento Grid Design System...md` |
| Kart bileşeni anatomisi | `styles/Card-Based UI System...md` |
| Anlatı-odaklı / editorial bir site | `styles/Editorial UI Design System...md` |

**Çelişki kuralı:** Bu katman içinde bir dosya diğeriyle çelişirse (örn. iki
farklı 8pt grid tanımı), çelişki bu README'de değil ilgili iki dosyanın
kendisinde çözülür — ama gerekirse buraya "hangisi öncelikli" notu düşülür.

---

## 2. Bu Dosyayı Güncel Tutma

`docs/design/`'e yeni bir dosya eklendiğinde: ilgili tabloya (§0 Rosso-özgü ya
da §1 referans kütüphanesi) bir satır eklenir. Atlanmaz — güncel olmayan bir
README, klasörü yeniden kaybolunacak bir yığın haline getirir.
