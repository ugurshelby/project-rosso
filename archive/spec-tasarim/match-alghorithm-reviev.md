# Rosso Matching Algoritması — Çoklu Model İncelemesi

> Rosso sosyal eşleşme motorunun (`pair_match_score`, `build_match_batch`) mevcut durumu ve iyileştirme önerileri. Her bölüm bağımsız bir model perspektifidir; en sonda **Genel Kapsam** sentezi yer alır.

**Üretim motoru:** `supabase/migrations/0044_social_match_engine_rpc.sql` (+ `0051` null guard, `0049` okuma RPC).  
**Not:** `src/lib/vibe-cards/match.ts` kişi-kişi eşleşmesi değil; Vibe Kartı arketip seçicisidir.

## İçindekiler

| # | Model | Odak |
|---|-------|------|
| 1 | Gemini 3.1 Pro | Mimari yeniden yapılandırma, latent space, niyet katmanı |
| 2 | Chat GPT | Sohbet potansiyeli, genre graph, Taste DNA Timeline |
| 3 | Claude Opus 4.8 | Spec↔kod uçurumu, bug'lar, ölçeklenebilirlik, A/B |
| 4 | GPT-5.6 Terra | Rosso'ya özgü sinyaller: journey, ISRC, playlist, recap |
| 5 | GPT-5.3 Codex | Implementasyon, performans, pgvector/HNSW geçiş planı |
| 6 | Grok 4.5 | Ürün/UX, retention, dating vs müzik arkadaşı |
| 7 | Claude Sonnet 5 | ML/istatistik: hybrid CF, z-skoru, bandit, offline metrik |
| 8 | [Genel Kapsam — Sentez](#genel-kapsam--sentez-ve-öneriler) | Tüm modellerin birleşik değerlendirmesi |

---

## Gemini 3.1 Pro
Mevcut durum raporunu incelediğimde, kağıt üzerinde mantıklı görünen ama pratikte çuvallamaya çok müsait bazı tasarımsal hatalar ve eksiklikler göze çarpıyor. %40 şarkı örtüşmesi gibi metrikler, gerçek dünya verisiyle buluştuğunda sistemi tıkayacaktır. Sistemi klon yaratma motorundan çıkarıp, gerçek bir keşif algoritmasına dönüştürmek için modeli yeniden yapılandırmamız gerekiyor.

İşte mevcut algoritmaya yönelik şüpheci eleştirilerim ve daha iyi bir sistem için pratik önerilerim:

1. Şarkı Örtüşmesi Darboğazı (The Sparsity Problem)
Tam şarkı eşleşmesine %40 ağırlık vermek büyük bir hata. Müzik kütüphaneleri devasa, kullanıcı alışkanlıkları ise dağınıktır. İki kişinin spesifik olarak aynı track ID'sini dinlemesi, özellikle niche türlerde istatistiksel olarak çok nadirdir.

Sorun: Bu durum seni sürekli ana akım (mainstream) dinleyenleri eşleştirmeye itecek, bağımsız (indie) dinleyiciler için Cold Start problemine yol açacaktır.

Çözüm: Exact Match (Birebir Eşleşme) yerine Latent Space Similarity (Gizli Uzay Benzerliği) kullan. Şarkıların sadece ID'lerini değil, audio features (akustik özellikleri, BPM, enerji vb.) vektörlerini karşılaştır. Benzer vibe'a sahip ama farklı şarkıları dinleyen insanlar aslında yüksek uyumludur. Nadir ortak şarkılar (TF-IDF mantığı) sadece Icebreaker (Buz kırıcı) olarak kullanılmalı, ana skorun %40'ını oluşturmamalı.

2. Klonlama Değil, Tamamlayıcılık (Asymmetric Matching)
Algoritman şu an insanların "kendi kopyalarını" bulması üzerine kurulu. Sosyal dinamiklerde bu her zaman iyi çalışmaz.

Yenilikçi Yaklaşım: Symmetric Matching yerine Asymmetric Matching (Asimetrik Eşleşme) dinamiklerini dahil et. Örneğin, behavioral profile içinde biri "Keşifçi" (yeni müzik arayan, high entropy), diğeri ise belli bir türde "Uzman/Niş" ise, bu iki kişi birbirini tamamlar. Keşifçi olan kişi, uzmanın derin arşivinden beslenmek isteyecektir. Bu zıtlıklara ekstra boost ver.

3. Jaccard Overlap Çok İlkel (Semantic Search)
Kısa vade planında ilgi alanları için Jaccard Overlap (Kesişim/Birleşim) önermişsin. Bu fazlasıyla düz mantık.

Pratik Çözüm: "Sinema" ve "Film Festivalleri" etiketleri Jaccard algoritmasında eşleşmez ama anlamsal olarak aynıdır. Bunun yerine, ilgi alanları ve Prompt cevapları için basit bir Text Embedding (Metin Gömme) modeli kullanarak Cosine Similarity (Kosinüs Benzerliği) ölç. Böylece "gece yürüyüşü" yazan biriyle "ıssız sokaklar" yazan birini anlamsal olarak eşleştirebilirsin.

4. Coğrafya "Soft Boost" Olamaz (Hard Constraints)
Mesafe filtresini kısa vadede "soft boost" (hafif itki) olarak planlamışsın. Uygulamanın nihai amacı kullanıcıların dijitalde kalması mı yoksa fiziki olarak bir araya gelmesi mi?

Gerçeklik Testi: Eğer bu insanlar tanışıp konsere/kahveye gidecekse, mesafe bir Geospatial Hard Filter (Kesin Coğrafi Filtre) olmalıdır. 1000 km uzaktaki %99 müzik uyumu, 10 km yakındaki %75 uyumdan daha değersizdir (sadece chat uygulaması yapmıyorsan). Bunu skorlamadan önce bir Pre-filtering (Ön Filtreleme) adımı olarak HNSW veya PostGIS ile çözmelisin.

5. Sosyal Yorgunluk (Algorithmic Fatigue)
Günlük 5 eşleşme sınırı güzel bir Scarcity (Kıtlık) taktiği. Ancak havuz daraldığında aynı tür profilleri üst üste göstermek kullanıcıyı yorar.

Çözüm: MMR (Maximal Marginal Relevance) algoritmasını kesinlikle entegre et. Günlük 5 kartın 3'ü yüksek skorlu ve benzer (exploitation), 2'si ise tamamen farklı türlerden veya farklı eşleşme mantığından gelen "sürpriz" (exploration) kartlar olmalı. Bu, sistemin sıkıcılaşmasını engeller.

Toparlamak gerekirse: Şu anki mimari Deterministic (Belirleyici) ve kural tabanlı kurgulanmış; bunu daha Probabilistic (Olasılıksal) ve anlamsal bir yapıya geçirmen şart. %40 şarkı ağırlığını düşürüp, tür ve akustik benzerliğe odaklanmak çok daha sağlam sonuçlar verecektir.

Hem dijital etkileşimi (ortak playlist yapma) hem de fiziksel buluşmayı (konsere gitme) tek bir yapıda çözmek istiyorsan, statik bir ağırlıklandırma formülü çöker. Sisteminin bağlama göre şekil değiştiren, Dynamic Weighting (Dinamik Ağırlıklandırma) kullanan esnek bir mimariye geçmesi şart.

En iyi, makul ve esnek algoritma tasarımı için sistemi dört katmana ayırmalısın.

1. Niyet Katmanı (Intent Routing & Hard Filters)
Kullanıcıların ne aradığını tahmin etmeye çalışma, onlara sor. Profilde veya eşleşme ekranında "Şu anki modun ne?" gibi bir State (Durum) tut. Bu durum, algoritmanın filtreleme mantığını anında değiştirir.

Fiziksel Niyet (Konser arkadaşı/Kahve): Geospatial Hard Filter devreye girer. Mesafe belirli bir kilometrenin (örn. 50 km) üzerindeyse, müzik uyumu %100 olsa bile eşleşme havuzuna alınmaz.

Dijital Niyet (Müzik keşfi/Sohbet): Mesafe filtresi tamamen devre dışı bırakılır (Weight = 0). Tür ve davranış benzerliği maksimize edilir.

2. Çekirdek Skorlama Motoru (Core Similarity Engine)
Mevcut %40'lık Exact Match (birebir şarkı eşleşmesi) mantığını çöpe at. Müzik zevki spesifik parçalardan çok, akustik his ve sanatçı kümelerinden oluşur.
Bileşen,Yeni Ağırlık,Teknik Yaklaşım
Acoustic Vibe (Akustik His),%40,"Şarkıların Audio Features (Spotify API: valence, energy, danceability) ortalamalarını bir Latent Space (Gizli Uzay) vektörüne çevirip Cosine Similarity ile karşılaştır."
Artist & Genre Cluster (Sanatçı/Tür Kümesi),%35,"Birebir şarkı yerine, sanatçıların ve dinlenen alt türlerin örtüşmesine bak. İki kişi farklı track dinlese de aynı indie-rock alt dalındaysa yüksek puan alır."
Behavioral Asymmetry (Davranışsal Tamamlayıcılık),%15,"Zıt kutupları eşleştir. Biri High Entropy (sürekli yeni müzik keşfeden), diğeri Low Entropy (belli bir listeye sadık) ise onlara bir Complementary Boost (Tamamlayıcı İtki) ver."
Semantic Interests (Anlamsal İlgi Alanları),%10,Jaccard yerine profildeki etiketleri ve Prompt metinlerini Text Embeddings modelinden geçirerek anlamsal yakınlıklarına bak.

3. Seyreklik Problemini Aşmak (Overcoming Sparsity)
Sistem yeni kullanıcılarla dolduğunda veya niş dinleyiciler geldiğinde veri çok seyrek (sparse) olacaktır.

Collaborative Filtering (İşbirlikçi Filtreleme): "Bunu dinleyenler şunları da dinledi" mantığını kullanıcı seviyesine çek. A kişisi ve B kişisi eşleşip anlaştıysa, A'nın dinlediği ama C'nin bilmediği bir sanatçı üzerinden A ve C'yi "potansiyel zevkdaş" olarak skorla.

Multi-Channel Retrieval: Herkesi herkesle kıyaslamak (Full Scan) veritabanını yorar. pgvector veya HNSW kullanarak önce tür/vibe vektörleri en yakın 200 kişiyi havuzdan çek (Candidate Generation), sonra yukarıdaki detaylı skoru sadece bu 200 kişi için hesapla (Scoring).

4. Buz Kırıcılar (The UI Illusion / Icebreakers)
Algoritmanın matematiği ile kullanıcının ekranda gördüğü hikaye farklı olmalıdır. Birebir nadir şarkı eşleşmeleri (Rare Track Match) skorun büyük kısmını oluşturmamalıdır, ancak ekranda en büyük yeri kaplamalıdır.

Sistem, TF-IDF mantığı ile genel havuzda çok az dinlenen ama bu iki kişinin ortak dinlediği spesifik bir track veya sanatçı yakalarsa, bunu skora sadece ufak bir bonus olarak eklesin.

Ancak UI tarafında kartın ortasına devasa bir "İkiniz de [Nadir Sanatçı] dinliyorsunuz!" ibaresi koysun. Bu, kullanıcılarda algoritmanın onları "ruhen" anladığı illüzyonunu yaratır ve sohbete başlama bariyerini sıfıra indirir.

Bu esnek yapı hem veri darboğazlarını çözer hem de kullanıcıların anlık niyetlerine adapte olur.

---

## Chat GPT
Bence şu anki mimarinin en güçlü yanı doğru temele oturmuş olması: "insanları müzik kimliği üzerinden tanıştırıyoruz." Çoğu uygulamanın yaptığı hata onlarca sinyali aynı anda kullanıp algoritmayı gürültüye boğmak. Sen önce en güçlü sinyali seçmişsin.

Ama uzun vadede dünyanın en iyi müzik eşleşme sistemi olmak istiyorsanız, ben algoritmayı tek skor yerine çok katmanlı bir karar sistemi haline getirirdim.

Öncelikle temel prensip

Ben olsam eşleşmeyi şu soruya göre tasarlardım:

"Bu iki kişi gerçekten sohbet etmeye başlarsa konuşacak bir şeyleri olur mu?"

Bu soru "aynı müziği dinliyorlar mı?"dan farklı.

Spotify Blend aynı müziği ölçüyor.

Dating app ise sohbet ihtimalini ölçmeli.

1) Taste Similarity ≠ Compatibility

Şu an:

Taste Similarity
↓

Match Score

Ben olsam:

Taste Similarity
↓

Conversation Potential

↓

Compatibility

↓

Final Score

Yani aynı şarkıları dinlemek yeterli değil.

Örnek:

Kullanıcı A

Radiohead
Pink Floyd
Massive Attack

Kullanıcı B

Radiohead
Pink Floyd
Massive Attack

%98

Ama ikisi de içine kapanık.

Kimse yazmıyor.

Başka örnek

A

Arctic Monkeys
Lana

B

The Strokes
Phoebe Bridgers

Benzerlik %70.

Ama ikisi de

gece dinliyor
konser seviyor
playlist yapıyor
discovery yüksek

Muhtemelen sohbet edecekler.

Yani

Taste Similarity

ile

Conversation Probability

ayrı şey.

2) Ortaklık yerine Tamamlayıcılık

Bu bence en büyük eksik.

Şu an algoritma ödüllendiriyor:

same
same
same
same

Ama insanlar bazen

yakın ama aynı olmayan

kişilerle daha iyi anlaşır.

Örneğin

Progressive Rock

↓

Shoegaze

↓

Dream Pop

Bunlar aynı değil.

Ama komşu.

Yani genre cosine yerine

Genre Graph kullanılabilir.

Rock

 ├── Indie

 │

 ├── Shoegaze

 │

 ├── Dream Pop

 │

 └── Slowcore

Böylece

Shoegaze

↓

Dream Pop

ceza almaz.

3) Rare Taste çok daha önemli

Şu an rare artist sadece chip olarak kullanılıyor.

Ben bunu skorun içine koyardım.

Mesela

Taylor Swift

ortak dinlemek

puan getirmesin.

Ama

Agalloch

ortaksa

çok büyük bonus.

Bunun için klasik IR yöntemi:

IDF

idf = log(N / df)

Ne kadar az kişi dinliyorsa

o kadar değerli.

Bu inanılmaz fark yaratır.

4) Taste Depth

Bence eksik.

Şu an

same artist

var.

Ama

artist depth

yok.

Örnek

Adam

Coldplay

sadece Yellow.

Diğeri

Coldplay

120 şarkı.

Aynı sanatçı görünmesine rağmen

zevk aynı değil.

Depth score eklenebilir.

5) Music Journey

Rosso'nun en büyük avantajı bence bu.

Senin zaten

Musical Journey

modülün var.

Onu eşleşmeye katardım.

Örneğin

İki kişi

aynı evrelerden geçmiş.

2018 EDM

↓

2020 Indie

↓

2022 Jazz

↓

2025 Ambient

Bu çok güçlü sinyal.

İnsanlar

"aynı hikayeyi"

yaşamış oluyor.

6) Emotional Profile

Bu bence oyunun kurallarını değiştirir.

Şarkılar

duygusal eksenlere ayrılır.

Örneğin

Spotify Audio Features

Last.fm tag

MusicBrainz

ile

melancholic

energetic

nostalgic

aggressive

hopeful

romantic

vektörü çıkar.

Sonra

iki kişi

aynı duygu uzayında mı?

bakılır.

Bu

genre'dan daha önemli olabilir.

7) Discovery Personality

Şu an discovery oranı var.

Ama bunu karaktere çevirmek daha güzel.

Mesela

Collector

Explorer

Loyalist

Mainstream

Archivist

Trend Hunter

Album Person

Playlist Person

Bunlar

eşleşmeye girebilir.

8) Complementary Discovery

Bir kişi

çok keşifçi.

Diğeri

az.

Bu kötü değil.

Hatta güzel.

Çünkü

biri diğerine

müzik gösterebilir.

Bazı özellikler

benzer olmalı.

Bazıları

farklı olmalı.

9) Serendipity

Bence kritik.

Her gün

5 kişinin

5'i de

%97

olmamalı.

Bir tanesi

wild card

olmalı.

Spotify bunu yıllardır yapıyor.

Örneğin

4 kişi

yüksek skor

+

1 kişi

beklenmedik ama ilginç
10) Explainability

Bence Rosso'nun en büyük silahı olabilir.

Kartta

%91

yerine

Bu kişi sana neden önerildi?

✓ Aynı gece dinleme alışkanlığı

✓ İkiniz de Sigur Rós'u yıllardır dinliyorsunuz

