# Rosso Öneri Motoru — Karar Referansı

> **Tür:** Karar + gerekçe referansı (Claude Code / planlama için)
> **Kaynak:** Efendim istekleri + ChatGPT konuşması (2026-08)
> **Durum:** Bağlayıcı kararlar kesin; öneriler **teyit bekliyor**
>
> **İlgili otorite:**
> [`../plans/05-rosetta-muzik-isletim-sistemi.md`](../plans/05-rosetta-muzik-isletim-sistemi.md) —
> çelişki olursa Rosetta planı + bu belgedeki **Bağlayıcı kararlar** birlikte okunur;
> uygulama detayı için Rosetta planı önceliklidir.

---

## 0. Ürün cümlesi (bağlayıcı)

> Spotify sana benzer müzik önerir. Rosso ise neden o müziği sevdiğini anlayıp,
> aynı hissi yaşatacak ama daha önce hiç duymadığın müzikleri bulur.

Öneri motorunun temel birimi **şarkı veya tür değil, his**tir.

**Örnek (bağlayıcı gerekçe):** *Nightcall* yalnızca synthwave olduğu için
sevilmez — *Drive* (2011) filminin dünyası (neon, gece otoyolu, melankolik özgüven)
sevilir. Motor tür eşleştirmesiyle sınırlı kalmamalıdır.

---

## 1. Bağlayıcı kararlar (Efendim — kesin)

Bu bölümdeki maddeler **onay gerektirmez**; uygulama ve planlama bunlara göre yapılır.

### 1.1 Runtime'da LLM API yok

| Karar | Açıklama |
|---|---|
| **K1** | Rosso çalışırken **hiçbir LLM API çağrısı yapılmaz**. |
| **K2** | Kültürel/anlatı katmanı **offline / build-time** üretilir (Claude Code, Claude, Gemini, ChatGPT — manuel tetik). |
| **K3** | Üretilen analizler **JSON olarak veritabanına** yazılır; runtime yalnızca bu JSON'ları okur. |
| **K4** | Yeniden analiz: yeni playlist, ciddi içerik değişikliği veya kullanıcının **"AI ile yeniden analiz et"** tetiklemesi — yine build-time, API'siz otomasyon veya manuel prompt ile. |

### 1.2 DNA / Reference Tracks — playlist başına 5 şarkı

| Karar | Açıklama |
|---|---|
| **K5** | Her playlist için **5 referans şarkı** (DNA Tracks / Milestones) tanımlanır. |
| **K6** | Playlist kimliği **80 şarkının tamamından değil**, bu 5 referanstan türetilir. |
| **K7** | Öneri ve uyarı motoru: *"Bu şarkı 5 referanstan hiçbirine benzemiyor mu?"* sorusunu sorabilmelidir. |
| **K8** | LLM analizi playlistin tamamına değil, **öncelikle bu 5 şarkıya** uygulanır (prompt küçük, isabet yüksek). |

### 1.3 Core (3) + Flexible (2)

| Karar | Açıklama |
|---|---|
| **K9** | 5 referans şarkı iki gruba ayrılır: **Core (3)** — playlistin kalbi, sabit; **Flexible (2)** — zamanla güncellenebilir, evrilen taraf. |
| **K10** | Core referanslar playlist kimliğinin **değişmez omurgası**dır. |

### 1.4 Rosetta ile hizalama

| Karar | Açıklama |
|---|---|
| **K11** | DNA Tracks = Rosetta'daki **mihenk taşı şarkı** kavramıyla aynı çizgide; mevcut [`05-rosetta`](../plans/05-rosetta-muzik-isletim-sistemi.md) planına binilir, sıfırdan paralel sistem kurulmaz. |
| **K12** | Audio Features API kullanılmaz (Rosetta §1.1 — ölçülmüş kısıt). İçerik benzerliği **proxy** ile: sanatçı kümesi, genre slots, davranış profili, yıl/süre imzası. |
| **K13** | Reddetme kesin, kabul olasılıksal (Rosetta §1.2) — hard kural = RED; soft = skor katkısı. |

