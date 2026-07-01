# Artist Genre Profile — Kuru Çalışma (Dry Run)

**Tarih:** 2026-07-01  
**Amaç:** Önerilen 4 katmanlı genre akışını iki uç vakada manuel olarak test etmek.  
**Denekler:**
- **Drake / "God's Plan"** → en popüler senaryonun tam turu
- **SALİ / "Hayatımda Yok Yerin"** → sistemde hiç eşleşmeyen, kalıcı başarısız senaryo

---

## Önerilen Akış (Hatırlatma)

```
Katman 0: DB artist cache kontrolü (30 gün TTL)
Katman 1a: Deezer track araması (artist + title)
Katman 1b: Last.fm track.getTopTags
Katman 2:  Deezer artist fallback (artist → top track → album → genres)
Katman 3a: Last.fm artist.getTopTags
Katman 3b: MusicBrainz artist tags
Katman 3c: DB'deki mevcut track'lerden genre çoğunluğu
→ Hepsi boşsa: lookup_failed_at (kalıcı, retry yok)
```

---

## Denek 1: Drake / "God's Plan"

### Katman 0 — DB Cache

DB'de Drake için 7 track var, tamamında genre mevcut: `["hip-hop", "pop", "r&b"]`.  
→ **Cache geçerli. Buradan çözülür, devam etmez.**

Aşağıdaki katmanlar yine de görmek için test edildi.

---

### Katman 1a — Deezer Track Araması

**Sorgu:** `GET /search?q=artist:"Drake" track:"God's Plan"&limit=1`

```
✅ BULUNDU
Şarkı: God's Plan
Sanatçı: Drake
Album ID: 69319552
Album genre: Rap/Hip Hop
```

**Normalize edilmiş sonuç:** `["hip-hop"]`  
**genre_source:** `deezer_track`  
→ **Buradan çözülürdü. Devam etmezdi.**

---

### Katman 1b — Last.fm Track Tags

**Sorgu:** `track.getTopTags?artist=Drake&track=God's Plan`

```
✅ BULUNDU
2018       (count: 100)
rap        (count: 64)
Hip-Hop    (count: 42)
2010s      (count: 24)
Dios Plan  (count: 5)
Drake      (count: 5)
```