✓ Tür geçişleriniz benziyor

✓ İkiniz de albüm odaklısınız

✓ Son 6 ayda ambient'e yönelmişsiniz

İnsanlar algoritmaya güvenmeye başlar.

11) Learning System

En büyük eksik bu.

Algoritma kullanıcıdan öğrenmeli.

Örneğin

Sen

Pass

Pass

Pass

Pass

Like


dedin.

Model öğrenmeli.

Demek ki bu kullanıcı

Shoegaze severlerden hoşlanıyor

ama

Metal severleri geçiyor.

Bu artık kişiselleştirme.

Ben olsam final mimariyi şöyle kurarım
40%
Track Similarity

15%
Rare Track Similarity (IDF)

15%
Artist Similarity

10%
Genre Graph Similarity

10%
Behavior Similarity

5%
Journey Similarity

5%
Emotional Signature

+
Conversation Boost

+
Interest Boost

+
Distance Boost

+
Prompt Boost

+
Diversity Penalty

+
Freshness

+
Learning Model

=
Final Ranking
Bana göre öncelik sırası

Şu anki sistemi bozmadan en yüksek getiriyi sağlayacak geliştirmeler şöyle olurdu:

Rare Track / Rare Artist (IDF) skorun içine alınsın. Elinizde zaten veri var; bu, eşleşmeleri çok daha "özel" hissettirir.
Açıklanabilir eşleşme (Explainability). Her kartın arkasında kullanıcıya gösterilebilecek 3–5 somut neden üretin. Güveni ciddi artırır.
Musical Journey benzerliği. Rosso'nun rakiplerinden ayrışabileceği en özgün sinyallerden biri bu.
Davranış profilini zenginleştirin. Albüm odaklılık, tekrar dinleme eğilimi, keşif stili gibi daha karakteristik metrikler ekleyin.
Kullanıcı geri bildiriminden öğrenme. "Tanış", "Geç", sohbet başlatma ve sohbet süresi gibi sinyaller zamanla ağırlıkları kişiselleştirsin.

Bir de tek bir önerim var ki bence Rosso'nun "imza algoritması" olabilir:

Taste DNA Timeline Matching

İnsanlar sadece bugün ne dinledikleriyle değil, müzikal olarak nasıl evrimleştikleriyle eşleşsin. İki kişinin son 5–10 yıllık müzik yolculuğu benzer yönlerde ilerlediyse, bu yalnızca ortak şarkılardan çok daha derin bir bağ göstergesi olabilir. Bu yaklaşım hem teknik olarak savunulabilir hem de pazarlama açısından "Rosso seni sadece bugün dinlediğin müzikle değil, müzikal hikâyenle tanır." gibi güçlü bir konumlandırma sunar. Bu, bugün piyasadaki büyük müzik platformlarında bile yaygın olarak kullanılan bir eşleşme yaklaşımı değil ve Rosso'yu gerçekten farklılaştırabilir.

---

## Claude Opus 4.8

Not: Gemini ve ChatGPT arkadaşlarım büyük ölçüde "spec'i" (sosyal-platform-kararlari.md §1.11) eleştirmiş. Ben doğrudan kanlı canlı koda baktım — `0044_social_match_engine_rpc.sql` + `0051_social_match_null_guard.sql` + okuma RPC'leri (`0049`) — ve gördüğüm en büyük gerçek şu: **spec ile kodun söylediği aynı şey değil.** Spec'te olan birçok "akıllı" parça kodda YOK. O yüzden benim açılarım tekrar değil; kodun bugünkü haline dayanıyor.

0. Önce düzeltme: kimse "birebir track ID eşleşmesi" yapmıyor

Gemini ve ChatGPT'nin ikisi de "%40 exact track match çok seyrek" diye başladı. Kodda öyle bir şey yok. Gerçek durum (`pair_match_score`):
```
s_song   = (strip_overlap(now) + strip_overlap(evergreen)) / 2
s_core   = 0.40·s_song + 0.30·s_artist + 0.30·s_genre
raw      = 0.85·s_core + 0.15·s_behav
```
`strip_overlap` birebir track değil, `merge_key` (normalize başlık+sanatçı) kesişimi üzerinde **ağırlıklı kosinüs**: `sqrt(Σ wₐ·w_b) / sqrt(Σwₐ · Σw_b)`. Yani seyreklik sorunu gerçek ama çerçeve yanlıştı; sorun "track ID" değil, kesişimin hâlâ tam-eşleşme gerektirmesi.

Ayrıca Gemini'nin "acoustic vibe / Spotify audio features (valence, energy)" önerisi bu veri modeliyle **uygulanamaz**: şemada audio-features tablosu yok, elde sadece alt-tür vektörü (`user_genre_vectors`) var. Üstüne Spotify audio-features endpoint'ini 2024 sonunda yeni uygulamalara kapattı. Bu öneri kâğıtta güzel, sahada ölü. Kodda ne varsa onunla konuşalım.

1. En kritik bulgu: IDF ve sıra-ağırlığı spec'te VAR, kodda YOK

Spec §1.11 net: şarkı/sanatçı örtüşmesi `w(rank)=1/√rank` sıra-ağırlıklı VE `IDF(t)=ln((1+N)/(1+DF(t)))+1` ile IDF'li olmalı. Kodda ikisi de yok — düz `final_weight` ağırlıklı kosinüs. Yani ChatGPT'nin "IDF ekleyin" önerisi aslında yeni fikir değil, **spec'i tamamlamak**. Somut sonuç: bugün iki kişinin ortak Tarkan/Taylor Swift dinlemesi ile ortak Godspeed You! Black Emperor dinlemesi skora aynı katkıyı veriyor. Halbuki ikincisi 10× daha güçlü sinyal.

Öneri (en yüksek getiri/maliyet): Global bir `track_document_frequency` / `artist_document_frequency` tablosu (haftalık cron; DF = o öğeyi ≥10 kez dinlemiş benzersiz kullanıcı sayısı — spec'teki heavy-user koruması). `strip_overlap` ve sanatçı örtüşmesini IDF çarpanıyla ağırlıklandır. Yeni altyapı gerektirmez, mevcut `user_track_weights` yeter.

2. "shared_rare" yanlış etiketli — nadir değil, "çiftin en az dinlediği ortak"

`shared_rare` şu an ortak sanatçılar içinde `(wₐ+w_b)` **en düşük** 3'ünü seçiyor. Bu global nadirlik değil; sadece bu iki kişinin az dinlediği ortak sanatçı. Sonuç: küresel olarak dev bir sanatçı (ikisi de az dinlemişse) "nadir ortak" chip'i olarak kartın ortasına düşebilir — ki bu tam da ChatGPT'nin/UI'ın "ruhen anladı" illüzyonunu ÇÖKERTİR. IDF tablosu (madde 1) gelince bu chip'i gerçek DF'ye bağla: düşük DF = gerçekten nadir. Bedava düzeltme, büyük algısal kazanç.

3. Yeni kullanıcıya sistemli ceza — evergreen ortalaması hatası

`s_song = (now + evergreen)/2`. Evergreen olmak için 2 yıl geçmiş + 50 dinleme gerekiyor (§1.9). Yeni ya da <2 yıl veri olan kullanıcıda `strip_overlap(evergreen)` = 0 → `s_song` ikiye bölünüyor → şarkı skoru yapay olarak yarılanıyor. Yani cold-start'ta en kırılgan olan kullanıcıyı algoritma bir de matematiksel olarak cezalandırıyor. Çözüm: sabit `/2` yerine **mevcut şeritler üzerinden dinamik ortalama** (bir şerit boşsa payda küçülsün). Ayrıca spec zaten "iki şerit AYRI gösterilir" diyor; ben skorda da ayrı eksen tutup boş şeridi düşürüp yeniden normalize ederdim.

4. Davranış ekseni (%15) matematiksel olarak zayıf ve eksik

`behavior_similarity`: 4 skaler (intentionality, shuffle, completion, exploration) üzerinde `1 − Σ|Δ|/4` (Manhattan). Üç sorun:
- Eksik skaler `COALESCE(...,0)` ile 0 sayılıyor → çok niyetli biri (0.9) ile skaleri null olan biri "maksimum uzak" görünüyor. Oysa null = bilgi yok, ceza değil.
- Bütün profil eksikse 0.5 nötr dönüyor ama tek skaler eksikse 0 cezası veriyor — tutarsız.
- Spec `night_owl`, `peak_hour`, `country_diversity`'yi de sayıyor; kod bunları kullanmıyor. `user_taste_profile`'da bu kolonlar dolu ve boşa duruyor.

Öneri: eksik ekseni paydadan düş (nötr), Manhattan yerine mevcut eksenler üzerinde kosinüs/normalize benzerlik, kronotip (gece kuşu) ve coğrafya eksenlerini ekle. Bu, hem "ruh eşi" hissini güçlendirir hem de mevcut veriyi kullanır — sıfır yeni veri toplama.

5. Ölçeklenebilirlik: `build_match_batch` bir O(N²) saatli bombası

`build_match_batch` her kullanıcı için **tüm discoverable havuzu tam tarıyor** (`candidates` CTE → `CROSS JOIN LATERAL pair_match_score`). Aday üretimi (candidate generation) YOK, HNSW YOK, pgvector kurulu bile değil (tür vektörü jsonb). 5 kullanıcıda sorun değil; 5.000 kullanıcıda her kullanıcının günlük batch'i binlerce kez ağır SQL kosinüsü çalıştırır → günlük iş O(N²). Spec §1.12 tam da bunu çözüyor (Kanal A: HNSW genre k≈150 + Kanal B: high-IDF overlap k≈50 → union ~200'de heavy scoring) ama kod bunu uygulamamış.

Bir de: repoda `build_match_batch`'i çağıran bir cron/scheduler bulamadım (taste_refresh cron'u var ama match batch'i tetikleyen yok gibi). Yani günlük 5 slot üretiminin otomasyonu ya eksik ya repo dışında — doğrulanmalı. Öneri sırası: (a) pgvector + `user_genre_vectors`'ı vector kolona materialize et, HNSW index, (b) Stage-1 iki kanallı retrieval, (c) ağır skoru yalnız ~200 adayda çalıştır. Bu yapılmadan başka hiçbir "akıllı" öneriyi eklemek anlamsız; sistem zaten kalabalıkta çöker.

6. Veri kalitesi / olgunluk kapısı uygulanmıyor

Havuz filtresi sadece `EXISTS user_track_weights` bakıyor. Ama `user_taste_profile.is_mature` (ağırlıklı kapsama ≥%90) ve `genre_coverage_pct` kolonları var ve eşleşmede kullanılmıyor. Sonuç: türü henüz oturmamış, tek satır track_weights'i olan "ham" profiller havuza girip gürültülü skor üretiyor — hem kendileri kötü eşleşiyor hem başkalarının top-5'ini kirletiyor. Öneri: havuza `is_mature` (ya da eşiği düşük bir coverage) kapısı; olgunlaşmamış kullanıcıya "profilin doluyor" kartı (spec §1.10 zaten bunu istiyor, kod uygulamıyor).

Ek veri kalitesi notları: sanatçı örtüşmesi `artist` **string**'i üzerinden JOIN oluyor (artist_id yok) → "The Weeknd" vs "Weeknd" kaçağı. `genre_cosine` alt-tür anahtarının **birebir string eşleşmesine** dayanıyor → "trap" ile "hip hop" arası kısmi kredi sıfır, vektörler seyrek, çoğu çift 0 alıyor. ChatGPT'nin "genre graph" fikri burada haklı ama uygulaması basit tutulabilir: türleri bir üst-tür ağacına map'leyip vektörü üst-tür seviyesinde de genişletmek (embedding şart değil).

7. Geri bildirim döngüsü tamamen boşa gidiyor

`match_passes`, `match_requests`, `conversations`, `messages` tabloları dolu ama skorlama motoru bunların HİÇBİRİNİ okumuyor. Yani sistemin elinde bedava, güçlü, gerçek-dünya etiketi var — "kimi geçti, kime istek attı, hangi sohbet uzun sürdü" — ve öğrenme sıfır. ChatGPT "learning system" dedi ama somutlaştırayım: 
- Kısa vade (bedava): pass edilen adayların baskın türüne re-rank'te küçük ceza (kişisel prior). Migration bile gerekmez, `get_match_slots`/`get_suggestions` içinde.
- Orta vade: sohbet uzunluğu = "conversation potential" gerçek etiketi. 0.85/0.15 ana/davranış bölüşümünü bu etikete karşı kalibre et (offline lojistik regresyon yeterli, derin model gereksiz).

8. A/B test ve deneyselleştirme altyapısı YOK — bu yüzden bu önerilerin hiçbirini "kanıtlayamazsınız"

Ağırlıklar (0.40/0.30/0.30, 0.85/0.15, sigmoid merkezi 0.35) SQL fonksiyonlarına **sabit gömülü**. Değiştirmek = migration. Kohort ataması, deney kimliği, huni metriği (slot gösterimi → istek → kabul → sohbet → sohbet süresi) loglaması yok. Sonuç: yukarıdaki tüm fikirler (IDF, journey, asimetri) gerçekten daha iyi eşleşme mi üretiyor, asla bilinemez. Öneri: `match_weights` config tablosu (versiyonlu), `match_daily_slots`'a `experiment_id`, ve huni event'leri. Bu, tek başına "algoritma iyileştirme" maddelerinden daha önceliklidir — çünkü ölçemediğin şeyi iyileştiremezsin.

9. Etik / gizlilik / KVKK

- Çift-taraflı `gender_pref` hard filter doğru kurulmuş (iyi), `gender_pref` client'a gitmiyor (iyi). DPIA spec'te zorunlu işaretli — bu profilleme+eşleşme için hukuki gereklilik, kod tarafı hazır ama süreç takip edilmeli.
- Duygusal homojenlik riski: skor aynı-tür ödüllendirdiği için "Gece Melankolisti ↔ Gece Melankolisti" üst üste gelir. Spec çeşitlilik enjeksiyonunu **yalnız suggestions**'ta uygulamış (`get_suggestions`), matching slot'larında saf skor. Araştırma raporu bunun "paylaşılan negatif durumu büyütme" riskini işaret ediyor. En azından günlük 5 slotun 1'ini bilinçli bir "farklı profil / farklı kanal" wild-card yapmayı (MMR-lite) matching'e de taşımayı öneririm — hem etik hem keşif için.
- "Uyum %" aslında percentile/sigmoid; kullanıcıya "percentile" denmiyor. Dürüstlük sınırında; kabul edilebilir ama şeffaflık için kırılım (now/evergreen/ortak nadir) kartta gösterilmeli — zaten `shared_rare` + iki overlap veri olarak geliyor, sadece "neden önerildi" cümlesine çevrilmeli.

10. "Uyum %" hesabında ölü kod / cold-start çarpıklığı

`get_match_slots` percentile'ı slot havuzu (≤5) üzerinden `percent_rank` ile hesaplıyor ve `v_pool = count(slots) ≤ 5 < 100` olduğu için `_affinity_pct` **her zaman sigmoid dalına** düşüyor — percentile dalı matching'de fiilen ölü. Üstüne 5 elemanlı `percent_rank` istatistiksel gürültü. Sigmoid merkezi 0.35 keyfî; seyrek veride ham skorlar küçük olduğundan yüzdeler şişebilir (raw 0.35 → %50). Öneri: matching'de percentile'ı tüm skorlanmış aday havuzundan (retrieval sonrası ~200) hesapla, 5 slottan değil; sigmoid merkezini gerçek skor dağılımının medyanına kalibre et.

Ürün stratejisi kapanışı (benim asıl açım)

Bugünkü motor teknik olarak bir "Spotify Blend klonu": aynı şeyi dinleyeni buluyor. Ama Rosso'nun asıl hendeği (moat) kimsede olmayan veride: **iki şerit (now/evergreen) ayrımı, davranışsal katman, Musical Journey/era**. Kod bu ayrıcalıklı verinin çoğunu skora BAĞLAMAMIŞ — evergreen'i ortalamaya gömüp ayrımını yok ediyor, journey/era eksenini hiç kullanmıyor, davranışın yarısını atlıyor. En yüksek kaldıraçlı hamle yeni AI/embedding değil: **zaten hesaplanmış ama boşta duran sinyalleri skora kablolamak.** Evergreen×now asimetrisi ("yıllardır aynı çekirdek" vs "şu an aynı ruh hali") ve journey benzerliği (%5 eksen) neredeyse bedava — veri var, sadece formüle girmiyor.

