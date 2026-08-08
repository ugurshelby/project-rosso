# Spotify Wrapped2025 — Recap Geliştirme Rehberi

> Kaynak: `Wrapped2025.json` (Account Data ZIP) · Efendim örneği · 2025 yılı
> Karar spec: `docs/plans/02-zip-verisi-urune-baglama.md` → A13
> Ham dosya: `docs/platform-dev-docs/spotify zip/Spotify Account Data/Wrapped2025.json`

---

## Bu dosya ne için? Jarvis bu dosya ne için ben söyliyim gerisi boş asıl önemli olan benim söylediğim:

Bu dosyanın amacı spotify vrapped'in benim için 2025 yılında rossonun söylemediği ne söylediği, ve nasıl söylemiş olduğunu tespit edip bunun algoritmasını rossodaki veriler üstünden çıkartmak. Böylece her kulalnıcıya her yıl ve ay için yani seçili dönem için benzer şekilde bir iki bilgi daha verebilmek. Yani kendi sistemimize bir yakıt olması bu veri dosyasının. Başka birşey değil algoritmayı beslemek yani. Gerisini de buna göre değerlendir.

Spotify Wrapped **kullanıcıya gösterilmez**. Rosso Recap modülünü geliştirmek için
referans: Spotify hangi metrikleri seçmiş, Rosso'da ne var / ne eksik?

**İlke:** Wrapped kopyası değil; seçim mantığını öğren, Rosso dilinde uygula.

---

## B6 kararı — ✅ TAMAMLANDI (2026-07-29)

Efendim tüm blokları inceledi. Özet:


| Karar           | Ne                                                                                                                                     |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| ✅ Recap'e ekle  | Duygu profili, yıllık keşif, top vurgusu, sanatçı akış grafikleri, takıntı AHA, top albümler, tür çeşitliliği, dinleme dönemi metaforu |
| ✅ Motor girdisi | Popularity, explicit %, multilinguist skoru                                                                                            |
| ⛔ Atla          | Dinleme günü sayısı (301/365), fan yüzdeliği, fan leaderboard, kulüp metaforu                                                          |
| ✓ Zaten var     | Manifesto, streak, top listeler (isimli), soundscape, year matrix                                                                      |


Detay kararlar → `../plans/02-zip-verisi-urune-baglama.md` **§ A13**.

---



## Rosso Recap bugün (10 kart)


| #   | Kart              | Ne anlatıyor                          |
| --- | ----------------- | ------------------------------------- |
| 1   | Kapak             | Dönem + görsel                        |
| 2   | Manifesto         | Dakika · şarkı · sanatçı · baskın tür |
| 3–4 | Top sanatçı/şarkı | İsimli, görsel                        |
| 5   | Keşif arşivi      | En çok keşif yapılan **ay**           |
| 6   | Streak            | En uzun ardışık dinleme serisi        |
| 7   | Peak gün          | En yoğun gün + 3 şarkı                |
| 8   | Soundscape        | Saatlik dağılım                       |
| 9   | Yıl matrisi       | Yıllık poster                         |
| 10  | Plaket            | Kapanış                               |


---



## Efendim kararları — blok blok



### 1. Yıllık ölçek


| Alan                      | Değer     | Karar                                                  |
| ------------------------- | --------- | ------------------------------------------------------ |
| Toplam dakika/saat        | ~408 saat | ✅ Manifesto yeterli                                    |
| Dinleme günü (301/365)    | —         | ⛔ Gerek yok                                            |
| Streak                    | 122 gün   | ✅ Mevcut streak kartı                                  |
| #1 sanatçı %              | %6,9      | ⛔ Gerek yok                                            |
| `avgTrackPopularityScore` | 0,57      | ✅ **Motor girdisi** — mainstream vs niş kimlik sinyali |
| `percentListenedExplicit` | %18       | ✅ **Motor girdisi** — aynı eksende                     |




### 2. Top listeler


| Alan                         | Karar                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| Top 5 sanatçı/şarkı (isimli) | ✅ Rosso üstün — koru                                                                  |
| `topNPercentileFan`          | ⛔ Çöp                                                                                 |
| Top sanatçı/şarkı vurgusu    | ✅ **#1 daha öne çıksın** — dinleme saati yazılsın, diğer 4'ten görsel olarak ayrışsın |




### 3. Keşif


| Alan                         | Karar                                                                 |
| ---------------------------- | --------------------------------------------------------------------- |
| `numArtistsDiscovered` (114) | ✅ **Yıllık recap:** "bu yıl X yeni sanatçı / şarkı / albüm keşfettin" |
| Ay bazlı keşif kartı         | ✅ Koru — yıllık toplam **ek** olarak                                  |




### 4. Duygu profili — ⭐ öncelikli


| Duygu | Efendim % |
| ----- | --------- |
| Party | %32,7     |
| Love  | %25,8     |
| Sad   | %18,0     |
| Angry | %11,1     |


**Karar:** Çok önemli veri katmanı. Spotify'ın 4 pusulası:

1. **Kalibrasyon:** Rosso algoritmasını Wrapped 2025 değerleriyle test et (2025 özelinde başla)
2. **Recap UI:** Yıllık ve aylık recap'te "bu dönem dinlemenin %X'i party, %Y love…" göster
3. **Kimlik yönergesi:** Mevcut mood/enerji/kimlik kartlarına girdi

