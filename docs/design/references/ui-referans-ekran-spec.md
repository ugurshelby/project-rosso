# UI Referans Ekran Spec'i — stats.fm · makromusic · Spotify

> Tarih: 2026-07-10 · Faz: **3 (referans analizi)** — Faz 4 ile birlikte değerlendirilmez; bu dosya Faz 3 otoritesidir.
> Görseller: Efendim tarafından sağlanan mobil ekran PNG'leri (oturum içi analiz + `assets/` arşivi).
> İlişkili: `docs/superpowers/reports/ui-referans-analizi.md` (ilk uygulama özet) · `docs/vision/philosophy/rosso-narrative.md` · `docs/vision/philosophy/rosso-identity.md` · `docs/design/rosso-design-system.md`
>
> **UI kararı:** Rosso arayüzü bu referansları **ilham ve iyileştirme fikri** olarak alır; ana tasarım felsefesi ve özgünlük korunur. Ayrıntı: §0.1.

---

## 0. Bu dosya ne işe yarar?

| Soru | Cevap burada |
|---|---|
| Referans uygulama ne yapıyor? | §1–§3 ürün özeti |
| Hangi ekranda ne var? | §1–§3 ekran envanteri |
| Metin/UI ne işe yarıyor? | Her bölümde "neden işe yarıyor" |
| Rosso'ya ne alınır / ne alınmaz? | Her bölümde çıkarım + §4 matris |
| Hangi Rosso sayfasına uygulanır? | §5 uygulama haritası |

**Bumble:** Spec'te planlanmıştı; **referans görseli sağlanmadı**. Güven/netlik kalıpları §6'da literatür notu olarak durur.

**Outlier görseller (hariç):** Notion/Midjourney Porsche posteri (stats.fm batch içinde yanlışlıkla); Spotify Time Capsule stats.fm batch'inde — Spotify §2'ye dahil.

### 0.1 Referans kullanım ilkesi — Rosso UI ne yapmalı?

Bu spec'teki görseller ve ekran analizleri **kopya şablonu değildir**. Rosso'nun UI katmanı bunları şu amaçla kullanır:

| Amaç | Ne demek |
|---|---|
| **İlham** | Bilgi mimarisi, akış ritmi, boşluk kullanımı, liste ergonomisi, paylaşım kartı mantığı gibi *çalışan kalıpları* görmek |
| **İyileştirme fikri** | Mevcut Rosso ekranlarında eksik kalan netlik, şeffaflık veya kullanılabilirlik için somut öneri üretmek |
| **Karşı örnek** | Dating FOMO, top %, neon hype gibi Rosso'ya uymayan yüzeyleri bilinçli olarak **almamak** |

**Korunacak çekirdek (değişmez):**

- `rosso-design-system.md` — koyu zemin, amber vurgu, Bento düzen, premium minimalizm, sıfıra yakın bilişsel yük
- `rosso-identity.md` / `rosso-narrative.md` — kıyas yok ayna var, feed yok, lehine çerçeveleme, süreklilik
- Rosso özgün dili — Türkçe, sakin, laboratuvar + müzik platformu hissi; Spotify yeşili veya makromusic flört ekonomisi **kopyalanmaz**

**Pratik kural (her UI kararında):**

```
Referanstan ne öğrendik?  →  Rosso diline nasıl çeviririz?  →  Özgünlük nerede kalıyor?
```

Örnekler:

| Referans fikri | Rosso'ya çeviri | Özgünlük |
|---|---|---|
| stats.fm import kuyruğu | Export sayfasında dosya durumu + somut sayı | Rosso amber/koyu; Plus değil value-based Pro |
| Spotify Wrapped story deck | Recap'te 3 kartlı paylaşım serisi | Neon değil; persona etiketi; top % yok |
| makromusic profil bölümleri | Public profile: sanatçı, tür, answers | Dating kartı yok; müzik kimliği önde |
| Spotify playlist track list | Playlists detay satır yüksekliği, kapak | Rosso migrate + çok platform bağlamı |

**Yasak:** Referans ekranın piksel/palet/bileşenini birebir klonlamak. **İzinli:** Aynı *kullanıcı problemini* Rosso token ve anlatısıyla daha iyi çözmek.

**Renk disiplini:** Spotify Wrapped neon paleti Rosso'ya uymaz; oran disiplini için
`docs/design/references/60-30-10-renk-kurali.md` (Samurai Jack örnekleri) — accent bütçesi
%10'u aşmamalı.

