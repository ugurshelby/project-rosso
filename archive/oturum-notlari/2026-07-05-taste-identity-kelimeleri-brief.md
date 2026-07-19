# Taste Identity Kelimeleri — Bağlam Brief (Cursor için)

> Amaç: FAZ P6.5 identity kelimelerini Efendim küratlü sabit set olarak tasarlayacak.
> Bu dosya Cursor'a verilecek bağlam: hangi sinyaller mevcut, tipleri ne, nasıl
> bağlanacak. **Kelimelerin kendisi Efendim'in kararı** — bu dosya yalnız ALTYAPI.
>
> İlke (Efendim, 2026-07-05): kelimeler CRINGE / basmakalıp olmayacak, doğal
> hissettirecek. Ton kararı: **elle küratlenmiş sabit havuz** (LLM üretimi DEĞİL).
> Estetik ilke (İlke 1): melankoli gibi kavramlar estetik/şiirsel olabilir ama
> klinik/negatif duygu ölçümü (Sad %X) profilde GÖSTERİLMEZ.

## 0. KATMANLI KİMLİK MİMARİSİ (Efendim kararı, 2026-07-05)

Identity **tek kelime havuzu DEĞİL** — müzik kimliğini farklı eksenlerde anlatan
ÇOK KATMANLI bir sistem. Her eksen FARKLI bir sinyal kümesinden beslenir (örtüşme
yok), her biri TEK kelime verir. Kullanıcı için birkaç eksen yan yana dizilir:
> **"Sadık · Rafine · Koleksiyoncu · Sinematik · Biriktiren"** (aynı şeyi 5 kez
> değil, 5 ayrı boyutta söylemek).

**6 AYRIK EKSEN** (Efendim'in 8 paradigması, örtüşenler yedirilerek sadeleşti:
Karakter→Davranışa, Kültürel Persona→Kürasyona). Her eksen bir VERİ KATMANINA bağlı
→ **katman sayısı = veri katmanı** (kimlik veriyle büyür; L1=0, L2=3-4, L3=6):

| # | Eksen | Ne anlatır | Beslendiği sinyal | Veri katmanı |
|---|---|---|---|---|
| E1 | **Davranış** | müziği nasıl tüketir + karakter hissi | exploration, shuffle, completion, intentionality, impatience | **L2** (hazır) |
| E2 | **İlişki** | müzikle kurduğu bağ (en doğal eksen) | evergreen/decay dengesi, tekrar oranı | **L2** (hazır) |
| E3 | **Ritüel** | dinleme ritmi/zamanı | peak_hour, gün ritmi, (L3: car detection) | **L2** (hazır) |
| E4 | **Zevk Profili** | zevkin biçimi | entropy, mainstream, genre diversity | **tür verisi** (katalog dolunca) |
| E5 | **Estetik Dil** | psikoloji yok, saf estetik | dominant_genre, (L3: daylist mood) | **tür + L3** |
| E6 | **Kürasyon/Persona** | müziği nasıl seçer + kültürel rol | (L3: curation_index, playlist sayısı) | **L3** (ZIP gelince) |

**Türkçe ≠ İngilizce (Efendim kararı):** Havuzlar birebir çeviri DEĞİL. Her dil kendi
kültürel estetiğine göre yazılır, aynı sinyali temsil eden İKİ AYRI kürasyon havuzu.
Örn: İçten≠Warm, Rafine≠Refined, İz Süren≠Seeker, Loş≠Atmospheric, Köklü≠Timeless.

**Efendim'in doldurduğu (Cursor'da):** her eksen için TR + EN kelime havuzu + "hangi
sinyal hangi eşikte hangi kelimeyi seçer" kural tablosu. Kod (P6.5 RPC) yalnız SEÇER.

### Efendim'in başlangıç kelime önerileri (eksen bazlı, genişletilecek)

- **E1 Davranış — KİLİTLENDİ (2026-07-05):** TEK baskın kelime. Öncelik sırası:
  exploration > completion > shuffle > intentionality. İlk "belirgin uç" kazanır
  (eşik dışına çıkan ilk sinyal). Hiçbiri belirgin değilse E1 boş.
  | Sinyal (öncelik) | Yüksek uç | Düşük uç | Eşikler |
  |---|---|---|---|
  | exploration (1) | **Keşfeden** (>0.45) | **Derin** (<0.15) | ← Efendim 0.09 = Derin |
  | completion (2) | **Sabırlı** (>0.65) | **Atlayan** (<0.35) | |
  | shuffle (3) | **Akışta** (>0.65) | **Yöneten** (<0.35) | Efendim 0.84 ama exploration önce kazandı |
  | intentionality (4) | (fallback) | | |
  EN havuzu (Efendim netleştirecek): Deep/Explorer, Patient/Skipper, Flowing/Steering.
