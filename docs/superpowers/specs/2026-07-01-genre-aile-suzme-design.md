# Genre Aile-Süzme — Tasarım

**Tarih:** 2026-07-01
**Branch:** feature/phase-5
**Bağlam:** Genre DNA sistemi (bkz. `2026-07-01-genre-dna-handoff.md`) canlı test edildi;
artist-level Last.fm tag'lerinin isim çakışmasıyla yanlış tür ürettiği tespit edildi
(manifest → "death metal", TumaniYO → "reggae"). Salt "≥2 kaynak" filtresi doğru
artist verisini de eledi (Yung Ouzo → drill/trap kayboldu, Cinderella boş kaldı).

## Sorun

Last.fm **artist** tag'i isim benzersizse altın (Yung Ouzo → drill, trap rap),
isim çakışması varsa zehir (manifest → 15 farklı sanatçının karışık tag'leri:
drum&bass, death metal, Turkish pop). MBID doğrulaması çürütüldü (canlı test:
temiz sanatçıda MBID yok, kirli sanatçıda MBID 15 kimlik birleşik).

Tek güvenilir ayırt edici sinyal: **track-level tür** (Deezer/Last.fm track,
MB recording — şarkı adıyla arandığı için isim çakışmasından bağışık). Artist
türü, track türüyle "aynı aile"deyse doğru kabul edilir.

## Çözüm: Track-tabanlı aile-süzme

Artist-level türler, track'in bulduğu türün ailesiyle çapraz doğrulanır.

### 1. Aile ilişkisi (`genre_normalize.are_related`)

`are_related(a, b) -> bool` — biri yeterli:
1. `a == b`
2. Parent zinciri: biri diğerinin parent'ı
3. Ortak kök: ikisi de aynı köke iner (drill & trap → hip-hop)
4. Cross-genre muafiyet: `a` veya `b` CROSS_GENRE kümesinde → her zaman True
5. Akraba haritası: GENRE_KINSHIP'te komşu

```python
GENRE_KINSHIP = {
    "pop":     {"r&b", "elektronik"},
    "r&b":     {"pop", "hip-hop", "soul"},
    "hip-hop": {"r&b", "pop"},
    "rock":    {"metal", "punk", "alternatif"},
    "metal":   {"rock"},
    "punk":    {"rock"},
    "folk":    {"country", "blues"},
    "blues":   {"jazz", "soul", "folk"},
    "jazz":    {"blues", "soul"},
    "soul":    {"r&b", "jazz", "blues"},
}
CROSS_GENRE = {"ambient", "instrumental", "film müzikleri", "experimental"}
```

Akraba haritası simetrik kontrol edilir (a→b veya b→a).

### 2. Boş slot doldurma (`genre_runner.fill_empty_slots`)

"≥2 kaynak" kuralı KALDIRILIR. Yeni kural:
- Track'in mevcut slot'ları "referans türler".
- Artist profilindeki her tür için: referans türlerden HERHANGİ biriyle `are_related`
  ise ekle; değilse ele.
- Cross-genre türler referanstan bağımsız kabul (are_related zaten True döner).
- Tekrar yasağı + max _TRACK_SLOTS korunur.

Sonuç:
- Yung Ouzo: track hip-hop + artist drill/trap (hip-hop kökü) → hip-hop, drill, trap ✓
- manifest: track pop + artist death metal (metal kökü, akraba değil) → sadece pop ✓
- TumaniYO: track hip-hop + artist reggae (akraba değil) → sadece hip-hop ✓

### 3. Boş track fallback (`genre_runner`)

Track hiçbir track-level kaynak bulamazsa (slots boş):
1. Deezer artist (difflib isim doğrulamalı, mevcut `is_artist_match`) → taban tür.
2. Taban bulunursa: bu taban "referans" olur, Last.fm artist türleri aile-süzülür.
3. Deezer artist yok/isim eşleşmez → `lookup_failed` (Last.fm artist TEK BAŞINA
   asla taban olamaz — çakışma riski).

### 4. Reddedilen alternatifler

- **MBID doğrulaması:** canlı test çürüttü (boş veya kirli MBID). Eklenmez.
- **Salt ≥2 kaynak:** doğru tek-kaynak (Last.fm) veriyi de eler. Kaldırılır.

## Test (TDD)

- `test_genre_normalize.py`: `are_related` — parent zinciri, ortak kök, kinship,
  cross-genre muafiyet, alakasız çift (pop vs death metal False).
- `test_genre_runner.py`: `fill_empty_slots` aile-süzme (drill/trap geçer,
  death metal elenir); boş track Deezer artist tabanı + aile-süzme.

## Etkilenen dosyalar

| Dosya | Değişiklik |
|-------|-----------|
| `worker/app/services/genre_normalize.py` | +GENRE_KINSHIP, +CROSS_GENRE, +are_related |
| `worker/app/pipeline/genre_runner.py` | fill_empty_slots aile-süzme; boş track Deezer tabanı |
| `worker/tests/test_genre_normalize.py` | +are_related testleri |
| `worker/tests/test_genre_runner.py` | fill_empty_slots + boş track testleri güncelle |
