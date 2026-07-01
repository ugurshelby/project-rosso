# Genre Pipeline — Başlık Temizleme + Çapa (Tasarım)

**Tarih:** 2026-07-01
**Durum:** Onaylandı (Efendim)
**Kapsam:** worker/ genre enrichment pipeline

---

## 1. Amaç

Genre DNA sisteminde iki hedefli iyileştirme:

1. **Başlık temizleme** — feat.'li şarkıların Deezer track aramasında bulunamama
   sorununu çöz. Canlı testte 6 feat.'li örneğin 3'ü ham başlıkla bulunamadı,
   `(feat. X)` eki atılınca bulundu.
2. **Çapa (doğrulanmış kimlik)** — artist profili kör aramasının yanlış sanatçı
   bulmasını önle. Kör test: manifest → "Henrique & Juliano" (Brezilya müziği),
   BEGE → "Artista Desconhecido" (boş). Çapa: track aramasının döndürdüğü
   doğrulanmış sanatçı adı 3/3 doğru.

## 2. Kanıt (canlı testler, 2026-07-01)

| Test | Sonuç |
|------|-------|
| Kör artist araması (mevcut) | 3/3 yanlış sanatçı (manifest, BEGE, Yung Ouzo) |
| Çapa (track araması) | 3/3 doğru ana sanatçı (feat. dahil: Matmazel→Tanerman) |
| feat. başlık temizleme | 6'da 3 şarkı ham başlıkla bulunamıyor, temizlenince bulunuyor |
| `Alternatif` etiketi | 16'da 2 — ama Efendim tespiti: gerçek sinyal, hata DEĞİL |

## 3. Karar verilen kapsam dışı konular

- **`Alternatif` down-weight → YAPILMAYACAK.** Deezer'ın `Alternatif` etiketi
  gürültü değil, gerçek sinyal (Anıl Piyancı–Yağmurlar gerçekten alternatif havalı,
  Gazapizm–Kalbim Çukurda melankolik/alternatif). Track-level tür sanatçı önyargısını
  bastırır — sistemin temel felsefesi. Bastırmak değerli nüansı kaybettirir.
- **Grup/ikili adı ayrımı → YAPILMAYACAK.** Ayırıcılı ("&"/"x"/"V") adlar ~110 track
  (%1). Gerçek gruplar (Nick Cave & The Bad Seeds, AC/DC) ile geçici ikililer
  (Elyas & Taha, Farazi V Kayra) sistemle ayrılamaz. En güvenli hal: tek varlık say,
  bölme.
