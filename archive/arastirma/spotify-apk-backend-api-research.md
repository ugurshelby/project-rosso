# Spotify APK — Backend & API Mimari Araştırması

> **Kaynak:** Spotify Android APK decode — `res/values/strings.xml`, `assets/app_remote_allow_list.csv`  
> **Tarih:** 2026-07-01  
> **Amaç:** Spotify'ın backend mimarisinden Rosso'ya aktarılabilecek pattern'lar.

---

## 1. Cosmos — Spotify'ın Internal API Framework'ü

APK'da `cosmos_*` string grubu var:

```
cosmos_no_internet_connection
cosmos_search_error
cosmos_search_error_retry
cosmos_search_no_results
```

**Ne anlama geliyor:**
Spotify, kendi client-server protokolü olarak "Cosmos" adında bir katman kullanıyor.
Bu, REST değil — Spotify'ın internal RPC/messaging framework'ü.
Doğrudan kopyalanamaz ama **error state pattern'ı** (no internet / generic error / no results)
üç ayrı durumu net ayırması iyi bir UX kararı.

**Rosso worker'ıyla karşılaştırma (2026-07-01 incelemesi):**

Cosmos'un üçlü ayrımı: `no_internet` / `search_error` / `no_results`

Worker'ımızın mevcut durumu:

| Cosmos durumu | Worker karşılığı | Durum |
|---|---|---|
| `no_internet` (ağ kopukluğu) | `httpx.ConnectError` → `except Exception` → `logger.warning` | ✅ Yakalanıyor ama ayrım yok |
| `search_error` (sunucu hatası) | `HTTPStatusError` → aynı `except Exception` bloğu | ⚠️ Network ile aynı bucket |
| `no_results` (boş sonuç) | `genres IS NULL` → `genre_lookup_failed_at` | ✅ Ayrı alan var |

**Sonuç:** Worker'da `network error` ve `server error` aynı `except Exception` bloğuna düşüyor,
ikisi `logger.warning` ile geçiliyor. Cosmos gibi net ayrım yok.

**Pratik etki şu an:** Düşük — cooldown sistemi zaten 429/503'leri yakalıyor, Railway logları
hataları gösteriyor. Ama debug ederken "Deezer 503 mı verdi, yoksa ağ mı koptu?" ayırt edilemiyor.

**İyileştirme önerisi (düşük öncelik):**
`deezer_genre.py` ve `lastfm_genre.py`'de `httpx.ConnectError` ve `httpx.HTTPStatusError`'ı
ayrı `except` bloklarında yakalayıp farklı log seviyelerinde logla:
- Ağ hatası → `logger.warning("network_error: ...")`
- Sunucu hatası (4xx/5xx) → `logger.error("server_error: status=%d")`
- Boş sonuç → mevcut sistem yeterli (`genre_lookup_failed_at`)

Bu ayrım Railway loglarında filtrelemeyi kolaylaştırır. Cosmos'u taklit etmeye gerek yok —
sadece log mesajlarında `network_error` / `server_error` / `empty_result` etiketleri yeterli.

---

## 2. Spotify Remote SDK & App Allow List

`assets/app_remote_allow_list.csv` — 81 KB, ~200+ üçüncü taraf uygulama.

**Yapısı:** `paket_adı,SHA256_imza_hash`

**Ne anlama geliyor:**
Spotify Connect ve Spotify App Remote SDK kullanan üçüncü parti uygulamaların whitelist'i.
Yani Spotify, kendi API'sına uzaktan bağlanmayı bu imza hash'leriyle sınırlıyor.

**Dikkat çekici kayıtlar:**
- `cs10.apps.android.statsforspotify` — stats uygulaması (rakip referans)
- `ai.perplexity.app.android` — Perplexity AI entegrasyonu var
- `com.urbandroid.sleep` — uyku uygulaması Spotify'a bağlanıyor
- `com.ultimateguitar.tabs`, `com.studiosol.player.letras` — sözlük/tab uygulamaları
- `com.nightlife.crowdDJ` — DJ / kalabalık müzik kontrolü

**Rosso etkisi:**
Rosso'nun Spotify OAuth flow'u bu whitelist sistemini **bypass etmez** — standart
Authorization Code flow ile çalışıyoruz, bu liste yalnızca App Remote SDK için.
**Ama**: Bu liste hangi üçüncü parti kategorilerin Spotify ekosisteminde yaşadığını gösteriyor.
`statsforspotify` gibi bir uygulamanın listede olması = Spotify bu tür analitik uygulamalara
resmi olarak izin veriyor demek. Rosso için referans teşkil eder.