UI geliştirme veya metin revizyonu öncesi: bu dosya + `rosso-design-system.md` birlikte okunur. Referans "ne yapalım" sorusuna cevap verir; design system "nasıl Rosso gibi görünsün" sorusuna.

---

## Rosso süzgeci (tüm referanslar için)

Aşağıdaki ilkeler `rosso-identity.md` ve `rosso-narrative.md`'den; her çıkarım bunlara göre filtrelenir.

| İlke | Referansta ihlal örneği |
|---|---|
| Kıyas yok, ayna var | Top %1, arkadaş kıyası, leaderboard, %-değişim |
| Lehine çerçeveleme | "Keşif oranın düşük", negatif trend vurgusu |
| Feed yok | Global charts, sosyal performans akışı |
| Müzik merkezli sosyal | Dating dili: liked you, boost, superlike, match now |
| Süreklilik > parti | Yılda bir Wrapped FOMO; Rosso günlük/aylık |
| Netlik > süsleme | 18 accent rengi, Elite banner her yerde, FOMO fiyat |
| Veri şeffaflığı | Import durumu, silme onayı, platform matrisi |

**Ton özeti:** Wrapped parti, Rosso günlük. stats.fm laboratuvar, makromusic flört (müzik zeminli), Spotify hem platform ergonomisi hem hype.

---

## 1. stats.fm (Spotistats)

### 1.1 Ürün ne yapıyor?

Spotify (ve kısmen Apple Music) dinleme verisini **sürekli** analiz eden mobil istatistik uygulaması. API + **Extended History import** ile derin geçmiş. Sosyal: arkadaşlar, charts (Rosso için çoğu alınmaz). Monetizasyon: **Plus** (import, tam geçmiş).

**Rosso ile kesişim:** Derin analitik, recap paylaşımı, export/import şeffaflığı, tabular sayılar.  
**Rosso farkı:** 3 platform, kıyas yok, Türkçe, taşıma + kimlik bir arada.

### 1.2 Ekran envanteri (~32 ekran, 4 paket)

#### A — Analitik & ana akış (paket 1)

| # | Ekran | İçerik özeti | Neden işe yarıyor |
|---|---|---|---|
| A1 | Create playlist | Sync toggle, sort, gün sayısı, limit, açıklama cümleleri | Her ayarın *neden*i görünür |
| A2 | Stats — Daily/Cumulative | 45 stream/gün, 163 dk/gün, çizgi grafikler | Özet → derinlik katmanı |
| A3 | Stats — Haftalık + türler | Gün bar chart; "top genre is X in N streams" | Cümle + sayı birlikte |
| A4 | Stats — Metrik grid + % | 7 metrik, kırmızı %-değişim, listening clocks | Veri yoğunluğu (Rosso: % alınmaz) |
| A5 | Profil @handle | Stream stats, top genres/artists/tracks, 4w/6m/lifetime | Müzik kimliği kartı |
| A6 | Home — Recent + Plus | Streaming history Plus, Share your stats, charts today | Paylaşım + premium derinlik |
| A7 | Home — Top 4 weeks | Büyük Artists/Tracks/Albums carousel | Görsel özet şeridi |
| A8 | Weekly recap | Top 5 + 5, streams/dk, **Share now** | Paylaşıma hazır kart |
| A9 | Home — Now playing + Recaps | Trends today, Spring/Weekly/Monthly recap carousel | Recap arşivi görünür |
| A10 | Top Tracks grid | 30 şarkı, dk + stream, sıra okları, sekmeler | Index modu örneği |

#### B — Veri & ayarlar (paket 2)

| # | Ekran | İçerik özeti | Neden işe yarıyor |
|---|---|---|---|
| B1 | Processing modal | "Files processing", push: "6018 streams imported" | Belirsizlik kalkar; somut sonuç |
| B2 | Manage streaming history | 112.120 streams, silme, custom range, uyarı | Yıkıcı işlemde 3 parçalı metin |
| B3 | Delete import onayı | "14.281 streams… irreversible" | Ne / sonuç / geri yol |
| B4 | Imported files list | verified/unverified, durum ikonları | Dosya bazlı şeffaflık |
| B5 | Stats settings | Sort, timezone, Direct difference | Ayar + alt açıklama (% trend kaynağı — alınmaz) |
| B6 | Settings menü | Import Plus, Privacy alt metinli liste | Sakin ayar hiyerarşisi |
| B7 | Import — How to | Learn how, Spotify/Apple, upload queue + tahmini stream | Öğretici + hacim beklentisi |
| B8 | Upload queue | 2017–2026 json, Upload/Clear | Çok dosya normal |
| B9 | Upload progress | Uploaded/Uploading/Waiting + ara bildirim | Uzun işlem güveni |
| B10 | Imported archive | ~125K stream, yeşil bulut | "Tüm geçmiş" kanıtı |

