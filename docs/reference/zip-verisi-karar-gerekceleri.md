# Rosso — ZIP Verisi & Faz Sistemi · Karar GEREKÇELERİ

> ☆ **REFERANS — otorite DEĞİL** (Belge Yaşam Döngüsü, project rules §4.5).
> Kararlar 2026-07-29'da tamamlandı ve plana dönüştürüldü; bu belge artık
> *"neden böyle karar verildi"* sorusunun arşividir.
>
> ★ **Güncel takip / yapılacak iş listesi:**
> [`../plans/02-zip-verisi-urune-baglama.md`](../plans/02-zip-verisi-urune-baglama.md)
> — çelişki olursa **plan kazanır.**
>
> **Ölçüm:** Efendim kullanıcı verisi + Spotify ZIP örnekleri (§1.5 — tahminle değil)
>
> **İlgili dökümanlar:**
> - `docs/decisions/inferences-katalog.md` — A12 detay
> - `docs/decisions/wrapped2025-katalog.md` — A13 detay

---

## 0. Özet — tüm kararlar tek tablo

| ID | Özellik | Durum | Faz kilidi | Plan paketi |
| -- | ------- | ----- | ---------- | ----------- |
| A1 | Playlist: oluşturma + eklenme tarihi + sıralama | ✅ | Faz 3 | P1 Playlists |
| A2 | Beğenilen Şarkılar oto-playlist (~3000, virtualize) | ✅ | Faz 3 | P1 |
| A3 | Beğeni → taste skoru | ✅ | Faz 3 | P2 Taste |
| A4 | Gözden Kaçırdıkların + Tozlu Raflar (2 sekme) | ✅ | Faz 3 | P1 |
| A5 | Beğen / kaldır (Spotify yazma, §1.6) | ✅ | Faz 1+ | P1 |
| A6 | Araba → Recap/Journey tek satır | ✅ | Faz 3 | P3 Journey |
| A7 | YourLibrary albüm + sanatçı parser | ✅ | Faz 3 | P4 Worker |
| A8 | Playlist büyüme grafiği (kümülatif alan) | ✅ | Faz 3 | P1 |
| A9 | Shuffle → kimlik/zevk metriği | ✅ | Faz 2+ | P2 |
| A10 | SoundCapsule → doğrulama sinyali | ✅ | Faz 3 | P4 |
| A11 | Daylist → öneri isimleri + kimlik kıyası | ✅ | Faz 3 | P2/P5 |
| A12 | Inferences → eşleşme/öneri + genre kalibrasyonu | ✅ | Faz 3 | P5 Motor |
| A13 | Recap v2 (Wrapped referansı) | ✅ | Faz 2+ | P6 Recap |
| — | B1 playlist çalma sayısı | ⛔ | — | — |
| — | B4 HomeSection maruz kalma | ⛔ | — | — |
| — | B9 OnRepeat ayrı UI | ⛔ | — | — |
| — | B10 Arama sorguları | ⛔ | — | — |

---

## 1. Kapsam & ilkeler

### Ne bu spec?

Efendim'in Spotify ZIP export'larından çıkan özellik fikirlerinin **nihai karar
dökümü**. Uygulama kodu değil — plana dökülecek tasarım kararları.

### İki iş paketi

1. **ZIP özellikleri** (A1–A13) — playlist, beğeni, recap, motor, worker
2. **Faz sistemi & bilgilendirme paneli** (§8) — ayrı spec; henüz uygulanmadı

### Genel ilkeler

- Veri yoksa özellik yok (§1.5) — olmayan metriği uydurma
- Spotify verisi kullanıcıya "Spotify böyle dedi" diye gösterilmez (A12, A13)
- Faz kilidi: özellik, veri hazır olmadan UI'da görünmez; boş kart yok
- Rate-limit (§1.6): Spotify yazma işlemleri kuyruk + 250ms geçit

---

## 2. Faz kilidi matrisi