Somut, mevcut veriyle uygulanabilir ağırlık önerim (yeni altyapı gerektirmeyen ilk adım):
```
S_core = 0.20·now(IDF'li) + 0.20·evergreen(IDF'li) + 0.30·artist(IDF'li) + 0.30·genre
         (boş şerit varsa payda küçülür, yeniden normalize — madde 3)
S_final = 0.80·S_core + 0.15·davranış(düzeltilmiş, madde 4) + 0.05·journey
```
Öncelik sırası: (1) IDF tablosu + IDF ağırlığı, (2) evergreen yarılanma bug'ı, (3) shared_rare'ı gerçek DF'ye bağla, (4) davranış null/eksen düzeltmesi, (5) config+deney altyapısı, (6) pgvector+iki kanallı retrieval, (7) pass geri bildirimi re-rank, (8) journey ekseni. İlk dördü migration seviyesinde küçük ve regresyonsuz; gerisi mimari yatırım.

---

## GPT-5.6 Terra

## Mevcut motor ile veri varlıklarının gerçek kesişimi

Rosso'nun üretimdeki `pair_match_score` motoru dört somut girdiyi kullanıyor:

- zaman-ağırlıklı **Şu An** ve **Değişmeyenler** şeritlerindeki şarkı örtüşmesi,
- `user_track_weights` üzerinden sanatçı örtüşmesi,
- `user_genre_vectors` üzerinden tür kosinüsü,
- `user_taste_profile` üzerinden intentionality, shuffle, completion ve exploration
  farklarının ortalaması.

Çekirdek skor `0.40 şarkı + 0.30 sanatçı + 0.30 tür`; bunun `%85`i ile davranış
benzerliğinin `%15`i birleştiriliyor. Bu, Taste modelinin yalnızca dar bir kesitini
kullanıyor. `peak_hour`, `is_night_owl`, `country_diversity`, entropi, mainstream
seviyesi, kimlik kelimeleri, recap yükü, `user_export_signals` ve playlist hareketleri
mevcut olmalarına rağmen skorun parçası değiller.

Önemli ayrım: worker'daki `matching/matcher.py`, kullanıcı eşleştirme motoru değildir.
Spotify URI → ISRC → fuzzy başlık/sanatçı zinciriyle bir kaydı kanonik `tracks` satırına
bağlar. Bu entity-resolution katmanı doğru kurulmadan farklı platformlardan gelen aynı
şarkıların ortak zevk kanıtına dönüşmesi güvenilir değildir.

Bir ikinci tutarsızlık da var: teknik doküman “genre + high-IDF iki kanallı aday getirme”
diyor, ancak güncel `build_match_batch` SQL'i uygun bütün adayları `pair_match_score`
ile hesaplayıp ilk beşi alıyor. Küçük havuzda işlevsel, büyüyen havuzda ise gerçek
çok-kanallı retrieval değil. Aşağıdaki yeni sinyaller önce ağır skora katılmalı; aday
havuzu büyütme işi bunun ardından ayrı ele alınmalı.

## Taste DNA Timeline — Rosso imza sinyali

Musical Journey'nin bugün kodlanmış tarafı, kullanıcının seçtiği yıllık presetlerden
üretilen anlatıdır; eşleştirmeye doğrudan girecek ölçülebilir zaman serisi değildir.
Bu nedenle anlatı metnini veya yaşam temalı presetleri skora koymak doğru olmaz:
hem kullanıcı beyanı ile dinleme verisini karıştırır hem de açıklanamaz sonuç üretir.

Onun yerine `play_events` ve mevcut taste materializasyonundan ayrı, yalnız müzikal
veriyle türetilen bir **Taste DNA Timeline** oluşturulmalı:

```text
her takvim çeyreği veya en az 30 dinlemelik pencere
  → genre_vector, artist-cluster, novelty, entropy, mainstreamness,
    peak-hour histogramı ve evergreen dönüş oranı
  → zaman damgalı DNA segmenti
```

- **Yol yakınlığı:** Aynı dönemde aynı türleri dinlemekten çok, iki kullanıcının
  tür/artist kümelerinde benzer geçişler yapmasını ölçer. Örneğin biri 2023'te
  ambient'e, diğeri 2024'te ambient'e geçtiyse küçük zaman kayması toleranslı
  eşleşme alır.
- **Yön yakınlığı:** Her segment için önceki segmente fark vektörü hesaplanır.
  “Indie → jazz” ve “post-rock → jazz” aynı hedefe yakınsadığı için ödüllenir;
  statik tür ortaklığı bu bilgiyi vermez.
- **Ritim yakınlığı:** Yeni tür deneme, bir sanatçıya geri dönme ve evergreen'e dönüş
  oranları ayrı tutulur. Böylece aynı şarkıları dinlemeyen ama aynı biçimde derinleşen
  kullanıcılar görünür olur.
- **Yeterli veri kapısı:** En az üç geçerli segmenti olmayan kullanıcıda timeline
  skoru üretilmez; skor sıfır sayılmaz. Kalan sinyaller normalleştirilerek kullanıcı
  cold-start cezası almaz.
- **Tazelik:** Son iki segment daha yüksek katsayı almalı; eski dönemler imzayı
  destekler ama güncel uyumu ezmez. Frozen recap dönemleri yeniden yazılmamalı,
  aktif pencere incremental hesaplanmalıdır.

`timeline_similarity` başlangıçta genel skorun `%8–12` bandında, mevcut şarkı
örtüşmesinden alınacak payla denenmeli. Bu bir “aynı hayatı yaşadınız” çıkarımı
değil, yalnız “müzikal değişiminizin şekli benziyor” sinyalidir. Kart açıklaması da
bu sınıra sadık kalmalı: “Son iki yılda tür geçişleriniz benzer yönlerde ilerlemiş.”

## Recap ve persona verisi

`recaps.payload.persona`, dönemsel top listeler, saat dağılımı ve tür özeti içeriyor;
`user_taste_profile` ise güncel davranışsal özetin materialize edilmiş kaynağıdır.
Skora persona etiketiyle doğrudan girmek yerine kaynak sayısalları kullanılmalı:

- **Dönemsel yakınsama:** son aylık/yıllık recap'lerin tür dağılımı ve top sanatçı
  kümesi, timeline'ın son segmentini doğrulayacak düşük ağırlıklı sinyal olur.
- **Dinleme bağlamı:** `peak_hour` ve gece-kuşu durumu, “aynı zaman penceresinde
  keşfediyoruz” için küçük bir benzerlik katkısı verebilir. Bu, gün/saat ayrıntısını
  veya ham dinleme geçmişini karşı tarafa açmamalıdır.
- **Discovery tarzı:** exploration rate + entropi, hem simetrik yakınlık hem de
  kontrollü tamamlayıcılık için ayrılmalıdır. İki yüksek keşifçi benzerlik puanı
  alabilir; yüksek keşifçi ile sadık dinleyici çifti yalnız kullanıcının “müzik
  keşfi” niyetinde sınırlı bir tamamlayıcılık bonusu almalıdır.
- **Mainstream seviyesi:** aynı popülerlik bandı ortak kültürel referans için
  faydalıdır; karşıtlık bonusu verilmemelidir. L3 Wrapped verisi olmayan kullanıcıda
  bu eksen eksik kalır, “0” kabul edilmez.

Persona/identity kelimeleri sınıflandırma çıktısı olduğundan ikinci kez ağırlık
vermek çifte sayım yaratır. Bunlar açıklama ve kart metni içindir; ham davranışsal
skalerler skor içindir.

## Platform senkronu ve platformlar arası kanıt

`platform_connections` Spotify, YouTube Music ve Apple Music bağlantılarını;
`playlists`/`playlist_tracks` ise platformdaki kütüphane seçimini taşıyor. Bu veri
eşleşmeye “hangi platformu kullanıyor?” olarak katılmamalı. Platform tercihinin
uyumla nedensel bağı zayıftır ve Apple Music bağlantısı henüz ertelenmiş bir
entegrasyondur.

Doğru kullanım, kanıtın güvenilirliğini ve kapsamasını iyileştirmektir:

1. Her platform kaydı önce kanonik `track_id`ye bağlanır.
2. Aynı ISRC veya güvenilir URI ile gelen tekrarlar tek esere birleştirilir;
   platform sayısı dinleme ağırlığını yapay biçimde ikiye katlamaz.
3. Bir kullanıcının birden fazla platformdan doğrulanan eseri için yalnız küçük bir
   **cross-platform commitment** çarpanı uygulanır. Bu, “bu parça geçici algoritmik
   öneri değil, taşınan/korunan tercih” anlamına gelir.
4. Kaynak güveni saklanır: URI/ISRC yüksek, fuzzy orta, eşleşmeyen kayıt düşük
   güvendedir. Düşük güvenli kayıtlar timeline ve ortak-parça kanıtına giremez.

Bu düzen, YT Music'in ISRC taşımaması ve Apple Music'in henüz tam aktif olmaması
nedeniyle adaleti korur: eksik platform desteği olan kullanıcı daha düşük uyum
puanına itilmez.

## Playlist migration ve kürasyon izi

Playlist verisi sadece şarkı seti değildir; kullanıcının seçip yan yana getirdiği
eserleri gösterir. Mevcut `playlist_tracks` anlık liste üyeliğini, Account Data
ZIP'ten gelen `playlist_track_events` ise ekleme tarihini tutuyor. İkincide playlist
URI yerine exporttaki isim kullanıldığı için, önce kimlik çözümü ve isim gizleme
yapılmadan kullanıcılar arası doğrudan karşılaştırma yapılmamalıdır.

Kullanılabilir, mahremiyet dostu türev sinyaller:

- **Kürasyon yoğunluğu:** kişisel listelerdeki özgün kanonik eser, liste başına
  tekrar ve manuel oluşturulan liste oranı. Ham liste adı veya açıklaması kullanılmaz.
- **Tutarlılık:** aynı tür/duygu kümesinin birlikte korunup korunmadığı; listeler arası
  ortak şarkı sayısı değil, playlist içi küme sıkılığı ölçülür.
- **Koleksiyonculuk:** `added_at` zamanlarına göre eski parçaları saklama ve yeni
  keşifleri listeye alma eğilimi. Timeline'ın “geri dönüş” sinyali için iyi bir
  tamamlayıcıdır.
- **Taşıma niyeti:** bir platformdan diğerine başarıyla taşınan liste, içerik
  sahipliğine/bağlılığına küçük güven sinyali verir; migration başarısızlığı ya da
  platform API kotası asla negatif puan değildir.

Bu sinyaller birebir “aynı playlist” aramaz. Böylece kullanıcıların özel playlist
başlıkları, sıraları ve görünür olmayan koleksiyonları sosyal eşleştirme yüzeyine
sızmadan “nasıl kürasyon yaptığı” temsil edilir.

## ISRC'nin skordaki rolü

ISRC bir uyum sinyali değil, uyum sinyallerinin doğruluk altyapısıdır. Mevcut matcher
zaten URI sonrası ISRC'yi yüksek güvenle kullanıyor; bu yol genişletilmelidir:

- `user_track_weights.merge_key` kanonik eser anahtarına bağlı kalmalı; aynı eser
  Spotify, YT veya Apple kimliğiyle ayrı ayrı sayılmamalıdır.
- Ortak parça, ortak sanatçı, playlist kürasyonu ve timeline segmentleri hesaplanırken
  `method='isrc'`/URI eşleşmeleri tam ağırlık, fuzzy eşleşmeler ise güven katsayısı
  ile kullanılmalıdır.
- Nadir ortak eser bonusu IDF ile hesaplanırken document frequency kanonik eser
  düzeyinde tutulmalı; platforma özgü ID sayılmamalıdır.
- ISRC boş olan podcast/local/YouTube kayıtları mevcut fuzzy yolu kullanabilir ama
  yüksek-IDF “imza ortaklık” olarak gösterilmemelidir.

Bu yaklaşım ISRC eksikliğini ceza olmaktan çıkarır, yanlış birleştirmeyi ise yüksek
etkili sosyal kanıta dönüştürmesini engeller.

## Davranışsal profilin genişletilmesi

Mevcut `%15` davranış bölümü dört skaleri eşit ağırlıkla ve yalnız fark küçüldükçe
yüksek skorla hesaplıyor. Bu, `peak_hour`, gece ritmi ve coğrafi çeşitlilik mevcut
olduğu halde onları kullanmıyor; ayrıca keşifçi–sadık tamamlayıcılığını hiç
modellemiyor.

Davranış skoru iki alt moda ayrılmalı:

```text
S_behavior_similarity
  = ritim + shuffle + completion + intentionality + exploration yakınlığı

S_behavior_complement
  = discovery niyeti açıkken, exploration farkının hedef bantta olması
```

- Varsayılan/sohbet niyetinde yalnız `S_behavior_similarity` kullanılır.
- “Birbirimize müzik önerelim” niyetinde `S_behavior_complement`, davranış
  ekseninin en fazla üçte birini ikame eder; saf zıtlık ödüllendirilmez.
- `peak_hour` dairesel zaman uzaklığıyla (23:00 ile 01:00 yakın) hesaplanır.
- `country_diversity` kullanıcı kimliği veya konumu olarak yorumlanmaz; yalnız
  dinleme bağlamı çeşitliliğinin düşük etkili skaleri olarak kalır.
- Her eksen, iki kullanıcıda da veri varsa normalizasyona katılır. `COALESCE(...,0)`
  ile eksik veriyi gerçek sıfır gibi kabul etmek yapay yakınlık üretir.

## Uygulama sırası ve ölçüm kapıları

1. **Önce doğruluk:** matcher sonucundaki yöntem/güven bilgisini kanonik ağırlıklara
   taşı; `merge_key` ve IDF'yi platformdan bağımsız doğrula.
2. **Sonra materializasyon:** recap anlatısından bağımsız Taste DNA Timeline segmentleri
   ve playlistten yalnız aggregate kürasyon özellikleri üret.
3. **Ardından ağır skorlama:** `pair_match_score`a veri-varlık maskeli timeline,
   curation ve genişletilmiş davranış alt skorlarını ekle; mevcut sinyalleri
   normalizasyonla yeniden dağıt.
4. **En son retrieval:** aday havuzunda gerçekten genre-HNSW + high-IDF + timeline
   geçiş kanallarını birleştir; full scan davranışını bu noktada kaldır.
5. **Çevrimdışı değerlendirme:** geçmişte karşılıklı match request, sohbet açma,
   ilk mesaj ve devam eden konuşma oranlarıyla her yeni sinyalin artışını ölç.
   Pass oranı, tekrar gösterim, cold-start ve farklı platform kapsaması kırılımlarını
   ayrı izle. Yalnız “skor yükseldi” metriği başarı kabul edilmez.

---

## GPT-5.3 Codex

Mevcut implementasyon iki farklı eşleşme katmanına ayrılmış durumda ve bu ayrım teknik olarak doğru:  
1) Kullanıcıya "vibe arketipi" seçen frontend kart motoru (`src/lib/vibe-cards/match.ts`)  
2) Sosyal aday üretimi + skorlamayı SQL tarafında yapan asıl eşleşme motoru (`supabase/migrations/0044_social_match_engine_rpc.sql`, `0049_social_read_rpc.sql`).

Kod seviyesinde bulgular ve öneriler:

- `src/lib/vibe-cards/match.ts` içindeki `matchVibeCard` deterministik ve null-güvenli; eksik sinyali eksen dışı bırakma kararı yerinde. Ancak `AXES.filter(...)` + her kart için tekrar eksen dolaşımı küçük ölçekte sorun değilken, imza sayısı arttığında gereksiz tekrar üretiyor. `SIGNATURES` için ön-derlenmiş sayısal vektör (typed tuple) ve bitmask tabanlı aktif eksen yaklaşımıyla CPU maliyeti düşürülebilir.
- Aynı dosyada `countryDiversity / 5` normalizasyonu sabit eşik kullanıyor. Bu eşik veri dağılımına bağlı olarak drift üretir. `user_taste_profile.country_diversity` için p95 tabanlı dinamik clamp (ör. haftalık recompute) daha stabil olur.
- `src/lib/vibe-cards/match.test.ts` iyi bir başlangıç ama regresyon kapsaması sınırlı: tie-case (eşit skor), clamp sınırları (`<0`, `>1`, `NaN`), ve "tek eksen aktif" senaryoları eksik. Özellikle arketip sayısı artarsa snapshot benzeri "golden profile -> expected card" seti kritik hale gelir.
- `src/lib/social/discover-actions.ts` içinde UUID regex doğrulaması var, ancak iş kuralı tamamen RPC'de. Bu doğru katmanlama. Yine de hata gözlemlenebilirliği zayıf: `error` obje detayını (kod, message) loglamıyor. `system_logs` entegrasyonu ile `send_match_request`/`pass_candidate` hata oranı izlenmeli.
- `src/lib/social/validation.ts` tarafındaki şema doğrulamaları DB CHECK ile hizalı; bu iyi. Eşleşme özelinde kritik nokta: `gender_pref` boş dizi semantiği SQL'de "herkes" olarak yorumlanıyor (`0044 build_match_batch`). Bu semantik kod içinde sabit enum/yorumla daha görünür olmalı; aksi halde ileride UI tarafı "boş = hiç kimse" varsayımı yapabilir.

