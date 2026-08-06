# Mobil V1 — kalan işler

> **Durum:** 🟢 **TAMAMLANDI** (2026-08-06) — arşive taşındı.
> **Devam:** [`../../docs/plans/06-mobil-v2-teknik-plan.md`](../../docs/plans/06-mobil-v2-teknik-plan.md)
>
> **Otorite kararı:** [`../../docs/decisions/karar-mobil-uygulama-stratejisi.md`](../../docs/decisions/karar-mobil-uygulama-stratejisi.md) *(dosya yoksa `reference/efendim-mobil-vizyonu.md`)*
> **Vizyon + tam teknik gerekçe:** [`../../docs/reference/efendim-mobil-vizyonu.md`](../../docs/reference/efendim-mobil-vizyonu.md)
>
> **CANLI (bitiş ölçümü):** `apps/mobile` (Expo SDK 54), 5 sekme, **16 ekran**,
> Recap/Journey sinematik parite (MR/MJ), kalıcı offline cache (M7), Android APK
> pipeline (M8 — build 28441546).

---

## 🔴 M8 — APK build — TAMAMLANDI (2026-08-06)

- [x] `eas.json` preview profili + `build:apk` script
- [x] EAS env (`preview`) — Supabase + web base
- [x] Preview APK build başarılı →
      [Build 28441546](https://expo.dev/accounts/ugurshelby/projects/rosso-mobile/builds/28441546-b408-4ed8-971c-ec13af330137)
      (`npm run mobile:build:apk` ile yeniden tetiklenebilir)

---

## ✅ V1 ekranları — TAMAMLANDI (2026-08-06 ölçümü)

- [x] **Çalma Listeleri** — `PlaylistsScreen.tsx` + `PlaylistDetailScreen.tsx`
- [x] **Ayarlar** — `SettingsScreen.tsx` (Profil sekmesi altında yığın)

---

## 🟡 M7 — Offline deneyim — TAMAMLANDI (2026-08-06)

- [x] Kalıcı cache (`PersistQueryClientProvider` + AsyncStorage)
- [x] `networkMode: offlineFirst`, `OfflineBanner`, politika testleri

---

## Recap & Journey sinematik parite — TAMAMLANDI (2026-08-06)

- [x] MR-0 … MR-4 (Recap veri · story omurga · arşiv · 13 kart · doğrulama)
- [x] MJ-0 … MJ-6 (Journey veri · immersive · hero/rail · yıl bölümleri · shift/today/finale)

---

## ✅ Başarı kriterleri — V1 kabul (hepsi kapandı)

- [x] Android APK olarak test edilebilir
- [x] Web'deki temel sayfaları içerir
- [x] Temel offline deneyim
- [x] Supabase + mevcut RPC'ler
- [x] Platforma özel RN UI katmanı
- [x] React Query cache (+ kalıcılık)
- [x] 5 sekme sınırı
- [x] Dark-First · native driver animasyonları · 1:1 görsel oranı

---

*Tam MR/MJ madde detayları bu arşivin önceki revizyonunda; özet yeterli.
Efendim 2026-08-06: V1 bitti → V2 (çift platform · OAuth · performans · UX cilası).*