- **E2 İlişki — KİLİTLENDİ (Efendim + Claude kürasyonu, 2026-07-05):**
  3 durum, isim-hali, evergreen dengesi + taze_tutku (son 6 ay ≥30 dinleme yeni şarkı) sinyaliyle:
  | Kelime (TR) | Kural | Anlam |
  |---|---|---|
  | **Sadık** | taze_tutku < 15 VE evergreen ağırlık payı ≥ %85 | Geçmişe bağlı, eskiyi korur |
  | **Gel Git** | taze_tutku ≥ 15 VE evergreen payı ≥ %70 | Kökü sağlam + yeniye açık (← Efendim: 67 taze, %92.8) |
  | **Hep İleri** | taze_tutku ≥ 40 VE evergreen payı < %70 | Sürekli yeni peşinde |
  EN havuzu (birebir çeviri DEĞİL, Efendim netleştirecek): Loyal / Ebb & Flow / Forward.
  ⚠️ ÇAKIŞMA NOTU: "Sadık" E1'de de var → toplu temizlikte tek eksene koy.
  taze_tutku SQL: `first_played_at > now()-6mo AND play_count >= 30`; evergreen payı:
  `sum(final_weight) FILTER (is_evergreen) / sum(final_weight)`.
- **E3 Ritüel — KİLİTLENDİ (2026-07-05):** gün-saati (Europe/Istanbul), atmosferik ton.
  Baskınlık eşiği %40; hiçbir dilim geçmezse "Daimi". Hafta boyutu YOK.
  | Kelime (TR) | Kural (dilim > %40) |
  |---|---|
  | **Şafakçı** | sabah (06-11) |
  | **Günortası** | öğle (12-16) |
  | **Alacakaranlık** | akşam (17-21) |
  | **Gece Kuşu** | gece (22-05) |
  | **Daimi** | hiçbiri > %40 (dengeli — ← Efendim: sabah27/öğle30/akşam30/gece13) |
  EN havuzu (Efendim netleştirecek, çeviri değil): Dawn / Midday / Dusk / Night Owl / Ever-On.
- **E4 Zevk TR:** eklektik, odaklı, geniş ufuklu, niş, popüler, sınır tanımayan, köklü
  **EN:** Eclectic, Focused, Niche, Mainstream, Wide-ranging, Genre-fluid
- **E5 Estetik TR:** loş, sıcak, sinematik, dokulu, analog, gece, şehirli, sade, yoğun, parlak
  **EN:** Cinematic, Warm, Textured, Intimate, Urban, Analog, Atmospheric, Dreamlike, Minimal, Luminous
- **E6 Kürasyon/Persona TR:** koleksiyoncu, küratör, arşivci, seçkinci, avcı, derleyici, gezgin, anlatıcı, gözlemci, yol arkadaşı
  **EN:** Collector, Curator, Archivist, Hunter, Crate Digger, Tastemaker, Explorer, Storyteller, Observer, Companion

## 1. Kelimeleri besleyen sinyaller (hepsi HAZIR, canlı hesaplanıyor)

Kaynak tablo: `user_taste_profile` (migration 0032). Efendim'in gerçek değerleri
(user_id `08850f96…`, canlı doğrulandı 2026-07-05):

