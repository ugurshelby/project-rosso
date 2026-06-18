# Project Rosso — Claude Code Kılavuzu

## Proje Nedir?

Rosso, Spotify · YouTube Music · Apple Music platformları arasında müzik kütüphanesi
taşıma, dinleme istatistikleri ve kişisel recap sunan bir web uygulamasıdır.

## Tech Stack

```
Frontend:   Next.js 14 (App Router) + TypeScript
Backend:    Next.js API Routes
Veritabanı: Supabase (PostgreSQL + Auth + Storage + Realtime)
Job Queue:  pg-boss (PostgreSQL tabanlı, Redis gerektirmez)
Stil:       Tailwind CSS
```

## Klasör Yapısı

```
project-rosso/
├── app/                    # Next.js App Router
│   ├── (auth)/             # Login, register sayfaları
│   ├── (dashboard)/        # Ana uygulama
│   │   ├── recap/          # Dinleme istatistikleri
│   │   ├── migrate/        # Playlist taşıma
│   │   ├── playlists/      # Playlist yönetimi
│   │   └── settings/       # Platform bağlantıları
│   └── api/                # API Routes
│       ├── spotify/        # Spotify işlemleri
│       ├── apple-music/    # Apple Music işlemleri
│       ├── yt-music/       # YT Music işlemleri
│       ├── export/         # Spotify ZIP işleme
│       └── analytics/      # İstatistik sorguları
├── lib/
│   ├── supabase/           # Supabase client ve helpers
│   ├── services/           # Platform servisleri
│   │   ├── spotify.ts
│   │   ├── apple-music.ts
│   │   └── yt-music.ts
│   ├── analytics/          # Analytics Engine
│   ├── migration/          # Migration Engine
│   └── queue/              # pg-boss job tanımları
├── supabase/
│   ├── migrations/         # SQL migration dosyaları
│   └── seed.sql            # Geliştirme verisi
├── types/                  # TypeScript tip tanımları
│   ├── database.ts         # Supabase generated types
│   ├── spotify.ts
│   ├── apple-music.ts
│   └── yt-music.ts
└── CLAUDE.md               # Bu dosya
```

## Veritabanı

Supabase (PostgreSQL) kullanılıyor. Tüm migration dosyaları `supabase/migrations/` altında.

### Ana Tablolar

```
users                → Supabase Auth ile yönetilir
platform_connections → Spotify/Apple Music/YT Music OAuth token'ları
tracks               → Normalize edilmiş şarkı kataloğu (tüm platformlar)
playlists            → Kullanıcı playlist'leri
playlist_tracks      → Playlist içeriği
play_events          → Tüm dinleme eventleri (Spotify export + real-time)
export_jobs          → ZIP işleme durumu
```

### Kritik Mimari Kararlar

**ISRC evrensel kimlik:** Her şarkı platformdan bağımsız ISRC ile eşleştirilir.
Spotify ID ile Apple Music ID farklıdır, ISRC aynıdır. Cross-platform matching'in temeli.

**play_events yapısı:** `content_type` alanı music/podcast/audiobook/unknown değer alır.
Spotify export'ta tek dosyada bu 4 tip karışık gelir.

**track_id nullable:** Eşleşme başarısız olsa bile play event silinmez.
`raw_track_name` ve `raw_artist_name` ham veriyi saklar, sonra retry yapılır.

**skipped eventler:** Silinmez, `skipped=true` ile işaretlenir.
"En çok skip ettiğin şarkılar" istatistiği için gerekli.

## Platform Kısıtları

### Spotify
- Development Mode: Yalnızca 5 kullanıcı (allowlist)
- Extended Access alınana kadar yalnızca data export kullanılır
- Kapalı endpoint'ler: audio-features, recommendations, related-artists
- Açık endpoint'ler: /me/top, /me/playlists, /me/library, /search, /tracks/{id}

### YouTube Music
- Resmi API yok — ytmusicapi (gayri resmi Python lib) kullanılır
- ytmusicapi Python microservice olarak izole edilir
- Bozulursa sistem çökmez, sadece YT Music servisi devre dışı kalır
- YouTube Data API v3 quota: 10.000 unit/gün

### Apple Music
- MusicKit JS (web) + JWT Developer Token
- Kullanıcının aktif Apple Music aboneliği zorunlu
- JWT token max 6 ay — otomatik yenileme mekanizması kurulmalı
- Apple Developer Program: ~$99/yıl

## Kritik Kurallar

### Kod Yazarken

1. **Her zaman TypeScript** — `any` kullanma, tip tanımla
2. **Supabase client** — `lib/supabase/` altındaki helper'ları kullan, direkt import etme
3. **Platform servisleri izole** — bir servis çökerse diğerleri etkilenmemeli
4. **Error handling** — her API çağrısı try/catch ile sarılı olmalı
5. **Rate limiting** — Spotify 429, YouTube quota, Apple limit'lerine dikkat

