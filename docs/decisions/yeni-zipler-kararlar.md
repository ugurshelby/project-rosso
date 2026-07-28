# Claude Code Prompt — Faz Bazlı İlerleme & Bilgilendirme Paneli

> ⚠ **2026-07-28 (plan 07):** Rosso saf Spotify — YT Music + Apple Music +
> playlist taşıma kaldırıldı. Bu prompt'ta "playlist taşıma/üretimi" geçen
> yerler artık YALNIZ Spotify playlist OLUŞTURMA'dır. Faz panelinde YT/Apple
> bağlama adımı YOK (yalnız Spotify OAuth). Bu iş henüz UYGULANMADI.

Rosso'da kullanıcının veri olgunluğu **katman katman** artıyor. Her katman yeni
özellikler açıyor ama kullanıcı bunu göremiyor — "ZIP'i yükledim, şimdi ne
olacak?" sorusu cevapsız kalıyor.

Bir **faz sistemi** ve buna bağlı **bilgilendirme paneli** kur. Kullanıcı yeni
bir faza geçtiğinde, sayfanın üstünde açılan, kaydırılabilir, kapatma butonu olan,
çok sayfalı (carousel) bir panel çıksın; o fazla neyin açıldığını, nereden
erişileceğini ve bir sonraki fazda ne bekleyeceğini görsel olarak da özellikelrin görünümünü referans olarak içeren bir panel ile anlatsın.

---



## Fazlar


| Faz       | Koşul                                                                             | Panel derinliği                       |
| --------- | --------------------------------------------------------------------------------- | ------------------------------------- |
| **Faz 0** | Kayıt tamamlandı + profil dolduruldu                                              | (hoş geldin + yol haritası)           |
| **Faz 1** | Spotify hesabı OAuth ile bağlandı                                                 | neler yapabilir/görebilirsin          |
| **Faz 2** | Extended Streaming History ZIP'i yüklendi **ve işlendi**                          | yeni gelen özellikler ve kullanımları |
| **Faz 3** | Account Data ZIP'i **ve** Technical Log ZIP'i, ikisi birlikte yüklendi ve işlendi | yeni gelen özellikler ve kullanımları |




### Faz 3 kuralı — kesin

Faz 3 özellik seti **yalnızca iki ekstra ZIP birlikte** hazır olduğunda açılır.
Tek ZIP hazır olduğunda faz ilerlemez; bunun yerine "yarı yol" durumu gösterilir
(aşağıdaki `partial` durumu).

### Fazlar sıralı ama zorunlu sıralı değil

Kullanıcı Faz 1'i atlayıp doğrudan ZIP yükleyebilir. Bu yüzden faz **hesaplanan
bir değerdir**, kaydedilen bir adım sayacı değil: her fazın koşulu bağımsız
değerlendirilir, kullanıcının fazı "koşulu sağlanan en yüksek faz"dır. Atlanan
fazların panelleri gösterilmez, ancak atlanan fazın açtığı özellikler
(ör. canlı Spotify bağlantısı) hâlâ eksik olarak işaretlenir.

---



## Önce keşif (kod yazmadan önce yap)

1. Auth/profil tamamlanma koşulunu bul (`profiles` / `users` tablosu, hangi
  alanlar "profil dolduruldu" sayılıyor).
2. Spotify OAuth token'ının nerede saklandığını ve geçerlilik/yenileme
  kontrolünün nasıl yapıldığını bul.
3. `export_jobs` tablosunu ve `export_type` değerlerini oku: üç ZIP tipi hangi
  string'lerle ayrışıyor, hangi durum alanı işleme bitişini gösteriyor
   (`status`, `matched_events`, `skipped_events`, tamamlanma zamanı).
4. Faz 3 verisini tutan tabloları doğrula: `liked_songs_events`,
  `playlist_track_events`, `car_sessions`, `user_export_signals`
   (`signal_source` değerleri dahil).
5. Mevcut route listesini çıkar: `/gecmis`, `/recap`, `/taste`, `/mood`,
  `/playlists`, journey ekranları ve varsa diğerleri. **Panelde yalnızca
   gerçekten var olan route'lara link verilecek.**
6. Mevcut tasarım sistemini oku: renk token'ları (Ferrari kırmızısı `#9B1B1B`),
  EB Garamond tipografisi, buton/modal primitive'leri, varsa modal/dialog
   bileşeni. **Yeni renk, yeni font, yeni gölge dili icat etme.**
7. Mevcut kullanıcıya hitap tonunu (sen/siz, cümle uzunluğu, emoji politikası)
  var olan arayüz metinlerinden çıkar ve panel metinlerinde aynısını kullan.

Keşif sonucunu kısa bir özet olarak yaz, varsayımların nerede tutmadığını
belirt, sonra uygulamaya geç.

---



## 1. Faz hesaplama katmanı

Fazı ZIP'in *varlığına* değil, **verinin kullanılabilirliğine** bağla.
Technical Log'un içeriği kullanıcıdan kullanıcıya değişir (~160 dosyanın
hangileri geldiği garanti değil), dolayısıyla "ZIP yüklendi" ≠ "kart dolu".

Tek bir sunucu tarafı fonksiyon/view üret — tüm arayüz bunu tüketsin:

