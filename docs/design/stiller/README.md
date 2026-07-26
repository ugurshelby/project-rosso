# Stiller — Rosso Uygulama Rehberleri

> **Ne bunlar?** Her dosya bir tasarım stilini **Rosso'da tam gücüyle
> uygulatmak** için yazılmış uygulama rehberi. Akademik rapor değil:
> somut değer + kopyalanabilir CSS + varyasyonlar + DO/DON'T.
>
> **Tam güç kuralı (Efendim, 2026-07-20):** *"Her dizayn stilini
> yansıtabilmemiz lazım, aksi halde kullanmamızın anlamı yok. Ben zaten
> 'ya burada glassmorphism istiyordum, çok glassmorphism olmuş' demem."*
> → Dosya stili kısıtlamaz; **dozu Efendim seçer, biz tam uygularız.**
> Her dosyada **Varyasyonlar** bölümü var: hafif → orta → tam güç.
>
> Orijinal araştırma raporları: `archive/tasarim/stil-raporlari-orijinal/`

---

## Hangi katmanda hangi stil?

| Stil | Dashboard | Recap&Journey | Admin | Landing | Mobil |
|---|---|---|---|---|---|
| [Bento Grid](bento-grid.md) | **%50** | Journey blokları | %20 | %20 | %20 |
| [Card-Based](card-based.md) | %30 | — | %30 | — | **%50** |
| [Glassmorphism](glassmorphism.md) | %20 | %20 | ⛔ | nav | ölçülü |
| [Editorial](editorial.md) | — | **%50** | — | **%50** | — |
| [Dark Mode First](dark-mode-first.md) | ✓ | %30 | ✓ | %30 | %30 |
| [Minimalism](minimalism.md) | ayarlar | — | **%60** | hukuki | — |
| [Brutalist](brutalist.md) | — | `.tag` | %10 | — | — |
| [Swiss](swiss.md) | ızgara | ✓ | — | bölüm | — |
| [Neo-Brutalism](neo-brutalism.md) | ⚠ kullanılmıyor | | | aday | |
| [Neumorphism](neumorphism.md) | ⛔ **YASAK** | ⛔ | ⛔ | ⛔ | ⛔ |

---

## Kullanım kuralı

1. Önce **katmanın design.md**'sini oku (`../katmanlar/`) — o bağlayıcıdır.
2. Katmanın stil karmasında hangi stiller varsa **o dosyaları** oku.
3. Stil adı geçen her işte (bento, glassmorphism, swiss, editorial…) ilgili
   dosya **okunur** — project rules kuralı.
4. Uygula, sonra `rosso-frontend` müfettişiyle denetle.

**Çelişki sırası:** kod > katmanın design.md'si > `rosso-kimligi/` > bu dosyalar
> genel skiller.
