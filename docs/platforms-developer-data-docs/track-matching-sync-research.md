# Track Matching & Library Sync — Araştırma Notları

> **Kaynak:** Notebook LM — Spotify, Apple Music API, ytmusicapi dokümantasyonu  
> **Tarih:** Haziran 2025  
> **Amaç:** Faz 6 (Migration + Library Sync) için mimari kararları desteklemek

---

## TRACK MATCHING — GENEL

### 1. ISRC Null Durumları

**Notebook LM Cevabı:**
ISRC, Spotify'da `TrackObject.external_ids.isrc` altında geliyor.
Şu durumlarda null veya boş `{}` dönüyor:

```
Local Files    → external_ids boş ({}) — kullanıcı kendi MP3'ünü eklemiş
Podcast        → EpisodeObject kullanır, isrc alanı yok
Audiobook      → ChapterObject kullanır, isrc alanı yok
Bazı bölgesel  → Lisans kısıtlamalı içerikler (belirsiz)
```

**Mimari Karar:**
```typescript
// Track matching öncelik sırası — kesinleşti
async function matchTrack(sourceTrack: SourceTrack, targetPlatform: Platform) {
  // 1. ISRC varsa — en güvenilir (%99+)
  if (sourceTrack.isrc) {
    const match = await findByISRC(sourceTrack.isrc, targetPlatform)
    if (match) return { track: match, confidence: 'high', method: 'isrc' }
  }

  // 2. ISRC yoksa — title + artist fuzzy match (%85-90)
  const match = await findByTitleArtist(
    sourceTrack.title,
    sourceTrack.artists,
    targetPlatform
  )
  if (match) return { track: match, confidence: 'medium', method: 'fuzzy' }

  // 3. Hiçbiri tutmadı
  return { track: null, confidence: 'none', method: 'unmatched' }
}
```

---

### 2. Versiyonlar ve ISRC (Remastered, Live, Acoustic)

**Notebook LM Cevabı:**
- Spotify "single" ve "albüm" versiyonlarını ayrı tutuyor
- Bölgesel lisans farklılıkları için Track Relinking var
- **Müzik endüstrisi standardı (IFPI):** Her değişiklik = yeni ISRC
  - Remastered → farklı ISRC
  - Live → farklı ISRC
  - Acoustic → farklı ISRC
  - Clean/Explicit → farklı ISRC

**Mimari Karar:**
```
Migration stratejisi:
  1. ISRC ile birebir eşleştir (örn. Remastered → Remastered)
  2. Bulunamazsa → orijinal versiyona fallback
  3. O da yoksa → unmatched listesine al

Kullanıcıya göster:
  "Bohemian Rhapsody (Remastered) → Bohemian Rhapsody ile eşleştirildi"
  (versiyon farkı varsa badge ile bildir)
```

---

### 3. Fuzzy Matching Algoritması

**Notebook LM Cevabı:**
Dokümanlarda algoritma bilgisi yok.
Genel best practice (bağımsız kaynak):
- Token-based + Levenshtein/Damerau-Levenshtein hibrit en iyi sonucu veriyor
- "feat." sorunu: bir platform title'da, diğeri artist dizisinde saklıyor

**Mimari Karar:**
```python
import re
from difflib import SequenceMatcher

def normalize_title(title: str) -> str:
    """
    Platformlar arası title tutarsızlıklarını gider.
    "Don't" = "Dont" = "dont" → hepsi "dont" olur
    """
    title = title.lower()
    # Noktalama temizle
    title = re.sub(r"[^\w\s]", "", title)
    # Aksanlı → ASCII
    title = title.encode('ascii', 'ignore').decode('ascii')
    # Çoklu boşluk
    title = re.sub(r'\s+', ' ', title).strip()
    return title

def extract_featuring(title: str) -> tuple[str, list[str]]:
    """
    "Song Name (feat. Artist2, Artist3)" → ("Song Name", ["Artist2", "Artist3"])
    Featuring sanatçıları title'dan çıkar, artist listesine ekle
    """
    feat_pattern = r'\s*[\(\[]?(?:feat|ft|featuring)\.?\s+([^\)\]]+)[\)\]]?'
    match = re.search(feat_pattern, title, re.IGNORECASE)
    
    if match:
        feat_artists = [a.strip() for a in match.group(1).split(',')]
        clean_title = re.sub(feat_pattern, '', title, flags=re.IGNORECASE).strip()
        return clean_title, feat_artists
    
    return title, []

def calculate_match_score(source: dict, candidate: dict) -> float:
    """
    0.0 - 1.0 arası skor
    0.85+ → eşleşme kabul
    """
    # Title benzerliği (ağırlık: 0.5)
    title_score = SequenceMatcher(
        None,
        normalize_title(source['title']),
        normalize_title(candidate['title'])
    ).ratio()
    
    # Artist benzerliği (ağırlık: 0.4)
    source_artists = set([normalize_title(a) for a in source['artists']])
    candidate_artists = set([normalize_title(a) for a in candidate['artists']])
    artist_overlap = len(source_artists & candidate_artists)
    artist_score = artist_overlap / max(len(source_artists), 1)
    
    # Duration toleransı (ağırlık: 0.1)
    # ±10 saniye tolerans
    duration_diff = abs(source.get('duration_ms', 0) - candidate.get('duration_ms', 0))
    duration_score = 1.0 if duration_diff < 10000 else 0.0
    
    return (title_score * 0.5) + (artist_score * 0.4) + (duration_score * 0.1)

MATCH_THRESHOLD = 0.85  # altı → unmatched
```

