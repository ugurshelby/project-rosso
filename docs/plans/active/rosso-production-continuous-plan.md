# Rosso — Production Continuous Plan

> **Amaç:** Rosso'nun uzun vadeli iş akışını izleyen ana plan. Tamamlananlar kısa özetle korunur;
> devam eden ve sıradaki fazlar yüksek seviyede tanımlanır. Küçük uygulama detayları bu plana
> yazılmaz — ilgili alt-plan veya dökümana referans verilir.
>
> **Aktif branch:** `feature/phase-5` (Railway auto-deploy bağlı)
>
> **Son güncelleme:** 2026-07-15 — üst kısımdaki "TAMAMLANMIŞ FAZLAR" tablosu
> Oturum 32'den beri elle güncellenmiyor (aşağıdaki tarihli bölümler daha güncel
> otorite); bu tarih FAZ GÖRSEL çelişkisinin düzeltildiği son gözden geçirme.
> Aynı gün: ürün felsefesi kuzey yıldızı eklendi (`docs/vision/philosophy/rosso-philosophy.md`).

---

## KUZEY YILDIZI — Ürün Felsefesi (2026-07-15)

> Tam metin + yakınlık takibi: [`docs/vision/philosophy/rosso-philosophy.md`](../../vision/philosophy/rosso-philosophy.md)
> Uygulamalı yaratıcı vizyon: [`docs/vision/philosophy/rosso-creative-vision.md`](../../vision/philosophy/rosso-creative-vision.md)
> Kaynak: Efendim, arka plan rehberi + yaratıcı vizyon notları (2026-07-15).

**Teşhis:** Sorun özellik eksikliği değil — hikâyenin her yüzeye aynı güçle yansımaması.
**Amaç:** İnsanın müzik kimliğini en iyi anlatmak · istatistik ilk katman, son durak değil.
**Cümle:** *"Spotify sana ne dinlediğini gösterir. Rosso ise bunu dinleyen insanı anlatır."*
**Rakip:** İnsanın kendi hafızası · *"Müziğin hafızası senden daha güçlü olabilir."*
**İmza:** Journey · **Taste:** Bugün nasılsın? / Nasıl biri oldun?
**Risk:** özellik çöplüğü — yeni özellik varsayılan hayır.
**Öncelik:** UX · onboarding · motion · yazı dili · landing merakı · gerçek-analiz bekleme.

### FAZ KALİTE — Kimlik Anlatısı Yüzeyi (📝 PLAN — 2026-07-15)

Mevcut yol haritasındaki teknik/sosyal işler durmaz; **yeni özellik önerisi**
gelince önce felsefe süzgecinden geçer. Asıl açık alan kalite katmanı
(`rosso-creative-vision.md`):

- [ ] **Landing:** "Ben bunu görmek istiyorum" merakı — app'ten bağımsız dil/motion;
      feature listesi merakın *sonrasında*; taşıma-CTA hiyerarşisini yeniden düşün
- [ ] **ZIP bekleme:** tam ekran sinematik; mesajlar gerçek analiz adımlarına bağlı
      (sahte loading yok)
- [ ] **Journey bekleme:** "arşiv çözümleniyor / analiz yaşanıyor" — anında rapor değil
- [ ] **Veri→Anlam→Kimlik:** Recap/Taste/Dashboard'da istatistik sonrası anlam cümlesi
- [ ] **Ürün dili:** jargon temizliği (identity/analysis/insight… gizle; hikâye/dönem/iz…)
- [ ] **Anlatıcı tonu:** müzik sesi ("Seni 2019'da fark ettim…") — şablonlara yansıt
- [ ] **Taste anlatısı:** Şu An = ruh hali · Değişmeyenler = karakter (yapı korunur)
- [ ] Journey'nin imza olarak landing + nav/hiyerarşide görünürlüğü
- [ ] Yakınlık tablosu güncellemesi — büyük kalite sprinti sonrası (`rosso-philosophy.md` §10)

---

## DEVAM EDEN & SIRADAKI FAZLAR

### FAZ RECAP-DAKIKA — Ferzan dinleme süresi şikayeti araştırması (🔧 UYGULANIYOR — 2026-07-17)

