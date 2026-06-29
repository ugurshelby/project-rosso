# PROJECT ROSSO — RECAP & MUSICAL JOURNEY MODÜLÜ

> **Amaç:** Rosso'nun iki anlatı modülünün — **Recap** (dönemsel dinleme özeti) ve
> **Musical Journey** (müzik zevkinin zaman içindeki evrimi) — backend mimarisi ve
> frontend tasarımı için verilmiş/verilecek kararların tek kaynağı.
>
> **Son güncelleme:** 2026-06-26 — Oturum 23: §10.7 Anlatı Motoru eklendi (modüler 24 modül
> sistemi, `assembleJourneyNarrative()`, 256 kombinasyon — Cursor ile tamamlandı).
>
> **Bu dosya nedir / ne değildir:**
> - UI token/motion/bileşen kuralları için **tek otorite** `docs/design/rosso-design-system.md`'dir.
> - Zevk modeli / skor formülü / enrichment için **tek otorite** `docs/vision/rosso-social-media.md`'dir.
> - Stack / API yüzeyi / veri modeli için **tek otorite** `docs/vision/rosso-technical.md`'dir.
> - Bu dosya o otoritelere **atıf yapar, onları yeniden tanımlamaz.**

---

## 0. Tasarım Felsefesi (Değişmez)

- **Temel Motto:** *"Wrapped bir parti, Rosso bir günlük."*
- **Lehine Çerçeveleme:** Veriler kullanıcıyı yargılamak için değil, müzikal tercihlerini
  kutlamak için kullanılır. Hiçbir metrik olumsuz çerçevelenmez.
- **Tasarım Bağımsızlığı:** `/recap` ve `/journey` modülleri Rosso'nun ana
  uygulamasından görsel olarak bağımsızdır — dinamik tipografi, gradient, animasyon.
- **Yan kaydırma yasağı:** Tüm recap sayfaları dikey akışta çözülür (bento grid).

---

## 1. SAYFA MİMARİSİ KARARLARI ✅ KARAR VERİLDİ (2026-06-26)

### 1.1 Dashboard (/dashboard) — Yeni mimari

Dashboard şu sectionları içerir (recap sayfasından taşındı):

