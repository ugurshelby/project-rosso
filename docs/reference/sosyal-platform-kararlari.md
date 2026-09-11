# PROJECT ROSSO — SOCIAL PLATFORM (sosyal-platform-kararlari.md)

> **Amaç:** Rosso'nun bir "dinleme analitiği aracı"ndan → **müzik zevki temelli sosyal
> keşif / tanışma platformuna** evrilmesi için verilen kesin kararların tek kaynağı.
> Bu doküman *kararları* tutar; UI/tasarım kuralları için `docs/design/rosso-design-system.md`, genel
> proje/operasyon kuralları için `project rules` geçerlidir.
>
> **Vizyon tek cümlede:** Kullanıcıların müzik dinleme verisinden çıkarılan "müzik
> zevki" üzerinden, ortak zevke sahip insanların **saygılı biçimde tanışabildiği**
> bir platform. Çekirdek üç şey: **Kimlik** (profil kartı) · **Keşif** (eşleşme +
> öneri) · **İletişim** (mesaj + comment/intro). Feed/gönderi **yok** (v1).
>
> **Felsefe (2026-07-15):** Bu modül "Tinder ama müzik" değildir. Ortak müzik
> verisi **kişilik sinyali** olarak kullanılır — müzik kimliği anlatısının sosyal
> uzantısı. Taste'teki **Şu An / Değişmeyenler** ayrımı eşleşmede de geçerlidir
> (iki kişilik). Kuzey yıldızı: `docs/vision/kuzey-yildizi.md`.
>
> **Durum:** Geliştirme aşaması, canlı kullanıcı yok. Yayın öncesi mutlaka Türk
> veri-koruma avukatına danışılacak (özellikle Modül 4 — cross-border barındırma).
>
> **Son güncelleme (2026-09-11):** 
> 1. **Dating Filtrelerinin Temizlenmesi:** Yaş aralığı slider'ı, cinsiyet/şehir filtreleri ve modal panelleri hem Web hem Mobile arayüzlerinden tamamen kaldırıldı. Rosso bir dating uygulaması değildir; eşleşmeler ve keşif yalnızca saf müzik uyumuna (Üç Kulvar: Now, Evergreen, Rare ve Tür Kontrastı) dayanır.
> 2. **Mobil Entegrasyonu (Seçenek A):** Mobilde 6. sekme yasağı korunarak (`RootNavigator.tsx`), sosyal keşif modülü Dashboard üzerindeki asimetrik Bento kartı ve üst bardaki Sohbet ikonu üzerinden stack akışına bağlandı.
> Kaynak: Karar #7, Plan 10 ve 2026-09-11 Sosyal Modül Sadeleştirmesi.

---

## 0. Konuşmada belirlenen yeni özellikler (kapsam)

1. **Müzik zevki çıkarımı** — dinleme verisinden kişisel taste profili (Modül 1).
2. **Profil kartı (hero)** — iki yüzlü, identity kelimeleri + top-5 + dinleme dakikası.
3. **Eşleşme (matching)** — zevk uyumuna göre günlük 5 kişi, uyum skoru (Modül 2).
4. **Öneri (suggestions)** — keşif odaklı, çeşitlilikli akış (Modül 2).
5. **Takip sistemi** — Instagram tarzı; karşılıklı takip = mesaj kilidi açar.
6. **Mesajlaşma** — özel 1:1 sohbet (Modül 3).
7. **Comment / intro** — takipsiz, saygılı tanışma kanalı (Modül 3).
8. **Block & report + moderasyon** (Modül 3 + 4).
9. **Veri güvenliği & KVKK/GDPR uyumu** (Modül 4).
10. **Kayıt/onboarding** — kimlik + cinsiyet/tercih + yaş + fotoğraf.

> **Platform kısıtı (tüm zevk modelini şekillendiren gerçek):** Spotify, 27 Kasım
> 2024'ten sonra yeni uygulamalara **Audio Features / Audio Analysis /
> Recommendations / Related Artists** endpoint'lerini kapattı. Ayrıca artist `genres`
> alanı çoğu sanatçıda boş/eksik geliyor. Bu yüzden zevk modeli **ses özelliklerine
> değil**, dış kaynaklardan (Last.fm tag + MusicBrainz) zenginleştirilmiş **tür +
> sanatçı + şarkı** sinyallerine dayanır.

---

## MODÜL 1 — MÜZİK ZEVKİ MODELİ

> **Opt-in sahiplenme (2026-07, İlke 2):** Zevk vektörü ve identity varsayılan olarak tam
> otomatik hesaplanır (sürtünme sıfır). Katman 2: kullanıcı taste profilini isteğe bağlı
> onaylayabilir, top-5'ten sabitleyebilir/gizleyebilir (`hidden_set`) — zorunlu adım değil.

### 1.1 Veri hijyeni & kaynaklar
- Zevk vektörüne **yalnızca `content_type = music`** girer (podcast/audiobook hariç).
- Kaynaklar: Spotify ZIP export + YouTube Music API (`ytmusicapi`) + Apple Music API.
- Cross-platform birleştirme: **track = ISRC**, **artist = MusicBrainz MBID**.

### 1.2 Tek şarkı ağırlığı (atom = Term Frequency)
```
şarkı_ağırlığı = Σ (her dinleme:  tamamlanma% × decay)
tamamlanma%    = ms_played ÷ şarkı_süresi      (Spotify)
                 = 1.0                          (Apple/YT — süre/% yok)
decay          = 0.5 ^ (ay / 3)                 (half-life 3 ay — ayarlanabilir knob)
```

### 1.3 Kapılar ve kategoriler
- **`tekrar < 10` → vektöre girmez.** Son 1 ay içindeyse "**yeni keşif**", değilse
  "**pek sevilmeyen**" kovasına gider.
