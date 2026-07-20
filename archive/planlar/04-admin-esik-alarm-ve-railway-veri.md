# Admin Paneli — Eşik/Alarm Işıkları (D5) + Railway Canlı Veri (D6)

> Aşama A-D4 bitti ve canlıda (`apps/admin`, Railway production) — detay
> `done/asama-d-admin-ops-dashboard.md`. Bu dosya yalnız **kalan iki maddeyi**
> takip eder.

## Kalan işler

- **D5 — Eşik/alarm durum ışıkları.** Panelde sayılar var ama "iyi mi kötü mü"
  belli değil. Her metriğe eşik + renk/durum ışığı eklenmeli (örn. genre
  zenginleştirme %53 → hangi eşikte kırmızı/sarı/yeşil).
- **D6 — Railway canlı veri entegrasyonu.** Worker'ın Railway'deki gerçek
  durumu (deploy durumu, log akışı) panele bağlanmalı.

## Dikkat — D1-D4 turundan kalıcı ders

Panelin **söylediği ≠ gerçek** — D3/D4'te ikisi de yanlış beyandı (biri olmayan
bir 403'ü uyduruyordu, diğeri biten cezayı aktif gösteriyordu). D5'te eşik
tasarlarken her sayının kaynağını canlı sorguyla doğrula, panele güvenme
(project rules §1.5).

`npm run db:types` sessizce `packages/shared-types/src/database.ts`'i
bozabiliyor (Supabase hesabının yetkisi yoksa hata JSON'u dosyaya yazılıyor) —
çalıştırdıktan sonra `git status` ile dosya boyutunu kontrol et.

## Referans — o anki canlı bağlam (2026-07-16 ölçümü, D5 eşiklerini tasarlarken faydalı)

| Metrik | Değer |
|---|---|
| Kullanıcılar | 32 |
| Dinleme olayları | 254.986 |
| Parçalar | 28.725 |
| Tür tamamlanma | %53 (15.328 / 28.725) |
| Genre zenginleştirme | %53 · 12.817 bekliyor · 580 başarısız |
| Aktif kotalar | spotify `catalog_429_manual`, deezer `genre_429` |

Detaylı geçmiş (D1-D4'ün nasıl çözüldüğü, canlı doğrulama adımları) →
`archive/planlar/asama-d-admin-ops-dashboard.md`.