**Normalize edilmiş sonuç:** `["hip-hop"]` (2018, 2010s, "Dios Plan", "Drake" → normalize'de düşer)  
**genre_source:** `lastfm_track`

---

### Katman 2 — Deezer Artist Fallback

**Sorgu:** `GET /search?q=artist:"Drake"&limit=1` → artist_id → top → album

```
⚠️ YANLIŞ EŞLEŞTİ
Artist ID: 8125513
Bulunan top track: "Ela Vem (SET DJ NENE)" — Brezilyalı başka bir "Drake"
Album genre: Brezilya müziği
```

**Önemli bulgu:** Deezer artist aramasında "Drake" query'si yanlış artisti döndürdü.  
Track araması doğru sonucu bulmuştu; artist araması hatalı. Bu katman Drake için  
`["brezilya müziği"]` yazardı — **tamamen yanlış sonuç**.

**Çıkarım:** Deezer artist fallback, track başarısız olduğunda çalışıyor — ama Drake gibi  
yaygın isimli sanatçılarda yanlış kişiyle eşleşebiliyor. Bu risk mevcut sistemde de var.

---

### Katman 3a — Last.fm Artist Tags

**Sorgu:** `artist.getTopTags?artist=Drake`

```
✅ BULUNDU
Hip-Hop   (count: 100)
rap       (count: 71)
rnb       (count: 34)
hip hop   (count: 26)
Canadian  (count: 12)
Drake     (count: 4)
```

**Normalize edilmiş sonuç:** `["hip-hop", "r&b"]`  
→ Doğru. Last.fm artist araması Deezer artist'in aksine doğru kişiyi buldu.

---

### Katman 3b — MusicBrainz Artist Tags

**Sorgu:** `GET /ws/2/artist?query=artist:"Drake"&limit=1`

```
✅ BULUNDU
Bulunan: Drake | Score: 100
hip hop        (count: 17)
pop rap        (count: 6)
pop            (count: 2)
hip-hop        (count: 2)
rap            (count: 1)
southern hip hop (count: 1)
```

**Normalize edilmiş sonuç:** `["hip-hop", "pop", "r&b"]`  
→ Doğru. MusicBrainz da doğru kişiyi buldu.

---

### Drake Özeti

| Katman | Sonuç | Normalize |
|--------|-------|-----------|
| 0 — DB Cache | ✅ `["hip-hop", "pop", "r&b"]` | İlk turda çözülür |
| 1a — Deezer track | ✅ `Rap/Hip Hop` | `["hip-hop"]` |
| 1b — Last.fm track | ✅ `rap, Hip-Hop` | `["hip-hop"]` |
| 2 — Deezer artist | ⚠️ Yanlış kişi | `["brezilya müziği"]` ← HATALI |
| 3a — Last.fm artist | ✅ `Hip-Hop, rnb` | `["hip-hop", "r&b"]` |
| 3b — MusicBrainz | ✅ `hip hop, pop rap` | `["hip-hop", "pop"]` |
| 3c — DB track'ler | ✅ `["hip-hop", "pop", "r&b"]` | `["hip-hop", "pop", "r&b"]` |

**Sonuç:** Drake için Katman 0 (DB cache) veya Katman 1a (Deezer track) yeterli.  
Katman 2 (Deezer artist) tehlikeli — plan güncellemesi gerekiyor (aşağıda).

---

## Denek 2: SALİ / "Hayatımda Yok Yerin"

DB'de 6 SALİ track var, tamamı `genre_lookup_failed_at` işaretli, hiçbirinde genre yok.

---

### Katman 0 — DB Cache

`artists` tablosu henüz yok. Mevcut track'lerde genre yok.  
→ **Cache yok. Devam eder.**

---

### Katman 1a — Deezer Track Araması

**Sorgu:** `GET /search?q=artist:"SALİ" track:"Hayatımda Yok Yerin"&limit=1`

```
❌ SONUÇ YOK
data: []
```

---

### Katman 1b — Last.fm Track Tags

**Sorgu:** `track.getTopTags?artist=SALİ&track=Hayatımda+Yok+Yerin`

```
❌ SONUÇ YOK
toptags.tag: []
```

---

### Katman 2 — Deezer Artist Fallback

**Sorgu:** `GET /search?q=artist:"SALİ"&limit=1`

```
⚠️ YANLIŞ EŞLEŞTİ
Artist ID: 3117
Bulunan: Saliva (Amerikalı rock grubu)
Album genre: Rock, Hard Rock
```

**Sonuç:** Büyük harf SALİ → Deezer "Saliva" ile eşleşti. Tamamen yanlış.  
Bu katman `["rock"]` yazardı — hatalı sonuç.

---

### Katman 3a — Last.fm Artist Tags

**Sorgu:** `artist.getTopTags?artist=SALİ`

```
❌ SONUÇ YOK
toptags.tag: []
```

---

### Katman 3b — MusicBrainz Artist Tags

**Sorgu:** `GET /ws/2/artist?query=artist:"SALİ"&limit=1`

```
⚠️ YANLIŞ EŞLEŞTİ
Bulunan: Ziynet Sali | Score: 100
Tags: cypriot (count: 1)
```

**Normalize edilmiş sonuç:** `[]` ("cypriot" tür değil, coğrafi etiket, normalize'de düşer)  
→ Teknik olarak boş döndü, zarar vermedi.

---

### Katman 3c — DB Track'lerden Çoğunluk

DB'de SALİ için 6 track var, hepsinde genre yok.  
→ **Boş. Hiç genre yok.**

---

### SALİ Özeti

| Katman | Sonuç | Not |
|--------|-------|-----|
| 0 — DB Cache | ❌ Cache yok | — |
| 1a — Deezer track | ❌ Sonuç yok | — |
| 1b — Last.fm track | ❌ Sonuç yok | — |
| 2 — Deezer artist | ⚠️ Yanlış kişi | "Saliva" döndü |
| 3a — Last.fm artist | ❌ Sonuç yok | — |
| 3b — MusicBrainz | ⚠️ Yanlış kişi | "Ziynet Sali" döndü, tag normalize'de düştü |
| 3c — DB track'ler | ❌ Genre yok | — |

**Sonuç:** SALİ için 4 kaynağın tamamı başarısız.  
→ `genre_lookup_failed_at` yazılır, UI'dan gizlenir. **Doğru davranış.**

---

## Kritik Bulgular

### 1. Deezer Artist Fallback Tehlikeli (Katman 2)

Hem Drake hem SALİ için Deezer artist araması **yanlış kişiyle eşleşti**.

- Drake → Brezilyalı "Drake" → `["brezilya müziği"]`
- SALİ → Amerikalı "Saliva" grubu → `["rock"]`

Deezer'ın `/search?q=artist:"X"` endpoint'i tam isim eşleşmesi garanti etmiyor;  
popularite bazlı sıralıyor. Mevcut sistemde de bu risk var.

**Öneri:** Deezer artist fallback'i akıştan çıkarmak veya sonucun artist adını  
arama terimiyle karşılaştırıp yüzde benzerlik eşiği koymak (örn. difflib ratio > 0.8).

### 2. Last.fm Artist Tags Güvenilir (Katman 3a)

Drake için Last.fm artist araması doğru kişiyi buldu, anlamlı tag'ler döndürdü.  
SALİ için doğru şekilde boş döndü (yanlış eşleşme yapmadı).  
→ **En güvenilir artist-level kaynak.**

### 3. MusicBrainz Güvenli Ama Seyrek

Drake için doğru buldu. SALİ için yanlış kişiyle eşleşti ama normalize'de tag düştü  
(zarar vermedi). Küçük TR sanatçılar için genelde boş dönüyor.  
→ **Güvenli fallback, ama çok dolu değil.**

### 4. DB Track Çoğunluğu En Güvenilir (Katman 3c)

Drake için — 7 track'in tamamında genre var, çoğunluk net: `["hip-hop", "pop", "r&b"]`.  
Yanlış eşleşme riski sıfır çünkü kendi verimiz.  
→ **Her zaman önce bu çalışmalı.**

---

## Plan Güncellemesi Önerisi

Mevcut plana göre akış:
```
1a Deezer track → 1b Last.fm track → 2 Deezer artist → 3a Last.fm artist → 3b MusicBrainz → 3c DB tracks
```

Dry run'dan çıkan **önerilen revize akış:**
```
0.  DB artist cache                  ← sıfır API, güvenli
1.  DB track çoğunluğu              ← sıfır API, en güvenilir
2a. Deezer track araması             ← hızlı, kesin (track-level)
2b. Last.fm track.getTopTags         ← Deezer kaçırırsa
3a. Last.fm artist.getTopTags        ← güvenilir artist-level
3b. MusicBrainz artist tags          ← temiz fallback
4.  Deezer artist fallback           ← EN SONA al, eşleşme doğrulaması ekle
    → artist adını dönen sanatçı adıyla kıyasla (difflib > 0.85)
    → eşleşmiyorsa kullanma, boş say
```

**Neden Deezer artist en sona?** 4 kaynak sonunda bile bir şey çıkmadıysa  
Deezer'ı denemek mantıklı — ama yanlış sonuç yazmaktan kaçınmak için doğrulama şart.

---

*Döküman: Jarvis tarafından 2026-07-01 dry run sonrası oluşturuldu.*
