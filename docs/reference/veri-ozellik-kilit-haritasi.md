# Veri → Özellik İlişki Haritası

> **Amaç:** Kullanıcının elindeki veriye göre Rosso'da hangi özelliklerin açık, hangilerinin
> kilitli olduğunu tanımlar. UI kararları, özellik kilitleri ve veri yolculuğu aşamaları bu
> belgeden türetilir.
>
> **Son güncelleme:** 2026-06-28

---

## Veri Yolculuğu — 3 Aşama

```
Aşama 0 — Spotify Bağlandı
        ↓   (OAuth, API erişimi)
Aşama 1 — Streaming History Yüklendi
        ↓   (~1 gün sonra gelir)
Aşama 2 — Account Data + Technical Log Yüklendi
            (~4-5 gün sonra gelir)
```

Her aşama bir öncekini kapsar. Kullanıcı aşamalar arasında Rosso'yu kullanmaya devam edebilir; kilitli özellikler UI'da görünür ama "veri bekleniyor" durumuyla işaretlenir.

---

## Aşama 0 — Sadece Spotify Bağlı (API)

**Koşul:** Kullanıcı Spotify OAuth ile giriş yapmış, token geçerli.

### Açık Özellikler

| Özellik | Sayfa | Veri Kaynağı |
|---|---|---|
| Profil görüntüleme | `/profile` | Spotify API `/v1/me` |
| Playlist listesi | `/playlists` | Spotify API `/v1/me/playlists` |
| Playlist detay | `/playlists/{id}` | Spotify API `/v1/playlists/{id}/tracks` |
| Playlist oluşturma | `/playlists` | Spotify API `/v1/me/playlists` (taşıma DEĞİL — plan 07) |
| Export ZIP yükleme arayüzü | `/settings` | — (yükleme bekleniyor) |

> ⚠ 2026-07-28 (plan 07): YT Music + Apple Music bağlantısı ve **playlist taşıma**
> özelliği kaldırıldı — Rosso saf Spotify.

### Kilitli Özellikler

Tüm dinleme istatistikleri, recap, taste analizi, müzik kimliği.

### UI Davranışı

- Dashboard: "Dinleme geçmişini yükle" CTA görünür
- Recap sayfası: "Veriler analiz ediliyor" skeleton veya boş durum
- Taste sayfası: "Henüz yeterli veri yok" mesajı

---

## Aşama 1 — Streaming History Yüklendi

**Koşul:** En az bir `streaming_history` ZIP başarıyla işlenmiş.

**Tetikleyici veri:** `play_events` tablosunda kayıtlar var.

### Açık Özellikler (Aşama 0'a Ek)

| Özellik | Sayfa | Veri Kaynağı |
|---|---|---|
| Dashboard canlı istatistikler | `/` | `play_events` aggregate |
| Toplam dinleme süresi | `/` + `/recap` | `play_events` |
| En çok dinlenen sanatçılar | `/recap`, `/taste` | `play_events` GROUP BY |
| En çok dinlenen şarkılar | `/recap`, `/taste` | `play_events` GROUP BY |
| Genre dağılımı | `/taste` | `tracks.genres` — **enrichment (backfill) çalıştıktan sonra açılır.** Streaming history tek başına genre sağlamaz; ISRC → Deezer/MusicBrainz/Last.fm backfill gereklidir. |
| Zaman örüntüsü (chronotype) | `/taste` | `play_events.played_at` saat analizi |
| Era timeline | `/taste` | `play_events` + `tracks.release_year` |
| Loyal artists | `/taste` | `play_events` çoklu yıl analizi |
| Müzik kimliği kelimesi | `/taste` | `deriveMusicalIdentity()` |
| Platform dağılımı | `/recap` | `play_events.platform` |
| Aylık/yıllık recap | `/recap` | `play_events` |
| Musical Journey anlatı | `/recap` | Narrative engine |
| Skip analizi | `/taste` | `play_events.skipped` |
| Shuffle davranışı | `/taste` | `play_events.shuffle` |

