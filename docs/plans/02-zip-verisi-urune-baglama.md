# FAZ ZIP-ÜRÜN — Account Data + Technical Log verisini ürüne bağlama

> **Kararlar kapalı, kod bekliyor.** Karar spec'i 2026-07-29'da tamamlandı
> (A1–A13 onaylı, B1/B4/B9/B10 vazgeçildi) ve bu plana dönüştürüldü.
> **Tam gerekçe + ölçümler:** [`../reference/zip-verisi-karar-gerekceleri.md`](../reference/zip-verisi-karar-gerekceleri.md)
> **Ek kataloglar:** [`../decisions/inferences-katalog.md`](../decisions/inferences-katalog.md) (A12) ·
> [`../decisions/wrapped2025-katalog.md`](../decisions/wrapped2025-katalog.md) (A13)
>
> **Neden bu plan var:** `liked_songs_events`, `playlist_track_events`,
> `car_sessions`, `user_export_signals` tabloları **gerçek veriyle dolu ama
> hiçbir ürün yüzeyi okumuyor.** Bu plan o boşluğu kapatır.

---

## ⚠ ÖNCE OKU — canlı veri gerçeği (2026-07-29 ölçüldü, §1.5)

| Tablo | Satır | **Kaç kullanıcıda?** |
|---|---|---|
| `liked_songs_events` | 3.005 | **1** (yalnız Efendim) |
| `playlist_track_events` | 7.614 (`added_at` %100) | **1** |
| `car_sessions` | 114 | **1** |
| `user_export_signals` | 7 | **1** |
| `play_events.shuffle` | 331.247 (%99,5) | 3 (hepsi) |

**Bu planın tamamı Faz 3'e bağlı ve Faz 3'te bugün TEK kullanıcı var.** Ferzan ve
Yankı yalnız Streaming History yükledi (Faz 2). Dolayısıyla:

- Her özellik **veri yoksa görünmemeli** (boş kart yasak — faz kilidi bunun içindir).
- Test/doğrulama tek kullanıcıyla yapılacak; "3 kullanıcıda çalışıyor" denemez.
- ⚠ **Eşik kalibrasyonu riski:** A4'ün sayıları (1.271 / 326 / 1.500) tek kişinin
  verisinden. İkinci Faz-3 kullanıcısı gelince eşikler yeniden ölçülmeli.

---

## Faz kilidi (tüm paketler için bağlayıcı)

| Faz | Koşul | Bu planda açılan |
|---|---|---|
| 1 | Spotify OAuth | A5 (beğen/kaldır) |
| 2 | Streaming History ZIP | A9 (shuffle), A13 kısmen |
| **3** | Account Data **+** Technical Log (**ikisi birlikte**) | A1–A4, A6–A8, A10–A12 |

**Faz 3 kuralı:** tek ZIP yeterli değil → `partialPhase3` bandı gösterilir.

---

## 🔵 P1 — Playlists & Beğeni

Yüzey: `/playlists`, playlist detay. Katman: **Dashboard** (§4.5 →
`dashboard-design.md` bağlayıcı, `ui-ux-pro-max`).