#### C — Paylaşım & kişiselleştirme (paket 3)

| # | Ekran | İçerik özeti | Neden işe yarıyor |
|---|---|---|---|
| C1 | Share recap v1 | Renk şeridi, Story/Snap/Save, watermark | Görsel ürün + marka imzası |
| C2 | Language & theme | OLED, 18 accent (şaka isimleri) | Kişiselleştirme aşırıya kaçabilir |
| C3 | Share recap 2/3 | Progress bar per track, 425/1226 üstte | Story deck orta kartı |
| C4 | Notifications | Weekly/monthly summary, imported files done | Recap hatırlatma + import |
| C5 | Supported features | Spotify vs Apple × Free/Plus/Import matrisi | Platform dürüstlüğü |
| C6–C7 | Layout & content | Subtitle order, nav özelleştirme, friends leaderboard | Liste meta formatı (leaderboard ✗) |
| C8 | Account & privacy | Toggle + alt cümle, public visibility | Gizlilik metin modeli |
| C9 | Settings LIVE stats | 28M kullanıcı sayacı | Pazarlama bağırması — alınmaz |

#### D — Son part (paket 4)

| # | Ekran | İçerik özeti | Neden işe yarıyor |
|---|---|---|---|
| D1 | Billing OTP | TRY 63,99 tek seferlik, "never expire" | Net süre dili |
| D2 | Share recap 3/3 | Sanatçı foto kolajı, story son kartı | Görsel önce paylaşım |
| D3 | Time Capsule | Spotify lansmanı — §2 Wrapped | Zaman anı kartları |

### 1.3 stats.fm → Rosso çıkarımı

| Alınır | Rosso hedefi | Örnek metin yönü |
|---|---|---|
| Import şeffaflığı | `/settings/export`, help | "Dosya işleniyor. Bitince haber veririz." |
| Silme onayı 3'lü | Export silme, hesap silme | "X dinleme kaydı silinir. Geri alınamaz." |
| Supported features matrisi | `/help`, `/settings/platforms` | "Apple Music: dosya yükleyince tam geçmiş açılır." |
| Özet → grafik katmanı | `/dashboard` | Tek hero metrik; grafikler katlanabilir |
| Weekly recap + Share | `/recap`, landing | 3 kartlı story; watermark `rosso.app/…` |
| Liste meta | Top listeler | `27 kez · 99 dk · Sanatçı` |
| Ayar satırı alt metni | `/settings/*` | "Ne paylaştığını yönet" |
| OTP / value pricing | `/pricing` | Analitik ücretsiz; derin geçmiş/taşıma Pro |

| Alınmaz | Neden |
|---|---|
| Top %, Direct difference, %-değişim | Kıyas yok |
| Friends leaderboard, charts today | Feed / sıralama |
| 18 accent, LIVE user count | Minimalizm / bağırma |
| Snap/Story zorunluluğu | Rosso: Save + paylaş linki yeter |

---

## 2. Spotify (Wrapped + platform ergonomisi)

### 2.1 Ürün ne yapıyor?

**Wrapped:** Yılda bir kez, story formatında dinleme özeti — hype, paylaşım, FOMO.  
**Platform (Spotify app):** Müzik dinleme standardı — kütüphane, playlist detay, track list, mini player.

**Rosso ile kesişim:** Story deck, kimlik etiketi, paylaşılabilir kart, playlist/track ergonomisi.  
**Rosso farkı:** Süreklilik, çok platform, top % yok, Rosso amber/koyu dil (Spotify yeşil+neon değil).

### 2.2 Ekran envanteri (11 görsel grubu)

#### Wrapped & paylaşım