### Kilitli Özellikler (Aşama 2'ye Özel)

| Özellik | Eksik Veri |
|---|---|
| Beğenilen şarkılar listesi | `liked_songs_events` |
| Playlist oluşturma tarihleri | `PlaylistCreated.json` |
| Ruh hali dağılımı recap kartı | `Wrapped2025.json` |
| "Türkiye ortalaması" karşılaştırması | `YourSoundCapsule.json` |
| "Araçta dinleme" recap kartı | `car_sessions` |
| Daylist mood analizi | `DaylistGenerated.json` |
| "Spotify vs Rosso" kimlik karşılaştırması | `Inferences.json` |
| "İlk keşif" rozeti | `YourSoundCapsule.json` FIRST_TO_DISCOVER |
| Rank yarışı timeline | `Wrapped2025.json` topArtistRace |
| Gizli hazineler (beğenip dinlememiş) | `liked_songs_events` |

### UI Davranışı

- Dashboard: İstatistikler canlı, recap CTA aktif
- Recap: Temel kartlar görünür (11 kart), export kartları (3 kart) kilitli
- Taste: Tüm analiz panelleri açık
- Playlists: Liste görünür ama `created_at` yok
- Liked Songs listesi: "Account Data yüklenince açılacak" bildirimi

---

## Aşama 2 — Account Data + Technical Log Yüklendi

**Koşul:** En az bir `account_data` ZIP **ve** bir `technical_log` ZIP işlenmiş.
(İkisi ayrı yüklenebilir; her biri kısmi kilitleri açar.)

### Aşama 2A — Sadece Account Data Yüklendi

| Özellik | Veri Kaynağı |
|---|---|
| Ruh hali dağılımı recap kartı | `Wrapped2025.json` → `user_export_signals` |
| Rank yarışı timeline | `Wrapped2025.json` → `user_export_signals` |
| "Türkiye ortalaması" karşılaştırması | `YourSoundCapsule.json` |
| "İlk keşif" rozeti | `YourSoundCapsule.json` FIRST_TO_DISCOVER |
| "Spotify vs Rosso" kimlik karşılaştırması | `Inferences.json` müzik etiketleri |
| Playlist oluşturma tarihleri | ❌ Aşama 2A'da açılmaz — `PlaylistCreated.json` Technical Log ZIP'inde (Aşama 2B). `Playlist1.json` yalnızca `lastModifiedDate` içeriyor, `createdDate` yok. |
| Aktif beğeniler (snapshot) | `YourLibrary.json` → `liked_songs_events` |
| Gizli hazineler kartı | `YourLibrary.json` ∩ ¬`play_events` |

### Aşama 2B — Sadece Technical Log Yüklendi

| Özellik | Veri Kaynağı |
|---|---|
| Kronolojik beğeni geçmişi | `AddedToCollection.json` + `RemovedFromCollection.json` |
| Liked Songs listesi (canlı güncel) | `liked_songs_events` net hesap |
| Araçta dinleme recap kartı | `car_sessions` |
| Playlist şarkı ekleme timeline | `playlist_track_events` |
| **Playlist oluşturma tarihleri** | `PlaylistCreated.json` → `playlists.created_at` |
| Daylist mood analizi | `DaylistGenerated.json` → `user_export_signals` |

### Aşama 2 — Tam (Her İkisi Yüklendi)

Tüm özellikler açık. 14 kart'lı yıllık recap dahil.

---

## Özellik Kilit Sistemi — UI Kuralları

### Kilitli Özellik Gösterim Kuralı

```
KİLİTLİ ÖZELLİK gösterilirse:
  → UI'da görünür ama etkileşimsiz (disabled/grayed)
  → Tooltip/banner: "Bu özellik için [zip tipi] gerekiyor"
  → Settings → Export sayfasına deep link

KİLİTLİ ÖZELLİK tamamen gizlenmez — keşfedilebilirlik önemli.
```