Efendim: "dinleme saatini yanlış hesaplamış son 2 sene, 50-44k iken son iki sene
19-20k almış" (Ferzan'ın Wrapped hafızasıyla karşılaştırması). Fable 5 ile
7 yılın tamamı ham `play_events`'ten yeniden hesaplanıp `recaps.payload.total_minutes`
ile birebir doğrulandı — **kayıtlı dakikalar doğru** (2024: 63.891 dk kayıtlı,
Wrapped'ın Ocak-Kasım+30sn penceresiyle 55.837 dk, Ferzan'ın hatırladığı ~50k'ya
yakın; 2025 aynı desen). Asıl kaynak: Journey "Dinleme" hücresi (`journey-view.tsx`
`cellVolume`) **çalma adedini** (`play_count`, Ferzan'da 2025 = tam 19.925) birimsiz
büyük punto ile gösteriyor — Wrapped alışkanlığıyla dakika sanılmış.

Yol üstünde 2 gerçek kusur bulundu:
- [x] Journey "Dinleme" hücresine birim eklendi + gerçek dakika/saat gösteriliyor
      (migration `0103_journey_years_total_minutes.sql` — `get_journey_years`
      RPC'sine `total_minutes` kolonu + `journey-view.tsx`/`.module.css` güncellendi.
      "19.925 çalma · 783 saat · X şarkı · Y sanatçı")
- [x] 2026'da ZIP+canlı-takip (api_realtime) çift sayımı: 328 çapraz-kaynak ±5sn
      çakışma tespit edildi (yalnız Ferzan, ~1.191 dk / ~%4 fazla) — Efendim onayıyla
      migration `0104_cleanup_zip_live_dup_2026.sql` ile temizlendi (doğrulandı:
      2026 dakika 30.053→28.861, çalma 12.356→12.028, ölçümle birebir). Kalıcı koruma:
      `recently_played_runner._has_nearby_play` — yazmadan önce ±5sn içinde aynı
      track için satır var mı kontrol eder, varsa atlar. 2 yeni test (494/494 worker ✓).
- [ ] `export_jobs.matched_events/skipped_events` hiç doldurulmuyor —
      `export_runner`'daki eleme sayılarını job kaydına yaz (ileride "ZIP'te ne
      vardı?" sorusuna kanıt) — henüz başlanmadı

### FAZ GENRE-HIZ — Genre zenginleştirme hızlandırma (🔧 UYGULANIYOR — 2026-07-16)

Kök neden ölçüldü: cron turu ~10 sn sürüyor, 300 sn'lik pencerenin %3'ü kullanılıyor;
8'li eşzamanlı darbe her turda Deezer 429'u tetikliyor (hit_count 505). Railway cron
minimumu 5 dk (doküman + canlı ölçüm) — sıklık artırılamaz, tur başına iş artırılır.

- [x] Deezer canlı sınama (170 istek): **limit 50 istek/5 sn KAYAN pencere** —
      51. istek 429, ~2 sn'de açılıyor. Koddaki "50 req/sn, 429 nadir" notu yanlıştı.
      Yan bulgu: kota HTTP 200 + gövde `{error.code:4}` olarak DA dönüyor;
      `_deezer_search` bunu yakalamıyordu → kota fırtınasında haksız KALICI
      lookup_failed. Düzeltildi (`_raise_if_quota`).
- [x] `_paced_get`: TÜM Deezer çağrıları tek geçitten, küresel ≥250ms
      (doğrulandı: 8 thread altında 4,2 istek/sn, min aralık 250ms)
- [x] `batch_limit` 40 → 200 + `time_budget_s` 240 sn (bütçe dolunca kalana
      dokunulmaz — lookup_failed YAZILMAZ, sonraki tur devralır)
- [x] Canlı doğrulama: hit_count 510'da dondu (5+ saat sıfır 429), kuyruk 16:21
      UTC'de boşaldı (~3 saat), katalog %53,87 → %77,36 ✅

### FAZ GENRE-KALAN — Az-track sanatçı + normalize boşluğu (🔧 UYGULANIYOR — 2026-07-16)

Kuyruk boşaldıktan sonra kalan: 6.502 track (%22,64) genresız — 5.763'ü
`artist_too_small` beklemesi (3.627 sanatçı), 739 kalıcı başarısız. Ölçülen iki
kök neden: (1) `normalize_genres` Deezer'ın kendi Türkçe etiketlerini ("Dans")
tanımıyor → track verisi bulunup boşa düşüyor; (2) az-track koruması, track-çapasından
DOĞRULANMIŞ artist.id gelse bile profili engelliyor — hâlbuki id'li yol isim
araması yapmaz, korumanın savunduğu risk (isim çakışması) o yolda yok.

- [x] Katman 1: 17 eksik etiket eklendi (`dance` kanoniği, `dünya müziği` çatısı) + sözleşme testi
- [x] Katman 2: `id_only` profil — doğrulanmış id'de bypass, Last.fm/MB isim aramaları küçük sanatçıda kapalı kalır
- [x] Katman 3: `small_artist_backfill` + migration 0101 (RPC iki reason temizler + kısmi indeks) — commit `5f3f9b3`
- [x] Canlı doğrulama (20:17 UTC): 4 turda pending −302, %69 çözüm oranı, hit_count 510 SABİT (sıfır 429); projeksiyon ≈5 saat, ~3.800+ track

### FAZ GECE-UI — Tıklanabilirlik + Loading + Blur + 4 Katman Renk/Tipografi (🌙 2026-07-16 gece, Efendim onayıyla otonom)

Efendim'in gece görevi (uyumadan önce verilen tam yetki): her mikro görev sonrası
commit+push, sonda log. Tarayıcı/canlı test YOK (gece kuralı) — build/test/lint doğrulama.

- [x] G1: 8 yüzey linklendi (dashboard son-dinlenenler, taste×3, public-profile×2,
      TopArtistCard, LastPlayedCard) + `.entity-link` deseni — commit `486e677`
- [x] G2: `NavigationProgress` (tıklama anında amber çizgi, dürüst ilerleme) +
      10 eksik `loading.tsx` — commit `8a5f099`
- [x] G3: VibeCardHero tam-genişlik blur sahnesi + profil galerisi dots scrim —
      commit `0661675`
- [x] G4: 4 katman ayrışması — Instrument Serif anlatı sesi (journey title/ritüel +
      recap H1), marketing tek imza kelime (`.leadEmphasis`), admin ops-teal +
      soğuk charcoal + GERÇEK semantik renkler (eski tema tümü gri — ayırt edilemiyordu)
- [x] G5: `rosso-design-system.md` — §1.5 Dört UI Katmanı, §6.3d entity-link,
      §8.1b gezinme tepkisi, §8.1c progressive blur, Instrument Serif satırı,
      design.md/ kopya notu + iki-katmanlı token ilkesi

### FAZ SOSYAL — Arka Plan Rehberi Notlarından Çıkan Planlar (📝 PLAN — 2026-07-13, kararlar netleşti)

Efendim `docs/ROSSO-ARKA-PLAN-REHBERI.md`'ye 8 not düştü (2026-07-12). Gece otonom
oturumda 4 teknik plan hazırlandı, 2026-07-13 sabahı Efendim'le karar turu yapıldı —
çoğu açık soru kapandı, uygulama onayı bekleniyor (kod henüz yazılmadı):

- [ ] **Eşleşme motoru üç-kulvar sıralama** — bkz. `docs/plans/done/eslesme-motoru-uc-kulvar-plani.md`.
      Şu An/Değişmeyenler/Nadir-Ortak kulvarları ayrı sıralanıp birleşik havuzdan top-5
      seçilecek. **Dedup netleşti:** en yüksek tekil skor kazanır, eşitlikte diğer
      kulvara bakılır. **Hero+diğer skorlar netleşti:** üç kulvarın skoru da gösterilir,
      baskın olan hero/vurgulu olur (örn. "Şu An %96, Değişmeyenler %78, Nadir %54").
      Kalan tek açık soru: kulvar başına minimum eşik.
- [ ] **Sosyal filtreleme + zıt-kutup öneri** — bkz. `docs/plans/active/sosyal-filtreleme-ve-oneri-plani.md`
      + `karar-7-zit-kutup-oneri-motoru.md`.
      FAZ 1 filtreler ✅ canlı. **Zıt-kutup tanımı ✅ (2026-07-14): V1 = D**
      (genre contrast ana skor, davranış eşik; C ele; B = V2). Fallback &lt; 3 sosyal
      aday · dedup · UI "Keşif önerisi" · swipe reuse · boşta empty-state.
      **Sırada:** FAZ 2 uygulama + FAZ 3 sosyal çevre.
- [ ] **Görsel kalıcı altyapı** — bkz. `docs/decisions/gorsel-kalici-altyapi-oneri.md`.
      **Karar netleşti (önceki "kısa-TTL cache" önerisi yerine):** kalıcı depolama,
      ama "lazy" — görsel yalnızca kullanıcı tarafından görüntülendiğinde arka planda
      kaydedilir (toplu backfill değil). track/artist/playlist üçü de kapsıyor.
      ToS riski hâlâ not düşülü, storage sağlayıcı (Supabase Storage/Vercel Blob) kararı açık.
- [ ] **Admin panel ayrı servis/deploy (Railway)** — Vercel yerine Railway'de bağımsız servis olarak
      karar verildi (2026-07-16), plan güncellendi: `docs/plans/active/admin-panel-ayri-servis-plani.md`
      (YENİ, 2026-07-13 sabah). Efendim: "aynı DB/backend olsa da UI ile aynı yerde
      olması güvenli değil" — ayrı Vercel deploy'u öneriliyor (Yaklaşım B: tek repo,
      `apps/admin` alt-klasörü). Kapsamlı bir refactor, playlist taşıma + Apple Music
      işleri bitince ele alınacak (Efendim onayına bağlı).
- [x] Taşıma kuyruğu UI ("bu nedir?" sorusu) — cevaplandı, rehber dosyasına eklendi;
      zaten yapılmıştı (`migration-queue-panel.tsx`, FAZ YT-2).
- [x] Eşleşme canlı test senaryoları — bkz. `test-fixtures/ESLESME-TEST-SENARYOLARI.md`.
      6 somut senaryo (gerçek test kullanıcı adlarıyla) + 🔴 yeni bulunan bug: test
      profillerinde `gender`/`gender_pref` karışık dilde (TR/EN) kayıtlı, iki grup
      eşleşme motorunda birbirini hiç göremiyor — düzeltme kararı Efendim'de.
- [x] Duplicate index temizliği — `tracks.tracks_isrc_idx` silindi (migration 0078,
      canlıya uygulandı), `idx_tracks_isrc` ile birebir aynıydı.
