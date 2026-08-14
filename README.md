# Rosso

Müzik dinleme analitiği — **Spotify** → taste, recap, journey, playlist oluşturma, sosyal keşif.
(2026-07-28: YT Music + Apple Music kaldırıldı, Rosso saf Spotify.)

**Stack:** Next.js 16 · React 19 · TypeScript strict · Tailwind v4 · Supabase · Python worker (Railway)

## Başlarken

```bash
npm run dev          # dev server, port 3847
npm run build         # production build
npm run test          # vitest
npm run e2e           # playwright
npm run lint          # eslint
npm run type-check     # tsc --noEmit
npm run db:types       # Supabase tiplerini üret
```

Python worker için `worker/README.md`'ye bakın.

## Proje Ağacı

> **Bu bölüm her yeni üst-düzey dosya/klasör eklendiğinde veya silindiğinde güncellenmelidir**
> (bkz. `local/project rules`). Amaç: "bu ne nerede" sorusuna hızlı cevap — detay için
> ilgili dizinin kendi README'sine veya `docs/README.md`'ye bakın.

```
project-rosso/
├── src/                      Next.js uygulaması (App Router)
│   ├── app/                  Route'lar — (admin), (admin-auth), (auth), (dashboard), (marketing), onboarding/, api/
│   ├── components/           UI bileşenleri (dashboard, export, playlists, profile, recap, settings, social, taste, ui, ...)
│   ├── lib/                  İş mantığı — admin, analytics, auth, crypto, export, journey, migration, security, social, supabase, ...
│   ├── test/                 Vitest birim testleri
│   └── types/                TS tipleri (database.ts → Supabase codegen)
│
├── apps/                     Kök Next.js uygulamasından AYRI paketler (kendi node_modules'ları)
│   ├── admin/                 Admin paneli (ayrı Next.js servisi)
│   └── mobile/                📱 Rosso mobil — React Native + Expo (SDK 54), hedef Android APK
│       ├── src/components/ui/  Tasarım sistemi — kart, liste, kontrol, sinematik yüzeyler
│       ├── src/lib/            Veri katmanı — packages.ts (paket okuma), library.ts, queries.ts, format.ts
│       ├── src/navigation/     5 sekme + stack'ler (RootNavigator)
│       ├── src/screens/        28 ekran (Home, Taste, Recap, Playlists, Social, Journey, Settings, ...)
│       ├── src/theme/tokens.ts Deep Violet paleti (web ile aynı değerler)
│       ├── src/theme/physics.ts Dokunma fiziği + haptik — yay reçeteleri tek kaynak (mobil-design §11.2)
│       └── APK-NASIL-ALINIR.md · EAS-ENV.md   Build ve env kurulumu
│                              ⚠ Kök workspace'e BİLİNÇLİ eklenmedi — RN ile Next.js
│                              node_modules'ta çakışmasın; Metro kendi klasörüne kilitli
│
├── worker/                   Python worker (Railway'de çalışır, cron-tabanlı)
│   ├── app/
│   │   ├── cron/              Cron entry point'leri (enrichment, export)
│   │   ├── jobs/               Tek seferlik/periyodik işler (playlist generator, nightly sync)
│   │   ├── matching/           Track eşleme/normalize mantığı
│   │   ├── parser/             Spotify/Apple/YT export ZIP parser'ları
│   │   ├── pipeline/            export_runner, genre_runner — ana iş akışları
│   │   ├── playlist_rules/      Otomatik playlist kuralları
│   │   ├── routers/             FastAPI route'ları (health, ytmusic)
│   │   ├── services/            Deezer/Last.fm/MusicBrainz genre, cooldown, crypto, ...
│   │   └── sync/                Platform senkron stratejileri
│   ├── tests/                  Pytest testleri (worker/app ile birebir ayna)
│   └── RAILWAY.md              Deploy notları
│
├── supabase/
│   └── migrations/            SQL migration'lar (tek otorite — DB şeması buradan okunur)
│
├── docs/                      Bkz. docs/README.md (konuya göre soru→dosya haritası)
│   ├── plans/                  ★ AÇIK planlar — "şimdi ne yapıyoruz" (00- = öncelik)
│   ├── decisions/              ★ AÇIK kararlar (uygulanınca çıkar)
│   ├── reference/              ☆ Canlı referanslar — teknik mimari, modül kararları, UI sözlüğü
│   ├── vision/                 Ürün felsefesi, kimlik, narratif + fikir/öneri backlog'u
│   ├── design/                 Tasarım sistemi, token'lar, referanslar
│   └── platform-dev-docs/      Platform (Spotify/YT) API kısıtları + ham export arşivi — DOKUNMA
│
├── archive/                   🗄 Geçerliliğini yitiren ama saklanan dosyalar (silme değil taşıma)
│   ├── planlar/                Tamamlanmış plan + karar belgeleri
│   ├── arastirma/              Dış araştırma raporları
│   ├── spec-tasarim/           Eski spec / redesign / audit
│   ├── oturum-notlari/         Gece özetleri, envanterler, geçmiş oturum kayıtları
│   ├── tasarim/                Eski tasarım sistemi kopyaları
│   └── skills-eski/            Kullanımdan kalkmış skill dosyaları
│
├── logs/                      Günlük çalışma kayıtları (YYYY-AA-GG.md) — ne yapıldı, sonuç, sıradaki adım
│
├── design-components/         Referans/ilham UI bileşenleri (kod olarak kullanılmaz, tasarım kaynağı)
├── rosso-reference-apk-docs/  Spotify APK'dan çıkarılan tasarım/API referansı (dokunma)
├── ytmusicapi-repository/     ytmusicapi kütüphanesi referans kopyası
├── e2e/                       Playwright uçtan uca testler
├── public/                    Statik varlıklar
├── scripts/                   Yardımcı script'ler (deezer-test, validate_narratives, seed-test-profiles, test-auto-match)
├── test-results/              Test/Lighthouse çıktıları (git-ignore'lu, üretilen)
│
├── local/                   Claude Code ayarları — project rules (çalışma anayasası), skills/
├── project rules                  Next.js 16 kırılım notları (agent'lar için)
├── vercel.json                Vercel bölgesi = fra1 (Supabase Frankfurt'ta — ikisi AYNI bölgede kalmalı;
│                              gerekçe + ölçüm: docs/reference/performans-anatomisi.md §11.6.1)
│                              ⚠ Şema yorum kabul etmez — `//` anahtarı eklenirse dağıtım reddedilir
└── package.json                npm script'leri, bağımlılıklar
```

## Referanslar

| Konu | Bak |
|---|---|
| Docs haritası (konuya göre) | `docs/README.md` |
| Çalışma anayasası (Claude Code) | `local/project rules` |
| Aktif üretim planı | `docs/plans/00-rosso-ana-plan.md` |
| 🔴 **Şu anki 1. öncelik** | `docs/plans/mobil-app-yeniden-kurulum-plani.md` — mobil app web seviyesine çıkarılıyor |
| Tasarım sistemi | `docs/design/README.md` |
| Worker deploy | `worker/RAILWAY.md` |
