# Platform Senkronizasyon — Karar Özeti (Efendim + Jarvis, 2026-07-02)

> **Durum: UYGULANDI ve CANLI** (2026-07-12 güncellemesi).
> Bu dosya, alınan KARARLARIN kaydıdır — mimarinin güncel hâli için
> [`reference/teknik-mimari-referansi.md`](../../docs/reference/teknik-mimari-referansi.md) ve koda bakın
> (`worker/app/cron/`: spotify_recently_played, playlist_refresh, ytmusic_history,
> ytmusic_liked, nightly_sync — hepsi Railway'de çalışıyor).
>
> **Not (2026-07-12 docs düzenlemesi):** Bu işin araştırma/plan/tasarım dosyaları
> (225 KB, 4.600+ satır) SİLİNDİ — iş tamamlandı, mimari `teknik-mimari-referansi.md`'de
> belgeli. Yalnız bu karar özeti korundu: Efendim'le alınan ürün kararlarının
> gerekçeleri koddan okunamaz.
>
> Account Data ZIP zenginleştirme kararları:
> [`vision/fikir-backlogu.md`](../../docs/vision/fikir-backlogu.md) madde 8

---

## 1. Spotify Recently-Played Sync — TEMEL İLKE NETLEŞTİ

**Öncelik sırası (Efendim'in kararı):** Veri kaybı önleme > ISRC toplama.
İkisi çakışmaz ama sıralama önemli: **asla kullanıcının dinleme verisini
kaçırmayacak şekilde tasarlanacak**, ISRC bunun doğal bir yan ürünü.

**Poll sıklığı stratejisi:** Sabit "günde 1" veya "saatte 1" gibi keyfi bir
sayı DEĞİL — **Spotify'ın bize verdiği gerçek günlük çağrı hakkına göre**
en güvenli/sık aralık seçilecek. Efendim: "Spotify bize 100 çağrı hakkı
veriyorsa günlük 100 bile yapılır, sorun yok." Yani kota tavanına yakın,
güvenli bir marj bırakarak maksimum sıklık hedefleniyor.

**Kanıtlanan veri kaybı riski (Jarvis'in DB sorgusu, Efendim'in kendi
verisiyle):**
- 2.328 günlük dinleme geçmişi, `date(played_at)` bazında gruplanmış.
- Medyan: 47 track/gün. Ortalama: 53.2. p90: 100. p99: 163. Maksimum: 274.
- **1.060/2.328 gün (%45.5) 50 track sınırını AŞIYOR.**
- Sonuç: "günde 1 kez `/recently-played` (limit=50) çek" stratejisi gerçek
  kullanıcı davranışında ciddi kayıp riski taşır — bu yüzden sabit düşük
  sıklık kabul edilemez, kota izin verdiği ölçüde sıklaştırılmalı.

**Açık soru (NotebookLM Tur 2'ye soruldu, cevap bekleniyor):** Spotify Web
API'nin Development Mode'da bize verdiği gerçek günlük/dakikalık çağrı
hakkı tam olarak kaç? Tur 1 cevabı "30 saniyelik rolling window, resmi
sabit sayı yok" demişti — bu, "kaç çağrı hakkımız var" sorusuna kesin
rakam vermiyor, Tur 2'de daha spesifik soruldu (saatlik/günlük pratik
güvenli üst sınır).

**`after` parametresi ile kayıpsız devam:** Tur 2 soru A2'de soruldu —
önceki çekimin son `played_at` değerini `after` parametresine vererek,
sık poll + `after` kombinasyonuyla teorik olarak sıfır kayıp mümkün mü,
yoksa 50 limiti her çağrıda mutlak bir tavan mı (yani `after` sadece
"nereden başla" bilgisi verir ama tek seferde yine max 50 döner ve
aradaki 51.-274. track'ler hiç dönmez mi) — bu netleşmeden kesin poll
sıklığı hesaplanamaz.

---

## 2. ISRC Stratejisi — Çok Kaynaklı, Kademeli

ISRC ikincil öncelik ama değerli: genre eşleme sisteminin matching kalitesini
(`worker/app/matching/matcher.py`) doğrudan güçlendiriyor — şu an ISRC katmanı
fiilen boş (bkz. [[genre-deezer-lastfm]] ile ilişkili önceki bulgu), var olan
kod altyapısı hazır ama beslenmiyor.

**Kaynaklar (öncelik sırasız, hepsi paralel değerlendirilecek):**

1. **Spotify `/recently-played` (canlı API):** `external_ids.isrc` döner
   (Tur 1'de doğrulandı, Şubat 2026'da kaldırılmaya çalışılmış, Mart 2026'da
   geri getirilmiş). Recently-played sync kurulunca organik/pasif olarak
   dolacak — kullanıcı ne kadar çok dinlerse kataloğun o kadarı ISRC kazanır.
2. **Deezer `/track/{id}`:** ISRC veriyor, canlı doğrulandı (`isrc:
   GBDUW0000059`). Zaten genre pipeline'da aktif kullanılan bir kaynak —
   proaktif olarak (kullanıcı beklemeden) ISRC toplamak için en hazır yol.
   Açık soru (Tur 2 B6): Deezer'ın ISRC kapsaması genre kapsamasıyla aynı
   oranda mı, yoksa bazı track'lerde tür verirken ISRC vermeyebiliyor mu?
3. **Apple Music API (MusicKit):** Efendim'in önerisi — "sanırsam Apple
   Music'te ISRC istenen şarkı için geliyordu." NotebookLM'e soruldu (Tur 2
   B4): hangi endpoint, hangi koşulda. **Apple Music resmi dokümantasyonu da
   NotebookLM'de mevcut** (Efendim teyit etti) — cevap doğrudan alınabilir.
4. **MusicBrainz:** Zaten genre pipeline'da 3. kaynak olarak kullanılıyor
   (`recording` endpoint). ISRC alanı var mı, henüz kontrol edilmedi (Tur 2
   B5'te soruldu).

**Uzun vadeli doğal dolma etkisi (Efendim'in gözlemi):** "Kullanıcı sürekli
şarkı dinleyecek, kendi kataloğu yavaş yavaş tüm ISRC'leri dolduracak, ileride
gelen kullanıcılar için ISRC çoğu track'te hazır olacak." — Bu, [[proactive-genre-enrichment-idea]]
memory kaydındaki "Heaps' Yasası / uzun kuyruk doygunluğu" mantığıyla birebir
aynı prensip, ama genre yerine ISRC için. İki fikir birbirini güçlendiriyor:
proaktif genre zenginleştirmesi zaten Deezer'dan track çekiyorsa, aynı
çağrıda ISRC'yi de yazmak neredeyse bedava ek kazanım.

---

## 3. Playlist Senkronizasyonu — ZIP (ilk) + API (sürekli) Hibrit

**Karar netleşti (Efendim: "zip ilk sefer sonra otomatik kullanıcı için
harika olur, güzel bir gelişme bu"):**

- **İlk senkron:** Kullanıcının ZIP'i (`AddedToPlaylist`/`RemovedFromPlaylist`
  event'leri, Account Data içinde — bkz. [[account-data-zip-zenginlestirme]])
  tüm geçmiş playlist yapısını ve içeriğini bir kerede kurar. Bu adım için
  ZIP zaten gerekli (kullanıcı export akışının bir parçası).
- **Sürekli/otomatik:** ZIP'ten SONRA kullanıcı **bir daha ZIP yüklemek
  zorunda kalmaz** — canlı Spotify API (`/me/playlists` + `/playlists/{id}/items`
  + `snapshot_id` ucuz değişiklik kontrolü, Tur 1 soru 10) periyodik olarak
  playlist durumunu güncel tutar.
- Bu, Spotify'ın audit log vermemesi sorununu (Tur 1 soru 9) pratikte çözüyor:
  ZIP geçmişi kapatır, API+snapshot_id diff geleceği kapatır. İkisi arasında
  boşluk kalmaz çünkü ZIP anından itibaren API devralır.

**Netleşen mimari sonucu:** Kullanıcıdan periyodik ZIP talebi YOK. ZIP sadece
onboarding'in (ilk kurulum) bir parçası.

---

## 4. YT Music — Auth Yöntemi Doğrulandı, Risk Derinliği Araştırılıyor

**1. Hangi authentication yöntemini kullanıyoruz — ÇÖZÜLDÜ (Jarvis, koddan kesin tespit, 2026-07-02):**

Rosso **zaten resmi Google OAuth 2.0 akışını** kullanıyor, cookie taklidi DEĞİL:
- `src/app/api/yt-music/connect/route.ts:31` — standart tarayıcı OAuth:
  `https://accounts.google.com/o/oauth2/v2/auth`, scope=`youtube.readonly`
  (resmi YouTube Data API v3 scope'u).
- `worker/app/services/ytmusic.py:34` — `YTMusic(auth=oauth_token_dict)` —
  `ytmusicapi`'nin `oauth.json` (resmi OAuth) modu, `browser.json` (cookie
  kopyalama) modu DEĞİL.

**Nüans (henüz netleşmedi):** Kimlik doğrulama resmi Google OAuth, ama
`ytmusicapi` kütüphanesi bu token'ı `YTMusic(auth=...)` ile YT Music'in
**resmi olmayan** iç endpoint'lerine (history, library — resmi YouTube Data
API v3'te bu endpoint'ler yok) erişmek için kullanıyor. Yani auth katmanı
güvenli/resmi, ama çağrılan endpoint'ler hâlâ ters mühendislik ürünü. Bunun
risk profilini nasıl değiştirdiği Tur 2 soru C8'de soruldu.

**2. Datacenter IP riski tam olarak ne kadar ciddi** — Tur 2 soru C8'de
   soruldu: resmi OAuth kullanıyor olmamız (yukarıda doğrulandı) riski
   azaltıyor mu, yoksa risk kaynağı tamamen "çağrılan endpoint'in resmi
   olmaması" mı (auth yönteminden bağımsız).

**3. Resmi YouTube Data API v3'ün history'e vekil olabilecek alternatifleri**
   — Tur 2 soru D10-D12'de soruldu (`liked videos` playlist'i, `activities.list`,
   kota hesabı). Not: scope zaten `youtube.readonly` olduğu için resmi API'ye
   geçiş/hibrit kullanım için ek scope istemeye bile gerek kalmayabilir.

**Playlist taşıma özelliği için ön değerlendirme (Efendim'in sorusuna
cevap):** **Evet, kesin yapılabilir.** Spotify tarafında engel yok
(`playlist-modify-*` scope eklemek yeterli, API zaten destekliyor — Tur 1
soru 8). YT Music tarafında hem `ytmusicapi` hem resmi API playlist
oluşturma/ekleme destekliyor (Tur 1 soru 9). Tek açık nokta: YT Music'te
hangi yöntemin kullanılacağı — yukarıdaki 3 maddenin cevabına bağlı.

---

## 5. Sonraki Somut Adımlar (sırayla)

1. **Jarvis:** Rosso'nun YT Music'te şu an hangi authentication yöntemini
   kullandığını koddan kesin tespit et (`worker/app/services/ytmusic.py`,
   `worker/app/routers/ytmusic_router.py`, ilgili TS tarafı).
2. **Efendim:** NotebookLM Tur 2 soru setini sor (Spotify günlük kota rakamı,
   `after` parametresi davranışı, Apple Music ISRC, MusicBrainz ISRC, YT
   Music auth risk derinliği, resmi API history alternatifleri).
3. **Birlikte:** Tur 2 cevapları + YT Music kod tespiti birleşince, üç
   alt-özellik (Spotify recently-played sync, playlist ZIP+API hibrit,
   YT Music toplu entegrasyon) için **brainstorming sürecine geçilecek**
   — project rules kuralı gereği, spec onayı olmadan implementasyon planı
   yazılmayacak.

---

## Hızlı Referans — Bugünkü Netleşen Kararlar (tek satırlık liste)

- Poll sıklığı: **saatlik + `after`/pagination (`next` alanı takip) — sıfır
  veri kaybı garantili, KESİNLEŞTİ (2026-07-02, Tur 2 sonrası).**
- ISRC: **MusicBrainz (`?inc=isrcs`) + Deezer önce (neredeyse bedava, mevcut
  genre pipeline çağrılarına ek parametre), Apple Music sonraya — KESİNLEŞTİ.**
- Playlist: ZIP sadece ilk kurulum, sonrası tamamen API — periyodik ZIP
  talebi yok.
- Playlist taşıma özelliği: teknik olarak mümkün, iki platformda da scope/API
  desteği var.
- YT Music: **auth yöntemi doğrulandı (resmi OAuth), iç sıralama KESİNLEŞTİ:
  (1) resmi YouTube Data API v3 ile "Beğenilen Videolar" (LL playlist, sıfır
  risk, 1 kota birimi/çağrı) → (2) ytmusicapi ile history/library okuma
  (throttle'lı, dikkatli) → (3) playlist yazma/oluşturma (en riskli, en son,
  ayrı değerlendirme).**

---

## Tur 2 Sonrası Netleşen Teknik Detaylar (2026-07-02)

### Spotify Poll — Sorun Tamamen Çözüldü

- Saatlik poll Development Mode'da (5 kullanıcı) rate limit'e hiç yaklaşmıyor
  (30sn rolling window, günde 120 istek toplamda — önemsiz).
- **Kritik çözüm:** `limit=50` her çağrıda mutlak tavan, ama yanıttaki `next`
  URL'i / `cursors.after` takip edilerek pagination yapılırsa bir saatte
  50'den fazla dinlenen track'ler de **sıfır kayıpla** çekilebilir. Örnek: 70
  şarkı dinlenmiş bir saatte → ilk çağrı 50 döner + `next` dolu → ikinci çağrı
  kalan 20'yi döner + `next` null → döngü biter.
- Token refresh (`accounts.spotify.com/api/token`) tamamen ayrı bir altyapı,
  Web API rate limit kotasını hiç etkilemiyor — saatlik yenileme güvenli.

**Uygulama notu:** `worker/app/jobs/` altına yeni bir modül (örn.
`recently_played_sync.py`) yazılırken pagination döngüsü (`next` alanı boş
olana kadar devam) baştan doğru kurulmalı — bu spec'in en kritik teknik
gereksinimi.

### ISRC — Üç Kaynak Doğrulandı, Hiyerarşi Netleşti

| Kaynak | Durum | Nasıl |
|---|---|---|
| **MusicBrainz** | Zaten pipeline'da kullanılıyor | `?inc=isrcs` parametresi eklemek yeterli, array döner |
| **Deezer** | Zaten pipeline'da kullanılıyor | `/track/{id}` zaten ISRC veriyor (önceden doğrulanmıştı); NotebookLM ek olarak *neden* güvenilir olduğunu açıkladı: ISRC, DDEX/telif dağıtımı için endüstri zorunluluğu, genre ise isteğe bağlı editoryal veri — **ISRC kapsaması genre kapsamasından çok daha yüksek** |
| **Apple Music** | Ayrı entegrasyon gerekir | Hem ID hem "artist+title" arama hem `filter[isrc]=...` (ters yönde de) destekliyor — güçlü ama Rosso'da Apple Music bağlantısının mevcut durumu ayrıca kontrol edilmeli |
| **Spotify recently-played** | Poll sync'iyle gelecek | `external_ids.isrc` (önceki turda doğrulandı) |

**Karar (Efendim, 2026-07-02):** Önce MusicBrainz + Deezer (bedavaya yakın,
mevcut kod yolunun ufak genişlemesi) — Apple Music ayrı, sonraki faz.

### YT Music — Auth Doğrulandı + Risk Ayrımı Netleşti

**Auth yöntemi (Jarvis, koddan kesin tespit + NotebookLM kod-imzası teyidi):**
`worker/app/services/ytmusic.py:34` — `YTMusic(auth=oauth_token_dict)` — dict/nesne
parametresi, **resmi OAuth deseni** (dosya yolu veya ham header/cookie DEĞİL).
`src/app/api/yt-music/connect/route.ts` standart Google OAuth 2.0 akışını
kullanıyor. **Rosso cookie taklidi kullanmıyor, zaten en güvenli auth yöntemini
seçmiş.**

**Ama nüans kritik:** Resmi OAuth "kimlik hırsızlığı" riskini sıfırlıyor,
**IP-bazlı bot tespitini SIFIRLAMIYOR.** Railway/AWS gibi datacenter IP'lerden
istek atmak hâlâ risk — Google/YouTube "Cloud Armor" trafiğin kaynağına ve
paternine bakıyor, OAuth'tan bağımsız.

**Risk ayrımı (GitHub issue'larıyla teyitli):** Okuma (history, arama) düşük
risk. **Yazma (playlist oluşturma/değiştirme, özellikle upload) yüksek risk**
— bilinen şikayetler var. Bu bilgi, YT Music içindeki iş sıralamasını belirledi.

**Resmi YouTube Data API v3 — beklenenden güçlü alternatif:**
- `channels.contentDetails.relatedPlaylists.likes` → "Beğenilen Videolar" (LL)
  playlist ID'si. YouTube ve YT Music **aynı veritabanını paylaşıyor** — YT
  Music'te kalp ikonuyla beğenilen şarkı otomatik burada da görünüyor. Tam
  "dinleme geçmişi" değil ama güçlü, %100 yasal bir zevk-profili sinyali.
- `activities.list?mine=true` → like/favorite/playlistItem/subscription/upload
  event'leri döner, **pasif dinleme logunu vermez** — "aktif etkileşim geçmişi"
  olarak düşünülmeli, Spotify recently-played'in birebir eşdeğeri değil.
- **Kota:** `playlistItems.list` çağrı başına sadece **1 birim.** Günlük
  10.000 birimlik ücretsiz kotayla **günde 10.000 kullanıcının** son 50
  beğenisini güvenle, banriski sıfır şekilde tazelemek mümkün.

**Karar (Efendim, 2026-07-02):** YT Music iç sıralaması:
1. **Resmi YouTube Data API v3** ile "Beğenilen Videolar" — sıfır risk, hemen
   başlanabilir, kota bol.
2. **ytmusicapi** ile history/library okuma — düşük risk ama resmi değil,
   throttle'lı (`yt_throttle.py` zaten var) dikkatli ilerlenir.
3. **Playlist yazma/oluşturma** (taşıma özelliğinin YT Music tarafı dahil) —
   en riskli, en son, ayrı ve temkinli değerlendirilecek.