---

### 4. String Normalizasyonu

**Notebook LM Cevabı:**
Dokümanlarda yok. Genel best practice:
lowercase → aksanlı → ASCII → noktalama sil → pipeline

**Mimari Karar:**
```python
# Türkçe karakterler özel case — Apple Music search için
TR_MAP = str.maketrans('şğıöüçŞĞİÖÜÇ', 'sgioucSGIOUC')

def normalize_for_search(term: str) -> str:
    return term.translate(TR_MAP).lower()

# Arama stratejisi:
# 1. Orijinal haliyle ara
# 2. Sonuç yok veya score < 0.85 → Türkçe normalize edip tekrar ara
# 3. Hâlâ yok → unmatched
```

---

## SPOTIFY — LIBRARY SYNC

### 5. snapshot_id — Diff Sinyali

**Notebook LM Cevabı:**
- Her değişiklik (ekle/sil/sırala) yeni snapshot kaydeder ✅
- API her işlemde güncel snapshot_id döndürür ✅
- Eşzamanlı değişiklikleri takip için tasarlanmış ✅
- **Güvenilir diff sinyali olarak kullanılabilir** ✅

**Mimari Karar:**
```sql
-- playlists tablosuna snapshot_id zaten eklendi
-- Sync akışı:
-- 1. DB'deki snapshot_id ile API'deki snapshot_id karşılaştır
-- 2. Aynıysa → no-op (hiçbir şey yapma)
-- 3. Farklıysa → playlist içeriğini çek, diff hesapla, yaz

SELECT snapshot_id FROM playlists
WHERE platform = 'spotify' AND platform_id = $1;

-- Eşitse sync atla (maliyet sıfır)
-- Farklıysa içerik çek
```

---

### 6. Şarkı Sırası (Position) Sync

**Notebook LM Cevabı:**
- Spotify'da position kritik — "hangi sırayla çalınacağı" kullanıcı tercihi ✅
- `position` parametresiyle ekleme yapılabiliyor ✅
- Reorder endpoint var ✅

**Mimari Karar:**
```
İlk versiyon: position sync YOK
Sebep: 3 platformun da position mantığı farklı, 
       senkronize etmek çok karmaşık
       
İlk versiyon davranışı:
  - Şarkı listesi (içerik) senkronize edilir
  - Sıra korunmaz, hedef platforma append edilir
  - Kullanıcıya bildir: "Şarkı sırası korunmadı"
  
v2'de eklenecek:
  - Position-aware sync (opsiyonel toggle)
```

---

### 7. Collaborative Playlist'ler

**Notebook LM Cevabı:**
- `playlist-read-collaborative` scope gerekli ✅
- Conflict → snapshot_id ile yönetilir ✅
- API otomatik merge eder ✅

**Mimari Karar:**
```
İlk versiyon: Collaborative playlist'ler sync kapsamı DIŞINDA
Sebep: Conflict senaryoları fazla karmaşık,
       5 kullanıcılık dev aşamasında edge case

Settings'te toggle:
  "Ortak (collaborative) playlist'leri senkronize et"
  → Varsayılan: kapalı
  → Açılınca: snapshot_id tabanlı merge
```

---

### 8. Development Mode'da API Sync

**Notebook LM Cevabı:**
- Playlist okuma/yazma endpoint'leri AÇIK ✅
- 5 kullanıcı limiti geçerli ✅
- Premium abonelik zorunlu (geliştirici için) ✅
- Export olmadan direkt API sync mümkün ✅

