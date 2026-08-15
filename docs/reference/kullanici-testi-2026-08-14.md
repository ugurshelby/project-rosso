# ROSSO — Bağımsız Kullanıcı Testi Raporu

**Ortam:** `https://project-rosso.vercel.app` (production, deploy `5c70cae`, master)
**Yöntem:** Playwright + Chromium, gerçek tarayıcı · 1440×900 masaüstü + 390px (iPhone 13)
**Tarih:** 2026-08-14 · **Hesap:** Efendim'in gerçek hesabı
**Kural:** Güvenli yazma serbest · geri alınamaz işlemlere dokunulmadı · sadece raporlanır, kod değiştirilmedi

> 📌 **Bu belge REFERANS'tır** (ölçüm kaydı, otorite değil).
> Buradan çıkan işlerin **tamamı bitti (2026-08-15)** → plan arşivde:
> [`archive/planlar/01-kullanici-testi-duzeltmeleri-TAMAMLANDI.md`](../../archive/planlar/01-kullanici-testi-duzeltmeleri-TAMAMLANDI.md)

---

# 📊 NİHAİ ÖZET

**10 tur · ~60 sayfa ziyareti · 19 sayfa iki ekran boyutunda · gerçek oturumla.**

## Genel sağlık: çok iyi

| Ölçüm | Sonuç |
|---|---|
| Sayfa çökmesi / error boundary | **0** |
| Kırık link | **0** |
| Kırık görsel | **0** (yüzlerce kapak yüklendi) |
| **Yatay scroll (mobil 19 sayfa)** | **0** ✅ |
| **Dikey scroll kaçağı (recap 20 kart)** | **0** ✅ |
| Konsol hatası | **1** (sadece `/u/[username]`) |
| Ağ hatası (4xx/5xx) | **0** |
| Türkçe yazım | 3 hata (aşağıda) |

**Rosso çalışıyor.** Test edilen her ana akış işini yapıyor: giriş, dashboard, recap destesi,
journey, profil, sosyal, mesajlaşma, playlist, taste, geçmiş, ayarlar, çıkış. Kırıklar
**ürünün çekirdeğinde değil, kenarlarında**.

## 🔴 Kırıklar — önem sırasına göre

| # | Kırık | Etki | Kök neden |
|---|---|---|---|
| **K-3** | **Journey'de yıl navigasyon rayı hiç görünmüyor** | 13.000px'lik sayfada yıllar arası atlama yok | `dashboard-shell.module.css:43-46` — `nav[aria-label]` seçicisi Journey'nin kendi rayını da gizliyor |
| **K-4** | **12 eşleşme kartında uyum yüzdesi boş: çıplak "% UYUM"** | Sosyal keşfin ana sinyali okunmuyor | `match-tab.tsx:452` — satır 247'deki null koruması buraya uygulanmamış |
| **K-2** | **Aylık recap'in son kartı "ANNUAL ARCHIVE" diyor** | Her aylık recap yanlış etiketli (12 ay × 4 yıl) | `placard-card.tsx:63` — metin sabit yazılmış |
| **K-1** | **`/preview/manifesto` bomboş görünüyor** | Düşük (geliştirici önizleme sayfası) | `manifesto-card.module.css:51` — `height:100%` sıfıra çözülüyor |

## ⭐ En değerli 5 kusur (kırık değil ama ürünü zayıflatıyor)

1. **Ş-16 · Recap'te paylaşma/indirme yok.** 20 kart paylaşılmak için tasarlanmış
   ("KAYDA GEÇTİ" jeneriği, 1:1 kompozisyon) ama kullanıcı dışarı çıkaramıyor.
   *Bu turun en büyük ürün kaybı.*
2. **Ş-17 · Ay adları sistematik İngilizce.** Arşivde 4 yıl boyunca *January…December*;
   kartların içi Türkçe. Aynı ekranda "July 2026" ile "TEMMUZ" yan yana.
3. **Ş-29 · "Beğeniden kaldır" onaysız ve geri alınamaz.** 2.686 şarkılık listede.
4. **Ş-6 · "Çıkış yap" yalnız Ayarlar'ın içinde.** Avatar menüsü açılmıyor.
5. **Ş-21 · Journey'de kapaklar tıklanamıyor.** Dashboard'da aynı kapaklar detaya gidiyor.

