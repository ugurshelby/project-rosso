# Dashboard Görsel Doğrulama — 2026-08-08

> **Hedef:** https://project-rosso.vercel.app (canlı üretim)
> **Kapsam:** 24 rota × 6 çözünürlük
> **Kod değişikliği:** Yok (denetim turu)
> **Canlıya yazma:** Yok (yalnız okuma/gezinme)
> **Yöntem:** Playwright + geometri ölçümü (göz kararı değil)

## 0. Özet

| | Sayı |
|---|---:|
| 🔴 Kritik (yatay scroll · taşma · çökmüş kart) | 3 |
| 🟡 Orta (kırpılma · hizalama · dokunma hedefi) | 22 |
| 🟢 Temiz hücre | 0/24 |

**Tek cümlelik teşhis:** 3 kritik geometri ihlali tespit edildi — öncelik yatay taşma ve çökmüş kartlar.

## 1. Kritik bulgular

### 🔴 /profile @ 1920px — Çökmüş kutu
- **Ne oluyor:** 16 görünür element <8px
- **Ölçüm:** {"tag":"BUTTON","cls":"public-profile-view-module__Dwc8fG__dot ","w":7,"h":7}
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/profile-1920.png`

### 🔴 /recap/July 2026 @ 1920px — Çökmüş kutu
- **Ne oluyor:** 11 görünür element <8px
- **Ölçüm:** {"tag":"BUTTON","cls":"recap-deck-module__9zX9nq__segment recap-deck-module__9zX9nq__segmentActive","w":168,"h":3}
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/recap-period-1920.png`

### 🔴 /u/zeynep_koc @ 1920px — Çökmüş kutu
- **Ne oluyor:** 1 görünür element <8px
- **Ölçüm:** {"tag":"BUTTON","cls":"public-profile-view-module__Dwc8fG__dot ","w":7,"h":7}
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/u-username-1920.png`

## 2. Orta bulgular

### 🟡 /dashboard @ 1920px — İskelet takılı
- **Ne oluyor:** 5 skeleton 5sn sonra hâlâ görünür
- **Ölçüm:** {"tag":"SPAN","cls":"cover-art-module__s8AzwW__skeleton"}
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/dashboard-1920.png`

### 🟡 /social @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/recap/2025?_rsc=j79Vj4yH5aoiafxS — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/recap/July%202026?_rsc=j79Vj4yH5aoiafxS — net::ERR_ABORTED; FAIL https:
- **Ölçüm:** 10 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/social-eslesme-1920.png`

### 🟡 /social @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/settings?_rsc=USkiY6KxfbK-MRqy — net::ERR_ABORTED
- **Ölçüm:** 1 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/social-istekler-1920.png`

### 🟡 /social @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/u/nazli_kara?_rsc=nz83BFWuCJHBukPL — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/u/gizem_turk?_rsc=WtVXEHbOwvL25gS8 — net::ERR_ABORTED; FAIL https://p
- **Ölçüm:** 5 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/social-sohbetler-1920.png`

### 🟡 /recap @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/u/nazli_kara?_rsc=3zHwCduneSYaczaw — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/u/gizem_turk?_rsc=3zHwCduneSYaczaw — net::ERR_ABORTED; FAIL https://p
- **Ölçüm:** 4 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/recap-1920.png`

### 🟡 /journey @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/recap/2025?_rsc=ROg8gPPYYy9TxUfo — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/recap/April%202026?_rsc=ROg8gPPYYy9TxUfo — net::ERR_ABORTED; FAIL https
- **Ölçüm:** 8 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/journey-1920.png`

### 🟡 /playlists/create @ 1920px — Metin kırpılması
- **Ne oluyor:** 1 metin kapsayıcısı taşıyor
- **Ölçüm:** {"tag":"SPAN","text":"Özel şarkı sayısı","scroll":117,"client":1}
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/playlists-create-1920.png`

### 🟡 /playlists/create @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/dashboard?_rsc=5auNd-hY4BN-ATSH — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/playlists/266a4579-5792-4b28-9b02-8027e8f0b700?_rsc=bposUjIbj_lkflE — ne
- **Ölçüm:** 3 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/playlists-create-1920.png`

### 🟡 /playlists/liked @ 1920px — İskelet takılı
- **Ne oluyor:** 36 skeleton 5sn sonra hâlâ görünür
- **Ölçüm:** {"tag":"SPAN","cls":"cover-art-module__s8AzwW__skeleton"}
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/playlists-liked-1920.png`

