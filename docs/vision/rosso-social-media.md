# PROJECT ROSSO — SOCIAL PLATFORM (rosso-social-media.md)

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
> **Durum:** Geliştirme aşaması, canlı kullanıcı yok. Yayın öncesi mutlaka Türk
> veri-koruma avukatına danışılacak (özellikle Modül 4 — cross-border barındırma).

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
  eden **2+ yılda ≥50 dinleme** → bu şarkılara **decay uygulanmaz + 2× çarpan.**
  (Export 2 yıldan kısaysa kullanıcının evergreen'i olmaz — normal.)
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

> Bu skalerler `user_identity_signals` tablosundan okunur (bkz. rosso-recap-module.md FAZ RECAP-DATA).
> Export olmayan kullanıcılarda bu skalerler `null` olur — identity algoritması graceful fallback'le
> çalışır (sadece streaming history bazlı skalerler kullanılır).

### 1.8 Identity kelimeleri (burç etkisi)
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

### 1.12 Ölçeklenebilirlik
- **Stage 1 — Multi-Channel Retrieval** (false-negative önlemek için):
  - **Kanal A (Genre):** pgvector **HNSW** ile en yakın **k₁ ≈ 150** kullanıcı.
  - **Kanal B (High-IDF overlap):** kullanıcının en nadir (yüksek IDF) **şarkı +
    sanatçı**larını paylaşan **k₂ ≈ 50** kullanıcı (vektörsüz, düz SQL).
  - **Union ≈ 200 aday.**
- **Stage 2 — Heavy Scoring:** %40/30/30 hesabı **yalnızca ~200 adayda**.
- **Senkronizasyon:** anlık → kişisel vektör **incremental delta** güncellenir;
  global IDF tablosu + HNSW **reindex** → **haftalık batch** (düşük trafik saati).

---

## MODÜL 2 — EŞLEŞME & ÖNERİ

### 2.1 Skor gösterimi
- Sıralama **içeride raw skor** ile yapılır.
- Kullanıcıya **percentile tabanlı** "uyum skoru %" gösterilir (percentile olduğu
  **söylenmez**, sadece "uyum %"). Böylece skorlar 0-100'e güzel yayılır, ham
  benzerlik bandının (0.05-0.25) dibe yapışması sorunu çözülür.
- Eşleşme kartında **kırılım**: "X ortak sanatçı · Y ortak şarkı · ortak nadir:
  [niş sanatçı]". IDF'li nadir ortaklıklar öne çıkarılır (güçlü konuşma başlatıcı).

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

### 2.3 Öneri sayfası (suggestions) — v1
- **benzerlik (M1 skoru) + çeşitlilik enjeksiyonu + tazelik/aktiflik boost.**
- Eşleşmede **reddedilenler** burada yaşar (ikinci şans havuzu).
- **Anti-tekrar:** takip ettiğin / comment attığın / blokladığın çıkmaz.
- **Collaborative / sosyal ağ sinyali → v2** (cold-start'ta zaten zayıf çalışır).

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
2. **Aday bulma:** Multi-Channel Retrieval (Kanal A ∪ Kanal B).
3. **Ağır skorlama** (%40/30/30) yalnız adaylarda.
4. **Matching:** skorla sırala → top-5. **Suggestions:** skor + çeşitlilik + tazelik.
5. **Günlük batch** ile yenile.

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
