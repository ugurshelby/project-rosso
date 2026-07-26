# FAZ DİNLEME-GEÇMİŞİ — "Dinleme Geçmişi" (/gecmis) — 🟢 KOD BİTTİ

> **Kaynak:** Efendim (2026-07-26) + 6 stats.fm referans görseli.
> **Durum (2026-07-26 gece oturumu):** Katman 0-4 UYGULANDI ve doğrulandı
> (tsc/lint/13 web + 579 worker test/build 69 sayfa/Metro bundle). **KALAN TEK İŞ:
> kapak dolgusu canlı cron'u — Efendim onayı** (§1.6: gözetimsiz gece boyunca
> binlerce Spotify isteği atılmaz; §5: Railway servis onayı). Sayfa kapaksız da
> çalışır (placeholder), kapak dolunca iyileşir.
> **İlke:** §1.5 (ölç) · §1.6 (rate-limit) · §1.7 (katman katman).

## ⏳ KALAN TEK AKSİYON — Efendim'e bağlı (değişken kopyalama)
- [x] **Kapak dolgu cron'u Railway'e KURULDU** (2026-07-27 gece oturumu, Efendim
      onayıyla). Servis: "Kapak Dolgu Cron'u" (id 6dbaef33-f9ea-48f5-b2c0-54ca29cecad2),
      repo ugurshelby/project-rosso, root /worker, start `python -m app.cron.cover_backfill`,
      **schedule `0 * * * *` (saat başı — §1.6 güvenli hız, saatte ≤100 istek)**,
      restart NEVER. Kod §1.6 korumalı (is_blocked ilk kapı + 250ms geçit + 429
      cooldown + batch/bütçe), 13 test geçiyor.