**Mimari Karar:**
```
5 allowlist kullanıcısı için:
  - Tam API sync (real-time)
  - snapshot_id ile diff-based

Diğer kullanıcılar için (Extended Access'e kadar):
  - Sadece data export
  - Playlist sync: manuel upload
```

---

## APPLE MUSIC — LIBRARY SYNC

### 9. Playlist'ten Şarkı Silme

**Notebook LM Cevabı:**
- Spesifik şarkı silme endpoint'i dokümanda YOK ❌
- Sadece append-only destekleniyor
- Sil + yeniden oluştur → yeni ID alır → veri tutarsızlığı riski

**Kritik Mimari Karar:**
```
Apple Music sync = APPEND-ONLY

Akış:
  1. Mevcut playlist içeriğini çek (/v1/me/library/playlists/{id}/tracks)
  2. Eklenecek yeni şarkıları hesapla (diff)
  3. Sadece yeni şarkıları sona ekle
  4. Silinecek şarkılar → kullanıcıya bildir, otomatik silme YOK

UI mesajı:
  "3 şarkı eklendi. 1 şarkı Spotify'da silindi ama Apple Music'te korundu.
   Manuel silmek için: [Apple Music'te aç]"
```

---

### 10. Büyük Playlist Pagination

**Notebook LM Cevabı:**
- `limit` + `offset` + `next` pagination ✅
- 500+ şarkı için next linki takip et ✅
- Max limit belirsiz

**Mimari Karar:**
```typescript
async function getAllPlaylistTracks(playlistId: string): Promise<Track[]> {
  const all: Track[] = []
  let url = `/v1/me/library/playlists/${playlistId}/tracks?limit=100`
  
  while (url) {
    const res = await appleMusicFetch(url)
    all.push(...res.data)
    url = res.next || null  // next yoksa dur
    
    if (url) await sleep(200)  // rate limit koruması
  }
  
  return all
}
```

---

### 11. Bölgesel Kısıtlamalar (Storefront)

**Notebook LM Cevabı:**
- Türkiye'de olmayan şarkı için `storefront=tr` → `404 Not Found` ✅
- **Equivalencies** özelliği var: bir storefront'taki ID ile başka storefront'taki eşdeğerini bul ✅

**Mimari Karar:**
```typescript
async function findTrackInAppleMusic(
  isrc: string,
  storefront: string = 'tr'
): Promise<AppleTrack | null> {
  // 1. TR kataloğunda ara
  try {
    const res = await fetch(`/v1/catalog/tr/songs?filter[isrc]=${isrc}`)
    if (res.data?.length) return res.data[0]
  } catch {}
  
  // 2. TR'de yok → US'te ara + Equivalencies ile TR versiyonunu bul
  try {
    const usRes = await fetch(
      `/v1/catalog/us/songs?filter[isrc]=${isrc}&include=equivalents`
    )
    if (usRes.data?.length) return usRes.data[0]
  } catch {}
  
  return null  // unmatched
}
```

---

### 12. Batch Insert Limiti

**Notebook LM Cevabı:**
- "Yeni şarkılar" (çoğul) eklenebiliyor — batch destekleniyor
- Maksimum sayı belirsiz
- Rate limit: 429 → istek hızını azalt → düzelir

**Mimari Karar:**
```typescript
const APPLE_BATCH_SIZE = 50  // belirsiz olduğu için güvenli başlangıç

async function addTracksToPlaylist(
  playlistId: string,
  trackIds: string[]
): Promise<void> {
  // 50'şerli batch'lerle ekle
  for (let i = 0; i < trackIds.length; i += APPLE_BATCH_SIZE) {
    const batch = trackIds.slice(i, i + APPLE_BATCH_SIZE)
    
    try {
      await appleMusicFetch(`/v1/me/library/playlists/${playlistId}/tracks`, {
        method: 'POST',
        body: { data: batch.map(id => ({ id, type: 'songs' })) }
      })
    } catch (err) {
      if (err.status === 429) {
        await sleep(5000)  // 5 saniye bekle
        i -= APPLE_BATCH_SIZE  // bu batch'i tekrar dene
      }
    }
    
    await sleep(200)  // batch arası bekleme
  }
}
```

---

## YOUTUBE MUSIC — LIBRARY SYNC

### 13. get_playlist ve Pagination

**Notebook LM Cevabı:**
- `get_playlist(playlistId, limit=100)` varsayılan limit 100
- `limit=None` → tüm şarkıları çek (continuation otomatik)
- 500+ şarkı için `limit=None` kullan ✅