| # | Görsel / ekran | İçerik özeti | Neden işe yarıyor |
|---|---|---|---|
| W1 | Top 5 artists story (5 kart) | #1–#5, peak month dial, progress bar üstte | Story + dönemsel an |
| W2 | Paylaşım kartları (4 varyant) | Top artists/songs, minutes, genre, SPOTIFY.COM/WRAPPED | Tek görselde özet — viral |
| W3 | Wrapped 2024 hub | Home'da Wrapped chip, feature grid, Let's go | Sezonluk giriş (Rosso: sürekli recap) |
| W4 | Story — dakika | "72,876 minutes", Share this story | Hacim çerçeveleme |
| W5 | Story — top % | "Top 1% of listeners" | Hype — **Rosso almaz** |
| W6 | Story — biggest day | "June 4, 183 minutes" | Kişisel anı |
| W7 | Final share card | Özet kart + watermark | stats.fm weekly recap ile aynı aile |
| W8 | Wrapped 2025 template promo | Brutalist kart tasarımları | Görsel dil referansı (Rosso: daha sakin) |
| W9 | Time Capsule | "1 year ago today", Night owl, Got it | Zaman travel + persona etiketi |

#### Platform UX (Rosso migrate/playlist ergonomisi)

| # | Görsel / ekran | İçerik özeti | Neden işe yarıyor |
|---|---|---|---|
| P1 | Library desktop (liste) | Filtre pill, sıralama, Rosso Test playlist | Index list ritmi |
| P2 | Library desktop (grid) | Klasörler, grid/list toggle | Yoğun kütüphane |
| P3 | Library mobile (liste/grid) | Recents, pinned, downloaded | Mobil Index |
| P4 | Playlist detail mobile | Kapak, açıklama, Play/Shuffle, track rows | Track satırı standardı |
| P5 | Wrapped marketing screens | Feature grid mockup | Bilgi mimarisi örneği |

### 2.3 Spotify → Rosso çıkarımı

| Alınır | Rosso hedefi | Not |
|---|---|---|
| Story deck (kaydırmalı kart) | Recap modülü | 1/N göstergesi, tek CTA paylaş |
| Kimlik etiketi | Persona motoru | "Gece kuşu" — süperlatif yok |
| Hacim + insan çerçevesi | Recap, landing | "2.340 dk · Yani 39 saat" |
| Paylaşım kartı watermark | Export/share | Hafif ama görünür Rosso imzası |
| Time Capsule "bu gün X yıl önce" | Taste era, recap | Anı; "#1 all time" yok |
| Track list ergonomisi | `/playlists/[id]`, migrate | 56px satır, kapak, süre sağda |
| Library filtre/sıralama | `/playlists` | Pill + arama; grid sadeleştirilmiş |

| Alınmaz | Neden |
|---|---|
| "Top 1% worldwide" | Kıyas + lehine çerçeveleme riski |
| Neon brutalist Wrapped görseli | Rosso minimalizm; amber/koyu |
| Yılda bir FOMO | Rosso süreklilik satar |
| Spotify yeşili dominant | Rosso token paleti |

**Landing cümlesi (narratif):** "Wrapped bir yılı gösterir. Rosso tüm geçmişini." — görsellerle doğrulandı.

---

## 3. makromusic

### 3.1 Ürün ne yapıyor?

Müzik zeminli **flört/keşif** uygulaması: uyumluluk, beğeni, eşleşme, mesaj. Spotify bağlantısı + profil zenginliği. Monetizasyon: Elite, Boost, Superlike, Token.

**Rosso ile kesişim:** Müzik merkezli profil, profile answers, sanatçı grid keşif, platform rozeti.  
**Rosso farkı:** Dating ekonomisi yok; keşif saygılı, günlük 5 eşleşme, mesaj/intro.

### 3.2 Ekran envanteri (16 ekran, 2 paket)

#### Paket 1 — Keşif & monetizasyon

| # | Ekran | İçerik özeti | Rosso |
|---|---|---|---|
| M1 | Compatibility | Sanatçı grid, +999, Search artist | **Al:** kolaj keşif — **Alma:** +999, "Compatibility" dili |
| M2 | Likes | Blur, Liked you, Boost | **Alma:** tamamı dating |
| M3 | Messages | Listening activity, Match Now | **Al:** dinleme şeridi — **Alma:** Match Now |
| M4 | Profile preview (dating) | Uğur 21, Ankara, büyük foto | **Al:** Preview/Edit — **Alma:** yaş kartı hero |
| M5 | Edit profile | Answers, fav tracks/artists, boy/sigara | **Al:** answers, fav — **Alma:** boy/sigara/alkol |
| M6 | Instant Matches | Looking for someone listening… | **Alma:** instant match; boş durum metni sakin kalıbı OK |
| M7 | Edit profile strength | %65, foto grid, verify | **Al:** % tamamlama nazik |
| M8 | Home Explore | Elite banner, Boost, gender filter | **Alma:** tamamı |
| M9 | Elite pricing | Liked you FOMO, TOP SELLER | **Anti-örnek** pricing için |
| M10 | Profile privileges | Free vs ELITE tablo | **Al:** matris fikri (taşıma/analitik) — **Alma:** superlike satırı |