| Faz | Koşul | Açılan yetenekler |
| --- | ----- | ----------------- |
| **0** | Kayıt + profil | Hoş geldin paneli |
| **1** | Spotify OAuth | Canlı API, beğen yazma (A5) |
| **2** | Streaming History ZIP işlendi | `/gecmis`, `/recap`, `/taste`, journey, shuffle (A9), recap temel (A13 kısmen) |
| **3** | Account Data **+** Technical Log ZIP (ikisi birlikte) | A1–A4, A6–A8, A10–A12, playlist timeline, araba, inferences |

**Faz 3 kuralı:** Tek ZIP ile Faz 3 açılmaz → `partialPhase3` bandı.

---

## 3. Kararlar — Playlists & Beğeni

### A1. Playlist detay: tarih + sıralama

- Playlist **oluşturma tarihi** gösterilir
- Her şarkıda **playlist'e eklenme tarihi** (`playlist_track_events.added_at`, %100 dolu)
- Sırala: eklenme tarihine göre
- **Faz 3 kilidi**

### A2. Beğenilen Şarkılar oto-playlist

- Spotify'daki gibi ~3.000 şarkılı otomatik liste
- `liked_songs_events`: 2.995 kayıt, hepsi zaman damgalı
- **Sanallaştırma zorunlu** + DB-taraflı sıralı RPC (REST limit kırılması)
- **Faz 3 kilidi**

### A4. Gözden Kaçırdıkların + Tozlu Raflar

İki sekme, her satırda beğen/kaldır (A5):

| Sekme | Filtre | Ölçüm |
| ----- | ------ | ----- |
| Gözden Kaçırdıkların | Beğenilmemiş, 20+ dinleme | 1.271 şarkı |
| Tozlu Raflar | Beğenmiş, ≤2 çalma | 326 şarkı |
| Tozlu Raflar (nostalji) | Beğenmiş, 1 yıldır dinlememiş | 1.500 şarkı |

### A5. Beğen / beğeniden kaldır

- Spotify Web API yazma; §1.6 kuyruk + hata deseni
- Faz 1'den itibaren (OAuth gerekir)

### A8. Playlist büyüme grafiği

- Kümülatif alan grafiği (`added_at` → aylık büyüme)
- **Faz 3 kilidi**

---

## 4. Kararlar — Taste, Journey, Kimlik

### A3. Beğeni → taste skoru

Beğenilmiş olması taste/beğenme skoruna pozitif sinyal (ağırlık uygulama planında).

### A6. Araba seansı

Ayrı ekran değil — Recap & Journey'de tek satır: *"Bu yıl/ay arabada X saat"*
(`car_sessions`: 114 seans, ~18,4 saat). **Faz 3.**

### A9. Shuffle → kimlik metriği

`play_events.shuffle` oranı → recap/journey/taste kimlik metriği + eşleşme motoru.
Veri kartı değil; bilinçli sıralı çalma vs akışa bırakma. (%4,2 bu kullanıcıda.)

### A11. Daylist → öneri isimleri

- Playlist öneri adı havuzu ("metal monday morning" tarzı)
- Taste/kimlik metinleriyle kıyas — algoritma geliştirme
- Ayrı UI yok; **Faz 3** (Technical Log)

---

## 5. Kararlar — Worker & Arka Plan

### A7. YourLibrary parser düzeltmesi

Bugün yalnız `tracks` okunuyor → `albums` + `artists` de yakalanacak.
Albüm kaydetmek şarkı beğenmekten güçlü niyet sinyali. Worker + migration; **Faz 3.**

### A10. SoundCapsule

Arka plan doğrulama: *"Spotify haftanı böyle özetledi"* — ayrı özellik değil.
**Faz 3** (Account Data).

### A12. Inferences → motor yakıtı

**UI yok.** Üç katman (`inferences-katalog.md`):

| Katman | İçerik | Adet |
| ------ | ------ | ---- |
| Eşleşme/öneri | Normalize ilgi + davranış etiketleri | ~31 |
| Genre kalibrasyonu | 17 tür vs Rosso genre (iç) | 17 |
| Öğrenci sinyali | Eşleşme yaşam evresi | 1 |
| ⛔ At | 3P reklam, hash, test, tautoloji | ~120 |

**Faz 3** (Account Data).

---

