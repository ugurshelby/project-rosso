# Platform API Limitleri — Araştırma Notları

> **Kaynak:** Notebook LM — Apple Music API + ytmusicapi dokümantasyonu  
> **Tarih:** Haziran 2025  
> **Amaç:** Faz 5 (Platform Bağlantıları) ve Faz 6 (Migration + Sync) için mimari kararları desteklemek

---

## APPLE MUSIC

### 1. Pagination — /v1/me/library/songs

**Notebook LM Cevabı:**
- `limit` + `offset` parametreleriyle çalışıyor
- Yanıtta `next` linki var → devam sayfası var demek
- `next` yoksa → son sayfa
- Maksimum limit değeri dokümanda belirtilmemiş, her kaynağın kendi default fetch limit'i var

**Mimari Karar:**
```typescript
async function getAllLibrarySongs(musicUserToken: string): Promise<Track[]> {
  const all: Track[] = []
  let offset = 0
  const limit = 100  // maksimum ne olduğu belirsiz, 100 ile başla
  
  while (true) {
    const res = await fetch(
      `/v1/me/library/songs?limit=${limit}&offset=${offset}`,
      { headers: { 'Music-User-Token': musicUserToken } }
    )
    const data = await res.json()
    all.push(...data.data)
    
    if (!data.next) break  // next yoksa bitti
    offset += limit
    
    // Rate limit koruması
    await sleep(100)
  }
  
  return all
}
```

**Rate Limit:** 429 Too Many Requests dönebilir.
Apple'ın rate limit değeri belirsiz — exponential backoff zorunlu.

---

### 2. musicUserToken Süresi ve Yenileme

**Notebook LM Cevabı:**
- Developer Token max **6 ay** geçerli (kesin bilgi)
- musicUserToken süresi dokümanda belirtilmemiş
- MusicKit JS token'ı otomatik ekleyip yönetiyor (detay yok)

**Mimari Karar:**
```
Developer Token:
  - Backend'de üretilir, max 6 ay
  - Cron job ile 5. ayın sonunda otomatik yenile
  - Yenileme başarısız olursa alert gönder

musicUserToken:
  - Süresi belirsiz — güvenli yaklaşım:
    → Her API çağrısında 401 kontrolü yap
    → 401 gelirse kullanıcıdan yeniden auth iste
    → Frontend'de MusicKit.getInstance().unauthorize() → authorize()
```

---

### 3. Katalog Dışı Şarkılar (Kullanıcı Yüklemeleri)

**Notebook LM Cevabı:**
- Kullanıcının iCloud Müzik Kütüphanesi'nde kendi yüklediği şarkılar var
- Bunların **library identifier**'ı var, catalog ID'sinden farklı
- Geçersiz/bulunamayan ID'ler hata vermeden **ignore** ediliyor

**Mimari Karar:**
```
Migration sırasında kullanıcı yüklemesi olan şarkılar:
  - Apple ID ile arama yapılır
  - Bulunamazsa ISRC ile dene
  - ISRC yoksa title+artist fuzzy match
  - Hiçbiri tutmazsa → "unmatched" listesine al
  
Kritik: Apple, geçersiz ID'yi sessizce ignore eder.
Başarı/hata için response'taki actual track count'u kontrol et,
sadece 200 OK'e güvenme.
```

---

### 4. ISRC Erişimi

**Notebook LM Cevabı:**
- `/v1/catalog/.../songs` endpoint'inden erişiliyor
- `Song` nesnesinin standart `attributes` içinde `isrc` alanı var
- Response: normal Song nesnesi, `attributes.isrc` dolu geliyor

**Mimari Karar:**
```typescript
// Catalog search + ISRC çekme
const res = await fetch(
  `/v1/catalog/tr/search?term=${query}&types=songs&limit=5`,
  { headers: { Authorization: `Bearer ${developerToken}` } }
)
const song = res.data.results.songs.data[0]
const isrc = song.attributes.isrc  // buradan gelir
```

**Cross-platform eşleştirme akışı:**
```
Spotify track URI → Spotify API → tracks/{id} → ISRC
Apple catalog search → song.attributes.isrc → eşleştir
```

---

### 5. Türkçe Karakter Normalizasyonu

**Notebook LM Cevabı:** Bu konuda dokümanda hiçbir bilgi yok.

**Mimari Karar:**
```typescript
// Güvenli yaklaşım: her iki versiyonu da dene
function normalizeForSearch(term: string): string {
  return term
    .toLowerCase()
    .replace(/ş/g, 's').replace(/ğ/g, 'g')
    .replace(/ı/g, 'i').replace(/ö/g, 'o')
    .replace(/ü/g, 'u').replace(/ç/g, 'c')
}

// Arama stratejisi:
// 1. Orijinal haliyle ara ("şarkı")
// 2. Sonuç yoksa normalize ederek ara ("sarki")
// 3. Hâlâ yoksa unmatched
```

