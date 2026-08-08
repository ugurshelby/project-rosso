# Rosso — Production Continuous Plan (2026-07-19 sadeleştirmesinden ÖNCEKİ tam hâli — arşiv)

> Bu dosya, `docs/plans/rosso-production-continuous-plan.md`'nin
> 2026-07-19'da yeniden yazılmadan önceki tam hâlidir — tüm tarihsel detay,
> canlı ölçüm sonuçları ve gerekçeler burada korunur. Güncel/aktif plan için
> ana dosyaya bakın.

## KUZEY YILDIZI — Ürün Felsefesi (2026-07-15)

Tam metin + yakınlık takibi: `docs/vision/urun-felsefesi-kuzey-yildizi.md` ·
Uygulamalı yaratıcı vizyon: `docs/vision/yaratici-vizyon-ui-copy.md`.
Kaynak: Efendim, arka plan rehberi + yaratıcı vizyon notları (2026-07-15).

**Teşhis:** Sorun özellik eksikliği değil — hikâyenin her yüzeye aynı güçle
yansımaması. **Amaç:** İnsanın müzik kimliğini en iyi anlatmak · istatistik
ilk katman, son durak değil. **Cümle:** *"Spotify sana ne dinlediğini
gösterir. Rosso ise bunu dinleyen insanı anlatır."* **Rakip:** İnsanın kendi
hafızası. **İmza:** Journey · **Taste:** Bugün nasılsın? / Nasıl biri oldun?
**Risk:** özellik çöplüğü — yeni özellik varsayılan hayır. **Öncelik:** UX ·
onboarding · motion · yazı dili · landing merakı · gerçek-analiz bekleme.

### FAZ KALİTE — Kimlik Anlatısı Yüzeyi (📝 PLAN — 2026-07-15)

- [ ] Landing: "Ben bunu görmek istiyorum" merakı — app'ten bağımsız dil/motion
- [ ] ZIP bekleme: tam ekran sinematik; mesajlar gerçek analiz adımlarına bağlı
- [ ] Journey bekleme: "arşiv çözümleniyor / analiz yaşanıyor"
- [ ] Veri→Anlam→Kimlik: Recap/Taste/Dashboard'da istatistik sonrası anlam cümlesi
- [ ] Ürün dili: jargon temizliği
- [ ] Anlatıcı tonu: müzik sesi
- [ ] Taste anlatısı: Şu An = ruh hali · Değişmeyenler = karakter
- [ ] Journey'nin imza olarak landing + nav/hiyerarşide görünürlüğü
- [ ] Yakınlık tablosu güncellemesi

## DEVAM EDEN & SIRADAKI FAZLAR

### FAZ TYPO — Tipografi sistemi yeniden yapılanması (✅ TAMAMLANDI — 2026-07-18)

Font seti: Geist (UI) · Geist Mono (teknik) · Bebas Neue (müzik analitik
display) · Barlow Semi Condensed (sosyal + Journey kalın sans) · Archivo
Black (Story/Recap + marketing display) · Bodoni Moda Italic (yalnız Journey
serif). Kaldırılanlar: Archivo (çok ağırlıklı), Hanken Grotesk (sıfır
kullanım), Fraunces.

### FAZ RECAP-ARSIV — Recap sayfası bilgi mimarisi (✅ TAMAMLANDI — 2026-07-18)

Arşiv toggle'ı kaldırıldı, yıl bölümlerine dönüştü (her yılın başında ayırıcı
başlık + tek Yıllık Recap kartı + altında aylık kartlar grid'de).

### FAZ GB-ACCENT — Green Butter 60:30:10 vurgu ayrışması (✅ TAMAMLANDI — 2026-07-18)

Kök neden: `--color-accent` = `--color-text-primary` = `#ffefb3` (vurgu kanalı
metin katmanına çökmüştü). `palette-v2` accent ailesi sıcak amber'e taşındı
(`#FFB020`), ölçülen kontrastlar: bg 6.6:1 ✓ · elevated 4.8:1 ✓ · accent-fg 8.2:1 ✓.

### FAZ TASTE-REVIZYON — Ana sayfa/Taste kapsamlı review + kritik REST bug (✅ TAMAMLANDI — 2026-07-17/18)

