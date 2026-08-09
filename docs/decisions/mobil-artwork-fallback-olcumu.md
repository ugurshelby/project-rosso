# Mobil artwork fallback — ölçüm ve karar (FAZ 16.1)

> **Tarih:** 2026-08-09 · **Durum:** ölçüldü, karar verildi
> **Kaynak madde:** `docs/plans/mobil-app-yeniden-kurulum-plani.md` FAZ 16.1
>
> Plan bu maddeyi *"kök neden **ölçülmeli**"* diye işaretlemişti:
> *"web'in API rotaları Spotify'a canlı gidiyor. Mobilin aynı rotayı çağırması
> mı, yoksa cron backfill'e bırakması mı doğru — **karar ölçümden sonra**."*
>
> Bu belge o ölçümün sonucudur.

---

## İddia neydi

Plan FAZ 16.1: *"Artwork fallback fetch — web'de `/api/images/{artist,track,playlist}`
**var**, mobil bu yolu **hiç çağırmıyor** (ölçüldü: 0 kullanım)."*

Çağrı sayımı doğruydu. Ama "mobil çağırmalı mı" sorusunun cevabı,
sayımdan değil **veriden** çıkıyor.

---

## Ölçüm 1 — katalogda görsel doluluğu (canlı DB, 2026-08-09)

| Tablo | Toplam | Görselli | Oran |
| --- | --- | --- | --- |
| `artists` | 6.193 | 387 | **%6,2** |
| `tracks` | 31.694 | 5.760 | **%18,2** |
| `playlists` | 142 | 114 | **%80,3** |

Bu tabloya bakıp *"katalogun %94'ünde sanatçı görseli yok, acil backfill
gerekiyor"* demek kolaydı. **Yanlış olurdu.**

## Ölçüm 2 — kullanıcının GERÇEKTEN gördüğü yüzey

Asıl soru "katalogda kaç görsel var" değil, **"kullanıcının karşısına çıkan
satırların kaçında görsel var"**. Top-50 listeleri ölçüldü:

| Yüzey | Satır | Görselli | Oran |
| --- | --- | --- | --- |
| `recap_top_tracks` (alltime, 50) | 50 | 50 | **%100** |
| `recap_top_artists` (alltime, 50) | 50 | 50 | **%100** |

**Sonuç: kullanıcının gördüğü yerde görsel eksiği YOK.**

Genel orandaki boşluk, hiç dinlenmemiş ya da bir kez dinlenmiş **kuyrukta**
duruyor — bu satırlar hiçbir "en çok" listesine girmiyor. Görsel dolum
cron'u (migration 0147) zaten önceliği doğru kurmuş: çok dinlenen içeriği
önce dolduruyor.

---

## Karar

🚫 **Mobil `/api/images/*` rotalarını ÇAĞIRMAYACAK.** Üç gerekçe:

1. **Ölçülen ihtiyaç yok.** Gördüğü yüzeyde doluluk %100. Var olmayan bir
   sorun için istek altyapısı kurmak, bakım yükü ekler ve hiçbir şey düzeltmez.

2. **Rota mobil için erişilebilir değil.** `src/app/api/images/artist/route.ts`
   `requireAuth()` ile açılıyor — bu **çerez tabanlı** oturum. Mobil Supabase
   Bearer token kullanıyor; rota mobilden 401 döndürür. Çalıştırmak için
   ayrı bir kimlik yolu açmak gerekirdi.

3. **🔴 Rate-limit kırmızı çizgisi.** Bu rotalar cache boşsa **Spotify'a canlı
   gidiyor**. Hafızadaki ders: Spotify sınırı hız değil **hacim** (~400
   istek/gün) ve ceza **23,86 saat**. Bir liste ekranı 50 satır çizerken 50
   istek atarsa günlük bütçe **tek kaydırmada** biter. Web'de bunu sunucu ve
   `Cache-Control: max-age=86400` absorbe ediyor; mobilde her cihaz kendi
   isteğini atardı — aynı bütçeden.

### Bunun yerine ne var

- **Paket yolu:** `user_period_pkg` kapağı zaten taşıyor (migration 0214) —
  liste ile birlikte tek okumada geliyor, ek istek yok.
- **RPC yolu:** `recap_top_*` `image_url` döndürmüyor; orada `CoverArt`
  §3.7 **deterministik gradyanı** çiziyor. Boş gri kutu değil — aynı şarkı
  her zaman aynı kapağı alır.
- **Cron:** Görsel dolum cron'u (0147) kuyruğu arka planda dolduruyor.

### Ne zaman yeniden bakılır

Efendim bir ekranda **gerçekten** eksik kapak görürse. O zaman ölçü şu olur:
*hangi yüzeyde, hangi satırda, kaç tanesi?* — genel doluluk oranı değil.

---

## Ders

**Genel oran, kullanıcının gördüğü oran değildir.** `%6,2` rakamı acil bir
sorun gibi görünüyordu; kullanıcı yüzeyinde ölçünce `%100` çıktı. İki sorgu
arasındaki fark, gereksiz bir altyapı turu ile 23 saatlik bir Spotify cezası
riskini önledi.

Bu, hafızadaki *"ölçüme güven, kaynağa değil"* kuralının bir alt maddesi:
**doğru şeyi ölçtüğünden de emin ol.**