Worker track matching hattı (`worker/app/matching/*`):

- `worker/app/matching/matcher.py` öncelik sırası (spotify_id -> isrc -> fuzzy) doğru ve testlenebilir tasarlanmış (`TrackRepo` protocol + `FakeRepo`).  
- `match_track` fuzzy aşaması aday listesini `repo.find_fuzzy_candidates` ile alıp Python döngüsünde `calculate_match_score` çalıştırıyor. Karmaşıklık yaklaşık `O(k)` (k=aday sayısı), fakat tüm pipeline içinde her event için çağrıldığı için toplamda `O(n*k)` davranır. `k` bugün 10 ile sınırlı (`repo.py`), bu nedenle pratikte yönetilebilir.
- `worker/app/matching/repo.py` performans açısından en kritik kazanımı zaten yapmış: aynı job içinde spotify/isrc in-memory cache (`_spotify_cache`, `_isrc_cache`). Bu, tekrar eden track yoğunluğunda çok etkili.
- Buna rağmen `find_fuzzy_candidates` şu an `ilike("%{title[:40]}%")` ile çalışıyor; `pg_trgm` extension yüklü olsa da (`0001_extensions_and_core.sql`) aktif trigram index stratejisi görünmüyor. Büyük `tracks` tablosunda bu sorgu pahalılaşır. Öneri: `lower(title)` için GIN `gin_trgm_ops` index + sorguda normalize edilmiş başlık kolonuna geçiş.
- `worker/app/matching/normalize.py` içindeki `SequenceMatcher` kalite açısından iyi ama CPU maliyeti lineer üstü karakter karşılaştırmasıyla büyür. Yük artarsa `rapidfuzz` benzeri daha hızlı skorlayıcıya geçiş düşünülmeli.
- `calculate_match_score` formülü (0.5 title + 0.4 artist + 0.1 duration) sabit. Bunu config-driven yapmak (env/DB param) A/B test ve hızlı tuning sağlar.

DB eşleşme motoru (asıl ranking):

- `pair_match_score` tasarımı (`0044` + null-hardening `0051`) fonksiyonel ve savunmalı. `behavior_similarity` için missing-profile durumda 0.5 nötr fallback doğru bir operasyonel karar; batch çökmesini engelliyor.
- Ancak `build_match_batch` ve `get_suggestions` şu an aday havuzunu geniş kümeden çekip her aday için `pair_match_score` çalıştırıyor (`CROSS JOIN LATERAL`). Bu, aday sayısı arttıkça maliyeti `O(n)` (her user için tüm havuza yakın tarama) seviyesinde büyütür; pahalı kısım çoklu alt sorgular (`user_track_weights` aggregations).
- `strip_overlap` ve artist overlap hesaplarında aynı kullanıcı ağırlıkları tekrar tekrar aggregate ediliyor. `user_id` bazında pre-aggregate materialized yardımcı tablolar (ör. user_artist_weights) ile hesap yükü ciddi azalır.
- `get_match_slots`/`get_suggestions` içinde `percent_rank` + `_affinity_pct` dönüşümü doğru; fakat "pool size <100 sigmoid fallback" için telemetri yok. Bu fallback'e ne sıklıkla düşüldüğü ölçülmeli; aksi halde kalite sorunları görünmez kalır.

pgvector/HNSW entegrasyonu için somut geçiş planı:

- Altyapı zaten hazırlanmış: `0032_taste_model_tables.sql` içinde `user_genre_vectors.vector` için "jsonb geçici, pgvector/HNSW sonraki faz" notu var.
- Doğrudan SQL cosine (`genre_cosine(jsonb,jsonb)`) yerine çift-kolon stratejisi öneririm: mevcut JSONB korunur + yeni `vector_embedding vector(d)` kolonu eklenir.
- Aday üretiminde iki aşama:
  1. ANN prefilter: HNSW index (`ORDER BY vector_embedding <=> query LIMIT K`) ile top-K aday.
  2. Re-rank: mevcut `pair_match_score` sadece bu K adayda çalışır.
- Bu dönüşüm `O(n)` taramayı `O(log n + K)` seviyesine çeker (pratikte büyük havuzda ciddi fark).
- Geriye uyumluluk için feature flag: `build_match_batch` içinde `use_ann boolean` paramı + fallback eski yol.

Test edilebilirlik ve refactor öncelikleri:

1. **SQL fonksiyon testleri**: `pair_match_score`, `build_match_batch`, `_affinity_pct` için fixture tabanlı pgTAP veya integration test eklenmeli. Şu an riskli kısmın çoğu migration SQL içinde, unit test koruması zayıf.  
2. **Skor açıklanabilirliği**: `pair_match_score` çıktısına opsiyonel `score_breakdown jsonb` (song/artist/genre/behavior alt skorları) eklenirse hem debug hem ürün açıklaması güçlenir.  
3. **Worker matcher refactor**: normalize + scoring fonksiyonlarına explicit typed model (`TypedDict`/dataclass) verilmesi, sözlük anahtar hatalarını azaltır.  
4. **Cache stratejisi**: job-local cache iyi; bir üst seviye için kısa TTL'li shared cache (Redis değilse bile process-level LRU) özellikle sık tekrarlanan fuzzy aday sorgularında fayda sağlar.  
5. **Hot-path indeksleri**: `user_track_weights(user_id, merge_key)`, `tracks(title gin_trgm_ops)` ve gerekirse `match_daily_slots(user_id,batch_date,raw_score desc)` gibi indeksler EXPLAIN ANALYZE ile doğrulanmalı.

Kısa teknik iş listesi (öncelik sırasıyla):

- P0: `build_match_batch` ve `get_suggestions` için EXPLAIN ANALYZE al, en pahalı node'ları dokümante et.
- P0: `pair_match_score` breakdown çıktısı ekle (debug + ürün gözlemlenebilirlik).
- P1: `tracks` fuzzy araması için normalize edilmiş başlık + trigram index yolu aç.
- P1: SQL tarafında user artist ağırlıklarını pre-aggregate eden yardımcı tablo/materialized view ekle.
- P2: pgvector kolonunu ekleyip ANN prefilter (HNSW) ile candidate generation'ı iki aşamalı yap.
- P2: `match.ts` için tie/clamp/property-based testleri ekleyip kart seçim davranışını kilitle.

---

## Grok 4.5

Bağımsız inceleme — ürün / UX / sosyal dinamik perspektifi.
Kod okuması: `pair_match_score` + `build_match_batch` (migration 0044), `get_match_slots` / `get_suggestions` (0049), `src/lib/social/discover.ts`, `discover-client.tsx`. Vibe kartı motoru (`src/lib/vibe-cards/match.ts`) kişi-eşleştirme değil; taste → arketip kimliği. Bu bölümün odağı sosyal keşif.

1) Mevcut ürünün sosyal sözleşmesi

Rosso keşif yüzeyi bilinçli olarak dating app ritüeline yakın kurulmuş: günlük 5 slot, "Tanış" / "Geç", yaş, foto, bio, çift taraflı cinsiyet hard filter, istek gönderince slotun dolu kalması, rette sessizlik. Aynı anda konumlandırma dili müzik arkadaşı: "Frekansına yakın kişiler", "% uyum", "Şu An" / "Değişmeyenler", "Ortak nadir".

Bu ikilik hem güç hem risk. Güç: kullanıcı ne yapacağını bilir (swipe/aksiyon dili öğrenilmiş). Risk: niyet belirsizliği. Biri konser arkadaşı / playlist sohbeti ararken diğeri flört arıyorsa, yüksek müzik uyumu bile sohbeti zehirler veya ghosting üretir. Algoritma şu an niyeti sormuyor; cinsiyet filtresi dating sinyalini güçlendirirken ürün metni müzik arkadaşı vaat ediyor. Kullanıcı kafasında "bu Tinder mı, Last.fm mi?" sorusu çözülmeden retention kırılır.

Öneri (ürün kararı, teknik değil): profilde veya keşif üstünde hafif bir niyet durumu ("müzik sohbeti" / "konser & şehir" / "açığım") — skoru yeniden yazmak zorunda değil; hard filter veya soft boost olarak yeter. Niyet yoksa kartın sosyal okunuşu dating'e kayar çünkü UI dating kalıbı.

2) Eşleşme kartı deneyimi — ne hissediliyor, ne eksik

Kartta bugün görünenler:
- Kimlik: foto / monogram, isim, yaş, @handle, bio
- Sayı: büyük "% uyum" (percentile tabanlı, kullanıcıya percentile denmiyor — doğru)
- İki şerit: Şu An / Değişmeyenler (yüzde)
- Chip: ortak nadir sanatçılar (en fazla 3)
- Aksiyon: Tanış / Geç

Bu, vizyon dokümanındaki "neden bu kişi" vaadinin yarısı. Sayılar güven verir ama hikâye anlatmaz. Kullanıcı "%87 uyum" görünce "iyi" der; "İkiniz de 2019'dan beri Slowdive dinliyorsunuz" görünce "anlaşıldım" der. Retention'ı skor değil, açıklanabilir an yaratır.

Gözlemler:
- "Ortak nadir" chip'i doğru ürün içgüdüsü (buz kırıcı). Ama v1'de "nadir" = iki kullanıcının ortak sanatçılarında düşük combined weight — gerçek kullanıcı-bazlı IDF değil. Havuz büyüyünce chip'ler mainstream'e kayabilir; o zaman "özel his" erir.
- Şu An / Değişmeyenler ayrımı ürün olarak çok güçlü: "şu an aynı frekanstayız" vs "kökümüz aynı". Kartta sayı olarak duruyor; cümle olarak değil. Bir satırlık insan dili ("Son haftalarda aynı şeylere kaymışsınız" / "Yıllardır aynı çekirdek") sayıyı duygusal bağa çevirir.
- Öneri sekmesinde kırılım yok — sadece % uyum + nadir chip. İkinci şans havuzu gibi hissettirmek için "neden hâlâ ilginç" gerekçesi lazım; yoksa "eşleşmenin artıkları" gibi okunur.
- İstek gönderildikten sonra kart slotta kalıyor (doğru scarcity). Ama bekleyen kartta yeni bir hikâye yok — "istek gönderildi" rozeti pasif. Beklerken küçük bir "ortak playlist taslağı" veya "konuşmaya başla (kabul sonrası)" önizlemesi beklentiyi canlı tutar.

3) "Neden bu kişi?" hissi — explainability ürün olarak

Dating app'ler yüz + mesafe satar. Spotify Blend ortak şarkı listesi satar. Rosso'nun farkı "müzikal kimlik üzerinden tanışma" iddiası. Bu iddia kartta kanıtlanmazsa kullanıcı algoritmayı siyah kutu sanır ve Geç'e basar.

Üç katmanlı açıklama önerisi (skoru bozmadan, UI katmanı):
1. Kanıt (somut): ortak nadir sanatçı / ortak şarkı / ortak tür kümesi — zaten kısmen var.
2. Zaman (hikâye): Şu An vs Değişmeyenler — sayıdan cümleye.
3. Davranış (ruh eşi): gece dinleme, keşif stili, albüm sadakati — skorun %15'i zaten behavior_similarity; kartta hiç görünmüyor. "İkiniz de niyetli dinleyici" gibi tek satır, dating'ten müzik arkadaşına çeker.

Dikkat: melankoli / gece / niş ortaklıkları güçlü icebreaker ama duygusal bulaş riski taşır (vizyon araştırması da bunu söylüyor). Chip metinleri "aynı karanlıkta sıkıştınız" değil "aynı arşivi paylaşıyorsunuz" tonunda olmalı.

4) Kullanıcı davranışı ve retention döngüsü

Günlük 5 sınırı Paradox of Choice'a karşı doğru. Anlık yenileme yok → insecurity work azalır. Bu, dating app'lerin "bitince reklam / boost" modelinin tersi; Rosso'yu yavaş ve güvenilir konumlandırır.

Ama retention için scarcity yetmez; her günün 5'i "bugün açmaya değer" hissettirmeli. Riskler:
- Homojen batch: `build_match_batch` raw_score DESC LIMIT 5 — çeşitlilik enjeksiyonu yok. Beş kart da aynı ana akım / aynı mood kümesi olursa 3. günde algorithmic fatigue: "hep aynı tip".
- Pass öğrenmiyor: Geç sadece anti-tekrar. Kullanıcı metal'i sürekli geçiyorsa sistem hâlâ metal adayları yüksek skorla getirebilir. Davranışsal öğrenme yok → kullanıcı "beni dinlemiyor" hissine kapılır.
- Boş gün / ince havuz: cold-start ve niş dinleyicide slot dolmazsa empty state "yarın gel" diyor. Doğru dürüstlük; ama 3 boş günden sonra churn. Boşken "zevk profilin olgunlaşıyor" + L2 yükleme CTA'sı retention köprüsü olur.
- İstek asimetri: gönderen slot yakar, alan sessiz ret alır. Dating'te bilinen ego koruması. Müzik arkadaşı use case'te "neden cevap yok" belirsizliği sohbet başlamadan ilişkiyi öldürür. Kabul oranını yükselten şey skor değil, karttaki konuşma bahanesi.

Retention metriği önerisi (ürün): günlük açılış değil; (a) Tanış oranı, (b) kabul oranı, (c) ilk mesaj oranı, (d) 7 gün sonra hâlâ aktif sohbet. Yüksek uyum + düşük ilk mesaj = explainability / icebreaker sorunu. Yüksek Tanış + düşük kabul = dating niyet çatışması veya kart vaadi şişik.

5) Dating vs müzik arkadaşı — use case ayrımı

| Boyut | Dating kalıbı (şu an UI) | Müzik arkadaşı (vaat) |
|---|---|---|
| Birincil sinyal | yüz, yaş, cinsiyet | zevk, nadir ortaklık, dinleme stili |
| Başarı | eşleşme + flört | sohbet + ortak dinleme / konser |
| Mesafe | kritik | dijitalde opsiyonel, fiziksel niyette kritik |
| Kart dili | Tanış / Geç | "Frekans" / "ortak arşiv" |
| Yorgunluk | yüz yorgunluğu | zevk klonu yorgunluğu |

Rosso ikisini aynı motorla çözmeye çalışıyor. Skor formülü müzik; filtre ve aksiyon dating. Kısa vadede bu hibrit çalışabilir (erken kullanıcı az). Ölçekte iki yol:
- A) Tek ürün, niyet etiketi ile ağırlık kaydırma (mesafe / cinsiyet vurgusu niyete göre).
- B) Keşif'te iki sekme yerine "Frekans" (saf müzik, cinsiyet soft) ve "Yakınında" (dating-benzeri hard filtre) — aynı skor, farklı sunum.

Ürün olarak netleştirilmezse kullanıcı dating app beklentisiyle gelir, müzik sohbeti bulur (veya tersi) → NPS ve retention aynı anda düşer.

6) Serendipity (sürpriz) ve algorithmic fatigue

Şu an matching = saf exploitation (en yüksek skor). Suggestions vizyonda diversity + freshness vaat ediyor; kod yolu skor + shared_rare — çeşitlilik enjeksiyonu henüz görünmüyor.

Serendipity neden şart:
- Her gün %90+ uyumlu 5 klon → "algoritma beni kutuya koydu" hissi.
- Beklenmedik ama açıklanabilir 1 kart ("tür komşusu", "tamamlayıcı keşifçi", "nadir ortak ama genel skor orta") → "Rosso beni şaşırttı" anı; paylaşılır, hatırlanır.
- Duygusal homojenlik kırıcı: beş melankolik gece kuşu üst üste gelirse co-rumination riski artar; bir wild card hem keşif hem güvenlik vanası.

Pratik kural (ürün): günlük 5'in 4'ü yüksek uyum, 1'i kontrollü sürpriz — ve sürprizin de bir cümle gerekçesi olmalı ("Farklı tür ama ikiniz de Slowdive'ı nadir dinliyorsunuz"). Gerekçesiz sürpriz = spam; gerekçeli sürpriz = serendipity.