**KRİTİK bug (§1.65 ailesi):** 6 analitik fonksiyon Supabase REST'in 1000-satır
tavanına takılıp yalnız ilk 1000 `play_events` satırını görüyordu. Migration
`0106_analytics_aggregate_rpcs.sql`: 7 yeni SECURITY DEFINER RPC. Ayrıca:
karşılama mesajı saate göre dinamik, global scroll-to-top, Taste kimlik kartı
(VibeCardHero) redesign, tıklanabilir kimlik kelimeleri + anlam paneli, Genre
DNA deterministik HSL hash renk sistemi, LockedPreview blur+kilit sistemi v1.

### FAZ RECAP-DAKIKA — Ferzan dinleme süresi şikayeti araştırması (🔧 UYGULANIYOR — 2026-07-17)

Kayıtlı dakikalar DOĞRU çıktı — asıl kaynak Journey "Dinleme" hücresinin çalma
adedini birimsiz göstermesiydi (Wrapped alışkanlığıyla dakika sanılmış).
Journey hücresine birim eklendi (migration 0103). 2026'da ZIP+canlı-takip
çift sayımı (328 çapraz-kaynak çakışma, ~1.191 dk) migration 0104 ile
temizlendi, kalıcı koruma `_has_nearby_play`.
- [ ] `export_jobs.matched_events/skipped_events` hiç doldurulmuyor — henüz başlanmadı

### FAZ GENRE-HIZ — Genre zenginleştirme hızlandırma (🔧 UYGULANIYOR — 2026-07-16)

Deezer canlı sınama: limit 50 istek/5sn kayan pencere. `_paced_get` küresel
≥250ms geçit. `batch_limit` 40→200 + `time_budget_s` 240sn. Canlı doğrulama:
hit_count 510'da dondu (5+ saat sıfır 429), katalog %53,87→%77,36.

### FAZ GENRE-KALAN — Az-track sanatçı + normalize boşluğu (🔧 UYGULANIYOR — 2026-07-16)

