# Rosetta — Ürün Planı

> **Tarih:** 2026-08-04 · **Durum:** ✅ **KARARLAR VERİLDİ — uygulanabilir** · **Öncül:** üçlü değerlendirme sentezi (GPT · Gemini · Claude)
> **Yerine geçtiği belge:** `07-rosetta-sadelestirme.md` (envanter + teşhis orada kalır; **karar bu belgededir**)
>
> ⚠ §6.1: Bu belge **yöntem** yazar. Sayılar **2026-08-04'te ölçüldü** — karar anında yeniden ölç.

---

## 0. Tek cümle

> **Rosetta, kullanıcıdan hiçbir şey doldurmasını istemeden playlist'lerini
> anlar, önerir ve kullanıcı yalnız *evet/hayır* der.**

İlke: **Sistem tahmin eder, kullanıcı düzeltir.**
Üç bağımsız değerlendirme aynı yere vardı — bu ilke tek playlist örneğine değil,
tüketici ürün emsallerine (Spotify/Netflix/Apple Photos hiçbiri "önce zevk profili
oluşturun" demez) ve HCI literatürüne (*mixed-initiative interaction*,
*human-in-the-loop*) dayanır. Kanıt tabanı §1.2'de.

---

## 1. Ölçümler (2026-08-04, canlı)

### 1.1 🔴 DÜZELTME — v1'in maliyeti "sıfır" DEĞİL

`07-rosetta-sadelestirme.md` v1'i *"sıfır manuel iş"* diye etiketlemişti. **Yanlıştı.**
Manuel iş sıfır, ama **gece yükü sıfır değil.** Üçlü değerlendirme §3.4 bunu yakaladı;
ölçtüm:

| Ölçüm | Sonuç |
|---|---|
| `get_playlist_recommendations` — **kimliksiz** (MCP/service_role) | 72–195 ms · **rows=0** |
| `get_playlist_recommendations` — **kimlikli** (`auth.uid()` taklit) | **6.391 ms · rows=20** ✅ |

⚠ **Kimliksiz ölçüm YANILTICI.** RPC'nin ilk satırı
`where p_user_id = auth.uid() or auth.role() = 'service_role'`; MCP oturumunda
`auth.role()` beklenen değeri dönmüyor → `guard` boşalıyor → tüm zincir 0 üretiyor
ve **hızlı görünüyor.** "195 ms" diye rapor etmek, 0173'ün 6 sn'lik kararını
gereksiz sanmaya götürürdü.

**Sonuç: 0173'ün kısıtı bugün de geçerli.** 112 playlist × 6,4 sn ≈ **12 dakika**.

### 1.2 DNA otomatik çıkıyor — ve kullanıcıyla örtüşüyor

`rosetta_playlist_dna` (dinleme %45 · bağlılık %35 · güncellik %20):

**late departure:** 1. **Friends** (115 dinleme, 76) · 2. Reflections (87) ·
3. **Late Night Thoughts** (65) · 6. **Bandito** · 7. **Sunrise**

Efendim elle *"Friends = o dönemin baş şarkısı"* demişti → sistem 1. sıraya koydu.
Efendim'in Milestone taslağındaki 5 şarkının **4'ü ilk 7'de**.

⚠ **Kanıtın sınırı (dürüstlük notu):** bu **tek playlist, 7 satır** ve kısmen
döngüsel — Efendim playlist'i kurarken zaten çok dinlediği şarkıları koymuş olabilir.
Tek başına "DNA hep doğru çıkar" demez. İlkeyi ayakta tutan şey bu örnek değil,
§0'daki emsal + teori tabanıdır. Bu örnek **destekleyici**, kurucu değil.

### 1.3 🔴 Kök neden — motor çalışıyor, kimseye ulaşmıyor

| | |
|---|---|
| Playlist | **112** |
| Öneri paketi üretilmiş | **3** (2026 · Temmuz · TrapSoul · Bilemiyorum Altan) |
| **Hiç açılmış playlist** | **4** |

0173 süzgeci: yalnız `last_viewed_at` son 30 gün. 108 liste hiç açılmamış → hiç paket
yok. Bugün 06:00'da koşmuş, 20'şer öneri üretmiş — **algoritma sağlam, erişim tıkalı.**

