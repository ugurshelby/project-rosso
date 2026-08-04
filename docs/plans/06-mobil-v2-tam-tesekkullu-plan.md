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
| Recap + story-deck | Rosetta | beta, Efendim'e özel |
| Çalma listeleri + detay | Journey (tam anlatı) | anlatı katmanı, ayrı iş |
| Ayarlar · Veri · Otomasyonlar | Mood, Kitaplığım | ikinci dalga |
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
- [ ] type-check · lint · test · müfettiş turu · APK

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

- [ ] 8 ekran çalışıyor, gerçek veriyle doluyor
- [ ] Her ekranın skeleton/boş/hata hâli var
- [ ] Bottom nav 5 sekme, ikonlu, aktif durum accent
- [ ] `npm run type-check` mobilde temiz
- [ ] Kök `build` + `test` + `lint` + `type-check` bozulmadı (sıfır regresyon)
- [ ] Hardcoded hex taraması temiz
- [ ] Token'lar `platform_connections`'tan sızmıyor
- [ ] `rosso-frontend` müfettiş turu geçti
- [ ] APK üretildi

## 8. Riskler

| Risk | Önlem |
|---|---|
| Kök workspace'e RN sızması | `apps/mobile` ayrı kalır, Metro kendi klasörüne kilitli (mevcut) |
| EAS build env eksikliği | `EAS-ENV.md` mevcut, guard var (supabase.ts) |
| Reanimated Expo SDK 54 uyumu | Expo'nun kendi sürümü kullanılır |
| Paket yokken boş ekran | "hazırlanıyor" durumu tasarlandı |