### 1.5 Beş katmanlı skorlama felsefesi (yapı bağlayıcı, ağırlıklar öneri)

Motor **beş katmanı** bir arada değerlendirir. Katmanların varlığı bağlayıcıdır;
**sayısal ağırlıklar** §2'de teyit bekler.

| Katman | Ad | Bağlayıcı rol |
|---|---|---|
| 1 | İçerik benzerliği | Klasik sinyaller (tür, proxy imza, ortak sanatçı) — **en zayıf katman** olmalı |
| 2 | Senin davranışın | Kullanıcının ZIP/geçmiş verisi: aynı gün/küme içinde birlikte dinlenenler |
| 3 | Playlist DNA | Playlist embedding / anayasa / doğal dil özeti |
| 4 | Kültürel bağlam / anlatı | Film, şehir, mevsim, renk, karakter — **build-time JSON** |
| 5 | Kullanıcı geri bildirimi | 👍 / 👎 / ❤️ playlist DNA — öğrenme döngüsü **olmazsa olmaz** |

### 1.6 Build-time JSON şemaları (minimum alan seti)

Playlist ve şarkı analizi için üretilecek JSON **en az** şunları içermelidir:

**Playlist DNA (örnek alanlar — bağlayıcı minimum):**
- `summary`, `dna[]` (tag listesi)
- `reference_tracks[]`
- `avoid[]` (bu dünyada olmaması gerekenler)
- `narrative`: film, şehir, mevsim, renk, saat, araç, soundtrack-of, never_belongs

**Tek şarkı analizi (örnek alanlar — bağlayıcı minimum):**
- `mood[]`, `movie[]`, `similar_worlds[]`, `colors[]`, `energy`, `confidence`

