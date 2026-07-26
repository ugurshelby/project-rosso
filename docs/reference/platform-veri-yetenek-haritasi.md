# Platform Veri Haritası — Rosso

> **Amaç:** Spotify / YouTube Music / Apple Music verilerinin Rosso'da hangi özelliklere
> bağlandığını ve platform kombinasyonlarında neler mümkün olduğunu özetler.
>
> **Durum:** 2026-06-29 klasör yeniden yapılandırması sonrası **yeniden sentezlendi**.
> Kaynak: `reference/veri-ozellik-kilit-haritasi.md`, `reference/spotify-veri-yonergesi.md`,
> `platform-dev-docs/` araştırma notları. Eski dosyanın birebir kopyası değildir.
>
> **Son güncelleme:** 2026-06-29

---

## Önce: Veri Nasıl Geliyor?

```
Spotify OAuth (API)          → profil, playlist, gerçek zamanlı meta
Spotify ZIP (3 tip)          → streaming history, account data, technical log
YouTube Music OAuth          → kütüphane, playlist (API/ytmusicapi)
Apple Music MusicKit         → kütüphane, playlist (sınırlı sync)
```

Detaylı aşama kilidi: [`reference/veri-ozellik-kilit-haritasi.md`](../reference/veri-ozellik-kilit-haritasi.md).

---

## Bölüm 1 — Spotify ZIP Export: Gelen Ham Veri

### 1.0 ZIP Tipleri Özeti

| ZIP | Geliş süresi | Rosso'da rol |
|---|---|---|
| Extended Streaming History | ~1 gün | `play_events` — temel dinleme geçmişi |
| Account Data | ~4–5 gün | Wrapped, Sound Capsule, Inferences, kütüphane snapshot |
| Technical Log | ~4–5 gün | Beğeni timeline, playlist oluşturma, araçta dinleme |

Worker otomatik tip tespiti: [`reference/export-zip-sistemi.md`](../reference/export-zip-sistemi.md).

### 1.1 Extended Streaming History — Dinleme Kaydı

Rosso saklar: `played_at`, `ms_played`, `track` meta (URI, isim, sanatçı, albüm), `platform`, `shuffle`, `skipped`, `reason_*`.

Atar / işlemez: podcast history, konum/IP, cihaz reklam ID'leri.

### 1.2 Account Data — Seçilen Dosyalar

Özet: [`reference/spotify-veri-yonergesi.md`](../reference/spotify-veri-yonergesi.md) §4.2.

Notlar:
- `Follow.json` — kullanıcı takibi; Rosso işlemiyor. Sanatçı takibi bu exportta boş gelebilir; `YourLibrary.json` artists alanına güvenilmez.
- `SearchQueries.json` — KVKK; bireysel arama logu saklanmaz.

### 1.3 Technical Log — Davranış Event'leri

Özet: [`reference/spotify-veri-yonergesi.md`](../reference/spotify-veri-yonergesi.md) §4.3.

`PlaylistCreated.json` → playlist `created_at` (**Aşama 2B**). Account Data'da oluşturma tarihi yok.

---

## Bölüm 2 — Platform Bazında Veri Karşılaştırması

| Veri türü | Spotify API | Spotify ZIP | YouTube Music | Apple Music |
|---|---|---|---|---|
| Çalma geçmişi (tam) | Kısıtlı (recently-played) | ✅ Extended History | Kısıtlı / export yok | Kütüphane odaklı |
| Playlist listesi | ✅ | ✅ (Account) | ✅ | ✅ |
| Playlist oluşturma tarihi | API kısıtlı | ✅ Tech Log | Değişken | Değişken |
| Beğenilen şarkılar (timeline) | ❌ / kısıtlı | ✅ Tech Log | ✅ | ✅ (token süresi) |
| Genre / taste | Enrichment gerekli | Inference sinyalleri | Sınırlı | Sınırlı |
| Kapak görselleri | URL (geçici) | — | thumbnails | Artwork nesnesi |