## 6. Kararlar — Recap v2 (A13 · Wrapped2025 referansı)

> Detay: `docs/decisions/wrapped2025-katalog.md`
> Kaynak: `Wrapped2025.json` — kalibrasyon hedefi, veri kaynağı `play_events`

### A13.1 Duygu profili — ⭐ kritik

Spotify'ın 4 pusulası: **party · love · sad · angry** (ör. %32,7 / %25,8 / %18 / %11).

| Kullanım | Açıklama |
| -------- | -------- |
| Kalibrasyon | Wrapped 2025 değerleriyle Rosso algoritmasını test et |
| Recap UI | Yıllık + aylık: *"bu dönem dinlemenin %X'i party…"* |
| Kimlik | Mood/enerji/kimlik kartlarına yönerge |

### A13.2 Yıllık keşif toplamı

Yıllık recap: *"Bu yıl X yeni sanatçı / şarkı / albüm keşfettin"*.
Mevcut Discovery kartı (ay bazlı) korunur; toplam **eklenir**.

### A13.3 Top sanatçı/şarkı vurgusu

#1 sanatçı ve #1 şarkı görsel olarak öne çıkar; **dinleme saati** yazılır.

### A13.4 Sanatçı yıllık akış grafikleri

Top 5 kartının ardından — her sanatçı için yıl boyu dinleme eğrisi:

- Smooth akış (12 keskin sütun değil)
- Dikey liste, yatay grafik; karşılaştırmalı tasarım mümkün
- **Yıllık recap only**

### A13.5 Takıntı AHA kartı

Yıllık recap — artist / album / track streak'lerinden **en ilgi çekici** seçilir.
Örnek: *"5 yıldır bu şarkıyı dinliyorsun"* veya *"249 gün X sanatçı"*.

### A13.6 Top albümler

**Yıllık recap only** — aylıkta yok.

### A13.7 Tür çeşitliliği

Manifesto: *"Bu yıl toplam X tür dinledin"* (ör. 233).

### A13.8 Dinleme dönemi metaforu

Spotify `listeningAge` kopyalanmaz. Rosso dili: *"Sen 2010'ların insanısın"* /
*"Erken 2000'ler insanısın"* — cheesy "DNA" yok.

Şart: Spotify'ın 41 demesinin algoritmasını çöz → her dönem için uygulanabilir hale getir.

### A13.9 Motor girdileri (UI opsiyonel)

| Sinyal | Kullanım |
| ------ | -------- |
| `avgTrackPopularityScore` | Mainstream vs niş kimlik |
| `percentListenedExplicit` | Aynı eksen — eşleşme/öneri |
| `multilinguistRankingScore` | Eşleşme/öneri motoru |

### A13 ⛔ Atlananlar (Efendim kararı)

- Dinleme günü sayısı (301/365) — UI'ya eklenmez
- Fan yüzdeliği, fan leaderboard — çöp
- Kulüp metaforu (`SOFT_HEARTS_CLUB`) — taste vibe kartları karşılığı var
- `absoluteChaosRankingScore` ayrı kart — tür çeşitliliği satırı yeter

---

## 7. Vazgeçilenler

| ID | Fikir | Neden |
| -- | ----- | ----- |
| B1 | "Bu playlist'ten X kez çaldın" | `play_events`'te playlist context yok |
| B4 | HomeSection maruz kalma | Ham kodlar gürültülü; seçim verisi yok |
| B9 | OnRepeat ayrı UI | Taste "şu an" zaten yapıyor; arka plan kıyası yeter |
| B10 | Arama sorguları | Gerek yok |

---

## 8. Faz Sistemi & Bilgilendirme Paneli (ayrı iş paketi)

> ⚠ Henüz **uygulanmadı**. Rosso saf Spotify (plan 07) — YT/Apple yok.
> Bu bölüm ZIP kararlarından bağımsız; `docs/plans/` altında ayrı plan olacak.

### Fazlar

| Faz | Koşul |
| --- | ----- |
| 0 | Kayıt + profil |
| 1 | Spotify OAuth |
| 2 | Streaming History ZIP işlendi |
| 3 | Account Data + Technical Log ZIP (ikisi birlikte) |