- [ ] 🔴 **Efendim: değişkenleri set et.** Servis kuruldu ama Spotify/Supabase
      env değişkenleri EKSİK (Claude güvenlik sınıflandırıcısı secret set'i
      engelledi). Railway panel → "Kapak Dolgu Cron'u" → Variables → ISRC Dolgu
      Cron'undan kopyala: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
      `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `TOKEN_ENCRYPTION_KEY`.
      ⚠ Bunlar set edilene kadar cron `get_settings` ile patlar → Spotify'a HİÇ
      istek gitmez (güvenli yarı-durum). Set edilince ilk turda ~100 kapak dolar.
      İstersen sanatçı görseli v2 (spotify_artist_ids %0 → search katmanı) sonra.

---

## Sayfa ne yapar (Efendim'in tarifi = kabul kriteri)

Kullanıcının **dinleme geçmişini** seçilen zaman aralığında gösterir:
- **3 iç sekme:** Şarkılar · Sanatçılar · Albümler (**Genre YOK** — Efendim istemedi)
- Her öğe: **kapak görseli + istatistik** (o aralıkta dinleme süresi + çalma sayısı)
- **Zaman aralığı:** Aylık · Yıllık · Tüm Zamanlar + **özel aralık** (takvim ikonu)
- **Grid seçici:** kaç sütun (3/4/5…)
- Öğeye tıkla → **detay sayfası** (`/track/[id]`, `/artist/[name]`)
- **Playlist oluştur** ikonu → oradan playlist üretimi (aralık + sıralama + uzunluk)

---

## ÖLÇÜLEN GERÇEK (2026-07-26 canlı, user 08850f96)

| Veri | Durum | Sonuç |
|---|---|---|
| Süre (`play_events.ms_played`) | ✅ **%100** (124K event) | "160 dk" gösterimi tam çalışır |
| Albüm adı (`tracks.album`) | ✅ **%92,7** (10.449/11.273) | Albüm sekmesi yapılabilir |
| Track kapağı (`tracks.image_url`) | 🔴 **%5,9** (661/11.273) | **Kapak dolgusu şart** |
| Sanatçı Spotify ID (`spotify_artist_ids`) | 🔴 **%0** | **Sanatçı görsel dolgusu şart** |

**Mevcut altyapı (yeniden kullanılacak, sıfırdan yazılmayacak):**
- `recap_top_tracks(user,from,to,limit)` — title, artist, play_count, total_ms ✅
- `recap_top_artists(...)` — artist, play_count, total_ms ✅
- `recap_listening_summary(...)` + cache tablosu ✅
- `src/lib/analytics/engine.ts` — `Period`, `getDateRange`, `TopTrack/TopArtist` ✅
- `/track/[id]` + `/artist/[name]` detay sayfaları ✅ (tıklama hedefleri hazır)
- `spotify_lookup.py` — track kapak çekme altyapısı ✅

**Eksik (eklenecek):** `recap_top_albums` RPC · RPC'lere kapak alanı · kapak+sanatçı
görsel dolgusu · yeni sayfa (web+mobil) · grid seçici · özel tarih · playlist entegrasyonu.

**Ek ölçüm (2026-07-26, altyapı zengin çıktı — sıfırdan yazmıyoruz):**
- ✅ **`artists` tablosu VAR** (5.366 satır, `image_url` kolonu mevcut) — sanatçı
  görseli için tablo hazır, yalnız **%2,7 dolu** (144/5.366). Dolgu gerekli, tablo değil.
- ✅ **`catalog-images` bucket + lazy-cache VAR** (migration 0084) — görsel depolama
  altyapısı kurulu. track/artist/playlist hepsi `image_url` kolonu kullanıyor.
- 🔴 **DÜZELTİLECEK BUG:** `spotify_lookup.py:132` `album_image_url`'e yazıyor ama
  DB'de o sütun YOK (yalnız `image_url` var) → kapak sessizce düşüyor. Dolgu bunu
  `image_url`'e yazmalı. (§1.5: ölçmeseydim kapak yazan dolgu hiçbir şey göstermezdi.)
- ✅ `spotify_lookup.py` olgun: retry + circuit breaker + `_MAX_RETRY_AFTER` cap
  (§1.6 dersi koda gömülü) + kota tükenmesi tespiti. Dolgu bunu kullanır.

**Onaylanan kararlar (Efendim, 2026-07-26):** Sayfa adı **"Dinleme Geçmişi"**
(`/gecmis`) · Mobilde **Ana Sayfa'dan açılan ayrı ekran** (5 sekme sınırı korunur).

---

## KATMAN SIRASI (§1.7 — her katman kendi doğrulamasını geçmeden sonrakine geçilmez)

### Katman 0 — Kapak & sanatçı görsel dolgusu (ÖNCE, Efendim onayı: "önce kapak")
Sayfa kapaksız profesyonel görünmez. Worker turu — **§1.6 rate-limit korumalı**
(250ms geçit, 429 cooldown, is_blocked kontrolü).
- [ ] Dinlenen track'lerin Spotify kapağını (`image_url`) doldur — batch, korumalı.
- [ ] Sanatçı görseli: `spotify_artist_ids` boş → önce artist ID çek, sonra image.
      Yeni tablo `artist_images(spotify_artist_id, name, image_url)` veya
      `tracks.spotify_artist_ids` + ayrı görsel tablosu (tasarım kararı katmanda).
- [ ] Doğrulama: canlı ölçüm — kapak %5,9 → hedef %85+, sanatçı görsel %0 → %70+.

### Katman 1 — Backend: RPC'ler (top listeler + kapak + albüm)
- [ ] `recap_top_tracks`/`recap_top_artists`'e kapak (`image_url`) alanı ekle.
- [ ] **Yeni `recap_top_albums(user,from,to,limit,sort)`** — `tracks.album` GROUP BY,
      play_count + total_ms + temsili kapak. Albümsüz (%7,3) "(Bilinmeyen albüm)".
- [ ] Sıralama parametresi: **süre** (time played) VE **çalma sayısı** (stats.fm'de
      iki seçenek var). `p_sort` enum.
- [ ] Custom aralık zaten destekli (`p_from`/`p_to`). Aylık/yıllık/alltime = engine.
- [ ] IDOR guard (auth.uid) her yeni RPC'de. §1.66 GRANT authenticated+service_role.
- [ ] Python/TS testleri.

### Katman 2 — Web sayfası (Dashboard katmanı, `dashboard-design.md` BAĞLAYICI)
- [ ] Rota: `/history` (isim Efendim onayına — "Top", "Geçmiş", "Dinleme"?).
- [ ] 3 sekme (Şarkı/Sanatçı/Albüm) — Bebas sayı, kart-based grid, token.
- [ ] Zaman aralığı çubuğu: Aylık/Yıllık/Tüm + takvim (özel aralık).
- [ ] Grid sütun seçici (3/4/5) — localStorage tercih (klasör toggle deseni).
- [ ] Kart tıkla → detay sayfası. Loading/empty/error. Yatay scroll yok.
- [ ] Playlist-oluştur ikonu → mevcut playlist create akışına aralık+sıralama geçir.
- [ ] `rosso-frontend` müfettiş denetimi.

### Katman 3 — Mobil ekran (`apps/mobile`, `mobil-design.md` BAĞLAYICI)
- [ ] Aynı RPC'ler (mobil `queries.ts` hook). 5 sekme sınırı — bu yeni bir sekme mi
      yoksa mevcut sekme içinde mi? (tasarım kararı — 5 sekme aşılamaz).
- [ ] 3 iç sekme + zaman aralığı + grid. Native driver, 44pt touch, 14px min.
- [ ] Kart tıkla → mobil detay (varsa; yoksa kapsam kararı).

### Katman 4 — Doğrulama & teslim
- [ ] type-check · lint · test · build — sıfır regresyon (web).
- [ ] expo-doctor + Metro bundle (mobil).
- [ ] Efendim görsel onayı (§4 — ekran görüntüsü Efendim'den).
- [ ] Commit + push (Efendim onayladı). Log + docs + teknik-mimari-referansi güncelle.

---

## AÇIK TASARIM KARARLARI (uygulamada Efendim'e sorulacak)
1. Sayfa **adı** ("Top" / "Dinleme Geçmişi" / "İstatistik"?).
2. Mobilde **5 sekme sınırı**: yeni sekme mi, mevcut içine mi?
3. Sanatçı görsel tablosu şekli (`artist_images` yeni tablo mu?).
4. Kapak dolgusu Spotify limitini paylaşıyor — batch boyutu + zamanlama.