Kaynak: `play_events` + audio features — Wrapped JSON hedef tanımlar, kaynak değil.

### 5. Dinleme dönemi metaforu


| Alan                   | Değer               |
| ---------------------- | ------------------- |
| Spotify `listeningAge` | 41 (2000'ler early) |


**Karar:** Birebir kopyalama yok. Rosso dili: *"Sen 2010'ların insanısın"* /
*"Erken 2000'ler insanısın"* — "bu devrin adamı değilim" tonu, cheesy "DNA" yok.

**Şart:** Spotify'ın 2025'te neden 41 dediğini tersine mühendislik → her dönem için
uygulanabilir algoritma (`play_events` yıllık dağılımı).

### 6. Sanatçı yıllık akış grafikleri — ⭐

**Karar:** Top 5 sanatçı kartının **ardından** — her sanatçı için yıl boyunca
dinleme eğrisi:

- Top 5 şablonuyla uyumlu; istatistik yerine **görsel + isim + grafik**
- 5 kart dikey liste; yatay grafik alanı
- **Smooth akış** — 12 keskin sütun değil, yumuşak yükseliş/alçalış
- İsteğe bağlı: 5 sanatçı tek grafikte farklı renklerle karşılaştırmalı

Veri: `play_events` aylık aggregation. Wrapped `topArtistRace` referans/kalibrasyon.

### 7. Takıntı AHA kartı — ⭐

**Karar:** Yıllık recap'e özel yeni kart (veya streak genişletmesi):

- Artist / album / track için ayrı streak aranır
- **En ilgi çekici** olan gösterilir (en uzun ardışık değil her zaman en iyi:
"249 gün X sanatçı" > "34 gün üst üste" gibi)
- Örnek: "5 yıldır bu şarkıyı dinliyorsun"

Wrapped `insights` (TRACK/ARTIST_X_DAY_STREAK) kalibrasyon referansı.

### 8. Albümler

**Karar:** Top albümler **yıllık recap'te** olmalı. Aylık recap'te gerek yok.

### 9. Tür çeşitliliği

**Karar:** Manifesto'ya ekle — *"Bu yıl toplam X tür dinledin"* (ör. 233).
`absoluteChaosRankingScore` ayrı kart değil; bu satır yeter.

### 10–12. Çöp


| Blok                                | Karar                                               |
| ----------------------------------- | --------------------------------------------------- |
| Kulüp metaforu (`SOFT_HEARTS_CLUB`) | ⛔ Rosso'da taste vibe/kimlik kartları karşılığı var |
| Fan leaderboard (#37.008 TR)        | ⛔ Çöp — felsefeye aykırı                            |
| `multilinguistRankingScore`         | ✅ **Eşleşme/öneri motoru** girdisi                  |


---



## Gap tablosu (güncel)


| Metrik                      | Rosso | Karar                     | Öncelik    |
| --------------------------- | ----- | ------------------------- | ---------- |
| Toplam dakika               | ✅     | Koru                      | —          |
| Top listeler (isimli)       | ✅     | #1 vurgula + saat         | Yüksek     |
| Streak                      | ✅     | Koru                      | —          |
| Keşif (ay)                  | ✅     | + yıllık toplam           | Yüksek     |
| **Duygu profili 4'lü**      | ❌     | Recap + kalibrasyon       | **Kritik** |
| **Sanatçı akış grafikleri** | ❌     | Yıllık recap yeni kartlar | **Yüksek** |
| **Takıntı AHA**             | ❌     | Yıllık recap              | **Yüksek** |
| Top albümler                | ❌     | Yıllık only               | Orta       |
| Tür çeşitliliği             | ❌     | Manifesto satırı          | Orta       |
| Dinleme dönemi metaforu     | ❌     | Recap/Journey             | Orta       |
| Popularity + explicit       | ❌     | Motor girdisi             | Orta       |
| Multilinguist               | ❌     | Motor girdisi             | Orta       |
| Dinleme günü 301/365        | —     | ⛔ Atla                    | —          |
| Fan leaderboard / kulüp     | —     | ⛔ Atla                    | —          |


---



## Kullanım şartları


| Kural               | Açıklama                                                  |
| ------------------- | --------------------------------------------------------- |
| Kaynak değil, hedef | Metrikler `play_events`'ten üretilir; Wrapped kalibrasyon |
| Spotify UI yok      | Kullanıcı Wrapped görmez                                  |
| Faz kilidi          | Account Data ZIP (`Wrapped20XX.json`)                     |
| Cron                | Yeni kartlar `recap_refresh` payload'ına (`read.ts`)      |
| Yıllık vs aylık     | Albüm, takıntı AHA, sanatçı akış → yalnız yıllık          |


---



## Ham veri özeti (Efendim, 2025)

```
Toplam dinleme:     ~408 saat (24.490 dk)
Streak:             122 gün
Benzersiz sanatçı:  719 · şarkı: 1.256
Keşfedilen sanatçı: 114
Tür çeşitliliği:    233
Duygu:              party %32,7 · love %25,8 · sad %18,0 · angry %11,1
Explicit:           %18,0 · Popularity: 0,57
Dinleme yaşı (Sp):  41 (2000'ler early) — Rosso metaforu farklı olacak
Multilinguist:      6,45
```