### Panel gereksinimleri (özet)

- Faz geçişinde carousel panel (desktop overlay / mobil sheet)
- `user_phase_announcements` tablosu; snooze 24s; `content_version`
- `PhaseState` tek kaynak (sunucu); yetenek bayrakları (`capabilities`)
- Ara durum bantları: `processing`, `partialPhase3`, `failed`
- Metinler: `src/content/phases.ts`
- Erişilebilirlik: focus trap, `prefers-reduced-motion`, Esc/overlay kapatma
- Panelde yalnız **var olan route'lara** link

### Faz 3 panel içeriği (güncel kararlarla)

- Beğeni yolculuğu (A4), playlist timeline (A1), araba (A6)
- Daylist isim havuzu (A11) — arka plan, panelde detay yok
- Inferences/Wrapped kullanıcıya gösterilmez (A12, A13)
- Technical Log ufuk notu: veri yok ≠ olay yok

### Teslim edilecekler

1. Faz hesaplama katmanı + tipler
2. `user_phase_announcements` migration
3. Panel bileşeni (overlay, carousel, mobil sheet, a11y)
4. `src/content/phases.ts`
5. Tetikleme kancası + snooze/dismiss
6. "Faz durumu" girişi (header/ayarlar)
7. Ara durum bantları

---

## 9. Uygulama paketleri → `docs/plans/`

Kararlar tamamlandı. Plana bölünecek paketler:

### P1 — Playlists & Beğeni (Faz 3)

- [ ] A1 Playlist tarih + sıralama
- [ ] A2 Beğenilen Şarkılar (virtualize + RPC)
- [ ] A4 Gözden Kaçırdıkların + Tozlu Raflar
- [ ] A5 Beğen/kaldır (Faz 1'den)
- [ ] A8 Büyüme grafiği

### P2 — Taste & Kimlik

- [ ] A3 Beğeni → taste skoru
- [ ] A9 Shuffle kimlik metriği
- [ ] A11 Daylist isim havuzu + kıyas
- [ ] A13.9 Popularity/explicit motor girdileri

### P3 — Journey & Bağlam

- [ ] A6 Araba tek satır (Recap + Journey)

### P4 — Worker & ZIP Parser

- [ ] A7 YourLibrary albums + artists
- [ ] A10 SoundCapsule arka plan sinyali
- [ ] A12 Inferences normalize + `user_export_signals`

### P5 — Eşleşme & Öneri Motoru

- [ ] A12 ~31 etiket entegrasyonu
- [ ] A13.9 Multilinguist skoru
- [ ] A9 + A13.1 duygu profili motor girdisi

### P6 — Recap v2

- [ ] A13.1 Duygu profili kartı (yıllık + aylık)
- [ ] A13.2 Yıllık keşif toplamı
- [ ] A13.3 Top #1 vurgusu + saat
- [ ] A13.4 Sanatçı akış grafikleri (yıllık)
- [ ] A13.5 Takıntı AHA kartı (yıllık)
- [ ] A13.6 Top albümler (yıllık)
- [ ] A13.7 Tür çeşitliliği manifesto
- [ ] A13.8 Dinleme dönemi metaforu
- [ ] Wrapped kalibrasyon scripti (Holocraft hesabı)

### P7 — Faz Sistemi & Panel (§8)

- [ ] Faz hesaplama + panel + bantlar (ayrı plan dosyası)

---

## 10. Referans dökümanlar

| Dosya | İçerik |
| ----- | ------ |
| `docs/decisions/inferences-katalog.md` | A12 — 233 inference, temizlik kuralları |
| `docs/decisions/wrapped2025-katalog.md` | A13 — Wrapped blok analizi, gap tablosu |
| `docs/platform-dev-docs/spotify zip/` | Ham ZIP örnekleri |
| `docs/vision/philosophy/rosso-philosophy.md` | Ürün süzgeci |
| `src/lib/recap/read.ts` | Mevcut recap kart payload'ları |

---

*Son güncelleme: 2026-07-29 · Tüm kararlar kapandı (A1–A13). Açık madde yok.*
