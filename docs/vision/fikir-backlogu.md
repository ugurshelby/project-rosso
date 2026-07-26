# Rosso — Feature Fikir Backlog'u

> Burası **değerlendirme listesi**, plan değil. Plana taşınmadan uygulanmaz.
> Her madde: fikrin kaynağı + neden değerli + hangi Rosso modülüyle ilişkili.
>
> **Süzgeç (2026-07-15):** Yeni fikir varsayılan hayır. Önce
> `docs/vision/urun-felsefesi-kuzey-yildizi.md` — "müzik kimliğini anlatmaya hizmet ediyor
> mu?" Geçmiyorsa burada bile tutulmaz veya "reddedildi" diye işaretlenir.
> Asıl öncelik UX / onboarding / motion / copy; özellik yığını değil.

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

---

## 7. Platform senkronizasyon üçlüsü: Spotify sürekli sync, playlist yönetimi, YT Music toplu entegrasyon

**Kaynak:** Kullanıcı şikayeti (2026-07-02) — "1 hafta önce ZIP yükledim ama yeni
dinlediklerim gelmiyor, playlist'lerimi göremiyorum/yönetemiyorum, YT Music'e dair
hiçbir şey göremiyorum." Kök neden araştırması tamamlandı, tam spec:
`archive/oturum-notlari/2026-07-02-platform-senkron-karar-ozeti.md`.

**Özet:** Rosso'nun canlı senkron mimarisi hiç yazılmamış — sistem "ZIP yükle →
bir kerelik işle" modelinde. `worker/app/jobs/nightly_sync.py` var ama hiçbir
cron'a bağlı değil (pgmq kaldırıldı) ve amacı zaten "yeni dinlenenleri çek" değil,
"playlist A→B kopyalama". Spotify OAuth scope'unda `user-read-recently-played`
yok. `playlists` tablosuna sadece ZIP parser yazıyor, canlı API'den hiç
güncellenmiyor. YT Music servis katmanında (`ytmusic.py`) `get_history()`/
`get_library_songs()`/`get_playlists()` hazır ama router'da hiç expose edilmemiş.

**Değer:** Üç özellik de kullanıcı deneyiminin temel beklentisi (canlı veri,
playlist yönetimi, YT Music görünürlüğü) — şu an eksikliği en somut şikayet kaynağı.

**Öncelik:** Yüksek, ama Spotify Development Mode kullanıcı limiti (~5 kullanıcı)
ölçek planlamasını sınırlıyor. Önerilen sıra: (1) playlist görüntüleme/tazeleme
(en düşük risk, şema zaten hazır), (2) Spotify recently-played sync (yeni scope +
cron gerekiyor, re-consent açık soru), (3) YT Music toplu entegrasyon (en yüksek
risk — resmi olmayan API, ban riski). Detaylı açık sorular ve faz gerekçesi spec
dosyasında.

**NotebookLM doğrulama turu (2026-07-02) — spec'teki varsayımları düzeltti:**

Resmi Spotify/YT Music dokümantasyonundan gelen cevaplar `2026-07-02-platform-senkronizasyon-arastirma.md`
dosyasının sonuna eklendi. Kritik düzeltmeler:
- **Spotify ISRC:** Önceki varsayım ("Spotify hiç ISRC vermiyor") yanlıştı.
  `recently-played`/track-object `external_ids.isrc` içinde ISRC döndürüyor
  (Şubat 2026'da kaldırılmaya çalışılmış, Mart 2026'da geri getirilmiş). **Ama
  bu yalnızca canlı API'den** — ZIP export'ta hâlâ yok (ayrıca doğrulandı, kod
  incelemesiyle kesin). Yani ileride kurulacak `/recently-played` sync'i ISRC
  taşıyacak, matching kalitesini artıracak.