Algorithmic fatigue belirtileri: Geç oranının gün içinde artması, slotların bakılmadan bırakılması, öneri sekmesine hiç girilmemesi. Çözüm daha fazla aday değil; daha farklı gerekçeler.

7) Rakip karşılaştırması (kısa)

Spotify Blend
- Ne satar: ortak playlist + "iki kişinin karışımı" görseli. Sosyal bağ zayıf (zaten arkadaşsın); keşif değil, mevcut ilişkinin müzikal kutlaması.
- Rosso farkı: yabancıyı tanıştırma. Blend'in icebreaker'ı (ortak şarkılar) Rosso kartına taşınmalı; Blend'in "zaten tanışıyorsunuz" varsayımı taşınmamalı.

Last.fm neighbors / similar users
- Ne satar: dinleme benzerliği listesi. Sosyal aksiyon zayıf; "komşu" çoğunlukla pasif profil gezme.
- Rosso farkı: günlük kova + Tanış ritüeli + iki şerit hikâyesi. Last.fm'in hatası "benzer = yeterli"; Rosso'nun riski aynı hatayı dating UI ile süslemek.

Dating app'ler (Tinder / Hinge)
- Ne satar: yüz, prompt, scarcity, karşılıklı beğeni. Hinge'in gücü "prompt ile neden" — Rosso'nun ortak nadir chip'i aynı işi müzikte yapabilir.
- Rosso farkı: müzik kanıtı. Dating yorgunluğu (sonsuz swipe) Rosso'da 5'le kırılmış; ama dating niyet filtresi ve yaş/foto hiyerarşisi kalırsa kullanıcı yine yüzle karar verir, müzik süs olur. O zaman pahalı taste pipeline boşa gider.

Özet rakip dersi: Blend'den ortak kanıt UI'sı, Last.fm'den benzerlik altyapısı, Hinge'den "neden bu kişi" cümlesi — dating'ten scarcity ve ego koruması. Rosso'nun kendi imzası iki şerit + nadir ortaklık + (henüz kartta görünmeyen) davranışsal ruh eşi olmalı.

8) Ürün öncelikleri (algoritmayı yıkmadan)

Sıra, etki / maliyet dengesiyle:

1. Kartta 3–5 satırlık "neden" (Şu An / Değişmeyenler cümlesi + nadir ortak + bir davranış satırı). Skor aynı kalır; Tanış ve ilk mesaj artar.
2. Günlük 5'e 1 kontrollü serendipity + gerekçe. Fatigue ve duygusal homojenliği keser.
3. Niyet sinyali (hafif). Dating vs müzik arkadaşı çatışmasını yumuşatır.
4. Pass / Tanış'tan öğrenme (basit). "Beni dinlemiyor" hissini azaltır; uzun vadeli kişiselleştirme.
5. shared_rare'i gerçek kullanıcı-IDF'ye taşımak. Chip'lerin "özel" kalması retention için kritik; weight-sort yetersiz.
6. Mesafe: fiziksel niyet varsa hard filter, dijitalde kapalı. Tek ağırlık her use case'i bozar.

9) Son söz — bu perspektiften teşhis

Teknik formül (0.40 / 0.30 / 0.30 + %15 davranış) makul bir v1 çekirdeği. Asıl ürün riski formülün kendisi değil; formülün kullanıcıya anlattığı hikâyenin ince olması ve dating ritüeli ile müzik vaadinin birbirine sürtünmesi.

Kullanıcı "neden bu kişi?" sorusuna 2 saniyede cevap alamazsa Geç'e basar. Her gün aynı tip 5 kişi gelirse yorulur. Niyet net değilse kabul oranı düşer. Serendipity yoksa algoritma "akıllı" değil "tekdüze" hissedilir.

Rosso'nun kazanacağı yer: skoru şişirmek değil; her kartı küçük, dürüst, konuşulabilir bir müzik hikâyesine çevirmek — ve kullanıcının dating mi yoksa frekans arkadaşı mı aradığını saygıyla ayırmak.

---

Claude Sonnet 5

Bağımsız inceleme — ML / istatistik perspektifi. Okunan kod: `0044_social_match_engine_rpc.sql` (`genre_cosine`, `behavior_similarity`, `strip_overlap`, `pair_match_score`, `build_match_batch`), null-hardening `0051_social_match_null_guard.sql`, okuma katmanı `0049_social_read_rpc.sql` (`_affinity_pct`, `get_match_slots`, `get_suggestions`), ve `src/lib/vibe-cards/match.ts`. Aşağıdaki noktalar önceki incelemelerin (özellikle Chat GPT'nin IDF/rare-track önerisi) tekrarı değil; odak istatistiksel geçerlilik ve model mimarisi.

1) Şu anki sistem "model" değil, elle ayarlanmış bir sezgi

`pair_match_score` içindeki `0.40/0.30/0.30` ve `0.85/0.15` katsayıları hiçbir gözlemlenmiş etiketten (accept, ilk mesaj, sohbet süresi) türetilmemiş; bunlar tasarımcı sezgisi. İstatistiksel olarak bu, sıfır serbestlik dereceli bir doğrusal model — veri büyüdükçe asla iyileşmez, çünkü öğrenen hiçbir parametresi yok.

Bu şu an makul bir v0, çünkü henüz etiket yok (soğuk sistem). Ama `match_requests` ve `match_passes` tabloları dolmaya başladığınca bu, klasik bir **Learning-to-Rank (LTR)** problemine dönüşür:
- Etiket: `accept`, `pass`, opsiyonel olarak "ilk mesaj gönderildi" (daha güçlü sinyal, gecikmeli ödül).
- Özellik vektörü: bugünkü `s_song`, `s_artist`, `s_genre`, `s_behav` + Terra'nın önerdiği timeline/curation ekleri — hepsi zaten üretilen ara değerler, sadece ağırlıkları öğrenilmemiş.
- Model: düşük hacimde önce **lojistik regresyon** (yorumlanabilir katsayı = "artist ağırlığı gerçekte ne kadar önemliymiş" sorusuna cevap), hacim büyüdükçe **gradient boosted trees (LightGBM/XGBoost, pairwise/lambda-rank objektif)**.
- Kritik uyarı: bugünkü etiketler yalnız *gösterilen* adaylardan geliyor (aşağıda §5'te açıyorum) — bu yüzden ham `accept` etiketiyle naif eğitim, seçim yanlılığını (selection bias) modele geri besler.

Kısacası: mevcut formülü "yanlış" diye atmayın, onu **bootstrap/prior** olarak tutup üstüne öğrenen bir re-ranker koyun (skoru sıfırdan yazmak yerine `raw_score`'u LTR modelinin bir özelliği yapmak — cold-start'ta model prior'a yakın davranır, veri büyüdükçe kendi ağırlıklarını bulur).

2) Hibrit filtreleme: şu an tek katman, olması gereken üç katman

Bugünkü motor tamamen **content-based** (şarkı/sanatçı/tür örtüşmesi) + bir tutam **rule-based hard filter** (cinsiyet, block, anti-tekrar). **Collaborative filtering (CF)** bileşeni hiç yok — yani "A ve B'nin dinleme profili benzemiyor ama geçmişte A'ya çok benzeyen kullanıcılar B'yi beğenmiş" sinyali sıfır.

Hibrit mimari önerisi (üç katman, birbirini ikame değil tamamlayıcı):
- **Knowledge-based (hard filter):** cinsiyet, block, yaş — değişmez, zaten doğru yerde.
- **Content-based (mevcut çekirdek):** `s_song/s_artist/s_genre` — açıklanabilir, cold-start'a dayanıklı, ama tavan var (Gemini'nin "klonlama" eleştirisi buradan çıkıyor: içerik benzerliği tek başına gittiğinde sistem kaçınılmaz olarak "aynı olan"ı ödüllendirir).
- **Collaborative (implicit feedback):** `match_requests`/`match_passes` üzerinden **Bayesian Personalized Ranking (BPR)** veya **implicit ALS** ile latent kullanıcı/aday faktörleri. Bunun matematiksel avantajı: içerik sinyali yakalayamayan "neden bilmiyorum ama bu ikisi anlaşıyor" korelasyonunu (davranışsal uyum, ton, mizah — hiçbirinin `user_track_weights`'te izi yok) yakalar. `S_final = f(content_score, cf_score)` şeklinde iki bağımsız sinyalin (ideal olarak zayıf korelasyonlu) birleşimi, tek sinyale göre her zaman daha yüksek ranking kalitesi verir (ensemble'ın temel istatistiksel gerekçesi: varyans azaltma + farklı hata modları).
- Veri hacmi uyarısı: BPR/ALS için yeterli `accept`/`pass` etiketi lazım (kaba kural: latent faktör boyutu × 10-20 gözlem/kullanıcı). Rosso'nun ölçeğinde bu katman muhtemelen 6-12 ay sonra devreye girecek; şimdiden `match_requests`/`match_passes` şemasının (zaten var) bu amaçla korunması yeterli hazırlık.

3) Embedding: jsonb-cosine bir "gömme" değil, elle yazılmış özellik mühendisliği

`genre_cosine(a jsonb, b jsonb)` PL/pgSQL döngüsüyle iki seyrek sözlük üzerinde kosinüs hesaplıyor — matematiksel olarak doğru ama bu bir *embedding* değil, elle tanımlı bir öznitelik uzayı (tür isimleri = boyutlar). Sorunları:
- Boyutlar birbirinden bağımsız kabul ediliyor: "dream pop" ve "shoegaze" ayrı eksenler, aralarında 0 korelasyon varsayılıyor (Chat GPT'nin genre-graph eleştirisi aynı köke iniyor, ama benim vurgum istatistiksel: bu, kovaryans matrisini kimlik matrisi (identity) kabul eden bir model — yanlış ama düzeltilebilir).
- Seyreklik: az veri olan kullanıcıda vektör çok az anahtar içerir → kosinüs ya 0 ya gürültülü.

Gerçek bir öğrenilmiş gömme için iki pratik yol:
- **track2vec / item2vec (skip-gram, negative sampling):** `play_events` sekanslarını "cümle", track'leri "kelime" gibi ele alıp düşük boyutlu (32-64d) yoğun vektör öğren. Aynı oturumda/aynı playlist'te sık birlikte görülen şarkılar yakın vektöre düşer — genre etiketi olmadan bile öğrenilir, "komşu tür" problemi (Chat GPT'nin shoegaze→dream pop örneği) otomatik çözülür çünkü model kategorik etikete değil, birlikte-görülme istatistiğine bakar.
- **Two-tower neural retrieval:** bir kule kullanıcı özelliklerini (davranışsal + agregat track2vec ortalaması), diğer kule aday özelliklerini aynı gömme uzayına projekte eder; eğitim sinyali `accept`/`pass` (contrastive/softmax loss). Bu, CF katmanının (madde 2) nöral versiyonu — ANN (HNSW/pgvector) ile aday üretimi doğrudan bu uzaydan yapılabilir (Codex'in önerdiği pgvector geçişiyle aynı altyapı, farklı embedding kaynağı).

Önemli sıralama notu: embedding'e geçmeden önce yeterli `play_events`/etkileşim hacmi lazım; aksi halde öğrenilen vektörler mevcut jsonb-cosine'den daha gürültülü olur. Bu bir "sonra" adımı, "önce" değil.

4) MMR — kodda söylenen var, yapılan yok

`0049_social_read_rpc.sql`'deki yorum satırı `get_suggestions` için "aynı baskın türden çok aday gelmesin diye... DISTINCT ON ile seyreltilir (MMR-benzeri hafif)" diyor, ama fonksiyonun gövdesinde böyle bir `DISTINCT ON` veya çeşitlilik adımı yok — sorgu düz `ORDER BY raw_score DESC LIMIT p_limit`. Yani belgelenen davranış ile kod arasında fark var; bu hem Grok'un "homojen batch" gözlemini doğruluyor hem de kökeni gösteriyor: MMR *tasarlanmış* ama *uygulanmamış*.

MMR'ı doğru kurmak için matematiği netleştirmek gerekiyor:

```
MMR(d) = argmax_{d ∈ R\S} [ λ · Sim(d, u) − (1−λ) · max_{s ∈ S} Sim(d, s) ]
```

- `R`: aday havuzu (skorlanmış), `S`: şimdiye kadar seçilen kartlar, `u`: kullanıcı.
- `Sim(d,u)` = bugünkü `raw_score`. `Sim(d,s)` = **iki adayın birbirine olan benzerliği** — bunun için ayrı bir metrik gerekir (örn. `genre_cosine(d, s)` + ortak sanatçı Jaccard'ı); şu an sistemde adaylar-arası benzerlik hiç hesaplanmıyor, sadece kullanıcı↔aday var. Bu, MMR'ı "gerçekten" kurmadan önce eklenmesi gereken eksik bir bileşen.
- `λ` günlük 5 slotta pratik değeri: literatürde 0.7-0.8 civarı başlanır (Grok'un önerdiği "4 yüksek uyum + 1 sürpriz" oranıyla kabaca örtüşüyor — λ=0.8 uygulandığında greedy seçim doğal olarak ~4:1 dengeye yakınsar).
- Uygulama noktası: MMR bir **re-ranking** adımıdır, `pair_match_score`'u değiştirmez — `build_match_batch`'te `ORDER BY raw_score DESC LIMIT 5` yerine, önce `LIMIT 30-50` aday çek, sonra PL/pgSQL veya edge function'da greedy MMR ile 5'e indir. SQL içinde greedy MMR yazmak zahmetlidir (iteratif seçim, set-based SQL'e iyi oturmaz); bu adımın uygulama katmanına (`build_match_batch` çağrısını saran bir servis fonksiyonu) taşınması daha sürdürülebilir.

5) Exploration–exploitation: sistem şu an %100 exploitation, ve bu ölçüm verisini kirletiyor

`build_match_batch` saf `ORDER BY raw_score DESC LIMIT 5` — yani **greedy/pure exploitation**. Bunun ürün riski (Grok'un yorgunluk gözlemi) kadar önemli bir **ölçüm riski** de var: kullanıcı yalnızca modelin "yüksek" dediği adaylara `accept`/`pass` verebiliyor; model asla "orta skorlu ama gerçekte iyi" adayı test edemiyor. Bu klasik **presentation/exposure bias** — zamanla eğitim verisi (madde 1'deki LTR için) sistematik olarak yanlı hale gelir, çünkü yalnız modelin zaten "iyi" dediği bölgeden etiket toplanıyor (feedback loop / öz-doğrulayan kehanet).

Pratik çözüm sırası (maliyetten düşükten yükseğe):
- **ε-greedy:** günlük 5 slottan 4'ü top-skor, 1'i (küçük ε olasılıkla) skor bandının ortasından rastgele — bu zaten Grok'un "1 wild card" önerisiyle örtüşüyor ama benim eklediğim gerekçe farklı: bu sadece UX çeşitliliği değil, **modelin kendini doğrulamasını önleyen zorunlu bir istatistiksel araç**.
- **Thompson Sampling / bandit üstünde belirsizlik:** her adayın skoru tek nokta tahmini değil, bir dağılım (örn. az veri olan yeni kullanıcı adayları için daha geniş varyans) olarak tutulup örneklenirse, keşif otomatik olarak belirsizliğin yüksek olduğu (yani hakkında az şey bilinen, çoğunlukla yeni/niş) adaylara kayar — cold-start adaylarına doğal bir "şans" mekanizması.
- **Propensity (gösterim olasılığı) kaydı:** hangi ε/bandit politikasıyla hangi adayın gösterildiği loglanmalı (`match_daily_slots`'a `exposure_prob` gibi bir alan). Bunsuz, ileride "bu yeni ranker eskisinden iyi mi?" sorusuna offline cevap verilemez (madde 6).

6) Offline değerlendirme: "skor yükseldi" bir metrik değildir

Terra bu başlığı açmış ama ben somutlaştırıyorum. Şu an sistemde skor kalitesini gözlemlenmiş sonuçla karşılaştıran hiçbir offline değerlendirme yok. Önerilen ölçüm iskeleti:

- **Kalibrasyon, ranking değil:** `_affinity_pct`'teki sigmoid (merkez 0.35, keskinlik 10) tamamen elle seçilmiş — hiçbir gerçek `accept` oranına fit edilmemiş. Doğrusu: biriktirilen `(raw_score, accept_etiketi)` çiftleriyle **isotonic regression** veya **Platt scaling** ile kalibrasyon eğrisi öğrenmek. Bunun testi kolay: kullanıcıları raw_score'a göre 10 dilime ayırıp her dilimde gerçek accept oranını çizin (reliability diagram) — eğri şu anki sigmoid'den belirgin uzaksa, kullanıcıya gösterilen "%87 uyum" gerçek kabul olasılığını yansıtmıyor demektir (güven kalibrasyonu = ürün güveni).
- **`get_match_slots`'taki percent_rank kendine referans veriyor:** `percent_rank() OVER (ORDER BY s.raw_score)` burada zaten **seçilmiş top-5 batch'in kendi içinde** hesaplanıyor (`v_pool` = o günün 5 slotu). Yani bir kullanıcının en düşük skorlu kartı, global popülasyona göre aslında %60'lık dilimde olsa da, kendi 5'lisi içinde otomatik olarak en düşük yüzdelik (~%1-20 bandı) alır — bu istatistiksel olarak yanlış bir referans çerçevesi (self-referential percentile). `get_suggestions`'taki percent_rank daha doğru çünkü tüm filtrelenmiş havuz üzerinden hesaplanıyor; `get_match_slots` da aynı mantığa (günlük batch'i seçmeden önceki geniş havuzun percentile'ını slot'a yazıp saklamak) geçmeli.
- **Sıralama metrikleri:** yeterli etiket birikince `Precision@5` (5 karttan kaçı accept), `NDCG@5` (accept + ilk mesaj gibi kademeli ödülle), pass-sonrası-tekrar-gösterim oranı. Bunlar zaman bazlı ayrılmış (train geçmiş, test gelecek) veri üzerinde ölçülmeli — sızıntıyı (leakage) önlemek için "gelecekteki accept bilgisini geçmiş sıralamayı doğrulamakta kullanma" kuralına uyulmalı.
- **Off-policy/counterfactual değerlendirme:** madde 5'teki propensity kaydı varsa, yeni bir ranker'ı canlıya çıkmadan **Inverse Propensity Scoring (IPS)** veya **doubly robust estimator** ile geçmiş loglardan tahmini performansı hesaplanabilir — her model değişikliğinde pahalı A/B testine gerek kalmadan ilk filtre.

7) Cold start: 0.5 nötr sabiti bir "çözüm" değil, geçici bir bant-aid

`0051_social_match_null_guard.sql`'in çözümü doğru operasyonel refleks (batch çökmesin) ama istatistiksel olarak `behavior_similarity` eksik profilde sabit `0.5` döndürmek, "bu eksende hiçbir bilgim yok" ile "bu eksende ortalama bir kullanıcıyım" arasındaki farkı siliyor — ikisi çok farklı önermeler. Aynı problem `genre_cosine`/`s_artist`'in eksik veride `0`'a düşmesinde de var: "veri yok" ile "hiç örtüşme yok" matematiksel olarak eşitleniyor, oysa ilki belirsizlik, ikincisi gözlemlenmiş fark.

Daha sağlam cold-start yaklaşımları:
- **Empirical Bayes / shrinkage:** eksik eksende sabit 0.5 yerine, o eksenin **popülasyon ortalamasına** (veya kullanıcının doldurduğu diğer eksenlerden hiyerarşik tahmin) çek. Pratikte fark küçük görünür ama az veri olan kullanıcıların skorlarını sistematik olarak ortalamaya "büzer" (shrink), bu da düşük-veri kullanıcıların yanlışlıkla aşırı yüksek/düşük skorlanmasını önler.
- **Ağırlık maskeleme yerine ağırlık yeniden dağıtımı:** Terra'nın önerdiği "veri yoksa o eksen sıfır sayılmaz, kalan sinyaller normalize edilir" ilkesi istatistiksel olarak doğru refleks — eksik veriyi 0 ile doldurmak (missing-as-zero) yerine, mevcut eksenler üzerinden ağırlıkları yeniden normalize etmek (missing-at-random varsayımıyla) yanlılığı azaltır.
- **İçerik-tabanlı bootstrap:** hiç `play_events` yokken (gerçek soğuk kullanıcı), onboarding'de seçilen 3-5 tür/sanatçıdan kaba bir `genre_vector` üretip düşük güven katsayısıyla skora sokmak, "0 = eşleşme yok" yerine "az bilgi ama sıfır değil" der.
- **Popülerlik prior'ı + azalan ağırlık:** ilk N gün boyunca cold-start kullanıcıya popülerlik-ağırlıklı (genel beğenilme oranı yüksek) adaylar biraz daha fazla enjekte edilip, veri biriktikçe bu prior'ın ağırlığı üstel olarak düşürülür (`weight = exp(-t/τ)`) — Netflix/Spotify'ın klasik "popularity fallback with decay" deseni.

8) Öncelik sırası (ML/istatistik ekseninden, mevcut mimariyi bozmadan)

1. **Ölçüm altyapısı önce, model sonra:** `match_daily_slots`'a `exposure_prob`/politika etiketi ekleyin — bugünkü greedy politikayla bile loglanmazsa, yarının hiçbir öğrenen modeli doğru değerlendirilemez.
2. **Küçük ama gerçek keşif:** günlük 5'in 1'ine ε-greedy enjeksiyonu — ürün tarafında Grok'un önerisiyle aynı görünür ama asıl amaç etiket yanlılığını kırmak.
3. **Kalibrasyon eğrisi:** `_affinity_pct` sigmoid'ini gerçek `accept` oranına isotonic regression ile fit edin; elle seçilmiş 0.35/10 sabitlerini veri belirlesin.
4. **`get_match_slots` percentile düzeltmesi:** self-referential 5-öğe percentile yerine, batch oluşturulmadan önceki geniş havuzun percentile'ını sakla.
5. **Gerçek MMR:** aday-aday benzerlik metriği ekleyip `build_match_batch`'i "aday havuzu → MMR re-rank → top-5" olarak ikiye ayırın; yorum satırındaki vaadi kodla eşitleyin.
6. **LTR'ye geçiş (veri birikince):** `raw_score`'u tek özellik yapıp lojistik regresyon/GBDT ile `accept` etiketinden öğrenen bir re-ranker katmanı ekleyin; mevcut formülü onun prior'ı olarak koruyun.
7. **Embedding/CF (en son, en yüksek getiri, en yüksek veri eşiği):** track2vec + two-tower + ANN — Codex'in pgvector altyapı önerisiyle aynı rayda, kaynağı öğrenilmiş gömme olacak şekilde.

---
Claude Opus 4.8

Bu inceleme yalnızca üç dosyada **gerçekten yazılı olan koda** dayanıyor: `0044_social_match_engine_rpc.sql` (skor motoru + günlük batch), `src/lib/vibe-cards/match.ts` (Vibe Kartı arketip eşleştirmesi) ve `src/lib/social/discover.ts` (okuma katmanı). Vizyon dokümanlarındaki hedefleri değil, migration'daki formülü referans aldım. Diğer modellerin yazdıklarını tekrarlamıyor, kodun kendisinde gördüğüm somut davranışlar üzerinden gidiyorum.

**0) Kodun bugün fiilen yaptığı (formülün net hâli)**

