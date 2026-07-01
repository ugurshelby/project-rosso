# Genre DNA Sistemi — Yeni Oturum Handoff

> ✅ **TAMAMLANDI (2026-07-01).** Task 0-7 uygulandı. Kod + DB migration + backfill
> hazır; worker Railway deploy'u + test zip doğrulaması Efendim'de bekliyor.
> Özet: `logs/2026-07-01.md` → "Genre DNA Sistemi". Mimari: `docs/vision/rosso-technical.md`
> → "Genre DNA sistemi". Cron 1 haftaya çekildi (deploy'a kadar eski kod tetiklenmesin).

**Tarih:** 2026-07-01  
**Branch:** feature/phase-5  
**Hazırlayan:** Önceki oturum özeti

---

## Bu Döküman Ne İçin?

Önceki oturumda genre sistemi için kapsamlı bir araştırma ve tasarım yapıldı.  
Bu döküman yeni oturumda **direkt uygulamaya geçmek** için gereken her şeyi içeriyor.  
Okuyacak ek döküman yok — her karar burada gerekçesiyle var.

---

## Mevcut Durum (Ne Var, Ne Yok)

### DB
```
tracks tablosu:
  - genres text[]                    → mevcut, basit liste, YANLIŞ veriler var
  - genre_lookup_failed_at timestamptz → mevcut
  - genre_source text                → YOK, plan Task 1'de eklenecek
  - genre_data jsonb                 → YOK, plan Task 1'de eklenecek

artists tablosu:                     → YOK, plan Task 1'de oluşturulacak
```

### Worker (Railway, Python)
```
worker/app/services/
  deezer_genre.py      → get_deezer_genres(artist, title, http) + get_deezer_artist_genres(artist, http)
  lastfm_genre.py      → get_lastfm_tags(artist, title, api_key, http)
  genre_normalize.py   → normalize_genres(raw) — YANLIŞ/EKSİK sözlük, tamamen yeniden yazılacak
  musicbrainz_genre.py → YOK, oluşturulacak

worker/app/pipeline/
  genre_runner.py      → run_one_genre_batch() — akış değişecek
```

### Mevcut Genre Verileri
- 9.826 track'te genre var — **YANLIŞ VERİ İÇEREBİLİR** (Ramin Djawadi örneği: `["elektronik"]` ama gerçekte film müziği)
- 1.401 track başarısız işaretli
- **Plan Task 6'da tüm genre'ler sıfırlanacak**, yeni sistemle yeniden işlenecek

---

## Neden Sıfırlıyoruz?

Dry run testinde tespit edilen somut hatalar:
1. **Deezer artist araması yanlış kişiyle eşleşti:**  
   - Drake → Brezilyalı "Drake" → `["brezilya müziği"]`  
   - SALİ → "Saliva" rock grubu → `["rock"]`
2. **Ramin Djawadi** (48 track) → `["elektronik"]` aldı. Gerçekte: film müziği/soundtrack/ambient
3. **Normalize sözlüğü çok dar:** `soundtrack`, `trip-hop`, `ambient`, `lo-fi`, `garage rock`, `industrial` hiç tanınmıyor

---

## Tasarım Kararları (Önceki Oturumda Onaylanan)

### 1. İki Katmanlı Veri

```
genres text[]    → geriye dönük uyumluluk, basit sorgular (mevcut array, korunur)
genre_data jsonb → tam DNA: slot'lar, ağırlıklar, kaynaklar, ham skorlar
```

### 2. Track: 3 Slot, Ağırlıklı

```
Slot 1 → %60 (dominant tür)
Slot 2 → %30 (ikincil)
Slot 3 → %10 (renk/yan dal)
```

### 3. Artist: 5 Slot, Ağırlıklı

```
Slot 1 → %40
Slot 2 → %25
Slot 3 → %15
Slot 4 → %12
Slot 5 → %8
```

### 4. Hiyerarşik Normalize Sözlüğü

**Temel kural:** Alt tür varsa üst türü YAZMA — zaten kapsar.

```
garage rock → rock dalı → "rock" ayrıca yazılmaz
trip-hop    → elektronik dalı → "elektronik" ayrıca yazılmaz
AMA: garage rock + indie rock → ikisi de yazılır (aynı dalın farklı alt türleri)
```

**Yeni sözlük yapısı:**
```python
GENRE_HIERARCHY = {
    # ── HİP-HOP DALI ─────────────────────────────────────────────
    "hip-hop": {
        "parent": None,
        "aliases": {"hip hop", "rap", "rap/hip hop", "hip-hop",
                    "turkish rap", "türkçe rap", "rap français", "gangsta rap"}
    },
    "trap": {
        "parent": "hip-hop",
        "aliases": {"trap", "trap music", "türkçe trap", "trap rap"}
    },
    "drill": {
        "parent": "hip-hop",
        "aliases": {"drill", "uk drill", "turkish drill"}
    },
    "lo-fi hip-hop": {
        "parent": "hip-hop",
        "aliases": {"lo-fi", "lo fi", "lofi", "lo-fi hip-hop", "chillhop"}
    },
    "underground hip-hop": {
        "parent": "hip-hop",
        "aliases": {"underground hip-hop", "underground hip hop", "underground rap"}
    },
    "alternative hip-hop": {
        "parent": "hip-hop",
        "aliases": {"alternative hip-hop", "alt hip hop", "alternative rap"}
    },
    "jazz rap": {
        "parent": "hip-hop",
        "aliases": {"jazz rap", "jazz hip-hop"}
    },
    "conscious rap": {
        "parent": "hip-hop",
        "aliases": {"conscious", "conscious rap", "conscious hip-hop"}
    },
    # ── ROK DALI ─────────────────────────────────────────────────
    "rock": {
        "parent": None,
        "aliases": {"rock", "rock music", "türkçe rock", "classic rock"}
    },
    "alternative rock": {
        "parent": "rock",
        "aliases": {"alternative rock", "alt rock"}
    },
    "indie rock": {
        "parent": "rock",
        "aliases": {"indie rock"}
    },
    "garage rock": {
        "parent": "rock",
        "aliases": {"garage rock", "garage"}
    },
    "glam rock": {
        "parent": "rock",
        "aliases": {"glam rock", "glam"}
    },
    "hard rock": {
        "parent": "rock",
        "aliases": {"hard rock"}
    },
    "post-rock": {
        "parent": "rock",
        "aliases": {"post-rock", "post rock"}
    },
    "britpop": {
        "parent": "rock",
        "aliases": {"britpop", "brit pop"}
    },
    "anadolu rock": {
        "parent": "rock",
        "aliases": {"anadolu rock", "anatolian rock"}
    },
    # ── METAL DALI ───────────────────────────────────────────────
    "metal": {
        "parent": None,
        "aliases": {"metal", "heavy metal"}
    },
    "death metal": {"parent": "metal", "aliases": {"death metal"}},
    "black metal": {"parent": "metal", "aliases": {"black metal"}},
    "metalcore": {"parent": "metal", "aliases": {"metalcore", "nu metal"}},
    "industrial metal": {"parent": "metal", "aliases": {"industrial metal"}},
    # ── ELEKTRONİK DALI ──────────────────────────────────────────
    "elektronik": {
        "parent": None,
        "aliases": {"electronic", "elektronik", "edm", "electronica"}
    },
    "house": {"parent": "elektronik", "aliases": {"house", "deep house", "tech house"}},
    "techno": {"parent": "elektronik", "aliases": {"techno", "tekno"}},
    "dubstep": {"parent": "elektronik", "aliases": {"dubstep"}},
    "trip-hop": {
        "parent": "elektronik",
        "aliases": {"trip-hop", "trip hop"}
    },
    "ambient": {
        "parent": None,  # bağımsız — hem elektronik hem film müziği bağlamında kullanılır
        "aliases": {"ambient", "dark ambient"}
    },
    "downtempo": {
        "parent": "elektronik",
        "aliases": {"downtempo", "chillout", "chillwave"}
    },
    "industrial": {
        "parent": "elektronik",
        "aliases": {"industrial", "industrial rock"}
    },
    # ── POP DALI ─────────────────────────────────────────────────
    "pop": {
        "parent": None,
        "aliases": {"pop", "turkish pop", "türkçe pop", "dance pop"}
    },
    "indie pop": {"parent": "pop", "aliases": {"indie pop"}},
    "art pop": {"parent": "pop", "aliases": {"art pop"}},
    "electropop": {"parent": "pop", "aliases": {"electropop", "synthpop"}},
    "pop rap": {"parent": "pop", "aliases": {"pop rap"}},  # ayrıca hip-hop alt türü
    # ── SOUL/R&B DALI ────────────────────────────────────────────
    "r&b": {
        "parent": None,
        "aliases": {"r&b", "rnb", "rhythm and blues", "contemporary r&b"}
    },
    "soul": {"parent": "r&b", "aliases": {"soul"}},
    "neo-soul": {"parent": "r&b", "aliases": {"neo-soul", "neo soul"}},
    "alternative r&b": {"parent": "r&b", "aliases": {"alternative rnb", "alternative r&b", "alt r&b"}},
    # ── JAZZ DALI ────────────────────────────────────────────────
    "jazz": {
        "parent": None,
        "aliases": {"jazz"}
    },
    "bebop": {"parent": "jazz", "aliases": {"bebop"}},
    "fusion": {"parent": "jazz", "aliases": {"fusion", "jazz fusion"}},
    "cool jazz": {"parent": "jazz", "aliases": {"cool jazz", "modal jazz"}},
    # ── FOLK DALI ────────────────────────────────────────────────
    "folk": {
        "parent": None,
        "aliases": {"folk", "folk rock", "acoustic", "singer-songwriter"}
    },
    "indie folk": {"parent": "folk", "aliases": {"indie folk"}},
    "türk halk müziği": {
        "parent": None,
        "aliases": {"türk halk müziği", "turkish folk", "thm", "halk müziği"}
    },
    # ── PUNK DALI ────────────────────────────────────────────────
    "punk": {"parent": None, "aliases": {"punk", "punk rock"}},
    "pop punk": {"parent": "punk", "aliases": {"pop punk"}},
    # ── FİLM MÜZİĞİ DALI ────────────────────────────────────────
    "film müzikleri": {
        "parent": None,
        "aliases": {"film müzikleri", "film/oyun", "soundtrack", "score",
                    "ost", "film score", "game soundtrack"}
    },
    "instrumental": {
        "parent": None,  # cross-genre, bağımsız
        "aliases": {"instrumental", "composer"}
    },
    # ── KLASİK ───────────────────────────────────────────────────
    "klasik": {
        "parent": None,
        "aliases": {"classical", "classical music", "orchestral", "klasik"}
    },
    # ── TÜRK MÜZİĞİ ─────────────────────────────────────────────
    "arabesk": {"parent": None, "aliases": {"arabesk", "damar", "arabesque"}},
    "türk sanat müziği": {
        "parent": None,
        "aliases": {"türk sanat müziği", "tsm", "turkish classical music", "sanat müziği"}
    },
    "anadolu pop": {"parent": "pop", "aliases": {"anatolian pop", "anadolu pop"}},
    # ── DİĞER ────────────────────────────────────────────────────
    "reggae": {"parent": None, "aliases": {"reggae", "ska", "dancehall"}},
    "latin": {"parent": None, "aliases": {"latin", "reggaeton", "salsa", "bossa nova"}},
    "country": {"parent": None, "aliases": {"country", "americana"}},
    "blues": {"parent": None, "aliases": {"blues"}},
    "alternatif": {
        "parent": None,
        "aliases": {"alternatif", "alternative", "indie"}
    },
    "experimental": {"parent": None, "aliases": {"experimental"}},
}
```

### 5. Ağırlıklı Skor Algoritması

```python
# Kaynak güvenilirlik ağırlıkları
SOURCE_WEIGHTS = {
    "lastfm_track":       1.0,   # en spesifik
    "deezer_track":       0.9,
    "musicbrainz_rec":    0.85,  # recording araması (YENİ)
    "lastfm_artist":      0.6,
    "db_tracks":          0.7,   # kendi verimiz
    "musicbrainz_artist": 0.5,
    "deezer_artist":      0.3,   # en az güvenilir (yanlış eşleşme riski)
}

# Frekans bonusu (kaç kaynakta geçti)
FREQUENCY_BONUS = {1: 1.0, 2: 1.2, 3: 1.5, 4: 1.7}  # 4+ → 1.7

# Final skor = source_weight × (count/100) × frequency_bonus
# count: Last.fm'deki sayı (0-100 normalize); diğer kaynaklarda count=50 varsayılan
```

### 6. Slot Seçim Algoritması

```
1. Tüm kaynaklardan ham tag'leri topla
2. Alias → kanonik tür eşle
3. Her kanonik tür için final_skor hesapla
4. Sırala (yüksekten düşüğe)
5. Hiyerarşi filtresi:
   - Sıralı listede gez
   - Eğer bir türün parent'ı zaten seçilmişse → bu türü EKLE (spesifik bilgi)
   - Eğer bir türün alt türü zaten seçilmişse → bu türü ATLA (gereksiz üst tür)
6. İlk 3'ü al (track) veya ilk 5'i al (artist)
7. Slot ağırlıklarını ata: track=[0.60, 0.30, 0.10], artist=[0.40, 0.25, 0.15, 0.12, 0.08]
```

### 7. Boş Slot Doldurma

```
Track'te boş slot varsa → artist genre_data'sından track'te OLMAYAN ilk türü al
Track tamamen boşsa → artist'in ilk 3 türünü doğrudan koy, genre_source='artist_profile'
Tekrar yasağı: aynı tür hem track'te hem doldurmada olamaz
```

### 8. Deezer Artist Fallback — İsim Doğrulaması

```python
# Deezer artist araması yanlış kişi döndürebilir (Drake → Brezilyalı Drake)
# Önce difflib ile benzerlik kontrolü yap
from difflib import SequenceMatcher

def is_artist_match(query: str, found: str, threshold: float = 0.85) -> bool:
    ratio = SequenceMatcher(None, query.lower(), found.lower()).ratio()
    return ratio >= threshold

# Eşleşmiyorsa bu kaynağı KULLANMA, boş say
```

### 9. UI Katmanlaması

```
genre_data var → recap, zevk profili, lastly played, istatistik → HEPSİ
genre_data yok (lookup_failed) → istatistik (play count) → GÖSTER
                                → recap, zevk profili, lastly played → GİZLE
```

### 10. Başarısız Track/Artist

```
4 kaynak da boşsa → lookup_failed_at yaz, KALİCİ (retry yok)
UI'dan gizle, istatistiklerde say
```

---

## Tüm Kaynak Akışı (Yeni Sistem)

```
ZIP gelir → track'ler DB'ye düşer → enrichment cron çalışır

Her track için:
  ┌─ Katman 0: DB artist cache (30 gün TTL)
  │   → artists tablosunda bu sanatçı var ve taze mi?
  │   → Evet: artist profile hazır, direkt slot doldurma için kullan
  │
  ├─ Katman 1: DB track'lerden genre çoğunluğu (sıfır API)
  │   → Bu track'in aynı isimli başka versiyonu var mı genres'li?
  │
  ├─ Katman 2a: Deezer track araması (artist + title)
  │   → /search?q=artist:"X" track:"Y" → album → genres
  │
  ├─ Katman 2b: Last.fm track.getTopTags (artist + title)
  │
  ├─ Katman 2c: MusicBrainz recording araması (YENİ)
  │   → /recording?query=artist:"X" AND recording:"Y"
  │
  ├─ Katman 3a: Last.fm artist.getTopTags
  │
  ├─ Katman 3b: MusicBrainz artist tags
  │
  ├─ Katman 3c: DB'deki bu sanatçının track'lerinden genre frekansı
  │
  └─ Katman 3d: Deezer artist fallback (İSİM DOĞRULAMALI, en sona)
      → difflib > 0.85 eşleşmiyorsa kullanma

Tüm kaynaklar toplandı → ağırlıklı skor algoritması → hiyerarşi filtresi
→ track: 3 slot, artist: 5 slot → genre_data jsonb yaz → genres[] güncelle
→ Hiçbirinden sonuç yok → lookup_failed_at (kalıcı)
```

---

## Dosya Haritası (Yapılacak)

| Dosya | İşlem |
|---|---|
| `supabase/migrations/0019_artists_genre_profile.sql` | Yeni — artists tablosu |
| `supabase/migrations/0020_tracks_genre_data.sql` | Yeni — genre_data jsonb + genre_source |
| `worker/app/services/genre_normalize.py` | TAM YENİDEN YAZ — hiyerarşik sözlük + skor algoritması |
| `worker/app/services/musicbrainz_genre.py` | Yeni — hem artist hem recording araması |
| `worker/app/services/artist_profile.py` | Yeni — 4 kaynaktan profil inşası + DB cache |
| `worker/app/pipeline/genre_runner.py` | Değiştir — yeni akış, tüm katmanlar, genre_data yazımı |
| `worker/tests/test_genre_normalize.py` | Güncelle — hiyerarşi + skor testleri |
| `worker/tests/test_musicbrainz_genre.py` | Yeni |
| `worker/tests/test_artist_profile.py` | Yeni |
| `worker/tests/test_genre_runner.py` | Güncelle |

---

## Task Listesi (Sıralı)

### Task 0: Normalize Sözlüğü — Hiyerarşik Yeniden Yazım
- `genre_normalize.py` tamamen yeniden yaz
- `GENRE_HIERARCHY` dict (yukarıdaki yapı)
- `SOURCE_WEIGHTS`, `FREQUENCY_BONUS` sabitleri
- `normalize_genres(raw, source)` → ham tag + kaynak alır, kanonik tür + skor döner
- `select_slots(scored_genres, max_slots)` → hiyerarşi filtresi + slot ağırlıkları
- Testler: mevcut testler + yeni hiyerarşi testleri

### Task 1: DB Migration
- `0019_artists_genre_profile.sql` — artists tablosu
- `0020_tracks_genre_data.sql` — genre_data jsonb + genre_source
- Supabase MCP ile uygula

### Task 2: MusicBrainz Servisi (Artist + Recording)
- `musicbrainz_genre.py`
- `get_musicbrainz_artist_genres(artist, http) -> list[str]`
- `get_musicbrainz_recording_genres(artist, title, http) -> list[str]` (YENİ)
- Rate limit: 1.1sn sleep, User-Agent header zorunlu

### Task 3: Artist Profile Servisi
- `artist_profile.py`
- `get_or_build_artist_profile(artist, client, http, lastfm_key) -> dict`
  - döner: `{"slots": [...], "weights": [...], "sources": {...}}`
- 30 gün TTL cache, 4 kaynak başarısız → kalıcı lookup_failed_at

### Task 4: Genre Runner Yeniden Yazım
- Tüm katmanları entegre et
- Ağırlıklı skor algoritması
- `genre_data` jsonb yaz
- `genres[]` güncelle (genre_data.slots ile senkron)
- Deezer artist fallback'e isim doğrulaması ekle

### Task 5: Mevcut Verileri Sıfırla (Backfill)
```sql
UPDATE tracks
SET genres = NULL,
    genre_lookup_failed_at = NULL,
    genre_source = NULL,
    genre_data = NULL
WHERE genres IS NOT NULL OR genre_lookup_failed_at IS NOT NULL;
```
Bu SQL Supabase MCP ile çalıştırılır. ~11.227 satır etkilenir.

### Task 6: UI Katmanlaması
- `genres IS NULL` olan track'leri recap/lastly played/zevk profilinden gizle
- `genre_data.weights` kullanan bileşenler için tip tanımları
- Etkilenen dosyalar: `src/` altında genres kullanan her bileşen

### Task 7: Dokümantasyon + Log
- `docs/vision/rosso-technical.md` → genre DNA sistemi bölümü güncelle
- `docs/superpowers/plans/2026-06-30-admin-panel.md` → tamamlandı işaretle
- `logs/2026-07-01.md` → genre DNA oturumu özeti
- Bu handoff dosyasını arşivle

---

## Önemli Notlar

### MusicBrainz Recording Araması (Henüz Test Edilmedi)
```
GET https://musicbrainz.org/ws/2/recording?query=artist:"Drake" AND recording:"God's Plan"&limit=1&fmt=json
```
İlk iş olarak bu aramanın çıktısını test et — tag dönüyor mu, nasıl bir yapı?

### Deezer Artist Fallback — Dry Run Tespiti
- Drake araması → Brezilyalı Drake döndürdü (yanlış)
- SALİ araması → Saliva rock grubu döndürdü (yanlış)
- difflib eşik: 0.85 önerildi, test ederek ayarla

### genre_data Formatı (Kesin)
```json
{
  "slots": ["hip-hop", "r&b", "pop"],
  "weights": [0.60, 0.30, 0.10],
  "raw_scores": {
    "hip-hop": 262.7,
    "r&b": 25.1,
    "pop": 5.76
  },
  "sources": {
    "hip-hop": ["lastfm_track", "lastfm_artist", "musicbrainz_artist"],
    "r&b": ["lastfm_artist"],
    "pop": ["lastfm_artist", "musicbrainz_artist"]
  }
}
```

### Test Komutları
```bash
cd worker && pytest tests/ -v              # tüm suite
cd worker && pytest tests/test_genre_normalize.py -v   # sözlük testleri
```

### Commit Stili
Türkçe, küçük, anlamlı:
```
feat(worker): hiyerarşik genre normalize sözlüğü
feat(db): artists tablosu ve tracks.genre_data migration
feat(worker): MusicBrainz recording + artist genre servisi
feat(worker): artist profile — 4 kaynak, ağırlıklı, 30 gün cache
feat(worker): genre_runner yeniden yazım — ağırlıklı DNA sistemi
fix(db): tüm genre verileri sıfırlandı — temiz başlangıç
```

---

## Başlangıç Kontrol Listesi (Yeni Oturumda İlk Yapılacaklar)

1. `git status` → branch: feature/phase-5 olmalı
2. `cd worker && pytest tests/ -v` → mevcut testler geçiyor mu?
3. MusicBrainz recording aramasını test et (henüz denenmedi)
4. Task 0'dan başla: genre_normalize.py yeniden yazım

---

*Bu döküman önceki oturumun tüm araştırma, dry run ve tasarım kararlarını kapsar.*
*Ek bağlam için: `docs/superpowers/plans/2026-07-01-artist-genre-profile-dry-run.md`*