**Build-time soru seti (bağlayıcı — LLM'e bir kere sorulacak):**
- Bu playlistin filmi? Baş karakteri? Şehri? Mevsimi? Rengi? Saati? Hangi araba?
- Hangi dizinin soundtrack'i olurdu?
- Bu dünyada asla olmaması gereken müzik nedir?

### 1.7 Ürün felsefesi sınırları

| Karar | Açıklama |
|---|---|
| **K14** | Öneri motoru Spotify klonu değildir; kullanıcı "daha fazla synthwave" istemez, **referans anındaki hissi** yeniden yaşamak ister. |
| **K15** | Rosso felsefesi: algoritmik kişilik cümleleri / şablon yorum yok — ölçüm + anlatı; jargon (identity, behavioral signals) kullanıcıya gösterilmez. |

---

## 2. Teyit bekleyen öneriler (ChatGPT — onay gerekir)

Aşağıdakiler **öneridir**. Uygulamaya girmeden önce Efendim onayı gerekir.
Onaylanınca §1'e taşınır veya [`05-rosetta`](../plans/05-rosetta-muzik-isletim-sistemi.md) planına madde eklenir.

### 2.1 Katman ağırlıkları

| ID | Öneri | Not |
|---|---|---|
| **Ö1** | Katman 1 (içerik benzerliği) toplam puanın **%20'sini geçmemeli** | ChatGPT önerisi; Rosetta proxy mimarisi zaten audio features'ı zayıflatıyor |
| **Ö2** | Katman 4 (kültürel/anlatı) **en güçlü katman** olabilir | Mantıklı ama ölçüm gerekir; Rosetta'da henüz skor formülü yok |
| **Ö3** | Katman 2 (davranış) "en değerli veri" | Üç katmanlı model ölçümü (`uc-katmanli-model-orneklem-denemesi.md`) ile uyumlu; ağırlık sayısı teyit bekler |

### 2.2 Skorlama örneği ve pipeline

| ID | Öneri | Not |
|---|---|---|
| **Ö4** | Her adaya 5 alt skor + **yeni keşif değeri** skoru; ağırlıklı toplam (ör. 94.7) | Formül ve ağırlıklar teyit bekler |
| **Ö5** | ~20.000 aday havuz → skorlama → **top 20** öneri | Havuz boyutu ve kaynakları (Spotify Related, Last.fm, Deezer, MusicBrainz) teyit bekler |
| **Ö6** | Aday üretim sırası: 5 referans → harici benzerlik API'leri → ~200 aday → skorlama | Rate-limit (§1.6 CURSOR) ile uyum kontrolü gerekir |

### 2.3 Keşif mesafesi (Discovery Distance)

| ID | Öneri | Not |
|---|---|---|
| **Ö7** | Önerileri **Yakın / Orta / Cesur** olarak grupla | UX ve skorlama mantığı teyit bekler |
| **Ö8** | Cesur keşif: aynı his, farklı tür (ör. Nightcall → Massive Attack, Portishead) | Ürün farkı yaratabilir; false positive riski ölçülmeli |

### 2.4 "Neden bu şarkıyı sevdim?"

| ID | Öneri | Not |
|---|---|---|
| **Ö9** | Kullanıcı referans şarkı seçer; Rosso yüzde dağılımı gösterir (%34 atmosfer, %27 synth tonu, …) | Gösterim felsefesiyle uyumlu olabilir; yüzdelerin **nasıl hesaplanacağı** (offline JSON mı, davranış mı) teyit bekler |
| **Ö10** | Öneriler bu ağırlıklara göre yeniden sıralanır | Ö9 onayına bağlı |

### 2.5 Geri bildirim UI

| ID | Öneri | Not |
|---|---|---|
| **Ö11** | Her öneride: 👍 Çok sevdim · 👎 Bir daha önerme · ❤️ Bu playlistin DNA'sı | Üçlü set onay bekler; Rosetta'da feedback tablosu henüz tanımlı değil |
| **Ö12** | 6 ay sonra sistem kullanıcıyı tanır | Süre ve öğrenme mekanizması teyit bekler |

### 2.6 Build-time otomasyon

| ID | Öneri | Not |
|---|---|---|
| **Ö13** | `analyze_playlist.ts` benzeri script: playlist → Claude (CLI/manuel) → JSON → DB | İsim ve tetikleme yolu teyit bekler; worker'a dokunulmaz |
| **Ö14** | Şarkı bazında da tek seferlik LLM analizi (tüm katalog değil, referans + adaylar) | Kapsam ve maliyet (manuel emek) teyit bekler |

### 2.7 UI — DNA Tracks görünümü

| ID | Öneri | Not |
|---|---|---|
| **Ö15** | Playlist sayfasında DNA kartı: 5 referans şarkı + [Değiştir] | Rosetta `/rosetta` sayfası ile birleşim teyit bekler |
| **Ö16** | Narrative kartı runtime'da gösterilir (Film: Drive, Şehir: LA, Saat: 22:45, Renk: mor) | Copy ve konum teyit bekler; build-time JSON'dan okunur |

### 2.8 İsimlendirme

| ID | Öneri | Not |
|---|---|---|
| **Ö17** | "Milestones" yerine **DNA Tracks** veya **Reference Tracks** | Efendim DNA Tracks / Reference Tracks eğiliminde; nihai terim teyit bekler |

---

## 3. Mimari özet (bağlayıcı akış)

```
BUILD TIME (manuel / Claude Code — API runtime'da yok)
  Playlist veya 5 Reference Tracks seçilir
    → LLM soru seti (§1.6) bir kere çalışır
    → playlist_dna.json + track_narrative.json
    → DB'ye yazılır

RUNTIME (Rosso)
  Kayıtlı JSON + davranış verisi + proxy imza + co-occurrence
    → 5 katman skor (ağırlıklar §2 Ö1–Ö3 onayına bağlı)
    → keşif mesafesi etiketi (§2 Ö7 onayına bağlı)
    → top N öneri + feedback (§2 Ö11 onayına bağlı)
```

**Kaldırma / uyarı (bağlayıcı mantık):**
Şarkı 5 referansın hiçbirine yakın değilse → playlist DNA'sından uzak uyarısı.

---

## 4. Örnek JSON (referans — şema taslağı)

### 4.1 Playlist DNA

```json
{
  "playlist": "Neon Drive",
  "summary": "Gece şehirde yalnız araba kullanırken dinlenen synthwave.",
  "dna": ["neon", "night", "city", "retro", "melancholy", "masculine", "slow burn"],
  "reference_tracks": [
    { "role": "core", "title": "Nightcall" },
    { "role": "core", "title": "Zenith" },
    { "role": "core", "title": "After Dark" },
    { "role": "flexible", "title": "Sunset" },
    { "role": "flexible", "title": "Resonance" }
  ],
  "avoid": ["high energy EDM", "happy pop", "acoustic folk"],
  "narrative": {
    "film": "Drive",
    "city": "Los Angeles",
    "season": "summer night",
    "color": "#0A0F2E",
    "time": "22:45",
    "car": "muscle car, empty highway",
    "soundtrack_of": "neo-noir night drive",
    "never_belongs": ["EDM", "hyperpop", "happy pop"]
  }
}
```

### 4.2 Tek şarkı

```json
{
  "track": "Nightcall",
  "mood": ["lonely", "night", "city", "neon", "stoic", "cinematic"],
  "movie": ["Drive"],
  "similar_worlds": ["Blade Runner 2049", "Nightcrawler"],
  "colors": ["#0A0F2E", "#FF0080"],
  "energy": 4,
  "confidence": 0.93
}
```

### 4.3 Skorlama örneği (öneri — Ö4 onayı bekler)

```json
{
  "candidate": "Example Track",
  "scores": {
    "content_similarity": 87,
    "behavior_similarity": 95,
    "playlist_dna": 98,
    "narrative_similarity": 96,
    "discovery_value": 90
  },
  "total": 94.7,
  "discovery_distance": "medium"
}
```

---

## 5. Yapılmayacaklar (bağlayıcı)

| # | Kural |
|---|---|
| Y1 | Runtime LLM API çağrısı |
| Y2 | Spotify Audio Features'e bağımlılık |
| Y3 | Saf tür-tabanlı öneri motoru ("daha fazla synthwave") |
| Y4 | 80 şarkılık playlistin tamamını her seferinde LLM'e göndermek |
| Y5 | Öneri gerekçesi olarak kullanıcıya jargon (identity, behavioral signals, embedding) göstermek |

---

## 6. İlgili dokümanlar

| Doküman | İlişki |
|---|---|
| [`../plans/05-rosetta-muzik-isletim-sistemi.md`](../plans/05-rosetta-muzik-isletim-sistemi.md) | Uygulama planı, veri şeması, bekçi motoru |
| [`playlist-derin-analiz-raporu.md`](playlist-derin-analiz-raporu.md) | 39 playlist ölçülmüş imza |
| [`uc-katmanli-model-orneklem-denemesi.md`](uc-katmanli-model-orneklem-denemesi.md) | Davranış / ardışıklık katmanı ölçümü |
| [`veri-ozellik-kilit-haritasi.md`](veri-ozellik-kilit-haritasi.md) | Hangi veri hangi özelliği açar |
| [`../plans/03-oneri-motoru-zit-kutup-ve-sosyal-cevre.md`](../plans/03-oneri-motoru-zit-kutup-ve-sosyal-cevre.md) | Sosyal/zıt-kutup motoru (ayrı hat) |

---

## 7. Claude Code brief (kopyala-yapıştır özeti)

**Kesin istekler:** His-tabanlı öneri; runtime LLM yok; build-time JSON; playlist başına 5 DNA Track (3 Core + 2 Flexible); Rosetta/mihenk taşı ile hizalı; 5 katmanlı skor felsefesi; narrative soru seti; feedback döngüsü şart.

**Teyit etmeden uygulama:** Katman ağırlık yüzdeleri, 20k aday havuzu, keşif mesafesi grupları, "neden sevdim" yüzde UI'ı, otomasyon script adı, DNA kartının hangi sayfada olduğu.

**İlk teknik adım önerisi (teyit bekler):** `reference_tracks` + `playlist_narrative` JSON şemasını Rosetta migration'larına ekle; build-time prompt şablonu; runtime skor iskeleti (ağırlıksız veya varsayılan).

---

*Son güncelleme: 2026-08-04 — Efendim isteğiyle oluşturuldu.*