- **Ortalama tamamlanma ≥ %70 → "sevilen" rozeti** + identity'de sayılır.
- **Evergreen ("asla eskimeyen"):** ilk keşif + 3 ay hariç tutulduktan sonra, takip
  eden **2+ yılda ≥40 dinleme** → bu şarkılara **decay uygulanmaz + 2× çarpan.**
  (Export 2 yıldan kısaysa kullanıcının evergreen'i olmaz — normal.)
  **Eşik KALİBRE EDİLDİ (2026-07-05):** ≥50 değil **≥40**. Efendim'in verisinde
  Spotify `OnRepeatContents` çapraz testi + 40-49 aralığının gerçek uzun-vadeli
  sadakat (4-6 yıl span'li Khontkar/Aspova/Ezhel) içermesiyle doğrulandı; ≥50 bu
  kimlik parçalarını düşürüyordu. İki şerit (§1.9) bu ağırlıkla materialize edilir.
- **YENİ — Liked flag:** `YourLibrary.json`'dan gelen beğenilen şarkılar, vektör
  hesabına ek bir sinyal olarak eklenebilir. Liked ama `tekrar < 10` olan şarkılar
  "pek sevilmeyen" yerine "sessiz beğeni" kovasına gider — kullanıcı onu kütüphanesine
  almış, tam anlamıyla dinlememiş olsa da bir ilgi sinyali var.
  **Eşik kalibrasyonu:** Liked flag ağırlığı (`liked_weight`) 0.3× olarak başlar
  (tam dinleme ağırlığının yaklaşık 1/3'ü). Gerçek veriyle test edilmeli.
- **Evergreen kalibrasyon kaynağı:** `OnRepeatContents.json` listesi ile Rosso'nun
  evergreen listesi karşılaştırılarak eşikler (50 dinleme / 2 yıl) kalibre edilir.
  Örtüşme oranı < %50 ise eşik gevşetilmeli (bkz. spec §8).

### 1.4 Roll-up & tür vektörü
- şarkı ağırlığı → **sanatçı** ağırlığı → (sanatçının türlerinden) **tür vektörü**.
- Taksonomi iki seviyeli: **~10-15 üst tür / ~150 alt tür** (elle sabitlenir).
- Vektör **alt-tür** seviyesinde yaşar, **L2-normalize**, **dinleme-oranıyla** ağırlıklı
  (eşit kova değil → %90 rap / %10 pop dinleyen ile tersi düşük uyum alır).

### 1.5 Enrichment (zenginleştirme)

> **Güncelleme (2026-06-24):** Genre kaynağı araştırması tamamlandı. Apple Music
> pipeline'ı iptal edildi. Deezer birincil kaynak olarak eklendi. Detay:
> `docs/genre-dış-kaynak-araştırması.md`

Üç katmanlı fallback mimarisi (her ISRC için sırasıyla):

1. **Deezer API** (birincil) — `api.deezer.com/2.0/track/isrc:<ISRC>`
   API key yok, 10 req/sn, resmi `genre_id` + `genres` listesi dönüyor.
   Tür bulunursa işlem biter.

2. **MusicBrainz API** (fallback) — `musicbrainz.org/ws/2/recording?query=isrc:...`
   Deezer'da bulunamazsa: MBID al → `recording/<MBID>?inc=genres+tags`.
   Limit: 1 req/sn. Türk/niş sanatçılarda boş dönebilir (crowdsourced zayıflığı).
   Bu adımdan `artist` + `title` meta verisi de çekilir → sonraki katmana aktarılır.

3. **Last.fm** (kültürel etiket) — `track.getInfo(artist, title)` → fallback `artist.getInfo`
   ISRC desteklemiyor; MusicBrainz'den gelen artist+title ile sorgulanır.
   Kitle kaynaklı serbest tag'ler → kanonik ~150 alt-türe map'leyen **yerel sözlük**
   ile normalize edilir. `count ≥ 20` gürültü filtresi uygulanır. ~%93 coverage.

**Önbellekleme:** Her ISRC sonucu `enrichment_cache` tablosunda saklanır (bulundu/bulunamadı).

- **Apple Music Feed → ASLA** scoring/enrichment'ta kullanılmaz (lisans kısıtı — yalnız
  arayüzde Apple içeriği tanıtımı; iç analiz/profil/öneri yasak). Sadece presentation.
- **Spotify genre** → Dev Mode kısıtları nedeniyle enrichment'ta kullanılmıyor.
- **Bilinen sınır:** tag'ler artist seviyesinde → çok-yönlü sanatçılarda (Radiohead
  vb.) alt-tür ayrımı bulanıklaşır. v1'de kabul, v2'de track-level iyileştirme.
- **TR coverage riski:** Enrichment başlamadan önce mevcut katalogdan ~30 Türk
  sanatçı Deezer'da sample test edilmeli. Coverage <%40 ise Discogs ek kaynak devreye girer.

### 1.6 Entity resolution
- **Track:** ISRC → yoksa normalize (`lowercase`, alfanümerik, `Remastered` vb.
  ayıkla) + `pg_trgm` trigram + **±3 sn süre toleransı**.
- **Artist:** ISRC→MBID → yoksa platform search + `external_ids`/Wikidata. **AcoustID**
  son çare fallback.

### 1.7 Davranışsal skalerler (ayrı kolon — identity + ileride suggestions)
- **Entropi** (çeşitlilik): `H = -Σ P(gᵢ)·log₂ P(gᵢ)`.
- **Mainstream-ness:** kullanıcının şarkılarının ortalama global popülerliği [0,1].
- **Exploration rate:** `benzersiz şarkı ÷ toplam dinleme`.

**Spotify export'undan eklenen yeni skalerler (varsa):**
- **Search exploration bonus** (SearchQueries.json): `search_to_click_ratio` — arama yapıp farklı bir şeye tıklama oranı. Yüksekse Nomad/Explorer; düşükse (direkt tıklama) Loyal/Familiar. Bu skaler exploration_rate formülüne ek bir ağırlık olarak eklenir. **KVKK notu:** Ham arama logu saklanmaz; yalnızca `search_to_click_ratio` aggregate metriği import sırasında hesaplanıp `user_export_signals`'e yazılır.
- **Discovery score** (YourSoundCapsule.json): `FIRST_TO_DISCOVER` sayısı normalize edilir → [0,1] "erken keşif" skoru. Mainstream-ness'in tersi değil, tamamlayıcısı: niş bir şeyi popüler olmadan önce dinlemek.
- **Curation index** (Playlist1.json + AddedToPlaylist.json): oluşturulan playlist sayısı × ekleme sıklığı, normalize edilir. Dinleyici mi yoksa küratör mü? Identity'de "Sessiz Küratör" etiketine giden yol.
- **Mood signature** (DaylistGenerated.json): Spotify'ın ürettiği daylist'lerden dominant mood token'ları. Streaming history'den çıkarılamayan bir boyut — Spotify'ın kendi ruh hali yorumu.

> Bu skalerler `user_identity_signals` tablosundan okunur (bkz. `teknik-mimari-referansi.md`).
> Export olmayan kullanıcılarda bu skalerler `null` olur — identity algoritması graceful fallback'le
> çalışır (sadece streaming history bazlı skalerler kullanılır).

### 1.8 Identity kelimeleri (burç etkisi)

> **Estetik kimlik ilkesi (2026-07, İlke 1):** "Gece Melankolisti" gibi persona kelimeleri
> şiirsel, sahiplenilebilir kimlik olarak kalır (recap §4 ile paylaşımlı). Klinik/negatif
> duygu ölçümü (mood yüzdesi, Sad %X vb.) profilde veya eşleşme kırılımında gösterilmez.

- **Deterministik kural tablosu** (entropi, mainstream-ness, baskın tür, dönem
  eğilimi). Örn: yüksek entropi → "Eklektik Gezgin", düşük mainstream → "Yeraltı
  Avcısı". Son cila (akıcı cümle) opsiyonel LLM; **sınıflandırma deterministik.**

**Spotify export sinyalleriyle genişletilmiş identity kelime tablosu:**

> Export yoksa bu sinyaller `null` — aşağıdaki satırlar atlanır, temel tablo yeterli.

| Export sinyali | Koşul | Eklenen identity kelimesi |
|---|---|---|
| `FIRST_TO_DISCOVER` sayısı ≥ 5 | discovery_score ≥ 0.6 | "Erken Keşifçi" |
| `UNLIKE_COMBINATION` varlığı | niş tür kombinasyonu | "Sürpriz Eklektik" |
| `clubs.userClub: SOFT_HEARTS_CLUB` + `clubs.role: CURATOR` (Wrapped) | curation_index yüksek; `clubs.percentInClub: 0.33%` → bu kulüpte en aktif %0.33 içinde | "Sessiz Küratör" |
| Dominant daylist mood = angst/melancholic | gece kuşu + sad yüksek | "Gece Melankolisti" |
| `YOU_STAND_OUT` yüksek + baskın tür niş | TR ortalamasının üstü + low mainstream | "Yeraltı Avcısı" (güçlendirilmiş) |
| `FANS_LIKE_YOU` belirli profil cluster'ı | tür özgünlüğü yüksek | Küme adı (ileride genişler) |

**"Spotify vs. Rosso" karşılaştırma özelliği (ileride, profil kartı veya Taste sayfası):**
- `Inferences.json`'dan çıkarılan müzik etiketleri + Rosso'nun kendi tür vektörü yan yana gösterilir.
- "Spotify seni X, Y, Z olarak görüyor. Rosso'ya göre A, B, C." formatında.
- Örtüşme güçlüyse: doğrulayıcı tone ("İkisi de hemfikir: Indie ağırlıklı bir dinleyicisin").
- Çelişki varsa: keşif momenti ("Spotify 'pop' diyor ama sen aslında niş dinleyicisin — fark ne?").
- **KVKK notu:** Bu karşılaştırma, kullanıcının rıza metni kapsamında belirtilmeli ("Spotify export'undaki müzik kategorileri profilinizi zenginleştirmek için kullanılır").

### 1.9 Top-20 / Top-5 (profil kartı)
- Haftalık cron: zaman-ağırlıklı skorla **top-20 artist + top-20 track** materialize.
- Gösterim = havuz − kullanıcının **`hidden_set`**'i. Kullanıcı silince → hidden'a
  düşer (silinmez), 6. otomatik yukarı kayar.
- **Histerezis (~%10 eşik):** sıra ancak skor farkı eşiği geçerse değişir → günlük
  "A-B-A" zıplaması engellenir.

### 1.10 Uygunluk eşiği (cold-start)
- En az 1 platformdan, **≥100 farklı şarkı VEYA ≥birkaç ay** işlenmiş `music` verisi.
  Altındaki kullanıcı havuza girmez, kartında onboarding/ilerleme görür.

### 1.11 Eşleşme skoru — formül (Modül 2'de kullanılır)
```
S = 0.40·şarkı + 0.30·sanatçı + 0.30·tür          (min-max YOK; üç eksen de doğal 0-1)

Şarkı & Sanatçı  →  top-100 örtüşmesi, SIRA-AĞIRLIKLI + IDF'li:
    skor = Σ(ortak öğe)  w(rank_a) · w(rank_b) · IDF(öğe)   / normalizasyon
    w(rank) = 1 / √rank          (1.sıra=1.00, 4.=0.50, 25.=0.20, 100.=0.10)

Tür  →  dinleme-oranlı alt-tür COSINE benzerliği

IDF  →  KULLANICI-BAZLI Document Frequency:
    IDF(t) = ln( (1+N) / (1+DF(t)) ) + 1
    N      = toplam aktif kullanıcı
    DF(t)  = t'yi ≥10 kez dinlemiş benzersiz kullanıcı sayısı
    (toplam scrobble DEĞİL — heavy-user manipülasyonunu önlemek için)
```
- Era (dönem) ayrı eksen değil; yalnız exact-overlap üzerinden dolaylı temsil.

**Davranışsal ek eksen (2026-07-05, kesinleşti):** Yukarıdaki S (tür/şarkı/sanatçı)
**ana eksen = %85**; davranışsal benzerlik (§1.13 katmanı: ritim/shuffle/sadakat/
intentionality/coğrafya kosinüsü) **%15 ek eksen**:
```
S_final = 0.85 · S(şarkı,sanatçı,tür) + 0.15 · S_davranış
```
Ezmez ama "nasıl dinlediğin" benzerliğini ("ruh eşi" hissi) ekler.

**İki şerit eşleşmede AYRI sinyal (2026-07-05, kesinleşti):** §1.9'daki iki şerit
eşleşmede birleştirilmez, **iki ayrı benzerlik** hesaplanıp ayrı gösterilir:
- **"Şu An" örtüşmesi** → güncel ruh eşi ("şu an aynı şeyleri dinliyorsunuz").
- **"Değişmeyenler" örtüşmesi** → kök/kalıcı bağ ("yıllardır aynı çekirdek").
Eşleşme kartı kırılımında ikisi ayrı satır (§2.1). Sıralama için birleşik raw
skora nasıl katıldıkları uygulama detayı; gösterim daima ayrık.

**ÜÇ KULVAR AYRI SIRALAMA (2026-07-15, canlı — migration 0079-0082):** Yukarıdaki
iki şerit + nadir-ortak birlikte **üç bağımsız kulvar** olarak modellenir, tek
ortalamada eritilmez:
- **`now`** — "Şu An" örtüşmesi (`now_overlap`)
- **`evergreen`** — "Değişmeyenler" örtüşmesi (`evergreen_overlap`)
- **`rare`** — nadir-ortak skoru (`rare_score`, kullanıcının aday havuzunda min-max
  normalize edilmiş `rare_overlap_raw`)

`build_match_batch` her adayın üç kulvar skorunu ayrı hesaplar, **en yüksek olanı**
(`best_s`) o adayın `match_type`'ı yapar (`now`/`evergreen`/`rare`), günlük top-5
birleşik havuzdan seçilir (best_s DESC, ikinci-en-yüksek DESC tie-break). Okuma
tarafında `get_match_slots`, üç kulvarın **her birini kendi percentile'ıyla ayrı
ayrı** "uyum %"e çevirir (`now_affinity_pct`/`evergreen_affinity_pct`/`rare_affinity_pct`)
— bir kulvarın percentile'ı diğerine sızmaz.

**Profil materialization (§1.9):** Top-20/Top-5 **haftalık cron** + histerezis ~%10
(günlük A-B-A zıplaması engellenir).

### 1.12 Ölçeklenebilirlik
- **Stage 1 — Multi-Channel Retrieval** (false-negative önlemek için):
  - **Kanal A (Genre):** pgvector **HNSW** ile en yakın **k₁ ≈ 150** kullanıcı.
  - **Kanal B (High-IDF overlap):** kullanıcının en nadir (yüksek IDF) **şarkı +
    sanatçı**larını paylaşan **k₂ ≈ 50** kullanıcı (vektörsüz, düz SQL).
  - **Union ≈ 200 aday.**
- **Stage 2 — Heavy Scoring:** %40/30/30 hesabı **yalnızca ~200 adayda**.
- **Senkronizasyon:** anlık → kişisel vektör **incremental delta** güncellenir;
  global IDF tablosu + HNSW **reindex** → **haftalık batch** (düşük trafik saati).

### 1.13 Veri katmanları & zaman — "Büyüyen Kimlik" (2026-07-05, kesinleşti)

> Kullanıcının verisi **zamana yayılarak** gelir (farklı hızlarda) + işleme saatler
> sürer. Deneyim boş ekran değil, her katman/saatte zenginleşen bir organizmadır.
> Her aşama **dürüsttür**: elde ne varsa o gösterilir, hiçbir aşamada sığ/yanıltıcı
> kimlik iddiası yoktur. Bu bölümdeki tüm kararlar kod aşamasında **sabittir** —
> Efendim'in kendi 8.67 yıllık verisiyle kuru test edilerek belirlenmiştir.

**Üç katman:**

| Katman | Nasıl/ne zaman | İçindeki veri | Ne gösterilir |
|---|---|---|---|
| **L1 — Spotify Connection** | OAuth, anında | Son çalınanlar, Spotify API top (kısa/orta/**uzun ~1yıl**) | **Taste/identity İDDİASI YOK.** "Elde ne varsa o" — son çalınanlar + Spotify'ın **uzun vade (~1 yıl)** top-artist/track'i, net **"bu kimlik değil, geçmişini yükle"** etiketiyle. Yükleme daveti. |
| **L2 — Streaming History ZIP** | Kullanıcı yükler, ~1 gün gelir, saatlerce işlenir | Tüm `play_events` (geçmiş) | **Taste çekirdeği. Kademeli açılan profil** (aşağıda). L2-only **başlı başına TAM deneyim.** |
| **L3 — Account Data + Technical Logs ZIP** | Kullanıcı yükler, ~2-4 gün gelir | Wrapped, Inferences, party, OnRepeat, CarDetection, SearchQueries, Daylist, Playlist | **Seviye atlama** — yeni rozetler/eksenler. **Derinleştirir, tamamlamaz** (çoğu kullanıcı yüklemeyebilir). |

**L2 kademeli açılım (olgunlaşma):**
- **Anında (genre-bağımsız):** İki şerit (§1.9 Şu An/Değişmeyenler), davranışsal katman
  (§1.7'ye ek, aşağıda), top şarkı/sanatçı, exploration rate.
- **Doldukça (genre'ye bağlı):** tür vektörü/entropi/baskın tür. Eşiğe ulaşmadan da o ana
  kadar bulunan türler **"DNA hesaplanıyor" rozetiyle KISMİ gösterilir** (canlı dolma hissi).
- **Olgunluk = AĞIRLIKLI KAPSAMA %90:** ham track sayısı değil — decay/evergreen ağırlıkça
  **en üst %90** şarkının türü bulununca profil "hazır". Nadir kuyruk arka planda dolar
  (kimliği en çok dinlenen belirler). **Genre paylaşımlıdır:** tür `tracks` tablosunda
  global saklanır → ilk kullanıcılar "yol açar", kullanıcı sayısı arttıkça gelen track'lerin
  çoğu zaten işlenmiş olur → **ölçekte genre neredeyse anlık.**

**Davranışsal katman (§1.7'ye ek — `play_events`'ten, KVKK: ham log saklanmaz, aggregate yazılır):**
Kararlılık (`clickrow÷toplam`), sabırsızlık (`fwdbtn÷toplam`), shuffle bağımlılığı,
tamamlama sadakati (`trackdone÷toplam`), gün ritmi (saat histogramı → gündüz/gece kuşu),
coğrafi çeşitlilik (`distinct conn_country`). **Hem identity kelimelerini zenginleştirir
HEM eşleşmede kullanılır** (§1.11'e %15 ek eksen).

**L3 skaler fallback'leri (L2-only'de boş kutu YOK):**

| Skaler | İdeal katman | L2-only fallback |
|---|---|---|
| Mainstream-ness | L3 (`Wrapped.party.avgTrackPopularity`) | Spotify API popülerlik ortalaması → L3 gelince gerçek değerle keskinleşir |
| Küratör/kulüp | L3 (`Wrapped.clubs`) | Playlist API'den yaklaşık curation index |
| "Spotify seni X görüyor" | L3 (`Inferences`) | **Yok** — saf L3, gerçek seviye atlama |
| Mood imzası | L3 (`DaylistGenerated`) | **Yok** — L3 bonus |
| Yol dinleyicisi | L3 (`CarDetectionEvent`) | **Yok** — L3 bonus |
| Müzik yaşı/dönem | L3 (`Wrapped.listeningAge`) | `release_year`'dan kısmi (o da eksikse yok) |

**Identity metni:** sınıflandırma **tamamen deterministik** (kural tablosu §1.8);
yalnızca son akıcı cümle **opsiyonel LLM cila**. Decay half-life **sabit 3 ay**
(iç config knob, kullanıcı görmez/ayarlamaz).

### 1.14 UI/UX — taste sayfası & yükleme akışı (2026-07-05, kesinleşti)

> Tüm kararlar mevcut kod (`/taste`, `/data`, `spotify-export.tsx`) ve tasarım
> sistemi (`docs/design/` — dark-first, Bento, 8pt, monospace metrik, AI-slop yok,
> kapak görselleri merkezde) üzerine oturur. Kod aşamasında frontend için **sabit**.

**MEVCUT DURUM (keşif 2026-07-05):** `/taste` sayfası zaten var — `IdentityHero`,
`HeatmapChrono` (kronotip), `GenreDNA`, `EraTimeline`, `LoyalArtists`. Ama **basit
versiyon**: ham sayım, decay/evergreen/iki-şerit/davranışsal katman YOK, katman
(L1/L2/L3) farkındalığı YOK. `analytics/identity.ts` `available:boolean` desenli
(→ olgunluk için genişletilebilir temel). Yükleme (`spotify-export.tsx`) çok olgun
(drag-drop, Matrix loader, `genre_pending` rozeti = kademeli açılımın embriyosu) ama
**tek "ZIP" kavramı** — L2/L3 ayrımı yok.

**A) Yükleme — TEK AKILLI YÜKLEYİCİ:** `/data`'da tek drop-zone; yüklenen ZIP'in
içeriği **otomatik algılanır** (`StreamingHistory*` → L2; `Spotify Account Data/` +
`Technical Log Information/` → L3). Mevcut `zip_detect` altyapısı genişletilir.
Kullanıcıya "hangi ZIP" sorulmaz. Algılanan katman durumu/rozeti gösterilir.

**B) L1 taste ekranı — KİLİTLİ ÖNİZLEME + DAVET:** L1 (yalnız Connection)
kullanıcısı `/taste`'e girince: taste bileşenleri (GenreDNA, iki şerit vb.)
**blurlu/kilitli iskelet** olarak görünür + üstünde **gerçek Spotify uzun-vade
(~1yıl) top-artist/track** + net **"bu kimlik değil, geçmişini yükle"** çağrısı
(→ /data). Ne kazanacağını görür (iştah), ama sığ profil iddiası yok.

**C) L2 kademeli açılım — KART-BAZI DURUM ROZETLERİ:** Her bileşen kendi
hazırlığını gösterir. İki şerit + davranışsal katman + top şarkı/sanatçı **anında**
dolu; `GenreDNA`/entropi üzerinde **"DNA hesaplanıyor %X" rozeti** + o ana kadar
bulunan kısmi türler (mevcut `genre_pending` rozeti bunun temeli, olgunluk yüzdesine
genişletilir). Olgunluk = ağırlıklı kapsama %90 (§1.13).

**D) İki şerit gösterimi — YAN YANA İKİ SÜTUN/ŞERİT:** Taste sayfasında net iki
blok: **"Şu An"** (güncel/dinamik) + **"Değişmeyenler"** (kalıcı/kök). Görsel olarak
ayrı kimlikler, karıştırma yok. Masaüstü yan yana, **mobil alt alta** (yatay scroll
yok — bkz. no-horizontal-scroll ilkesi).

**E) L3 farkındalığı — ONBOARDING'DE ANLAT:** Üç katman ilk kurulumda (onboarding)
tanıtılır; sonrasında ekstra hatırlatma yok (pasif). Account Data ZIP'inin varlığı +
nasıl isteneceği orada anlatılır.

**F) L3 seviye atlama — KUTLAMA + YENİ ROZET VURGUSU:** L3 işlenince toast/bildirim
("Kimliğin derinleşti") + taste sayfasında yeni açılan bileşenler (Sessiz Küratör
rozeti, mainstream ekseni, "Spotify seni X görüyor") kısa bir **"yeni" işaretiyle**
belirir. L3 skalerlerinin L2 fallback'i vardır (§1.13) — L3 gelince gerçek değerle
keskinleşir, boş kutu yok.

**Yeni/genişletilecek bileşenler (kod aşaması iş listesi):**
> ⚠ Durum notu (2026-08-12): A/B/C/F kapatıldı — ayrıntı `logs/2026-08-12.md`
> ve `docs/superpowers/specs/2026-08-12-taste-kademeli-acilim-design.md`.
> `analytics/identity.ts`'in decay/evergreen/olgunluk hesabı zaten
> `taste-profile.ts`/`user_taste_profile`'da mevcuttu (bu liste yazıldığında
> bilinmiyordu) — yeni RPC yazılmadı, mevcut veri bileşenlere bağlandı.
- ✅ Yeni bileşen: iki şerit ("Şu An"/"Değişmeyenler") yan yana — `TwoStrips`.
- ✅ `GenreDNA` → "hesaplanıyor %X" rozeti + kısmi tür durumu.
- ✅ L1 kilitli-önizleme sarmalayıcı + Spotify uzun-vade top — `L1TastePreview`.
- ✅ L3 seviye-atlama toast — `L3LevelUpToast` ("yeni" işareti kapsam dışı
  bırakıldı, mevcut kodda hiç emsali yoktu).
- ⏳ `spotify-export.tsx` → katman algılama + L2/L3 durum rozetleri (madde A'nın
  UI kısmı, henüz yapılmadı — `has_l2`/`has_l3` veri olarak hazır).
- ⏳ Davranışsal katman kartı (ritim/shuffle/sadakat/coğrafya) — henüz yapılmadı.
- ⏳ E (L3 farkındalığı onboarding'de) — bilinçli olarak ayrı faza bırakıldı.

---

## MODÜL 2 — EŞLEŞME & ÖNERİ

> **Opt-in sahiplenme (2026-07, İlke 2):** Eşleşme skoru ve sıralama varsayılan otomatiktir.
> Kullanıcı isterse profil öğelerini düzenleyerek skora dolaylı etki eder; ayrı zorunlu
> onay kapısı yok.

### 2.1 Skor gösterimi
- Sıralama **içeride raw skor** ile yapılır.
- Kullanıcıya **percentile tabanlı** "uyum skoru %" gösterilir (percentile olduğu
  **söylenmez**, sadece "uyum %"). Böylece skorlar 0-100'e güzel yayılır, ham
  benzerlik bandının (0.05-0.25) dibe yapışması sorunu çözülür.
- **Üç kulvar ayrı yüzde (canlı, §1.11):** "Şu An %", "Değişmeyenler %", "Nadir
  ortak %" — her biri kendi kulvarının percentile'ıyla ayrı hesaplanır, hangisi
  en yüksekse (`match_type`) kart üzerinde hero olarak vurgulanır.
- Eşleşme kartında **kırılım**: `shared_rare` (IDF'li nadir ortak sanatçı/şarkı
  listesi, `pair_match_score` içinden) öne çıkarılır (güçlü konuşma başlatıcı).
  **Not:** "X ortak sanatçı · Y ortak şarkı" sayaç formatı dokümanda tarif
  edilmişti ama `DiscoverCandidate`/`MatchSlot` TS tiplerinde ayrı sayaç alanı
  yok — UI şu an yalnız `shared_rare` chip listesini gösteriyor, sayaç eklenmedi
  (aşağıda "Efendim kararı bekleyen" listesinde).

### 2.2 Eşleşme sayfası (matching) — günlük 5'li kova
- Günde **5 eşleşme**, en uyumlu adaylardan (filtreler sonrası).
- Her kart: **eşleşme isteği gönder** / **reddet**.
- **Reddet** → bir daha *eşleşme* olarak gelmez; **suggestions havuzuna** düşer.
  Boşalan slot **ertesi gün** dolar (anlık değil — "her şey hemen tükenmesin").
- **İstek gönder** → karşı tarafın onayı beklenir:
  - Beklerken kart **slotu işgal eder** (5'in içinde sayılır).
  - **Kabul** → sohbet açılır (Modül 3), slot boşalır, ertesi gün yenisi.
  - **Ret** → slot boşalır; karşı tarafa **sessizce** düşer (ego korunur, bildirim yok).
- **Yenileme:** anlık değil, **günlük batch**. Sayfa her zaman 5 dolu hissettirir
  (bekleyenler + taze adaylar = 5).

### 2.3 Öneri sayfası (suggestions/discover) — CANLI (2026-07-15, iki katmanlı)

> **Güncelleme (2026-07-15):** Aşağıdaki v1 tasarımı (benzerlik + çeşitlilik enjeksiyonu
> + duygusal homojenlik limiti) **uygulanmadı** — Karar #7 (`karar-7-zit-kutup-oneri-motoru.md`)
> ile yerini şu iki katmanlı beslemeye bıraktı. "Collaborative/sosyal ağ sinyali → v2"
> öngörüsü de geçersiz: sosyal ağ sinyali **v1'de zaten birincil kaynak**, ertelenmedi.

`get_suggestions` (migration 0094) iki katmanlı besleme yapar:
1. **Sosyal çevre (birincil)** — takip grafiğinin **2. derece bağlantıları**
   (`get_social_circle_candidates`) öne sürülür.
2. **Zıt-kutup (fallback, sosyal aday < 3)** — genre contrast (`1 - genre_cosine`)
   ana skor; `behavior_similarity` **çarpan değil, eşik/kapı** (`MIN_BEHAVIOR_THRESHOLD
   = 0.85`, ölçülerek kalibre edildi — bkz. `karar-7-...md` §0). UI'da **"Keşif
   önerisi"** etiketiyle gösterilir (`DiscoverCandidate.source: 'contrast'`).
- **Dedup garantili:** sosyal ve zıt-kutup havuzları SQL'de kesişmez, aynı kişi
  iki listede çıkmaz.
- Eşleşmede **reddedilenler** burada yaşar (ikinci şans havuzu) — bu davranış korundu.
- **Anti-tekrar:** takip ettiğin / comment attığın / blokladığın çıkmaz — korundu.
- **Boş havuz → empty-state**, sahte öneri yok (sert filtre + sosyal + zıt-kutup
  hepsi 0 adaysa).
- **Uygulanmayan/ertelenen kısımlar:** çeşitlilik enjeksiyonu (MMR benzeri
  re-ranking), tazelik/aktiflik boost, duygusal homojenlik limiti (mood signature
  kümeleme) — hiçbiri kodlanmadı. `mainstream_ness` farkına dayalı "Yorum B" zıt-kutup
  katmanı bilinçli olarak **V2'ye** ertelendi (metrik henüz launch'a bağlanmadı).

### 2.4 Cinsiyet filtresi — çift taraflı (hard filter, skorlamadan ÖNCE)
```
gör(X, Y) = (X.tercih ⊇ Y.cinsiyet)  VE  (Y.tercih ⊇ X.cinsiyet)
```
- Yani iki kişi ancak **ikisinin de tercihi** karşı tarafı kapsıyorsa birbirini görür.
- Cinsiyet veri modelinde **esnek** tutulur (ileride ikiliden fazlası için).
- **Cinsiyet tercihi profilde GÖSTERİLMEZ** — yalnız arka planda filtre (Modül 4).

### 2.5 Filtre sırası (her iki sayfa)
1. **Hard filter:** cinsiyet (çift taraflı) → uygunluk eşiği → block → anti-tekrar
   (kendisi, eşleşmiş, beklemede, geçilmiş).
2. **Sert kullanıcı filtreleri (canlı, migration 0081):** `user_match_filters`
   tablosu — yaş aralığı, aynı şehir, ilgi alanı, **ters-ilgi** (istenen partner
   ilgisi, en fazla 5). Varsayılan **kapalı** (satır yoksa/alanlar boşsa no-op).
   Hem `build_match_batch` hem `get_suggestions`'da aynı blok uygulanır.
3. **Aday bulma:** Multi-Channel Retrieval (Kanal A ∪ Kanal B) — **not:** bu adım
   plan aşamasında kaldı, canlı kod aday havuzunu doğrudan `social_profiles` +
   yukarıdaki filtrelerle SQL'de daraltıyor; ayrı pgvector HNSW/IVFFlat retrieval
   katmanı henüz kodlanmadı (bkz. §1.12, hâlâ araştırma/plan aşamasında).
4. **Ağır skorlama:** Matching → üç kulvar ayrı skorlanır (§1.11: now/evergreen/rare).
   Suggestions → sosyal çevre birincil, zıt-kutup (genre contrast + davranış eşiği)
   fallback (§2.3).
5. **Matching:** en yüksek kulvar skoruna göre sırala → top-5. **Suggestions:**
   sosyal + zıt-kutup dedup'lı birleşik liste.
6. **Günlük batch** ile yenile (matching); suggestions anlık hesaplanır (cron yok,
   `get_suggestions` her çağrıda taze sorgular).

---

## MODÜL 3 — MESAJLAŞMA + COMMENT/INTRO + BLOCK/REPORT

### 3.1 Sohbet (conversation) — tek varlık, üç anahtar
- Üç yoldan açılır: **karşılıklı takip**, **comment kabulü**, **eşleşme isteği kabulü**.
  Üçü de tek `conversation` kaydını `active` yapar.
- Durum: **`active` / `ended`**. Kabul eden taraf "sohbeti bitir" diyebilir.
- **`ended`:** mesajlar **silinmez**, geçmiş kalır, yeni mesaj yazılamaz. Yeniden açılış
  (comment kabulü / karşılıklı takip) → **aynı thread** `active` olur, devam eder.

### 3.2 Comment / intro
- Yalnızca **karşılıklı takip yokken** anlamlı. Karşılıklı takip varsa buton
  **"Mesaj"a dönüşür**.
- **Tek atımlık:** gönderildikten sonra gönderen **değiştiremez**.
- **Görünürlük asimetrisi:**

| Durum | Gönderen A (B'nin profilinde) | Alıcı B (Comments'te) |
|---|---|---|
| Gönderildi | Görür, değiştiremez | Görür, her zaman kalır |
| **Kabul** | Görür (değişmez) + sohbet açılır | Sohbete döner, kayıt kalır |
| **Ret** | **Göremez** | Görür, "reddedildi" işaretli kalır |

- İçerik **hiç silinmez**; ret'te yalnız **A'nın görünürlüğü** kapanır.
- **Ret sayacı kişi-bazlı:** 1. ret → A bir kez daha atabilir; **2. ret → A artık
  B'ye comment atamaz** (topluluk kuralı uyarısı).

### 3.3 Mesajlaşma sayfası
- **Sohbetler:** aktif/ended conversation'lar. "**Yeni sohbet**" listesi =
  **karşılıklı takipleştiklerin** (comment'le açılanlar zaten Sohbetler'de).
- **Comments (alt-sayfa, slide/tab):** sana gelen comment'ler. Kabul → Sohbetler'e
  taşınır; ret → "reddedildi" işaretli kalır.
- **Eşleşme istekleri burada DEĞİL** → eşleşme sayfasında onaylanır.
- Realtime: **Supabase Realtime**. Mesaj tablosu sade (conversation_id, sender, body,
  created_at, read_at). Asıl iş **RLS**'te (Modül 4).

### 3.4 Block & Report
- **Block:**
  - **Sessiz** (karşı tarafa bildirilmez).
  - **Tüm ilişkileri siler** — takipler iki yönlü kopar.
  - İki yönlü görünmezlik + tüm yüzeylerde filtre (profil, taste, eşleşme,
    suggestions, comment, mesaj).
  - Mevcut sohbet → engellenen kişi **sohbeti görebilir ama mesaj atamaz**;
    engelleyenin **profilini sohbet üstünden de göremez** (avatar/varsayılan pp gelir).
    **Instagram davranışı.**
  - Her profilde **engellenenler listesi** → **unblock** buradan. Unblock eski
    takibi/ilişkiyi **geri getirmez** (sıfırdan başlar).
- **Report:**
  - comment / mesaj / profil için ayrı ayrı.
  - **Moderasyon kuyruğuna** düşer (kategori + opsiyonel açıklama). v1 **manuel**
    inceleme; otomatik aksiyon **v2**.
  - Report sonrası **opsiyonel "engelle?"** önerisi.

---

## MODÜL 4 — VERİ GÜVENLİĞİ & KVKK/GDPR

### 4.1 Yasal yaklaşım / aşama
- **Geliştirme aşaması**, canlı yayın yok. **Cross-border barındırma sorunu launch
  öncesi çözülecek**; mimariyi lokalize edilebilir tut.
- Yayın öncesi **Türk veri-koruma avukatına** danışılacak (cross-border mekanizması,
  VERBİS, cinsiyet tercihinin özel-nitelikli sayılıp sayılmayacağı, DPIA).

### 4.2 Gizlilik / veri
- **Cinsiyet tercihi profilde gösterilmez** — sadece arka planda çift-taraflı eşleşme
  filtresi. (Cinsel yönelim ifşası / özel-nitelikli veri riskini kapatır.)
- Profiller + taste **herkese açık** (gizleme yok — kullanıcı kararı korunuyor).
- **Konum sinyali sızdırılmaz:** fotoğraf **EXIF/GPS strip** zorunlu.
- `ip_addr` DB'ye yazılmaz; `identity.json` işlenip **güvenli silinir**.

### 4.3 Rıza akışı
- **Aydınlatma metni** ve **açık rıza metni AYRI** (KVKK zorunlu).
- **Granular rıza:** müzik verisi işleme / taste profili çıkarma / eşleşme için
  cinsiyet-tercih kullanımı **ayrı ayrı** onaylanır.
- Açık rıza formu **yurt dışı aktarım/barındırma** durumunu da açıkça belirtir.

### 4.4 Mesaj gizliliği
- **E2EE YOK** (v1). **Encryption-at-rest + katılımcı-bazlı RLS.**
- Mesajlar sunucu-tarafında okunabilir (moderasyon/CSAM tespiti için); moderasyon
  erişimi **yalnız rapor/flag** ile, **loglanarak**.

### 4.5 Güvenlik / RLS
- Her tabloda **RLS**; `TO authenticated`; `auth.uid()` wrap'li.
- **Block-filtreleme** her yüzeyde, indeksli **SECURITY DEFINER** helper ile.
- `service_role` + Apple `.p8` private key **yalnız server-side** (`import 'server-only'`);
  Server Action'larda ayrıca authz kontrolü. Client yalnız `anon` key + katı RLS.
- Token'lar (Spotify refresh, Apple JWT) **Vault'ta şifreli**, server-side; **refresh
  rotation**; kullanıcı silininde **purge (cascade delete)**.
- `ytmusicapi` **izole/sandbox** serviste, ana DB service-role'üne erişimsiz, rate-limit'li.

### 4.6 Görsel pipeline
- **Private bucket** + sunucu-tarafı **yeniden encode** (EXIF/GPS strip) + süreli
  **signed URL** + **UUID path** + per-user klasör RLS. Enumerate engellenir.

### 4.7 Moderasyon & güvenlik (yabancı teması → v1'de zorunlu)
- Fotoğraflar herkese açılmadan önce **otomatik görsel moderasyon + CSAM
  hash-matching**.
- **Rate limiting:** comment/intro per gün, mesaj per dakika, hesap/IP.
- Block/report her yüzeyde.

### 4.8 Yaş
- **18+ gerçek doğum tarihi kapısı** (checkbox değil). Reşit olmayan tespit edilince
  **veri silinir**.

### 4.9 Kullanıcı hakları
- Silme (cascade — mevcut), **veri indirme (portability)** ve **erişim** uçları yapılacak.

---

## EK A — PROFİL KARTI (HERO) & FOTOĞRAFLAR

> **Persona sunumu (2026-07, İlke 1):** Ön yüzde identity kelimeleri estetik persona olarak
> gösterilir; klinik skor veya negatif duygu yüzdesi yer almaz.

- **İki yüzlü, flip edilen kart.** Profil fotoğrafı **her iki yüzde de aynı
  konum/boyutta sabit**.
- **Ön yüz (müzik kimliği):** identity kelimeleri (burç gibi) · top-5 artist/şarkı
  (toggle) · son 1 yıl **toplam dinleme dakikası** (ham `ms_played` toplamı, decay yok).
- **Arka yüz (profil/sosyal):** takipçi/takip sayıları (tıklanınca liste) · **Takip
  Et** · **Message/Comment** (karşılıklı takip varsa Message, yoksa Comment).
- **Top-5:** top-20 havuzundan, `hidden_set` çıkarılarak; silinince 6. kayar; haftalık
  senkron; histerezisli (Modül 1.9).
- **Fotoğraflar:** kullanıcı **1 veya 3** adet yükler. Hero'da **portre** (3:4 / 4:5 —
  not: "4:3 dikey" denmişti ama 4:3 yataydır, dikey kart için 3:4/4:5 doğru), küçük
  yerlerde **1:1**. WebP/AVIF + çoklu boyut. Slide'lı galeri, biri **"main"**, **sürükle-
  bırak** sıralama; fotoğrafa hover/tıkla → **edit paneli**.

## EK B — KAYIT (REGISTRATION)
- **kullanıcı adı, e-posta, şifre, profil fotoğrafı (1-3), cinsiyet, cinsiyet tercihi,
  doğum tarihi (18+).**
- **Telefon numarası YOK** (gereksiz PII → kaldırıldı).
- Kayıt anında: aydınlatma + granular açık rıza (Modül 4.3).

---

## ARAŞTIRMA SORULARI (senin inceleyeceğin maddeler)

> Aşağıdakiler emin olmadığımız, daha güçlü alternatifi olabilecek veya referans/araç
> bakmamız gereken noktalar. Kaynak/araç önerileri **örnektir**, doğrulanmalıdır.

### Modül 1 — Zevk modeli
1. **Kanonik tür taksonomisi:** ~10-15 üst + ~150 alt türü sıfırdan mı kuracağız,
   hazır bir hiyerarşiyi mi uyarlayacağız? İncelenecek kaynaklar: **Every Noise at
   Once**, **Discogs Style/Genre**, **MusicBrainz genres**, **RateYourMusic/Sonemic**
   tür ağacı, elektronik için **Beatport**. Hangisi seed için en temiz?
2. **Türkçe/yerel müzik coverage'ı (kritik — TR kullanıcı tabanı):** Last.fm ve
   MusicBrainz Türk sanatçıları/şarkıları ne kadar kapsıyor? Tag kalitesi düşükse
   ek/yerel bir kaynak gerekir mi?
3. **MusicBrainz dump'tan süre coverage'ı:** kullanıcı kataloğunun yüzde kaçı MBID +
   süreye çözülebiliyor? Çözülemeyen tracklerde tamamlanma% nasıl ele alınacak?
4. **Decay half-life (3 ay) doğru mu?** Müzik zevkinin "drift" hızına dair akademik/
   sektörel veri var mı? Knob'u ampirik kalibre edebilir miyiz?
5. **Evergreen eşikleri (50 dinleme / 2 yıl / ilk 3 ay hariç)** ve **2× çarpan**
   keyfi — gerçek datayla test edilip ayarlanmalı.
6. **Artist-level tag leakage** (çok-yönlü sanatçı sorunu) v1'de ne kadar zarar
   veriyor? Track-level tür (örn. şarkıya özel tag) için makul bir kaynak var mı?
7. **Referans projeler/araçlar:** **stats.fm** (eski Spotistats), **Receiptify**,
   **"How Bad Is Your Spotify"**, **Last.fm** taste araçları, **organissimo/organ of
   corti** analizleri — metodolojileri incele.

### Modül 2 — Eşleşme & öneri
8. **Percentile cold-start:** havuz küçükken (ör. ilk 100 kullanıcı) percentile
   anlamsızlaşır. Bootstrap stratejisi ne? (sentetik dağılım, sabit eğri, vb.)
9. **Uyum % algoritması referansı:** **OkCupid match %** (yayınlanmış metodoloji),
   **Hinge**, **Tastebuds.fm** (müzik zevkiyle tanışma — neredeyse birebir bizim
   ürün, mutlaka incele), **Airbuds**, **Spafe**, **stationhead** — neyi farklı/iyi
   yapıyorlar?
10. **Çeşitlilik enjeksiyonu yöntemi:** **MMR (Maximal Marginal Relevance)** veya
    benzeri bir re-ranking uygun mu?
11. **Two-stage retrieval recall doğrulaması:** Multi-Channel'ın gerçekten "iyi
    adayları" kaçırmadığını nasıl ölçeriz (offline recall@k testi)?
12. **pgvector HNSW vs IVFFlat** seçimi: bizim ölçek/güncelleme profilimize hangisi
    uygun, reindex maliyeti ne? (Supabase pgvector dokümanı + benchmark'lar.)

### Modül 3 — Sosyal & mesajlaşma
13. **Message-request pattern referansları:** Instagram message requests, Hinge
    "likes you", Bumble — comment/intro akışımızla karşılaştır, eksik kenar-durum var mı?
14. **Supabase Realtime ölçek limitleri:** eşzamanlı sohbet/kanal sayısı, mesaj hacmi;
    ne zaman ayrı bir realtime/queue katmanı gerekir?
15. **Moderasyon araçları:** açık kaynak/uygun maliyetli içerik moderasyon servisleri.

### Modül 4 — Güvenlik & hukuk (en yüksek öncelik)
16. **Cross-border barındırma (gating risk):** Türkiye-lokal Postgres + pgvector
    seçenekleri neler? (Supabase'in TR-region'ı var mı, **self-host** Supabase, yerel
    bulut sağlayıcılar — Turkcell, Vargonen, vb.) Maliyet/işletme yükü?
17. **KVKK Standart Sözleşme** yolu Supabase/Vercel ile pratikte mümkün mü? İmza
    sonrası KVKK'ya **5 iş günü** bildirim süreci.
18. **Cinsiyet tercihi özel-nitelikli mi?** KVKK Kurul kararları + GDPR Art. 9 / EDPB
    rehberi ışığında **avukat görüşü** şart.
19. **VERBİS** kayıt yükümlülüğü eşiği bizim için geçerli mi?
20. **DPIA (veri koruma etki değerlendirmesi):** bu profilleme + eşleşme için zorunlu
    mu? Şablon/örnek.
21. **CSAM tespiti:** küçük bir proje için erişilebilir araçlar — **Microsoft
    PhotoDNA**, **Cloudflare CSAM Scanning Tool**, **Thorn Safer**. Yasal bildirim
    yükümlülükleri (TR + uluslararası)?
22. **Görsel moderasyon API'leri:** AWS Rekognition, Hive, Google Vision SafeSearch —
    maliyet/doğruluk.
23. **Token şifreleme:** Supabase **Vault / pgsodium** ile refresh-token saklama +
    rotation için güncel best-practice.

### Genel / stratejik
24. **Rakip/benzer ürün taraması:** "müzik zevkiyle tanışma" alanında kim var, kim
    kapandı, neden? (**Tastebuds.fm** özellikle.) Konumlandırma farkımız ne olmalı?
25. **`ytmusicapi` resmi-değil riski:** ToS / kararlılık / ban riski; izole servis
    çökerse ana sistem ayakta kalır (fail-safe — project rules), ama kullanıcıya ne denir?

---

## Araştırma Bulguları (Kanıta Dayalı, 2026-07)

> Kaynaklar (ikisi de `docs/reference/` altında):
> - [`Product Design Research Report_ Evidence-Based Framework for Rosso.md`](../../archive/arastirma/Product%20Design%20Research%20Report_%20Evidence-Based%20Framework%20for%20Rosso.md)
> - [`The Impact of Social and Technological Habits on Mental Health and Cognitive Function.md`](../../archive/arastirma/The%20Impact%20of%20Social%20and%20Technological%20Habits%20on%20Mental%20Health%20and%20Cognitive%20Function.md)
>
> Bu bölüm yalnızca Rosso **Social Platform** modülüne (Modül 1–4, profil kartı, eşleşme,
> mesajlaşma) uygulanabilir çıkarımları içerir.

### Mevcut sosyal mimariyi doğrulayan bulgular

1. **Feed yok — grup ruminasyon vektörü azaltılmış**
   - **Kaynak:** Product Design Report §6 Anti-patterns — *"Unfiltered Group Ruminations"*; §4 Feature Mapping "Social Listening/Chat" = *High Risk* (group rumination, emotional contagion).
   - **Modül:** Social (vizyon §0 — *"Feed/gönderi yok (v1)"*).
   - **Çıkarım:** Grup sohbeti / toplu dinleme yüzeyi olmaması, raporun en yüksek riskli sosyal senaryosunu v1 kapsamından çıkarır.
   - **Mevcut docs ile ilişki:** **Uyumlu**; korunmalı.

2. **Günlük 5 eşleşme sınırı — Paradox of Choice kalkanı**
   - **Kaynak:** Product Design Report §2 "Paradox of Choice"; Mental Health Report §2 — seçenek seli tüketici felci ve doyum düşüşü.
   - **Modül:** Social (Modül 2.2 — günlük 5'li kova, anlık yenileme yok).
   - **Çıkarım:** Sınırlı, günlük batch ile sunulan aday seti, raporun aşırı seçenek yükünü azaltma ilkesiyle örtüşür.
   - **Mevcut docs ile ilişki:** **Uyumlu**.

3. **Günlük batch, anlık yenileme yok — insecurity work azaltma**
   - **Kaynak:** Product Design Report §4 "Automated Notifications" — sürekli ping *insecurity work* yaratır; Mental Health Report §2 "Culture of Distraction".
   - **Modül:** Social (§2.2–§2.3 günlük batch; §2.5 filtre sırası).
   - **Çıkarım:** Eşleşme/suggestion yenilemesinin anlık olmaması, raporun sürekli check-in uyarısıyla uyumludur.
   - **Mevcut docs ile ilişki:** **Uyumlu**.

4. **Block/report + moderasyon kuyruğu — kimlik tehdidi azaltma**
   - **Kaynak:** Product Design Report §7 Ethical Considerations — *"identity threats"* ve *"emotional amplification"* azaltma yükümlülüğü; §6 *"Unfiltered Group Ruminations"* kaçınılmalı.
   - **Modül:** Social (Modül 3.4, Modül 4.7).
   - **Çıkarım:** Sessiz block, report kuyruğu ve görsel moderasyon, savunmasız kullanıcıları korumak için raporun etik çerçevesinin operasyonel karşılığıdır.
   - **Mevcut docs ile ilişki:** **Uyumlu**; rapor ek olarak *cognitive reframing* katmanı önerir (aşağıda).

### Sosyal ürüne yönelik somut tasarım çıkarımları

5. **1:1 mesaj ve comment — düşük riskli ama sıfır değil: co-rumination**
   - **Kaynak:** Product Design Report §2 "Group Rumination (Co-rumination)" (Garrido et al., 2017, §9); §4 Social Listening/Chat — tartışmayı *"I-focused/Past-focused"* düşüncelerden *active emotional processing*'e yönlendirme. Mental Health Report §1 — *"Engagement in Group Rumination"* ve online chat/blog üzerinden müzik tartışması depresif eğilimlerle ilişkili.
   - **Modül:** Social (Modül 3 — comment/intro, mesajlaşma).
   - **Çıkarım:** v1'de grup sohbeti olmasa da, müzik zevki üzerinden açılan 1:1 comment/sohbet ortamı *co-rumination* için kanal olabilir. Mesaj/comment akışında pasif negatif paylaşımı *cognitive reframing* prompt'larıyla (gelecek odaklı, çözüm odaklı yönlendirme) desteklemek raporun önerdiği *"therapeutic facilitation"* modeline yaklaşır (Product Design §5 Social Systems).
   - **Mevcut docs ile ilişki:** Modül 3 akışı tanımlı; **reframing prompt'ları yok** — ekleme fırsatı, çelişki değil.

6. **Duygusal bulaş (emotional contagion) — eşleşme kartı ve profil görüntüleme**
   - **Kaynak:** Mental Health Report §1 "Mechanism of Emotional Contagion" — bilinçsiz *motor mimicry*; Product Design Report §2 "Social Facilitation and Motor Mimicry" — grup ortamında uyarılma artışı, depresif kullanıcılar için *identity threat*.
   - **Modül:** Social (Modül 2 eşleşme kartları; EK A profil kartı).
   - **Çıkarım:** Ortak melankolik/nadir sanatçı vurgusu güçlü konuşma başlatıcıdır (§2.1 IDF'li nadir ortaklıklar) ancak paylaşılan negatif duygu durumunu amplifiye edebilir. Kart metinleri ve önerilen icebreaker'lar *reflection* (işleme) yönünde olmalı, *rumination* (tekrarlı sıkıntı odağı) değil (Mental Health §1 coping tablosu).
   - **Mevcut docs ile ilişki:** §2.1 kırılım metni tanımlı; duygusal ton rehberi **eksik**.

7. **Social Timers ve Social Bombs — öz-kısıtlama mekanikleri**
   - **Kaynak:** Product Design Report §3.II — *"Social Timers (blocking access to social metrics for set periods)"* ve *"Social Bombs (cutting off communication during group listening)"*; §7 *"Self-Inhibition Mechanics"* — kullanıcının Rosso özelliklerini kendisinin kapatması. Mental Health Report §3 "Self-Inhibition" — anlamlı ve gönüllü ek çaba.
   - **Modül:** Social (Modül 2–3; profil metrikleri §EK A).
   - **Çıkarım:** Kullanıcıya eşleşme/comment/mesaj yüzeylerini süreli kapatma ve sosyal metrik görünürlüğünü sınırlama seçeneği, raporun *Slow Tech* öz-kısıtlama ilkesinin doğrudan ürün gereksinimidir.
   - **Mevcut docs ile ilişki:** **Tanımsız** — yeni özellik önerisi, mevcut içerikle çelişmiyor.

8. **Ability Mode — otomatik taste profili ve eşleşme**
   - **Kaynak:** Product Design Report §3.I — varsayılan *Ability Mode* (manuel kategorizasyon teşviki); *Accuracy Mode* hız için, önce uyarı ile. Mental Health Report §3 — *automation complacency* ve bilişsel beceri zayıflaması.
   - **Modül:** Social (Modül 1 zevk vektörü; Modül 2 eşleşme skoru).
   - **Çıkarım:** Tam otomatik taste çıkarımı ve skor sunumu, raporda *de-skilling* riski taşır. Kullanıcının top-5'i veya identity kelimelerini manuel düzenlemesi / onaylaması (Accuracy Mode'a geçmeden önce tek seferlik uyarı) raporla uyumludur.
   - **Mevcut docs ile ilişki:** §1.8 deterministik identity + §1.9 hidden_set düzenleme kısmen uyumlu; **varsayılan tam otomasyon** ile **gerilim** (bkz. Çelişkiler).

9. **Yalnız dinleme profili — sosyal keşfin konumlandırması**
   - **Kaynak:** Mental Health Report §1 "Higher Solitary Listening" — depresyonla ilişkili yalnız dinleme artışı; aynı bölüm *negative group listening* riski.
   - **Modül:** Social (platform vizyonu — zevk temelli tanışma).
   - **Çıkarım:** Rosso sosyal modülü yalnızlığı körü körüne "düzeltme" aracı olarak konumlandırmamalı; *healthy reflection* sağlayan düşük baskılı 1:1 tanışma olarak çerçevelenmeli. Agresif bildirim veya sürekli eşleşme hatırlatması raporun *culture of distraction* uyarısıyla çakışır.
   - **Mevcut docs ile ilişki:** Günlük batch ve ret sessizliği (§2.2) **kısmen uyumlu**; konumlandırma metni docs'ta açık değil — ürün dili kararı.

10. **Lyric / melankolik zevk sinyali — eşleşme ve profil**
    - **Kaynak:** Product Design Report §4 "Lyric-Focused Interface" — yüksek self-focused/past-focused LIWC işaretleri; tetiklenince *"Slow Tech Break"* veya Accuracy Mode önerisi. Mental Health §1 — müziğin kendisinden çok *coping style* belirleyici.
    - **Modül:** Social (§1.7 Mood signature; §1.8 "Gece Melankolisti"; Modül 2 eşleşme).
    - **Çıkarım:** Mood signature ve melankoli ağırlıklı identity, eşleşmede benzer profilleri bir araya getirerek raporun uyarıdığı *shared negative state amplification* riskini artırabilir. Eşleşme çeşitlilik enjeksiyonu (§2.3) bu risk için ek gerekçe kazanır — yalnızca keşif için değil, duygusal homojenlik kırıcı olarak.
    - **Mevcut docs ile ilişki:** §2.3 çeşitlilik tanımlı; melankoli-risk bağlantısı **tanımsız** — tasarım notu olarak eklenmeli.

11. **UX 2.0 Index — uzun vadeli bilişsel etki şeffaflığı**
    - **Kaynak:** Product Design Report §5, §8 checklist *"Cognitive Tracking"*; Mental Health Report §3 "UX 2.0 Index" — aritmetik, hafıza, görsel/mekansal, dil, kişilerarası beceri etkisi.
    - **Modül:** Social (platform geneli; özellikle zevk profili oluşturma ve eşleşme etkileşimleri).
    - **Çıkarım:** Kullanıcıya Rosso'nun hangi etkileşimlerinin *unassisted growth* desteklediğinin gösterilmesi (ör. manuel top-5 düzenleme, reframing'li sohbet) raporun önerdiği şeffaflık modelidir. v1 zorunlu değil; vizyon notu.
    - **Mevcut docs ile ilişki:** **Tanımsız** — gelecek fırsat.

12. **Deneyim odaklı tasarım — küratörlük kimliği sosyal profilde**
    - **Kaynak:** Product Design Report §7 — manuel playlist *brewing* sürecine odaklanma.
    - **Modül:** Social (§1.7 Curation index; §1.8 "Sessiz Küratör"; EK A profil kartı).
    - **Çıkarım:** Küratörlük sinyalinin profil kartında öne çıkarılması, pasif tüketim kimliğinden çok aktif müzik ilişkisini yansıtır; raporla uyumludur.
    - **Mevcut docs ile ilişki:** **Uyumlu**.

### ✅ Çözülen çelişkiler (kurucu kararı, 2026-07)

#### social-çelişki-1 — Tam otomatik zevk/eşleşme vs Ability Mode varsayılanı

- **Rapor:** Product Design §3.I; Mental Health §3 — varsayılan kullanıcı çabası; Accuracy Mode uyarılı.
- **Mevcut docs:** Modül 1 tam otomatik pipeline; Modül 2 skor tamamen sistem hesaplı.
- **✅ KARAR (2026-07) — İlke 2 "Otomatik varsayılan + opt-in sahiplenme":** Taste ve eşleşme tam otomatik kalır; zorunlu onay adımı yok. Opt-in: taste profilini onaylama, top-5 sabitleme/gizleme (`hidden_set`) — sessiz kapı, boş bırakılabilir. Ability Mode varsayılan yapılmaz.

#### social-çelişki-2 — "Gece Melankolisti" ve mood tabanlı identity — kamusal profil

- **Rapor:** Product Design §4, §10 (Garrido) — depresif tema yoğunluğu + tartışma zararlı; Mental Health §1 I-focus rumination.
- **Mevcut docs:** §1.8 "Gece Melankolisti" identity kelimesi; recap modülüyle paylaşımlı (`vision/recap-journey-ilkeleri.md`).
- **✅ KARAR (2026-07) — İlke 1 "Estetik kimlik EVET, klinik metrik HAYIR":** "Gece Melankolisti" profil kartında ve eşleşme kırılımında estetik persona olarak kalır. Mood yüzdesi, Sad %X veya klinik tonlu negatif ölçüm gösterilmez.

#### social-çelişki-3 — Çeşitlilik enjeksiyonu — yalnızca keşif mi, duygusal güvenlik mi?

- **Rapor:** Mental Health §1 — benzer depresif coping tarzında gruplaşma riski; Product Design §2 group rumination.
- **Mevcut docs:** §2.3 çeşitlilik *"benzerlik + çeşitlilik enjeksiyonu + tazelik"* — keşif odaklı gerekçe.
- **✅ KARAR (2026-07) — Seçenek C (hibrit):** Matching sayfasında sıralama saf uyum skoru ile kalır (yüksek uyum isteyenlere tam skor). Mood signature / duygusal homojenlik limiti yalnızca **suggestions** sayfasında uygulanır — keşif akışında benzer melankolik profillerin üst üste gelmesi sınırlanır.

### ⚠️ Çözülmesi gereken çelişkiler

*(Tüm social çelişkileri çözüldü — 2026-07)*