### 1.4 ⚠ Öneri KALİTESİ karışık — planın çözmesi gereken asıl iş

`late departure` için motorun gerçek çıktısı (kimlikli, bugün):

| Öneri | Skor | Değerlendirme |
|---|---|---|
| Demons — Jacob Lee | 83 | ✅ listede *I Belong to You* var |
| Friends — Chase Atlantic | 57 | ✅ (başka sürüm) |
| **Caliente — INNA** | 40 | ❌ **hikâyeye ait değil** |
| Way down We Go — KALEO | 32 | ✅ |
| **Dream of Me — Holding Absence** | 31 | ❌ metalcore |
| Afraid — The Neighbourhood | 30 | ✅ |

**3'te 1 sapma.**

### 1.4.1 🔴 Sapmanın gerçek sebebi — süzgeç ÇÖZEMEZ (2026-08-04 ölçüldü)

⚠ İlk açıklamam *"motor tür+çalma sayısına bakıyor, hikâyeye bakmıyor"* idi.
**Ölçüm bunu çürüttü.** 12 önerinin **tür örtüşmesi = %100**, sapanlar dâhil:

| Öneri | Türleri | Playlist ile örtüşme |
|---|---|---|
| Demons — Jacob Lee ✅ | pop · elektronik | **%100** |
| **Caliente — INNA** ❌ | pop · electropop | **%100** |
| **Dream of Me — Holding Absence** ❌ | rock · alternatif | **%100** |
| Afraid — The Neighbourhood ✅ | alternatif · rock · alternative rock | **%100** |
| **Hepsi Kafamda — Dilan Balkay** ❌ | elektronik · pop | **%100** |

INNA'nın türleri Chase Atlantic'inkiyle **birebir aynı.**