| Kolon | Tip | Efendim değeri | Anlamı | Eşik önerisi (Efendim netleştirecek) |
|---|---|---|---|---|
| `intentionality` | numeric 0-1 | 0.2159 | clickrow÷toplam (bilinçli seçim) | yüksek >0.35? |
| `impatience` | numeric 0-1 | 0.1390 | fwdbtn÷toplam (ileri atlama) | yüksek >0.25? |
| `shuffle_reliance` | numeric 0-1 | 0.8353 | shuffle÷toplam | yüksek >0.6 = "akışa bırakan" |
| `completion_loyalty` | numeric 0-1 | 0.5929 | trackdone÷toplam | yüksek >0.6 = "sadık" |
| `peak_hour` | int 0-23 | 9 | en yoğun saat (Europe/Istanbul) | sabah 6-11 / öğle 12-16 / akşam 17-21 / gece 22-5 |
| `is_night_owl` | bool | false | gece(00-05) oranı >%15 | true = "gece kuşu" |
| `country_diversity` | int | 11 | distinct conn_country | yüksek >5 = "gezgin kulak" |
| `exploration_rate` | numeric 0-1 | 0.0913 | benzersiz÷toplam | DÜŞÜK = derin/tekrarcı, YÜKSEK = kaşif |
| `entropy` | numeric | (katalog dolunca) | tür çeşitliliği H=-ΣP·log₂P | yüksek = eklektik, düşük = odaklı |
| `mainstream_ness` | numeric 0-1 | (L3: 0.57) | ortalama global popülerlik | düşük = yeraltı, yüksek = popüler |
| `dominant_genre` | text | (katalog dolunca; şu an hip-hop/trap baskın) | `user_genre_vectors.dominant_genre` | tür-temelli kimlik |

**İki şerit dengesi** (`user_track_weights`, migration 0033): Efendim'de güçlü
evergreen (Madrigal/Elyas&Taha/Mavi) + güncel Şu An (Yung Ouzo/TumaniYO trap).
`is_evergreen` sayısı yüksekse "değişmeyen çekirdek" sinyali.

## 2. Efendim'in profil ÖRNEĞİ (kelime tasarımı için referans kişi)

- Baskın tür: **Türkçe melodik rap + trap** (güncel), evergreen'de melodik/duygusal
- **exploration 0.091** → sevdiğini tekrar tekrar dinleyen, YENİ peşinde koşmayan
- **shuffle 0.835** → kontrolü algoritmaya bırakan (ama havuz zaten sevdikleriyle dolu)
- **gündüz** dinleyici (gece kuşu DEĞİL)
- **completion 0.59** → şarkıları bitiren, sadık
- güçlü **evergreen** → yıllardır aynı çekirdeğe bağlı
- **11 ülke** → seyahatte de dinleyen

## 3. Mevcut (ESKİ) sistem — neyin DEĞİŞECEĞİ

`src/app/(dashboard)/taste/page.tsx` şu an sabit tablo kullanıyor
(`IDENTITY_NAMES`): "Gece Caz Gezgini", "Sabah İmprovizasyoncusu", "Öğle Dalga
Yolcusu"... → Efendim bunları ZORLAMA/cringe buluyor. YENİ sistem bunların yerini
alacak. Eski tablo = tür×kronotip kombinasyonu (çok kombinasyon → yapay).

## 4. Hedeflenen çıktı (DB'ye nasıl yazılacak)

`user_taste_profile` (migration 0032, HAZIR):
- `identity_words TEXT[]` → seçilen kelime/etiketler (deterministik kural tablosundan)
- `identity_blurb TEXT` → opsiyonel kısa açıklama cümlesi (Efendim isterse)

Deterministik kural = "hangi sinyal + hangi eşik → hangi kelime" tablosu. Bu tabloyu
Efendim Cursor'da yazacak; kod (P6.5 RPC) tabloyu uygulayıp `identity_words`'e yazacak.

## 5. Kısıtlar

- Kelime havuzu SABİT ve elle küratlü (LLM üretmez). Kod sadece SEÇER.
- Tür bağımsız kısım (exploration/shuffle/ritim/completion/gezgin) ŞİMDİ hazır.
- Tür bağımlı kısım (dominant_genre/entropy/mainstream) katalog %90 dolunca gelir →
  identity iki aşamada zenginleşebilir (L2 davranışsal → +tür).
- Estetik ilke: şiirsel evet, klinik/negatif duygu ölçümü hayır (İlke 1).

## 6. İlgili dosyalar

- Tasarım otoritesi: `docs/reference/sosyal-platform-kararlari.md` §1.8 (identity), §1.13 (davranışsal)
- Şema: `supabase/migrations/0032_taste_model_tables.sql`
- Motor: `0033_taste_track_weights_rpc.sql`, `0034_taste_behavioral_rpc.sql`
- Mevcut UI: `src/app/(dashboard)/taste/page.tsx`, `src/components/taste/identity-hero.tsx`
- Hafıza: `taste-davranissal-katman`, `taste-model-evergreen-iki-serit`, `taste-uc-katman-buyuyen-kimlik`