#### Paket 2 — Profil tam akış & ayarlar

| # | Ekran | İçerik özeti | Rosso |
|---|---|---|---|
| M11 | Settings | Elite kart üstte, Boost şeridi | **Al:** alt metinli liste — **Alma:** üst premium |
| M12 | Sidebar | Match/Social/Elite, rewards | **Alma:** mod + boost |
| M13–M16 | Profile preview scroll | Personal info, fav artists/songs, interests, genres, last played, Spotify | **Al:** tam profil omurgası — bkz. §3.3 |

### 3.3 makromusic profil omurgası → Rosso public profile

Önerilen bölüm sırası (`/u/[username]`):

1. **Persona başlığı** (Taste'ten) — dating yaş kartı değil  
2. **Favorite artists / genres** (pill)  
3. **Profile answers** (şarkı-tipli prompt)  
4. **Last played** (kısa, 3 parça)  
5. **Platform rozetleri** (küçük, design system §6.4)  
6. İsteğe bağlı: interests (kahve, tenis — beer dating tonu değil)

### 3.4 makromusic → Rosso çıkarımı

| Alınır | Rosso hedefi |
|---|---|
| Sanatçı compatibility grid | `/discover` (gelecek) — "bugün 5 kişi" |
| Profile answers | Zaten var; landing'de vurgula |
| Preview / Edit | settings ↔ public preview |
| Profil strength %65 | Onboarding ipucu |
| Mesajlarda dinleme şeridi | `/messages` üst bağlam |
| Ayar: başlık + alt açıklama | `/settings` |

| Alınmaz |
|---|
| Liked you, blur, Boost, Superlike, Token, Elite FOMO |
| Gender / Near me / Most listenings filtre dili |
| Match Now, Instant match vaadi |
| Boy, sigara, alkol alanları |

---

## 4. Çapraz referans matrisi

| İhtiyaç | Birincil referans | İkincil | Rosso sayfası |
|---|---|---|---|
| Derin analitik, tabular sayı | stats.fm A2–A4, A10 | — | `/dashboard`, `/data`, `/taste` |
| Recap story + paylaşım | Spotify W1–W7 | stats.fm A8, C1–C3 | `/recap`, landing |
| Kimlik etiketi / persona | Spotify W9, W4 | makromusic profil | `/taste`, share export |
| Import/export şeffaflığı | stats.fm B1–B10 | — | `/settings/export`, help |
| Platform dürüstlüğü | stats.fm C5 | — | `/help`, `/settings/platforms` |
| Müzik profili | makromusic M13–M16 | stats.fm A5 | `/profile`, `/u/[username]` |
| Keşif (müzik zeminli) | makromusic M1 | — | `/discover` |
| Mesaj bağlamı | makromusic M3 | — | `/messages` |
| Playlist/track ergonomisi | Spotify P4 | stats.fm A10 | `/playlists`, `/migrate` |
| Value pricing | stats.fm D1 | narrative §8 | `/pricing` |
| Premium anti-örnek | makromusic M9–M10 | — | `/pricing` (neyi yapmama) |
| Güven metni | Bumble (literatür) | stats.fm B2–B3 | `/pricing`, `/privacy` |

---

## 5. Rosso uygulama haritası (metin + UX rehberi)

Öncelik: **metin katmanı** (Faz 2–3 spec sınırı). Yapısal maddeler raporlanır, ayrı iş paketi.

| Rosso rota | Referans | Önerilen iyileştirme |
|---|---|---|
| `/` landing | Spotify W + stats.fm A8 | Wrapped vs günlük ayrımı; recap önizleme story formatı |
| `/pricing` | stats.fm D1, makromusic M9 ✗ | Value-based; Elite anti-örnek; OTP/süre netliği |
| `/help` | stats.fm C5 | Platform özellik matrisi (bağlantı / export / taşıma) |
| `/settings/export` | stats.fm B1–B10 | Kuyruk durumları, verified sayı, onay metinleri |
| `/settings/privacy` | stats.fm C8, makromusic M11 | Toggle + alt cümle |
| `/dashboard` | stats.fm A2, A4 | Tek hero metrik; grafik yoğunluğu azalt |
| `/taste` | Spotify W9, stats.fm A3 | Persona + tür cümlesi; era anıları |
| `/recap` | Spotify W1–W7, stats.fm C1–C3 | 3 kartlı paylaşım story; Share CTA |
| `/discover` | makromusic M1 | Sanatçı kolajı; flört dili yok |
| `/messages` | makromusic M3 | Dinleme bağlamı şeridi |
| `/u/[username]` | makromusic M13–M16 | Profil omurgası §3.3 |
| `/playlists` | Spotify P1–P4, stats.fm A1 | Sihirbaz + açıklama; track list ergonomisi |

### Squint testi hedefleri

| Sayfa | Tek mesaj |
|---|---|
| Landing | Müzik geçmişin senin; Rosso sürekli anlatır ve taşır |
| Pricing | Alfa — analitik ücretsiz; taşıma Pro'da (şimdilik hepsi açık) |
| Discover | Frekansına yakın kişiler — bugün 5 eşleşme |
| Export | Dosyaların güvende; işlem bitince haber veririz |

---

## 6. Bumble (görsel yok — literatür notu)

Faz 3 başlangıç spec'inde planlanmıştı; PNG sağlanmadı.

| Kalıp | Rosso'ya | Uygulama |
|---|---|---|
| Kısa güven listesi onboarding | ✓ | Süreç bölümü, bağlantı güvenliği |
| Tek fotoğraf odak profil | Kısmen | Rosso: müzik önce, foto ikincil |
| "İlk adım sende" kontrol | Kısmen | Intro/comment — flört dili değil |
| Premium = daha fazla eşleşme | ✗ | Value-based farklı |

---

## 7. Kimlik çelişkileri — karar tablosu

| Referans fikri | Çelişen Rosso ilkesi | Karar |
|---|---|---|
| stats.fm arkadaş/küresel kıyas | Kıyas yok | Raporda; uygulanmaz |
| stats.fm Direct difference / %-değişim | Lehine çerçeveleme | Uygulanmaz |
| Wrapped top %1 | Kıyas yok | Uygulanmaz |
| makromusic liked you / Elite | Dating + value-based | Uygulanmaz |
| makromusic instant now-playing match | Canlı dinleme sınırlı | Ertelenir |
| makromusic boy/sigara/alkol | Müzik kimliği odağı | Uygulanmaz |
| Bumble romantik premium | Sosyal modül dating değil | Uygulanmaz |
| stats.fm 18 accent / LIVE count | Minimalizm | Uygulanmaz |

---

## 8. Yapısal maddeler (spec dışı — yalnızca rapor)

Metin tek başına çözmez; ayrı iş paketi:

- Dashboard bilgi mimarisi birleştirme  
- Taste sayfa uzunluğu / bölüm sayısı  
- Playlists oluşturucu sihirbazlaştırma  
- IdentityMarquee kaldırma (landing)  
- Settings renk paleti sadeleştirme (5 → 1 varsayılan + gelişmiş)  
- Profile widget sayısı azaltma  
- Recap 3 kartlı story export (tasarım + render)  
- Discover sanatçı grid (UI mimarisi)

---

## 9. Görsel arşiv notu

Referans PNG'ler oturum sırasında `assets/` altına kaydedildi (Cursor workspace storage yolları). Kalıcı arşiv için isteğe bağlı:

```
docs/design/references/images/competitors/
  statsfm/
  makromusic/
  spotify/
```

Bu taşıma **henüz yapılmadı** — spec metin otoritesi bu dosyadır; görsel dosya yolları oturum bazlıdır.

---

## 10. İlişkili dosyalar

| Dosya | Rol |
|---|---|
| `docs/superpowers/specs/2026-07-10-cursor-ui-metin-kalitesi-spec.md` | Faz 1–3 görev tanımı |
| `docs/superpowers/reports/ui-metin-envanteri.md` | Faz 1 teşhis |
| `docs/superpowers/reports/ui-referans-analizi.md` | Faz 3 ilk uygulama özeti |
| `docs/superpowers/reports/faz2-uygulama-ozeti.md` | Faz 2 metin düzeltmeleri |
| `docs/vision/philosophy/rosso-narrative.md` | Konumlandırma otoritesi |
| `docs/vision/philosophy/rosso-identity.md` | İlke otoritesi |

**Faz 4:** Bu spec ile birlikte değerlendirilmez. Faz 4 (`ui-sozluk.md`, aria taraması) ayrı onay gerektirir.

---

*Son güncelleme: 2026-07-10 — Efendim referans PNG analizi tamamlandı.*
