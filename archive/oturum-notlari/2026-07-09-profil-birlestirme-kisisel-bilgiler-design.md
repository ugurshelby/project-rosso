# Rosso — Profil Birleştirme + Kişisel Bilgiler + Gizleme + URL Güvenliği (Tasarım)

> **Durum:** TASLAK (2026-07-09), Efendim onayı bekliyor.
> **Kapsam:** 4 alt-proje tek spec'te; uygulama SIRAYLA (P1→P2→P3→P4). Her alt-proje
> kendi implementasyon plan adımlarını alır.
> **Otorite atıfları:** UI `docs/design/rosso-design-system.md`; sosyal mimari kararlar
> `docs/reference/sosyal-platform-kararlari.md`; teknik/veri modeli `docs/reference/teknik-mimari-referansi.md`.
> **Referans:** makromusic (müzik-tabanlı sosyal/dating uygulaması) ekran analizi — §6.

---

## 0. Neden bu iş?

Efendim'in canlı testte bulduğu bug'lar + istekler:

1. **Kendi profilinde "Takip Et / Mesaj" butonları var** — anlamsız (kişi kendini takip etmez).
2. **Takipçi/Takip sayıları hep 0** — gerçek veriye bağlı değil.
3. **Top 5 şarkı/sanatçı görselsiz** — placeholder gradient; her yerde CoverArt varken burada yok.
4. **Başkasının profili çok basit** — kendi profildeki Son Çalınan / Çalma Listesi / Dinleme
   Yoğunluğu gibi zengin section'lar yok; "başkasınınkini de kendi profilim gibi görmek istiyorum".
5. **Top şarkı/sanatçı gizleme yok** — kullanıcı belirli bir top öğesini gizleyip 6.'yı öne
   çıkaramıyor.
6. **Kişisel bilgi eksik** — konum, ilgi/hobi, burç, yaş yok (dating-app esintili ama müzik-odaklı).
7. **URL güvenliği** — parametre doğrulama / hardening gözden geçirilmeli.

**Kök mimari sorun:** İki ayrı profil sistemi var — `/profile` (kendi, eski `ProfileHeader`
+ zengin kartlar) ve `/u/[username]` (başkası, yeni `public-profile-view`, basit). Bug'ların
çoğu bu ikiliğin ürünü.

---

## 1. ALT-PROJE P1 — Profil Birleştirme (temel)

### Karar
**Tek viewer-bazlı bileşen.** `isSelf`'e göre davranır. `/profile` rotası KALIR (URL sabit,
tahmin edilebilir), içeride birleşik bileşeni `isSelf=true` ile render eder. `/u/[username]`
aynı bileşeni viewer bağlamına göre render eder.

### Görünürlük: TAM AYNA
Başkası, senin gördüğün HER section'ı görür (Top5, Son Çalınan, Dinleme Yoğunluğu, Sabitlenmiş
Liste, Keşif Skoru, Tür/Streak). Gizlilik supabı = P2 (kullanıcı belirli şarkıları gizleyebilir)
+ ham hassas veri (birth_date, lat/lon, gender_pref) hiçbir zaman client'a gitmez.

### Aksiyonlar (viewer-bazlı)
- **isSelf:** Paylaş + Düzenle/Gizle (P2). Takip/Mesaj YOK.
- **başkası:** Takip Et/Ediliyor · Mesaj/Tanış · Engelle-Bildir · Paylaş.

