# Kayıp İçerik ve Kurtarma Durumu

> **Tarih:** 2026-06-29  
> `docs/` yeniden yapılandırması sırasında yedek olmayan untracked dosyalar kayboldu.
> `spotify zip/` içindeki kopyalar Oturum 29'da da temizlendi.

---

## Yeniden oluşturuldu (sentez / kısmi)

| Dosya | Not |
|---|---|
| `reference/platform-veri-yetenek-haritasi.md` | Spec'lerden yeniden yazıldı |
| `archive/2026-06-29-ui-audit.md` | Kısmi notlardan |
| `reference/saas-growth-strategy-research.md` | Marketing spec + genel SaaS ilkeleri |
| `workflows/plans/2026-06-28-taste-page-redesign.md` | Kod + planlardan çıkarım |

---

## Kurtarılamadı (yeniden yazılmalı veya dış kaynak)

| İçerik | Öneri |
|---|---|
| `design/styles/*.md` (10 stil rehberi) | Harici kaynaklardan veya tasarım skill çıktısından yeniden üret |
| `design/foundations/web.md` / `mobile.md` tam içerik | `rosso-design-system.md` §3–4 + foundation dosyalarına taşı |
| UI audit eksik ~60 satır | `archive/2026-06-29-ui-audit.md` checklist ile yeniden tur |
| Orijinal SaaS Growth tam makale | Harici araştırma yeniden |

---

## Otorite zinciri değişmedi

Kayıp dosyalar için güncel referanslar:

- Veri → özellik: `reference/veri-ozellik-kilit-haritasi.md`
- Spotify alanları: `reference/spotify-veri-yonergesi.md`
- Tasarım: `design/rosso-design-system.md`
- Export pipeline: `reference/export-zip-sistemi.md`

---

## Spotify zip arşivi

`platform-dev-docs/spotify zip/` yalnızca ham export + `spotify-data-tree.md` tutar.
Eski kopya MD'ler silindi; güncel metin `docs/specs/` ve `docs/vision/` altında.