### 🟡 /playlists/liked @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** Failed to load resource: the server responded with a status of 404 (); Failed to load resource: the server responded with a status of 404 (); Failed to load resource: the server responded with a statu
- **Ölçüm:** 7 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/playlists-liked-1920.png`

### 🟡 /gecmis @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/track/e3e19f68-7804-47f2-8f54-aedc94c1abb2?_rsc=uUSNA-OfpSfapPRD — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/track/47344312-8050-4050-9c75-6199e8e55
- **Ölçüm:** 7 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/gecmis-1920.png`

### 🟡 /taste @ 1920px — Metin kırpılması
- **Ne oluyor:** 3 metin kapsayıcısı taşıyor
- **Ölçüm:** {"tag":"BUTTON","text":"DavranışDerin","scroll":432,"client":333}
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/taste-1920.png`

### 🟡 /taste @ 1920px — İskelet takılı
- **Ne oluyor:** 39 skeleton 5sn sonra hâlâ görünür
- **Ölçüm:** {"tag":"SPAN","cls":"cover-art-module__s8AzwW__skeleton"}
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/taste-1920.png`

### 🟡 /taste @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/playlists?_rsc=T53UGN22roTUYjNv — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/track/8ce7c4e9-12ab-41d1-aba8-1c4fa3f7a67c?_rsc=c4Vum2t90ZxUeSV6 — net::
- **Ölçüm:** 12 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/taste-1920.png`

### 🟡 /profile @ 1920px — İskelet takılı
- **Ne oluyor:** 5 skeleton 5sn sonra hâlâ görünür
- **Ölçüm:** {"tag":"SPAN","cls":"cover-art-module__s8AzwW__skeleton"}
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/profile-1920.png`

### 🟡 /profile @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/track/ade12f6d-7de8-462f-a079-d73bc5e4e30e?_rsc=4Pv-alm5yc0nRBLf — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/track/344d32e0-2f93-40c3-a070-a33c67aad
- **Ölçüm:** 5 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/profile-1920.png`

### 🟡 /data @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/artist/Belki%20Biraz?_rsc=4VsIpz4xs7tPlqEP — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/track/86e82494-2c14-426a-a3a3-73683f4c112d?_rsc=jF-q5eM3s8Vuh
- **Ölçüm:** 7 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/data-1920.png`

### 🟡 /settings @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/social?_rsc=LT82DrB_YIH5rZvL — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/recap?_rsc=ZXbpPreg1Ha6xgdo — net::ERR_ABORTED
- **Ölçüm:** 2 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/settings-1920.png`

### 🟡 /settings/platforms @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/dashboard?_rsc=2ief0intbkzhPAws — net::ERR_ABORTED
- **Ölçüm:** 1 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/settings-platforms-1920.png`

### 🟡 /settings/privacy @ 1920px — Metin kırpılması
- **Ne oluyor:** 4 metin kapsayıcısı taşıyor
- **Ölçüm:** {"tag":"SPAN","text":"Keşfedilebilir ol","scroll":112,"client":1}
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/settings-privacy-1920.png`

### 🟡 /settings/privacy @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/dashboard?_rsc=zolhmW6LOUKTkZ4L — net::ERR_ABORTED
- **Ölçüm:** 1 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/settings-privacy-1920.png`

### 🟡 /settings/profile-info @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/profile?_rsc=5lvzlV91ELZTNxbH — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/social?_rsc=QarFNYaVLdL1-tdS — net::ERR_ABORTED; FAIL https://project-ross
- **Ölçüm:** 5 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/settings-profile-info-1920.png`

### 🟡 /settings/export @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/social?_rsc=M6cnqjK_yTeS8FTh — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/dashboard?_rsc=-n_mReoZ7QNFXFuC — net::ERR_ABORTED
- **Ölçüm:** 2 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/settings-export-1920.png`

### 🟡 /recap/July 2026 @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/profile?_rsc=mahI2jgRzzycdU6h — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/gecmis?_rsc=sIgexx-OHiGNYbjd — net::ERR_ABORTED
- **Ölçüm:** 2 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/recap-period-1920.png`

### 🟡 /playlists/19067667-e0e6-436a-a794-f3011e840e88 @ 1920px — Metin kırpılması
- **Ne oluyor:** 6 metin kapsayıcısı taşıyor
- **Ölçüm:** {"tag":"SPAN","text":"Haz 2026","scroll":58,"client":44}
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/playlist-id-1920.png`