- Ertelenen notlar (Efendim zaten "sonra" dedi, plana eklenmedi): Fable 5 güvenlik
  denetimi (backend bitince), Fable 5 rate-limit dayanıklılık testi.
- **Hatırlatma (Efendim'in isteğiyle, işler bitince tekrar gündeme getirilecek):**
  Supabase performance advisor'da 72 RLS politikasında `auth.uid()` initplan
  sarmalanmamış (44 tablo, `(select auth.uid())` ile düzeltilir — büyük performans
  kazancı, düşük risk). Playlist taşıma + Apple Music işleri bitince "belki işler
  bitince ekstra çıkar, birlikte yaparız" diyerek not düşüldü.

### FAZ STORY-DECK + VIBE KARTI — UI Ayakta, Backend Bekliyor (🚧 UI TAMAMLANDI — 2026-07-11)

Spotify Wrapped 2025 template incelemesi (Figma) sonrası Rosso'ya özgü story-deck dili
+ yeni bir "Vibe Kartı" badge katmanı canlı mockup (Artifact) üzerinden 3 turda
kararlaştırıldı. Henüz kod yok — sıradaki oturumda implementasyona geçilecek.

**Kararlaşan tasarım yönü:**
- Story-deck kartları: **Landmark Geometrik** yön (3 alternatiften seçildi — Hi-Fi Minimal,
  Bento Canvas elendi). Her tür kendi soyut SVG geometrisi + `docs/design/tokens/colour-palettes.md`
  genre→palette gradyanını taşıyor. Kart 03/06 (Top Şarkı+Sanatçı) komple redesign edildi:
  büyük hero (cover+şarkı) + compact top-3 sanatçı listesi, gerçek cover art/avatar
  kullanım noktaları işaretli (bkz. FAZ IMG proxy altyapısı — `/api/images/*` yeniden kullanılabilir).
- **Vibe Kartı (yeni katman):** Spotify "Club Badge" fikrinden ilham, 10 sabit kürasyonlu
  isim seti (Efendim'in kürasyonu): Gece Melankolisti, Synthwave Romantiği, Alacakaranlık
  Avcısı, Neon Yolcusu, Analog Koleksiyoncusu, Sessiz Minimalist, Ateş Ruhlu, Anı
  Koleksiyoncusu, Fırtına Taşıyan, Işık Arayıcısı (TR+EN karşılıkları var). 1000×1000
  kare format, sinematik/grain sanat sahnesi (insan figürü YOK — Efendim kararı, "saçma"
  bulundu). Gece Melankolisti + Synthwave Romantiği referans kalite.
- Kullanım noktaları: Recap kapanış kartı (dönemsel) + Taste sayfası hero (kalıcı kimlik) —
  ayrı bir "Vibe Kartları" galeri sayfası YAPILMAYACAK (Efendim kararı, kapsam dışı).

**UI implementasyonu tamamlandı (aynı oturum, 2026-07-11):**
- [x] `/recap/[period_label]` dinamik rota + `StoryDeck` orkestrasyon bileşeni (story bar,
      spring `{stiffness:380, damping:34}`, tap-zone + ok navigasyonu, `prefers-reduced-motion`)
- [x] 5 story-deck kartı (Kapak/Hacim/Top Şarkı+Sanatçı-redesign/Tür Kimliği/Kapanış) —
      gerçek `RecapPayload` alanlarıyla besleniyor (build_recap RPC, migration 0053/0054)
- [x] Top Şarkı+Sanatçı kartı gerçek `<CoverArt>` kullanıyor (FAZ IMG proxy) — placeholder değil
- [x] Genre→geometri+gradyan sistemi (`lib/story-deck/genre-geometry.ts`)
- [x] Vibe Kartı: 10'lu veri seti + placeholder SVG sanatı (`lib/vibe-cards/`, `components/vibe-cards/`)
- [x] Taste sayfası hero'suna `VibeCardHero` eklendi (kalıcı kimlik gösterimi)
- [x] type-check ✓, lint ✓ (yeni dosyalarda 0 uyarı), build ✓ — detay `logs/2026-07-11.md`

**Kalan (backend — Efendim bağlayacak):**
- [ ] `get_recap_by_label(p_user_id, p_period_label)` RPC — şu an yalnız `get_latest_*` var,
      `lib/recap/read.ts` `getRecapByLabel()` geçici olarak en son recap'lerle karşılaştırıyor,
      arşivdeki eski dönemler 404 veriyor
- [ ] Eşleştirme kural tablosu: hangi sinyal kombinasyonu hangi Vibe Kartı'nı tetikler —
      deterministik (LLM yok). Şu an `pickVibeCardId(seed)` hash-tabanlı placeholder
      (migration 0054 persona motoru yanına ek katman olması öneriliyor)
- [ ] Efendim gerçek sanat eserlerini (10 adet) temin edecek — `vibe-card-art.tsx`'teki
      placeholder SVG'lerin yerini alacak
- [ ] Migration: Vibe Kartı ataması `recaps.payload` veya `user_taste_profile` altına mı
      yazılır — henüz kararlaştırılmadı
- [ ] Yıllık recap 14 kartlık genişletme (§3.1) — şu an yalnız ortak 5+kapanış kart iskeleti var
- [ ] Gerçek oturumla görsel doğrulama yapılmadı (auth gerektiriyor) — Efendim kontrol etmeli

---

### FAZ IMG — Platform Image Sistemi (🚧 UYGULANIYOR — Oturum 2026-07-05, Fable 5)
Yaklaşım (ToS-uyumlu, doğrulandı): **runtime proxy + lazy-load**. Görsel URL'leri
DB'ye KAYDEDİLMEZ (Spotify URL 24s'te bozulur + ToS). İhtiyaç anında `/api/images/*`
proxy'si Spotify'dan çeker, kısa cache header'ı verir. Client `<img>` (Next Image
değil — URL kaydedilmediğinden). CSP `img-src https:` zaten izinli. Batch endpoint
Dev Mode'da 403 → tekil `/tracks/{id}` + IntersectionObserver ile ekrandakiler çekilir.
- [x] Ufak test: `/api/images/track/[id]` → gerçek albüm kapağı, tarayıcıda yüklendi ✅
- [x] Track/Album: proxy + `<CoverArt>` lazy bileşeni, track-table'a takıldı. Rosso Test 6/6 ✅
- [x] Playlist: `/api/images/playlist/[id]`, grid + detay hero. 103 kapak doldu ✅
- [x] Artist: `/api/images/artist?name=` — isim→track.spotify_id→/tracks→artist.id→/artists
      köprüsü (kota-güvenli, /search YOK; spotify_artist_ids DB'de boş olduğundan track köprüsü).
      TopList (dashboard "En Çok Dinlenen") şarkı+sanatçı görselleri ✅
- Kalan (opsiyonel): taste sayfası artist görselleri, dashboard "Son Dinlenenler" (recently-played,
  track_id taşımıyor — ayrı ele alınmalı).

---

### FAZ E — Manuel QA (🙋 MANUEL — kısmen tamamlandı)

Tamamlanan: Spotify+YT OAuth uçtan uca (E.0). Bekleyen:

- **E.1:** SMTP mail yapılandırması — Supabase şu an Gmail geçici SMTP kullanıyor; Resend ile değiştirilecek (bkz. memory: SMTP Migration)
- **E.2:** Enrichment backfill sonucu doğrulama — `tracks WHERE isrc IS NULL` sayısı sıfıra inince tamamlandı
- **E.5:** Apple Music / MusicKit — ertelenmiş (Apple Developer Program gerekli)

Alt-plan yok; kısa görevler — burada takip edilir.

---

### FAZ UI-B/D — Recap & Bekleyen UI Görevleri (🤖 AGENT) not: henüz recap ve musical journey oluşturmak için tam hazır değiliz ui ve tasarım kısmı için manuel bir araştırma ve referans toplama işlemi yapılacak. 

Detay: `docs/plans/active/ui-improvement-plan.md`

- UI-B: Recap şarkı/sanatçı toggle, kapak görseli, top albüm RPC
- UI-D: Navbar güncellemesi, dashboard istatistikler, profil fotoğrafı, ~~playlist sayfası~~ ✅ (Faz 1–4, 2026-07-03), Taşı sayfası
- UI-E: Lighthouse final (production build) + prefers-reduced-motion son doğrulama

**Önkoşul:** Yok (UI-D için platform bağlantısı yok, doğrudan başlanabilir).

---

### FAZ RECAP — Recap & Musical Journey Modülü (🤖 AGENT ağırlıklı) henüz recap ve musical journey oluşturmak için tam hazır değiliz ui ve tasarım kısmı için manuel bir araştırma ve referans toplama işlemi yapılacak. 

Detay: `docs/reference/rosso-recap-module.md`

Mimari kararlar ve açık tercih noktaları o dokümanda. Musical Journey anlatı sistemi kodlandı (Oturum 23); render/UI entegrasyonu bekliyor.

**Önkoşul:** FAZ P6 (Taste modeli) + `tracks.genres` dolu.

#### FAZ RECAP-R1 — Veri Altyapısı (🤖 AGENT — 2026-07-09, UYGULANIYOR)

> Karar (2026-07-09): Modül 6 alt-faza bölündü (R1 veri → R2 worker/persona → R3 RPC-bağlama →
> R4 story-deck → R5 export → R6 journey). R1 ilk. **Envanter bulgusu:** `user_export_signals`
> tablosu + `account_data_parser.py` ZIP parser ZATEN canlıda (0005) — spec'in `user_identity_signals`
> önerisi eskimiş; mevcut kullanılır. `liked_songs_events` (1.698) + `play_events` (124K) dolu.
> Asıl eksik yalnız `recaps` tablosu. Hesaplama Postgres RPC'de (taste_runner deseni), worker tetikler.

- [ ] Migration 0053: `recaps` tablosu (spec §9) + RLS (`auth.uid()=user_id` SELECT, service_role yazma)
- [ ] RPC `build_recap(p_user_id, p_period_type, p_period_start, p_period_end, p_period_label)` — `play_events`+`tracks`'ten payload v1 (toplam dk, top5 şarkı/sanatçı, tür dağılımı, saatlik) → upsert. SECURITY DEFINER. Persona/anlatı R2'ye.
- [ ] RPC `get_latest_monthly_recap` / `get_latest_yearly_recap` / `list_recaps` / `get_user_export_signals` (IDOR guard)
- [ ] Worker: `account_data_parser`'a `AddedToPlaylist`/`Playlist1` → `playlist_track_events` (added_at) yazımı + pytest (şu an 0 kayıt)
- [ ] `src/types/database.ts` yeniden üret; `recap/page.tsx` + dashboard Your Recaps → RPC bağla
- [ ] KURULMAYAN (YAGNI): `user_identity_signals` (=mevcut `user_export_signals`), `user_library_gap` (RPC ile türetilir)

#### FAZ RECAP-R2 — Otomatik Üretim + Persona Motoru (🤖 AGENT — 2026-07-09, UYGULANIYOR)

> Karar (2026-07-09): tetikleme = aylık cron + geriye dönük backfill; persona = `build_recap`
> içine gömülü deterministik (LLM yok, spec §4). Taste profili (entropy/is_night_owl/peak_hour/
> exploration_rate/mainstream_ness/identity_words) canlıda dolu → persona besleneBİLİR.

- [x] Migration 0054: `build_recap`'e persona bloğu (`payload.persona`); genre→Türkçe etiket CASE (§10.5); İlke 1; eşikler canlı dağılıma kalibre (entropy Shannon!)
- [x] Worker `recap_runner.py` → `run_recap_refresh`: live (bu ay+bu yıl) + frozen backfill (idempotent); 12 pytest
- [x] Worker cron entry `app.cron.recap_refresh` + `run_log`
- [x] `lib/recap/read.ts` persona alanı; doğrulama (type-check 0, build OK, worker 427 pass)
- [x] Railway aylık cron `recap_refresh` deploy edildi (`0 3 1 * *`) — ilk üretim 1 Ağustos (2026-07-09)

### FAZ PLAYLIST — Otomatik + Manuel Top Playlist (🤖 AGENT — 2026-07-09, UYGULANIYOR)

> **Envanter (2026-07-09):** Otomatik playlist sistemi HİÇ ÇALIŞMAMIŞ — 3 kopuk halka:
> (1) `get_top_tracks_for_rule` RPC hiç yazılmamış (rules.py onu çağırıyor), (2) cron
> tetikleyici yok (pgmq kaldırılınca koptu), (3) yıllık/isim/manuel eksik. Motor kodu
> (rules.py, auto_playlist_generator.py Python yazıcıları) + UI + `auto_playlist_rules`
> tablosu VAR. Next.js `migration/engine.ts` de platform playlist yazabiliyor (manuel için).
>
> Kararlar (2026-07-09): opt-in (`enabled`); aylık+yıllık hazır ayar; isim aylık
> "Mayıs - 2026" / yıllık "2025" (Top-N isimde YOK); dil şimdilik TR; manuel = tarih
> aralığı + şarkı sayısı + platform, çok dinlenenden aza. Recap'ten AYRI cron.

- [x] Migration 0055: `get_top_tracks_for_rule` RPC (tracks JOIN, play_count DESC, IDOR guard) + `name_format` default '{month} - {year}'
- [x] Worker: cron entry `app.cron.auto_playlist` → `run_auto_playlist_job`; `top_year` (Ocak'ta önceki yıl); isim "Mayıs - 2026"/"2025"
- [x] Manuel: `lib/playlists/generate.ts` (aralık+sayı+platform, engine.ts yazıcıları export) + `POST /api/playlists/generate`
- [x] UI: `/playlists` `ManualPlaylistCreator` (hazır aralık + serbest tarih + sayı + platform + canlı isim önizleme)
- [x] Doğrulama: type-check 0, build OK, worker 428 pass, canlı RPC doğru sıralı
- [ ] **Efendim:** Railway cron ekle (`python -m app.cron.auto_playlist`, `0 4 1 * *`)
- [ ] **Efendim:** kendi hesabınla playlist sayfasından manuel oluşturmayı test et (gerçek OAuth yazma)

---

### FAZ G (devam) — Worker Sağlamlaştırma (✅ büyük ölçüde tamamlandı)

- [x] Export timeout fix (Spotify lookup kaldırıldı)
- [x] Stale-job recovery (15 dk `processing` → `queued`)
- [x] `insert_tracks_batch` 42702 ambiguity fix (migration 0016)
- [x] Genre enrichment Deezer+Last.fm'e geçiş (Spotify terk edildi)
- [x] `export-system.md` güncellendi (bu oturumda)
- **Bekleyen:** Genre enrichment tamamlanma doğrulaması — `tracks.genres IS NOT NULL` sayısı 11.227'ye ulaşınca `genre_pending` otomatik temizlenir.

**Önkoşul:** Yok — devam ediyor.

---

### FAZ EXPORT-V2 — Account Data + Technical Log Worker Genişletmesi (🤖 AGENT)

Detay: `docs/reference/export-system.md` → "Genişletilmiş Export Mimarisi" bölümü
Veri analizi: `docs/reference/spotify-data-spec.md`
Özellik kilitleri: `docs/reference/data-feature-relations-spec.md`

**Kapsam:**

- `export_jobs` tablosuna `export_type` alanı eklenir (migration)
- `process_export.py`'a `detect_zip_type()` fonksiyonu eklenir
- 3 ayrı parser branch: `process_streaming_export()` (mevcut), `process_account_data()` (yeni), `process_technical_log()` (yeni)
- Yeni DB tabloları (migration): `liked_songs_events`, `playlist_track_events`, `car_sessions`, `user_export_signals`
- Hard-discard güvenlik kapısı (whitelist dışı dosyalar atlanır, kimlik dosyaları parse edilmeden silinir)
- UI: Settings sayfasına 3 ZIP tipi açıklaması + özellik kilidi bildirimleri

**Öncelik sırası (agent'a direktif verilirken):**
1. `detect_zip_type()` + `export_type` migrasyonu
2. `liked_songs_events` tablosu + `AddedToCollection`/`RemovedFromCollection` parser
3. `user_export_signals` tablosu + `Wrapped2025`, `YourSoundCapsule`, `Inferences` parser
4. `playlist_track_events` + `car_sessions` tabloları + parser'ları
5. UI özellik kilidi bildirimleri

**Önkoşul:** Migration altyapısı çalışıyor, Railway deploy aktif.

**Düzeltme (2026-06-30, TDD):**
- [x] Account/Technical Log parser'ları gerçek Spotify export formatına çekildi
  (`message_item_uri`, `timestamp_utc`, `message_is_car_connected`,
  `message_playlist_title`/`message_daypart`, `message_title`, Inferences
  `Interest | Music |` prefix). Eski tahmini alanlar (`uri`/`timestamp`/...)
  hatalıydı → 0 kayıt işliyordu. Gerçek-format fixture'lar `worker/tests/fixtures/`.
- [x] Mixed ZIP desteği: `run_one_export` streaming + yan-veri birlikte işler.
- [x] zip_detect techlog kanıtı `message_*` alanlarına geçti.
- [x] Doğrulama: 166 test geçti (sıfır regresyon). Yeni migration GEREKMEDİ
  (tablolar 0005'te hazırdı). Detay: log 2026-06-30, plan
  `docs/superpowers/plans/2026-06-30-account-techlog-parser-duzeltme.md`.

---

### FAZ P1 — Spotify Playlist Sync (🤖 AGENT + 🙋) not: 27 haziran günü manuel denetimde agent yapacak.

Detay: `docs/design/playlist-tasi-feature.md`

Backend `/api/playlists/sync`, `playlists` + `playlist_tracks` tabloları, sync stratejisi, Playlist UI + Taşı UI.

**Önkoşul:** Spotify token aktif, `/me/playlists` Dev Mode'da açık.

---

### FAZ P2 — Spotify Real-Time Veri (🤖 AGENT + 🙋) not: 27 haziran günü manuel denetimde agent yapacak.

`/me/player/recently-played` polling — worker'a yeni job tipi, dedup mevcut unique index üzerinden.

**Önkoşul:** Spotify Extended Access (önce test, sonra başvuru) veya Dev Mode'da doğrulanmış.

---

### FAZ P3 — YT Music Dinleme Geçmişi (🤖 AGENT + 🙋) not: 27 haziran günü manuel denetimde agent yapacak.

`ytmusicapi.get_history()` entegrasyonu. ISRC eksikliği için Last.fm artist+title yolu. Fail-safe zorunlu.

**Önkoşul:** YT Music OAuth aktif.

---

### FAZ P3.5 — YT Music OAuth: Device-Code Akışına Geçiş (🤖 AGENT + 🙋) not: canlı test sırasında bulundu (2026-07-04), Efendim onayladı.

**Kök neden (canlı keşif):** Mevcut `yt-music/connect`/`callback` route'ları standart web
redirect (`authorization_code`) OAuth flow'u kullanıyor. Ama `ytmusicapi` kütüphanesi
(1.12.1) yalnızca **Device Authorization Grant** (TV/Limited-Input client tipi) ile
uyumlu — web redirect flow'uyla alınan token'lar `ytmusicapi`'nin `create_playlist`,
`add_playlist_items` gibi yazma çağrılarında "400 Bad Request: invalid argument"
veriyor (kütüphane genelinde bilinen sorun, GitHub #676/#682). TV/Limited-Input
client'ı web redirect_uri ile denendi → Google "loopback flow blocked" hatasıyla
tamamen reddetti. Yani **iki client tipi de aynı anda web flow + ytmusicapi ile
çalışamaz** — köklü bir mimari uyumsuzluk.

**Çözüm:** `yt-music/connect` akışını device-code flow'a taşı:
1. Worker'da `/yt/oauth/device/start` — `credentials.get_code()` çağırır,
   `{device_code, user_code, verification_url, interval}` döner.
2. Next.js connect sayfası kullanıcıya `user_code` + `verification_url` gösterir
   (buton yerine "şu adrese gidin, şu kodu girin" ekranı).
3. Worker'da `/yt/oauth/device/poll` — `credentials.token_from_code(device_code)`
   dener; kullanıcı henüz onaylamadıysa "authorization_pending" döner, Next.js
   tarafı `interval` saniyede bir polling yapar.
4. Onaylanınca gelen token (access_token + refresh_token) mevcut şifreleme
   (`encrypt`) ile `platform_connections`'a yazılır — DB şeması değişmiyor.
5. Yeni TV/Limited-Input client (`725879402492-st6mlp1nqnslredv7vh09ckuai22jtqg...`)
   Railway + `.env.local`'de zaten güncellendi (2026-07-04), device flow ile kullanılacak.

**TDD zorunlu:** worker `/yt/oauth/device/*` endpoint testleri + Next.js polling UI testi.
Sıfır regresyon: mevcut YT Music kullanıcıları (varsa) yeniden bağlanmalı.

**Uygulandı** (2026-07-04, commit 65f7897 + f1829a6): device-code akışı canlıda
çalışıyor, kullanıcı gerçekten bağlandı (DB doğrulandı). Ama **playlist oluşturma
hâlâ başarısız** — device-code token ile bile `ytmusicapi.create_playlist()` "400
Bad Request: invalid argument" veriyor. Debug ile kanıtlandı: `ytmusicapi`,
resmi YouTube Data API v3 DEĞİL, `music.youtube.com/youtubei/v1/playlist/create`
(ters mühendislikle bulunan, resmi olmayan bir iç web API) çağırıyor — Google bu
iç API'yi OAuth token'larla artık kabul etmiyor (GitHub #676/#682/#921, kütüphane
topluluğunda da çözülmemiş, "yt-update" etiketli sunucu tarafı bir değişiklik).
Yani device-code'a geçiş gerekliydi (OAuth token'ın kendisi artık doğru) ama
`ytmusicapi`'nin yazma çağrıları kütüphane seviyesinde kırık — bizim kodumuzda
düzeltilecek bir şey kalmadı.

**Önkoşul:** Yok, hemen başlanabilir.

---

### FAZ P6 — Taste Modeli (🤖 AGENT ağırlıklı) not: agent direkt yapabilir.

> **Durum (2026-07-07):** ÇEKİRDEK CANLIDA. P6.0–P6.8 + P6.11 uygulandı, Vercel
> production'a deploy edildi (commit `3537189`). `/taste` sayfasında iki şerit
> (Şu An / Değişmeyenler) + katmanlı kimlik rozetleri canlı. Migration'lar
> 0032–0039 Supabase'de; worker `taste_runner`+cron kodu hazır (Railway servis
> kaydı bekliyor). BEKLEYEN (Efendim'e bağlı): P6.9/6.10 tam UI (görsel onay +
> L3 verisi), E4/E5/E6 kimlik kelime kürasyonu (zevk kararı), Railway cron kaydı.
>
> Tasarım otoritesi: `docs/reference/rosso-social-media.md` MODÜL 1 (§1.1–1.14).
> Motor mimarisi (Postgres RPC) + tablolar: `docs/reference/rosso-technical.md` §Taste.
> İlgili hafıza: `taste-model-evergreen-iki-serit`, `taste-davranissal-katman`,
> `taste-zip-skalerleri`, `taste-uc-katman-buyuyen-kimlik`, `taste-ui-kararlari`,
> `taste-motor-mimari`, `taste-identity-katmanli`.

**Önkoşul:** `tracks.genres` dolu — katalog yeniden-işleme, **ağırlıklı kapsama %90**
eşiğine ulaşmalı (en çok dinlenen şarkıların %90'ı işlendi). Tam %100 şart değil.

**Adım sıralaması (katalog dolunca):**

- [x] **P6.0 — Tür vektörü kuru testi (kod öncesi son doğrulama).** Katalog %90'a
  ulaşınca Efendim'in verisiyle SQL kuru test: tür rollup (şarkı→sanatçı→tür),
  L2-normalize, dinleme-oranlı ağırlık, **entropi** `H=-ΣP·log₂P`, baskın tür.
  Sonuç Efendim'e gösterilir, mantıklıysa koda geçilir. (Genre-bağımsız kısımlar —
  iki şerit, evergreen, davranışsal katman — zaten test edildi ✅.)

- [x] **P6.1 — DB şeması (migration).** `user_track_weights` (decay + evergreen 2×,
  eşik ≥40/2yıl), `user_genre_vectors` (pgvector, HNSW için hazır), `user_taste_profile`
  (entropi, mainstream, exploration, identity kelimeleri, davranışsal skalerler),
  `user_top_strips` (iki şerit: `top_now` decay + `top_evergreen`). Olgunluk yüzdesi
  kolonu. RLS. `db:types` güncelle.

- [x] **P6.2 — Taste engine çekirdeği (TDD, genre-bağımsız).** Şarkı ağırlığı
  `Σ(completion% × decay)`, decay `0.5^(ay/3)` sabit 3ay, evergreen tespiti
  (≥40/2yıl → decay muaf +2×), iki şerit hesabı. **completion% proxy** (duration_ms
  boş olduğundan `reason_end='trackdone'` + ms_played; duration dolunca gerçek).
  Kapılar (tekrar<10, ≥%70 sevilen).

- [x] **P6.3 — Davranışsal katman (TDD).** `play_events`'ten 6 skaler
  (kararlılık/sabırsızlık/shuffle/tamamlama/gün ritmi/coğrafya) → `user_taste_profile`.
  KVKK: ham log değil aggregate. Exploration rate.

- [x] **P6.4 — Tür vektörü + entropi (TDD).** Rollup, L2-normalize, dinleme-oranlı;
  entropi/baskın tür. `user_genre_vectors`'e yaz. **Olgunluk=ağırlıklı kapsama %90**
  hesabı + kısmi DNA durumu (eşik altı da yazılır, "hesaplanıyor %X" için).

- [~] **P6.5 — Identity kelimeleri (TDD, deterministik).** Kural tablosu §1.8
  (entropi/mainstream/baskın tür/ritim → persona). Estetik ilke (İlke 1: melankoli
  estetik evet/klinik hayır). Son cümle opsiyonel LLM cila (sınıflandırma değil).
  → **KISMEN:** E1 Davranış / E2 İlişki / E3 Ritüel eksenleri canlı (Efendim+Claude
  elle kürasyon, "Derin·Gel Git·Daimi" doğrulandı). **E4 Zevk / E5 Estetik / E6
  Kürasyon** kelime kürasyonu Efendim'in zevk kararını bekliyor (altyapı hazır).

- [x] **P6.6 — Mainstream-ness + L3 fallback (iskelet).** L3 varsa `Wrapped.party.avgTrackPopularity`;
  yoksa `NULL` (dürüst — proxy yok). Katman-farkında hesap. L3 gelince otomatik dolar.

- [x] **P6.7 — Materializasyon cron.** Top-20/Top-5 (iki şerit) **haftalık** +
  histerezis ~%10 (§1.9). `hidden_set` desteği. `refresh_user_taste` orkestratör
  (tüm RPC zinciri tek çağrı) + worker `taste_runner`+`cron/taste_refresh` (5 TDD test).
  0039 migration: `pipeline_runs` run_type CHECK'e `taste_refresh` eklendi.
  **Railway servis kaydı bekliyor** (kod hazır: `python -m app.cron.taste_refresh`).

- [x] **P6.8 — UI: iki şerit bileşeni + kimlik rozetleri.** `analytics/taste-profile.ts`
  (RPC tablolarından okuma: `getTasteProfile`/`getTopStrips`/`getGenreVector`). Yeni
  "Şu An / Değişmeyenler" yan yana bileşen (`two-strips.tsx`; mobil alt alta, yatay
  scroll yok) + `identity-badges.tsx` (katmanlı rozetler + büyüyen-kimlik ipucu).
  `/taste` sayfasına bağlandı, mevcut basit bileşenler alta korundu.

- [ ] **P6.9 — UI: kademeli açılım + katman farkındalığı.** (Efendim görsel onayı bekliyor.) GenreDNA "hesaplanıyor
  %X" rozeti + kısmi türler (§1.14-C). L1 kilitli-önizleme + Spotify uzun-vade top
  (§1.14-B). Davranışsal katman kartı. Tek akıllı yükleyici (ZIP L2/L3 otomatik
  algıla, §1.14-A) — `spotify-export.tsx` + zip_detect genişletme. Design otoritesi:
  `docs/design/` (dark-first/Bento/8pt/monospace/AI-slop-yok).

- [ ] **P6.10 — L3 seviye atlama UI.** (L3 verisi bekliyor.) L3 işlenince kutlama toast + yeni rozet
  vurgusu (Sessiz Küratör, mainstream ekseni, "Spotify seni X görüyor"), §1.14-F.
  Onboarding'de üç katman tanıtımı (§1.14-E).

- [~] **P6.11 — Doğrulama + Efendim canlı inceleme.** type-check/lint/test/build
  sıfır regresyon ✅ (worker 403/403, TS 220/220, build ✅); commit `3537189` +
  Vercel production deploy ✅; log + docs güncellendi ✅. **Efendim'in canlı profil
  incelemesi bekliyor** (`/taste` sayfası production'da hazır).

**Not:** duration_ms/isrc/release_year DB'de boş (import eksiği). P6.2 proxy ile
başlar; gerçek completion/era için ZIP `Extended Streaming History`'den backfill
ayrı bir iş (FAZ EXPORT-V2 veya P6 içi opsiyonel adım) — Efendim'le zamanlanır.

---

### FAZ YT-2 — Taşıma kuyruğu + plan limitleri (🤖 AGENT — SIRADA)

**Efendim'in kararı:** Kota, YouTube'un sınırı gibi DEĞİL, **Rosso'nun plan limiti**
gibi sunulacak. **Pro: 65 şarkı/gün · Free: 30 şarkı/gün.**
Uğur Acıelma + Ferzan Özbal → **kalıcı olarak en yüksek plan**.

⚠ **İki tavan var** (kritik):
1. **Plan limiti** — kullanıcı başına, kullanıcıya **görünür**
2. **Uygulama havuzu** — YouTube'un ~66 şarkı/gün kotası, **tüm Rosso paylaşır**

Havuz boşsa kullanıcı "YouTube kotası" değil, **"Bugünlük kapasite doldu"** görür.
Efendim'in seçimi: **havuz + adil paylaşım** (sabit pay değil — boşta kapasite ziyan olmasın).

- [ ] `user_plans` tablosu (`free`/`pro`); Uğur + Ferzan kalıcı `pro`.
- [ ] `migration_queue` tablosu: playlist, **sıra**, ilerleme, tahmini bitiş, durum.
- [ ] Kota sayacı: kullanıcı **ve** havuz (mevcut `yt_search_quota` üstüne).
- [ ] `engine.ts`: `total > 50 → reddet` kapısını **kaldır**, kuyruğa al.
- [ ] Railway cron: kuyruğu işle (günlük kota kadar), ilerlemeyi yaz. **Efendim onayı gerekli.**
- [ ] UI: taşıma öncesi **"233 şarkı · 4 gün sürer · 15 Temmuz'da hazır"**.
- [ ] UI: bekleyen iş kartı — *"233'ten 65'i taşındı"* + **iptal** + **ertele**.
- [ ] UI: çoklu taşımada **sıra değiştirme** (öne al).
- [ ] ⚠ **Gerçek kapasiteyi ölç**: taşıma 100 birim/arama, ama beğenilen senkronu ve
      diğer işler de aynı havuzdan yiyor → gerçek sayı 66'dan **az** olabilir.
      Kullanıcıya 65 deyip 58'de tıkanmasın.

#### Kota muhasebesi (ölçüldü, 2026-07-12) — birimler nereye gidiyor?

Günlük havuz: **10.000 birim**. Ama fiyatlar **eşit değil**:

| İşlem | Birim | Not |
|---|---|---|
| **`search.list`** | **100** | 🔴 kotanın **%99'unu bu yiyor** |
| `playlistItems.insert` | 50 | |
| `playlists.insert` | 50 | |
| `playlistItems.list` (okuma) | **1** | |
| `videos.list` (kategori) | **1** | 50 video birden |
| `channels.list` | 1 | |

**1 şarkı taşıma = arama (100) + ekleme (50) = 150 birim** → 10.000/150 = **66 şarkı/gün**.

**Okuma işleri ihmal edilebilir:** beğenilen senkronu (1.695 video) toplam **~68 birim**
— havuzun **binde 7'si**. FAZ YT-1'de eklediğim kategori filtresi bunun 34'ü.
Yani *"filtre kotayı yer mi?"* sorusunun cevabı: **hayır, yemez.**

Sayaç doğruluyor: son kayıt **2026-07-04, 45 arama** — 8 gündür 0 (hiç taşıma yapılmadı).

- [ ] 🔴 **EŞLEŞME ÖNBELLEĞİ** (Efendim onayladı — kuyrukla birlikte gelecek).
      Bir şarkı YouTube'da bir kez bulununca `video_id` **kalıcı saklanır**; aynı
      şarkı bir daha **ARANMAZ**. Taşıma **150 → 50 birim** düşer.
      → **66 şarkı/gün → ~200 şarkı/gün (3 KAT)**. 233'lük playlist: 4 gün → **2 gün**.

  ⚠ **Canlı ölçüm iki şeyi düzeltti (2026-07-12):**

  | Sütun | Doluluk | Sonuç |
  |---|---|---|
  | `tracks.yt_video_id` | **0 / 11.692** | **Sütun ZATEN VAR ama hiç YAZILMIYOR!** Motor şarkıyı buluyor, playlist'e ekliyor, video kimliğini **atıyor**. Yarın aynı şarkı yine 100 birim harcayıp aranıyor. Önbellek yarı yarıya hazırmış — **yeni tablo GEREKMİYOR**. |
  | `tracks.isrc` | **292 / 11.692 (%2,5)** | 🔴 Gece "%99'a çıkacak" dediğim dolgu **HİÇ ÇALIŞMAMIŞ** — Railway cron'u henüz kurulmadı. Kod hazır, veri yok. |
  | `tracks.spotify_id` | **2.590 / 2.590 (%100)** | Playlist'teki her şarkıda var. |

  → **Önbelleğin anahtarı ISRC DEĞİL, `tracks.id`.** Her şarkının zaten satırı var;
    `yt_video_id`'yi oraya yazmak yeterli. **ISRC dolgusunu BEKLEMEYE GEREK YOK.**
    (ISRC'ye dayandırsaydım sistem %2,5 doluluğa çarpıp **çalışmazdı**.)
- [ ] **2. arama varyantını ölç**: başarısızlıkta ikinci arama +100 birim yakıyor.
      Gerçekte kaç şarkı kurtarıyor? %5 ise kotayı 2'ye katlayıp %5 kazanmak **kötü takas**.

---

### FAZ UI-4 — Playlist sayfası hero + araç kartları (🎨 TASARIM — 2026-07-12)

**Efendim'in isteği:** Sayfa üstü nefes alsın; taşıma aracı yukarıdan inip
**Araçlar** bölümüne kart olsun.

- [ ] **"Seç ve taşı" üstten KALKSIN** → aşağıdaki **Araçlar** bölümüne kart
      ("Playlist oluştur" / "Otomasyonlar" gibi). Tıklayınca panel açılır.
      *Gerekçe: taşıma sık kullanılan bir iş değil, ama sayfanın en tepesinde
      yer kaplıyor. Aşağı inince hero'ya alan açılıyor.*
- [ ] **Hero**: "Playlist'ler" + alt başlık büyür.
      Desktop → sayılar (103/1/5.679) **başlığın SAĞINDA**.
      Mobil → sayılar **başlığın ALTINDA**.
- [ ] ⚠ **Arama çubuğu + grid düğmeleri + ilk playlist sırası KONUM VE BOYUT OLARAK
      AYNI KALIR** (Efendim'in net şartı) — sayfa açılışında ilk playlist'ler
      görünmeye devam etmeli.
- [ ] Mobilde **yatay scroll olmayacak** (kalıcı ilke — gerçek tarayıcıda ölçülecek).

#### Stil kararı (Efendim seçti, 2026-07-12): **"Sakin Dev" + "Sessiz Şerit"**

- **Başlık: 30px → 72px** (desktop) · **40px** (mobil). Sakin, dergi kapağı gibi —
  bağırmıyor, nefes alıyor.
- **Sayılar: sessiz şerit** — orta boy (24px), krem; etiketler altta küçük ve soluk.
  Başlıkla **yarışmaz**, hero kahraman kalır.
- ⚠ **Yeni font YOK, yeni renk YOK.** Mevcut Rosso dili büyütülüyor, yeni stil icat
  edilmiyor. (`ui-ux-pro-max` skill'i yeni font çiftleri önerdi — **kullanılmadı**:
  soru "hangi font" değil, "mevcut fontu nasıl kahraman yaparım" idi.)
- ⚠ **Ölçek genişletilmeli**: mevcut sistem `--text-5xl` (48px) ile **bitiyor**.
  72px için yeni token gerekiyor (`--text-6xl`). Bu token **global** — eklerken
  diğer sayfaları bozmadığından emin ol.
- Kontrast **ölçülecek** (göz kararı değil — bkz. gece paleti dersi, ≥4.5:1).

---

## BUGÜNÜN GÖREVLERİ (2026-07-14, güncel durum)

> Sabah etiketlendi. Akşam: 1–2 büyük ölçüde bitti; #7 tanım kapandı.

1. **Recap + Journey** — büyük revizyon ✅ (9:16 export hariç); tabir listesi ayrı.
2. **Kalıcı görsel altyapı** — ✅ lazy cache (0084).
3. **Zıt-kutup + filtre + social test** — tanım ✅ **V1=D** (`karar-7-…`); **FAZ 2 kod bekliyor**.
4. **Admin panel ayrı servis** — hâlâ açık.
5. **Mobil uygulama** — #8, Plan Mode; sıfır teknik karar.

---

## EFENDİM'İN NOTLARINDAN ÇIKAN FAZLAR (2026-07-12, arka plan rehberi incelemesi)

> Kaynak: `docs/ROSSO-ARKA-PLAN-REHBERI.md` — Efendim baştan sona okuyup 8 not ekledi.
> **Sıra kararı:** önce FAZ YT-2 UI (bugünkü iş), sonra EŞLEŞME-V2 (önce mevcut motor ölçülecek).

### FAZ EŞLEŞME-V2 — Üç kulvar + filtreler + öneri motoru (🧠 BÜYÜK, tasarım önce)

**NOT 1 (Efendim) — kulvarlar ayrı sıralanır, ORTALAMA ALINMAZ:**
Şu an 3 örtüşme (Şu An / Değişmeyenler / Nadir Ortak) toplanıp ortalanıyor.
Efendim: her tip **kendi içinde** sıralanmalı, en yüksek skorlular gösterilmeli,
**tipi belli olmalı**. Örnek: 6x nadir-ortak, 5x şu-an, 4x değişmeyenler… hepsi
heterojen listede en yükseğe göre dizilir. Bazen 5 eşleşmenin hepsi tek tipten
çıkabilir — sorun değil, daha karakteristik. "Ağırlık ne olsun" sorunu ortadan kalkar.
- [ ] **Önce:** mevcut motoru canlı veriyle ölç/anlat (`pair_match_score`,
      `get_match_slots`, `_affinity_pct`) — Efendim'in kararı.
- [ ] Üç kulvar ayrı sıralama tasarımı → onay → kod.

**NOT 2 (Efendim) — filtreler + öneri motoru:**
- [ ] **Filtreler** (havuzu daraltır): yaş aralığı · şehir · cinsiyet · ilgi alanı.
      Her biri tek tek seçilebilir. ⭐ **Özel istek:** karşı tarafta **kendinde
      OLMAYAN** ilgi alanı isteyebilme (erkek kullanıcı "makyaj ilgi alanı olsun" der).
- [ ] **Öneri motoru** (eşleşmeden AYRI): "zıt kutuplar çeker" + takip/takipçi ağı.
      Kimseyi takip etmeyen için **fallback: müzik-zıtlığı**. Filtreler burada da
      geçerli (yaş/şehir/cinsiyet) ama **ilgi alanı filtresi YOK** (Efendim).
- [ ] Buz kırıcılar, okul, yaş, şehir metrikleri social modüle dahil.

### FAZ ADMIN-V2 — Kontrol kulesi (NOT 5) (🛠️ backend+UI)
**Efendim:** Admin her şeyi görebilmeli+yönetebilmeli. **Rosso çökse/hata verse
bile admin paneli ÇALIŞIR olmalı** — hataları görebilmeliyiz. Kullanıcı sayısı
artınca baş edebilmek için iyi planlanmalı. UI: sade, odaklı, hiyerarşik, şatafatsız.
- [ ] Dayanıklılık: Rosso down olsa bile admin ayakta (ayrı hata sınırları).
- [ ] Ölçeklenebilir kullanıcı/iş/hata görünürlüğü.

### FAZ GÜVENLİK-FABLE5 (NOT 3+4) (🔒 backend bitince)
**Efendim:** Fable 5 ile güvenlik acı derslerine + kırılgan noktalara bak.
Reverse engineering + olası senaryo testleri → bulgulardan sertleştir.
**Ne zaman:** backend tamamlanınca, dış servisler (SMTP mail, KVKK) bitince.
İlgili: [[feedback_security_audit_fable5]], [[isrc-fable5-yeniden-yapilandirma]]

---

## TEKNİK BORÇ (Ürün canlıya çıktıktan sonra)


| Madde                             | Tetik                            |
| --------------------------------- | -------------------------------- |
| Spotify Extended Access başvurusu | İlk 10 gerçek kullanıcı          |
| TimescaleDB geçişi                | `play_events` 10M+ satır         |
| CI/CD migration otomasyonu        | GitHub Actions billing çözülünce |
| Railway çoklu replica             | Concurrent kullanıcı yükü        |
| AcoustID entegrasyonu             | Entity resolution son çare       |


---

## REFERANS DOSYALAR


| Dosya                                               | İçerik                                       |
| --------------------------------------------------- | -------------------------------------------- |
| `docs/design.md`                                    | Tasarım giriş — `design/` haritası           |
| `docs/design/rosso-design-system.md`                | Rosso özgü token, Bento, motion              |
| `docs/design/tokens/colour-palettes.md`             | Tüm app + genre palet token'ları (güncel)    |
| `docs/vision/philosophy/rosso-identity.md`                     | Ürün kimliği, ilkeler, marka tonu            |
| `docs/reference/rosso-technical.md`                    | Stack, mimari, API yüzeyi, veri modeli       |
| `docs/reference/rosso-social-media.md`                 | Sosyal platform mimari kararları (Modül 1–4) |
| `docs/reference/rosso-recap-module.md`                 | Recap & Musical Journey modül kararları      |
| `docs/plans/active/ui-improvement-plan.md`          | UI iyileştirme alt-planı (FAZ UI-A–E)        |
| `docs/design/playlist-tasi-feature.md`              | Playlist/Taşı özellik detayları              |
| `docs/platform-dev-docs/shared/database-schema.md`  | DB şema dokümantasyonu                       |
| `docs/platform-dev-docs/spotify/critical-points.md`  | Spotify Dev Mode kısıtları                   |
| `docs/reference/spotify-data-spec.md`                   | Spotify ZIP tipleri, seçilen dosyalar, API, DB yapısı |
| `docs/reference/data-feature-relations-spec.md`         | 3 aşamalı veri yolculuğu + özellik kilidi tabloları |
| `docs/reference/2026-06-28-spotify-export-veri-rehberi.md` | Tam ZIP içerik analizi ve dosya damgaları |
| `docs/reference/export-system.md`                 | Worker mimarisi, 3 ZIP tipi, pipeline detayı |


