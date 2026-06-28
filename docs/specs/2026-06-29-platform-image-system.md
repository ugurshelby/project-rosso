# Platform Image System — Mimari Plan
**Tarih:** 2026-06-29  
**Referans:** docs/platform-dev-docs/platforms-image-system.md

---

## 1. Temel Kısıt: Kalıcı Saklama Yasaktır

Spotify, Apple Music ve YouTube geliştirici sözleşmeleri şunları yasaklar:
- Görselleri kendi sunucuya/DB'ye kalıcı indirmek
- Görselleri kırpmak, bulanıklaştırmak, üzerine overlay eklemek
- Atıfsız (platform logosu/linki olmaksızın) göstermek

**Bu mimari bu kısıtları merkeze alarak tasarlanmıştır.**

---

## 2. Platform API'lerinden Görsel Alma

### 2a. Spotify
```
track.album.images → [{ url, width, height }]
  [0] = büyük (640x640)
  [1] = orta (300x300)
  [2] = küçük (64x64)

artist.images → aynı format
album.images → aynı format

UYARI: playlist görselleri 24 saat sonra expire eder
```

### 2b. Apple Music
```
artwork: {
  url: "https://…/{w}x{h}bb.jpg"  ← {w}/{h} placeholder ile dinamik boyut
  width: number
  height: number
  bgColor: "1c1c1c"     ← arka plan rengi (tema için kullanılabilir)
  textColor1: "fcfcfc"  ← primary text rengi (kontrast garantili)
  textColor2: "d8d8d8"
}

Kullanım: url.replace('{w}', '300').replace('{h}', '300')
```

### 2c. YouTube Music
```
thumbnails: [
  { url, width: 120, height: 90 }    // default
  { url, width: 320, height: 180 }   // medium
  { url, width: 480, height: 360 }   // high
  { url, width: 640, height: 480 }   // standard
  { url, width: 1280, height: 720 }  // maxres (her zaman olmayabilir)
]
```

---

## 3. Mimari Karar: Doğrudan URL Kullanımı (CDN Proxy Yok)

### Seçenek Analizi

| Yaklaşım | Avantaj | Dezavantaj | Karar |
|---|---|---|---|
| **Doğrudan platform URL** | Sıfır bakım, sözleşme uyumlu | CDN yok, CORS bazen sorun | ✅ Seçildi |
| DB'ye URL kaydet (sadece URL) | Hızlı okuma | Expiry sorun (playlist), stale olabilir | ⚠️ Sınırlı |
| Kendi sunucuya indir | CDN kontrolü | **Sözleşme ihlali** | ❌ Yasak |
| Proxy endpoint | Kontrol | Bandwidth maliyeti, sözleşme riski | ❌ Gereksiz |

**Seçilen yaklaşım:** Platform URL'lerini doğrudan `<img src>` veya Next.js `<Image>` ile kullan.

---

## 4. Uygulama Mimarisi

### 4a. URL Saklama — Nerede, Ne Kadar?

**`tracks` tablosunda zaten var:**
- `spotify_id` → Spotify API'den albüm görseli çekilebilir
- `isrc` → cross-platform eşleştirme

**Öneri:** `tracks` tablosuna `cover_url` kolonu EKLEME. Bunun yerine:

```
1. Veri gösterilecekken → platform API'ye anlık sorgu (yoksa Spotify'dan)
2. Sonucu → sadece o request'in ömrü kadar (React state / in-memory) tut
3. Playlist URL'leri (24h expire) → asla kaydetme
```

**İstisna:** Sanatçı ve albüm URL'leri için `localStorage` veya `sessionStorage`'a 1 saatlik cache — bu sözleşme kapsamında geçici önbellek sayılır.

### 4b. Client-Side Cache Stratejisi

```typescript
// lib/image-cache.ts
const IMAGE_CACHE_TTL = 60 * 60 * 1000 // 1 saat

interface CachedImage {
  url: string
  expiry: number
}

function getCachedImage(key: string): string | null {
  const raw = sessionStorage.getItem(`img:${key}`)
  if (!raw) return null
  const cached: CachedImage = JSON.parse(raw)
  if (Date.now() > cached.expiry) {
    sessionStorage.removeItem(`img:${key}`)
    return null
  }
  return cached.url
}

function setCachedImage(key: string, url: string) {
  sessionStorage.setItem(`img:${key}`, JSON.stringify({
    url,
    expiry: Date.now() + IMAGE_CACHE_TTL,
  }))
}
```