### Veri katmanı
`getPublicProfile(username)` (src/lib/social/profile.ts) genişletilir. Şu an dönenler zaten
zengin: `topArtists`, `topTracks`, `listeningMinutes`, `topGenres`, `followerCount`,
`followingCount`, `isSelf`, `isFollowing`, `isMutual`, `photoUrls`. **Eklenecek** (kendi
profildeki section'lar için):
- `lastPlayed` (son çalınan — profile/queries.ts `getProfileData` mantığı)
- `hourlyBuckets` (dinleme yoğunluğu — saatlik, Europe/Istanbul)
- `featuredPlaylist` (sabitlenmiş liste — user_metadata.featured_playlist_id)
- `discoveryScore`, `streak`, `genreSpectrum` (mevcut profil kartlarının verileri)

Bu veriler için RLS/erişim: tam-ayna kararı gereği başkası da görebilir. `play_events` bazlı
türetmeler SECURITY DEFINER RPC ile (viewer'a değil, bakılan profile göre) sağlanır; ham
play_events satırı client'a gitmez, yalnız agregeler.

### Bileşen yapısı
`public-profile-view.tsx` zenginleştirilir (veya ortak alt-bileşenlere bölünür):
- Hero (galeri + kimlik + takipçi + aksiyonlar) — mevcut
- **Top5 şarkı/sanatçı** → CoverArt'lı (P1 bug #3 fix), gizle butonlu (P2, yalnız isSelf)
- **Son Çalınan** — yeni (başkasında da)
- **Dinleme Yoğunluğu** — yeni (saatlik grafik)
- **Sabitlenmiş Liste** — yeni
- **Tür Haritası / Keşif / Streak** — mevcut/taşınır

### Bug fix'ler bu birleşmeyle çözülür
- #1: Takip/Mesaj `!isSelf` guard'ıyla kendide görünmez.
- #2: `followerCount`/`followingCount` zaten `getPublicProfile`'da → kendi profile de bağlanır.
- #3: Top5 → CoverArt (kind=track/artist, id).

### Eski kod
`ProfileHeader.tsx` + eski profil kartları (TopTracksCard, LastPlayedCard, ListeningIntensityCard,
StreakGenreCard, TopArtistCard, DiscoveryScoreCard, PinnedPlaylist): ya ortak bileşenlere
dönüştürülür ya emekliye ayrılır. Uygulama sırasında karar; hedef tek kaynak.

---

## 2. ALT-PROJE P2 — Top Şarkı/Sanatçı Gizleme

### Karar
Kalıcı, gizlenince 6. sıra yukarı kayar, **başkasına da gizli**. Hem şarkı hem sanatçı.

### Veri modeli — ayrı hafif tablo
```sql
CREATE TABLE public.profile_hidden_items (
  user_id   UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('track','artist')),
  item_key  TEXT NOT NULL,   -- track: track_id; artist: artist adı (isim bazlı, top listeyle tutarlı)
  created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (user_id, item_type, item_key)
);
-- RLS: SELECT auth.uid()=user_id (kendi gizli listesi); ama gizleme EFEKTİ herkese
--   uygulanır → top RPC'leri gizli anahtarları dışlar (aşağıda).
```

**Neden ayrı tablo (user_top_strips DEĞİL):** Profil top'u = all-time en çok dinlenen;
taste'in `user_top_strips` "now/evergreen" decay'li şeritleri farklı kavram. Birbirine
bağlamak ileride karışıklık yaratır. Amaca özel hafif tablo temiz.

### Akış
- Kendi profilinde her top öğesinde "gizle" (göz-kapalı) ikonu → Server Action `profile_hidden_items`'a
  yazar → liste yenilenir.
- Top RPC/okuma: fazladan çeker (örn. 20), gizli anahtarları çıkarır, ilk 5'i döndürür → 6. kayar.
- Başkası bakarken de aynı filtre (bakılan profilin gizli listesi uygulanır) → herkese gizli.

### Kapsam
Şarkı + sanatçı ikisi de. Server Action: `hideProfileItem` / `unhideProfileItem`.

---

## 3. ALT-PROJE P3 — Kişisel Bilgiler (müzik + hafif kişisel)

### Karar — çizgi
Rosso müzik-odaklı kalır. **Alınır:** konum (şehir/ülke), ilgi/hobi (hazır etiket havuzu),
burç (birth_date'ten hesaplı), yaş, üniversite/meslek (tanıştırıcı hafif alanlar).
**ALINMAZ** (dating-app fazlası): boy, sigara, alkol.

### Veri modeli
`social_profiles` tablosuna eklenecek kolonlar:
- `city TEXT`, `country TEXT` (elle seçim)
- `lat NUMERIC`, `lon NUMERIC` (şehir koordinatı — mesafe için; **client'a GİTMEZ**)
- `university TEXT NULL`, `occupation TEXT NULL` (opsiyonel tanıştırıcı)
- `birth_date` **zaten var** (18+ CHECK, gizli) → burç bundan hesaplanır (ayrı kolon yok)

İlgi alanları (çoktan-çoğa):
```sql
CREATE TABLE public.profile_interests (
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  interest_key TEXT NOT NULL,   -- hazır havuzdan
  PRIMARY KEY (user_id, interest_key)
);
```

### Görünürlük & gizlilik
- **Public'e açık:** city, country, zodiac (hesaplı), age (hesaplı), interests, university, occupation.
- **ASLA client'a gitmez:** ham `birth_date`, `lat`, `lon`, `gender_pref` (mevcut disiplin).
- `social_profiles_public` view'ına eklenir: `city`, `country`, hesaplı `zodiac`, `university`,
  `occupation` (lat/lon HARİÇ). Burç ay+gün → 12 burç deterministik (SQL fonksiyonu).

### Mesafe
İki kullanıcının lat/lon'undan Haversine (km) — **server-side**. Profilde "~350 km uzakta"
(net km). Şehir koordinatı bazlı olduğu için şehir hassasiyeti (ev adresi değil) → düşük
mahremiyet riski. Ham koordinat asla sızmaz; yalnız hesaplı mesafe gösterilir/eşleşmeye
sinyal (ileride).

### İlgi havuzu (müzik-odaklı, Rosso kimliği)
Örnek: konser/festival, vinil/plak koleksiyonu, enstrüman çalma, müzik prodüksiyonu, DJ'lik,
plak dükkanı, canlı mekan, konser fotoğrafçılığı, kaset, film müziği... Kesin liste uygulama
sırasında `docs/design`'a göre kürat. (Makromusic Coffee/Beer/Tennis gibi genel de ekleyebilir
ama müzik ağırlıklı.)

### Onboarding + Ayarlar
Yeni alanlar onboarding sihirbazına (opsiyonel adımlar) + ayarlara (sonradan düzenleme) eklenir.

---

## 4. ALT-PROJE P4 — URL Güvenliği Sertleştirme

### Mevcut durum: temelde sağlam
- `/u/[username]` → `.ilike('username', ...)` parametrize (SQL injection kapalı).
- Her tabloda RLS; `social_profiles_public` block-filtreli + gizli kolonlar dışlanmış.
- `/messages/[id]` → RLS katılımcı değilse boş → notFound().
- RPC'lerde IDOR guard (auth.uid()).

### Sertleştirmeler
1. **Username format doğrulama** — route'ta regex (`^[a-z0-9_]{3,20}$`); geçersiz/aşırı uzun →
   DB'ye gitmeden notFound(). Ortak `isValidUsername` yardımcısı.
2. **UUID param doğrulama** — `[id]` route'larında (messages vb.) UUID değilse notFound()
   (gereksiz sorgu + hata gürültüsü önlenir). Ortak `isUuid` yardımcısı.
3. **Metadata/title** — `generateMetadata`'da username doğrulanmış haliyle kullanılır (Next.js
   zaten escape eder; düşük risk ama temiz).
4. **Tüm dinamik route taraması** — `[id]`/`[username]` parametreleri doğrulanmamış yer kalmasın.

### Test
Geçersiz username/uuid → notFound; injection denemesi → parametrize korur (regresyon testi).

---

## 5. Bu spec'e eklenen küçük kazanımlar (makromusic'ten)

### 5.1 Profil tamamlanma % (Profile Strength)
Profil ne kadar dolu (foto sayısı, bio, konum, ilgi, top içerik dolu mu). Kendi profilde
gösterilir, kullanıcıyı tamamlamaya teşvik. Hafif hesap (server-side veya client). Gamification
değil — nazik bir ipucu.

### 5.2 Müzik-odaklı profil prompt'ları (Profile Answers)
Kullanıcı 1-2 cümlelik müzik-prompt'ı doldurur. Örnek prompt havuzu:
- "Utanarak sevdiğim şarkı…"
- "Konserinde ağladığım/ağlayacağım sanatçı…"
- "Sabah 3'te dinlediğim…"
- "İlk aldığım albüm…"

Veri: `profile_prompts (user_id, prompt_key, answer TEXT≤200)`. Public'e açık. Profili
kişiselleştirir; makromusic "Profile Answers"ın Rosso-müzik uyarlaması.

---

## 6. Referans: makromusic ekran analizi (2026-07-09)

Makromusic = müzik-tabanlı sosyal/dating. Ekranlardan çıkarımlar:

| Makromusic özelliği | Rosso kararı |
|---|---|
| **Compatibility (sanatçı-merkezli keşif)** — "bu sanatçıyı dinleyenler", favori kolajı | ⏭️ **Gelecek faz** (Discover redesign). En güçlü fikir; taste verimiz sanatçı bazlı — çok uygun. Ayrı spec. |
| **Instant Matches** (aynı anda aynı şarkıyı dinleyenler) | ⏭️ Gelecek; canlı now-playing altyapısı gerektirir (bizde recently-played var, canlı değil) |
| **Listening Activity** (story tarzı now-playing şeridi) | ⏭️ Gelecek; now-playing gerekir |
| **Edit/Preview Profile** (foto grid, konum, ilgi, favori sanatçı/şarkı görselli, tür, son çalınan, platform) | ✅ P1+P3 ile örtüşüyor (doğrulama) |
| **Near me / By Gender / Most Listenings filtreleri** | ✅ Konum P3 ile gelir; filtreler Discover fazında |
| **Profile Strength %** | ✅ Bu spec §5.1 |
| **Profile Answers (prompt)** | ✅ Bu spec §5.2 (müzik-odaklı) |
| **Height/Smoking/Alcohol/University** | ❌ Boy/sigara/alkol ALINMAZ; university ✅ (hafif tanıştırıcı) |
| **Premium/Boost/Superlike/Token/Elite** | ❌ Para modeli — kapsam dışı (çok ileride) |
| **Verify profile** | ⏭️ Gelecek fikir (not) |

---

## 7. Uygulama sırası (her biri ayrı plan adımı)

1. **P1 Profil Birleştirme** (temel — diğerleri üstüne oturur)
2. **P2 Gizleme** (P1'in top bileşenine bağlanır)
3. **P3 Kişisel Bilgiler** (profile + onboarding + ayarlar + view)
4. **P4 URL Güvenliği** (bağımsız, paralel yapılabilir)
5. **§5 küçük kazanımlar** (P1/P3 ile birlikte veya sonra)

**Gelecek fazlar (bu spec'te DEĞİL):** sanatçı-merkezli keşif, canlı now-playing/instant match,
listening activity, gelişmiş Discover filtreleri, verify, premium.

---

## 8. Güvenlik & gizlilik özeti (değişmez kurallar)

- Ham `birth_date`, `lat`, `lon`, `gender_pref` → **asla client'a gitmez** (yalnız hesaplı
  age/zodiac/mesafe).
- `social_profiles_public` view → block-filtreli, gizli kolonları dışlar (mevcut disiplin korunur).
- Yeni tablolarda RLS: `auth.uid() = user_id`.
- Türetilmiş veri (top, son çalınan, dinleme yoğunluğu) SECURITY DEFINER RPC + IDOR guard;
  ham play_events client'a gitmez.
- Tam-ayna kararı: başkası zengin profili görür, ama yalnız kullanıcının GÖSTERMEYİ seçtiği
  (P2 gizleme) + public-güvenli veri.