### Recap Kart Kilit Tablosu

| Kart No | Kart Adı | Minimum Aşama |
|---|---|---|
| 1 | AÇILIŞ | Aşama 1 |
| 2 | HACİM & PEAK DAY | Aşama 1 |
| 3 | EN ÇOK DİNLENEN SANATÇI | Aşama 1 |
| 4 | EN ÇOK DİNLENEN ŞARKI | Aşama 1 |
| 5 | TANIM | Aşama 1 |
| 6 | GENRE DNA | Aşama 1 |
| 7 | SEASONAL AURA | Aşama 1 |
| 8 | LOYAL ARTISTS | Aşama 1 |
| 9 | ERA | Aşama 1 |
| 10 | RUH HALİ DAĞILIMI | Aşama 2A (Account Data) |
| 11 | RANK YARIŞI | Aşama 2A (Account Data) |
| 12 | GİZLİ HAZİNELER | Aşama 2A veya 2B |
| 13 | MILESTONES | Aşama 1 |
| 14 | SUMMARY CARD | Aşama 1 |

### Playlists Sayfası Kilit Tablosu

| Özellik | Minimum Aşama |
|---|---|
| Playlist listesi | Aşama 0 (API) |
| Playlist detay + şarkılar | Aşama 0 (API) |
| Playlist oluşturma tarihi | **Aşama 2B (Technical Log)** — `PlaylistCreated.json`'dan gelir; Account Data'da yok |
| Playlist şarkı ekleme timeline | Aşama 2B (Technical Log) |
| Liked Songs listesi | Aşama 2B (Technical Log) |

---

## UI Bildirimleri — Export Bekleme Durumu

Kullanıcı Aşama 0'daysa Settings sayfasında:

```
┌─────────────────────────────────────────────────────┐
│  🎵 Spotify verilerini içe aktar                    │
│                                                      │
│  Spotify'dan veri talep edebilirsin. Dosyalar       │
│  farklı sürelerde ulaşır:                            │
│                                                      │
│  • Streaming History    → ~1 gün      [Yükle ↑]     │
│  • Account Data         → ~4-5 gün    [Yükle ↑]     │
│  • Technical Log        → ~4-5 gün    [Yükle ↑]     │
│                                                      │
│  Her zip hazır olduğunda aynı alana yükleyebilirsin. │
│  Hangi zip olduğunu otomatik tespit ederiz.          │
└─────────────────────────────────────────────────────┘
```

Kullanıcı Aşama 1'deyse (streaming yüklü, account/techlog bekleniyor):

```
┌─────────────────────────────────────────────────────┐
│  ✅ Streaming History yüklendi                      │
│  ⏳ Account Data & Technical Log bekleniyor         │
│                                                      │
│  Bu dosyalar hazır olunca:                           │
│  · Liked Songs listesi açılır                        │
│  · Araçta dinleme istatistikleri                     │
│  · Ruh hali dağılımı ve daha fazlası                 │
│                                                      │
│  Spotify'dan talep ettiysen ~4-5 gün içinde gelir.  │
│                             [Yükle ↑]                │
└─────────────────────────────────────────────────────┘
```

---

## İlişki Referansı

- Spotify veri içerikleri ve seçim kararları: [`docs/reference/spotify-veri-yonergesi.md`](spotify-veri-yonergesi.md)
- Tam dosya dizini ve damgalar: [`docs/reference/2026-06-28-spotify-export-veri-rehberi.md`](../../archive/oturum-notlari/2026-06-28-spotify-export-veri-rehberi.md) Bölüm 5
- Worker pipeline detayı: [`docs/reference/export-zip-sistemi.md`](../reference/export-zip-sistemi.md)
- Recap kart listesi ve tasarım: [`docs/reference/recap-journey-backend-mimarisi.md`](../reference/recap-journey-backend-mimarisi.md)