**Mimari Karar:**
```python
def get_all_playlist_tracks(playlist_id: str) -> list:
    """
    limit=None: sunucudan continuation gelmeyene kadar çek
    Performans notu: büyük playlist'lerde yavaş olabilir,
    background job olarak çalıştır
    """
    return ytmusic.get_playlist(playlist_id, limit=None)['tracks']
```

---

### 14. Şarkı Silme ve Quota

**Notebook LM Cevabı:**
- `remove_playlist_items(playlistId, videos)` mevcut ✅
- `videos` = get_playlist'ten dönen dict listesi (setVideoId içermeli)
- **ytmusicapi ile silme = 0 quota** (web taklit ediyor) ✅
- YouTube Data API v3 ile silme = 50 unit/şarkı

**Kritik Mimari Karar:**
```python
# ytmusicapi kullan — quota tüketmez
# Silme işlemi için get_playlist'ten gelen dict'i kullan

current = ytmusic.get_playlist(playlist_id, limit=None)['tracks']
to_remove = [t for t in current if t['videoId'] in remove_ids]
ytmusic.remove_playlist_items(playlist_id, to_remove)

# ASLA YouTube Data API v3 ile silme yapma
# 10 şarkı = 500 unit = günlük kotanın %5'i
```

---

### 15. Eş Zamanlı Değişiklik (Concurrency)

**Notebook LM Cevabı:**
- YouTube Data API: ETag ile 412 Precondition Failed ✅
- ytmusicapi: ETag yok, ama spesifik ID hedefli silme tüm listeyi ezmez
- Güvenli yaklaşım: sync başlamadan önce get_playlist ile fresh snapshot al

**Mimari Karar:**
```python
async def sync_playlist(playlist_id: str, desired_tracks: list):
    # 1. En güncel hali çek (sync başında)
    current = ytmusic.get_playlist(playlist_id, limit=None)['tracks']
    current_ids = {t['videoId'] for t in current}
    desired_ids = {t['videoId'] for t in desired_tracks}
    
    # 2. Diff hesapla
    to_add = [t for t in desired_tracks if t['videoId'] not in current_ids]
    to_remove = [t for t in current if t['videoId'] not in desired_ids]
    
    # 3. Önce ekle, sonra sil (kayıp riski azalır)
    if to_add:
        ytmusic.add_playlist_items(
            playlist_id,
            [t['videoId'] for t in to_add],
            duplicates=False
        )
    
    if to_remove:
        ytmusic.remove_playlist_items(playlist_id, to_remove)
```

---

### 16. Oluşturulan Playlist Görünümü

**Notebook LM Cevabı:**
- Normal ve organik görünür ✅
- Title, description, PRIVATE/PUBLIC/UNLISTED ayarlanabilir ✅
- Kapak görseli: ilk 4 şarkının kolajı (otomatik) — özel kapak yok

**Mimari Karar:**
```python
# Auto-playlist oluşturma
ytmusic.create_playlist(
    title="Nisan 2025 — Top 50",
    description="Rosso tarafından oluşturuldu • Nisan 2025",
    privacy_status="PRIVATE"  # varsayılan private
)

# Kapak görseli: otomatik kolaj — kabul edilebilir
# İleride: kullanıcı tercihiyle PUBLIC yapılabilir
```

---

## Özet — Sync Mimarisi Kararları

| Konu | Karar |
|---|---|
| ISRC null durumu | Local files ve podcast'lerde null — fuzzy'ye düş |
| Versiyon eşleştirme | Birebir ISRC → orijinale fallback → unmatched |
| Fuzzy threshold | 0.85 ve üzeri eşleşme kabul |
| Featuring normalizasyon | Title'dan çıkar, artist listesine ekle |
| Spotify snapshot_id | Güvenilir diff sinyali — kullan |
| Spotify position sync | v1'de yok, v2'de opsiyonel |
| Spotify collaborative | v1'de kapalı, toggle ile açılabilir |
| Apple Music silme | Append-only — silme bildirimi, otomatik silme yok |
| Apple Music storefront | TR → bulamazsa US + Equivalencies |
| Apple Music batch | 50'şerli, 429'da retry |
| YT Music silme | ytmusicapi kullan (0 quota) |
| YT Music playlist | limit=None ile tüm şarkıları çek |
| YT Music concurrency | Sync başında fresh snapshot al |
| YT Music kapak | Otomatik kolaj, özel kapak yok |
