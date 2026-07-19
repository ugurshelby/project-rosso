# ARŞİV — Genre DNA sistemi (2026-07-01 → 07-03)

> **Bu bir tarihçedir, otorite değildir.** Güncel gerçek:
> [`reference/teknik-mimari-referansi.md` §"Genre DNA sistemi"](../../docs/reference/teknik-mimari-referansi.md)
> ve koddadır (`worker/app/services/genre_*.py`, `artist_profile.py`).
>
> **Durum: TAMAMLANDI ve CANLI.** Genre kapsama %76,1 (8.883/11.692).
> Kalan 2.797'nin 2.606'sı bilinçli olarak "az track'li sanatçı" beklemesinde
> (isim çakışması koruması) — bug değil, tasarım kararı.
>
> Bu dosya, 9 ayrı plan dosyasının yerine geçer (2026-07-12 docs düzenlemesi).
> Planların kendileri silindi: hepsi tamamlanmış işin kalıntısıydı, checkbox'ları
> güncellenmemişti ve mimarinin kendisi zaten `teknik-mimari-referansi.md`'de belgeli.

---

## Neden bu kadar çok plan vardı

Genre, Rosso'nun en çok iterasyon gören sistemi oldu. Sebep: **Spotify genre vermiyor.**
Track seviyesinde tür bilgisi yok, artist endpoint'i Dev Mode'da 23 saatlik 429 kotasına
takılıyordu. Dış kaynaklara mecbur kaldık ve her kaynak kendi tuzağını getirdi.

## Kronoloji — ve her adımın SEBEBİ

| Tarih | Ne yapıldı | Hangi acıyı çözdü |
|---|---|---|
| 07-01 | **Artist genre profili** (`artists` tablosu, 30 gün TTL) | Track-seviyesi arama çoğu şarkıda boş dönüyordu; sanatçı seviyesinde veri var |
| 07-01 | **Başlık temizleme + çapa** | "X (feat. Y)" aramaları boş dönüyordu; ayrıca Deezer **yanlış sanatçı** buluyordu (Motive→Harp, Ceza→Brezilya) → çapa (anchor_id) ile isim doğrulaması |
| 07-01 | **Rate-limit dayanıklılığı** | 429'lar cron'u öldürüyordu → cooldown tablosu (DB-tabanlı, sleep yok) |
| 07-01 | **Artist fallback + aile süzme** | Last.fm artist tag'i **isim çakışmasına açık** ("manifest" Türk rapçi ≠ aynı adlı death metal grubu) → track-seviyesi tür "gerçeğin çapası", artist türü ancak akrabaysa eklenir |
| 07-02 | **lookup_failed backfill** | Erken başarısız olan track'ler kalıcı kilitlenmişti; profil sonradan dolunca otomatik geri kontrol |
| 07-03 | **Artist-merkezli tasarım** | Track-seviyesi Last.fm (0/21) ve MusicBrainz (4/21, 0 tag) **ÖLÜYDÜ** → akıştan çıkarıldı; değerleri yalnız artist seviyesinde |

## Kalıcı dersler (bunlar hâlâ geçerli)

**1. İsim çakışması en büyük düşman.** Aynı adlı iki sanatçı farklı türde olabilir.
Çözüm katmanlı: (a) Deezer çapası ile **ID doğrulaması** (isimle arama yapma),
(b) **aile süzme** — artist türü, track'in kendi türüyle akraba değilse elenir,
(c) **<5 track'li sanatçıda profil KURMA** (Mahmut Tuncer/Yıldız Tilbe koruması).

**2. Bir kaynağın "çalışması" ölçülmeden varsayılamaz.** Last.fm track araması canlıda
**0/21** döndü. MusicBrainz 4/21 buldu ama **0 tag** verdi — üstelik track başına 1 saniye
rate-limit bekletiyordu. İkisi de akıştan çıkarıldı.

**3. Kalıcı başarısızlık ≠ geçici bekleme.** İki ayrı işaret gerekti:
`genre_lookup_failed_at` (kalıcı, retry yok) ve `genre_pending_reason` (geçici, sanatçı
büyüyünce yeniden denenir). Tek işaretle biri diğerini yutuyordu.

## Şu anki mimari (özet — detay `teknik-mimari-referansi.md`'de)

```
Track (artist + title)
  ├─ Deezer track araması (2 aşamalı: ham başlık → temizlenmiş)
  │    └─ çapa: doğrulanmış Deezer artist.id
  ├─ Boş slot varsa → Artist profili (Deezer + Last.fm + MusicBrainz, 30 gün TTL)
  │    └─ AİLE SÜZME: track'in türüyle akraba olmayan artist türü ELENİR
  └─ Hepsi boşsa → genre_lookup_failed_at (kalıcı) veya
                    genre_pending_reason (sanatçı <5 track → geçici)
```

Çıktı: `tracks.genre_data` (jsonb: slots/weights/raw_scores/sources) + `tracks.genres` (dizi).
