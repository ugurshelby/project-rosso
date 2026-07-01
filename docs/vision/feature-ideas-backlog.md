# Rosso — Feature Fikir Backlog'u

> Burası **değerlendirme listesi**, plan değil. Plana taşınmadan uygulanmaz.
> Her madde: fikrin kaynağı + neden değerli + hangi Rosso modülüyle ilişkili.

---

## 1. Zevk Profili Notları (Taste Profile Notes)

**Kaynak:** Spotify APK analizi — `taste_profile_feedback_notes_*` string grubu (2026-07-01)

**Spotify nasıl yapıyor:**
Kullanıcı, müzik zevkini doğal dille not ediyor ("minimalist elektronik seviyorum", "sabah enerjik şeyler").
Bu notlar home önerilerini etkiliyor. Notların bir karakter sınırı var, bölüm başına limit var.
Silme/düzenleme diyaloğu mevcut. "Sending…" durumu var → async işlem.

**Rosso için değer:**
- Kullanıcı export'unu yüklediğinde sistemi kendi zevkiyle "kalibre" edebilir.
- Çok doğal bir onboarding adımı olabilir: "Müziğini bir cümlede tanımla."
- Recap veya playlist önerisinde "kalibre not"ları bağlam olarak kullanılabilir.
- Gelecekte AI özelliği eklenirse bu notlar sistem prompt'una gider.

**İlgili Rosso modülleri:** Profil, Taste/Recap, AI özet (ileride)

**Öncelik:** Düşük-Orta — önce core analitik bitmeli.

---

## 2. Günlük Dinleme Analizi — "Daylist" Konsepti

**Kaynak:** Spotify APK analizi — `daylist_*` string grubu (2026-07-01)

**Spotify nasıl yapıyor:**
Günün farklı saatlerine göre kişiselleştirilmiş playlist. "A soundtrack for every part of the day."
Her güne, her saate farklı bir "anlık sürüm" var.

