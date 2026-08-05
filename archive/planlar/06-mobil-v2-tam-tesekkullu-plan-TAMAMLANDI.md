# 06 — Mobil V2: Tam Teşekküllü Müzik Uygulaması

> **Durum:** 🟡 UYGULANIYOR (2026-08-04 gece oturumu, prototip 1)
> **Kapsam:** `apps/mobile` — web dashboard katmanının mobil karşılığı
> **Anayasa:** `docs/design/katmanlar/mobil-design.md` (★ bağlayıcı) +
> `katmanlar/dashboard-design.md` (tasarım dili kaynağı)
> **Efendim'in tarifi (2026-08-04):** *"mobil app'i tam işlevsel ve web ile
> neredeyse aynı seviyeye getir… önceliğimiz dashboard, taste, recap, playlist,
> setting, data, automations, profile gibi müzik odaklı sayfalar. Web tarafında
> ne kadar iyi ve gelişmişse mobilde de öyle olmalı."*

---

## 1. Sorun

Mobil uygulama **iskelet hâlinde**: 5 ekran, ham metin listeleri, ikon yok,
tasarım dili yok. Web'de 21 dashboard rotası var; mobilde 5 ekran karşılığı var
ve bunlar da "sıradan" (Efendim'in sözü).

Eksik olan sayfalar: **playlists · settings · data · automations** (hiç yok),
**dashboard · taste · profile** (var ama yüzeysel).

## 2. Kapsam kararı — bu turda NE VAR, NE YOK

| ✅ Bu turda | ❌ Bu turda değil | Neden |
|---|---|---|
| Dashboard (Ana Sayfa) | Keşif (`/discover`) | Efendim: "ilk başta sosyal medya sayfalarına gerek yok" |
| Zevkin (taste) | Mesajlar (`/messages`) | aynı |
| Recap + story-deck | Journey (tam anlatı) | anlatı katmanı, ayrı iş |
| Çalma listeleri + detay | Mood | ikinci dalga |
| Ayarlar · Veri · Otomasyonlar | Beğenilen Şarkılar | ikinci dalga |
| Profil | | |
| Dinleme Geçmişi | | |

⚠ Sosyal kod **silinmez** — sekmeden çıkar, `SocialNavigator` Profil
stack'inden erişilebilir kalır (kod ölmez, öncelik değişir).

## 3. Bilgi mimarisi — 5 sekme sınırı (design.md §5, KESİN)

```
┌─ Ana Sayfa ─┬─ Zevkin ─┬─ Recap ─┬─ Listeler ─┬─ Profil ─┐
│  Dashboard  │  Taste   │  Arşiv  │  Playlists │  Profil  │
│    ↓        │          │    ↓    │     ↓      │    ↓     │
│  Geçmiş     │          │  Story  │   Detay    │  Ayarlar │
│             │          │         │            │    ↓     │
│             │          │         │            │ Veri /   │
│             │          │         │            │ Otomasyon│
└─────────────┴──────────┴─────────┴────────────┴──────────┘
```

**Gerekçe (design.md §5 kriterleri):** Ayarlar/Veri/Otomasyonlar *nadir*
kullanılır → 6. sekme olmaz; Profil stack'inde Drawer benzeri liste (§5 "Drawer
yalnız ayarlar/yardım gibi ikincil linkler").

## 4. Veri mimarisi — paket okur, HESAPLAMAZ

Canlı DB'de ölçüldü (2026-08-04). Mobil bu kaynakları okur:

| Ekran | Kaynak | Tip |
|---|---|---|
| Ana Sayfa | `user_stats_pkg` · `user_period_pkg` | paket |
| Zevkin | `user_taste_pkg` (genres+hourly) · `user_pattern_pkg` | paket |
| Recap listesi | `list_recaps` RPC | RPC |
| Recap story | `get_recap_by_label` RPC | RPC |
| Journey yılları | `journey_year_pkg` | paket |
| Çalma listeleri | `playlists` tablosu (RLS) | tablo |
| Veri | `platform_connections` (yalnız güvenli kolonlar) | tablo |
| Otomasyonlar | `auto_playlist_rules` · `sync_rules` | tablo |
| Profil | `social_profiles` · `get_my_profile` | tablo/RPC |
| Geçmiş | `history_top_*` RPC | RPC |

**Ölçülen paket sözleşmeleri:**
- `user_stats_pkg.payload` → `{total_ms, total_ms_1y, unique_tracks, unique_artists, genres[{genre,play_count}]}`
- `user_taste_pkg.payload` → `{genres[{genre,play_count}], hourly[{hour,play_count}]}`
- `user_period_pkg.payload` → `{summary{total_ms,total_tracks,total_artists}, top_tracks[], top_artists[]}`
- `user_pattern_pkg.payload` → `{hourly[{hour,total_ms,play_count}], platforms[{source,percentage,play_count}]}`
- `journey_year_pkg.payload` → `{year, genre_label, play_count, total_minutes, artist_count, new_artist_count, discovery_rate, genre_variety, loyalty, dominant_share, genre_breakdown[], covers[], top_track_*}`

⚠ **§12.4-A kuralı:** paket yoksa BOŞ döner, canlı hesaba DÜŞMEZ. Ekran
"hazırlanıyor" der.

🔒 **Güvenlik:** `platform_connections`'tan `access_token`/`refresh_token`/
`music_user_token` **asla** seçilmez — yalnız `platform, is_active,
last_synced_at`.

## 5. Katmanlar (önce basit çalışan hâl → sonra katman katman)

### v1 — Temel (bu tur)
- [x] Bağımlılıklar: `expo-linear-gradient`, `@expo/vector-icons`, `expo-image`, `react-native-reanimated`
- [x] Token genişletme: gölge/elevation soyutlaması, tipografi ölçeği
- [x] Tasarım sistemi: `Skeleton`, `CoverArt`, `StatTile`, `SegmentedControl`, `ListRow`, `SectionHeader`, `Sheet`, `ScreenBackground`
- [x] `cover-fallback` portu (design.md §3.7 deterministik gradyan)

### v2 — Veri + navigasyon
- [x] Paket-tabanlı query hook'ları
- [x] 5 sekme, ikonlu tab bar, Profil stack'i

### v3 — Ekranlar
- [x] Ana Sayfa (bento) · Zevkin (tür DNA + kronotip) · Recap · Listeler · Profil · Ayarlar · Veri · Otomasyonlar

### v4 — Doğrulama + paketleme
- [x] type-check (kök + mobil) temiz
- [x] lint: **14 hata → 0** (kalan 25 uyarı önceden vardı, web tarafı)
- [x] test 405/405 · build başarılı
- [x] müfettiş turu: 3 sapma bulundu ve düzeltildi, ihlal yok
- [x] APK: EAS build `6c2b5d10` (commit `719b99e`) — **üretildi ve doğrulandı**
      (ilk build `880fb18f` denetim öncesi koda aitti, iptal edildi)

## 6. Tasarım kuralları (bağlayıcı özet)

| Kural | Kaynak |
|---|---|
| Tek palet Deep Violet, hardcoded hex yasak | mobil §3 |
| Accent yalnız durum/aksiyon — sayıya/oka mor YOK | dashboard §3.1 |
| Işık tek yönlü: üstten gradyan + alta gölge, glow yasak | mobil §3 / dashboard §3.2 |
| Sayılar mono + tabular + `tr-TR` ayraç | dashboard §3.5 |
| Kapaksız içerik deterministik gradyan | dashboard §3.7 |
| Min dokunma 44×44pt · liste satırı 56px · metin ≥14px | mobil §4, §6 |
| Blur yalnız sabit yüzeyde (tab bar/header), listede ASLA | mobil §9 |
| Yalnız native driver animasyon (`transform`/`opacity`) | mobil §8 |
| `AccessibilityInfo.isReduceMotionEnabled` onurlandırılır | mobil §8 |
| Üç durum: skeleton · boş · hata (spinner değil) | mobil §10 |
| 3 eşit kart yan yana YASAK | dashboard §5 |

## 7. Kabul kriterleri

- [x] 11 ekran çalışıyor, gerçek veriyle doluyor
- [x] Her ekranın skeleton/boş/hata hâli var (11/11 — Settings müfettişte eklendi)
- [x] Bottom nav 5 sekme, ikonlu, aktif durum accent + üst kenar çizgisi
- [x] `type-check` mobilde temiz
- [x] Kök `build` + `test` + `lint` + `type-check` bozulmadı (sıfır regresyon)
- [x] Hardcoded hex taraması temiz (token dışı sıfır)
- [x] Token'lar `platform_connections`'tan sızmıyor (tarama ile doğrulandı)
- [x] `rosso-frontend` müfettiş turu geçti (3 sapma → düzeltildi)
- [x] APK üretildi ve APK'nın kendisinden doğrulandı (manifest çözüldü):
      `allowBackup=false` · `usesCleartextTraffic=false` · `debuggable=false` ·
      tehlikeli izin yok · yalnız arm64+armv7 · 35 MB

## 12. Açık kalan (V3'e devreden)

| # | Konu | Durum |
|---|---|---|
| 1 | **R8 küçültmesi APK'da görünmüyor** | `gradle.properties` doğru (`enableMinifyInReleaseBuilds=true`) ama dex'te 280 tam adlı RN sınıfı duruyor, kısaltma yok. Kök neden **ölçülemedi** (EAS logları kimlik ister, `gradlew` yerelde koşamıyor: Java 8 + SDK yok). Etkisi yalnız boyut/obfuscation — işlev ve güvenlik etkilenmiyor. İlk bakılacak yer: EAS `preview` profilinin gerçekten `assembleRelease` koşup koşmadığı. |
| 2 | Cihaz üzerinde görsel doğrulama | Efendim'in kurup bakması bekleniyor |
| 3 | 13 npm audit uyarısı | Ölçüldü: hiçbiri APK bundle'ında yok (build-time araçlar). Düzeltmesi Expo 57 kırıcı yükseltme — onay gerektirir |

## 9. Müfettiş turu bulguları (2026-08-04)

| # | Sapma | Kural | Düzeltme |
|---|---|---|---|
| 1 | RecapStory streak sayısı accent almış | §3.1 istatistik sayısı accent almaz | `textPrimary` |
| 2 | ChatScreen hata mesajı accent renginde | §3.1 hata accent DEĞİLDİR | `colors.error` + `role="alert"` |
| 3 | SettingsScreen'de hata durumu yok | §10 üç durum zorunlu | Hata kartı + "Tekrar dene" |

Ek: SocialScreen avatar baş harfi accent almış → `textSecondary`;
`toUpperCase()` → `toLocaleUpperCase('tr-TR')` (Türkçe "i/İ").

## 10. Ölçümün yakaladığı sözleşme sapmaları

1. **`playlist_tracks_page` sıra kolonu `position` DEĞİL `track_pos`.**
   (Eskiden `rosetta_playlist_tracks`; Rosetta kaldırılınca 0211 ile tarafsız
   ada taşındı, sözleşme birebir korundu.)
   Tahminle yazılsaydı her satır `i+1`'e düşer, playlist sırası **hata vermeden**
   bozulurdu. Playlist bir dizidir, küme değil.
2. **`journey_year_pkg.covers[]` pakette vardı ama tipe alınmamıştı** — mobilde
   kapak şeridi hiç çizilemiyordu.

## 11. Sıradaki tur (V3 önerisi)

- Yazma işlemleri: otomasyon kuralı aç/kapa, profil düzenleme (onay akışıyla)
- Spotify OAuth deep-link (mobilden platform bağlama)
- Keşif/Mesajlar sekmeye geri dönerse 5 sekme dengesi yeniden kurulmalı
- Mood ve Beğenilen Şarkılar ekranları
- Görsel doğrulama: Efendim'in ekran görüntüsü / cihaz testi

## 8. Riskler

| Risk | Önlem |
|---|---|
| Kök workspace'e RN sızması | `apps/mobile` ayrı kalır, Metro kendi klasörüne kilitli (mevcut) |
| EAS build env eksikliği | `EAS-ENV.md` mevcut, guard var (supabase.ts) |
| Reanimated Expo SDK 54 uyumu | Expo'nun kendi sürümü kullanılır |
| Paket yokken boş ekran | "hazırlanıyor" durumu tasarlandı |