Platform görsel kısıtları ve runtime proxy kararı: [`reference/teknik-mimari-referansi.md`](../reference/teknik-mimari-referansi.md)
(görsel URL'si DB'ye yazılmaz; `CoverArt` bileşeni `/api/images/{kind}/{id}`'den anlık çeker).

---

## Bölüm 3 — Senaryo Bazlı Analiz

### Senaryo A — Yalnızca Spotify Export

- **Aşama 1:** Dashboard istatistikleri, recap (temel kartlar), taste panelleri (enrichment sonrası genre).
- **Aşama 2:** Liked songs, ruh hali kartları, araçta dinleme, playlist `created_at`.
- **Eksik:** Gerçek zamanlı playlist sync; API olmadan playlist detayı export/API birleşimi gerekir.

### Senaryo B — Yalnızca YouTube Music Bağlı

- Playlist taşıma / kütüphane görünümü mümkün.
- Derin recap / tam taste için Spotify export veya eşdeğer dinleme geçmişi gerekir.
- Kota ve rate limit: [`archive/spotify-rate-limit-research.md`](../../archive/arastirma/spotify-rate-limit-research.md), `platform-dev-docs/youtube-music/`.

### Senaryo C — Yalnızca Apple Music Bağlı

- MusicKit kütüphane erişimi; append-only playlist kısıtı.
- Arka plan sync token süresi dolunca re-auth gerekir.
- Detay: `platform-dev-docs/apple-music/critical-points.md`.

### Senaryo D — Spotify Export + Apple Music

- Spotify tarafı A senaryosu; Apple playlist taşıma / eşleştirme.
- Cross-platform eşleştirme: `platform-dev-docs/shared/track-matching-sync-research.md`.

### Senaryo E — Spotify Export + API + YT + Apple (tümü)

- En zengin yüzey; platform dağılımı kartı `play_events.platform` + bağlantı durumu.
- UI'da bağlam hatası riski: export işlendi ama dashboard hâlâ "veri bekleniyor" gösterebilir — state birleştirme kontrol edilmeli.

---

## Bölüm 4 — Özellik Bazında Gereksinim Tablosu

| Özellik | Minimum veri |
|---|---|
| Dashboard canlı istatistik | Aşama 1 (streaming) |
| Yıllık / aylık recap | Aşama 1 |
| Genre DNA / taste | Aşama 1 + enrichment |
| Liked Songs sayfası | Aşama 2B (tech log) veya 2A snapshot |
| Playlist oluşturma tarihi | Aşama 2B |
| Ruh hali / Wrapped kartları | Aşama 2A |
| Musical Journey | Aşama 1 + narrative modüller |
| Sosyal eşleşme (ileride) | Taste modeli + profil |

Tam kilit tabloları: [`reference/veri-ozellik-kilit-haritasi.md`](../reference/veri-ozellik-kilit-haritasi.md).

---

## Bölüm 5 — Export İşleme Kapasitesi

- Browser → signed URL → Supabase Storage → pgmq → Python worker (Railway).
- Vercel body limiti nedeniyle ZIP Vercel'den geçmez.
- Büyük ZIP'ler: stream parse, idempotency, stale job guard.

Detay: [`reference/export-zip-sistemi.md`](../reference/export-zip-sistemi.md).

---

## Bölüm 6 — Veri Paketi Notları

- Üç ZIP ayrı yüklenebilir; sıra önemli değil; worker tipi tespit eder.
- Account Data ve Technical Log genelde aynı pakette gelir (~4–5 gün).
- Tam dosya envanteri: `platform-dev-docs/spotify zip/spotify-data-tree.md` (arşiv snapshot).

---

## İlişki Referansı

| Konu | Dosya |
|---|---|
| Spotify alan seçimi | `reference/spotify-veri-yonergesi.md` |
| Özellik kilidi | `reference/veri-ozellik-kilit-haritasi.md` |
| Recap kartları | `reference/recap-journey-backend-mimarisi.md` |
| DB şema | `platform-dev-docs/shared/database-schema.md` |