```ts
type PhaseState = {
  phase: 0 | 1 | 2 | 3;
  // her fazın ham koşulu
  hasProfile: boolean;
  hasSpotifyAuth: boolean;
  hasStreamingHistory: boolean;      // yüklendi VE işlendi
  hasAccountData: boolean;
  hasTechnicalLog: boolean;
  // ara durumlar
  processing: Array<'streaming_history' | 'account_data' | 'technical_log'>;
  failed: Array<'streaming_history' | 'account_data' | 'technical_log'>;
  partialPhase3: boolean;            // iki ZIP'ten yalnız biri hazır
  // yetenek bayrakları (kart bazlı kilit için)
  capabilities: {
    likedSet: boolean;               // tarihsiz beğeni kümesi
    likedTimeline: boolean;          // zaman damgalı beğeni/çıkarma
    unliked: boolean;
    playlistState: boolean;
    playlistTimeline: boolean;
    car: boolean;
    signals: string[];               // ör. ['wrapped_2025','inferences',...]
  };
  dataHorizonStart: string | null;   // Technical Log'un geriye gittiği en eski tarih
  enrichmentMaturity: {              // Faz 2 "olgunlaşıyor" göstergesi
    coverPct: number; genrePct: number;
  };
};
```

Kurallar:

- `phase`, koşulu sağlanan en yüksek faz.
- ZIP "işlendi" sayılmadan faz ilerlemez. Yüklendi ama worker devam ediyorsa
`processing` dizisine girer.
- Bu değeri her istekte yeniden hesaplamak pahalıysa cache'le, ama worker bir
import'u bitirdiğinde invalidate et.

---



## 2. Panel bileşeni



### Yerleşim ve davranış

- Desktop: viewport üstüne yakın konumlanan, ortalanmış panel; arkada koyu
overlay. Maks. genişlik ~560px, maks. yükseklik viewport'un ~%80'i; içerik
taşarsa **panel gövdesi kendi içinde kaydırılır**, sayfa değil.
- Mobil: alttan yükselen sheet, sürükleyerek kapatma desteği.
- Kapatma yolları: sağ üstteki kapatma butonu, overlay'e tıklama, `Esc`.
- Alt aksiyon çubuğu sabit (kaydırmada kaybolmaz): sol tarafta "Sonra hatırlat",
sağ tarafta "İleri" → son sayfada "Hazırım".
- Çok sayfalı fazlarda üstte ilerleme noktaları; klavye ile sol/sağ ok gezinme.
- Panel açıkken arkadaki sayfa kaydırması kilitlenir. Focus trap, `role="dialog"`,
`aria-modal="true"`, panele girişte başlığa odak, kapanışta tetikleyiciye dönüş.
- `prefers-reduced-motion` açıksa geçiş animasyonlarını kapat.



### Tetikleme

- Panel, faz geçişi tespit edildikten sonra kullanıcının **bir sonraki sayfa
girişinde** açılır — kullanıcı bir işlemin ortasındayken üstüne bindirilmez.
- Aynı faz için panel bir kez gösterilir. Kalıcılık:

```
user_phase_announcements (
  user_id, phase, content_version, first_seen_at, dismissed_at,
  snoozed_until, completed_at
)
```

- `content_version` artırıldığında o faz paneli yeniden gösterilebilir (ileride
o faza yeni özellik eklendiğinde "yenilikler" olarak kullanılır).
- "Sonra hatırlat" → `snoozed_until` (24 saat) yaz, panel kapan.
- Panel her zaman elle yeniden açılabilir olmalı: header'da veya ayarlarda
**"Faz durumu"** girişi; bu giriş faz ilerlemesini de gösterir (ör. `2/3`).

---



## 3. Panel içeriği (faz faz)

İçerik metinlerini koddan ayır: tek bir `src/content/phases.ts` dosyasında,
tiplenmiş yapı olarak tut. Sayfa şablonu her fazda aynı: **başlık → bir cümle
"şimdi ne değişti" → açılan özellik kartları (ad + tek satır açıklama + route
linki) → sonraki faz için tek satır teaser.**

### Faz 0 — Hoş geldin (1 sayfa)

- Rosso'nun ne olduğu, tek cümle.
- Yol haritası: 4 fazın görsel adımı, kullanıcının 1. adımda olduğu işaretli.
- Tek net aksiyon: "Spotify hesabını bağla".
- Bu fazda veri yok; boş ekranları "kilitli" değil, **"henüz veri yok +
nasıl gelir"** diliyle anlat.



### Faz 1 — Spotify bağlandı (2 sayfa)

- **Sayfa 1 — Şimdi canlı:** canlı API'den gelenler (top sanatçı/şarkı dönemsel
listeleri, son dinlemeler, takip edilen sanatçılar, playlist okuma, playlist
üretimi/taşıma, kapak görselleri). Keşifte doğruladığın gerçek kapsamı yaz.
- **Sayfa 2 — Sınırı bilmek:** canlı API yalnızca son dönemi görür; 8 yıllık
geçmiş yalnız ZIP'ten gelir. Buradan Spotify'dan veri talebi akışına
yönlendir + "streaming history genelde en erken gelen ZIP'tir" notu.



### Faz 2 — Dinleme geçmişi işlendi (3–4 sayfa)

- **Sayfa 1 — Ölçek:** işlenen olay sayısı, kapsanan tarih aralığı, kullanıcıya
özel gerçek sayılar (worker karnesinden). Bu sayfa kutlama sayfasıdır.
- **Sayfa 2 — Açılan yüzeyler:** Dashboard, `/gecmis`, `/recap`, `/taste`,
`/mood`, journey — her biri tek satır + link.
- **Sayfa 3 — Olgunlaşıyor:** kapak ve genre zenginleştirmesi cron ile arka
planda doluyor; ilerleme yüzdesi (`enrichmentMaturity`) gösterilsin. "Bugün
gördüğün ekran yarın daha dolu olacak" mesajı.
- **Sayfa 4 — Sıradaki:** Faz 3'ün iki ZIP'i; talep sonrası tipik gecikme 4–5
gün; **ikisi birlikte gerektiği** açıkça yazılsın.



### Faz 3 — İki ekstra ZIP hazır (4–5 sayfa)

