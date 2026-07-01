# Spotify APK Referans Arşivi

> **Kaynak:** Spotify Android APK decode (2026-07-01)  
> **Amaç:** Spotify entegrasyonu, rakip analiz ve tasarım referansı için seçilmiş dosyalar.  
> **Not:** Bu dosyalar yalnızca referans amaçlıdır. Rosso'nun kendi sistemi bağımsızdır.

---

## Dosyalar

| Dosya | İçerik | Kullanım |
|---|---|---|
| `res/values/colors.xml` | Encore Design System tam renk token'ları | Spotify entegrasyon ekranları, widget tasarımı |
| `res/values/strings.xml` | Tüm UI string'leri — feature isimleri, hata mesajları, Taste/Wrapped/Blend terminolojisi | Feature naming referansı, UX terminoloji |
| `assets/app_remote_allow_list.csv` | Spotify App Remote SDK whitelist'i — ~200 üçüncü parti uygulama | Rakip analizi, ekosistem haritası |
| `resources-directory.md` | APK'daki tüm 5315 dosyanın listesi | Arama ve keşif referansı |

---

## İlgili Dokümantasyon

- Renk sistemi analizi → [`docs/design/references/spotify-encore-design-system.md`](../docs/design/references/spotify-encore-design-system.md)
- Backend/API araştırması → [`docs/research/spotify-apk-backend-api-research.md`](../docs/research/spotify-apk-backend-api-research.md)
- Feature fikirleri → [`docs/vision/feature-ideas-backlog.md`](../docs/vision/feature-ideas-backlog.md)
- AI agent taksonomisi → [`docs/vision/rosso-technical.md`](../docs/vision/rosso-technical.md) §7