---

### 6. Playlist Sync Stratejisi

**Notebook LM Cevabı:**
- Belgelerde sadece "playlist'in sonuna şarkı ekleme" destekleniyor
- Diff bazlı güncelleme veya silme API'si dokümanda belirtilmemiş

**Kritik Mimari Karar:**
```
Apple Music playlist sync için "replace" (sil + yeniden ekle) 
stratejisi KULLANILAMAZ çünkü silme API'si belirsiz.

Güvenli strateji: APPEND-ONLY
  1. Mevcut playlist içeriğini çek
  2. Eklenecek yeni şarkıları hesapla (diff)
  3. Sadece yeni şarkıları SONA ekle
  4. Kullanıcıya "X şarkı eklendi" bildir

Silinecek şarkılar için: kullanıcıya bildir, otomatik silme yok.
Bu "destructive sync" riskini ortadan kaldırır.
```

---

### 7. Abonelik Gerekliliği

**Notebook LM Cevabı:**
- Sadece Developer Token ile public catalog'a erişilebilir (ücretsiz)
- Kullanıcı verisi (library, playlists) için Music User Token gerekli → abonelik şart
- Abonesi olmayan kullanıcılara abonelik teklifi sunulabilir

**Mimari Karar:**
```typescript
// Bağlantı akışı
async function connectAppleMusic(): Promise<void> {
  const music = MusicKit.getInstance()
  
  try {
    await music.authorize()
    const token = music.musicUserToken
    
    // Abonelik kontrolü
    const sub = await music.api.music('/v1/me/subscription')
    if (!sub.data?.attributes?.isEligibleForTrial && 
        !sub.data?.attributes?.isSubscribed) {
      // Abonelik yok — sadece catalog özelliklerini aç
      // Library sync, auto-playlist devre dışı
      throw new Error('APPLE_MUSIC_NO_SUBSCRIPTION')
    }
  } catch (err) {
    // Kullanıcıya net mesaj: "Library özellikler için Apple Music aboneliği gerekli"
  }
}
```

---

## YOUTUBE MUSIC (ytmusicapi)

### 8. OAuth Stabilitesi

**Notebook LM Cevabı:**
- Resmi olmayan kütüphane — Google tarafından desteklenmiyor
- Web tarayıcısı isteklerini taklit ediyor → Google güncellemesinde kırılabilir
- **Kasım 2024:** Önemli breaking change — Client ID + Secret zorunlu hale geldi
- Metrik/stabilite verisi yok

**Mimari Karar:**
```typescript
// YTMusicService izolasyonu — kritik
class YTMusicService {
  private healthy = true
  
  async healthCheck(): Promise<boolean> {
    try {
      await this.client.get_library_playlists()
      this.healthy = true
    } catch {
      this.healthy = false
      logger.warn('YT Music service down — other platforms unaffected')
    }
    return this.healthy
  }
}

// Her gece 03:00'te health check
// Down olursa dashboard'da "YT Music geçici olarak kullanılamıyor" badge'i
```

---

### 9. Quota Tüketimi ve Migration Limiti

**Notebook LM Cevabı:**
- Günlük limit: **10.000 unit**
- `playlists.insert` (yeni playlist): **50 unit**
- `playlistItems.insert` (şarkı ekleme): **50 unit / şarkı**
- Formül: `50 + (şarkı_sayısı × 50)`

**Hesaplamalar:**
```
20 şarkılık playlist:  50 + (20 × 50) = 1.050 unit → günde ~9 playlist
50 şarkılık playlist:  50 + (50 × 50) = 2.550 unit → günde ~3 playlist
100 şarkılık playlist: 50 + (100 × 50) = 5.050 unit → günde ~1 playlist

Monthly Top 50 (aylık otomatik): 2.550 unit / kullanıcı
5 kullanıcı × 2.550 = 12.750 unit → LİMİT AŞILIR
```

**Kritik Mimari Karar:**
```
YT Music quota için kullanıcı başına günlük budget tracker zorunlu.

Strateji:
  1. Quota tracker: Redis'te günlük sayaç (gece 00:00'de sıfırla)
  2. Her işlemden önce kalan quota'yı kontrol et
  3. Yetersizse işlemi kuyruğa al, ertesi güne ötele
  4. Auto-playlist'ler gece işlenir, sırayla (1 kullanıcı/gece)
  5. Kullanıcıya: "YT Music playlist'iniz oluşturuldu / 
     YT Music quota doldu, yarın eklenecek"

quota_tracker: {
  user_id: string,
  date: string,        // YYYY-MM-DD
  yt_units_used: number,
  yt_units_limit: 10000
}
```

---

### 10. Video Versiyon Seçimi (Audio vs Video vs UGC)

