# Plan 09 — Instagram UX/Teknik Envanter Uygulaması

> **Kaynak:** `docs/design/teknik/` (instagram ham envanter sindirildi, 2026-08-05)  
> **Düşük öncelik atıldı:** project rules ajan kuralları (zaten `local/project rules`)  
> **Durum:** Tamamlandı (2026-08-05)

---

## Öncelik sırası

| Faz | Konu | Öncelik | Doküman | Kod hedefi |
|---|---|---|---|---|
| **P1** | Touch/hover capability + 44px | Yüksek | `touch-hover-capability.md` | `interaction-capability.css` · dashboard CSS |
| **P2** | Bildirim severity (toast stack + banner) | Yüksek | `bildirim-severity-rehberi.md` | `toast.tsx` · `banner.tsx` |
| **P3** | Skeleton + optimistic + aşama progress | Yüksek | `loading-states-process-feedback.md` §3 | `LikeButton` ✓ · export/taste progress |
| **P4** | Context menu / bottom sheet | Orta | `context-menu-rehberi.md` | `ReportBlockMenu` refactor |
| **P5** | API middleware sırası | Orta | `teknik-mimari-referansi.md` §10 | `middleware.ts` · auth API |
| **P6** | Autosave pilot (profil) | Orta | `autosave-rehberi.md` | `useAutosave` · profile editor |
| **P7** | AbortSignal istemci audit | Orta | `teknik-mimari-referansi.md` §10 | taste/recap fetch cleanup |
| **P8** | Jakob checklist denetimi | Orta | `dashboard-design.md` §14 | nav · Cmd+K · mobil tab |

---

## P1 — Touch/hover (yüksek)

- [x] `touch-hover-capability.md` yazıldı
- [x] `src/styles/interaction-capability.css` omurga
- [x] `genre-dna`, `like-button`, `playlists`, `account-summary` hover sarmalama
- [x] Landing `marketing.module.css` `.feature:hover` capability query içinde

**Kabul:** 390px'te birincil aksiyon hover olmadan erişilebilir; dekoratif hover capability query içinde.

---

## P2 — Bildirimler (yüksek)

- [x] `bildirim-severity-rehberi.md` yazıldı
- [x] Toast: max 3 stack, hover'da dismiss duraklat, error `role="alert"`
- [x] `Banner` bileşeni + `useBanner()` (`toast.tsx` içinde)
- [x] Spotify cezası / sync gecikmesi banner adayları bağla (`DashboardStatusBanners`)

**Kabul:** Yeni toast tetikleyicileri severity tablosuna uyuyor.

---

## P3 — Yükleme & algı (yüksek)

- [x] `loading-states-process-feedback.md` §3
- [x] `LikeButton` optimistic (mevcut)
- [x] Export / sync UI: aşama etiketi (sahte % yok)
- [x] Eksik `loading.tsx` route taraması (`gecmis`, `mood`, `mood/[key]`, `playlists/liked`)

---

## P4 — Context menu (orta)

- [x] `ActionMenu` omurgası (collision popover + bottom sheet + `MenuAction[]`)
- [x] `ReportBlockMenu` → ActionMenu (onay/form Modal'da)
- [x] `TrackRowMenu` + playlist hero ⋯ menüsü refactor

---

## P5 — Middleware (orta)

- [x] Auth rate limit middleware katmanı (`applyAuthRateLimit` → pipeline adım 1)
- [x] `login-guard` IP sayacı route'tan middleware'e taşındı (e-posta sayacı route'ta)
- [x] Open redirect: `safeNextPath` middleware redirect'lerinde

---

## P6 — Autosave (orta)

- [x] `useAutosave` hook (debounce, FSM, beforeunload, offline kuyruk)
- [x] `personal-info-editor` pilot (4 adım, autosave + flush on Devam)
- [x] `AutosaveStatusPill` FSM UI

---

## P7 — AbortSignal (orta)

- [x] Dashboard client fetch envanteri (aşağı)
- [x] `useAbortableEffect` + `isAbortError` şablonu
- [x] Pilot düzeltmeler: `playlist-picker-modal`, `follow-list-modal`, `cover-art`

### Client fetch envanteri (2026-08-05)

| Bileşen | Tür | AbortSignal | Not |
|---|---|---|---|
| `playlist-picker-modal` | GET okuma | ✅ | `useAbortableEffect` |
| `follow-list-modal` | GET okuma | ✅ | `useEffect` + abort |
| `cover-art` | GET okuma | ✅ (artist/playlist) | track toplu batch: `cancelled` flag |
| `track-prompt-picker` | server action | seq counter | Server action — AbortSignal yok |
| `login-form` | POST guard | — | Explicit submit |
| `playlist-recommendations` | POST yazma | — | İptal edilmez (rehber) |
| `spotify-export` | POST job | — | İptal edilmez |
| `sync-toggle` / `sync-rules-list` | POST yazma | — | İptal edilmez |
| `like-button` | POST yazma | — | İptal edilmez |
| `error.tsx` | POST log | — | Fire-and-forget, düşük risk |

---

## P8 — Jakob (orta)

- [x] Dashboard nav / profil / arama konumu checklist (`dashboard-design.md` §14.1)
- [x] Sapma listesi — bilinçli vs backlog (`dashboard-design.md` §14.2)

**Özet:** Nav konumları ✅. Profil web'de sidebar altı = bilinçli. Global arama/`Cmd+K` ❌ → ayrı faz backlog.

---

## Log & commit

Her faz bitince: `logs/YYYY-MM-DD.md` · ayrı commit · push Efendim onayı.