**Rosso için değer:**
- Kullanıcının geçmiş dinleme verisinden "sabah/öğle/akşam" dinleme kalıplarını çıkarmak mümkün.
- "Sabahları çoğunlukla X genre dinliyorsun" → Recap'te görsel bir timeline.
- Zaten elimizde saatlik veri var (Spotify ZIP'te `endsong.json`'da `ts` field'ı).

**İlgili Rosso modülleri:** Recap, analitik worker

**Öncelik:** Orta — verisi hazır, görselleştirme işi.

---

## 3. Arkadaş Karşılaştırması / Blend Benzeri

**Kaynak:** Spotify APK analizi — `blend_*`, `invitation_*` string grubu (2026-07-01)

**Spotify nasıl yapıyor:**
İki kişinin zevk profilini birleştiriyor, "Taste Match" skoru veriyor.
Paylaşılabilir görsel üretiyor. "Blend story" var (animasyonlu ekran).

**Rosso için değer:**
- Rosso'nun sosyal bacağı için doğal bir özellik.
- "Arkadaşınla karşılaştır" → iki kullanıcının top artist/genre overlap'i hesaplanabilir.
- Paylaşılabilir kart (OG image) ile viral potansiyel.

**İlgili Rosso modülleri:** Sosyal, Profil paylaşımı

**Öncelik:** Düşük — multi-user altyapısı gerektirir.

---

## 4. BPM & Key Enrichment — Tempo ve Tonalite Verisi

**Kaynak:** Spotify APK analizi — `mixing_*` string grubu (BPM/Key hâlâ kendi içinde kullanıyor, 2026-07-01)

**Sorun:**
Spotify `audio-features` endpoint'i Kasım 2024'te kapatıldı. Ama Spotify kendi uygulamasında
BPM eşleştirme ve key senkronizasyonu yapmaya devam ediyor (APK'da mixing sistemi bunun kanıtı).
Veri var — sadece dışarıya kapalı.

**Rosso için değer:**
- BPM → tempo bazlı dinleme analizi: "egzersiz müziği mi, odaklanma mı?"
- Key → harmonik playlist analizi, benzer tonalite gruplama
- Recap'te: "Bu ay en çok dinlediğin şarkıların ortalama temposu X BPM — koşu ritmine uygun"
- Eşleşme modülü: kullanıcılar arası müzik karşılaştırmasında "vibe skoru"

**Alternatif kaynaklar (araştırıldı, 2026-07-01):**

| Kaynak | BPM | Key | Yöntem | Kota | Notlar |
|---|---|---|---|---|---|
| **Deezer `/track/{id}`** | ✅ `bpm` field | ❌ | artist+title search | ~10 req/s | Halihazırda entegre; sadece alan eklenir |
| **AcousticBrainz** | ✅ | ✅ | MBID ile | ❌ Kapatıldı 2022 | Kullanılamaz |
| **Essentia (açık kaynak)** | ✅ | ✅ | Lokal audio analiz | Sınırsız | Railway'e kurmak gerekir; preview URL gerektirir |
| **GetSongBPM API** | ✅ | ✅ | artist+title | 500 req/gün (ücretsiz) | Yeni hesap; API key gerektirir |
| **Tunebat (web scrape)** | ✅ | ✅ | — | ToS ihlali riski | Önerilmez |

**Öneri — En kolay yol:**
Deezer zaten entegre. `/search?q=artist:"X" track:"Y"` → ilk sonucun `bpm` alanını al.
`tracks` tablosuna `bpm INTEGER` kolonu ekle. Enrichment cron'una `bpm IS NULL` koşulu ekle.
**Ek API/servis gerektirmez.**

**Uygulama notu:**
Deezer `bpm` alanı her track'te dolu değil (~%60-70 kapsama). Boş gelirse `NULL` bırak.
Yeterli kapsama olduğunda Recap'e "tempo analizi" bölümü eklenebilir.

**İlgili Rosso modülleri:** Worker enrichment, Recap, eşleşme skoru

**Öncelik:** Orta — Deezer zaten entegre olduğu için düşük maliyetli. Bir migration + genre_runner değişikliği.

---

## 5. Smart Shuffle / Öneri Karışımı

**Kaynak:** Spotify APK — `play_mode_item_smart_shuffle_*` (2026-07-01)

**Spotify nasıl yapıyor:**
Mevcut playlist'e "vibe'a uyan" yeni şarkılar karıştırıyor.
"Discover fresh music by mixing your playlist with recommendations."

**Rosso için değer:**
- Playlist taşıma özelliğine "öneri ekle" modu eklenebilir.
- Kullanıcının mevcut playlist'ini analiz edip benzer şarkılar önerilebilir (Deezer/Last.fm API'sıyla).

**İlgili Rosso modülleri:** Playlist taşıma, öneri motoru

**Öncelik:** Düşük — bağımlılıklar çok.

---

## 6. Proaktif Genre Zenginleştirme — Türkiye Top N Sanatçı Ön-İşleme

**Kaynak:** Efendim'in sorusu — kullanıcı sayısı arttıkça katalog doygunluğu nasıl
değişir? (2026-07-02, genre DNA + rate-limit oturumu sonrası)

**Problem:** Şu an genre pipeline **reaktif** — bir track ancak bir kullanıcının
export'unda görünürse işlenir. İlk kullanıcı (Efendim) en pahalı kullanıcı: 11.227
track'in tamamı sıfırdan işlendi (~31-35 saat). Heaps' Yasası (kütüphane büyüme
matematiği) gereği, kullanıcı sayısı arttıkça yeni gelen kullanıcının kataloğu
"zaten var" oranı hızla artar (kaba tahmin: 100. kullanıcıda ~%55-65, 1000.
kullanıcıda ~%75-85, 100.000. kullanıcıda ~%92-97) — çünkü müzik dinleme davranışı
uzun-kuyruklu (Zipf): popüler sanatçılar hızla doyar, niş kuyruk hiç doymaz.

**Fikir:** Bu doğal doygunluğu **kullanıcı beklemeden, arka planda önceden** tetikle.
Türkiye'nin en popüler sanatçılarından başlayıp (Top 100 → Top 1000, kademeli)
tüm diskografilerini proaktif olarak genre pipeline'ından geçir. Yeni kullanıcı
geldiğinde kütüphanesinin büyük kısmı zaten işlenmiş olur.

**Kanıtlanan teknik temel (canlı test edildi, 2026-07-02):**
- **Kaynak liste:** Last.fm `geo.getTopArtists?country=turkey` — sayfalanabilir
  (`limit=200&page=N`), Türkiye için toplam **2.293 sanatçı** mevcut, listeners
  sayısıyla sıralı. Sonuçlar kataloğumuzdaki isimlerle örtüşüyor (Manifest, Motive,
  yung ouzo, Lvbel C5, Ati242 — hepsi zaten Top 15'imizde de var).
- **Diskografi:** Deezer `/artist/{id}/albums` → `/album/{id}/tracks`.
- **ISRC bulgusu (kritik):** Ham Spotify export'unda ISRC **hiç yok**
  (`spotify_export.py` parser'ı işlemiyor); eski `spotify_lookup.py` ISRC yolu da
  terk edilmiş (Dev Mode 429 kota). Yani bugün matching zinciri (`matcher.py`)
  fiilen 2 katmana düşüyor: Spotify URI (çalışır) → ISRC (**ölü**) → title+artist
  fuzzy ≥0.85 (ana omurga). **Ama Deezer'ın `/track/{id}` endpoint'i gerçek ISRC
  döndürüyor** (canlı doğrulandı: `isrc: GBDUW0000059`). Proaktif eklenen track'lere
  bu ISRC yazılırsa, ileride ISRC üreten bir entegrasyon eklenirse kesin eşleşme
  kapısı şimdiden açılmış olur.
- **Duplike önleme:** Yeni eşleştirme kodu GEREKMİYOR — mevcut `matcher.py` 3
  katmanlı yapısı (Spotify URI → ISRC → fuzzy) kullanıcı export'u geldiğinde
  proaktif kaydı otomatik bulur/birleştirir.
- **Track ekleme kararı:** Doğrudan `tracks` tablosuna INSERT (ayrı "seed" tablosu
  değil) — `spotify_id=NULL`, `isrc=<Deezer'dan>`, title+artists. Mevcut
  `genre_runner.run_one_genre_batch()` zaten `genres IS NULL` filtresiyle bu
  track'leri otomatik kuyruğa alır, yeni pipeline kodu gerekmez.

**Netleşmemiş / bir sonraki oturumda ele alınacak:**
- Bu proaktif keşif ayrı bir cron mu olacak (örn. günde 1 kez, yavaş taramalı),
  yoksa mevcut enrichment cron'una mı entegre?
- Deezer albüm/track listeleme endpoint'lerinin (`/artist/{id}/albums`,
  `/album/{id}/tracks`) rate limiti hiç test edilmedi — mevcut track/artist genre
  endpoint'lerinden farklı, ayrı ölçüm gerekir.
- Batch boyutu / Top N genişleme hızı (100→1000 arası kaç adımda, ne sıklıkla).
- Last.fm Top 100/1000 listesinin periyodik tazelenmesi gerekir mi (popülerlik
  değişir) — TTL kararı.

**İlgili Rosso modülleri:** Genre DNA pipeline (worker), track matching, kapasite planlama

**Öncelik:** Orta-Yüksek — mevcut genre DNA + rate-limit dayanıklılık işi üzerine
doğal bir sonraki adım; teknik temel zaten canlı doğrulandı, sadece cron/batch
tasarımı ve uygulanabilirlik testi kaldı.