- **Playlist audit log yok:** Spotify "şu şarkı şu tarihte çıkarıldı" vermiyor,
  sadece `added_at`/`added_by` ile anlık snapshot veriyor. `snapshot_id` ucuz
  "değişti mi" kontrolü için var — periyodik snapshot + diff bizim işimiz.
  Account Data ZIP'teki `AddedToPlaylist`/`RemovedFromPlaylist` event'leri ZIP
  anına kadarki geçmişi kapatıyor, canlı API+snapshot_id diff bundan sonrasını.
- **YT Music resmi OAuth mevcut:** `ytmusicapi` Kasım 2024'ten beri Google Cloud
  Console üzerinden resmi "TV/Limited Input" OAuth flow destekliyor (cookie
  taklidinden daha güvenli). **Doğrulandı (2026-07-02):** Rosso zaten resmi
  Google OAuth 2.0 kullanıyor (`src/app/api/yt-music/connect/route.ts` →
  `accounts.google.com`, `YTMusic(auth=oauth_token_dict)` deseni) — cookie
  taklidi riski yok.
- **YT Music datacenter IP riski:** Railway gibi sunuculardan toplu istek,
  ev/mobil IP'ye göre çok daha katı filtreden geçiyor. Ban olursa **tüm
  kullanıcıların bağlantısı aynı anda kesilebilir** (paylaşılan risk).
- **Resmi YouTube Data API v3** playlist CRUD için güvenli alternatif ama
  **dinleme geçmişi veremiyor** — history için hâlâ `ytmusicapi`ye mecburuz.
- Dev Mode limiti (~5 kullanıcı, 250k MAU şartı) ve Retry-After 19+ saatlik
  cezaların "bilinen/beklenen agresif-istek davranışı" olduğu teyit edildi.

**Karar özeti (2026-07-02):** Tüm açık sorular Efendim tarafından karara
bağlandı — özet: `archive/oturum-notlari/2026-07-02-platform-senkron-karar-ozeti.md`.
Poll stratejisi: saatlik + `after`/pagination (sıfır veri kaybı önceliği,
ISRC ikincil). ISRC kaynak sırası: MusicBrainz+Deezer önce, Apple Music sonra.
Playlist: ZIP sadece ilk kurulum, sonrası tamamen API. YT Music iç sırası:
resmi API (beğeniler) → ytmusicapi okuma → ytmusicapi yazma (en son).

**Tasarım spec'i onaylandı:** `archive/oturum-notlari/2026-07-02-platform-senkron-karar-ozeti.md`
(3 bölüm: Spotify recently-played sync, playlist yönetimi ZIP+API hibrit+CRUD,
YT Music kademeli entegrasyon — ortak mimari: cooldown genişlemesi, worker
token okuma/refresh, 5 yeni Railway cron).