- **Sayfa 1 — Kutlama + kapsam:** iki ZIP'ten çıkan olay sayıları, varsa veri
ufku tarihi.
- **Sayfa 2 — Ayna:** Spotify'ın kullanıcı hakkındaki çıkarımları ve Wrapped
özetiyle Rosso'nun profilinin karşılaştırılması.
- **Sayfa 3 — Beğeni yolculuğu:** beğenip hiç dinlemedikleri, sessiz favoriler,
vazgeçtikleri (beğeniden çıkarılanlar), beğeni–ilk dinleme gecikmesi.
- **Sayfa 4 — Kürasyon ve bağlam:** playlist ekleme anları, hiç çalınmamış
"hayalet" şarkılar, araba dinlemesi bağlamı, Spotify'ın verdiği daylist
etiketleri.
- **Sayfa 5 — Dürüstlük notu:** Technical Log geriye dönük sınırlıdır; ufuk
öncesi için "veri yok" ≠ "olay yok". Kısa ve net.

**Kural:** Bu sayfalarda yalnızca **kodda var olan** özelliklere link ver.
Henüz yazılmamış olanlar panelde ya hiç görünmesin ya da tıklanamaz "yakında"
etiketiyle görünsün — asla ölü linke gitmesin.

---



## 4. Ara durumlar — panelin ötesinde gerekenler

Bunlar modal değil, sayfa içi kalıcı göstergelerdir:


| Durum                                  | Gösterim                                                                                                                     |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `processing` (worker sürüyor)          | İlgili sayfada ince bant: "Dinleme geçmişin işleniyor — X/Y dosya". Modal açma.                                              |
| `partialPhase3` (1/2 ZIP hazır)        | Bant: "Account Data hazır, Technical Log bekleniyor (1/2). Yeni özellikler ikisi birlikte açılır." Faz 3 paneli **açılmaz**. |
| `failed`                               | Hata bandı + tek net kurtarma aksiyonu (yeniden yükle) + hangi dosyanın hangi aşamada düştüğü.                               |
| Bir faz atlanmış                       | O fazın açtığı özelliklerin bulunduğu yerde "eksik" kartı, panele değil ilgili akışa yönlendirir.                            |
| Yetenek bayrağı yok (ör. `car: false`) | O kart hiç render edilmez; boş kart gösterilmez.                                                                             |


Kilit metinleri "kilitli" demez. Şablon:
**"Bu kart  gerektiriyor — <hangi ZIP/adım> hazır olduğunda açılır."**

---



## 5. Teslim edilecekler

1. Faz hesaplama katmanı (sunucu tarafı, tek kaynak) + tipler.
2. `user_phase_announcements` migration'ı.
3. Panel bileşeni: overlay, çok sayfalı gövde, sabit aksiyon çubuğu, mobil sheet
  varyantı, erişilebilirlik gereksinimleri karşılanmış.
4. `src/content/phases.ts` — tüm metinler, tiplenmiş, `content_version` ile.
5. Tetikleme kancası (faz geçişi tespiti + sonraki sayfa girişinde açma +
  snooze/dismiss).
6. "Faz durumu" girişi (header veya ayarlar) — paneli elle açar, ilerlemeyi
  gösterir.
7. Ara durum bantları bileşeni.
8. Kısa geliştirici notu: yeni bir faz özelliği eklendiğinde nereye dokunulacağı
  ve `content_version` nasıl artırılacağı.

---



## 6. Kabul kriterleri

- [ ] Faz sıfırdan üçe kadar her durumda doğru hesaplanıyor; ZIP yüklendi ama
  ```
  işlenmedi durumunda faz ilerlemiyor.
  ```
- [ ] Tek ekstra ZIP ile Faz 3 paneli açılmıyor; `partial` bandı görünüyor.
- [ ] Panel aynı faz + aynı `content_version` için ikinci kez otomatik açılmıyor;
  ```
  `content_version` artırılınca yeniden açılıyor.
  ```
- [ ] Panel içeriği taştığında sayfa değil panel gövdesi kaydırılıyor.
- [ ] `Esc`, overlay tıklaması ve kapatma butonu kapatıyor; focus trap çalışıyor;
  ```
  kapanışta odak geri dönüyor.
  ```
- [ ] Mobilde alttan sheet olarak açılıyor, sürükleyerek kapanıyor.
- [ ] Panelde var olmayan hiçbir route'a link yok.
- [ ] Yeni renk/font token'ı eklenmemiş; mevcut tasarım sistemi kullanılmış.
- [ ] Yetenek bayrağı olmayan kart hiç render edilmiyor.

---



## 7. Kapsam dışı

Faz 3 özelliklerinin (Ayna, Beğeni Yolculuğu, kürasyon, araba bağlamı)
**kendisi** bu işin kapsamında değil. Bu iş yalnızca faz sistemi, panel ve
kilit/bekleme göstergelerini kurar. Panel, henüz var olmayan özellikleri
"yakında" olarak gösterebilir.

---



## 8. Başlamadan sor

Aşağıdakilerden emin değilsen kod yazmadan önce sor:

1. `export_jobs` içinde işleme tamamlanmasını gösteren alanın kesin adı ve
  değerleri.
2. "Profil dolduruldu" için hangi alanların zorunlu sayıldığı.
3. Header'da mı ayarlarda mı "Faz durumu" girişi isteniyor.
4. Panel metinlerinde hitap: "sen" mi "siz" mi (mevcut arayüzden çıkarabiliyorsan
  sorma, ona uy).

---



# ═══════════════════════════════════════════════════════════════════



# EK: Efendim'in Yeni ZIP Özellik Fikirleri — Karar Dökümü



# ═══════════════════════════════════════════════════════════════════