`pair_match_score`:
- `s_song = (strip_overlap(now) + strip_overlap(evergreen)) / 2`
- `s_core = 0.40·s_song + 0.30·s_artist + 0.30·s_genre`
- `raw_score = 0.85·s_core + 0.15·behavior_similarity`

`build_match_batch`: aday havuzu → hard filtre → `pair_match_score` her aday için → `ORDER BY raw_score DESC LIMIT 5` → `match_daily_slots`'a yaz. Kartta görünen `affinity_pct` bu dosyada üretilmiyor; `raw_score` ham saklanıyor, yüzde başka RPC'de (percentile) hesaplanıyor (`discover.ts` sadece `Math.round(r.affinity_pct)` alıyor).

Buradan kritik gerçek: **skorlama katmanı `raw_score`, sunum katmanı percentile.** İkisi aynı sayı değil. Bu iyi bir ayrım ama incelenmesi gereken bütün istatistiksel riskler (aşağıda) percentile adımında toplanıyor.

**1) Ürün stratejisi — motor "klon" üretmeye kilitli**

Formülün %70'i doğrudan örtüşme (şarkı + sanatçı), %30'u tür kosinüsü. `behavior_similarity` sadece %15 ve o da "ne kadar benzer davranıyorsunuz" ölçüyor (mutlak farkın tersi). Yani sistem baştan sona **"bana en çok benzeyeni bul"** diyor. Kodda tamamlayıcılık (asimetri), niyet durumu, mesafe, zaman bağlamı — hiçbiri yok. Bu bir ürün kararı değil, formülün yan etkisi: motor yapısal olarak en homojen 5 kişiyi seçmek zorunda çünkü `ORDER BY raw_score DESC LIMIT 5` dışında hiçbir çeşitlilik/serendipity mekanizması yok. Strateji sorusu şu: Rosso "kendini bulma" mı yoksa "keşif" mi vaat ediyor? Kod bugün sadece birincisini yapabiliyor; ikincisi için motorda hiç yer yok.

**2) Ölçeklenebilirlik — yorumdaki "Multi-Channel Retrieval" kodda yok**

Dosya başındaki yorum "genre kosinüs + track overlap adayları → hard filter → heavy scoring → top-5" diyor ama `build_match_batch` içinde **aday üretimi (candidate generation) adımı yok.** `candidates` CTE'si sadece hard filtre uyguluyor (discoverable + cinsiyet + block + pass + mevcut istek + track weights var mı). Ardından **filtrelenmiş havuzun tamamı** `CROSS JOIN LATERAL pair_match_score` ile tek tek skorlanıyor. Yani:
- Kullanıcı başına maliyet = uygun aday sayısı × (iki `strip_overlap` + artist agregasyonu + genre kosinüs + behavior).
- Her `strip_overlap`/artist bloğu `user_track_weights` üzerinde `GROUP BY` + `JOIN` yapıyor; `pair_match_score` içinde `user_track_weights`'e en az **6 ayrı tarama** var (now, evergreen, artist-a, artist-b, rare-a, rare-b).
- Tüm havuz için günlük batch → efektif **O(N²)** ağır skorlama. HNSW/pgvector yorumda "v2'ye ertelendi" deniyor ama v1'de hiçbir üst-sınır (candidate cap) da yok.

Bin kullanıcıda sorun olmaz; on binlerde günlük cron patlar. En düşük maliyetli düzeltme: skorlamadan önce ucuz bir ön-eleme (`genre_cosine` ya da paylaşılan sanatçı sayısı üstünden `LIMIT 200`) koyup ağır skoru sadece o havuza uygulamak — yorumun zaten vaat ettiği şey, sadece kodlanmamış.

**3) Veri kalitesi — `strip_overlap` ve artist örtüşmesi matematiksel olarak tuhaf**

`strip_overlap` payı: `sqrt(sum(final_weight_a · final_weight_b))`. Paydası: `sqrt(sum(a) · sum(b))`. Aynı desen `s_artist`'te de var (`sqrt(sum(wa·wb)) / sqrt(sum_a·sum_b)`).

Bu **ne kosinüs ne Jaccard.** Gerçek kosinüs payı `sum(a·b)` olurdu (sqrt'siz). Paydaki `sqrt` boyut olarak paylaşılan kütlenin kareköküyle toplam kütlenin karekökünü kıyaslıyor; birimler tutmuyor. Pratik sonuç: az sayıda ama ağır ortak parçası olan iki kullanıcıda skor beklenenden **düşük**, çok sayıda hafif ortakta oynak çıkar. Monoton artıyor (daha çok örtüşme → daha yüksek skor) yani "tümden bozuk" değil, ama 0..1 aralığı ve dağılımı yanıltıcı. `raw_score` percentile'a çevrildiği için nihai kullanıcı bunu doğrudan görmez — ama percentile'ın girdisi bozuksa sıralama da bozulur. En azından bir doğrulama testi (bilinen iki vektör için beklenen skor) yazılmalı; şu an SQL fonksiyonlarının hiçbirinin testi yok.

`genre_cosine` ise doğru: `a`'nın anahtarları üstünden dot + |a|, `b` üstünden |b|, `NULL` guard'ları yerinde. Buradaki tek risk — tür vektörleri normalize değilse popülariteye kayar, ama kosinüs zaten normalize ettiği için tolere edilebilir.

**4) A/B test — ağırlıklar migration gövdesine gömülü, deneye kapalı**

`0.40 / 0.30 / 0.30` ve `0.85 / 0.15` katsayıları doğrudan `pair_match_score` fonksiyon gövdesinde sabit. Bir config tablosu, bucket/variant kolonu veya parametre yok. Sonuç: **bir ağırlığı denemek için yeni migration + fonksiyon `CREATE OR REPLACE` gerekiyor**, ve herkese aynı anda uygulanıyor (kohort ayrımı imkânsız). Bu, "hangi ağırlık daha iyi eşleşme üretiyor" sorusunu deneysel olarak yanıtlamayı engelliyor. Minimum çözüm: katsayıları `match_config(variant, w_song, w_artist, w_genre, w_behavior)` gibi bir tablodan okuyan bir imza; `build_match_batch` kullanıcının variant'ına göre parametre geçsin. Bu olmadan tüm ağırlık tartışması (bu dokümandaki dâhil) teori olarak kalır — ölçülemez.

Ayrıca ölçüm tarafı da eksik: `match_passes` ve `match_requests` var ama batch'in hangi variant/skor dağılımıyla üretildiğine dair bir iz `match_daily_slots`'ta yok (sadece `raw_score`, `now/evergreen_overlap`, `shared_rare`). Deney sonucunu skorla ilişkilendirmek için en azından üretim zamanındaki formül sürümü saklanmalı.

**5) Etik / gizlilik — hard filtre sağlam, iki boşluk var**

İyi olanlar (kodda gerçekten var): `SECURITY DEFINER + SET search_path` + `auth.uid()`/`service_role` guard'ı IDOR'a karşı doğru; `are_blocked` çift yönlü; `is_discoverable` respekt ediliyor; `anon`'dan `REVOKE EXECUTE`; `discover.ts` özel bucket'a 1 saatlik signed URL üretiyor ve davranış eksenlerini (intentionality vb.) UI'a hiç sızdırmıyor (yalnız `nowOverlap`/`evergreenOverlap` dışarı çıkıyor). Bu baseline dürüst.

İki boşluk:
- **Yaş filtresi yok.** `candidates` CTE'sinde cinsiyet (`gender`/`gender_pref`) çift yönlü filtreleniyor ama yaş/yaş-tercihi filtresi hiç yok — oysa `discover.ts` kartta `age` gösteriyor. Bir dating-benzeri yüzeyde yaş eşleştirmesinin (ve özellikle reşit olmayan koruması) skor öncesi hard filtrede olmaması hem ürün hem yasal risk. Bunun başka katmanda çözülüp çözülmediği bu üç dosyadan görünmüyor; görünmüyorsa açık bir boşluk.
- **Çıkarım riski:** `match_daily_slots` ham `raw_score` + iki overlap + `shared_rare` saklıyor. Bu satırlara erişimi olan biri, iki kullanıcının müzikal yakınlığını ve nadir ortak sanatçılarını görebilir — RLS'in bu tabloda ne kadar sıkı olduğu 0044'te tanımlı değil (guard sadece batch üretimini koruyor, okuma tarafını değil). Okuma RPC'lerinin (`get_match_slots`) yalnız çağıran kullanıcının satırlarını döndürdüğünü ayrı bir migration'da doğrulamak şart.

**6) Cold start — üç ayrı yerde kırılgan, biri tehlikeli**

- **Aday tarafı:** `AND EXISTS (... user_track_weights ...)` sayesinde taste verisi olmayan aday havuza girmiyor — doğru. Ama bu, yeni kullanıcının **başkalarının havuzunda da görünmemesi** demek; L2 yüklemesi bitene kadar hem kart alamaz hem kart olamaz. Sessiz bir "hayalet" dönemi.
- **Percentile tarafı:** `affinity_pct` percentile tabanlı. Havuz 5 kişiyken percentile istatistiksel olarak anlamsız — biri "%92 uyum" görebilir ama bu sadece "5 kişiden en iyisi" demektir. Küçük havuzda percentile şişer, kullanıcıya sahte kesinlik satar.
- **Tehlikeli olan — `behavior_similarity` NULL davranışı:** Fonksiyon her eksende `COALESCE(...,0)` yapıp `1.0 - mean(|a−b|)` döndürüyor. İki kullanıcının da `user_taste_profile` satırı yoksa tüm eksenler `0`, fark `0`, similarity **`1.0` (maksimum)**. Yani profili olmayan iki kişi, davranışsal olarak "kusursuz uyumlu" sayılıyor ve `raw_score`'a %15 tam puan ekliyor. Cold start'ta tam da profillerin eksik olduğu anda bu, en boş iki kullanıcıyı yapay olarak yukarı çekebilir. Düzeltme: profil satırı yoksa behavior eksenini nötrle (skordan çıkar ve ağırlığı yeniden dağıt), `0`'ı "eşit derecede sıfır" saymaktan kaçın.