### 🟡 /playlists/19067667-e0e6-436a-a794-f3011e840e88 @ 1920px — İskelet takılı
- **Ne oluyor:** 27 skeleton 5sn sonra hâlâ görünür
- **Ölçüm:** {"tag":"SPAN","cls":"cover-art-module__s8AzwW__skeleton"}
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/playlist-id-1920.png`

### 🟡 /track/560568b3-6e40-4b2e-834e-1aeab1c75d26 @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/track/8c9ac1f2-4f74-4337-8c01-a8b1db1858d1?_rsc=ctWwTFcSMHW7f1yu — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/artist/Damiano%20David?_rsc=y90wbE1c35d
- **Ölçüm:** 5 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/track-id-1920.png`

### 🟡 /messages/014ab916-c3de-4a0f-9d0e-51a16df3dd9c @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/artist/Sade?_rsc=79UzEH8Yj2v0oJNA — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/dashboard?_rsc=SkLKwJZXy3q4-5t2 — net::ERR_ABORTED; FAIL https://proje
- **Ölçüm:** 5 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/messages-id-1920.png`

### 🟡 /u/zeynep_koc @ 1920px — Konsol/ağ hatası
- **Ne oluyor:** FAIL https://project-rosso.vercel.app/social?_rsc=LnyMO_5DfRWX8hKX — net::ERR_ABORTED; FAIL https://project-rosso.vercel.app/profile?_rsc=k-vfMmAbC-SBqbo_ — net::ERR_ABORTED; FAIL https://project-ross
- **Ölçüm:** 4 olay
- **Görüntü:** `../../../rosso-audit-shots/2026-08-08/u-username-1920.png`

## 3. Sayfa × çözünürlük matrisi

| Sayfa | 375 | 430 | 768 | 1024 | 1440 | 1920 |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| dashboard | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| social-eslesme | 🔴 | 🔴 | 🟡 | 🟡 | ✅ | 🟡 |
| social-istekler | 🔴 | 🔴 | 🟡 | 🟡 | 🟡 | 🟡 |
| social-sohbetler | 🔴 | 🔴 | 🟡 | 🟡 | 🟡 | 🟡 |
| recap | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| journey | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| playlists | 🟡 | 🟡 | ✅ | 🟡 | ✅ | ✅ |
| playlists-create | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| playlists-mood | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | ✅ |
| playlists-liked | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| gecmis | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| taste | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| profile | 🔴 | 🔴 | 🔴 | 🔴 | 🔴 | 🔴 |
| data | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| settings | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| settings-platforms | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| settings-privacy | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| settings-profile-info | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| settings-export | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| recap-period | 🔴 | 🔴 | 🔴 | 🔴 | 🔴 | 🔴 |
| playlist-id | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| track-id | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| messages-id | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 | 🟡 |
| u-username | 🔴 | 🔴 | 🔴 | 🔴 | 🔴 | 🔴 |

## 4. Yönlendirme kabukları

| Rota | Beklenen hedef | Gerçekleşen | Durum |
|---|---|---|---|
| /discover | /social | /social | ✅ |
| /messages | /social | /messages | 🔴 |
| /mood | /playlists/mood | /playlists/mood | ✅ |
| /settings/automations | /playlists/create | /playlists/create | ✅ |

## 5. Konsol / ağ hataları

| Sayfa | Hata | Sayı |
|---|---|---:|
| social-eslesme@1920 | FAIL https://project-rosso.vercel.app/recap/2025?_rsc=j79Vj4yH5aoiafxS — net | 1 |
| social-eslesme@1920 | FAIL https://project-rosso.vercel.app/recap/July%202026?_rsc=j79Vj4yH5aoiafxS —  | 1 |
| social-eslesme@1920 | FAIL https://project-rosso.vercel.app/track/2239e083-87a8-493c-9107-3e6d06e18ca6 | 1 |
| social-eslesme@1920 | FAIL https://project-rosso.vercel.app/track/1a65800b-e667-4a6e-a587-e525ce4a7e0e | 1 |
| social-eslesme@1920 | FAIL https://project-rosso.vercel.app/track/1a65800b-e667-4a6e-a587-e525ce4a7e0e | 1 |
| social-eslesme@1920 | FAIL https://project-rosso.vercel.app/track/86e82494-2c14-426a-a3a3-73683f4c112d | 1 |
| social-eslesme@1920 | FAIL https://project-rosso.vercel.app/track/a5ded2c5-a7e2-4c0d-a4fe-c4d7ddbe5948 | 1 |
| social-eslesme@1920 | FAIL https://project-rosso.vercel.app/recap?_rsc=IOe_mmh6jQxP6_Ru — net | 1 |
| social-eslesme@1920 | FAIL https://project-rosso.vercel.app/playlists?_rsc=L6ZP5JvyPjEFk4sQ — net | 1 |
| social-eslesme@1920 | FAIL https://project-rosso.vercel.app/dashboard?_rsc=IOe_mmh6jQxP6_Ru — net | 1 |
| social-istekler@1920 | FAIL https://project-rosso.vercel.app/settings?_rsc=USkiY6KxfbK-MRqy — net | 1 |
| social-sohbetler@1920 | FAIL https://project-rosso.vercel.app/u/nazli_kara?_rsc=nz83BFWuCJHBukPL — net | 1 |
| social-sohbetler@1920 | FAIL https://project-rosso.vercel.app/u/gizem_turk?_rsc=WtVXEHbOwvL25gS8 — net | 1 |
| social-sohbetler@1920 | FAIL https://project-rosso.vercel.app/u/zeynep_koc?_rsc=RHOjWRQMcJKeiFJz — net | 1 |
| social-sohbetler@1920 | FAIL https://project-rosso.vercel.app/profile?_rsc=o4Uo4POZifDvyVUA — net | 1 |
| social-sohbetler@1920 | FAIL https://project-rosso.vercel.app/dashboard?_rsc=xGOqujAY3RUEgOWf — net | 1 |
| recap@1920 | FAIL https://project-rosso.vercel.app/u/nazli_kara?_rsc=3zHwCduneSYaczaw — net | 1 |
| recap@1920 | FAIL https://project-rosso.vercel.app/u/gizem_turk?_rsc=3zHwCduneSYaczaw — net | 1 |
| recap@1920 | FAIL https://project-rosso.vercel.app/messages/83e339ff-ffd8-4e57-b315-2bb43f552 | 1 |
| recap@1920 | FAIL https://project-rosso.vercel.app/playlists?_rsc=6Z3_zkc800g-gUuR — net | 1 |
| journey@1920 | FAIL https://project-rosso.vercel.app/recap/2025?_rsc=ROg8gPPYYy9TxUfo — net | 1 |
| journey@1920 | FAIL https://project-rosso.vercel.app/recap/April%202026?_rsc=ROg8gPPYYy9TxUfo — | 1 |
| journey@1920 | FAIL https://project-rosso.vercel.app/recap/July%202026?_rsc=ROg8gPPYYy9TxUfo —  | 1 |
| journey@1920 | FAIL https://project-rosso.vercel.app/recap/February%202026?_rsc=DnnjD0sDpZnfYDu | 1 |
| journey@1920 | FAIL https://project-rosso.vercel.app/recap/March%202026?_rsc=uPQvKyA-oTz2Yftp — | 1 |
| journey@1920 | FAIL https://project-rosso.vercel.app/social?_rsc=fehsTE_OZOCe-NPH — net | 1 |
| journey@1920 | FAIL https://project-rosso.vercel.app/profile?_rsc=A8rzLHRGSWap9DRy — net | 1 |
| journey@1920 | FAIL https://project-rosso.vercel.app/dashboard?_rsc=4xfeU26daTEesyOX — net | 1 |
| playlists-create@1920 | FAIL https://project-rosso.vercel.app/dashboard?_rsc=5auNd-hY4BN-ATSH — net | 1 |
| playlists-create@1920 | FAIL https://project-rosso.vercel.app/playlists/266a4579-5792-4b28-9b02-8027e8f0 | 1 |

## 6. Temiz çıkanlar

_Her sayfada en az bir genişlikte orta veya kritik bulgu var._

## 7. Dinamik rotalar

- `/recap/July 2026` → slug: `recap-period`
- `/playlists/19067667-e0e6-436a-a794-f3011e840e88` → slug: `playlist-id`
- `/track/560568b3-6e40-4b2e-834e-1aeab1c75d26` → slug: `track-id`
- `/messages/014ab916-c3de-4a0f-9d0e-51a16df3dd9c` → slug: `messages-id`
- `/u/zeynep_koc` → slug: `u-username`