> *Not: Ş-32 (gizlilik toggle'ları) sonradan **yanlış pozitif** çıktı — iptal edildi.*

## 📌 Efendim'in dikkatine (test dışı)

- **N-1 · Site şu an internete tamamen açık.** Vercel'de SSO "açık" görünüyor ama ölçtüm:
  `project-rosso.vercel.app` 200 dönüp gerçek siteyi veriyor.
- **Ş-22 · İki ölü API ucu:** `api/journey/milestones` ve `api/journey/ritual` —
  hiçbir arayüzden çağrılmıyor.
- **Ş-33 · `/settings/automations` = `/playlists/create`** (ayrı otomasyon yönetimi yok).

## ✅ Özellikle güçlü bulduklarım

- **Recap destesi** — 20 kart, dört gezinme yöntemi, sıfır scroll kaçağı, sıfır ellipsis
- **Journey yıl karakteri** — renkler ve manşetler gerçekten yıla göre değişiyor (ölçüldü)
- **`/gecmis`** — 3×3×2×3 kombinasyonun hepsi doğru veri getiriyor
- **`/taste`** — "ŞU AN vs DEĞİŞMEYENLER" ayrımı, kimlik anlatısı gerçekten kurulmuş
- **Mesajlaşma** — iyimser gönderim 1 saniyede, engelleme/şikayet altyapısı tam
- **Form doğrulamaları** — 5/5 senaryo net Türkçe mesaj, hiçbiri sessiz kalmıyor
- **Mobil** — 19 sayfada sıfır yatay taşma, recap swipe'ı çalışıyor

## 🧹 Testin bıraktığı tek iz

**Zeynep Koç sohbetine "test" mesajı gönderildi** (mesaj gönderimini doğrulamak için;
sohbet boştu). Silme özelliği olmadığı için geri alınamadı.
**Bunun dışında değiştirilen her ayar eski hâline döndürüldü** — 6 toggle test edildi,
6'sı da orijinal değerinde bırakıldı (doğrulandı).

---

## TUR 0 — Oturumsuz ziyaretçi ✅ TAMAMLANDI

**Kapsanan:** 17 sayfa taraması + çerez akışı + landing scroll + vibe kartları + help + blog detay +
5 form senaryosu + 404 + klavye gezinme.

### Genel sağlık

| Ölçüm | Sonuç |
|---|---|
| Konsol JS hatası | **0** |
| Sayfa çökmesi / error boundary | **0** |
| Kırık görsel | **0** (landing 6 görsel, login 8 görsel — hepsi yüklendi) |
| Yatay taşma (1440px) | **0** — her sayfada `scrollWidth == clientWidth` |
| 4xx/5xx ağ isteği | **0** (networkidle ile doğrulandı) |
| Sayfa yüklenmeme | **0/17** |

### ✅ Çalışan (doğrulandı)

- **Auth guard — 8/8 sayfa.** `/dashboard` `/profile` `/journey` `/recap` `/settings` `/social`
  `/playlists` `/taste` → hepsi `/login`'e yönlendi. 6'sı `?next=` parametresiyle geri dönüş
  adresini koruyor.
- **Çerez kutusu.** "Kabul et" → kutu kapanıyor, **sayfa yenilenince tekrar çıkmıyor** (kalıcılık çalışıyor).
- **Form doğrulama — 5/5 senaryo.** Boş gönderim, geçersiz e-posta (`Geçerli bir e-posta gir.`),
  kısa şifre (`Şifre en az 8 karakter olmalı.`), yanlış şifre
  (`E-posta veya şifre hatalı — tekrar dene.`) — hepsi Türkçe, anlaşılır, sessiz kalmıyor.
- **Yanlış şifre güvenliği.** Hata mesajı e-postanın kayıtlı olup olmadığını sızdırmıyor (doğru davranış).
- **"Şifreyi göster"** → `password` ⇄ `text`, çalışıyor.
- **404 sayfası.** Gerçek 404 statüsü + Türkçe açıklama + "Ana sayfaya dön".
- **Klavye gezinme.** Login formunda tab sırası mantıklı, **her odaklanan öğede görünür focus halkası var**.
- **Blog.** Liste → detay geçişi çalışıyor (`/blog/verilerin-senin`, H1 dolu).
- **Landing içeriği zengin.** 4097px yükseklik, 16 bölüm, 14 başlık — hikâye akışı tam.
- **Dış link sızıntısı YOK.** `/help`'te yabancı siteye giden link bulunamadı.
  *(Hafızadaki "Ayarlar linkleri yabancı siteye gidiyor" bulgusu bu sayfa için geçerli değil;
  giriş sonrası /settings'te ayrıca bakılacak.)*

### 🔴 Kırık

**K-1 · `/preview/manifesto` — kart görünmüyor (yükseklik sıfır)**
Sayfa açılıyor, kart DOM'da var, veri dolu — ama **ekranda hiçbir şey görünmüyor**, kullanıcı boş
siyah sayfa görüyor.
*Ölçüm:* `.frame` kutusu `416×0` piksel. İçindeki poster 358×237px yer kaplıyor ama `.frame`'de
`overflow:hidden` olduğu için tamamı kırpılıyor.
*Kök neden:* `manifesto-card.module.css:51` → `.frame { height: 100% }`. Ebeveyn
(`preview/manifesto/page.tsx`'teki sarmalayıcı div) yükseklik vermiyor, `%100` sıfıra çözülüyor.
Gerçek `/recap` sayfasında ebeveyn 1:1 yükseklik verdiği için orada sorun çıkmıyor.
*Etki:* Düşük — bu bir geliştirici önizleme sayfası. Ama canlıda herkese açık ve tamamen bozuk.

### ⚠️ Şüpheli / kusur

**Ş-1 · Landing'deki 3 vibe kartı tıklanınca hiçbir şey yapmıyor**
`<button>` olarak işaretlenmişler (`showcase-mockups.tsx:346-366`) ama `onClick`'leri yok.
Kullanıcı tıklar → hiçbir tepki yok.
*Efendim'in kararı (2026-08-14):* Üst üste binen yelpaze düzeni **bilinçli tasarım**, sorun değil.
Masaüstünde hover ile arkadaki kartlar öne çıkıyor. **İstenen davranış: tıklandığında da hover
gibi öne çıksın** — bu yeterli. (Dokunmatik cihazda hover olmadığı için tıklama bunu karşılar.)

**Ş-2 · Çerez kutusu hero'yu kapatıyor**
1440×900'de kutu ekranın tam ortasında; landing'de "ÜCRETSİZ BAŞLA" butonunun ve vibe kartlarının
üstüne biniyor. İlk izlenim ekranının en güçlü anı çerez kutusuyla bölünüyor. Köşeye alınması
ürün açısından daha iyi olur.

**Ş-3 · `/pricing` sayfasında footer metni yukarıda tekrarlanıyor**
Sayfanın en üstünde, header'ın hemen altında soluk `© 2026 ROSSO — MÜZİK GEÇMİŞİN` metni
görünüyor; asıl footer zaten en altta duruyor.

**Ş-4 · `/preview/manifesto` canlıda herkese açık**
Geliştirici önizleme sayfası; auth istemiyor, sitemap dışı olsa da adresi bilen görebiliyor.
Ürün yüzeyi değil.

### 📌 Ürün notu (test dışı ama önemli)

**N-1 · Vercel SSO koruması fiilen kapalı.**
Proje ayarında `ssoProtection: enabled=true (all_except_custom_domains)` görünüyor, fakat
`project-rosso.vercel.app` **200 dönüyor ve gerçek siteyi veriyor** — yani site şu anda
internete tamamen açık. Özel alan adı tanımlı değil. Hafızadaki "Vercel Auth geri açılmalı"
maddesi hâlâ açık.

---

## TUR 1 — Giriş akışı ✅ TAMAMLANDI

**Hesap:** Efendim'in gerçek hesabı (`ho***@gmail.com`) · **Veri:** 8.379 şarkı · 2.588 sanatçı ·
50 tür · 280.847 dinleme

### ✅ Çalışan

- **Gerçek giriş başarılı.** `/login` → `/dashboard`, karşılama doğru: *"Günaydın, Uğur Acıelma"*.
  Konsol hatası 0, ağ hatası 0, hata ekranı yok.
- **Oturum kalıcılığı.** Yeni sekmede oturum korunuyor; çerezler düzgün yazılıyor.
- **Girişliyken `/login`'e gitmek `/dashboard`'a atıyor** — doğru davranış, kullanıcı boş yere
  giriş formu görmüyor.
- **Menüyü daralt/genişlet.** 220px ⇄ 60px, `aria-label` durumla birlikte değişiyor
  ("Menüyü daralt" ⇄ "Menüyü genişlet") — erişilebilirlik açısından doğru.
- **Dashboard hızlı.** Oturum açıkken 3 ölçüm: **1204ms · 780ms · 1525ms**. Sağlıklı.
- **Linksiz sayfalar erişilebilir ve dolu.** `/journey` (3075 krkt) · `/taste`
  (h1: *"Sabah Beat Koleksiyoncusu"*) · `/settings` · `/data` — hepsi 200, hata ekranı yok.
- **Yönlendirmeler tutarlı:** `/discover` ve `/messages` → `/social`; `/mood` → `/playlists/mood`.

### ⚠️ Şüpheli / kusur

**Ş-5 · ~~İlk giriş 9,1 saniye sürdü~~ → ÇÖZÜLDÜ, sorun değil**
İlk ölçüm 9159ms'ti. **TUR 8'de ikinci kez ölçüldü: 3005ms.** Aradaki fark soğuk lambda
başlatması. Kalıcı bir performans sorunu **yok** — bu madde kapandı.

**Ş-6 · "Çıkış yap" yalnızca `/settings` içinde**
Sidebar'da, avatar menüsünde, üst çubukta çıkış yok. Avatarın üstüne gelince menü açılmıyor,
tıklayınca doğrudan `/profile`'a gidiyor. Kullanıcı çıkmak için: sağ üst dişli → Ayarlar →
sayfayı aşağı kaydır. Çıkış web'de genelde avatar menüsünde beklenir.
*(Kodda mevcut ve sağlam: `sign-out-button.tsx` → `/api/auth/logout`. TUR 8'de çalıştığı doğrulanacak.)*

**Ş-7 · Menü daraltma hatırlanmıyor**
Menüyü daralttıktan sonra sayfa yenilendiğinde 220px'e geri dönüyor. Her oturumda tekrar
daraltmak gerekiyor.

**Ş-8 · Daraltma butonunun ikonu yanıltıcı**
Menü daraltılmış hâldeyken sol üstteki ikon **"X" (kapat)**. X kullanıcıya "kapat/iptal" der,
oysa işlev "menüyü genişlet". Ok (›) veya hamburger daha doğru olur.

**Ş-9 · Login sayfasında "beni hatırla" seçeneği yok**
Küçük bir eksik; oturum zaten kalıcı olduğu için pratikte etkisi sınırlı.
*(Not: "Spotify ile giriş" butonunun olmaması kusur değil — Spotify bağlama akışı bilinçli olarak
kayıt sonrasına, ayarlar tarafına konmuş. Ölçüldü: `platform-connection-card.tsx` vd.)*

---

## TUR 2 — Dashboard ✅ TAMAMLANDI

### ✅ Çalışan (hepsi ölçüldü)

- **Dönem sekmeleri 4/4 doğru veri getiriyor.** Haftalık → *"7 Ağu – 14 Ağu"*, Aylık →
  *"Ağustos 2026"*, Yıllık → *"2026"*, Tüm Zamanlar → *4680 saat · 8.379 şarkı · 2.588 sanatçı*.
  Seçili sekme `aria-current="true"` ile işaretleniyor — erişilebilirlik doğru.
- **Şarkı ⇄ Sanatçı sekmesi çalışıyor** (`role="tab"`). Şarkı: *Zenith 26 kez…* / Sanatçı:
  *Motive 87 kez…*. Liste gerçekten değişiyor, `aria-selected` güncelleniyor.
- **Klavye:** tablist ok tuşuyla geziliyor (WAI-ARIA standardına uygun).
- **"Yenile" butonu çalışıyor.** 17 RSC isteği tetikliyor, basıldığında `disabled=true` +
  `aria-busy=true` ile kilitleniyor, 5sn cooldown var → çift tıklama korumalı.
  *(Zaman damgasının değişmemesi doğru: veri gerçekten o kadar önce senkronlanmış.)*
- **Dinleme Dağılımı grafiği** 24 saatlik bar dolu; **hover'da tooltip geliyor** (*"04:00 · 777 dinleme"*).
- **Tüm kart linkleri sağlam — 14/14 hedef 200.** `/track/*`, `/artist/*`, `/recap/*`, `/profile`,
  `/settings`, `/gecmis`, `/playlists` — hiçbiri kırık değil, hepsi dolu içerik veriyor.
- **Recap kartları** (`July 2026`, `2025`) tıklanıyor ve doğru sayfaya gidiyor. Href'teki
  kodlanmamış boşluk tarayıcı tarafından otomatik düzeltiliyor — pratikte sorun çıkarmıyor.
- **Track detay sayfası zengin:** kapak, sanatçılar, "Spotify'da aç", 4 istatistik kutusu
  (26 kez dinledin · 2s 2dk · ilk keşif 28 Temmuz 2026 · 2 playlist), dinleme ritmi grafiği, "Geri dön".
- **Sanatçı detay dolu:** *Kavinsky — 184 dinleme · 6 şarkı · 11s 32dk · ilk keşif 14 Haziran 2020*.
- **Görseller:** dashboard 5/5, sanatçı sayfası 7/7 yüklendi, kırık yok.
- **Bildirim zili** (2 okunmamış) → `/social`'a gidiyor.
- Konsol hatası **0**, ağ hatası **0**.

### ⚠️ Kusur

**Ş-10 · Yazım hatası: "Toplam Dinleme Suresi"**
"Süresi" olmalı. Dashboard'ın en büyük, en görünür kartında (70 SAAT bloğu).

**Ş-11 · İngilizce ay adı sızıntısı: "JULY 2026"**
Recap kartında ay adı İngilizce. Arayüzün geri kalanı Türkçe ("Ağustos 2026" doğru yazılmış),
bu yüzden yan yana tutarsız duruyor. Recap dönem etiketi veritabanından İngilizce geliyor.

**Ş-12 · "Tüm Zamanlar" seçilince dönem etiketi boş kalıyor**
Diğer üç sekmede sağda tarih yazıyor (*"Ağustos 2026"*, *"7 Ağu – 14 Ağu"*, *"2026"*);
Tüm Zamanlar'da o alan tamamen boşalıyor. Veriler doğru geliyor, sadece etiket kayıp.

**Ş-13 · Son Dinlenenler'de 5 kapak görselinin alt metni boş**
`alt=""` ve `aria-hidden` da yok. Ekran okuyucu bunları isimsiz görsel olarak duyurur.
*(Sanatçı listesindeki 5 görselin alt metni doğru: "Motive — sanatçı".)*

**Ş-14 · Sayfada tek başlık var (H1), H2/H3 yok**
"Dinleme Dağılımı", "DİNLEMELERİM", "SON DİNLENENLER", "RECAPLERİN" görsel olarak başlık ama
semantik olarak başlık değil. Ekran okuyucu kullanıcısı başlıklar arasında gezinemiyor.

**Ş-15 · Track detayındaki "Dinleme ritmin" grafiğinde eksen yok**
Üç bar var ama hangisinin hangi tarih olduğu belli değil; yalnızca uçlarda "27 Tem" / "10 Ağu"
yazıyor, aradaki barın ne olduğu okunamıyor.

---

## TUR 3 — Recap ✅ TAMAMLANDI

**Kapsanan:** `/recap` arşivi · yıllık deste (2025, 10 kart, kart kart) · aylık deste
(July 2026, 10 kart) · eski dönem (2023) · olmayan dönem (1999) · klavye · ESC/X · paylaş araması.

### ✅ Çalışan — deste kusursuz

- **🎉 Dikey scroll kaçağı YOK.** 20 kartın hiçbirinde dikey ya da yatay taşma ölçülmedi
  (`scrollHeight == clientHeight` her karede). *Efendim'in 4 tur uğraştığı o kırık kapanmış
  ve kapalı kalmış.*
- **Gezinme 4/4 yöntemle çalışıyor:** ileri/geri butonları · **klavye ok tuşları**
  (ArrowRight ilerliyor, ArrowLeft geri dönüyor) · nokta göstergesine tıklama (5. karta atladı) ·
  X / ESC ile arşive dönüş.
- **Kart 1'de "Önceki" butonu `disabled`** — sınırda doğru davranış.
- **Son kartta buton etiketi değişiyor:** "Sonraki kart" → "Recap arşivine dön", alt bilgi
  *"10 / 10 · SAĞA DOKUN, ARŞİVE DÖN"*.
- **Ellipsis / kırpma YOK.** 20 kartta metin kırpması ölçülmedi. **Dikey yazım YOK.**
  *(Tasarım prensipleriniz korunmuş.)*
- **Kırık görsel 0** (kartlarda 10'ar kapak yükleniyor), **konsol hatası 0**, **ağ hatası 0**.
- **Arşiv zengin ve eksiksiz:** 2023–2026, tüm aylar + yıllıklar listeleniyor, hepsi tıklanabilir.
- **Boş/bozuk veri yok:** eski dönem (2023) dahil hiçbir kartta `NaN`/`undefined`/boş değer yok.
- **Olmayan dönem zarif karşılanıyor:** `/recap/1999` → çökmüyor, *"Recap ekranları yenileniyor"*
  mesajı veriyor.
- Kartlar görsel olarak güçlü: tipografi, atmosfer, kapak entegrasyonu, final "KAYDA GEÇTİ" jeneriği.

### 🔴 Kırık

**K-2 · Aylık recap'in son kartında "ANNUAL ARCHIVE" yazıyor**
July 2026 (aylık) recap'inin 10. kartı: *"ROSSO ANNUAL ARCHIVE · JULY 2026"*.
Aynı destenin **1. kartı doğru** diyor: *"MONTHLY ISSUE"*. Deste kendi içinde çelişiyor.
*Kök neden:* `placard-card.tsx:63` — "ANNUAL ARCHIVE" metni **sabit yazılmış**, dönem tipine
bakmıyor. `cover-card.tsx:29` ise doğru şekilde payload'dan okuyor.
*Etki:* Her aylık recap'in final kartını yanlış etiketliyor — 12 aylık recap × 4 yıl.

### ⚠️ Kusur

**Ş-16 · Recap'te paylaşma/indirme yok**
20 kartın hiçbirinde paylaş, indir, kaydet veya kopyala butonu yok. Recap kartları görsel olarak
paylaşılmaya çok uygun tasarlanmış (1:1 kompozisyon, "KAYDA GEÇTİ" jeneriği) ama kullanıcı
bunları dışarı çıkaramıyor. Ürün açısından en büyük kayıp bu.

**Ş-17 · Tüm ay adları İngilizce — sistematik**
`/recap` arşivinde: *January, February, March… December*, 4 yıl boyunca. Kartların içi Türkçe
("TEMMUZ", "ARALIK" doğru yazılmış) ama **başlıklar ve arşiv listesi İngilizce**.
Aynı ekranda "July 2026" ile "TEMMUZ" yan yana duruyor.
*(TUR 2'deki Ş-11 bunun tek bir örneğiymiş — sorun sistematik.)*

**Ş-18 · Kart 2 kompozisyonu masaüstünde sol yarıya sıkışmış**
1440px'te içerik solda kalıyor, sağ yarı tamamen boş. Kart mobil için tasarlanmış görünüyor;
geniş ekranda dengesiz duruyor.

**Ş-19 · Kart 8'de istatistik şeridi hizası bozuluyor**
"TEMMUZ 2025" iki satıra bölününce yanındaki "ZİRVE AY" etiketi aşağı kayıyor, dört sütunlu
şeridin taban hizası bozuluyor.

---

## TUR 4 — Journey ✅ TAMAMLANDI

**Kapsanan:** 13.071px'lik tüm sayfa · 7 yıl bölümü (2020–2026) · yıl karakteri iddiasının
sınanması · yıl navigasyon rayı · scroll boyunca 7 kesit · kimlik kartı · dönüm noktası/ritüel araması.

### ✅ Çalışan

- **🎯 "Yıl karakteri" iddiası DOĞRULANDI.** Son commit *"yıllar artık birbirinden farklı
  görünüyor"* diyordu — ölçtüm, **doğru**:
  - **Renkler gerçekten farklı:** 2022 mor/menekşe tonda, sonraki bir yıl tamamen yeşil/teal.
    Ekran görüntüleriyle görsel olarak teyit edildi.
  - **Her yılın kendi manşeti var:** 2022 *"Hip-hop"* · 2023 *"Maksimum Hacim"* ·
    2025 *"Pop"* · 2026 *"Sadakat Dönemi"*.
  - Yıl bölümleri kendi verisiyle dolu: çalma sayısı, tür dağılımı yüzdeleri, keşif oranı,
    "geçen yıl %68" karşılaştırması, "O YILIN YÜZLERİ" kapak şeridi.
- **Açılış ekranı gerçekten sinematik.** "KİMLİK KARTIN / Neon Yolcusu" kartı, çevrede yüzen
  albüm kapakları, "KAYDIR" daveti. Efendim'in *"bir yolculuk filmi gibi"* talimatı karşılanmış.
- **Yolculuk hikâyesi var:** *"İLK DİNLEME — YOLCULUĞUN BAŞLADIĞI AN · 3 KASIM 2017 ·
  Dua Lipa — New Rules · 124.172 DİNLEME · 2017—2026"*.
- **Yatay taşma YOK** — 7 farklı scroll konumunda ölçüldü (390px dahil 5 genişlikte).
- **Kırık görsel 0**, **konsol hatası 0**, **ağ hatası 0**.
- **Rayın JavaScript mantığı sağlam:** aktif yıl scroll'la doğru güncelleniyor
  (1500→2020 · 4000→2021 · 7000→2024 · 10000→2026), `aria-current="true"` doğru taşınıyor.

### 🔴 Kırık

**K-3 · Yıl navigasyon rayı hiç görünmüyor — kullanıcı yıllar arasında atlayamıyor**
7 yıl butonu (2020…2026, 2025'te 🔥 işareti) DOM'da var, mantığı çalışıyor, ama
**ekranda hiçbir zaman görünmüyor**. Kullanıcı 13.071px'lik sayfayı yıl yıl gezmek için
elle kaydırmak zorunda; 2026'dan 2020'ye dönmenin kısayolu yok.
*Ölçüm:* `display: none`, `0×0` piksel — 7 scroll konumunun ve 5 ekran genişliğinin (1440 →
390px) **hepsinde**.
*Kök neden (kesin):* `dashboard-shell.module.css:43-46`
```css
:global(body.journey-immersive) :global(aside),
:global(body.journey-immersive) :global(nav[aria-label]) { display: none; }
```
Kuralın niyeti yorumunda yazılı: *"Kabuk navigasyonu gizle"* — yani sidebar ve alt nav
hedeflenmiş. Ama seçici `nav[aria-label]` ayrım yapmadığı için **Journey'nin kendi yıl rayını
da vuruyor** (`<nav aria-label="Yıllar">`, `journey-chapter-rail.tsx:18`). Yan hasar.
*Not:* Ray CSS'i (`min-height: 56px`, sticky, glass kapsül) tamamen hazır — sadece gizleniyor.

### ⚠️ Kusur

**Ş-20 · 2020 ve 2021'in manşeti aynı: "Keşif Patlaması"**
Yıl karakteri sisteminin amacı her yılı ayırt etmek; iki komşu yıl aynı manşeti taşıyınca
o ayrım kayboluyor. (Veri gerçekten benzer olabilir — ama o hâlde ikincil bir sinyalle
farklılaştırılması beklenir.)

**Ş-21 · Sayfada yalnızca 2 link var, ikisi de aynı yere gidiyor**
`← RECAP ARŞİVİ` ve `RECAP ARŞİVİNE DÖN` → ikisi de `/recap`. Yıl bölümlerindeki şarkı/sanatçı
kapakları **tıklanabilir değil** — dashboard'da aynı kapaklar `/track/*` ve `/artist/*`'a
gidiyordu. Kullanıcı Journey'de bir şarkıyı görüp detayına geçemiyor.

**Ş-22 · "Dönüm noktaları" ve "ritüel" API uçları hiçbir yere bağlı değil**
`src/app/api/journey/milestones/route.ts` ve `.../ritual/route.ts` **mevcut**, ama arayüz
kodunda (`.tsx`) **hiçbir yerden çağrılmıyorlar** — ölçüldü, sıfır referans. Sayfada da bu
kavramlara dair hiçbir metin yok. İki ölü uç: ya yarım kalmış bir özellik ya da terk edilmiş.
*(Karar Efendim'in: bağlanacak mı, silinecek mi?)*

---

## TUR 5 — Profil & Sosyal ✅ TAMAMLANDI

**Kapsanan:** `/profile` (18 kart) · kimlik kelimesi modalları · fotoğraf galerisi · paylaş ·
takipçi/takip · `/social` 3 sekme · 14 eşleşme kartı · filtre paneli · sohbet + **gerçek mesaj
gönderimi** · `/u/yanki` (başkasının gözünden).

### ✅ Çalışan

- **Profil çok zengin ve dolu:** Müzikal Kimlik · Sözler · İlgi Alanları · Son Çalınan ·
  En Çok Dinlenen Sanatçılar/Şarkılar · Sabitlenmiş Liste · Tür Haritası · Dinleme Yoğunluğu ·
  Seri & Tür Spektrumu · Keşif Skoru · Bağlantılar. **18 kart, hiçbiri boş değil.**
- **Kimlik kelimesi modalları çalışıyor.** "Derin" → *"DAVRANIŞ — Yeniyi aramaktan çok,
  bulduğunu tüketirsin…"*, "Gel Git" → *"İLİŞKİ — Kökün sağlam ama kapın açık…"*,
  "Daimi" → *"RİTÜEL — Belirli bir saate bağlı değilsin…"*. **Üçü de ESC ile kapanıyor**,
  "Kapat" butonu var. Metinler gerçekten anlamlı, jenerik değil.
- **Fotoğraf galerisi çalışıyor** — 3 fotoğraf arasında ileri/geri dönüyor, döngü başa sarıyor,
  nokta göstergesi çalışıyor.
- **"Paylaş" gerçekten işini yapıyor:** panoya `https://project-rosso.vercel.app/u/ugur`
  kopyalandı, *"Profil bağlantısı kopyalandı."* geri bildirimi verdi. **Ölçüldü, panodan okundu.**
- **Takipçi/Takip listesi dolu:** 6 kişi, hepsi `/u/*` linkli (Yankı, Fero, Kaan, Emre, Defne, İrem).
- **🎯 `isSelf` mantığı doğru.** `/u/yanki`'de düzenleme butonlarının **hiçbiri yok**; yerine
  "Takip Ediliyor · Mesaj · Paylaş · Engelle / Bildir" geliyor. *(Hafızadaki "profil tek şablon,
  sahiplik yalnız düzenleme yetkisi" kuralı korunmuş.)*
- **🎯 MESAJ GÖNDERME ÇALIŞIYOR** (Efendim'in izniyle gerçek mesaj gönderildi):
  - **İyimser gönderim doğrulandı** — balon 1 saniye içinde göründü, sunucu beklenmedi.
  - Giriş kutusu temizlendi, hata çıkmadı.
  - **Sayfa yenilendikten sonra mesaj duruyor** → gerçekten kaydedilmiş.
- **Sohbet güvenlik altyapısı tam:** "Sohbeti bitir" · "Engelle" · "Şikayet et"
  (Spam/Taciz/Uygunsuz içerik/Sahte profil/Diğer) — hepsi onay diyaloğuyla.
- **Filtre paneli zengin:** yaş aralığı · "yalnızca aynı şehir" · 25+ ilgi alanı etiketi
  (Müzik, Konser, Festival, Plak/Vinil, Enstrüman…).
- **Sosyal modül canlı:** 3 sekme (Eşleşme/İstekler 2/Sohbetler), 14 eşleşme kartı,
  7 aktif sohbet, 2 bekleyen istek.
- Yatay taşma **yok**, kırık görsel **yok**.

### 🔴 Kırık

**K-4 · 12 "Keşif önerisi" kartında uyum yüzdesi boş — ekranda çıplak "% UYUM" yazıyor**
`/social` → Eşleşme sekmesinde 14 karttan **12'sinde sayı yok**. Kullanıcı "44 % uyum" yerine
sadece **"% UYUM"** görüyor — anlamsız bir yüzde işareti.
*Kök neden (kesin):* `social/match-tab.tsx`
- Satır **247**: eşleşme kartı `affinityPct == null` durumunu **doğru** ele alıyor →
  *"Henüz yeterli ortak nokta yok."* Kodun kendi yorumu bunu emrediyor:
  **"Yüzde yoksa neden yok olduğunu SÖYLE — boş kutu bırakma."**
- Satır **452-457**: öneri kartında **aynı null kontrolü yok** → `{candidate.affinityPct}`
  boş basılıyor, geriye yalnız "% uyum" kalıyor.
*Yani:* Kural konmuş ama ikinci yüzeye uygulanmamış. Aynı dosyada, 200 satır arayla.
*Not:* `affinityPct`'in null olması **doğru davranış** — hafızadaki *"ortak şarkısı sıfır olan
397 çift %46 uyum görüyordu"* bulgusunun düzeltmesi. Motor doğru; sadece gösterim eksik.

### ⚠️ Kusur

**Ş-23 · Başkasının profilinde cinsiyet ham İngilizce: "male"**
`/u/yanki` üst şeridi: *"21 · male · Ankara · ♉ Boğa"*. Türkçe arayüzde ham veritabanı değeri
gösteriliyor. *Ölçüm:* `public-profile-view.tsx:132` → `{profile.gender}` doğrudan basılıyor,
çeviri katmanı yok.

**Ş-24 · React hydration hatası (#418) — `/u/yanki` sayfasında**
Konsola *"Minified React error #418"* düşüyor (metin uyuşmazlığı: sunucu ile istemcinin
ürettiği içerik farklı). Sayfa çalışıyor ama React ağacı yeniden kuruluyor — gereksiz iş
ve gelecekte sessiz kırıklara zemin. TUR 0–4'te bu hata **hiç görülmedi**, bu sayfaya özgü.

**Ş-25 · Fotoğraf galerisi nokta göstergeleri 7-9 piksel**
`Fotoğraf 1/2/3` noktaları `9x9` ve `7x7` px. Masaüstünde bile isabet ettirmesi zor;
dokunmatikte pratikte imkânsız. (Önceki/sonraki okları çalıştığı için erişim tamamen
kapanmıyor, ama noktalar işlevsiz kalıyor.)

**Ş-26 · "% UYUM" etiketi rakamsız kartlarda hâlâ duruyor**
K-4'ün görsel sonucu: 12 kartın sağ üstünde mor renkli, boş bir "% UYUM" rozeti var.
Kaldırmak yerine, eşleşme kartındaki gibi *"Henüz yeterli ortak nokta yok"* denmesi
tutarlılığı sağlar.

**Ş-27 · Gönderilen mesaj silinemiyor / geri alınamıyor**
Balona hover, sağ tık — hiçbiri menü açmıyor; sayfada "sil"/"geri al" butonu yok. Yanlış
kişiye ya da yanlışlıkla gönderilen mesaj kalıcı. (Engelleme/şikayet altyapısı bu kadar
düşünülmüşken bu boşluk göze çarpıyor.)

### 🧹 Testin bıraktığı iz (Efendim'in bilgisine)

Mesaj gönderimini doğrulamak için **Zeynep Koç sohbetine "test" yazan bir mesaj gönderdim**
(bu sohbet daha önce boştu: *"Henüz mesaj yok"*). Silme özelliği olmadığı için **geri
alamadım** — sohbette duruyor. Bunun dışında hiçbir veri değiştirilmedi.

---

## TUR 6 — Playlist & Müzik ✅ TAMAMLANDI

**Kapsanan:** `/playlists` (114 liste) · `/playlists/liked` · `/playlists/mood` (9 mood) ·
mood detay · playlist detay · `/playlists/create` formu · **sync toggle aç-ölç-geri al**.

### ✅ Çalışan

- **Kütüphane büyük ve sağlam: 114 liste · 5.731 şarkı.** 114 kapak görselinin **hiçbiri kırık
  değil**, yatay taşma yok, konsol temiz.
- **Görünüm seçenekleri:** Izgara/Liste görünümü · Yıl klasörleri/Düz liste · yıl yıl gruplama
  (2026: 7 · 2025: 12 · 2024: 12 · 2023: 12 · 2022: 12 · 2021: 12).
- **Beğenilenler zengin:** 2.686 şarkı, üç alt görünüm — *Beğenilenler · Gözden Kaçanlar (208) ·
  Tozlu Raflar (1.551)*, sayfalama çalışıyor, "Tazele" butonu var, her şarkıda "beğeniden kaldır".
- **Playlist detayı tam:** 35 şarkı, her satırda yukarı/aşağı taşıma + seçenekler menüsü,
  "Spotify platformunda aç" (harici link — güvenli, yazma değil).
- **Mood sistemi canlı:** 9 mood (Gecenin Üçü · Gece Sürüşü · Şu Sıralar · Gündüz Yakıtı ·
  Sabah · Odak · Takıntı · Dağıttık Galiba…), her biri kendi açıklamasıyla.
- **🎯 Create formu tamamen çalışıyor** (ölçüldü, önizleme canlı güncelleniyor):
  - Dönem: *Geçen ay* → "Temmuz - 2026" · *Bu yıl* → "1 Oca - 14 Ağu 2026" · *Geçen yıl* → "2025"
  - Şarkı sayısı: 20 / 50 / 100 → önizleme anında değişiyor
  - *Özel* dönem: iki tarih seçici (2026-07-01 → 2026-07-31) + özel sayı alanı
  - **"Oluştur" doğru şekilde `disabled`** başlıyor; hedef platform seçilince açılıyor
    (`canSubmit = validRange && platforms.length > 0 && count >= 1`) — sessiz başarısızlık yerine
    önden engelleme, doğru tasarım.
- **🎯 Haftalık senkron toggle'ı tam çalışıyor** (aç → ölç → geri al yapıldı):
  - "Haftalık senkron et" ⇄ "Haftalık senkron açık", `aria-pressed` doğru güncelleniyor
  - Server Action POST **200** dönüyor
  - **Yenileme sonrası ayar kalıcı** (hem açıkken hem kapalıyken doğrulandı)
  - **Test sonunda kapalı hâline geri alındı** ✅

### ⛔ Yapılmayan (Efendim'in sınırı)

**Playlist oluşturma akışı sonuna kadar götürülmedi.** Ölçüm: `manual-playlist-creator.tsx:94`
→ `POST /api/playlists/generate` gövdesinde `platforms` gidiyor ve hata mesajı
*"Playlist hiçbir platformda oluşturulamadı"* — yani bu akış listeyi **doğrudan Spotify'a
yazıyor**. "Spotify'a yazma" kırmızı çizgi olduğu için **"Oluştur" butonuna basılmadı**.
Formun tüm girdileri, önizlemesi ve buton kilidi ayrıca doğrulandı.
*(Efendim isterse ayrı onayla tek seferlik çalıştırılıp oluşan liste silinebilir.)*

### ⚠️ Kusur

**Ş-28 · Mood detayında "Spotify'a eklendi" bir buton olarak işaretlenmiş**
`/playlists/mood/gecesurus` sayfasında "Spotify'a eklendi" `<button>` etiketiyle çıkıyor ama
bir durum bildirimi — tıklanınca bir şey yapmıyor. Ekran okuyucu bunu tıklanabilir kontrol
sanır. (TUR 0'daki landing vibe kartlarıyla aynı desen.)

**Ş-29 · "Beğeniden kaldır" tek tıkla, onay ya da geri-alma yok**
Beğenilenler sayfasında her şarkının kaldır butonu var. Kodda (`library/like-button.tsx`)
`confirm` yok; "geri al" mantığı yalnızca **istek başarısız olursa** durumu düzeltmek için
(satır 51). Yani kullanıcı yanlışlıkla basarsa şarkı Spotify beğenilerinden çıkar ve geri
almanın arayüzde bir yolu yok. 2.686 şarkılık listede yanlış tıklama olasılığı düşük değil.
*(Test sırasında hiçbirine dokunulmadı.)*

---

## TUR 7 — Taste · Geçmiş · Veri ✅ TAMAMLANDI

### ✅ Çalışan

**`/taste` — bu turun en güçlü sayfası.** Kimlik anlatısı gerçekten kurulmuş:
- *"Sabah Beat Koleksiyoncusu · HİP-HOP · ZİRVE 09:00 · 2017–2026 · Güne müzikle başlarsın."*
- **Kalıcı kimlik kartı:** *"Neon Yolcusu — Kontrolü bırakıp akışa teslim oluyorsun; shuffle
  senin doğal hâlin."*
- **Kimlik kelimeleri** (DAVRANIŞ/İLİŞKİ/RİTÜEL) modal açıyor, üçü de anlamlı metin veriyor,
  ESC ile kapanıyor.
- **"ŞU AN" ve "DEĞİŞMEYENLER"** ayrımı — son dönem çaldıkların vs yıllardır yanında olanlar.
  Ürün felsefesindeki "hatırlama" fikrinin somut karşılığı.
- **KRONOTYPE:** *"Sabah Dinleyicisi · ZİRVE SAAT 09:00 · 8.802 o saatte dinleme"* + 24 saatlik dağılım.
- **TÜR DNA'sı çalışıyor:** 6 tür yüzdeleriyle listeleniyor, "detay ↓" tıklanınca açılıyor →
  *"Dinleme sayısı 50.629 · Toplam içinde payı %21.8 · Sıralaman 1. tür / 6"*, "kapat ↑"a dönüşüyor.
- **YILIN SANATÇILARI** bölümü mevcut.

**`/gecmis` — kusursuz.** Tüm kombinasyonlar ölçüldü, hepsi doğru veri getiriyor:
- **3 içerik türü:** Şarkılar / Sanatçılar (*The Midnight 334 dk*) / Albümler (*PASAJ Motive 124 dk*)
- **3 dönem:** Aylık / Yıllık (*Dance Up 421 dk*) / Tüm Zamanlar (*I Hold You 658 dk*) — üçü de farklı liste
- **2 sıralama:** Dinleme süresine göre (*123 dk*) ⇄ Çalma sayısına göre (*26 çalma*) — birim de değişiyor
- **3 sütun seçeneği:** 3/4/5 → ızgara gerçekten o kadar sütuna geçiyor (CSS `grid-template-columns` ile doğrulandı)
- 99 görsel, **kırık yok**; "Playlist oluştur" kısayolu var.

**`/data` — sağlam ve dürüst.** Platform bağlantısı, ZIP yükleme alanı (max 500 MB, tip otomatik
algılama), geçmiş yüklemeler listesi: *technical-logs 36.2 MB / 2.285 kayıt · account-data
1.3 MB / 8.316 kayıt · my_spotify_data (Kas 2017 – Haz 2026) 10.1 MB / **122.996 şarkı***.

- Üç sayfada da: **konsol hatası 0 · ağ hatası 0 · kırık görsel 0 · yatay taşma 0**.
- **Türkçe yazım temiz** — `/taste` ve `/gecmis`'te tek hata yok, İngilizce sızıntı yok.

### ⚠️ Kusur

**Ş-30 · "SPOTİFY" yazımı yanlış (`/data`)**
Başlık *"SPOTİFY DİNLEME GEÇMİŞİ"*. Spotify özel isim; Türkçe noktalı İ ile yazılmamalı —
`text-transform: uppercase` bir yerde `i`'yi `İ`'ye çeviriyor. Doğrusu "SPOTIFY".

**Ş-31 · Tür detayında `aria-expanded` güncellenmiyor**
Detay açılıp kapanıyor (görsel olarak doğru, metin "detay ↓" ⇄ "kapat ↑" değişiyor) ama
buton `aria-expanded="false"` olarak kalıyor. Ekran okuyucu bölümün açıldığını duyurmuyor.
*(`genre-dna` bileşeni.)*

---

## TUR 8 — Ayarlar & Toggle'lar ✅ TAMAMLANDI

**Kapsanan:** 6 ayar sayfası · **6 toggle'ın tamamı aç→ölç→geri al** · klavye erişimi ·
tehlikeli buton envanteri · **çıkış yap** · **yeniden giriş + süre ölçümü**.

### ✅ Çalışan

- **🎯 `/settings` toggle'ları kusursuz** (ikisi de test edildi ve geri alındı):
  - *"Gizli dinlemeleri istatistiklere dahil et"* ve *"Ortak çalma listesi eşitlemesi"*
  - `PATCH /api/settings/preferences` → **200**, yenileme sonrası **kalıcı**
  - ✅ **İkisi de eski hâline (kapalı) geri alındı**
- **🎯 `/settings/privacy` toggle'ı çalışıyor** ("Keşfedilebilir ol" test edildi):
  - `POST` → **200**, yenileme sonrası kalıcı
  - ✅ **Orijinal hâline (açık) geri alındı** — son durum `[true,true,true,true]`, testten önceki hâl
- **🎯 ÇIKIŞ YAP ÇALIŞIYOR.** `/settings` → "Çıkış yap" → `/login`'e düştü (6095ms).
  Doğrulama: çıkış sonrası `/dashboard` denendi → `/login?next=%2Fdashboard`'a atıldı.
  Oturum gerçekten sonlandırılmış.
- **🎯 Yeniden giriş: 3005ms** — TUR 1'deki 9159ms soğuk başlatmaymış, kalıcı sorun yok.
- **Gizlilik metinleri açıklayıcı ve dürüst:** *"Açıkken profilin eşleşme ve keşif akışında
  görünebilir"*, KRİTİK etiketli rızalar (Müzik verisi işleme · Zevk profili).
- **Tehlikeli butonlar doğru uyarıyor:** *"Hesabın ve tüm verin kalıcı olarak silinir.
  Bu işlem geri alınamaz."* — açık dil. *(Hiçbirine dokunulmadı.)*
- **Dış link sızıntısı YOK.** 6 ayar sayfasının hiçbirinde yabancı siteye giden link bulunamadı.
  *(Hafızadaki "Ayarlar linkleri YABANCI siteye gidiyor" bulgusu **artık geçerli değil** —
  web tarafında düzeltilmiş.)*
- Yatay taşma **yok**, konsol hatası **yok**.

### ⚠️ Kusur

**~~Ş-32 · Gizlilik toggle'ları kullanılamıyor~~ → YANLIŞ POZİTİF, İPTAL**
İlk ölçümde 4 toggle'ın 3'ü tepkisiz göründü. **Sonradan kesin doğrulandı: hepsi tam çalışıyor.**
Sebep: kritik rızaları kapatmak `window.confirm` açıyor (`privacy-client.tsx:87-92`) ve
otomasyon dialog'ları varsayılan olarak reddediyordu — yani toggle değil, **koruma** devredeydi.
*Kanıt (2026-08-14):* confirm reddedilince durum değişmedi; kabul edilince `POST → 200`,
*"Rıza tercihi güncellendi."* toast'ı, yenileme sonrası kalıcı; sonra geri alındı.
Uyarı metni de açık: *"Bunu kapatırsan müzik verin işlenmez; zevk profili, öneriler ve
eşleşme çalışmaz."* **Bu bir kusur değil, iyi tasarım.**
*Kalan tek gerçek gözlem:* `Toggle` bileşeninin tıklama hedefi 51×31 — mobilde 44px yüksekliğin
altında (bkz. Ş-36).

**Ş-33 · `/settings/automations` aslında `/playlists/create` sayfası**
`/settings/automations` adresine gidince h1 *"Playlist oluştur"* çıkıyor — ayarlar bağlamında
otomasyon yönetimi (mevcut kuralları görme/düzenleme/silme) yok, aynı oluşturma formu
gösteriliyor. Ayarlar menüsünden gelen kullanıcı için kafa karıştırıcı.

**Ş-34 · `/settings/export` başlığı işlevini yanlış anlatıyor**
Başlık *"Veri İçe Aktarma"* ve içerik ZIP **yükleme** — yani **içe aktarma**. Oysa URL
`/export` ve ayarlar sayfasındaki buton *"Verilerimi talep et"* (KVKK **dışa** aktarma).
İki ayrı işlev aynı adreste karışmış; kullanıcı "verilerimi indireceğim" diye gelip
"yükleme" ekranı buluyor.

---

## TUR 9 — Mobil web (390px / iPhone 13) ✅ TAMAMLANDI

**Kapsanan:** 19 sayfa · yatay taşma taraması · dokunma hedefleri · recap destesi + **swipe** ·
alt navigasyon.

### ✅ Çalışan — mobil beklentinin üstünde

- **🎉 YATAY SCROLL YOK — 19/19 sayfa.** Her sayfada `scrollWidth == clientWidth == 390`.
  *Efendim'in kırmızı çizgisi mobilde tamamen korunmuş.*
  (landing · pricing · help · blog · dashboard · recap listesi · recap destesi · journey ·
  profile · başkasının profili · social · playlists · liked · mood · taste · gecmis · data ·
  settings · privacy)
- **Kırık görsel 0 · konsol hatası 0 · ağ hatası 0** — 19 sayfanın hiçbirinde.
- **🎯 Recap destesi mobilde kusursuz:** kart kart gezildi, **dikey ve yatay scroll yok**,
  10 nokta göstergesi + ileri/geri butonları çalışıyor, **swipe (dokunmatik kaydırma) çalışıyor**.
- **Alt navigasyon doğru:** 5 sekme (Listeler · Recap · Ana Sayfa · Sosyal · Geçmiş),
  390×75px, okunmamış rozeti görünüyor, aktif sekme işaretli.
- **İçerik mobilde kaybolmuyor:** journey 3063 · gecmis 3504 · playlists 2997 karakter —
  masaüstüyle aynı zenginlik.
- Karşılama saate göre değişiyor ("Günaydın" → "İyi günler").

### ⚠️ Kusur

**Ş-35 · Alt navigasyon yarı saydam, altındaki içerik okunuyor**
Dashboard'da alt nav şeridinin arkasından "Nightcall / Kavinsky" yazısı ve albüm kapağı
görünüyor; nav etiketleriyle (Listeler, Recap…) üst üste biniyor. Blur/opaklık yeterli değil.

**Ş-36 · Üst çubuk ikonları 40×40 (44px altında)**
Bildirim zili, ayarlar dişlisi ve avatar `40x40` — Apple'ın 44×44 minimum dokunma hedefi
kuralının altında. Üç sayfada da aynı (dashboard, liked, taste).
*Not: taramada çıkan diğer "44px altı" öğelerin çoğu **yanlış pozitif** — şarkı adı metin
linkleri (224×21, 246×21) satır yüksekliği kadar; gerçek dokunma alanı satırın tamamı.
Gerçek sorun yalnızca bu 3 ikon.*

---