`match.ts` cold start'ı ise iyi yönetiyor: profil yoksa/yetersizse `pickVibeCardId(seed)` deterministik hash fallback'i herkese bir kart veriyor — sosyal motorun aksine burada boş kalma yok.

**7) Feedback loop — pratikte yok**

`match_passes` ve `match_requests` yalnızca **negatif filtre** olarak kullanılıyor (`NOT EXISTS`). Yani "Geç" bir daha o kişiyi göstermiyor ama **skoru hiç eğitmiyor.** Kullanıcı sürekli aynı türü/mood'u geçiyorsa sistem ertesi gün yine aynı profili yüksek skorla getirir; öğrenme sinyali skora geri beslenmiyor. Kabul/ret oranı da ağırlıklara dönmüyor (zaten §4'teki sabit katsayılar buna izin vermez). Bu, "algoritma beni dinlemiyor" hissinin doğrudan kaynağı. Minimum kapalı-döngü: geçilen adayların tür/davranış imzasından bir kullanıcı-bazlı ceza vektörü çıkarıp `raw_score`'a küçük bir negatif terim eklemek — formülü yıkmadan, ek bir bileşen olarak.

**8) Edge case'ler (kodda somut)**

- **`ON CONFLICT (user_id, candidate_id, batch_date) DO NOTHING`:** batch gün içinde yeniden çalışırsa mevcut slotlar güncellenmez. Havuz gün ortasında değişse (yeni discoverable kullanıcı, yeni taste verisi) o gün yansımaz. Determinizm için iyi, tazelik için kötü — kabul edilen bir denge ama bilinçli seçilmeli.
- **Havuz < 5:** `LIMIT 5` sessizce daha az satır döndürür; `build_match_batch` `v_inserted` döndürüyor ama boş/ince gün için bir sinyal/telafi yok. Empty state UI'a bırakılmış.
- **`shared_rare` "nadir" tanımı:** `ORDER BY combined ASC LIMIT 3` = en düşük **ortak ağırlıklı** sanatçılar. Bu gerçek kullanıcı-IDF (kaç kişide geçiyor) değil, sadece "bu iki kişide az dinlenen". Havuz büyüdükçe ağır dinlenen popüler sanatçılar da "nadir" görünebilir → buz kırıcının "özel" hissi erir. Sonra `jsonb_agg(... ORDER BY combined DESC)` ile tekrar tersine sıralanıp döndürülüyor; net etki: ortak sanatçılardan en düşük 3 kombine ağırlıklı olanı, çokdan aza. Tanım tutarlı ama "nadir" kelimesi yanıltıcı.
- **`s_song` ortalaması:** now ve evergreen `0.5/0.5` sabit ortalanıyor. Evergreen verisi olmayan (yeni) kullanıcıda `s_ever ≈ 0`, `s_song` yarıya iner → yeni kullanıcı yapısal olarak dezavantajlı. Bu da bir cold start alt-vakası.
- **`match.ts` beraberlik/tekil eksen:** eşit skorda `VIBE_CARD_ORDER`'daki ilk kart kazanıyor (`night-melancholist` lehine sistematik bias). Ayrıca tek aktif eksende bile eşleştirme yapılıyor (`count >= 1`) → tek sinyalli kullanıcıya güvenilmez arketip atanabilir. Minimum aktif-eksen eşiği (örn. ≥3) daha dürüst olur.
- **`countryDiversity` normalize:** `/5` ile sıkıştırılıyor; 5+ ülke hep `1.0`. Küçük bir tavan ama arketip ayrımını zayıflatan bir varsayım (dünya gezgini ile 5 ülkeli aynı).

**Özet teşhis (bu perspektiften):** Motor makul bir v1 iskeleti ama üç şey acil: (a) `behavior_similarity`'nin NULL→1.0 açığı (yanlış eşleşme üretir), (b) ağır skorun tüm havuza tam-tarama uygulaması (ölçekte çöker) — yorumun vaat ettiği candidate cap kodlanmalı, (c) ağırlıkların deneye kapalı olması (hiçbir iddia ölçülemez). Bunun ötesinde `strip_overlap`/artist payındaki `sqrt` matematiksel olarak gözden geçirilmeli ve feedback loop en azından basit bir "pass cezası" ile kapatılmalı. Formülün kendisi değil, formülün **öğrenememesi, ölçülememesi ve boş profilde şişmesi** asıl risk.

---

## Claude Sonnet 5

Bağımsız inceleme — ML/istatistik perspektifi. Kod: `pair_match_score` + `build_match_batch`
(migration `0044`, null-hardening `0051`), `genre_cosine`/`behavior_similarity`/`strip_overlap`,
`get_match_slots`/`get_suggestions` (`0049`), `src/lib/social/discover.ts`, `src/lib/vibe-cards/match.ts`,
`worker/app/matching/matcher.py` + `normalize.py`. Vizyon: `sosyal-platform-kararlari.md` §1.10–1.13, §2.1–2.5.
Önceki bölümlerin (özellikle GPT-5.6 Terra ve GPT) ürün/mimari tespitlerini tekrar etmiyorum;
odak, mevcut formülün istatistiksel varsayımlarını netleştirmek ve somut alternatif çerçeveler önermek.

## 1) Şu anki motor gerçekte "collaborative filtering" değil — saf content-based

`pair_match_score` şarkı/sanatçı/tür örtüşmesini ve davranışsal benzerliği kullanıyor; bunların
hepsi **tek kullanıcının kendi öznitelikleri** (content features). Klasik CF tanımı farklıdır:
"A ve B'nin davranışı geçmişte benzer sonuç üretmiş kullanıcı çiftlerinden öğrenilir" — yani
başka kullanıcı çiftlerinin *sonuç* verisi (eşleşme isteği, kabul, mesajlaşma) modele girer.
Rosso'da bu veri (`match_requests`, `match_daily_slots.state`, sohbet uzunluğu) zaten toplanıyor
ama hiçbir yerde bir CF modeline beslenmiyor — GPT/Gemini'nin "öğrenen sistem" önerisi doğru
yönde ama şu an tanımsız bir "sonra ekleriz" kutusu. Somut formülasyon:

```text
İki ayrı gizli uzay (latent space) öner, birbirinin yerine geçmesin:

  E_content(u)  — açıklanabilir: genre_vector + audio-feature özeti + davranışsal skalerler
                  (bugünkü S_core + S_davranış'ın devamı, YORUMLANABİLİR kalmalı — kart metni buradan)

  E_cf(u)       — açıklanamaz ama güçlü: user×user etkileşim matrisinden (istek/kabul/mesaj
                  uzunluğu, implicit "positive" sinyal) düşük-ranklı faktörizasyon (ALS veya
                  BPR-style pairwise ranking loss, rank 8–16) ile öğrenilen gömme.
                  "Tür/sanatçı bambaşka ama bu tip insanlar hep birbirini kabul ediyor" gibi
                  genre-taksonomisinin YAKALAYAMADIĞI korelasyonları taşır.

S_final = f(E_content benzerliği, E_cf benzerliği)   — sabit 0.85/0.15 değil, ikisi ayrı ayrı
                                                        offline'da NDCG'ye katkısı ölçülüp
                                                        ağırlıklandırılır (bkz. §5).
```

`E_cf` bugün **eğitilemez** — veri hacmi (kaç kabul edilmiş eşleşme var?) muhtemelen faktörizasyon
için yetersiz (bkz. §6, sparsity). Bu yüzden öncelik CF modelini bugün kurmak değil, **sonuç
etiketlerini (istek→kabul→ilk mesaj→N-mesaj sohbet) CF-hazır bir tablo olarak şimdiden
materialize etmek** — model gecikmeli gelsin, veri gecikmeli toplanmasın.

## 2) Nadir zevk ağırlıklandırması — IDF'nin ötesinde: istatistiksel şaşırtıcılık çerçevesi

ChatGPT bölümü ve vizyon §1.11 klasik IR ağırlığını öneriyor: `IDF(t) = ln((1+N)/(1+DF(t))) + 1`,
her ortak öğe bağımsız katkı yapar ve toplanır. Bunun iki matematiksel zayıflığı var: (a) öğeler
arası korelasyonu görmez — "Slowdive + Cocteau Twins + Beach House" ortaklığı üç bağımsız nadir
öğe gibi sayılır, oysa aynı alt-türün üç örneği olduğundan bilgi içeriği üç kat değildir (GPT-5.6
Terra'nın "yakınsayan farklı türler" gözlemiyle aynı kökten bir sorun, farklı belirtisi); (b) küçük
kütüphaneli (cold-start) kullanıcıda az örnek üzerinden hesaplanan örtüşme, örneklem büyüklüğünü
hiç dikkate almadan büyük kütüphaneli kullanıcıyla aynı ölçekte muamele görür.

**Alternatif çerçeve — örtüşmeyi bir hipergeometrik anlamlılık testi olarak modelle** (terim
ağırlıklandırması değil, şans-düzeltmeli istatistiksel şaşırtıcılık):

```text
N     = katalogtaki toplam kanonik eser sayısı
n_A   = kullanıcı A'nın (evergreen+now ağırlıklı) kütüphane büyüklüğü
n_B   = kullanıcı B'nin kütüphane büyüklüğü
X     = A∩B gözlenen ortak eser sayısı (final_weight ile ağırlıklı toplam da olabilir)

Şans altında beklenen örtüşme (hipergeometrik ortalama):
  μ = n_A · n_B / N

Varyans (hipergeometrik):
  σ² = μ · (N - n_A)/N · (N - n_B)/(N - 1)

Şaşırtıcılık skoru:
  z = (X - μ) / σ

  z ≈ 0   → örtüşme tesadüfle açıklanır (sinyal yok, ana akım iki kullanıcı da geniş dinliyor)
  z >> 0  → şans ile açıklanamayacak kadar fazla örtüşme (gerçek nadir zevk ortaklığı)
```

Bu, IDF'nin aksine **iki kullanıcının kütüphane büyüklüğünü çarpımsal olarak** null-modele koyar:
büyük kütüphaneli (heavy-user) çift zaten daha yüksek `μ` bekler, dolayısıyla "çok dinleyen ile
her şeyi paylaşıyor" durumunu otomatik cezalandırır — GPT-5.6 Terra'nın DF'nin heavy-user'lardan
şiştiği eleştirisini IDF'yi terk etmeden değil, **null modelin kendisini büyüklüğe duyarlı yaparak**
çözer. `z` küçük örneklemde (cold-start) doğal olarak sıfıra yakın kalır (σ büyük payda) — sinyal
"yok" değil "belirsiz" olarak davranır, bu da §4'teki bandit belirsizlik terimiyle doğrudan bağlanır.

Korelasyonlu-nadir-öğe sorunu (a) için: `X` hesaplanırken ham eser sayısı değil, **artist/tür
kümesine sıkıştırılmış** (deduplicated) ortak küme kullanılmalı — üç shoegaze şarkısı bir "nadir
küme kanıtı" sayılır, üç bağımsız kanıt değil. Bu, GPT'nin "Genre Graph" önerisiyle aynı probleme
işaret eder ama çözüm istatistiksel: kümeleme sonrası z-testi, ağaç/graf mesafesi değil.

`shared_rare` chip'i için de aynı çerçeve kullanılabilir: chip olarak gösterilecek öğe, en yüksek
`z` katkısını yapan tekil eser/sanatçı olsun (bugünkü "en düşük combined weight" sıralaması yerine)
— Grok'un işaret ettiği "havuz büyüyünce chip mainstream'e kayar" riskini z-skoru örneklem
büyüklüğüne göre otomatik kalibre ettiği için daha yavaş büyütür.

## 3) Embedding stratejisi — audio features ve metin

**Audio features (valence/energy/danceability/tempo):** Vizyon ve Gemini'nin önerdiği "ortalama
vektör + kosinüs" tuzağı var: bimodal dinleyici (hem ambient hem metal) ortalamada "orta enerji"
gibi görünür ve bu iki kullanıcıyı yanlışlıkla benzer/farklı gösterebilir. Öneri: her eksen için
tek skaler ortalama yerine **kaba histogram/kuantil vektörü** (örn. enerji için 5 kutulu histogram)
tutulsun; iki kullanıcı arası benzerlik kosinüs değil **Wasserstein (Earth-Mover) uzaklığı** ile
ölçülsün. Wasserstein, iki dağılımın "şeklini" karşılaştırır — iki bimodal dinleyici, ortalamaları
örtüşmese bile şekilce benzerse yüksek benzerlik alır; ortalama-tabanlı kosinüs bunu asla yakalayamaz.

**Metin (prompt/bio/ilgi alanları):** ChatGPT/Gemini'nin önerdiği sentence-embedding + kosinüs
doğru yön, ama gözden kaçan nokta kalibrasyon: ham embedding kosinüs benzerlikleri tipik olarak
dar bir bantta kümelenir (çoğu çift 0.3–0.6 arası, ayırt edicilik düşük) — bu, vizyon dokümanının
zaten genel skor için tespit ettiği "ham benzerlik 0.05–0.25 bandına yapışıyor" sorununun metin
ekseninde tekrarıdır. Çözüm aynı ilkeyi eksen bazında uygulamak: her yeni embedding ekseni skora
girmeden önce kendi popülasyon dağılımına göre **percentile/quantile-normalize** edilmeli (§2.1'de
sadece nihai skora uygulanan dönüşüm, her alt-eksene de uygulanmalı) — aksi halde dar bantlı bir
eksen, ağırlıklı toplamda pratikte etkisiz kalır ama "eklendi" sanılır.

**İki kule (two-tower) mimarisi not:** İleride bir CF/embedding modeli eğitilirse (bkz. §1),
kullanıcı temsili tek bir "beğeni sonucu"na (kabul/mesaj) karşı **contrastive/triplet loss** ile
öğrenilebilir: kabul edilen çiftler gömme uzayında yakınlaştırılır, geçilen çiftler uzaklaştırılır.
Bu, `E_cf`'yi elle mühendislik yapmadan verinin kendisinden öğrenmenin yolu — ama §6'daki veri
hacmi eşiği karşılanmadan denenmemeli (aksi halde gürültüden öğrenir, güven verici görünen ama
anlamsız bir gömme üretir).

## 4) MMR/çeşitlilik ve exploration-exploitation — deterministik yerine bandit çerçevesi

Vizyon §2.3/soru 10 MMR'yi öneriyor; Grok "5'in 1'i sürpriz" heuristiğini öneriyor. İkisi de
**deterministik ve sabit oranlı** — MMR'nin `λ` sabiti ve "1/5 sürpriz" oranı veriden bağımsız
elle seçilmiş knob'lar. İstatistiksel olarak daha ilkeli çerçeve: günlük 5 slotu bir **contextual
bandit** problemi olarak modelle.

```text
Her aday c için skor tek bir sayı değil, bir belirsizlik aralığıdır:
  score(c) = μ_c ± σ_c

  μ_c = pair_match_score raw_score (bugünkü nokta tahmin)
  σ_c = tahminin güven belirsizliği — az veri (cold-start, küçük kütüphane, §2'deki z-testinin
        küçük örneklem varyansı) → büyük σ_c; olgun profil → küçük σ_c

Sıralama, ham skor değil Bayesian-UCB ile:
  rank_score(c) = μ_c + κ · σ_c        (κ ≈ 1–2, offline'da ayarlanır)
```

Bu, MMR'nin "farklı olsun diye farklı göster" mantığından farklıdır: yüksek `σ_c`'li adaylar
(belirsiz ama potansiyel yüksek) doğal olarak öne çıkar, ve kullanıcının profili olgunlaştıkça
(σ küçülür) sürpriz oranı **kendiliğinden** azalır — sabit "1/5" oranı gibi elle bakım gerektiren
bir sihirli sayı yerine, veri hacmiyle orantılı, kendini ayarlayan bir mekanizma. MMR tamamen
terk edilmemeli — belirsizlik-tabanlı sıralamadan SONRA, seçilen adaylar arası çiftler-arası
benzerlik (§3'teki embedding mesafesi) ile ek bir dedup/re-rank katmanı olarak kalabilir; ikisi
birlikte "neden farklı" (bandit: belirsiz ama umut verici) ile "nasıl farklı" (MMR: birbirinden
uzak) sorularını ayrı ayrı cevaplar.

## 5) Çevrimdışı değerlendirme metrikleri

Önceki bölümler "sonuçları ölç" diyor (doğru) ama hangi metrik/hangi tuzak somutlaşmıyor:

- **precision@5 / NDCG@5:** relevance etiketi olarak kabul + ilk mesaj + N-turlu sohbet (tekli
  "istek gönderildi" zayıf sinyal — GPT-5.6 Terra'nın önerdiği kırılımla aynı, burada NDCG'ye
  bağlanıyor).
- **Diversity — Intra-List Distance (ILD):** günlük 5'in kendi içindeki ortalama ikili uzaklığı
  `ILD = (1/10)·Σ_{i<j} (1 - sim(c_i,c_j))`. §4'teki bandit/MMR ayarının etkisini tek sayıya indirir;
  `κ` veya `λ`'yı ayarlarken NDCG-ILD Pareto eğrisi çizilebilir (hangi noktada çeşitlilik doğruluğu
  ne kadar "yiyor").
- **Kalibrasyon (gözden kaçan, hiçbir önceki bölümde yok):** Kullanıcıya gösterilen "%87 uyum"
  bir olasılık gibi okunuyor — gerçekten kabul olasılığıyla örtüşüyor mu? `affinity_pct`'i 10'luk
  kovalara ayırıp her kovada gerçek kabul oranını çiz (reliability diagram); **Expected Calibration
  Error (ECE)** veya Brier score ile tek sayıya indir. Kalibrasyonsuz bir "%87" kullanıcı güvenini
  yanlış yönlendirir (görsel/duygusal olarak Grok'un "sayı güven verir ama hikâye anlatmaz" tespitini
  DOĞRULAYAN ölçülebilir bir art bulgu: sayı yanlış kalibreyse hikâye de yalan söylüyor demektir).
- **Seçim yanlılığı (selection bias) uyarısı — kritik metodolojik nokta:** Loglanan geçmiş veri
  SADECE algoritmanın zaten yüksek skorladığı 5 adayı içeriyor; "bu 5 aday nasıl performans
  gösterdi" ölçümü kendi kendini doğrulayan bir döngüdür (algoritmanın gözden kaçırdığı iyi
  adaylar hiç loglanmaz → false-negative görünmez kalır, aynı sorunun candidate-retrieval
  versiyonu GPT-5.3 Codex'in recall@k notunda var, burada offline-eval versiyonu). Düzeltme:
  **Inverse Propensity Scoring (IPS)** ile ağırlıklandırılmış offline metrik, ya da daha basiti,
  küçük bir rastgele-slot deneyi (örn. kullanıcıların ~%2'sinde günlük 5'in 1'i tamamen rastgele
  aday, sadece ölçüm için loglanır — UI'da "sürpriz" olarak zaten var olan kart yuvasına
  binebilir, ek karmaşıklık yaratmadan yansız ölçüm verisi üretir).
- **Kapsama/tekrar (coverage & Gini):** `shared_rare` chip'lerinin tüm kullanıcı tabanında dağılımı
  — aynı 20 "nadir" sanatçı sürekli çıkıyorsa Gini katsayısı yüksek çıkar; bu, Grok'un "chip
  mainstream'e kayar" sezgisini ölçülebilir kılar ve §2'deki z-skor geçişinin gerçekten işe
  yarayıp yaramadığının kanıtı olur.

## 6) Cold start ve veri seyrekliği

İki farklı seyreklik sorunu birbirine karıştırılmamalı:

1. **Kullanıcı cold-start** (yeni/az veri) — §1.10 eşiğiyle zaten ele alınıyor; content-based
   yaklaşımın (bugünkü sistem) CF'ye göre en büyük avantajı tam burada: başka kullanıcıya ihtiyaç
   duymaz, tek kullanıcının kendi verisiyle çalışır. Bu yüzden §1'deki `E_cf` katmanı asla `E_content`'in
   YERİNE geçmemeli, sadece veri olgunlaştıkça küçük bir ek terim olmalı.
2. **Sistem/etkileşim seyrekliği** (klasik CF sparsity — kullanıcı×kullanıcı sonuç matrisi Netflix'in
   kullanıcı×film matrisinden çok daha seyrek: her kullanıcı günde 5 aday görür, kabul oranı düşük).
   Bu ölçekte tam ALS/BPR faktörizasyonu aşırı öğrenir (overfit). Öneri: `E_cf` terimi öğrenilmeden
   önce **James-Stein/empirical-Bayes tipi shrinkage** ile başlatılsın:

```text
w_cf(u) = n_u / (n_u + k)        (k = önsel sözde-örnek sayısı, örn. 30-50 kabul edilmiş eşleşme)

S_final = (1 - w_cf(u)) · S_content(u,v) + w_cf(u) · S_cf(u,v)
```

   `n_u` = kullanıcının şimdiye kadarki gözlenen eşleşme-sonuç sayısı. Veri yokken `w_cf ≈ 0`
   (tamamen content-based, bugünkü sistemle birebir), veri biriktikçe CF terimi **yumuşak geçişle**
   ağırlık kazanır — GPT-5.6 Terra'nın önerdiği "önce doğruluk, sonra materializasyon, sonra ağır
   skorlama" aşamalı planına, CF eklenirse hangi matematiksel mekanizmayla eklenmesi gerektiğinin
   cevabı budur (ani if/else anahtar yerine sürekli, veri-hacmine duyarlı geçiş).

## Öncelik notu

En yüksek getiri/maliyet oranına sahip üçü: (1) `shared_rare` ve genel skor kalibrasyonunu
ölçen bir reliability-diagram/ECE paneli (kod değişikliği gerektirmez, sadece mevcut loglardan
rapor), (2) hipergeometrik z-skoru ile nadir-örtüşme hesabını IDF'nin yanına (yerine değil,
karşılaştırmalı A/B için) eklemek, (3) offline eval'a IPS/rastgele-slot düzeltmesi koymak —
üçü de mevcut `pair_match_score` formülünü BOZMADAN, ölçüm ve kalibrasyon katmanında yapılabilir.
CF/embedding/bandit katmanları (§1, §3, §4) veri hacmi yeterli olmadan denenmemeli; bugünden
yapılabilecek olan, o veriyi (sonuç etiketleri + belirsizlik tahmini için gereken ham sayılar)
şimdiden doğru şekilde materialize etmek.