**Notebook LM Cevabı:**
- ytmusicapi `videoType` alanı döndürüyor
- `ATV` = Official Audio (sadece kapak + ses) — stüdyo kaydı
- `OMV` = Original Music Video (klip)
- `UGC` = User Generated Content (kullanıcı yüklemesi)
- `OFFICIAL_SOURCE_MUSIC` = Resmi ama parçaya özgü olmayan

**Mimari Karar:**
```python
# Migration ve auto-playlist için tercih sırası:
PREFERRED_VIDEO_TYPES = ['ATV', 'OMV', 'OFFICIAL_SOURCE_MUSIC', 'UGC']

def select_best_result(results: list) -> dict | None:
    for preferred_type in PREFERRED_VIDEO_TYPES:
        for result in results:
            if result.get('videoType') == preferred_type:
                return result
    return results[0] if results else None
```

---

### 11. YT Music'te ISRC

**Notebook LM Cevabı:** Dokümanlarda hiçbir bilgi yok. Harici doğrulama gerekli.

**Mimari Karar:**
```
YT Music için ISRC kullanılamaz → title+artist matching zorunlu.

YT Music track matching stratejisi:
  1. "{title} {artist}" araması yap
  2. videoType = ATV olan ilk sonucu al
  3. Duration farkı kontrol et (±10 saniye tolerance)
  4. Title similarity skoru hesapla (>0.8 eşleşme say)
  5. Hiçbiri tutmazsa unmatched
```

---

### 12. get_library_songs ve get_history Limitleri

**Notebook LM Cevabı:**
- `get_library_songs`: varsayılan limit **25**, artırılabilir
- Kütüphane pagination yaparak istenilen sayıya ulaşır
- `get_history`: limit parametresi yok, ters kronolojik sıra

**Mimari Karar:**
```python
# Tüm library'yi çek
songs = ytmusic.get_library_songs(limit=10000)  # büyük bir sayı ver

# History için — limit yok, ne kadar dönerse o
history = ytmusic.get_history()
# get_history'den gelen veriyi play_events'e ekle
# source = 'api_realtime', platform = 'yt_music'
```

---

### 13. Duplicate Şarkı Ekleme

**Notebook LM Cevabı:**
- YouTube Data API v3: `videoAlreadyInPlaylist` hatası döner
- ytmusicapi: `add_playlist_items(duplicates=False)` — varsayılan duplicate engeller

**Mimari Karar:**
```python
# Her zaman duplicates=False kullan (default ama açıkça belirt)
ytmusic.add_playlist_items(
    playlistId=playlist_id,
    videoIds=video_ids,
    duplicates=False  # açıkça belirt
)

# Uygulama seviyesinde de kontrol et (savunmacı programlama)
existing_ids = {t['videoId'] for t in current_tracks}
new_ids = [vid for vid in video_ids if vid not in existing_ids]
```

---

### 14. Browser Auth vs OAuth

**Notebook LM Cevabı:**
- **Browser Auth:** Çerezleri taklit eder, ~**2 yıl** geçerli (logout olmadıkça)
- **OAuth:** Google Cloud Client ID + Secret, TV cihazları akışı
- **Upload özelliği:** Sadece Browser Auth destekler, OAuth desteklemiyor
- Production için kesin tavsiye yok

**Mimari Karar:**
```
Rosso upload yapmıyor → OAuth tercih edilir.

Sebepler:
  - Daha standart ve sürdürülebilir
  - Cookie manipülasyonu ToS sınırında
  - Kasım 2024 değişikliği zaten OAuth'u zorunlu kılmış durumda
  - 2 yıllık cookie süresi güvenilir değil (Google logout edebilir)

OAuth kurulum:
  Google Cloud Console → TV & Limited Input Device flow
  Client ID + Secret → ytmusicapi.setup_oauth()
  Token dosyası şifreli saklanır (AES-256)
```

---

## Özet — Kritik Kararlar

| Platform | Konu | Karar |
|---|---|---|
| Apple Music | Pagination max limit | 100 ile başla, next kontrolü |
| Apple Music | musicUserToken süresi | 401'de yeniden auth |
| Apple Music | Playlist sync | Append-only, silme yok |
| Apple Music | Katalog dışı şarkı | Unmatched listesine al |
| Apple Music | Türkçe karakter | Orijinal dene, sonra normalize |
| Apple Music | Abonelik | Yoksa library özellikler kapalı |
| YT Music | Quota | Budget tracker zorunlu |
| YT Music | Video versiyon | ATV > OMV > OFFICIAL > UGC |
| YT Music | ISRC | Yok — title+artist matching |
| YT Music | Duplicate | duplicates=False + uygulama kontrolü |
| YT Music | Auth | OAuth (Browser Auth değil) |
| YT Music | Stabilite | İzolasyon zorunlu, health check her gece |
