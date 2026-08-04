# Rosetta — Ürün Planı

> **Tarih:** 2026-08-04 · **Durum:** uygulanmaya hazır · **Öncül:** üçlü değerlendirme sentezi (GPT · Gemini · Claude)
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

**3'te 1 sapma.** Motor "tür + çalma sayısı"na bakıyor; *hikâyeye* bakmıyor.
Bu, v2.5'in (negatif geri bildirim) neden ertelenemez olduğunu gösteriyor.

### 1.5 Last.fm tek nokta arıza

Kütüphane dışı önerinin **tek** kaynağı. Ölçüldü: Spotify `/recommendations` 404 ·
`/related-artists` 403 · `/top-tracks` 403 · `/new-releases` 403. Tek açık kapı
`/search` (200). Last.fm düşerse v3 tamamen durur.

---

## 2. Sürümler

### v1 — Erişimi aç (paket kapsamı) 🔴 P0

**Sorun:** 108 playlist hiç öneri almıyor (§1.3).
**Kısıt:** 112 × 6,4 sn ≈ 12 dk gece yükü; dağılım dengesiz — tek kullanıcı yükün %99'u.

**Karar: iki yollu, süzgeci değiştirmeden.**

| Yol | Ne | Maliyet |
|---|---|---|
| **A. Gece** | `last_viewed_at` süzgeci **KALIR**, yanına *"en çok dinlenen 20 liste"* eklenir | ~20 × 6,4 sn ≈ **2 dk** |
| **B. Anında** | Kullanıcı paketi olmayan bir listeye girerse **o an** üret (tek liste, 6,4 sn), "hazırlanıyor" yerine | 1 istek |

⚠ B yolu 6,4 sn'lik bir bekleme demek — **arka planda** tetiklenmeli, sayfa
bloklanmamalı. Kullanıcı "hazırlanıyor" görür, ~7 sn sonra öneriler belirir.

**Kabul kriteri:** en çok dinlenen 20 listenin **hepsinde** paket var; bir listeye ilk
girişte 10 sn içinde öneri geliyor.
⚠ Doğrulama: `cron_runs` 'success' demesi **yetmez** — paket satırını say
([[cron-empty-skipped-kanit-degildir]]).

### v2 — Öneri yüzeyi (playlist sayfasında)

**Yer: `/playlists/[id]`** — `/rosetta` DEĞİL. Gerekçe: kullanıcı zaten oraya
gidiyor; ayrı sayfa öğrenmek zorunda kalmamalı. **Rosetta bir sayfa değil, playlist
sayfasının zekâsıdır.**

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

### v2.5 — Negatif geri bildirim ne YAPAR? (yeni, sentezden çıktı)

GPT'nin *"sistem öğreniyor mu?"* sorusu + Claude'un *"never_suggest kalıcı birikirse
havuz kısırlaşır"* riski **aynı deliğin iki ucu**. §1.4 gösterdi ki motor 3'te 1
sapıyor — yani bu katman ertelenirse kullanıcı aynı hatalı öneriyi tekrar tekrar görür.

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
| 1 | **v1** erişim | — | sıfır | +2 dk |
| 2 | **v2** yüzey | v1 | sıfır | — |
| 3 | **v2.5** geri bildirim | v2 | sıfır | — |
| 4 | **v3** Last.fm | v2.5 + düşme senaryosu | sıfır | — |
| 5 | v4 kimlik | — (bağımsız) | isteğe bağlı | — |

**Kapılar:**
- v1 → v2: paket sayısı ölçülür (`select count(*) from playlist_reco_pkg`), 20+ olmalı
- v2 → v2.5: isimlendirme sözleşmesi (§2.1) `grep` ile doğrulanır
- v2.5 → v3: Last.fm düşme senaryosu yazılı olmalı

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

## 5. Açık sorular (Efendim)

1. **v1-B (anında üretim)** — 6,4 sn arka planda mı, yoksa yalnız gece mi? (Öneri: arka plan)
2. **"En çok dinlenen 20"** eşiği doğru mu, yoksa 30-40 mı? (20 ≈ 2 dk)
3. `/rosetta` sayfası ne olacak — kalsın mı, `/playlists/[id]`'ye taşınıp kapansın mı?
4. §1.4'teki sapmalar (INNA · metalcore) v2.5'i beklesin mi, yoksa v2'de basit bir
   tür-uzaklık süzgeci mi eklensin?
