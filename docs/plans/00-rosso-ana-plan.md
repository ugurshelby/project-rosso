# Rosso — Ana Üretim Planı (Eksik Analizi + Uygulama)

> **Amaç:** Rosso'da **yalnızca yapılacak işleri** izleyen tek çatı dosyası.
> Bir iş bitince maddesi buradan **SİLİNİR** — bitmiş kayıt `archive/planlar/`'a
> gider (Belge Yaşam Döngüsü, project rules §4.5). Bu dosya bir durum defteri değil;
> **açık işlerin listesidir.** "✅ uygulandı" satırı burada yaşamaz.
>
> **Aktif branch:** `feature/phase-5` (Railway/Vercel auto-deploy bağlı).
> **Son temizlik:** 2026-07-26 — plan durum-defteri olmaktan çıkarılıp saf eksik
> analizine çevrildi; tüm bitmiş fazlar/pointer'lar kaldırıldı, açık işler canlı
> DB ölçümüyle doğrulandı (AUTO-PL index'i artık VAR → o madde düştü).

> **Kuzey Yıldızı:** *"Spotify sana ne dinlediğini gösterir. Rosso ise bunu
> dinleyen insanı anlatır."* İmza: Journey. Yeni özellik varsayılan **hayır** —
> önce felsefe süzgeci. Tam metin: [`../vision/urun-felsefesi-kuzey-yildizi.md`](../vision/urun-felsefesi-kuzey-yildizi.md).

---

## 🔴 P0 — ŞU AN AÇIK, ÖLÇÜLMÜŞ İŞLER

### AUTO-PL — İlk kural + Spotify canlı test
İndex bug'ı **çözüldü** (migration 0132, `auto_playlist_rules_user_rule_type_key`
canlı doğrulandı 2026-07-26). Artık kural kaydedilebilir; tablo hâlâ 0 satır
çünkü henüz kimse denemedi.
- [ ] Arayüzden ilk kural kaydı (aylık top) + **Spotify'da playlist oluşturma
      manuel testi** — YT Music doğrulandı, Spotify hiç uçtan uca denenmedi.
- [ ] UI'da **"Ocak'ta üretilecek" notu** görünmeli — Temmuz'da yıllık kural açan
      kullanıcı "kaydettim ama boş" sanmasın (Wrapped ritmi bilinçli).
- [ ] Kapsam yalnız **aylık + yıllık**; diğer 4 kural motorda bekler, UI'ya çıkmaz.

### Recap story-deck — kalan kartlar + guard
- [ ] Kalan kartlar mobilde (soundscape/discovery/matrix/placard) — web'de 10 kart
      canlı, mobil RecapStory bunları henüz taşımıyor.
- [ ] 🔴 **Cari-dönem erken recap guard'ı** — `recap_refresh` cron'u henüz
      tamamlanmamış dönem için recap üretebiliyor (2026-07-24'te 34 kayıt elle
      silindi, ama kod tekrar üretebilir). Kalıcı guard eksik.

### YT Music — kök neden (token neden düşüyor?)
- [ ] Token ~7 günde bir düşüyor; yeniden bağlama geçici çözüm. `ytmusic_history`
      + `ytmusic_liked` cron'ları tekrar tekrar `error` dönüyor. **Refresh
      mantığının kök nedeni araştırılmalı** (yeniden bağlama Efendim'de — manuel
      bölüme bakın; ama kod tarafı ayrı iş).

---

## 🟡 P1 — TASARIM/KARAR VERİLDİ, KOD BEKLİYOR

### FAZ MOBIL-V1 — Android APK (kalan)
İskelet + M0-M7 + M3 + M6 canlı (`apps/mobile`, Expo SDK 54, 5 sekme, gerçek RPC).
- [ ] **M8 APK build** — Efendim EAS ile: `apps/mobile/APK-NASIL-ALINIR.md`
      (`eas login` + `eas build -p android --profile preview` → indirilebilir .apk).
- [ ] **M6 mesaj GÖNDERME** ekranı (şu an yalnız sohbet listesi okuma var).

### FAZ PLAYLIST-KLASÖR — Rosso kendi klasörleme katmanı (Efendim 2026-07-26)
Spotify Web API klasör döndürmüyor (ölçüldü). Rosso kendi klasörlemesini playlist
İSMİNDEN kurar. **Yalnız ay+yıl içeren playlist'ler** klasörlenir ("2021 · Ağustos",
"November 2023"); ay içermeyen (yıllık "2021", rastgele isim) düz kalır.
- [ ] Ay+yıl ayıklayıcı: TR + EN ay adları, iki sıra ("yıl ay" ve "ay yıl"),
      ayraçlardan bağımsız (·, boşluk, tire). Birim testleriyle.