**İmplementasyon planı hazır (kod henüz yazılmadı):**
`archive/oturum-notlari/2026-07-02-platform-senkronizasyon.md` — 23 task,
9 faz, TDD. Fable 5 ile ikinci gözden geçirmede 2 gerçek bug (`YtThrottle`
sınıfı eksik, `/yt/playlists/remove-items` endpoint yok — plana Task 2/3
olarak eklendi) ve 6 plan düzeltmesi bulundu (en kritik: `playlist_tracks`
tablosunun gerçek `UNIQUE(playlist_id, position)` constraint'iyle uyumsuz
`upsert` kullanımı — delete-all+reinsert'e çevrildi). 4 task
(`[FABLE 5 ÖNERİLİR]`) yüksek risk/dikkat gerektiren adımlar olarak
işaretlendi: token refresh, playlist snapshot diff, playlist CRUD yazma,
nightly_sync aktivasyonu.

---

## 8. Account Data ZIP Zenginleştirmesi — Efendim'in Değerlendirmesi (2026-07-02)

**Kaynak:** Account Data/Technical Log parser denetimi (2026-07-02) sonrası
Efendim'in her bir veri kaynağı için verdiği ürün kararları.

Streaming History dışında ZIP'ten çıkan 5 veri kaynağı için karar:

1. **Inferences.json** (Spotify'ın reklamcılık ilgi alanı etiketleri) — **inceleme
   sürüyor.** Efendim veriyi (kendi export'u, `docs/platform-dev-docs/spotify zip/
   Spotify Account Data/Inferences.json`) birinci elden inceliyor. İlk gözlem:
   çoğunluğu reklamcılık segmentasyonu (`3P_Custom_...`, demografik, event ilgi
   alanı) ama alt kümede gerçek sinyal var: `Interest | Music | <Genre>(1P)`
   formatlı ~15 tür etiketi (Pop, Trap, Emo, Soundtrack, Rock, Indie, Soul, R&B,
   Hip-hop, Folk, Jazz, Classical, EDM, Metal, Punk, Blues, Eras Oldies) ve
   `1P_Custom_ArtistAffinity_<hash>` (sanatçı yakınlığı, ama hash'li — plain
   sanatçı adı yok). Karar bekliyor.

2. **AddedToPlaylist / RemovedFromPlaylist** — kararlaştırıldı: ZIP tüm geçmiş
   playlist event'lerini (ZIP tarihine kadar) veriyor, tüm playlist+içerik
   buradan çıkarılabilir. **Kritik nokta (Efendim):** play_events'teki gibi ZIP
   sonrası da API ile devam ettirilmeli — bu, madde 7'deki "Spotify recently-played
   sync" + "playlist snapshot_id diff" ihtiyacıyla birebir örtüşüyor, ayrı bir
   iş değil, aynı platform-senkron çalışmasının parçası.

3. **AddedToCollection / RemovedFromCollection** — kararlaştırıldı: kullanıcının
   `liked_songs` (beğenilen şarkılar) listesini bu event'lerden çıkarmak için
   kullanılacak. Ayrıca zevk profiline hafif bir ağırlık sinyali olarak
   düşünülüyor (Efendim: "bu şarkı ek olarak liked songs'ta var → +1 puan gibi
   bir sistem" — taste/recap skorlama modülü için ileride değerlendirilecek).

4. **DaylistGenerated** — kararlaştırıldı: zenginleştirme aracı olarak kullanılacak.
   Spotify'ın ürettiği daylist adları + içindeki şarkıların (bizim DNA sistemimizle
   çıkardığımız) genre'ları birlikte incelenip "Spotify bu genre haritasına hangi
   mood/kalıp ismini veriyor" öğrenilecek. Recap ve **Musical Journey** modülünde
   ("bu yıl şu genre'ları çok dinledin, bir daylist olsaydı Spotify'ın buna vereceği
   isim/kalıp şu olurdu" mantığı) referans/zenginleştirme kaynağı olarak kullanılacak.

5. **CarDetectionEvent** — kararlaştırıldı, iki somut UI kullanımı netleşti:
   - **Yıllık Recap:** "Bu yıl X saat/dakika araç kullandın" tarzı bir bulgu kartı.
   - **All-time (Dashboard/Profil bento grid):** Yeni bir kart — 1:1 kare frame,
     hafif araba ikonu, ikon **animasyonlu** (streak kartındaki alev ikonuyla
     aynı canlılık dilinde — sürekli hafif hareket/gidiyormuş hissi), toplam
     all-time araç-dinleme süresi gösterir.

6. **Wrapped2025 / YourSoundCapsule** — kararlaştırıldı: bunlar zaten Recap ve
   Musical Journey modüllerinin **ana referans kaynağı**, üzerine özel tasarım
   çalışması yapılacak. En kapsamlı haliyle **kullanıcı başına özel DB
   tablolarında** kalıcı tutulmalı (şu an ham JSONB olarak saklanıyor — bkz.
   Account Data parser denetimi, 2026-07-02; yapılandırılmış tabloya taşıma
   ileride ayrı bir iş).

**Durum:** Tüm bu kararlar ürün yönü netleştirme amaçlı — henüz plana alınmadı,
implementasyon başlamadı. Platform senkron spec'i (madde 7) ile birleşerek
brainstorming sürecine girecek.