---

## 3. Audio Features (BPM & Key) — Hâlâ Kullanılıyor

`mixing_*` string grubu kritik:

```
mixing_bpm_content_description_beat_matching_not_possible
mixing_edit_page_bottom_sheet_bpm_mismatch_body_tip_pair → "Pair tracks with similar bpm and key"
mixing_harmonize_confirmation_body → "Reordering your playlists by bpm and key"
mixing_trailing_element_content_description_key → "key %1$s"
```

**Ne anlama geliyor:**
Spotify kendi uygulamasında BPM ve Key verisini hâlâ kullanıyor.
Bu veriler Spotify Web API'sında `audio-features` endpoint'inden geliyordu —
bu endpoint Kasım 2024'te kapandı (bilinen kısıtlama).

**Ama:** APK'daki bu string'ler Spotify'ın **kendi UI'ında** bu veriyi kullandığını kanıtlıyor.
Yani veri hâlâ var, sadece **public API'dan kaldırıldı**.

**Rosso etkisi:**
BPM/Key verisine erişmek için alternatif kaynaklar:
- AcousticBrainz (kapandı)
- Essentia (açık kaynak audio analysis — kendi kendine çalıştırılabilir)
- Last.fm tag'leri (dolaylı)
- **Deezer** — bazı track'lerde BPM veriyor (`bpm` field, `/track/{id}` endpoint'inde)

---

## 4. Exercise Endpoint — Segmentasyon İpucu

```
concat_exercise_endpoint → "Exercise"
concat_regular_endpoint  → "Regular"
```

**Ne anlama geliyor:**
Spotify backend'i içerik tipine göre farklı endpoint'lere yönlendiriyor olabilir —
ya da UI'da iki ayrı mod var (egzersiz / normal dinleme).
Bu, **kullanıcı bağlamı** bazlı içerik segmentasyonunun içeride var olduğunu gösteriyor.

**Rosso etkisi:**
Rosso'da "dinleme bağlamı" segmentasyonu (spor, çalışma, uyku) için referans model.
Şu an için önceliksiz ama genre/mood analizi yapılırken bu segment ayrımı değerli olabilir.

---

## 5. Firebase Realtime Database — Push Notification Altyapısı

```
firebase_database_url → https://pushka-notifications.firebaseio.com
```

**Ne anlama geliyor:**
Spotify, push notification'lar için Firebase Realtime Database kullanıyor.
Proje adı `pushka-notifications` — ayrı bir Firebase projesi.

**Rosso etkisi:**
Rosso'nun bildirim altyapısı Supabase üzerinde kuruludur (Realtime + Edge Functions).
Firebase gerekmez. Referans olarak: Spotify bile büyük ölçekte Firebase kullanıyor —
Supabase Realtime bu ölçeğe ulaşmadan yeterli.

---

## 6. Google API Key — Hardcode Edilmiş (Güvenlik Notu)

```
google_api_key → AIzaSyDqQSJmMHjaXI_aFg7GWB-U2y1hk_qbFcc
google_crash_reporting_api_key → (aynı)
```

**Ne anlama geliyor:**
Spotify, Google Maps/Crash Reporting API key'ini APK içine gömmüş.
Bu **bilinen bir Android pratiği** — APK'lar zaten domain/package kısıtlamasıyla
güvenlik sağlıyor, key'in kendisi sır değil.

**Rosso etkisi:**
Rosso'nun `.env.local` yaklaşımı doğru. API key'leri client bundle'a asla gömme.
Next.js'te `NEXT_PUBLIC_*` prefix'li key'ler client'a gider — dikkatli olunmalı.

---

## Özet: Rosso'ya Aktarılabilecek Mimari Dersler

| Konu | Spotify Pratiği | Rosso Durumu |
|---|---|---|
| Hata state üçlüsü | network / server / empty ayrımı | Kontrol edilmeli |
| Third-party whitelist | İmza hash bazlı | Gerek yok (OAuth flow yeterli) |
| BPM/Key verisi | Internal kullanıyor, public API'dan kaldırdı | Deezer alternatif |
| Push notification | Firebase Realtime DB | Supabase Realtime yeterli |
| API key güvenliği | APK'ya gömmüş (domain kısıtlı) | `.env.local` daha güvenli |
| Bağlam segmentasyonu | Exercise / Regular endpoint | İleride mood/context tagging |