- [ ] Toolbar'a klasör toggle'ı — `localStorage` tercih (mevcut `readStoredViewMode`
      deseni). Varsayılan **açık**; ama klasörlenebilir playlist yoksa toggle hiç
      gösterilmez (düz liste).
- [ ] Açılır-kapanır yıl grupları (grid+list). Klasörsüzler ayrı "Klasörsüz" bölümde.
- [ ] Karar: Dashboard katmanı (`dashboard-design.md` bağlayıcı) · localStorage
      (DB yok) · `prefers-reduced-motion` accordion animasyonunda.

### FAZ UI-4 — Playlist sayfası hero + `/migrate` birleştirme
Stil kararı verildi ("Sakin Dev" + "Sessiz Şerit" — başlık 72px, sayılar sessiz
şerit; yeni font/renk YOK).
- [ ] Hero: "Sakin Dev" + "Sessiz Şerit" uygulaması.
- [ ] **`/migrate` → `/playlists#tasi` birleştirme.** Ölçüldü, iş küçük: taşıma
      arayüzü zaten `components/playlists/migrate-client.tsx`'te; `migrate/page.tsx`
      yalnız 69 satırlık kabuk. Adımlar: (1) veriyi `/playlists`'e taşı `#tasi`
      çapasıyla · (2) `/migrate`'i kalıcı yönlendir · (3) `lib/auth/route-access.ts`
      kaydını güncelle (⚠ `route-access.test.ts:11` bunu test ediyor, test de
      güncellenmeli) · (4) menü/bağlantı taraması.

### FAZ TEST-PLAYLIST — Test profillerine playlist ekle (Efendim onayladı 2026-07-24)
Test profilleri eşleşme girdisi; genre/taste/bio dolu, **tek eksik playlist (0/30)**.
`test-fixtures/generate.mjs` playlist hiç üretmiyor.
- [ ] `generate.mjs`'e playlist bölümü (her profile 1-2 playlist, şarkılar mevcut
      track havuzundan).
- [ ] JSON→DB importer'ını playlist yazacak şekilde güncelle.
- [ ] `social_profiles.featured_playlist_id` her test profiline atansın.
- [ ] ⚠ Keşfedilemez 6 profile DOKUNMA (`idx !== 4` kasıtlı "gizli" senaryo).

### FAZ P6.9/P6.10 — Taste kademeli açılım + L3 seviye UI
P6 çekirdeği canlı. Kalan: kademeli açılım UI (GenreDNA "hesaplanıyor %X", L1
kilitli-önizleme), L3 seviye atlama kutlaması. Efendim görsel onayı bekliyor.
Detay: `docs/reference/sosyal-platform-kararlari.md` MODÜL 1.

---

## 🔵 P2 — TASARIM AŞAMASINDA (henüz kod yok)

### FAZ AUTO-PL-V2 — Yıllık motor genişletme
Yıllık motor (`top_year`) zaten canlı ve doğru. Genişletme işi:
- [ ] `top_year` "yalnız Ocak" — yıl ortasında açan kullanıcı Ocak'a dek üretim
      görmez (Efendim kabul etti; UI notu telafi eder — bkz. AUTO-PL P0).

### FAZ EŞLEŞME-V2 — Üç kulvar sıralama + gelişmiş filtreler
Kulvarlar (Şu An / Değişmeyenler / Nadir-Ortak) ayrı sıralanacak, ortalama
alınmayacak. Filtreler (yaş/şehir/cinsiyet/ilgi, ters-ilgi dahil) öneri motoruyla
aynı altyapıyı paylaşacak.
- [ ] Önce mevcut motoru canlı ölç (`pair_match_score`, `get_match_slots`).
- [ ] Üç kulvar ayrı sıralama tasarımı → onay → kod.

### FAZ EXPORT-ENTEGRASYON — Dolan sinyallerin ürüne bağlanması
`user_export_signals` (wrapped_2025/sound_capsule/inferences/daylist/on_repeat/
home_categories/playlist_created), `car_sessions`, `playlist_track_events` gerçek
veriyle **dolu ama hiçbir ürün yüzeyi okumuyor.**
- [ ] Hangi sinyal hangi yüzeyde — tasarım kararı (aday: wrapped/capsule → recap
      zenginleştirme; car/on_repeat → taste davranış; track_events → küratörlük).
- [ ] Veri kapsam kontrolü — yalnız ZIP yükleyende var; `NULL` durumu ürün tarafı.
- [ ] §1.7 — önce tek sinyal + tek yüzey uçtan uca, sonra katman katman.