| Section | İçerik |
|---|---|
| **Stat Bar** | All-time toplam: Şarkı · Artist · Favori Tür · Dinleme süresi |
| **Recently Played** | Son 5 şarkı — dikey, kompakt, cover placeholder |
| **Your Recaps** | 2 quick-access kart: son aylık recap + son yıllık recap |
| **Your Listenings** | Period selector + StatBlock + Top 5 songs/artists toggle |
| **Dinleme Dağılımı** | Saatlik bar chart (period'a bağlı) |
| **Platform Dağılımı** | Donut chart (period'a bağlı) |
| **CTA Kartları** | Taste · Playlists · Profile yönlendirme kartları |

### 1.2 Recap (/recap) — Yeni mimari ✅ KARAR VERİLDİ

Recap sayfası artık **arşiv ve erişim** sayfasıdır — canlı istatistikler dashboard'da.

| Section | İçerik |
|---|---|
| **En Son** | İkili kart: Son aylık recap + Son yıllık recap |
| **Arşiv** | Bento grid, aylık/yıllık toggle, her recap bir kart |
| **Musical Journey** | Kilitli section — kilit açılınca kendi rotasına yönlendirir |

**Kilit kuralı:** Arşiv section'ındaki kartlar tıklanınca tam ekran story-deck açılır.
Kapatıldığında `/recap` sayfasına döner (dashboard'a değil).

### 1.3 Playlists (/playlists) — Değişti

- Playlist listesi + stat bar (mevcut)
- **Yeni:** "Platformlar Arası Taşı" section'ı (`id="tasi"`)
- `/migrate` rotası → `/playlists#tasi` yönlendirmesi

### 1.4 Taşı (/migrate) — Kaldırıldı

`/migrate` → `/playlists#tasi` redirect. Nav'dan kaldırılacak (ayrı madde D.1 planında).

---

## 2. AYLIK RECAP MİMARİSİ ✅ KARAR VERİLDİ

### 2.1 Story-Deck Kart Sırası

```
1. KAPAK          → Takvim adı ("Mayıs 2026") + Karakteristik Füzyon Başlığı
2. HACİM          → Toplam dakika + insani çerçeve cümlesi
3. TOP SONGS      → Dönemin en çok dinlenen 5 şarkısı (cover art dahil)
4. TOP ARTISTS    → Dönemin en çok dinlenen 5 sanatçısı
5. TÜR KİMLİĞİ   → Dominant türün gradyan paleti + soyut geometrik şekil
6. KAPANIŞ        → Top song + top artist özeti + paylaşım CTA
```

### 2.2 Kart iskeleti (3 katman)

```
[ HAM VERİ  ]  → sayı/isim (Geist Mono, tabular-nums)
[ ÇERÇEVE   ]  → insana çeviren cümle ("87k dakika = 60 tam gün")
[ DUYGU/GRS ]  → palet, animasyon, cover art, mikro-etkileşim
```

---

## 3. YILLIK RECAP MİMARİSİ ✅ KARAR VERİLDİ

### 3.1 Story-Deck Kart Sırası

```
1.  KAPAK              → Yıl adı ("2026") + Yıllık Karakteristik Füzyon Başlığı
2.  HACİM & PEAK DAY  → Toplam süresi + Yılın zirve günü ("21 Haziran, 537 dakika")
                         [Kaynak: streaming history + Wrapped2025.json → party.streakNumListeningDays / party.numArtistsDiscovered]
3.  TOP SONGS         → Yılın en iyi 5 şarkısı
4.  TOP ARTISTS       → Yılın en iyi 5 sanatçısı
5.  TOP ALBUMS        → Yılın en iyi 5 albümü (sadece yıllık recap'e özel)
6.  YOUR OBSESSIONS   → Kısa sürede aşırı yoğun dinlenip bırakılan Top 3
7.  SEASONAL AURA     → 4 mevsimin dominant türleri + renk çarkı (chromatic wheel)
8.  UNVEILED SKIPS    → İlk 5 saniyede en çok atlanan şarkı (hafif mizahi)
9.  THE EVERGREEN SET → Yılın başından sonuna istikrarlı kalan 3 şarkı
10. RUH HALİ DAĞILIMI → Love / Sad / Party / Angry yüzdeleri + Spotify benchmark karşılaştırması
                         [Kaynak: Wrapped2025.json → party.percentLoveTracks / party.percentPartyTracks / party.percentSadTracks / party.percentAngryTracks; kendi hesabımız Deezer/Last.fm'den gelecek. NOT: "mood_distribution" adlı üst alan yok, veriler doğrudan party.* altındadır.]
11. RANK YARIŞI       → Yılın sanatçı sıralaması aylık değişimi — "Mayıs'ta #1'di, Temmuz'da #4'e düştü"
                         [Kaynak: Wrapped2025.json topArtistRace — Ocak–Kasım 2025 (11 ay, Aralık dahil değil). topArtistRace.topArtists: 5 sanatçı, her biri monthsStats dizisi (11 ay). URI→ISRC çözümlemesi gerekir.]
12. GİZLİ HAZİNELER  → "Beğendin ama hiç dinlemedin" listesi (YourLibrary × streaming history gap)
                         [Kaynak: YourLibrary.json liked_tracks ∩ ¬ play_events]
13. MILESTONES (ANKET)→ 4 kategorili mikro anket (Kariyer/Aşk/Aile/Vibe)
14. SUMMARY CARD      → Kapanış + çoklu story export
```

> **Not:** Kartlar 10–12 Spotify export'u olan kullanıcılarda görünür. Export yoksa bu kartlar atlanır.
> Bootstrap özelliği: Export varsa ve Rosso worker henüz çalışmamışsa, Wrapped2025 verisi
> fallback olarak gösterilir ("Spotify verilerine göre") — Rosso'nun kendi hesabıyla değiştiğinde
> kart güncellenir.

---

## 4. PERSONA MOTORU & KARAKTERİZASYON MATRİSİ

Deterministik kural tablosu (LLM gerektirmez):

| Kural | Hesap | Yeni Export Sinyali |
|---|---|---|
| **Baskın Tür** | Dönem içi en yüksek ağırlıklı alt-tür | `Inferences.json` müzik etiketleri ile cross-validate |
| **Çeşitlilik (Shannon Entropy)** | Odaklı mu, Eklektik mi? | `Inferences.json` kaç ayrı tür etiketi var? |
| **Temporal Core** | Gece Kuşu / Şafak Dinleyicisi (saat dağılımı) | `DaylistGenerated.json` time_of_day token'ları ile doğrula |
| **Sadakat vs Keşif** | Tekrar oranı: "Loyal Custodian" ↔ "Nomad Listener" | `SearchQueries.json` search_to_click_ratio eklenir |
| **Küratörlük** | YENİ — Playlist oluşturma aktifliği | `Playlist1.json` oluşturulan liste sayısı + `AddedToPlaylist.json` ekleme sıklığı |
| **Erken Keşif** | YENİ — Başkalarından önce keşfetme | `YourSoundCapsule.json` FIRST_TO_DISCOVER sayısı |
| **Sürpriz Kombinasyon** | YENİ — Beklenmedik tür birleşimi | `YourSoundCapsule.json` UNLIKE_COMBINATION etiketleri |

**Füzyon başlık formatı:** `{Temporal}{Tür} {Dönem}` → örn. *"Uykusuz Indie Ayı"*

**Genişletilmiş identity kelime örnekleri (yeni sinyallerle):**

| Sinyal kombinasyonu | Identity kelimesi |
|---|---|
| FIRST_TO_DISCOVER yüksek + entropy yüksek | "Erken Keşifçi" |
| UNLIKE_COMBINATION + çok tür | "Sürpriz Eklektik" |
| Playlist oluşturma aktif + CURATOR Wrapped rolü | "Sessiz Küratör" |
| Daylist hep "angst/melancholic" + gece kuşu | "Gece Melankolisti" |
| search_to_click_ratio düşük (direkt tıklama) + sadık tekrar | "Loyal Custodian" |
| YOU_STAND_OUT yüksek + baskın tür niş | "Yeraltı Avcısı" |

---

## 5. INTERACTIVE MILESTONES & MUSICAL JOURNEY GEÇİŞ KİLİDİ

### 5.1 Anket Akış Mekaniği

- Yıllık Recap'in içine gömülü, 4 kategorili mikro anket
- Sorular tekil gelir — cevap seçilince bir sonraki soru slide eder
- **4 Kategori:** `Kariyer/Akademi · Aşk Hayatı · Aile/Arkadaşlıklar · Genel Vibe`

### 5.2 Geçiş Kilidi (The Gatekeeper Rule) ✅ KARAR VERİLDİ

Musical Journey kilidinin açılması için:
- Kullanıcı tüm yıllık recap'leri sonuna kadar izlemiş olmalı
- 4 anket sorusunu cevaplamış olmalı
- Kilit açılınca recap sayfasındaki Journey kartı animasyonla genişler → `/journey` rotasına gider

### 5.3 Gizli Matris (The Hidden Matrix)

Anket kelimeleri birebir kullanılmaz — "Vibe Sözlüğü" aracılığıyla müzik verisiyle eşleştirilerek
edebi cümleler üretilir. Kullanıcı Rosso'nun onu "müzikten okuduğunu" sanır.

---

## 6. GÖRSEL DİL & ANİMASYON

### 6.1 Sayfa formatları

- **Mobile (9:16):** Tek ekran, kaydırmasız, `flex-col justify-between`
- **Desktop (16:9):** `grid-cols-12`, sol bento hücreler, sağ mobil ekran simülasyonu

### 6.2 Kontrollü Canlılık (Geometrik Primitifler)

| Tür | Animasyon |
|---|---|
| Indie/Alternative | Parametric waves |
| Elektronik/Techno | Concentric circles (fare hover ile genişler) |
| Rap/Hip-Hop | Pulsing cubes (ritmik) |
| Mouse Tracker | Manyetik çekim (masaüstü) |

### 6.3 Senkron Kapanış Animasyonu (1200ms Matrisi)

```
0-300ms   → Arka plan gradient glow + geometri giriş
300-700ms → Hero öge devasa büyüyerek sahneyi kaplar
700-1000ms→ Hero küçülüp sırasına geçer; liste elemanları stagger dizilir
1000-1200ms→ Tüm hareket sönümlenir; ambient idle loop başlar
```

**Spring config:** `{ stiffness: 380, damping: 34 }`

---

## 7. TİPOGRAFİ MATRİSİ (CSS CLAMP)

| Kullanım | Font | Boyut |
|---|---|---|
| Dönem/Yıl Başlığı | Archivo Display | `clamp(2.5rem, 6vw, 4.5rem)` — Bold, uppercase |
| Füzyon Alt Başlık | Geist Sans | `clamp(1.1rem, 2vw, 1.5rem)` — Medium, tracking-tight |
| Sayılar/Sıralamalar | Geist Mono | `clamp(1.2rem, 2.5vw, 2rem)` — tabular-nums zorunlu |
| Liste Elemanları | Geist Sans | `clamp(1rem, 1.5vw, 1.2rem)` — Semi-bold |

---

## 8. CLIENT-SIDE IMAGE EXPORT (3-Kart Kuralı)

Tüm hikaye görselleri client-side HTML5 Canvas / SVG-to-PNG motoruyla üretilir.

**Varsayılan 3 kart (story serisi 1080×1920):**
1. **Identity Kartı** — Yılın karakteristik ismi + Living Avatar Sphere
2. **Top Matrix Kartı** — Top şarkı + Top sanatçı + Top albüm, yan yana
3. **Journey Hero Kartı** — İlk→son yolculuk çizgisi + hayat notları

Kullanıcı kartları tek tek seçebilir veya "tümünü seç" ile export edebilir.

---

## 9. VERİTABANI MODELİ

```sql
CREATE TABLE public.recaps (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    period_type     VARCHAR(10) CHECK (period_type IN ('month', 'year')),
    period_label    VARCHAR(50),   -- 'Mayıs 2026', '2025'
    period_start    DATE,
    period_end      DATE,
    status          VARCHAR(10) DEFAULT 'live' CHECK (status IN ('live', 'frozen')),
    payload         JSONB NOT NULL,
    schema_version  INT DEFAULT 1,
    generated_at    TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id, period_type, period_label)
);
```

**İki rejim:**
- `frozen` = geçmiş yıllar — yeniden hesaplanmaz, kalıcı
- `live` = içinde bulunulan yıl — yeni veriyle incremental güncellenir

**Yıl dönümü (rollover):** Yeni yıl başlayınca geçen yıl dondurulur, haftalık/aylık eventler arşive iner.

---

## 10. MUSICAL JOURNEY MODÜLÜ (BÖLÜM B)

### 10.1 Üç Omurga

```
1. KRONOLOJİK AKIŞ    → ilk şarkı → ... → son şarkı
2. ZEVK EVRİMİ        → tür/ses profilinin zamandaki kayması (drift)
3. DÖNEM OBSESYONLARI → her dönemin takıntıları
```

### 10.2 Uygunluk Filtresi

- **v1:** ≥20-30 dinleme (sabit eşik)
- **v1.1:** Adaptif eşik (az veri ≈15, normal ≈20-25, ağır kullanıcı ≈30)

### 10.3 Veri Modeli

```
journey_snapshots  → dönemsel vektör + top items
journey_arc        → kullanıcı başına anlatı özeti (first/last track, biggest shift, evergreen)
journey_milestones → kullanıcı hayat notları (tarih + etiket, yalnız sahibi görür)
```

### 10.4 Erişim & Kilit

- `/journey` ayrı rota (öneri)
- Kilit: tüm yıllık recaplar izlenmiş + 4 anket sorusu cevaplandıysa açılır
- Recap sayfasındaki Journey kartı kilitli görünür, açılınca `/journey`'e yönlendirir

### 10.5 Dönem İsimlendirmesi (Deterministik)

| Dönem profili | Etiket |
|---|---|
| Baskın: indie rock | "Indie Dönemi" |
| Baskın: elektronik | "Elektronik Dönemi" |
| Baskın: türkçe rap | "Türkçe Rap Dönemi" |
| Baskın: arabesk | "Anadolu Dönemi" |
| Yüksek entropi | "Eklektik Dönem" |

### 10.6 Donma Riski Önlemleri

- Arc'ın `last_track` ve güncel vektörü yeni veriyle kayar (taze)
- Yeni milestone eklenince Journey görsel olarak değişir
- v2: "Bu ay zevkinde şunu fark ettik" micro-notification

### 10.7 Musical Journey Anlatı Sistemi ✅ TAMAMLANDI (2026-06-26)

Yıllık recap'in MILESTONES anketinden toplanan 4 boyut (Kariyer · Aşk · Sosyal · Vibe),
**256 benzersiz paragraf** üretmek için modüler bir anlatı motoruna beslenir.

#### Mimari

```
intro[vibe] + core[career × love] + ending[social] → 256 benzersiz paragraf
```

| Modül | Boyut | Adet | Açıklama |
|---|---|---|---|
| **intro** | Genel Vibe | 4 | Yılın atmosferi — transformation / struggle / pause / discovery |
| **core** | Kariyer × Aşk | 16 | İki boyutun duygusal kesişimi (4×4 matris) |
| **ending** | Sosyal | 4 | Son duygusal iz — lone_ranger / crowded / safe_harbor / selective |

256 ayrı monolitik metin yerine 24 el yazımı modül runtime'da birleştirilir.
256 kombinasyonun tamamı benzersiz ve kelime sayısı aralık doğrulamasından geçmiştir.

#### Dosyalar

| Dosya | İçerik |
|---|---|
| `data/narrative-modules.json` | 24 el yazımı Türkçe modül |
| `src/lib/journey/narratives.ts` | `assembleJourneyNarrative()` — birleştirme + tip tanımları |
| `src/lib/journey/narratives.test.ts` | 256 benzersiz kombinasyon testi |
| `scripts/validate_narratives.py` | Kelime sayısı + yasaklı kelime + benzersizlik doğrulaması |

#### Kullanım

```ts
import { assembleJourneyNarrative } from '@/lib/journey/narratives'

const { narrative, parts } = assembleJourneyNarrative(
  'searching',    // career: focused | chaotic | static | searching
  'stormy',       // love:   peaceful | stormy | lone_wolf | complicated
  'selective',    // social: lone_ranger | crowded | safe_harbor | selective
  'transformation' // vibe:  transformation | struggle | pause | discovery
)

// narrative → birleşik paragraf (string)
// parts.intro / parts.core / parts.ending → ayrı erişim
```

#### Yazım Kuralları (Kalıcı)

- Anlatıcı tonu: roman bölüm girişi — psikolog/koç/motivasyon konuşmacısı değil
- Müzik/şarkı/playlist/ses kelimeleri yasak
- AI klişeleri yasak (yolculuk, evren, kader, konfor alanı, kendini bul…)
- Olay uydurma yasak (ayrılık, sınav, taşınma gibi spesifik olaylar kullanılmaz)
- Son cümle ders vermez
- Hedef uzunluk: birleşik 95–180 kelime

#### Doğrulama

```bash
python scripts/validate_narratives.py
# → OK: 24 modules validated; 256 assembled combinations unique
```

---

## PLAN — İMPLEMENTASYON FAZLARI

### FAZ DASHBOARD — Dashboard Yeniden Yapılanması ✅ TAMAMLANDI (2026-06-26)

- [x] `getDashboardStats` RPC bağlandı (migration 0025)
- [x] `getRecentActivity` 5 kayıt ile güncellendi
- [x] `getTotalListeningTime`, `getTopTracks`, `getTopArtists`, `getHourlyPattern`, `getPlatformBreakdown` dashboard'a taşındı
- [x] `PeriodSelector` basePath `/dashboard` parametresi eklendi
- [x] `TopList` şarkı/sanatçı toggle eklendi (`'use client'`)
- [x] CTA kartları: Taste + Playlists + Profile
- [x] `dashboard.module.css`: Tüm yeni section stilleri

### FAZ RECAP-ARCH — Recap Sayfa Mimarisi ✅ TAMAMLANDI (2026-06-26)

- [x] Recap sayfası yeniden yazıldı: ikili kart + arşiv bento + Journey kilitli section
- [x] Canlı istatistikler recap'ten kaldırıldı → dashboard'a taşındı
- [x] `recap.module.css`: Archive page stilleri, toggle stilleri, cover image stilleri
- [x] `top-list.tsx`: cover image desteği, şarkı/sanatçı toggle

### FAZ PLAYLİSTS-TAŞ — Taşı Entegrasyonu ✅ TAMAMLANDI (2026-06-26)

- [x] `MigrateClient` Playlists sayfasına section olarak eklendi (`id="tasi"`)
- [x] `/migrate` → `/playlists#tasi` redirect
- [x] `playlists.module.css`: migrateSection stilleri
- [ ] Nav'dan "Taşı" link'i kaldırılacak, Playlists'e taşınacak (FAZ UI-D.1)

### FAZ RECAP-DATA — Recap Veri Altyapısı (Sonraki Faz)

**Önkoşul:** Önce enrichment pipeline'ının `tracks.album_image_url` doldurması gerekiyor.

**Yeni export tabloları (Spotify export zenginleştirmesi):**
- [ ] Migration: `recaps` tablosu oluştur (schema yukarıda §9)
- [ ] Migration: `user_identity_signals` tablosu — `user_id, signal_type, signal_value JSONB, source TEXT, created_at`
  - signal_type örnekleri: `first_to_discover`, `unlike_combination`, `spotify_inferred_genres`, `daylist_mood_aggregate`, `search_metrics`, `wrapped_bootstrap`
- [ ] Migration: `playlist_track_events` tablosu — `playlist_id, track_uri, added_at TIMESTAMPTZ, platform TEXT`
- [ ] Migration: `user_library_gap` tablosu — `user_id, track_uri, track_name, artist_name, liked_at, gap_type TEXT` (liked_never_played / liked_rarely_played)
- [ ] Migration: RLS tüm yeni tablolarda — `auth.uid() = user_id`

**Worker genişletmesi (ZIP import):**
- [ ] `Wrapped2025.json` parser: `wrapped_bootstrap` → `user_identity_signals`, `topArtistRace` → `journey_snapshots`
- [ ] `YourSoundCapsule.json` parser: highlight'lar → `user_identity_signals`, haftalık top listeler → `recaps.payload['sound_capsule_bootstrap']`
- [ ] `Inferences.json` parser: müzik etiketleri filtrele → `user_identity_signals` (signal_type: `spotify_inferred_genres`)
- [ ] `YourLibrary.json` parser: liked tracks × streaming history cross-match → `user_library_gap`
- [ ] `Playlist1.json` parser: ekleme tarihi dahil → `playlists` tablosu zenginleştirme
- [ ] `AddedToPlaylist.json` parser → `playlist_track_events`
- [ ] `SearchQueries.json` parser: aggregate hesapla, ham log SAKLAMA → `user_identity_signals` (signal_type: `search_metrics`)
- [ ] `DaylistGenerated.json` parser: mood token aggregate → `user_identity_signals` (signal_type: `daylist_mood_aggregate`)
- [ ] Güvenlik kapısı: `Identifiers.json`, `UserAttributes.json`, `DeviceIdentifier.json`, `AdsIdentitySecondPartyIdentifiers.json` → hard-discard (içerik parse edilmeden atlanır)

**RPC ve uygulama:**
- [ ] RPC: `get_latest_monthly_recap(p_user_id)` — en son aylık frozen/live recap
- [ ] RPC: `get_latest_yearly_recap(p_user_id)` — en son yıllık recap
- [ ] RPC: `list_recaps(p_user_id, period_type)` — arşiv listesi
- [ ] RPC: `get_user_identity_signals(p_user_id)` — tüm sinyaller, persona motoruna beslenir
- [ ] `src/types/database.ts` güncelle
- [ ] Recap sayfası placeholder'ları gerçek veriye bağla
- [ ] Dashboard "Your Recaps" kartları gerçek veriye bağla

### FAZ RECAP-WORKER — Hesaplama Pipeline'ı (İleride)

- [ ] pgmq job: `{ user_id, period_type, period_start, period_end }`
- [ ] Python worker: dinleme aggregation → payload jsonb → recaps upsert
- [ ] Karakterizasyon matrisi (§4) deterministik kural tablosu
- [ ] `pg_cron`: aylık recap cron (1. günü), export sonrası batch (geçmiş yıllar)

### FAZ STORY-DECK — Story-Deck UI (İleride)

- [ ] `/recap/[period_label]` dinamik rota
- [ ] Aylık story-deck: 6 kart (§2.1)
- [ ] Yıllık story-deck: 14 kart (§3.1) — export kartları dahil (10, 11, 12)
- [ ] Kart geçişleri: spring `{ stiffness: 380, damping: 34 }`
- [ ] Story bar (Instagram tarzı ilerleme göstergesi)
- [ ] `prefers-reduced-motion` → statik tek-sayfa fallback
- [ ] Top Albums (yıllık özel): `recap_top_albums` RPC (migration 0024 hazır)
- [ ] Seasonal Aura Shift: chromatic wheel bileşeni
- [ ] Your Obsessions: burst detection algoritması
- [ ] **YENİ — Kart 10:** Ruh Hali Dağılımı — Wrapped bootstrap: `party.percentLoveTracks / percentPartyTracks / percentSadTracks / percentAngryTracks` veya Deezer/Last.fm hesabı; "Spotify'a göre" / "Rosso'ya göre" toggle
- [ ] **YENİ — Kart 11:** Rank Yarışı (`topArtistRace`) — aylık pozisyon değişim timeline'ı; animasyonlu sıralama geçişleri; URI→ISRC çözümlemesi gerekir
- [ ] **YENİ — Kart 12:** Gizli Hazineler (`user_library_gap`) — "Beğendin ama hiç dinlemedin" liste; dinlemeye davet CTA; Spotify export olan kullanıcılarda görünür
- [ ] Export kartları (10–12): `payload['wrapped_bootstrap']` doluysa göster, boşsa kart atlanır (graceful fallback)

### FAZ PERSONA — Karakterizasyon & İsim Motoru (İleride)

- [ ] Entropy skoru (Shannon) hesaplama
- [ ] Temporal pattern: saat dağılımı → Gece Kuşu / Şafak / vs.
- [ ] Sadakat vs Keşif katsayısı
- [ ] Füzyon başlık üretici (kural tablosu)
- [ ] Deterministik şablon çerçeve cümleleri (A3.3 kural sözlüğü)

### FAZ EXPORT — Story Export (İleride)

- [ ] Client-side Canvas / SVG-to-PNG
- [ ] 3-kart varsayılan seçim (Identity + Top Matrix + Journey Hero)
- [ ] 1080×1920 story oranı
- [ ] Rosso watermark

### FAZ JOURNEY — Musical Journey (İleride, v1.1)

- [x] Anlatı motoru: `assembleJourneyNarrative()` — `src/lib/journey/narratives.ts`
- [x] 24 modül: `data/narrative-modules.json` (el yazımı Türkçe, doğrulanmış)
- [x] 256 benzersiz kombinasyon testi: `src/lib/journey/narratives.test.ts`
- [x] Python doğrulama: `scripts/validate_narratives.py`
- [ ] Migration: `journey_snapshots`, `journey_arc`, `journey_milestones`
- [ ] `/journey` rotası
- [ ] Worker pipeline (§10, B5)
- [ ] Kilit mekanizması (§5.2) — anket cevaplarını `assembleJourneyNarrative()`'e besle
- [ ] Dönem isimlendirme kural tablosu (§10.5)
- [ ] Dikey zaman çizelgesi UI
- [ ] Drift görselleştirme (streamgraph veya alan grafiği — karar açık)
- [ ] Milestone (hayat notu) ekleme arayüzü

---

## AÇIK TERCİH NOKTALARI

| # | Konu | Durum |
|---|---|---|
| 1 | Haftalık recap feed'de öne çıkarılmaz, birincil canlı dönem aylık | ✅ KARAR VERİLDİ |
| 2 | Daha eski export gelince frozen geçmiş dokunulmaz (varsayılan) | ✅ KARAR VERİLDİ |
| 3 | Skip içgörüsü uygulama-içi eğlence kartı olarak, paylaşım değil | ✅ KARAR VERİLDİ |
| 4 | Çerçeve cümleleri ilk sürümde deterministik | ⏸ AÇIK |
| 5 | Export render: client-side (hız) önerilen | ⏸ AÇIK |
| 6 | Journey ≥30 eşiği: v1 sabit (20-30), v1.1 adaptif | ✅ KARAR VERİLDİ |
| 7 | Journey ana metafor: dikey zaman çizelgesi önerilen | ⏸ AÇIK |
| 8 | Tür evrimi grafiği: streamgraph vs alan grafiği | ⏸ AÇIK |
| 9 | Journey nerede yaşasın: `/journey` ayrı rota önerilen | ⏸ AÇIK |
| 10 | Journey görünürlüğü: yalnız sahibi (v1) | ✅ KARAR VERİLDİ |
| 11 | Milestone: v1'de başlanacak | ⏸ AÇIK (faz sırası kurucu kararı) |
| 12 | Modüler anlatı sistemi (24 modül, 256 kombinasyon) | ✅ TAMAMLANDI — FAZ JOURNEY altında, bkz. §10.7 |
| 13 | Export kartları (Ruh Hali / Rank / Gizli Hazineler) export olmayanlar için fallback davranışı | ⏸ AÇIK — atla mı, placeholder göster mi? |
| 14 | `liked_weight` değeri (YourLibrary liked flag ağırlığı): 0.3× başlangıç önerisi | ⏸ AÇIK — gerçek veriyle kalibre edilecek |
| 15 | "Spotify vs Rosso" karşılaştırma özelliği: Taste sayfasında mı, profil kartı arka yüzünde mi? | ⏸ AÇIK |
| 16 | `topArtistRace` URI→ISRC çözümlemesi: Spotify API mi, Deezer ISRC lookup'ı mı? | ⏸ AÇIK — Dev Mode kısıtına bağlı |

---

## NAVİGASYON REFERANSI

| Soru | Dosya |
|---|---|
| Recap kart sırası, erişim modeli, journey metaforu? | Bu dosya |
| Token, motion, story-deck spring, palette? | `docs/design/rosso-design-system.md` |
| Tür vektörü, decay, enrichment, ≥10/≥50 kapıları? | `docs/vision/rosso-social-media.md` |
| Hangi platform ne veri verir, recap mümkün mü? | `docs/research/platform-veri-haritasi.md` |
| Yeni tablo migration, API endpoint, stack? | `docs/vision/rosso-technical.md` |
| Renk gradyanları (genre→palette)? | `docs/design/tokens/colour-palettes.md` |

---

*`⏸ AÇIK` noktalar kurucu kararını bekliyor. Karar verildikçe güncellenir.*