---

## Genel Kapsam — Sentez ve Öneriler

> Bu bölüm yedi bağımsız model incelemesinin ortak noktalarını, çelişkilerini ve Rosso'ya
> somut yol haritasını özetler. Tek bir modelin görüşü değil, tüm perspektiflerin birleşik
> değerlendirmesidir.

### Mevcut durum (kısa)

Üretimdeki motor SQL tarafında yaşar: `pair_match_score` → `build_match_batch` → günlük 5 slot.
Çekirdek formül: **%40 şarkı örtüşmesi** (now + evergreen şeritleri, `merge_key` üzerinde ağırlıklı
kosinüs) + **%30 sanatçı** + **%30 tür** → bunun **%85'i** + **%15 davranış benzerliği**.
Worker tarafı (`matcher.py`) kullanıcı eşleştirmesi değil; platformlar arası track entity-resolution
katmanıdır (URI → ISRC → fuzzy).

### Zaten iyi olanlar (tüm modellerde ortak)

| Alan | Neden iyi |
|------|-----------|
| **Müzik kimliği temeli** | Dating app gürültüsü yerine tek güçlü sinyal seçilmiş; doğru stratejik yön |
| **İki şerit (Şu An / Değişmeyenler)** | Rakiplerde yok; "şu an aynı frekanstayız" vs "kökümüz aynı" ayrımı güçlü ürün dili |
| **Günlük 5 slot + Tanış/Geç** | Scarcity doğru; algorithmic fatigue riski var ama ritim öğrenilmiş |
| **merge_key ağırlıklı kosinüs** | Birebir track ID değil; Opus'un düzeltmesiyle netleşti — temel matematik sağlam |
| **Davranış katmanı (%15)** | Intentionality, exploration vb. "ruh eşi" potansiyeli taşıyor |
| **Cinsiyet hard filter + gizlilik** | `gender_pref` client'a gitmiyor; çift taraflı filtre doğru kurulmuş |
| **Worker ISRC önceliği** | Platformlar arası aynı eserin birleşmesi için doğru sıra |
| **V1 formül basitliği** | 0.40/0.30/0.30 + %15 davranış; Grok ve Codex'in teşhisi: formül değil, eksik parçalar sorun |

### Ciddi sorunlar ve riskler (konsensüs)

| Sorun | Şiddet | Kim söyledi |
|-------|--------|-------------|
| **Spec ↔ kod uçurumu** — IDF, sıra-ağırlığı (`1/√rank`), iki kanallı HNSW retrieval spec'te var, kodda yok | 🔴 Kritik | Opus, Terra, Codex |
| **Full-scan O(N²)** — `build_match_batch` tüm havuzu tarıyor; pgvector/HNSW aktif değil | 🔴 Kritik | Opus, Codex, Gemini |
| **Evergreen yarılanma bug'ı** — yeni kullanıcıda `s_song` yapay olarak yarıya düşüyor | 🔴 Kritik | Opus |
| **`shared_rare` sahte nadirlik** — düşük combined weight ≠ global IDF; chip mainstream'e kayar | 🟠 Yüksek | Opus, Grok, ChatGPT, Sonnet |
| **Geri bildirim döngüsü yok** — pass/istek/mesaj skorlamaya bağlı değil | 🟠 Yüksek | Opus, ChatGPT, Grok |
| **A/B ve config altyapısı yok** — ağırlıklar SQL'e gömülü; iyileştirme kanıtlanamaz | 🟠 Yüksek | Opus, Sonnet |
| **Kartta zayıf "neden bu kişi"** — % uyum var, hikâye yok; davranış skoru UI'da görünmüyor | 🟠 Yüksek | Grok, ChatGPT, Gemini |
| **Serendipity yok** — batch saf top-5; algorithmic fatigue | 🟡 Orta | Gemini, Grok, ChatGPT, Sonnet |
| **Dating vs müzik arkadaşı çatışması** — UI dating ritüeli, dil müzik vaadi | 🟡 Orta | Grok |
| **Journey/era/recap verisi skorda yok** — Rosso'nun moat'i boşa gidiyor | 🟡 Orta | ChatGPT, Terra, Opus |
| **Davranış null/eksik eksen hatası** — `COALESCE(0)` ceza üretiyor | 🟡 Orta | Opus |
| **Audio features önerisi uygulanamaz** — şemada yok, Spotify API kapalı | ⚪ Dikkat | Opus (Gemini önerisini düzeltir) |

### Modeller arası çelişkiler (bilinçli karar gerektirir)

| Konu | Taraf A | Taraf B | Önerilen karar |
|------|---------|---------|----------------|
| Şarkı ağırlığı | Gemini: %40 exact match çok, düşür | Opus: zaten merge_key kosinüs, sorun farklı | **IDF ekle + evergreen bug düzelt**; ağırlığı hemen düşürme, önce ölç |
| Nadir zevk | ChatGPT/Gemini: klasik IDF | Sonnet: hipergeometrik z-skoru | **Önce IDF (spec tamamlama)**, sonra z-skoru A/B ile karşılaştır |
| Mesafe | Gemini: fiziksel niyette hard filter | Grok: niyet sinyali şart | **Hafif niyet etiketi** ekle; mesafe niyete göre hard/soft |
| Tamamlayıcılık | Gemini/ChatGPT: asimetrik eşleşme ödüllendir | Grok: dating niyetinde zıtlık riskli | **Kontrollü tamamlayıcılık** — yalnız "müzik keşfi" niyetinde, küçük bonus |
| CF / öğrenme | ChatGPT: learning system şart | Sonnet: veri hacmi yetersiz, şimdilik materialize et | **Bugün: etiket tablosu + pass re-rank**; CF sonra |
| Skor vs UI | Gemini: nadir ortaklık skorda küçük, UI'da büyük | Grok: kart hikâyesi skordan bağımsız katman | **İkisini de yap** — skor + explainability ayrı katman |

### Ne katılmalı — öncelik sırası

#### P0 — Hemen (küçük migration, büyük etki)

1. **IDF tablosu** — `track_document_frequency` / `artist_document_frequency`; spec §1.11'i tamamla
2. **Evergreen yarılanma bug'ı** — boş şeritte dinamik normalize; cold-start cezasını kaldır
3. **`shared_rare` → gerçek DF** — chip'lerin "özel" hissi korunur
4. **Kartta 3–5 satır gerekçe** — Şu An/Değişmeyenler cümlesi + nadir ortak + davranış satırı (skor değişmez)
5. **`score_breakdown jsonb`** — debug + ürün açıklaması için alt skorlar
6. **EXPLAIN ANALYZE** — `build_match_batch` maliyet profili

#### P1 — Kısa vade (mimari yatırım)

7. **İki aşamalı retrieval** — pgvector/HNSW genre prefilter + high-IDF kanalı → ~200 adayda heavy scoring
8. **Günlük 5'e 1 serendipity** — MMR veya bandit (Sonnet); gerekçeli wild-card
9. **Hafif niyet sinyali** — müzik sohbeti / konser & şehir / açığım
10. **Pass geri bildirimi** — geçilen türlere küçük re-rank cezası
11. **Davranış ekseni düzeltmesi** — null=ceza değil; `peak_hour`, gece kuşu ekle
12. **`is_mature` havuz kapısı** — ham profilleri eşleşmeden çıkar
13. **Taste DNA Timeline** — journey verisinden %8–12 ağırlık; Rosso imza özelliği

#### P2 — Orta vade (ölçüm + öğrenme)

14. **A/B altyapısı** — `match_weights` config tablosu, `experiment_id`, huni metrikleri
15. **Offline eval paneli** — NDCG@5, ILD, ECE/kalibrasyon, IPS düzeltmesi (Sonnet)
16. **CF katmanı** — yeterli kabul/mesaj verisi birikince; James-Stein shrinkage ile yumuşak geçiş
17. **Genre graph / üst-tür genişletme** — string eşleşme kaçaklarını azalt
18. **Trigram index** — worker fuzzy arama performansı

### Ne yapılmamalı / abartılmamalı

| Öneri | Neden şimdi değil |
|-------|-------------------|
| Tam formül yeniden yazımı (Gemini'nin %40 acoustic vibe) | Audio features şemada yok; Spotify API yeni uygulamalara kapalı |
| Derin embedding / two-tower model | Önce ölçüm altyapısı ve etiket hacmi yok |
| Tam collaborative filtering | Etkileşim matrisi çok seyrek; overfit riski (Sonnet) |
| Skoru şişirmek | Grok: asıl kazanç hikâye ve güven, sayı değil |
| Dating app'e tam kayma | Müzik moat'i boşa gider; pahalı taste pipeline anlamsızlaşır |
| Mesafe her zaman hard filter | Dijital niyette mesafe anlamsız; niyet routing şart |

### Rosso'nun farklılaştırıcı imzası (ortak vizyon)

Tüm modellerin üzerinde anlaştığı **Rosso'ya özgü** değer:

> **"Seni bugün dinlediğin şarkılarla değil, müzikal hikâyenle tanır."**

Bunu somutlaştıran sinyaller (veri zaten var veya üretilebilir):

- İki şerit hikâyesi (now vs evergreen) — kartta cümle olarak
- Taste DNA Timeline — tür geçişlerinin şekil benzerliği
- Davranışsal ruh eşi — gece dinleme, keşif stili, albüm sadakati
- Gerçek nadir ortaklık (IDF) — "Taylor Swift değil, Agalloch" anı
- Açıklanabilir eşleşme — Hinge tarzı "neden bu kişi" cümleleri, müzikte

### Başarı metrikleri (ölçülmeden iyileştirme yok)

| Metrik | Ne ölçer |
|--------|----------|
| Tanış oranı | Kartın aksiyona çevirme gücü |
| Kabul oranı | Niyet uyumu + kart vaadi doğruluğu |
| İlk mesaj oranı | Icebreaker / explainability kalitesi |
| 7 gün aktif sohbet | Gerçek eşleşme kalitesi |
| ECE / kalibrasyon | "%87" gerçekten kabul olasılığıyla örtüşüyor mu |
| ILD (çeşitlilik) | Algorithmic fatigue önleme |
| Pass türü dağılımı | "Beni dinlemiyor" hissinin erken uyarısı |

### Tek cümlelik karar

**Mevcut motor v1 çekirdeği olarak yeterli; asıl iş spec'teki eksik parçaları (IDF, retrieval, bug fix) tamamlamak, kartta hikâyeyi anlatmak ve ölçüm altyapısını kurmaktır.** Yeni AI katmanları ve formül devrimleri, bunlar yapılmadan erken ve kanıtsız kalır.

---

*Son güncelleme: 2026-07-11 — 7 model incelemesi + sentez.*