> **Bu bölüm Efendim'in serbest not olarak yazdığı 11 fikri/soruyu düzene sokar.**
> Jarvis, her maddeyi **canlı DB'den ölçerek** (§1.5 — tahminle değil) doğruladı;
> tarih 2026-07-27, Efendim'in gerçek kullanıcı verisi üzerinden.
>
> İki gruba ayrıldı:
> **① KESİN KARARLAR** — Efendim net söyledi + veri destekliyor → uygulanacak.
> **② KARAR BEKLEYEN (örnekli)** — Efendim "örnek görmeden karar veremem" dedi;
> Jarvis örneği getirdi, artık Efendim işaretleyebilir.
>
> ⚠ **Bu özelliklerin kendisi §7 "Kapsam dışı"dır** — bu döküman faz/panel işini
> tarif eder, aşağıdaki özellikler AYRI bir plana (`docs/plans/`) girecek. Burada
> yalnızca *karar* alınıyor, uygulama değil.

---



## A. ① KESİN KARARLAR (Efendim onayladı + veri doğruladı)



### A1. Playlist detay: oluşturma tarihi + şarkı bazlı eklenme tarihi + sıralama

**Karar:** Her playlist detay sayfasına **oluşturma tarihi** eklenir. Her şarkının
yanına **playlist'e eklenme tarihi** yazılır. Kullanıcı "Sırala" seçicisiyle
**eklenme tarihine göre** sıralayabilir.

**Veri doğrulandı ✓ — mümkün:**

