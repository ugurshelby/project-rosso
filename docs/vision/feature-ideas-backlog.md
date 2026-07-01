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