- [ ] **A5 — Beğen / beğeniden kaldır** (Faz 1'den itibaren)
      Spotify Web API **yazma**. §1.6 zorunlu: kuyruk + 250ms geçit + 429'da
      cooldown'ı DB'ye yaz. *Bu paketteki tek dış-API-yazan iş — önce bu yapılmalı,
      A4 ona dayanıyor.*
- [ ] **A1 — Playlist tarih + sıralama** — oluşturma tarihi + her şarkıda
      eklenme tarihi (`playlist_track_events.added_at`, %100 dolu), eklenmeye göre sırala.
- [ ] **A2 — "Beğenilen Şarkılar" oto-playlist** (~3.000 satır)
      ⚠ İki zorunluluk: **sanallaştırma** (virtualize) + **DB-taraflı sıralı RPC**.
      Supabase REST ~1000 satırda sessizce kırpar (project rules §1.65) — `.limit()` yalan söyler.
- [ ] **A4 — "Gözden Kaçırdıkların" + "Tozlu Raflar"** (2 sekme, her satırda A5 aksiyonu)

      | Sekme | Filtre | Ölçülen (tek kullanıcı) |
      |---|---|---|
      | Gözden Kaçırdıkların | beğenilmemiş + 20+ dinleme | 1.271 |
      | Tozlu Raflar | beğenmiş + ≤2 çalma | 326 |
      | Tozlu Raflar (nostalji) | beğenmiş + 1 yıldır dinlenmemiş | 1.500 |
- [ ] **A8 — Playlist büyüme grafiği** — `added_at` → kümülatif alan grafiği.
      Görselleştirme öncesi `dataviz` skill'i yüklenir.

---

## 🔵 P2 — Taste & Kimlik

- [ ] **A9 — Shuffle → kimlik metriği** (Faz 2, **veri hazır: %99,5**)
      Ayrı kart DEĞİL; recap/journey/taste kimlik metriği + eşleşme girdisi.
      Anlam: bilinçli sıralı çalma vs akışa bırakma.
- [ ] **A3 — Beğeni → taste skoru** — beğeni pozitif sinyal; ağırlık bu pakette belirlenir.
- [ ] **A11 — Daylist → öneri adı havuzu** ("metal monday morning" tarzı) +
      Rosso kimlik metinleriyle kıyas. **Ayrı UI yok.**
- [ ] **A13.9 — Motor girdileri:** `avgTrackPopularityScore` (mainstream↔niş),
      `percentListenedExplicit`, `multilinguistRankingScore`.

---

## 🔵 P3 — Journey & Bağlam

- [ ] **A6 — Araba seansı, tek satır** — ayrı ekran YOK. Recap & Journey'de
      *"Bu yıl/ay arabada X saat"* (114 seans ≈ 18,4 saat).

---

## 🔵 P4 — Worker & ZIP Parser

- [ ] **A7 — YourLibrary parser** — bugün yalnız `tracks` okunuyor; `albums` +
      `artists` de yakalanacak (albüm kaydetmek şarkı beğenmekten güçlü niyet sinyali).
      Worker + migration.
- [ ] **A10 — SoundCapsule** — arka plan **doğrulama** sinyali ("Spotify haftanı
      böyle özetledi"); ayrı özellik değil, kullanıcıya gösterilmez.
- [ ] **A12 — Inferences normalize** → `user_export_signals`.
      ~31 etiket tutulur, ~120 çöp (3P reklam/hash/test/tautoloji) **atılır**.
      Detay: [`../decisions/inferences-katalog.md`](../decisions/inferences-katalog.md)

---

## 🔵 P5 — Eşleşme & Öneri Motoru

> ⚠ **Ön koşul:** eşleşme motorunun bugün gerçek kullanıcıyı atladığı ölçüldü
> (2026-07-29: Yankı'nın 5 slotunun **hepsi test profili**, oysa Ferzan'la 224
> ortak şarkısı var). Bu pakete girmeden önce o kalibrasyon sorunu incelenmeli —
> yoksa yeni sinyaller bozuk bir motora eklenmiş olur.

- [ ] A12 — ~31 normalize etiketin eşleşme/öneriye entegrasyonu
- [ ] A13.9 — Multilinguist skoru
- [ ] A9 + A13.1 — Shuffle + duygu profili motor girdisi

---

## 🔵 P6 — Recap v2 (A13)

Katman: **Recap & Journey** (§4.5 → `recap-journey-design.md` bağlayıcı,
`design-taste-frontend`). ⚠ [`recap-kart-tasarim-prensipleri`] hafıza kaydı
bağlayıcı: 1:1 oran kutsal, ellipsis yasak, dikey yazım yasak.

- [ ] **A13.1 — Duygu profili** ⭐ *kritik* — party/love/sad/angry.
      Önce **kalibrasyon** (Wrapped 2025 değerleriyle Rosso algoritmasını sına),
      sonra UI (yıllık + aylık). Kaynak `play_events` — Spotify'ın sayısı kopyalanmaz.
- [ ] **A13.2 — Yıllık keşif toplamı** — mevcut ay-bazlı Discovery kartı korunur, toplam eklenir.
- [ ] **A13.3 — #1 sanatçı/şarkı vurgusu** + dinleme saati.
- [ ] **A13.4 — Sanatçı yıllık akış grafikleri** (yıllık only) — smooth akış,
      12 keskin sütun DEĞİL.
- [ ] **A13.5 — Takıntı AHA kartı** (yıllık only) — streak'lerden en çarpıcısı.
- [ ] **A13.6 — Top albümler** (yıllık only).
- [ ] **A13.7 — Tür çeşitliliği** — manifesto satırı ("bu yıl X tür").
- [ ] **A13.8 — Dinleme dönemi metaforu** — *"Sen 2010'ların insanısın"*.
      ⚠ Şart: Spotify'ın `listeningAge` algoritmasını çöz; kopyalama yok, "DNA" dili yasak.
- [ ] **Wrapped kalibrasyon scripti** (Holocraft hesabı) — A13.1'in ön koşulu.

---

## 🔵 P7 — Faz Sistemi & Bilgilendirme Paneli

> Bu paket ZIP özelliklerinden **bağımsız** ama hepsinin görünürlüğünü yönetir.
> Faz kilidi olmadan diğer paketler "boş kart" gösterme riskine girer.

- [ ] Faz hesaplama katmanı + tipler — `PhaseState` **tek kaynak (sunucu)**,
      yetenek bayrakları (`capabilities`)
- [ ] `user_phase_announcements` migration (snooze 24s, `content_version`)
- [ ] Panel bileşeni — desktop overlay / mobil sheet, carousel
      ♿ focus trap · `prefers-reduced-motion` · Esc/overlay ile kapatma
- [ ] `src/content/phases.ts` (**bugün YOK** — ölçüldü, yeni dosya)
- [ ] Tetikleme kancası + snooze/dismiss
- [ ] "Faz durumu" girişi (header/ayarlar)
- [ ] Ara durum bantları: `processing` · `partialPhase3` · `failed`
- [ ] Panelde **yalnız var olan route'lara** link (kırık link yasak)

---

## Uygulama sırası önerisi (§1.7 — katman katman)

1. **P7 faz kilidi** (v1: yalnız hesaplama + bantlar) — diğerlerinin ön koşulu
2. **P1/A5** (beğen-kaldır) → **P1/A4** — en somut kullanıcı değeri
3. **P4** worker/parser — arka plan sinyalleri dolsun
4. **P6/A13.1** kalibrasyon → sonra recap UI
5. **P5** — *ancak eşleşme kalibrasyon sorunu çözüldükten sonra*

---

## ⛔ Vazgeçilenler — tekrar açma

| ID | Fikir | Neden |
|---|---|---|
| B1 | "Bu playlist'ten X kez çaldın" | `play_events`'te playlist context YOK (ölçüldü) |
| B4 | HomeSection maruz kalma | Ham kodlar gürültülü, seçim verisi yok |
| B9 | OnRepeat ayrı UI | Taste "şu an" zaten yapıyor |
| B10 | Arama sorguları | Gerek yok |
| — | Dinleme günü sayısı (301/365) | Efendim: UI'ya eklenmez |
| — | Fan yüzdeliği / leaderboard | Efendim: "çöp" |
| — | Kulüp metaforu (`SOFT_HEARTS_CLUB`) | Taste vibe kartlarında karşılığı var |

---

## Değişmez ilkeler

- **Veri yoksa özellik yok** (§1.5) — olmayan metrik uydurulmaz, boş kart gösterilmez.
- **Spotify verisi kullanıcıya "Spotify böyle dedi" diye gösterilmez** (A12, A13) —
  Inferences ve Wrapped **motor yakıtı**, ürün yüzeyi değil.
- **Rate-limit** (§1.6): her Spotify yazma işlemi kuyruk + 250ms geçit + cooldown.
- **~1000 satır tuzağı** (§1.65): A2 gibi büyük listelerde DB-taraflı RPC şart.