### 4c. Next.js Image Optimizasyonu

`next.config.ts` içinde platform domain'leri beyaz listeye alınmalı:

```typescript
// next.config.ts
images: {
  remotePatterns: [
    { hostname: 'i.scdn.co' },              // Spotify
    { hostname: 'mosaic.scdn.co' },          // Spotify playlist
    { hostname: 'is1-ssl.mzstatic.com' },   // Apple Music
    { hostname: 'is2-ssl.mzstatic.com' },
    { hostname: 'is3-ssl.mzstatic.com' },
    { hostname: 'is4-ssl.mzstatic.com' },
    { hostname: 'i.ytimg.com' },             // YouTube
    { hostname: 'lh3.googleusercontent.com' },
  ],
}
```

---

## 5. CoverArt Bileşeni

Tüm görsel gösterimi tek bir bileşen üzerinden geçmeli:

```typescript
// components/media/CoverArt.tsx
interface CoverArtProps {
  src: string | null
  alt: string
  size?: 'sm' | 'md' | 'lg'  // 40px | 64px | 300px
  platform: 'spotify' | 'apple_music' | 'yt_music'
  externalUrl?: string        // platformda aç linki (atıf zorunluluğu)
  rounded?: boolean           // Spotify: 4px sm/md, 8px lg
}
```

**Atıf zorunluluğu:** `externalUrl` prop'u verilmişse görsel tıklanabilir olur ve platformda açar. Platform logosu küçük rozet olarak görselin üzerinde gösterilir.

**Köşe yuvarlama (Spotify kuralı):**
- sm (≤64px): `border-radius: 4px`
- md/lg (>64px): `border-radius: 8px`

**Fallback:** `src` null ise platform renginde placeholder — müzik notu ikonu.

---

## 6. Boyut Seçimi Rehberi

| Kullanım Yeri | Boyut | Spotify Seçimi | Apple URL | YT Seçimi |
|---|---|---|---|---|
| Track row (liste) | 40×40 | images[2] (64px) | {w}=80{h}=80 | medium |
| Card thumb | 64×64 | images[2] (64px) | {w}=128{h}=128 | medium |
| Playlist header | 120×120 | images[1] (300px) | {w}=240{h}=240 | high |
| Artist hero | 300×300 | images[1] (300px) | {w}=600{h}=600 | standard |
| Full detail | 640×640 | images[0] (640px) | {w}=1280{h}=1280 | maxres |

---

## 7. Performance Notları

- `loading="lazy"` — tüm listeler için
- `sizes` attribute — responsive `srcSet` için
- Blur placeholder: platform API bgColor varsa (Apple Music) CSS gradient olarak kullan
- `priority` yalnızca sayfanın ilk görünen görselinde (hero, profil fotosu)
- Spotify playlist görselleri için: `unoptimized` prop — expire riskli, Next.js cache'e almak sakıncalı

---

## 8. Uygulama Önceliği

1. **[Hemen]** `next.config.ts` domain whitelist ekle
2. **[Faz 6]** `CoverArt` bileşeni yaz — tüm track/artist/album gösterimleri buradan geçsin
3. **[Faz 6]** Track listelerinde `album.images[2]` kullanımına geç (şu an Spotify ID ile çekiliyor)
4. **[İleride]** Apple Music bgColor ile dinamik tema — dinleme sayfasında

---

## 9. Sözleşme Uyumluluk Özeti

| Kural | Uygulama |
|---|---|
| Kalıcı saklama yasak | ✅ Sadece sessionStorage 1h TTL |
| Kırpma/overlay yasak | ✅ `object-fit: cover`, oran korunuyor, overlay yok |
| Platform atfı zorunlu | ✅ `externalUrl` + platform rozet |
| Platform linkine yönlendirme | ✅ `externalUrl` her zaman verilmeli |
| Spotify köşe yuvarlama | ✅ 4px/8px kuralı CoverArt'ta |
| Playlist görseli expire | ✅ Asla DB'ye yazılmıyor |