17 eksik etiket eklendi + `id_only` profil (doğrulanmış id'de bypass) +
`small_artist_backfill` migration 0101. Canlı doğrulama: 4 turda pending
−302, %69 çözüm oranı.

### FAZ GECE-UI — Tıklanabilirlik + Loading + Blur + 4 Katman Renk/Tipografi (🌙 2026-07-16)

8 yüzey linklendi + `.entity-link` deseni · NavigationProgress + 10 eksik
loading.tsx · VibeCardHero blur sahnesi · 4 katman ayrışması (Instrument
Serif anlatı, marketing tek imza kelime, admin ops-teal + gerçek semantik
renkler) · design-system güncellemeleri.

### FAZ SOSYAL — Arka Plan Rehberi Notlarından Çıkan Planlar (📝 PLAN — 2026-07-13)

- [ ] Eşleşme motoru üç-kulvar sıralama — dedup netleşti (en yüksek tekil
  skor kazanır), hero+diğer skorlar gösterilir. Kalan: kulvar başına min. eşik.
- [ ] Sosyal filtreleme + zıt-kutup öneri — FAZ 1 canlı, zıt-kutup tanımı V1=D
  kapandı, FAZ 2/3 uygulama bekliyor.
- [ ] Görsel kalıcı altyapı — kalıcı+lazy depolama kararlaştı, storage
  sağlayıcı (Supabase Storage/Vercel Blob) açık.
- [ ] Admin panel ayrı servis/deploy — Railway'de bağımsız servis kararı verildi.
- [x] Taşıma kuyruğu UI, eşleşme canlı test senaryoları (🔴 gender/gender_pref
  TR/EN karışıklığı bulundu), duplicate index temizliği.
- Hatırlatma: 72 RLS politikasında `auth.uid()` initplan sarmalanmamış —
  sonradan yapıldı (migration 0112).

### FAZ STORY-DECK + VIBE KARTI — UI Ayakta, Backend Bekliyor (🚧 UI TAMAMLANDI — 2026-07-11)

Landmark Geometrik yön seçildi. Vibe Kartı: 10 sabit kürasyonlu isim seti,
1000×1000 kare format. UI implementasyonu tamamlandı (`/recap/[period_label]`
dinamik rota, StoryDeck orkestrasyon bileşeni, 5 kart).

**Kalan (backend):**
- [ ] `get_recap_by_label` RPC — şu an `get_latest_*` ile geçici karşılaştırma
- [ ] Eşleştirme kural tablosu (deterministik, LLM yok) — şu an hash placeholder
- [ ] Efendim gerçek sanat eserlerini (10 adet) temin edecek
- [ ] Vibe Kartı ataması nereye yazılır — kararlaştırılmadı
- [ ] Yıllık recap 14 kartlık genişletme — şu an 11 kart
- [ ] Gerçek oturumla görsel doğrulama yapılmadı

### FAZ IMG — Platform Image Sistemi (🚧 UYGULANIYOR — 2026-07-05)

Runtime proxy + lazy-load. Track/Album/Playlist/Artist proxy'leri canlı.
Kalan (opsiyonel): taste sayfası artist görselleri, dashboard "Son Dinlenenler".

### FAZ E — Manuel QA (🙋 MANUEL — kısmen tamamlandı)

Tamamlanan: Spotify+YT OAuth uçtan uca. Bekleyen: E.1 SMTP→Resend geçişi,
E.2 enrichment backfill doğrulama, E.5 Apple Music (ertelenmiş).

### FAZ UI-B/D — Recap & Bekleyen UI Görevleri

Detay: eski `ui-improvement-plan.md` (arşivlendi). UI-B: Recap toggle/kapak/RPC.
UI-D: Navbar/dashboard/profil fotoğrafı/Taşı sayfası. UI-E: Lighthouse final.

### FAZ RECAP — Recap & Musical Journey Modülü (🤖 AGENT ağırlıklı)

Detay: `docs/reference/recap-journey-backend-mimarisi.md`. 6 alt-faza bölündü (R1 veri →
R2 worker/persona → R3 RPC-bağlama → R4 story-deck → R5 export → R6 journey).

#### FAZ RECAP-R1 — Veri Altyapısı (✅ 2026-07-09)
Migration 0053 `recaps` tablosu + RLS. `build_recap` RPC. `get_latest_monthly/
yearly_recap` RPC'leri.

#### FAZ RECAP-R2 — Otomatik Üretim + Persona Motoru (✅ 2026-07-09)
Migration 0054: persona bloğu, genre→Türkçe etiket CASE. Worker `recap_runner.py`.
Railway aylık cron deploy edildi.

### FAZ PLAYLIST — Otomatik + Manuel Top Playlist (✅ 2026-07-09)
Migration 0055: `get_top_tracks_for_rule` RPC. Worker cron `auto_playlist`.
Manuel: `lib/playlists/generate.ts` + UI `ManualPlaylistCreator`.
- [ ] Efendim: Railway cron ekle
- [ ] Efendim: kendi hesabından manuel oluşturmayı test et

### FAZ G — Worker Sağlamlaştırma (✅ büyük ölçüde tamamlandı)
Export timeout fix, stale-job recovery, `insert_tracks_batch` ambiguity fix,
genre enrichment Deezer+Last.fm'e geçiş.

### FAZ EXPORT-V2 — Account Data + Technical Log Worker Genişletmesi (🤖 AGENT)
Detay: `docs/reference/export-zip-sistemi.md`. Parser'lar gerçek formata çekildi
(2026-06-30, 166 test). Kalan: `export_type` migration, tablolar, UI kilidi.

### FAZ P1/P2/P3 — Spotify Playlist Sync / Real-Time / YT Music Dinleme Geçmişi
Detay: `docs/design/playlist-tasi-feature.md`.

### FAZ P3.5 — YT Music OAuth: Device-Code Akışına Geçiş (✅ 2026-07-04)
Web redirect flow `ytmusicapi` ile uyumsuzdu (kütüphane TV/Limited-Input
client gerektiriyor). Device-code akışına geçildi, bağlantı çalışıyor.
Playlist oluşturma hâlâ başarısız — `ytmusicapi`'nin resmi olmayan iç API'si
Google tarafından artık kabul edilmiyor, kütüphane seviyesinde kırık (bizim
kodda düzeltilecek bir şey yok).

### FAZ P6 — Taste Modeli (✅ ÇEKİRDEK CANLIDA — 2026-07-07)

P6.0-P6.8 + P6.11 uygulandı. Migration 0032-0039. `/taste` sayfasında iki
şerit + katmanlı kimlik rozetleri canlı.
- [~] P6.5 — Identity kelimeleri: E1/E2/E3 canlı, E4/E5/E6 Efendim'in zevk
  kararını bekliyor.
- [ ] P6.9 — kademeli açılım UI (Efendim görsel onayı bekliyor)
- [ ] P6.10 — L3 seviye atlama UI (L3 verisi bekliyor)

### FAZ YT-2 — Taşıma kuyruğu + plan limitleri (🤖 AGENT — SIRADA)

Pro: 65 şarkı/gün · Free: 30 şarkı/gün. Uğur + Ferzan kalıcı en yüksek plan.
İki tavan: plan limiti (kullanıcıya görünür) + uygulama havuzu (YouTube kotası,
paylaşılan).

**Kota muhasebesi (ölçüldü, 2026-07-12):** `search.list` 100 birim (kotanın
%99'u), 1 şarkı taşıma = 150 birim → 66 şarkı/gün. `tracks.yt_video_id`
sütunu VAR ama hiç yazılmıyor — eşleşme önbelleği kurulunca 150→50 birime
düşer, ~200 şarkı/gün'e (3 kat) çıkar. ISRC dolgusu beklemeye gerek yok
(önbelleğin anahtarı `tracks.id`, ISRC değil).

- [ ] `user_plans` tablosu, `migration_queue` tablosu
- [ ] Kota sayacı (kullanıcı + havuz)
- [ ] `engine.ts`'teki `total>50→reddet` kapısı kaldırılıp kuyruğa alınacak
- [ ] Railway cron (Efendim onayı gerekli)
- [ ] UI: taşıma öncesi tahmini süre, bekleyen iş kartı, sıra değiştirme
- [ ] 2. arama varyantının gerçek kazancını ölç

### FAZ UI-4 — Playlist sayfası hero + araç kartları (🎨 TASARIM — 2026-07-12)

"Seç ve taşı" üstten kalkıp Araçlar bölümüne kart olacak. Hero büyüyecek
(sayılar desktop'ta başlığın sağında, mobilde altında). Arama çubuğu + grid
düğmeleri + ilk playlist sırası KONUM VE BOYUT OLARAK AYNI KALACAK.

Stil kararı: "Sakin Dev" + "Sessiz Şerit" — başlık 30px→72px (desktop)/40px
(mobil). Yeni font/renk YOK, `--text-6xl` (72px) yeni global token gerekiyor.

## BUGÜNÜN GÖREVLERİ (2026-07-14, güncel durum)

1. Recap + Journey büyük revizyon ✅ (9:16 export hariç)
2. Kalıcı görsel altyapı ✅ lazy cache (0084)
3. Zıt-kutup + filtre + social test — tanım ✅ V1=D, FAZ 2 kod bekliyor
4. Admin panel ayrı servis — hâlâ açık
5. Mobil uygulama — Plan Mode, sıfır teknik karar

## EFENDİM'İN NOTLARINDAN ÇIKAN FAZLAR (2026-07-12)

Kaynak: `docs/ROSSO-ARKA-PLAN-REHBERI.md`.

### FAZ EŞLEŞME-V2 — Üç kulvar + filtreler + öneri motoru (🧠 BÜYÜK)

Kulvarlar ayrı sıralanır, ORTALAMA ALINMAZ — her tip kendi içinde sıralanır.
Filtreler: yaş/şehir/cinsiyet/ilgi alanı + ters-ilgi. Öneri motoru (eşleşmeden
AYRI): zıt kutuplar + takip ağı, ilgi alanı filtresi burada YOK.

### FAZ ADMIN-V2 — Kontrol kulesi (NOT 5)
Rosso çökse bile admin paneli çalışır olmalı. Dayanıklılık + ölçeklenebilir
görünürlük.

### FAZ GÜVENLİK-FABLE5 (NOT 3+4)
Reverse engineering + kırılganlık testi — backend + dış servisler bitince.

## TEKNİK BORÇ

| Madde | Tetik |
|---|---|
| Spotify Extended Access başvurusu | İlk 10 gerçek kullanıcı |
| TimescaleDB geçişi | `play_events` 10M+ satır |
| CI/CD migration otomasyonu | GitHub Actions billing çözülünce |
| Railway çoklu replica | Concurrent kullanıcı yükü |
| AcoustID entegrasyonu | Entity resolution son çare |