- **feat. dinleme kredisi → ERTELENDİ.** feat. sanatçısına dinleme atfı (Yung Ouzo'nun
  Matmazel'den kredi alması) taste/recap katmanının işi, genre pipeline'ının değil.
  İleride güçlü sistem kurulursa değerlendirilir.

## 4. Veri gerçeği (DB, 11.227 track)

- Her track **tek sanatçılı** (`artists[0]` = ana sanatçı). Çok-sanatçılı 0 kayıt.
- feat.'ler **title içinde** saklı: `"Spicy (feat. Post Malone)"` → `artists=["Ty Dolla $ign"]`.
- feat. parantezli: 342 track (%3). Ayırıcılı artist adı: 110 (%1).

## 5. Mimari

Mevcut yapıyı bozmadan, iki yeni yetenek eklenir. İzole, tek sorumluluklu birimler.

### 5.1 Yeni: `worker/app/services/title_clean.py`

Saf fonksiyon, tek sorumluluk:

```
clean_title(title: str) -> str
```

- Yalnızca `(feat...)`, `[feat...]`, ` feat. ...` eklerini sondan atar.
- feat. içermeyen başlığı **değiştirmez** (idempotent, güvenli).
- Bağımsız test edilir; başka modüle bağımlı değil.

### 5.2 `deezer_genre.py` — çapa döndürme

- `get_deezer_track_scored` şu an türü döndürüp track hit'inin `artist.name`'ini atıyor.
- Çapa'yı da döndüren bir yol eklenir: `(scored_genres, found_artist_name)`.
- Mevcut çağıranları bozmamak için yeni fonksiyon eklenir (örn.
  `get_deezer_track_scored_with_anchor`) VEYA dönüş genişletilir — uygulama sırasında
  en temiz, en az kırılganlık yaratan yol seçilir.

### 5.3 `genre_runner.py` — iki aşamalı arama + çapa aktarımı

**İki aşamalı arama (başlık temizleme):**
- Deezer ve Last.fm track aramaları **önce ham başlıkla** yapılır.
- Boş dönerse `clean_title` ile **bir kez daha** denenir.
- Ham başlık bulunursa (Spicy, Turkish Nightmare) hiç riske girilmez.

**Çapa aktarımı:**
- Deezer track hit'inden çapa (`found_artist_name`) yakalanır.
- `is_artist_match(artists[0], çapa)` doğrularsa çapa "güvenilir sorgu adı" olur.
- Boş/kısmi track için artist profili çağrılırken çapa `query_name` olarak geçer.

### 5.4 `artist_profile.py` — opsiyonel çapa parametresi

```
get_or_build_artist_profile(artist, client, http, lastfm_key, query_name=None)
```

- `query_name` verilirse: Last.fm/MB **artist sorguları** `query_name` (çapa) ile yapılır.
- `query_name` verilmezse: mevcut davranış (kör arama) — **geriye tam uyumlu**.
- **Cache anahtarı her zaman `normalize_artist_name(artist)` (DB adı = `artists[0]`).**
  Çapa sorgu adını değiştirir, cache kimliğini DEĞİŞTİRMEZ. Böylece "Yung Ouzo"
  araması cache'i bulur; profil "Tanerman" sorgusuyla doğru türü çeker ama
  "Yung Ouzo" başlığı altında saklanır.

## 6. Veri akışı

```
title, artists[0]
  → Deezer track (ham başlık) → boşsa clean_title ile tekrar → (türler, çapa_adı)
  → is_artist_match(artists[0], çapa_adı) → çapa güvenilir mi?
  → Last.fm track (ham → boşsa temiz başlık)
  → MusicBrainz recording
  → merge → track slots (3)
  → boş slot / boş track:
        get_or_build_artist_profile(artists[0], ..., query_name=çapa_adı_veya_None)
        (cache anahtarı: artists[0]; sorgu: çapa)
  → aile-süzme (are_related) → yaz
  → hiçbir şey yoksa lookup_failed
```

## 7. Test stratejisi (TDD)

Her adımda önce test, sonra uygulama.

- **`title_clean`:** feat. varyasyonları atılır (`(feat...)`, `[feat...]`, `feat.`);
  feat.'siz başlık değişmez; idempotent.
- **`deezer_genre`:** çapa döndürme — mock HTTP ile `found_artist_name` doğru döner;
  sonuç yoksa `(_, None)`.
- **`genre_runner`:** iki aşamalı arama (ham boş → temiz denenir, ham doluysa temiz
  denenmez); çapa `is_artist_match` geçerse profile `query_name` aktarılır, geçmezse
  aktarılmaz.
- **`artist_profile`:** `query_name` verilince Last.fm/MB sorgu adı değişir; cache
  anahtarı (`name_normalized`) DEĞİŞMEZ.
- **Regresyon:** mevcut 236 worker testi kırılmamalı.

## 8. Doğrulama

1. Worker test paketi (yeni testler + mevcut 236) yeşil.
2. Kilitli katalog + test track'lerle canlı doğrulama: manifest, Murda–Gece Gündüz
   (feat.), Tanerman–Matmazel, Taha–Geceye Yakışan Kadın.
3. Tam katalog açma kararı ayrı (bu spec kapsamı dışı).

## 9. Riskler

- **Kısa/yaygın isim (Taha):** çapa "eşleşti" dese bile kısa adda yanlış sanatçı
  olabilir. Kabul edilen risk: track araması genre buluyorsa eşleme uyumlu sayılır
  (Efendim kararı). Gerekirse tekil override ileride.
- **Çapa hiç bulunmayanlar (Farazi V Kayra):** track araması boş → çapa yok →
  mevcut kör arama + aile-süzme fallback zinciri devreye girer (davranış korunur).
