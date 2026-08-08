# ISRC — Geçmişten Bugüne Tam Bağlam

> Efendim (2026-07-20): *"ISRC işi ile ilgili bilgi topla, geçmişten bugüne
> neler yaşadık, tüm bağlamı bir özetle."*
>
> Kaynak: `logs/` (17 gün), `project rules` «Ölçüme güven», worker kodu, **canlı ölçüm**.
> Bu belge referanstır — otorite değil. Karar verildiğinde `docs/plans/`'a
> plan yazılacak.

---

## 1. ISRC nedir, neden istedik

**ISRC** = her ses kaydının uluslararası tekil kimliği (ör. `TRABC2400123`).
Spotify'da, Apple'da, Deezer'da **aynı** kayıt aynı ISRC'yi taşır.

Rosso için değeri: **platformlar arası kesin eşleşme.** Kullanıcının
Spotify'daki şarkısıyla YouTube Music'teki aynı şarkıyı isim benzerliğiyle
değil, kimlikle eşleştirmek.

Bugünkü eşleşme hiyerarşisi (`worker/app/matching/matcher.py`):

```
1. URI/platform_id  → kesin
2. ISRC             → kesin  ← burası neredeyse hiç çalışmıyor
3. Fuzzy (isim+sanatçı) → tahmini, hatalı eşleşme riski
```

---

## 0. ✅ SONUÇ — iş kapandı (2026-07-21 ölçümü)

> Aşağıdaki bölümler **tarihsel kayıttır.** Bu belge "ISRC neden zordu"yu
> saklar; güncel gerçek burada:

| Alan | 07-20 sabahı | **07-21 06:18 UTC** |
|---|---|---|
| `isrc` | 333 / 28.781 = %1,16 | **24.917 / 28.783 = %86,6** ✅ |
| `duration_ms` | 110 = %0,4 | **24.588 = %85,4** ✅ |

Deezer-öncelikli `isrc_backfill` cron'u (5 dk) kuyruğu **~9 saatte** bitirdi:
70 `success` tur, ardından 201 ardışık `empty`. Kuyrukta bekleyen: **0**.
Ceza yok, elle müdahale yok — Efendim'in dört şartı da tuttu.

**Kalan iki kalıntı:** 3.752 track Deezer'da bulunamayıp damgalandı (bir daha
denenmez — katman-2 kararı bekliyor) · 114 track `spotify_id` NULL olduğu için
cron ölçütüne hiç girmiyor (07-10…07-12 yetim satırları).

---

## 2. Canlı durum (2026-07-20 ölçümü — tarihsel)

| Alan | Dolu | Oran |
|---|---|---|
| `spotify_id` | 28.667 / 28.781 | **%99,6** ✅ |
| `genres` | 26.269 / 28.781 | **%91,3** ✅ |
| **`isrc`** | **333 / 28.781** | **%1,16** 🔴 |
| `duration_ms` | 110 / 28.781 | %0,4 🔴 |

⚠ **Oran geriliyor.** 2026-07-12'de %2,5 (292/11.691) idi. ISRC sayısı
292→333 arttı ama katalog 11.691→28.781'e büyüdü. Yani **dolum hızı
katalog büyüme hızının çok gerisinde** — cron durduğu için fiilen sıfır.

---

## 3. Kronoloji — neler yaşadık

### Haziran: ISRC mimarinin merkezindeydi

- **06-18:** Worker'a ISRC/spotify_id önbelleği eklendi (`_MISS` sentinel)
- **06-19:** Playlist taşıma `migratePlaylist()` → **ISRC öncelikli** çözüm,
  `sync/diff.py` ISRC anahtarlı diff
- **06-20:** FAZ G.2 planlandı — "tracks ISRC lookup + kısmi eşleştirme"
- **06-22:** `search_track()` Spotify aramasından ISRC + metadata çekiyor

Bu dönemde ISRC **varsayılan strateji**ydi. Sorun: doluluk hiç artmadı.

### 07-11: NotebookLM raporu — ilk yanılma

Rapor iddia etti: *"`external_ids.isrc` Dev Mode'da da dönüyor, 50'lik
batch uç çalışıyor → 11.668 track = 234 istek."*

Kulağa mükemmel geliyordu. **Ama ölçülmedi, koda geçildi.**

Aynı gün ayrı bir ölçüm: `recently_played` ucunda **5/5 şarkıda
`external_ids=None`** — yani ISRC oradan hiç gelmiyor.

### 07-12: İki canlı ders aynı gün

**Ders 1 — batch uç yalanı (`project rules` «Ölçüme güven»):**
```
GET /v1/tracks?ids=a,b,c   → 403 Forbidden   (raporun iddiası)
GET /v1/tracks/{id}        → 200 OK          (gerçek)
```
Dev Mode'da toplu uç kapalıydı. Cron ilk turda patladı.

**Ders 2 — 403'ü çözerken daha büyük sorun (`project rules` «Ölçüme güven»):**
Tekil uca geçtim → **50 kat fazla istek** → cron 50 isteği arka arkaya attı
→ **Spotify uygulamayı 6,4 SAAT cezalandırdı.** Görseller ve zenginleştirme
de durdu.

Daha kötüsü: `catalog_backfill` **cooldown'ı hiç kullanmıyordu** —
429 yiyor, DB'ye yazmıyor, 10 dk sonra yine deniyor. Cezayı kendi kendine
besliyordu.