### Veritabanı

1. **RLS (Row Level Security) her zaman açık** — kullanıcı sadece kendi verisini görür
2. **Migration dosyaları** — şemayı direkt değiştirme, migration yaz
3. **Cascade delete** — kullanıcı silinince tüm verisi silinmeli (GDPR)
4. **IP adresi saklanmaz** — Spotify export'taki ip_addr veritabanına yazılmaz

### Güvenlik

1. **OAuth token'lar** — veritabanında encrypt edilmiş saklanır
2. **Apple JWT private key** — asla frontend'e gitmez, sadece server-side
3. **Service role key** — sadece server-side, client'a asla expose etme
4. **Anon key** — sadece client-side, RLS koruması altında

## Environment Variables

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=        # Supabase proje URL'i
NEXT_PUBLIC_SUPABASE_ANON_KEY=   # Public anon key (client-side)
SUPABASE_SERVICE_ROLE_KEY=       # Secret key (sadece server-side)

# Spotify
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
SPOTIFY_REDIRECT_URI=

# Apple Music
APPLE_TEAM_ID=
APPLE_KEY_ID=
APPLE_PRIVATE_KEY=               # ES256 private key

# YouTube
YOUTUBE_CLIENT_ID=
YOUTUBE_CLIENT_SECRET=
```

## Veri İşleme — Spotify Export

ZIP içeriği:
```
StreamingHistory_Audio_*.json  → müzik + podcast + audiobook
StreamingHistory_Video_*.json  → aynı yapı
Playlist*.json                 → playlist'ler
YourLibrary.json               → beğeniler
identity.json                  → İŞLE VE SİL, veritabanına kaydetme
```

Filtreleme kuralları:
```
ms_played < 5000    → at (5 saniyeden kısa)
track_name = null   → classify et (podcast/audiobook olabilir)
duplicate ts + uri  → at
ip_addr             → veritabanına yazma
```
## DESIGN TOKENS & TASTE SKILL PRESETS (CRITICAL)

Mevcut projede generic/slop tasarımları engellemek için "Taste Skill" ve "Frontend Design Skill" kuralları devrededir. Kod yazarken aşağıdaki anayasal estetik kurallara UYULACAKTIR:

### 1. Görsel Hiyerarşi & Boşluk (Premium Spacing)
- **Whitespace (Negatif Alan):** Sayfalarda elemanları sıkıştırma. Bölümler arası padding alt sınıra değil, üst sınıra yakın olmalı (`py-12 md:py-16`). 
- **Typography:** Başlıklar (Geist) nefes almalı. `tracking-tight` veya `tracking-tighter` kullanarak karakter aralıklarını daralt. Açıklama metinlerinde `text-muted-foreground` (antrasit/gri) kullanırken font ağırlığını `font-normal` veya `font-light` tut.
- **Card Layout:** `design-components/subscription-plan-card.html` yapısındaki border ve gölgeleri modern flex/grid elementlerine map ederken eleman içi padding değerlerini `p-6` veya `p-8` olarak geniş tut.

### 2. Frontend Component Eşleme Serbestisi
- `design-components/` klasöründeki CSS'leri Next.js React componentlerine sararken **sabit boyut (width/height) dayatmasını kır**.
- Bileşenlerin **animasyon hızı, easing eğrileri, gölge derinlikleri (blur/radius) ve mikro-etkileşim border'ları** kesinlikle korunacaktır.
- Ancak bileşenin Tailwind tabanlı responsive layout esnekliği, flex-direction, iç padding ve font hiyerarşisi sayfanın premium dengesine göre yeniden yapılandırılacaktır.

### 3. Light/Dark Kontrast Anayasası
- **Karanlık Mod:** Derin siyahlar (`#0A0A0A`) ve rafine kart arka planları (`#121212`), sınır çizgileri (`#1F1F1F`).
- **Aydınlık Mod:** Yumuşak kağıt tonları (`#FBFBFA`), antrasit metinler (`#111111`), sınır çizgileri (`#E5E5E5`). Beyaz üzerine açık gri metin kullanımı ERİŞİLEBİLİRLİK (A11y) ihlalidir, yasaktır.

## Geliştirme Komutları

```bash
npm run dev           # Geliştirme sunucusu
npm run build         # Production build
npm run type-check    # TypeScript kontrol
supabase db push      # Migration'ları uygula
supabase gen types    # TypeScript tiplerini üret
```

## Referanslar

- Mimari: `architecture.md`
- Spotify API: developer.spotify.com/documentation/web-api
- Apple Music API: developer.apple.com/documentation/applemusicapi
- YT Music (gayri resmi): ytmusicapi.readthedocs.io
- Supabase: supabase.com/docs
- TimescaleDB (ileride): docs.timescale.com