- `playlists.created_at` kolonu **var** (Spotify sync'ten geliyor).
- `playlist_track_events.added_at`: **7.614 olayın 7.614'ü de zaman damgalı**
(%100), 128 farklı playlist'e yayılı, en eski 2020-10-29 → en yeni 2026-06-26.
- Yani hem playlist oluşturma tarihi hem şarkı-başına eklenme tarihi **elimizde**.

**Not:** `added_at` yalnız iki ekstra ZIP (Account + Technical Log) işlendiğinde
dolu olur → bu özellik **Faz 3 kilidine** bağlanmalı (kilit metni §4 şablonuyla).

---



### A2. "Beğenilen Şarkılar" otomatik playlist'i (Spotify'daki gibi, ~3.000 şarkı)

**Karar:** Playlist sayfasında, kullanıcının **beğenilen şarkıları** Spotify'daki
düzenle birebir otomatik bir liste olarak durur. Büyük liste olduğu için
**sanallaştırma (virtualization) + iyi sıralama** şart — 3.000 satır akıcı
kaydırılabilmeli.

**Veri doğrulandı ✓:** `liked_songs_events`'te **2.995 'liked'** olayı var, hepsi
zaman damgalı (2019-06-27 → 2026-07-19). Yani "Spotify'daki gibi tarih sıralı"
liste kurulabilir.

**Teknik kural (§1.65 riski):** 3.000 satır tek istekte çekilirse REST ~1000'de
kırpar → **sayfalama (pagination) veya DB-taraflı sıralı RPC** zorunlu, `.limit()`

- client sort YASAK. Frontend'de `react-window`/`@tanstack/virtual` tarzı
sanallaştırma.

---



### A3. Beğeniyi taste/beğenme skoruna dahil et

**Karar:** Bir şarkının beğenilmiş olması, o şarkının **beğenme/taste skoruna**
pozitif bir sinyal olarak eklenir.

**Veri doğrulandı ✓:** Beğeni kümesi (2.995) + zaman damgası mevcut; skora
"beğenildi mi + ne zaman beğenildi" girdisi katılabilir. (Detay ağırlıklandırma
uygulama planında.)

---



### A4. "Gözden Kaçırdıkların" — beğenmediği ama çok dinlediği şarkılar

**Karar:** Playlist sayfasında **"Gözden Kaçırdıkların"** bölümü: kullanıcının
sık dinlediği ama **beğenilenlerinde OLMAYAN** şarkılar. Her satırda **beğen
butonu** olur (istediğini oracıktan beğenir).

**Veri doğrulandı ✓ — güçlü:** Efendim'in kullanıcısında **1.271 şarkı**
beğenilmemiş olmasına rağmen **20+ kez** (≥30sn) dinlenmiş. Bu, dolu ve anlamlı
bir liste — özellik boş çıkmaz.

---



### A5. Beğen / beğeniden kaldır — işlevsel butonlar

**Karar:** A4 (ve genel liste) içinde **beğenme** ve **beğeniden kaldırma**
gerçekten çalışır (Spotify'a yazan). İki yönlü.

**Not (§1.6 rate-limit):** Bu, Spotify Web API'ye **yazma** demek. Tekil uç +
250ms geçit kuralı geçerli; toplu beğen/kaldır yaparsa sıraya alınmalı. Yazma
başarısız olursa kullanıcıya net hata (§4 "failed" deseni gibi).

---



### A6. Araba seansı → Recap & Journey'de tek satır

**Karar:** Araba seansı **ayrı bir mood/ekran DEĞİL**; Recap ve Journey'de
"Bu yıl/ay arabada **şu kadar** dinledin" tek satırlık bir istatistik olarak yeter.

**Veri doğrulandı ✓:** `car_sessions` = **114 seans, ~18,4 saat**, 2026-03-29 →
2026-06-24. Yani "bu yıl X saat arabada" cümlesi gerçek sayıyla kurulabilir.
(Not: veri ufku kısa — yalnız ~3 ay; "bu ay" kırılımı daha dolu, "bu yıl" sınırlı.)

---



### A7. YourLibrary — albüm & sanatçı sinyali ATLANIYOR (Efendim haklı, düzeltilecek)

**Karar:** `YourLibrary.json` parser'ı bugün **yalnız** `tracks` **(beğenilen şarkı)**
alanını okuyor; `albums` ve `artists` alanlarını **atlıyor**. Efendim'in tespiti
doğru: **albüm kaydetmek şarkı beğenmekten daha güçlü bir niyet sinyalidir.**
Bu iki alan da yakalanacak (kaydedilen albümler + takip edilen sanatçılar).

**Kod doğrulandı ✓:** [account_data_parser.py:54](worker/app/parser/account_data_parser.py#L54)
→ `items = data.get("tracks", [])` — yalnız tracks. `albums`/`artists` JSON'da
gelse bile işlenmiyor.

**Not:** Bu, worker parser + yeni tablo/kolon işi (data-migration). Yeni ZIP
tekrar işlendiğinde dolar; eski import'lar için geçmişe dönük değil (yeni yükleme
gerektirir). Uygulama planında ayrı madde.

---



## B. ② KARAR BEKLEYEN — Örnekler getirildi, Efendim işaretlesin

> Aşağıdaki her madde için Efendim "kesin görmeden karar veremem" dedi. Jarvis
> canlı örneği çekti; artık her birinde **[ ] EVET / [ ] HAYIR / [ ] Şöyle olsun**
> işaretlenebilir.



### B1. Playlist detay: "Bu playlist'ten X kez çaldın" — ⛔ VERİ YOK (yapılamaz)

**Efendim'in isteği:** Her playlist'te "kaç kere bu playlist'ten çalma yaptın"
(playlist'i açıp Çal'a basma sayısı; 1 basış = 1, çalınan 30 şarkı = 30 değil).

**Jarvis'in ölçümü — ⛔ bu elimizdeki veriyle ÜRETİLEMEZ:**
`play_events` tablosunda "hangi playlist'ten / hangi bağlamdan çalındı" bilgisi
**YOK**. Kolonlar yalnız: `played_at, track_id, platform, source, ms_played, reason_start, reason_end, shuffle, skipped, offline, incognito_mode`. Spotify
Extended Streaming History **çalma bağlamını (context: playlist/albüm/radyo)
vermiyor.** `reason_start` değerleri var (`clickrow, playbtn, trackdone, fwdbtn, backbtn, appload, remote…`) ama bunların hiçbiri *hangi playlist* olduğunu
söylemiyor.

**Bu yüzden bunu size soruyorum, çünkü teknik olarak mümkün değil.** Seçenekler:

- **[X] Vazgeç** — bu metrik elimizdeki hiçbir veriyle üretilemez (dürüst yol).
- **[ ] Yaklaşık** — "playlist'teki şarkıların toplam dinlenme sayısı" gösterilir
(ama bu sizin istediğiniz "kaç kez Çal'a bastın" DEĞİL; şarkı bazlı toplam).
- **[ ] Canlı API dene** — Spotify "recently played" ucu `context` verebilir ama
yalnız son ~50 çalmayı; geçmiş 8 yıl için işe yaramaz. Zayıf.

> **Öneri (Jarvis):** Vazgeç veya adını dürüstçe değiştir. "Kaç kez Çal'a bastın"
> sinyali Spotify export'unda hiç yok; zorlamak §1.5'e aykırı (olmayan veriyi
> varmış gibi göstermek).

---



### B2. Playlist büyüme grafiği (zamana bağlı şarkı artışı) — ✅ mümkün, onay yeter

**Efendim'in isteği:** Playlist detayında, playlist'in zamanla nasıl büyüdüğünü
gösteren **minimal & estetik** bir grafik (sütun bar gibi ama daha yaratıcı).

**Jarvis'in ölçümü — ✅ mümkün:** `playlist_track_events.added_at` %100 dolu →
her playlist için "hangi ay kaç şarkı eklendi" kümülatif eğrisi çizilebilir. Veri
2020 → 2026 arası yayılı, grafik anlamlı çıkar.

**Karar bekleyen tek şey — grafiğin biçimi (B1 gibi veri sorunu YOK):**

- [x] Kümülatif alan grafiği (toplam şarkı sayısı zamanla artan çizgi/alan)
- [ ] Aylık ekleme sütunları (o ay kaç şarkı eklendi)
- [ ] İkisi bir arada (arkada kümülatif alan, önde aylık barlar)

> Bu bir **tasarım** kararı, veri kararı değil — istersen "sen en estetiğini seç"
> diyebilirsin, dashboard-design.md'ye uyarım.

---



### B3. Shuffle (karıştırma) davranışı — örnek eklendi

**Efendim:** "Shuffle sırasının kalitesi ve içeriği önemli, örnek görmeden karar
veremem."

**Jarvis'in ölçümü:** `play_events.shuffle` **boolean** bir bayrak — "bu çalma
karıştırmadayken mi oldu" (evet/hayır). Efendim'in kullanıcısında: **124.371
olayın shuffle bilgisi dolu**, bunların yalnız **5.271'i (%4,2) shuffle=true.**
Yani bu kullanıcı neredeyse hep **sıralı/kasıtlı** dinliyor, nadiren karıştırıyor.

⚠ **Önemli sınır:** `shuffle` sadece "açık/kapalı" der — **hangi sırayla çaldığını,
"karıştırma kalitesini" VERMEZ.** Yani "shuffle sırası ne kadar iyi/çeşitli"
diye bir analiz **elimizdeki veriyle yapılamaz**; yalnızca "ne kadar sık
karıştırma modunda dinliyorsun" (%) üretilebilir.

**Karar:**

- [x] Basit metrik: "Dinlemenin %X'i karıştırmada" (Recap/Taste'e küçük bir kart). bunu veri gibi değil de recap journey taste gibi yerlerde kimlik müzik zevkinde bir metrik olarak kullan, sıralı bilinçli çalma ile shuffle akışa bırakma gibi, bu eşleşme ve öneri motorlarına da bir metrik olur hem. 
- [ ] Vazgeç (bu kullanıcıda %4 — zayıf sinyal, çoğu kişide de düşük olabilir).
- [ ] "Karıştırma kalitesi" fikrinden vazgeç (veri yok), sadece açık/kapalı oranı.

---



### B4. HomeSectionResponse — davranışsal seçim analizi — ⚠ kısmen, örnek net

**Efendim'in tahmini:** "Ana sayfada karşıma ne çıktığı + hangilerini seçip
seçmediğim üzerinden davranışsal analiz."

**Jarvis'in ölçümü — ⚠ tahminin yarısı doğru:** Veri **ana sayfada gösterilen
bölüm başlıklarının bir LİSTESİ** ve toplam gösterim sayısı (`count: 14.713`).
Örnek başlıklar:
`"Made for you", "Fresh new music", "Sad songs", "Today's biggest hits", "On Repeat", "destinations::…::Main character energy ✨", "collector::…::100% Turkish rap", "Soundtrack your Monday morning"…` (~250 farklı
başlık — bir kısmı okunabilir ad, bir kısmı ham `spotify:section:…` kodu).

⛔ **"Hangilerini SEÇTİM/seçmedim" bilgisi YOK** — sadece "sana bunlar gösterildi"
var, tıklayıp tıklamadığın değil. Yani "seçim üzerinden davranış analizi"
**yapılamaz**; yalnız "Spotify sana en çok şu tür rafları gösteriyor" (maruz kalma)
üretilebilir.

**Karar:**

- [ ] "Spotify seni böyle rafladı" — en sık gösterilen kategoriler bulutu (ilginç
  ama seçim değil, maruz kalma).
- [x] Vazgeç (ham `spotify:section:` kodları gürültülü, temizlik gerekir).
- [ ] Yalnız okunabilir/anlamlı başlıkları (Ör. "Sad songs", "Turkish rap")
  süz, "Spotify'ın sana biçtiği etiketler" olarak Ayna kartına koy.

---



### B5. Inferences — Spotify'ın senin hakkındaki tahminleri — ✅ örnek net, güçlü

**Jarvis'in ölçümü — içerik net ve güçlü:** Spotify'ın kullanıcı hakkındaki
çıkarımları. Toplam 233 çıkarım, bunların 18'i **müzik ilgi etiketi**:
`Pop, Trap, Emo, Soundtrack, Eras Oldies, Rock, Indie, Soul, R&B, Hip-hop, Metal, Blues, Punk, Folk, Jazz, Classical, EDM` (hepsi "Interest | Music | …(1P)"
formatında; reklam hedefleme için üretilmiş).

**Neden güçlü:** Bu tam olarak §felsefe'deki **"Ayna"** kartı: *"Spotify seni
şöyle etiketliyor (reklam için) — Rosso ise senin gerçek taste DNA'nı şöyle
görüyor."* Karşıtlık üretmeye çok uygun.

**Karar: tüm bilgileri görmek istiyorum burda  233 çıkarımı da görmem lazım**

- [ ] EVET — Ayna kartı: Spotify'ın reklam etiketleri vs. Rosso taste DNA.
- [ ] Yalnız müzik etiketlerini kullan (233 genel çıkarımın 215'i demografik/
  reklam — onları gösterme, gizlilik/his açısından ürkütücü olabilir).
- [ ] HAYIR — çok "reklam" kokuyor, kullanma.

---



### B6. Wrapped2025 — Spotify yıllık özeti — ✅ örnek net, zengin

**Jarvis'in ölçümü:** Spotify'ın kendi Wrapped'ı, **çok zengin** sayılar taşıyor:

- `yearlyMetrics.totalMsListened`: 1.469.428.184 ms (~**24.490 dakika / 408 saat**)
- `listeningAge`: 41 (Spotify'ın "dinleme yaşın" oyunu), decadePhase "early"
- Duygu yüzdeleri: **%32,7 party, %25,8 love, %18 sad, %11 angry**
- `numArtistsDiscovered`: 114, `totalNumListeningDays`: 301, streak: 122 gün
- `clubs.userClub`: "SOFT_HEARTS_CLUB", `role`: "CURATOR"
- topArtists/topTracks: sadece URI listeleri (isim yok, çözmek için katalog gerek)
- `absoluteChaosRankingScore`, `multilinguistRankingScore` gibi oyunsal skorlar

**Neden değerli:** Rosso'nun kendi Recap'iyle **yan yana** koyunca güçlü ayna:
"Spotify sana 'party dinleyicisi' dedi, Rosso senin gerçek eğrini şöyle görüyor."

**Karar: hayır bunu tamamen bizim recap modülümüzü geliştirmek ve iyileştirmek için kullanmalıyız, spotiy kişinin recapini nasıl yapıyor mantığını anlamamız ve bizim modülümüzün hangi kısımları geliştirilebilir onu bulmak lazım.** 

- [ ] EVET — Wrapped'ı Rosso Recap ile karşılaştıran "Ayna" kartı (B5 ile aynı ekran).
- [ ] Yalnız birkaç çarpıcı sayı (dinleme yaşı, party%, keşfedilen sanatçı) — hafif.
- [ ] HAYIR.

---



### B7. SoundCapsule — Spotify aylık kapsül — ✅ örnek net

**Jarvis'in ölçümü:** Spotify'ın **haftalık/aylık** kapsülleri — her tarih için
o dönemin top şarkı/sanatçıları (isimli!) + saniye bazlı dinleme. Örnek
(2026-06-22 haftası): top sanatçı **Motive** (99 çalma), **TumaniYO** (55),
**Yung Ouzo** (46); top şarkı "ŞEHRİME BOMBALAR" (35). 5 haftalık kapsül var.

**Not:** İçerik `play_events`'imizle **büyük ölçüde örtüşüyor** (biz zaten dönemsel
top üretiyoruz). Yani ayrı bir değer katması sınırlı — Wrapped kadar "yeni" değil.

**Karar:**

- [ ] EVET — ama nerede? (kendi top'umuz zaten var, çakışır)
- [ ] HAYIR — bizim dönemsel top'umuz zaten aynı işi yapıyor, atla.
- [x] Yalnız "Spotify senin haftanı böyle özetledi" doğrulama/eğlence olarak.

---



### B8. DaylistGenerated — Spotify daylist etiketleri — ✅ örnek net, eğlenceli

**Jarvis'in ölçümü:** Spotify'ın gün-saatine göre ürettiği daylist başlıklarının
kelime frekansı. Örnek en sık kelimeler: **morning (40), metal (18), monday (17),
afternoon (17), tuesday (16), evening (16), alternative (14), friday (11)**…
Ayrıca zaman dağılımı: sabah 31, öğleden sonra 17, akşam 16. Toplam 84 daylist.

**Neden eğlenceli:** "Spotify seni en çok **'metal monday morning'** olarak
görüyor" gibi kişilik-yansıtan bir kelime bulutu/etiket üretilebilir. Hafif, tatlı.

**Karar: bence bunu kendi playlist önerilerimizde isim olarak kullanabilir, kimlik kartı taste gibi yerlerdeki metin ve çıkarımlarımızla bunları kıyaslayabilir kendimizi geliştiririz.**

- [ ] EVET — daylist kelime bulutu / "Spotify'ın sana taktığı zaman etiketleri".
- [ ] Ayna kartının küçük bir alt-bölümü olarak (B5/B6 ile aynı ekran).
- [ ] HAYIR.

---



### B9. OnRepeatContents — sürekli tekrar dinlenenler — ✅ örnek net

**Jarvis'in ölçümü:** Spotify'ın haftalık **"On Repeat"** ve **"Repeat Rewind /
Backtracks"** mix'leri — her biri ~30 şarkı URI'si + tarih. Zaman içinde hangi
30 şarkının "takıntı"n olduğunu gösteriyor (2026-04'ten itibaren haftalık).

**Neden değerli:** "Bu hafta/ay takıldığın şarkılar" — Journey'de "takıntı
dönemleri" anlatısına veya Recap'e "en çok tekrar ettiklerin" kartına uygun.
(Bizim play sayımızla da doğrulanabilir.)

**Karar: bizim taste sayfamızda zaten şuan kısmı bu görevi görüyor işe yaramaz.**

- [ ] EVET — "Takıntıların" / On Repeat zaman çizelgesi (Journey veya Recap).
- [ ] Bizim kendi "en çok tekrar" hesabımız zaten var mı? Varsa çakışır → HAYIR.
- [ ] Yalnız doğrulama sinyali olarak arka planda tut, ayrı UI verme.

---



### B10. Atlanan ~160 dosya içinde ARAMA SORGULARI — araştırılacak

**Efendim'in sezgisi:** Technical Log'da atlanan ~160 dosya içinde **arama
sorguları** olabilir. Arama = "istedi ama bulamadı/dinlemedi" sinyali — §3'teki
"maruz kalma" boyutunun **tam karşıtı** ve elimizdeki hiçbir veriyle örtüşmüyor.

**Jarvis'in notu — HENÜZ ÖLÇMEDİM:** Bu, gerçek ZIP içindeki dosya adlarını
taramayı gerektiriyor (`SearchQueries.json` benzeri bir dosya var mı?). Bunu
Efendim'in bir sonraki ZIP'inde veya Storage'daki mevcut ZIP'te **ayrıca ölçmem
gerekiyor** — şu an atlanan dosya listesini görmeden EVET/HAYIR diyemem.

**Karar için gereken:** Jarvis, ZIP'in atlanan dosya envanterini çıkarıp "arama sorgusu içeren dosya var mı, formatı ne" diye ölçecek, sonra Efendim'e örnekle dönecek. → **Ayrı bir keşif adımı. bence bakmaya gerek yok bunlar bize yeter**

---



## C. Özet Karar Tablosu


| #   | Fikir                                               | Durum                  | Veri                       | Aksiyon               |
| --- | --------------------------------------------------- | ---------------------- | -------------------------- | --------------------- |
| A1  | Playlist: oluşturma + eklenme tarihi + sıralama     | ✅ KESİN                | ✓ %100 dolu                | Uygula (Faz 3 kilidi) |
| A2  | "Beğenilen Şarkılar" oto-playlist (~3000)           | ✅ KESİN                | ✓ 2.995                    | Uygula (virtualize)   |
| A3  | Beğeni → taste skoruna                              | ✅ KESİN                | ✓                          | Uygula                |
| A4  | "Gözden Kaçırdıkların" (çok dinlenen, beğenilmemiş) | ✅ KESİN                | ✓ 1.271                    | Uygula                |
| A5  | Beğen / kaldır butonları (işlevsel)                 | ✅ KESİN                | ✓                          | Uygula (§1.6)         |
| A6  | Araba → Recap/Journey tek satır                     | ✅ KESİN                | ✓ 114 seans/18sa           | Uygula                |
| A7  | YourLibrary albüm+sanatçı yakala                    | ✅ KESİN                | ✓ kod doğrulandı           | Parser düzelt         |
| —   | "Tozlu Raflar" (beğenip dinlemediği)                | ⚠ ÖLÇÜLDÜ: **0 çıktı** | bu kullanıcıda boş         | Aşağı bak ⬇           |
| B1  | "Bu playlist'ten X kez çaldın"                      | ⛔ VERİ YOK             | context yok                | **Karar bekliyor**    |
| B2  | Playlist büyüme grafiği                             | ✅ mümkün               | ✓                          | Biçim seç             |
| B3  | Shuffle davranışı                                   | ⚠ sınırlı              | %4,2 shuffle               | Karar bekliyor        |
| B4  | HomeSection seçim analizi                           | ⚠ kısmi                | seçim yok, maruz kalma var | Karar bekliyor        |
| B5  | Inferences (Ayna)                                   | ✅ güçlü                | ✓ 18 müzik etiketi         | Karar bekliyor        |
| B6  | Wrapped2025 (Ayna)                                  | ✅ zengin               | ✓                          | Karar bekliyor        |
| B7  | SoundCapsule                                        | ⚠ çakışır              | ✓ ama bizde var            | Karar bekliyor        |
| B8  | DaylistGenerated                                    | ✅ eğlenceli            | ✓                          | Karar bekliyor        |
| B9  | OnRepeatContents                                    | ✅ değerli              | ✓                          | Karar bekliyor        |
| B10 | Arama sorguları (atlanan dosyalar)                  | ❓ ölçülmedi            | —                          | Keşif gerek           |




### ⚠ "Tozlu Raflar" hakkında Jarvis'in notu (A4'ün ikinci yarısı)

Efendim "Gözden Kaçırdıkların"a bir de **"Tozlu Raflar"** (beğenilende olan ama
neredeyse hiç dinlemediği) eklemek istedi. **Ölçtüm: bu kullanıcıda 0 çıktı.**
İki olası sebep:

1. Bu kullanıcı beğendiklerini gerçekten dinliyor (güzel ama özellik boş kalır).
2. Beğeni URI'si ile play URI'sinin eşleşmesinde teknik bir kayıp var (beğeniler
  `spotify:track:…` formatında, play'ler `tracks.spotify_id` üzerinden — ölçümde
   eşledim ama yine 0; bu şüpheli).

**✅ ÇÖZÜLDÜ (2026-07-28): Dünkü "0" YANLIŞ KULLANICIDAN geldi (§1.5 dersi).**
Ölçümü `dde78cac` kullanıcısında yapmışım — o kullanıcının **hiç beğenisi yok**
(0 liked). Beğeniler `08850f96`'da (2.995 liked). Doğru kullanıcıda yeniden
ölçtüm — **Tozlu Raflar DOLU ve zengin:**

| Filtre | Sonuç |
|---|---|
| Beğenmiş, **hiç dinlememiş** | **81 şarkı** (gerçek "tozlu raf") |
| Beğenmiş, **5'ten az** dinlemiş | **326 şarkı** |
| Beğenmiş, **1 yıldır dinlememiş** | **1.500 şarkı** (unutulmuş favoriler) |

→ **A4'ün "Tozlu Raflar" yarısı KESİN uygulanabilir.** Önerilen varsayılan filtre:
"beğendin ama neredeyse hiç dinlemedin" = **≤2 çalma** (dengeli) veya "uzun süredir
dokunmadın" = **1 yıldır çalmama** (nostalji vurgusu). İkisi de UI'da sekme olabilir.

---

# ═══════════════════════════════════════════════════════════════════
# D. SONRAKİ ADIM — Efendim'in kararlarına göre iş ayrımı (2026-07-28)
# ═══════════════════════════════════════════════════════════════════

> Efendim kararlarını verdi. İşler ikiye ayrıldı: **doğrudan uygulanabilir**
> (plana dökülür) ve **araştırma/karar gerektiren** (Efendim sonra bakacak).

## D1. ✅ DOĞRUDAN UYGULANABİLİR — `docs/plans/`'a dökülecek

| # | Özellik | Karar özeti |
|---|---|---|
| **A1** | Playlist detay: oluşturma + eklenme tarihi + sıralama | Faz 3 kilidine bağlı |
| **A2** | "Beğenilen Şarkılar" oto-playlist (~3000) | Virtualize + DB-sıralı RPC |
| **A3** | Beğeni → taste/beğenme skoru girdisi | — |
| **A4** | "Gözden Kaçırdıkların" (1.271) + **"Tozlu Raflar"** (81/326/1.500) | İki sekme; beğen/kaldır butonlu |
| **A5** | Beğen / beğeniden kaldır (Spotify'a yazan) | §1.6 kuyruk + hata deseni |
| **A6** | Araba → Recap/Journey tek satır | "bu yıl/ay X saat arabada" |
| **A7** | YourLibrary albüm + sanatçı yakala | Parser + data-migration |
| **B2** | Playlist büyüme grafiği | ✅ **Kümülatif alan grafiği** seçildi |
| **B3** | Shuffle → **kimlik/zevk metriği** | ✅ "bilinçli/sıralı çalma vs shuffle akışa bırakma" — recap/journey/taste'te kimlik metriği + **eşleşme & öneri motoruna girdi** (veri kartı DEĞİL) |
| **B7** | SoundCapsule → doğrulama/eğlence | ✅ Yalnız "Spotify haftanı böyle özetledi" |
| **B8** | Daylist → **playlist öneri isimleri + kimlik kıyası** | ✅ Öneri playlist adı olarak; taste/kimlik metinlerimizle kıyasla-geliştir |

## D2. 🔬 ARAŞTIRMA / KARAR BEKLEYEN — Efendim sonra bakacak

| # | Konu | Efendim'in isteği | Jarvis'in yapacağı |
|---|---|---|---|
| **B5** | Inferences (Ayna) | **233 çıkarımın TAMAMINI görmek istiyor** karar için | Tüm 233 çıkarımı okunabilir biçimde çıkar, Efendim'e sun |
| **B6** | Wrapped2025 | Ayna DEĞİL — **kendi recap modülümüzü geliştirmek için** Spotify'ın recap mantığını analiz et | Wrapped'ın tüm alanlarını "Spotify hangi metrikleri seçmiş, biz hangilerini kaçırıyoruz" diye analiz et |

## D3. ⛔ VAZGEÇİLDİ (Efendim kararı)

- **B1** "Bu playlist'ten X kez çaldın" → Vazgeç (veri yok)
- **B4** HomeSection → Vazgeç (ham kodlar gürültülü)
- **B9** OnRepeat → HAYIR (taste zaten yapıyor)
- **B10** Arama sorguları → Vazgeç ("bunlar bize yeter")