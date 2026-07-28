# Rosso — Ana Üretim Planı (Eksik Analizi + Uygulama)

> **Amaç:** Rosso'da **yalnızca yapılacak işleri** izleyen tek çatı dosyası.
> Bir iş bitince maddesi buradan **SİLİNİR** — bitmiş kayıt `archive/planlar/`'a
> gider (Belge Yaşam Döngüsü, project rules §4.5). Bu dosya bir durum defteri değil;
> **açık işlerin listesidir.** "✅ uygulandı" satırı burada yaşamaz.
>
> **Aktif branch:** `feature/phase-5` (Railway/Vercel auto-deploy bağlı).
> **Son temizlik:** 2026-07-28 — **YT Music + Apple Music + playlist taşıma
> KALDIRILDI** (plan 07, Rosso saf Spotify); ilgili tüm P0/P1/manuel maddeler
> silindi. Ayrıca eklendi/bitti: KVKK "Verilerimi talep et" export (canlı),
> `account_purge` + ZIP-sonrası anında recap/taste tetikleme, genre log(0) fix
> (0142), auth onay→/login. Her "bitti" iddiası koda/canlıya karşı ölçüldü (§1.5).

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
      manuel testi** — uçtan uca hiç denenmedi (Rosso saf Spotify).
- [ ] UI'da **"Ocak'ta üretilecek" notu** görünmeli — Temmuz'da yıllık kural açan
      kullanıcı "kaydettim ama boş" sanmasın (Wrapped ritmi bilinçli).
- [ ] Kapsam yalnız **aylık + yıllık**; diğer 4 kural motorda bekler, UI'ya çıkmaz.

### Recap story-deck — kalan kartlar (mobil)
- [ ] Kalan kartlar mobilde (soundscape/discovery/matrix/placard) — web'de 10 kart
      canlı, mobil RecapStory bunları henüz taşımıyor.
      _(Cari-dönem erken recap guard'ı bu maddeden çıkarıldı — §1.5 ile ölçüldü,
      `is_period_completed` guard'ı `recap_runner.py`'de ZATEN var + test geçiyor,
      2026-07-25'te eklenmiş. Plan güncelliğini yitirmişti.)_

---

## 🟡 P1 — TASARIM/KARAR VERİLDİ, KOD BEKLİYOR

### FAZ MOBIL-V1 — Android APK (kalan)
İskelet + M0-M7 + M3 + M6 (okuma+GÖNDERME) canlı (`apps/mobile`, Expo SDK 54,
5 sekme, gerçek RPC). M6 mesaj gönderme 2026-07-27 gece oturumunda tamamlandı
(ChatScreen + SocialNavigator + send_message RPC, Metro bundle 953 modül).
- [ ] **M8 APK build** — Efendim EAS ile: `apps/mobile/APK-NASIL-ALINIR.md`
      (`eas login` + `eas build -p android --profile preview` → indirilebilir .apk).
      **Tek kalan mobil iş = bu (Efendim'in EAS hesabı gerekir).**

### FAZ UI-4 — Playlist sayfası hero (kalan)
Stil kararı verildi ("Sakin Dev" + "Sessiz Şerit" — başlık 72px, sayılar sessiz
şerit; yeni font/renk YOK).
- [ ] Hero: "Sakin Dev" + "Sessiz Şerit" uygulaması.
      _(`/migrate` → `/playlists` birleştirme 2026-07-27'de bitti: sayfa
      permanentRedirect'e çevrildi. Taşıma zaten MigratePanel ile /playlists
      içindeydi; /migrate terk edilmiş ikinci giriş noktasıydı — §1.5 ölçüldü.)_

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

- 🔴 **Katalog Dolgu Cron'unu Railway panelinden sil** — işini `isrc_backfill`
  devraldı; MCP `remove_service` çalışmıyor, panelden. (`apply_catalog_backfill`
  RPC'si ISRC cron'unda KALIYOR.)
- **Auth "leaked password protection"** — yalnız Supabase dashboard'dan açılır.
- ⏸ **SMTP → Resend** — Efendim "bekletecek" dedi (Gmail SMTP geçici iş görüyor).
  SMTP gelince KVKK export'u maile bağla + otomatik ZIP.
- **`account_purge` cron servisi Railway'e kur** — modül hazır (2026-07-28), 30
  gün dolan soft-delete hesapları siler. Env: SUPABASE_URL + SERVICE_ROLE_KEY.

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
