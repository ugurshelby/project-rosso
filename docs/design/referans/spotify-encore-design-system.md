# Spotify Encore Design System — Referans Arşivi

> **Kaynak:** Spotify Android APK'sından decode edilmiş `res/values/colors.xml`  
> **Tarih:** 2026-07-01  
> **Amaç:** Spotify ile ilgili gösterimler (widget, entegrasyon ekranı, platform karşılaştırması)
> için tasarım referansı. **Rosso'nun kendi token sistemi bağımsızdır** — bu dosya
> taklit için değil, Spotify surface'larında tutarlı görünmek gerektiğinde kullanılır.

---

## Temel Renk Token'ları (Encore Semantic Layer)

### Dark Mode — Base

| Token Adı | Hex | Kullanım |
|---|---|---|
| `dark_base_background_base` | `#121212` | Ana sayfa arka planı |
| `dark_base_background_elevated_base` | `#1f1f1f` | Kart, panel arka planı |
| `dark_base_background_elevated_highlight` | `#2a2a2a` | Hover durumu |
| `dark_base_background_elevated_press` | `#191919` | Press durumu |
| `dark_base_background_tinted_base` | `rgba(255,255,255,0.10)` | Şeffaf overlay |
| `dark_base_background_tinted_highlight` | `rgba(255,255,255,0.14)` | Hover overlay |
| `dark_base_text_base` | `#ffffff` | Ana yazı |
| `dark_base_text_subdued` | `#b3b3b3` | İkincil/yardımcı yazı |
| `dark_base_text_brightaccent` | `#1ed760` | Yeşil vurgu yazı |
| `dark_base_text_negative` | `#f3727f` | Hata yazısı |
| `dark_base_text_warning` | `#ffa42b` | Uyarı yazısı |
| `dark_base_text_announcement` | `#539df5` | Duyuru/info yazısı |
| `dark_base_essential_base` | `#ffffff` | İkon, border ana |
| `dark_base_essential_brightaccent` | `#1ed760` | Aksan rengi |
| `dark_base_essential_negative` | `#ed2c3f` | Hata durumu |
| `dark_base_essential_positive` | `#1ed760` | Başarı durumu |
| `dark_base_essential_subdued` | `#7c7c7c` | Soluk border/ikon |
| `dark_base_essential_warning` | `#ffa42b` | Uyarı ikonu |
| `dark_base_decorative_base` | `#ffffff` | Dekoratif çizgi/ayraç |
| `dark_base_decorative_subdued` | `#292929` | Soluk ayraç |

### Dark Mode — Bright Accent (CTA/Button)

| Token Adı | Hex | Kullanım |
|---|---|---|
| `dark_brightaccent_background_base` | `#1ed760` | Primary button arka planı |
| `dark_brightaccent_background_highlight` | `#3be477` | Button hover |
| `dark_brightaccent_background_press` | `#1abc54` | Button press |
| `dark_brightaccent_text_base` | `#000000` | Button üstü yazı |

### Light Mode — Base (karşılaştırma için)

| Token Adı | Hex | Kullanım |
|---|---|---|
| `light_base_background_base` | `#ffffff` | Ana arka plan |
| `light_base_text_base` | `#000000` | Ana yazı |
| `light_base_text_subdued` | `#656565` | İkincil yazı |
| `light_base_essential_brightaccent` | `#159542` | Aksan rengi (daha koyu) |
| `light_base_text_brightaccent` | `#107434` | Yazı aksan (en koyu) |

---

## Gri Skalası (Gray Scale)

| Token | Hex |
|---|---|
| `gray_7` | `#121212` |
| `gray_10` | `#181818` |
| `gray_15` | `#282828` |
| `gray_20` | `#333333` |
| `gray_30` | `#535353` |
| `gray_50` | `#7f7f7f` |
| `gray_70` | `#b3b3b3` |
| `gray_80` | `#cccccc` |
| `gray_85` | `#d9d9d9` |
| `gray_90` | `#eeeeee` |
| `gray_95` | `#f8f8f8` |

---

## Opasiteli Overlay Değerleri

| Token | Hex | Alpha |
|---|---|---|
| `opacity_white_10` | `#1affffff` | %10 beyaz |
| `opacity_white_30` | `#4dffffff` | %30 beyaz |
| `opacity_white_50` | `#80ffffff` | %50 beyaz |
| `opacity_white_70` | `#b3ffffff` | %70 beyaz |
| `opacity_black_10` | `#1a000000` | %10 siyah |
| `opacity_black_30` | `#4d000000` | %30 siyah |
| `opacity_black_50` | `#80000000` | %50 siyah |
| `opacity_black_80` | `#cc000000` | %80 siyah |

---

## Marka Yeşili (İki Varyant)

| İsim | Hex | Not |
|---|---|---|
| `green` (klasik) | `#1db954` | Eski marka rengi |
| `spotify_green_157` (yeni) | `#1ed760` | Güncel Encore accent |

---

## Özel Tema Renkleri (Feature-Specific)

Spotify bazı özellikler için hardcode renk kullanmış — referans:

| Feature | Renk | Hex |
|---|---|---|
| Karanlık arka plan gradient başlangıcı | `bg_gradient_bottom` | `#121212` |
| Reklam break label | `cast_expanded_controller_ad_label_background_color` | `#fec92f` |
| Canlı yayın göstergesi | `cast_expanded_controller_live_indicator_color` | `#d0021b` |
| Blend/özel tema ("Attack on Titan") | `attack_on_titan_color` | `#d4000e` |
| Blend/özel tema ("Barbie") | `barbie_color` | `#f31fa5` |
| Blend/özel tema ("Black Panther") | `black_panther_color` | `#8e24e2` |

---

## Notlar

- Spotify'ın design system'i **Encore** adını taşıyor. Token isimleri `encore_*` prefix'iyle de geliyor ama asıl semantic layer `dark_base_*` / `light_base_*` formatında.
- `dark_brightaccent_*` = CTA (call-to-action) yüzeyleri — yeşil button sistemi.
- Bu token'lar CSS custom property olarak kullanmak istersen `--spotify-bg-base: #121212` formatına dönüştürülmeli.
