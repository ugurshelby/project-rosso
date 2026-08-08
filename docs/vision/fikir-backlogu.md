# Rosso — Fikir Backlog'u

> **Değerlendirme listesi** — plan değil, taahhüt değil. Plana taşınmadan uygulanmaz.
> **Süzgeç:** [`kuzey-yildizi.md`](kuzey-yildizi.md) — "Müzik kimliğini anlatmaya hizmet ediyor mu?"
>
> **Son güncelleme:** 2026-08-05

---

## 1. Zevk profili notları

**Kaynak:** Spotify APK — taste profile notes (2026-07-01)
**Değer:** Export sonrası kendi zevkiyle kalibrasyon; onboarding: "Müziğini bir cümlede tanımla."
**Modül:** Profil, Taste/Recap
**Öncelik:** Düşük-orta

---

## 2. Gün içi dinleme kalıbı (Daylist benzeri)

**Kaynak:** Spotify APK — daylist (2026-07-01)
**Değer:** Sabah/öğle/akşam kalıpları; ZIP'te saatlik veri (`ts`) mevcut
**Modül:** Recap, worker
**Öncelik:** Orta

---

## 3. Arkadaş karşılaştırması / Blend benzeri

**Kaynak:** Spotify APK — blend (2026-07-01)
**Değer:** İki kullanıcı overlap; paylaşılabilir kart
**Modül:** Sosyal
**Öncelik:** Düşük — multi-user gerekir

---

## 4. BPM enrichment

**Kaynak:** Spotify APK mixing + audio-features kapanması (2026-07-01)
**Değer:** Tempo analizi, recap'te ritim hikâyesi
**Yol:** Deezer `/track/{id}` → `bpm` alanı; `tracks.bpm` kolonu; mevcut enrichment cron
**Modül:** Worker, Recap
**Öncelik:** Orta — Deezer zaten entegre

---

## 5. Smart shuffle / öneri karışımı

**Kaynak:** Spotify APK (2026-07-01)
**Değer:** Playlist taşımaya "benzer şarkı ekle"
**Modül:** Playlist, öneri
**Öncelik:** Düşük

---

## 6. Proaktif genre ön-işleme (TR Top sanatçı)

**Kaynak:** Katalog doygunluğu sorusu (2026-07-02)
**Değer:** Last.fm `geo.getTopArtists?country=turkey` + Deezer diskografi → `tracks` ön-dolum; yeni kullanıcıda genre pipeline hızlanır
**Doğrulanan:** Deezer ISRC döndürür; `matcher.py` mevcut kaydı bulur
**Açık:** Cron tasarımı, Deezer album/track rate limit ölçümü
**Modül:** Worker, genre pipeline
**Öncelik:** Orta-yüksek

---

## 7. Platform senkronizasyonu (canlı veri)

**Kaynak:** Kullanıcı şikayeti (2026-07-02) — ZIP sonrası veri güncellenmiyor
**Özet:** Spotify recently-played sync, playlist API tazeleme, YT Music entegrasyonu
**Karar/spec:** [`archive/oturum-notlari/2026-07-02-platform-senkron-karar-ozeti.md`](../../archive/oturum-notlari/2026-07-02-platform-senkron-karar-ozeti.md)
**Öncelik:** Yüksek — Dev Mode kullanıcı limiti kısıtı var

---

## 8. Account Data ZIP zenginleştirmesi

**Kaynak:** Parser denetimi (2026-07-02)

| Veri | Karar |
|---|---|
| Inferences.json | İnceleme sürüyor — reklam segmentleri + müzik tür etiketleri |
| Playlist add/remove events | ZIP geçmişi + API devamı (madde 7 ile birleşik) |
| Liked songs events | `liked_songs` + hafif skor sinyali |
| DaylistGenerated | Genre/mood isim eşlemesi — Recap/Journey zenginleştirme |
| CarDetectionEvent | Recap kartı + all-time bento kartı |
| Wrapped2025 / SoundCapsule | Recap/Journey referans; yapılandırılmış tabloya taşıma ayrı iş |

**Durum:** Ürün yönü net; implementasyon plana alınmadı

---

## Reddedilen / düşük öncelik

Yeni fikir varsayılan hayır. Süzgeçten geçmeyenler burada tutulmaz veya "reddedildi" işaretlenir.