**Sonuç:** Efendim katalog cron'unu **aylığa** çekti (= fiilen durdurdu) ve
kararını verdi: *"ISRC işi zaten çok sıkıntılıydı, geçmişte de çok denedik
ama bir türlü olmadı. Ceza yemeyecek, yavaş da olsa en güvenli, en optimize,
en kapsamlı ve en kendi kendine işleyen hâlde yapılandırmak için **Fable 5**
kullanacağız."*

### 07-13: Yan temizlik

Duplicate index silindi (`tracks_isrc_idx` ≡ `idx_tracks_isrc`,
migration 0078).

### 07-20 (bugün): Efendim unuttuğunu fark etti

> *"Ah evet ISRC mimarisi, bak bu işi unutmuşum **ve sen de bana
> hatırlatmamışsın.**"*

Ders: hafızaya "hatırlat" yazmak yetmiyor; bekleyen işi gündeme getirmek
benim işim.

---

## 4. ⚠ Kod tabanında duran çelişki

`worker/app/pipeline/catalog_backfill.py` **kendi içinde tutarsız:**

- **Dosya başlığı (satır 11-12):** *"`external_ids.isrc` Development Mode'da
  DA dönüyor ve **batch endpoint** (`GET /v1/tracks?ids=`, 50'lik) çalışıyor
  → 11.668 track = 234 istek."* ← NotebookLM'in **yanlış** iddiası
- **Kod (satır 116-145):** tekil uçtan çekiyor, yorumda *"🔴 CANLI BULGU:
  toplu uç 403"* yazıyor ← **doğru** olan

Yani düzeltme yapılmış ama **eski iddia başlıkta kalmış.** Bu tam da
`artist_count` regresyonunun sınıfı: belge bir şey söylüyor, kod başka.
Yeni mimari kurulurken bu başlık temizlenmeli.

---

## 5. Bugün ISRC olmadan ne kaybediyoruz

**Kaybetmiyoruz sayılır — sistem ayakta:**
- Eşleşme önbelleği `tracks.id` üzerine kuruldu (FAZ YT-2), ISRC'siz çalışıyor
- `spotify_id` %99,6 dolu → platform içi eşleşme sağlam
- Tür zenginleştirme Deezer/Last.fm üzerinden %91,3'e ulaştı

**Kaybettiğimiz:**
- **Platformlar arası kesin eşleşme** → fuzzy'ye düşüyoruz (hatalı eşleşme
  riski: aynı isimli farklı kayıtlar, remix/live sürümler)
- `duration_ms` **%0,4** — neredeyse hiç yok. Bu ISRC turuyla birlikte
  gelecekti (aynı uçtan dönüyor).
- Albüm adı, çıkış yılı gibi zenginleştirmeler
- **Playlist taşıma** kalitesi — kod ISRC'yi önce arıyor, bulamayınca
  bulanık aramaya düşüyor

---

## 6. Fable 5 turunda ölçülecekler (Efendim'in isteği)

> *"ISRC bence hâlâ değerli. ISRC kullanarak bir şarkının/albümün/artistin
> **nelerine ulaşabiliyoruz**, **hangi kaynaklardan neler geliyor** — bunu
> da denemek lazım."*

Yani ISRC'yi bir **anahtar** olarak kullanıp hangi servisten ne geldiğini
**ölçerek** çıkar: Deezer, MusicBrainz, Last.fm, Apple, Spotify.

Fikir zaten vardı: ISRC ile Deezer'da kesin arama — kanıt testi bekliyor.

---

## 7. Tasarım şartları (Efendim'in sözleri, bağlayıcı)

- **Ceza yemeyecek** ← en önemlisi
- Yavaş olabilir
- En güvenli · en optimize · en kapsamlı
- **Kendi kendine işleyen** (elle müdahale gerekmeyecek)

### Kod tarafı zaten korumalı (2026-07-12, commit 01e7c9c)

Cron bugün açılsa bile:
- İstekler arası **250ms gecikme**
- **Devre kesici** bağlı (bloklu isek token bile alınmıyor)
- 429'da cooldown **DB'ye yazılıyor**

Yani bekleme "kod hazır değil" diye değil, **mimari kararı verilmediği**
için sürüyor.

---

## 8. Açık sorular (plan yazılmadan önce)

1. **ISRC'yi nereden alacağız?** Spotify tekil uç tek kaynak mı, yoksa
   MusicBrainz/Deezer gibi ücretsiz ve limitsiz kaynaklar öncelikli mi?
2. **28.448 eksik track için kaç istek?** 250ms geçitle tekil uçtan
   ~2 saat kesintisiz istek demek. Kabul edilebilir mi, yoksa günlük
   kotalı kademeli dolum mu?
3. **Öncelik sırası:** tüm katalog mu, yoksa önce **çok dinlenen** track'ler
   mi? (Playlist taşımada asıl fark yaratan onlar.)
4. **`duration_ms` aynı turda mı?** Aynı uçtan geliyor, ayrı tur israf olur.
5. Dev Mode kısıtı kalkabilir mi? (Spotify'a extended quota başvurusu —
   toplu uç açılırsa istek sayısı 50 kat düşer.)

---

## 9. İlgili kayıtlar

- project rules **§1.5** (kaynağa değil ölçüme güven) — ISRC batch vakası oradan
- project rules **§1.6** (rate-limit: platformu asla dürtme) — 6,4 saat cezası
- `worker/app/pipeline/catalog_backfill.py` — ⚠ başlığı yanlış, kodu doğru
- `worker/app/matching/matcher.py` — ISRC eşleşme hiyerarşisindeki yeri
- Railway: "Katalog Dolgu Cron'u" (`0458c728-…`), aylık, son çalışma
  2026-07-12 (`blocked`)