### FAZ YT-2 — Taşıma kuyruğu + plan limitleri
Kota gerçeği ölçüldü: `search.list` 100 birim, 1 taşıma = 150 → 66 şarkı/gün.
Eşleşme önbelleği taşımayı 150→50'ye indirir (~200 şarkı/gün, 3 kat).
- [ ] Kota sayacı — `engine.ts`'teki `total>50→reddet` kapısı kuyruğa dönmeli.
- [ ] Kuyruk işleyici cron — `worker/app/cron/migration_queue.py` **yazılmış** ama
      Railway servisi yok. **Efendim onayı gerekli.**
- [ ] UI: tahmini süre, bekleyen iş kartı (iptal/ertele/sıra değiştir).

### FAZ ADMIN-V2 — Kontrol kulesi
Rosso çökse bile admin ayakta kalmalı (ayrı hata sınırları), ölçeklenebilir
kullanıcı/iş/hata görünürlüğü. Uzun vadeli.

### FAZ GÜVENLİK-FABLE5 — Reverse-engineering + kırılganlık testi
Backend + dış servisler (SMTP, KVKK) oturunca sertleştirme turu.

### Ertelenenler (yeni bağımlılık/onay bekliyor)
- **9:16 Recap export/paylaşım** — yeni npm bağımlılığı; "çok yakında" toast korur.
- **Yıllık recap 14 karta genişletme** — şu an 10 kart hedefli; Seasons+Evergreen v1.1.
- **ISRC Katman 2 kalanı** — Deezer'da olmayan ~%63'e Spotify tekil uç + `/track/isrc:`.

---

## ⚙ MANUEL / EFENDİM'E BAĞLI İŞLER

> Bunlar kod değil; Efendim'in panelden/hesaptan yapması gereken işler.

- 🔴 **YT Music'i OAuth ile yeniden bağla** — token düştü, geçmiş/beğeni cron'ları
  `error` (kök neden araştırması ayrı, P0'da).
- 🔴 **Katalog Dolgu Cron'unu Railway panelinden sil** — işini `isrc_backfill`
  devraldı; MCP `remove_service` çalışmıyor, panelden. (`apply_catalog_backfill`
  RPC'si ISRC cron'unda KALIYOR.)
- **Apple Music/MusicKit** — Apple Developer Program gerekli.
- **Auth "leaked password protection"** — yalnız Supabase dashboard'dan açılır.
- **`migration_queue` cron servisi** — modül hazır, Railway servisi yok, onay gerekli.
- ⏸ **SMTP → Resend** — Efendim "bekletecek" dedi (Gmail SMTP geçici iş görüyor).

---

## 🧰 TEKNİK BORÇ (tetikleyici olay bekliyor, kendiliğinden dokunma)

| Madde | Tetik |
|---|---|
| `rules.py::nostalgia` bug'lı (`top_year` ile aynı sorgu, "ilk duyulan" değil) | `nostalgia` UI'ya çıkmadan önce |
| ISRC Aşama C hasadı — 3.752 track'in `catalog_backfill_at` damgası | Efendim damga temizliği onayı |
| SBA-6 kaydedilen playlist'ler (owner filtresi) | Spotify Extended Access veya yeni ürün fikri (Efendim "dokunmayalım") |
| Spotify Extended Access başvurusu | İlk 10 gerçek kullanıcı |
| TimescaleDB geçişi | `play_events` 10M+ satır |
| CI/CD migration otomasyonu | GitHub Actions billing çözülünce |
| Railway çoklu replica | Concurrent kullanıcı yükü |
| AcoustID entegrasyonu | Entity resolution son çare |

---

## 📚 REFERANS DOSYALAR (otorite — bağlayıcı bilgi)

| Dosya | İçerik |
|---|---|
| `docs/design/rosso-design-system.md` | Rosso özgü token, Bento, motion |
| `docs/vision/urun-felsefesi-kuzey-yildizi.md` | Kuzey yıldızı, felsefe süzgeci |
| `docs/reference/teknik-mimari-referansi.md` | Stack, mimari, API yüzeyi, veri modeli |
| `docs/reference/sosyal-platform-kararlari.md` | Sosyal platform mimari kararları |
| `docs/reference/recap-journey-backend-mimarisi.md` | Recap & Journey modül kararları |
| `docs/reference/export-zip-sistemi.md` | Worker mimarisi, 3 ZIP tipi, pipeline |

> **Tamamlanmış fazların özeti** bu dosyada tutulmaz →
> [`archive/planlar/rosso-tamamlanan-fazlar-ozeti.md`](../../archive/planlar/rosso-tamamlanan-fazlar-ozeti.md).