**Sonuç: bir tür-uzaklık süzgeci hiçbir şey elemez.** Sebep motorun zayıflığı değil,
**tür etiketinin bu ayrımı yapamaması** — "pop" hem *Sunrise*'ı hem *Caliente*'yi
kapsıyor. Audio Features de yok (Spotify Kasım 2024'te kapattı). Yani *"bu şarkı bu
hikâyeye ait mi"* sorusunun **veriden** cevaplanabileceği bir yol bugün YOK.

⛔ **Bu yüzden `p_limit` artırmak, skoru ayarlamak veya tür süzgeci eklemek
sapmayı çözmez.** Tek gerçek çözüm insan geri bildirimidir → v2.5 v2'den
AYRILAMAZ (§2.5).

### 1.5 Last.fm tek nokta arıza

Kütüphane dışı önerinin **tek** kaynağı. Ölçüldü: Spotify `/recommendations` 404 ·
`/related-artists` 403 · `/top-tracks` 403 · `/new-releases` 403. Tek açık kapı
`/search` (200). Last.fm düşerse v3 tamamen durur.

---

## 2. Sürümler

### v1 — Erişimi aç: KULLANICI TETİKLER 🔴 P0

**Sorun:** 108 playlist hiç öneri almıyor (§1.3).

✅ **KARAR (Efendim, 2026-08-04):** *"Arka plan — yani ben UI'dan tetiklerim.
Benim istediğim liste güncellenir, öneriler gelir."*

**Bu karar gece cron'unu GEREKSİZ kılıyor** — ve bu, planın ilk hâlinden daha iyi:

| | Eski tasarım | Kararlaştırılan |
|---|---|---|
| Tetikleyici | Gece cron, tahminî liste seçimi | **Kullanıcı, istediği an** |
| Kapsam sorusu | "20 mi 40 mı?" (tahmin) | **Sorun ortadan kalktı** — istenen liste üretilir |
| Boşa üretim | 20 listenin belki 15'i hiç açılmaz | **Sıfır** |
| Gece yükü | +2 dk | **0** |

**Akış:**
```
Kullanıcı → /playlists/[id]  →  paket var mı?
                                 ├─ VAR  → anında göster (0,081 ms)
                                 └─ YOK  → "Öneri getir" düğmesi
                                            ↓ (arka plan, ~6,4 sn)
                                           öneriler belirir + paket kalıcı yazılır
```

**Tasarım şartları:**
1. ⚠ **Sayfa ASLA bloklanmaz.** Üretim arka planda; kullanıcı "hazırlanıyor" görür.
2. ⚠ **Çift tetikleme koruması** — düğmeye iki kez basılırsa iki kez 6,4 sn'lik iş
   koşmamalı (aynı `user × playlist` için tek çalışan iş).
3. ⚠ **"Yenile" her zaman açık** — paketi olan listede de kullanıcı tazeleyebilmeli
   (Efendim: *"benim istediğim liste güncellenir"*).
4. Gece cron'u **olduğu gibi kalır** (son 30 gün süzgeci) — dokunulmaz, sadece artık
   tek yol değil. Silmek gereksiz risk.

**Kabul kriteri:** Paketi olmayan bir listede düğmeye basılınca ≤10 sn içinde öneri
görünüyor **ve** `playlist_reco_pkg`'de satır oluşuyor (kalıcı).
⚠ Doğrulama: UI'da öneri görünmesi yetmez — **DB satırını say**
([[cron-empty-skipped-kanit-degildir]]: "başarılı göründü" kanıt değildir).

### v2 + v2.5 — Öneri yüzeyi **ve** geri bildirim (TEK İŞ)

✅ **KARAR (Efendim, 2026-08-04):**
- *"Playlist sayfasına taşı, `/rosetta`'yı kapat — Rosetta gelişmiş bir **backend
  özelliği** olur."*
- *"Kabullen, geri bildirimle çöz."*

⚠ **v2 ve v2.5 AYRILAMAZ.** §1.4.1 gösterdi ki sapma veriyle çözülemez ve
kaçınılmaz. `✕` düğmesi olmadan öneri listesi yayına alınırsa, kullanıcıya
**düzeltemeyeceği bir hata listesi** gösterilmiş olur. İkisi birlikte çıkar.

**Yer: `/playlists/[id]`** — `/rosetta` DEĞİL. **Rosetta bir sayfa değil, playlist
sayfasının zekâsıdır.**

#### 2.0 `/rosetta` rotalarının akıbeti

| Rota | Karar |
|---|---|
| `/rosetta` (ızgara) | **Kapatılır** — playlist ızgarası zaten `/playlists`'te var |
| `/rosetta/[id]` (tezgâh) | **Kapatılır** — işlevi `/playlists/[id]`'ye taşınır |
| `/rosetta/gelismis` | **Kapatılır** — terk edilmiş etiketleme akışı |

⚠ **Kod SİLİNMEZ, rota kapatılır.** `src/lib/rosetta/*` ve 17 RPC **backend olarak
yaşamaya devam eder** — Efendim'in tarifi: *"gelişmiş bir backend özelliği".*
Silme geri alınamaz; rota kapatma geri alınabilir (project rules §7).
⚠ Beta kilidi (`canUseRosetta`) korunur — konum değişir, **erişim değişmez.**

```
late departure                                          50 şarkı

Bu listeyi taşıyanlar     Friends · Reflections · Late Night Thoughts

── ÖNERİLER ─────────────────────────────────────────────────────
♪ Demons — Jacob Lee              82 kez dinledin   [+ Ekle] [✕]
♪ Afraid — The Neighbourhood       75 kez dinledin   [+ Ekle] [✕]

── BU LİSTEDEN ÇIKABİLİR ────────────────────────────────────────
♪ Stan — Lofi Fruits Music                    [Çıkar] [Kalsın]
```

**Kullanıcının tek işi: `+ Ekle` / `✕` / `Çıkar` / `Kalsın`.** Yazı yazmak yok.

#### 2.1 ★ İsimlendirme sözleşmesi (naming contract) — BAĞLAYICI

Üçlü değerlendirmenin ürün riski: domain terimleri UI'a sızarsa zihinsel yük doğar.

| Domain (kod/DB) | UI'da görünecek |
|---|---|
| `constitution` | *(hiç görünmez)* |
| `annotation` / `tag` | *(hiç görünmez)* |
| `offender` | **"Bu listeden çıkabilir"** |
| `external_candidate` | **"Kütüphanende yok"** |
| `DNA` | **"Bu listeyi taşıyanlar"** |
| `gate` / `signature` / `anchor` | *(hiç görünmez)* |
| `never_suggest` | **"Bir daha önerme"** |
| Story · Scene · Milestone | *(v4'e kadar hiç görünmez)* |

⛔ Bu terimler **buton etiketi, başlık, tooltip veya kullanıcıya gösterilen hiçbir
metinde** geçemez. Component prop'u olarak da geçmemeli (sızma yolu budur).

### 2.5 — Negatif geri bildirim ne YAPAR? (v2'nin ayrılmaz parçası)

GPT'nin *"sistem öğreniyor mu?"* sorusu + Claude'un *"never_suggest kalıcı birikirse
havuz kısırlaşır"* riski **aynı deliğin iki ucu**. §1.4.1 gösterdi ki sapma
**veriden çözülemez** — bu katman ertelenirse kullanıcı aynı hatalı öneriyi
tekrar tekrar görür ve ürüne güveni biter.

**Karar — üç model arasından:**

| Model | Davranış | Seçim |
|---|---|---|
| (a) Statik kara liste | Yalnız o şarkıyı bir daha önerme | **v2.5 = BU** |
| (b) DNA'ya negatif besleme | Reddedilen şarkının türü/sanatçısı ağırlık kaybeder | v3.5 (ölçülmeden yapılmaz) |
| (c) Hiçbir şey | Yalnız UI'dan kaldır | ❌ reddedildi — "öğreniyor" vaadini boşa çıkarır |

**v2.5 kapsamı (a):**
- `❌` → `rosetta_never_suggest` (tablo hazır, 0 satır)
- ⚠ **Geri dönüş yolu ŞART:** "Reddettiklerin (N)" listesi + tek tıkla geri al.
  Kalıcı kara listenin geri alınamaması, kullanıcı verisini tek yönlü kaybetmektir.
- ⚠ **Kısırlaşma alarmı:** `never_suggest` sayısı öneri havuzunun %20'sini aşarsa
  ölç ve Efendim'e bildir — (b)'ye geçme sinyali budur.

⛔ **"Sistem öğreniyor" denmez** — v2.5'te öğrenmiyor, sadece unutmuyor. Vaat ile
davranış arasında boşluk bırakmak, üçlü değerlendirmenin açıkça uyardığı hata.

### v3 — Kütüphane dışı (Last.fm) — düşme senaryosu ŞARTI ile

⛔ **Düşme senaryosu tanımlanmadan devreye ALINMAZ** (§1.5).

Zorunlu davranış:
1. Last.fm erişilemez → bölüm **gizlenir**, hata gösterilmez (kullanıcı için normal hâl)
2. Kütüphane içi öneriler **etkilenmez** (ayrı yol)
3. Cooldown DB'ye yazılır (`rosetta/cooldown.ts` hazır), tur başında `is_blocked` kontrolü
4. Sonuçlar **DB'de saklanır** (`rosetta_external_candidate`) — Last.fm düşse bile
   son çekilen öneriler görünmeye devam eder

### v4 — Kimlik alanları (opsiyonel, ÖN KOŞUL DEĞİL)

Story · Scene · Milestone · Hafıza. Üç değerlendirme de hemfikir: **ön koşul olmamalı.**
Motor bunlarsız çalışıyor (v1-v3'ün hiçbiri bunlara bakmıyor).

- 🧠 **Hafıza işareti korunur** — bu bir *form* değil, bir *koruma*: işaretlenen şarkı
  "çıkabilir" listesine asla girmez. Tek tık, yazı yok.
- Story/Scene metin alanları: isteyen doldurur, boşsa hiçbir şey bozulmaz.
- ⚠ [[otorite-veriler-degil-anilar]] **korunur:** DNA'yı sistem *tahmin eder*, ama
  🧠 Hafıza'yı **yalnız kullanıcı** atar. Tahmin ≠ atama.

---

## 3. Sıra ve kapılar

| # | Sürüm | Ön koşul | Manuel iş | Gece yükü |
|---|---|---|---|---|
| 1 | **v1** kullanıcı-tetiklemeli üretim | — | sıfır | **0** (cron gerekmez) |
| 2 | **v2 + v2.5** yüzey **ve** geri bildirim (TEK İŞ) | v1 | sıfır | — |
| 3 | **v3** Last.fm | v2 + düşme senaryosu | sıfır | — |
| 4 | v4 kimlik (opsiyonel) | — (bağımsız) | isteğe bağlı | — |

**Kapılar:**
- v1 → v2: düğmeye basınca `playlist_reco_pkg`'de **satır oluştuğu** doğrulanır
  (UI'da görünmesi yetmez)
- v2 → v3: isimlendirme sözleşmesi (§2.1) `grep` ile doğrulanır **ve** Last.fm
  düşme senaryosu yazılı olmalı

⚠ **v2 içinde v2.5 atlanamaz** — §1.4.1 gereği `✕` düğmesi olmadan öneri
yayınlanmaz.

### 3.1 v1+v2 tek iş olarak — bittiğinde ne olur

Efendim'in tarifi (*"sen incele, öneride bulun; ben beğenmediğimi silerim"*)
karşılanmış olur:

1. `/playlists/late-departure`'a girersiniz
2. Paket yoksa **"Öneri getir"** dersiniz → ~6,4 sn arka planda → öneriler belirir
3. Beğendiğinize `+ Ekle` (Spotify'a yazılır) · beğenmediğinize `✕` (bir daha çıkmaz)
4. "Bu listeden çıkabilir" bölümünde `Çıkar` / `Kalsın`
5. İstediğiniz an **"Yenile"** ile taze öneri

**Sizden istenen tek şey: dört düğmeden birine basmak.** Yazı yok, form yok.

---

## 4. Bu planın reddettikleri

| Reddedilen | Gerekçe |
|---|---|
| 560 alanlık kimlik formu | Kullanıcıdan emek istiyordu; DNA zaten otomatik çıkıyor |
| Dört modül · beş sekme | Rosetta ayrı bir yer değil, playlist sayfasının zekâsı |
| Anayasanın ön koşul olması | Motor anayasasız çalışıyor (3 paket anayasasız üretildi) |
| `/rosetta`'nın ana yüzey olması | Kullanıcı `/playlists/[id]`'ye gidiyor |
| "Sistem öğreniyor" vaadi (v2.5'te) | v2.5 öğrenmiyor, unutmuyor — vaat davranışı aşmamalı |
| Süzgeci tamamen kaldırmak | 12 dk gece yükü; 0173'ün kısıtı hâlâ geçerli (§1.1) |

---

## 5. ✅ Kararlar (Efendim, 2026-08-04) — hepsi verildi

| # | Soru | Karar | Sonucu |
|---|---|---|---|
| 1 | Üretim ne zaman? | **Arka planda, kullanıcı UI'dan tetikler** | Gece cron'u gereksizleşti; boşa üretim sıfır |
| 2 | Gece kapsamı kaç liste? | **Sorun ortadan kalktı** (karar 1'in sonucu) | Mevcut cron dokunulmadan kalır |
| 3 | `/rosetta` ne olacak? | **Kapatılır** — Rosetta *gelişmiş backend özelliği* olur | 3 rota kapanır, kod+RPC yaşar |
| 4 | Sapan öneriler? | **Kabullen, geri bildirimle çöz** | v2 ve v2.5 tek iş olur |

**Karar 1'in beklenmedik kazancı:** "ben tetiklerim" demek, planın en belirsiz
sorusunu (*"20 mi 40 mı liste paketlensin?"*) tamamen ortadan kaldırdı. Tahminî
kapsam seçmek yerine, **istenen liste** üretiliyor. Bu, planın ilk hâlinden daha
basit **ve** daha ucuz.

---

## 6. Sıradaki tek adım

**v1'i uygula:** `/playlists/[id]` sayfasına "Öneri getir / Yenile" düğmesi +
arka plan üretimi. Motorlar hazır (`build_playlist_reco_pkg` var, 6,4 sn ölçüldü).
Yeni migration **gerekmez** — yalnız server action + UI.
