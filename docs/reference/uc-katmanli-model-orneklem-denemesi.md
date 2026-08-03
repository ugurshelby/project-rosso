# Üç katmanlı model — örneklem denemesi

> ⚠ **Ölçüm tarihi: 2026-08-03.** §6.1 gereği bu sayfadaki sayılar dondurulmuş
> ölçümdür. Karar anında yeniden ölç. Belge nereye bakacağını söyler,
> ne bulacağını değil.
>
> Öncülü: [`sarki-karakteri-dis-kaynak-olcumu.md`](sarki-karakteri-dis-kaynak-olcumu.md)
> (dış kaynak kapsama ölçümü, 2026-08-01)

---

## 1. Amaç

Efendim'in kararı: üç katmanlı modeli **gerçek bir örneklemde** dene.
Soru "veri var mı" değil — o zaten ölçüldü. Soru şu:

> **Ürettiğimiz anlam nerede iyileştirilebilir, hangi YENİ anlam doğar?**

## 2. Örneklem

| | |
|---|---|
| Kullanıcı | `holocraftai@gmail.com` (Efendim) |
| Kapsam | top 100 şarkı · top 20 sanatçı · top 20 albüm |
| Veri | 124.364 çalma · 2017-11-03 → 2026-08-03 (**8,7 yıl**) |
| Kaynak | ZIP 122.996 (%98,9) + canlı API 1.368 |
| Top 100'ün payı | 15.084 çalma · 656,5 saat |

Örneklem `smp_track` / `smp_artist` / `smp_album` tablolarına **donduruldu**;
tüm ölçümler aynı sabit listeye bakar (tekrar üretilebilirlik).

---

## 3. Yöntem

Her katman ayrı ölçülür, sonra **birbirine karşı** sınanır. Bir katmanın
değeri tek başına ne söylediğiyle değil, **diğerinin söyleyemediğiyle** ölçülür.

| Katman | Kaynak | Sınama |
|---|---|---|
| 1 — Kimlik | iTunes/Deezer/MB türü, yıl, albüm | kapsama oranı |
| 2 — Komşuluk | Last.fm benzerlik grafiği | **kendi ağımızla örtüşme** |
| 3 — Davranış | `play_events` | ayırt edicilik (sapma var mı) |

---

## 4. Bulgular

### 4.1 🔴 Last.fm, kullanıcının gerçek yakınlığının %83'ünü görmüyor

Katman 2'nin **kritik sınavı**. Kendi ardışıklık ağımızdan (art arda ≤10 dk
içinde çalan çiftler) en güçlü 12 sanatçı bağlantısını çıkardım, sonra
Last.fm'e "bunlar benzer mi" diye sordum.

| Bizim ağ (geçiş) | Last.fm ne dedi |
|---|---|
| Mavi ↔ Motive (93) | ✗ bağlantı yok |
| Elyas & Taha ↔ Taha (64) | ✗ bağlantı yok |
| Madrigal ↔ Mavi Gri (53) | ✓ match 0.62 |
| Chef Bi ↔ Kiofly (52) | ✗ bağlantı yok |
| Dest ↔ Elyas & Taha (44) | ✗ bağlantı yok |
| Cult352 ↔ Kiofly (44) | ✗ bağlantı yok |
| Mavi ↔ Mavi Gri (32) | ✗ bağlantı yok |
| Chef Bi ↔ Cult352 (31) | ✗ bağlantı yok |
| Ati242 ↔ Elyas & Taha (30) | ✗ bağlantı yok |
| Elyas & Taha ↔ Mavi Gri (29) | ✗ bağlantı yok |
| Dedublüman ↔ Mavi Gri (27) | ✓ match 0.74 |
| Kiofly ↔ Skylark (23) | ✗ bağlantı yok |

**Örtüşen 2/12. Last.fm'in kaçırdığı 10/12.**

Last.fm'in önerdiği 300 benzer sanatçının yalnız **14'ü (%4,7)** kullanıcının
top 20'sine girmiş.

**Sonuç — Katman 2'nin rolü değişti:**
Last.fm bir *yakınlık ölçer* değil, bir **keşif motorudur.** Kullanıcının
zaten dinlediğini doğrulamaz; dinlemediğini önerir. Bu bir kusur değil, farklı
bir iştir — ama modelde farklı yere konmalıdır.

> **Yakınlık = kendi ardışıklık ağımız. Keşif = Last.fm.**
> İkisi karıştırılırsa Türkçe katalogda model kör kalır.

⚠ Tek kullanıcıda ölçüldü. İkinci kullanıcıda tekrar edilmeli.

### 4.2 🟢 Ardışıklık ağı çalışıyor — ve hiç kullanılmıyor

Geçişlerin **%67,3'ü farklı sanatçılar arasında** (%32,7 aynı sanatçı içi).
Yani ağ, albüm sırasını değil **gerçek zevk komşuluğunu** yakalıyor.

Kod taraması: `co_occur|cooccur|ardisik|lead(track` → **hiçbir yerde yok.**
Bu sinyal bugün üretilmiyor.

### 4.3 🔴 Niyet ≠ tamamlanma — mevcut model ikisini karıştırıyor

`reason_start` alanı "bu çalma nasıl başladı"yı söylüyor:

| reason_start | Pay | Ort. tamamlanma |
|---|---|---|
| `trackdone` (akışta geldi) | %56,4 | %87,1 |
| `clickrow` (elle seçildi) | %21,0 | %84,2 |
| `fwdbtn` (ileri atlandı) | %13,4 | %76,6 |
| `playbtn` | %5,1 | %72,8 |

Şarkı bazında **niyet oranı** (clickrow+playbtn ÷ toplam) çok geniş dağılıyor:

| Şarkı | Niyet | Sonuna kadar |
|---|---|---|
| KARANLIK OL — Frxzbie | **%68,3** | %62,0 |
| Royalty — Egzod | %57,1 | %59,4 |
| … | | |
| Saye — Elyas & Taha | **%7,5** | %72,8 |
| Nazaran — Elyas & Taha | %9,6 | %72,8 |

**İkisi de top 100'de, ama tamamen farklı ilişkiler.** Biri aranıp bulunuyor,
diğeri akışta karşılaşılıyor ve sonuna kadar dinleniyor. Bugün ikisi de
"çok dinlenen şarkı" kutusunda.

Aynı şekilde `reason_end` "nasıl bitti"yi söylüyor: `endplay` (%10,5, tamamlanma
%40,9) = **bilinçli bırakma**, `fwdbtn` (%8,0, %43,8) = **atlama**. Farklı
davranışlar; bugün ikisi de "skip".

**Mevcut durum:** `0034_taste_behavioral_rpc` bu alanları kullanıyor — ama
**kullanıcı geneli tek oran** olarak (`v_intentionality`). Şarkı/sanatçı
bazında kırılım yok. Sinyal var, çözünürlük yok.

### 4.4 🟢 Sadakat tipolojisi ayrışıyor

Şarkı hayat eğrisi (ömür, aktif ay, zirve payı) ile:

| Tip | Şarkı | Ort. ömür | Ort. aktif ay |
|---|---|---|---|
| DEMİRBAŞ (uzun + sürekli) | 48 | 42 ay | 30 |
| DÜZENLİ | 48 | 45 ay | 25 |
| PATLAMA (tek dönem) | 2 | 21 ay | 4 |
| TAZE | 2 | 7 ay | 8 |

**Top 100'ün %96'sı demirbaş/düzenli.** Bu bir "hit avcısı" değil, biriktiren
bir dinleyici. Bu profil çıkarımı bugün hiçbir yerde yapılmıyor.

Sanatçı düzeyinde de aynı ayrım keskin (şarkı başına tekrar):

| Sanatçı | Çalma | Tekil şarkı | Şarkı başı tekrar | İlişki tipi |
|---|---|---|---|---|
| Elyas & Taha | 3.875 | 39 | **99,4** | takıntı — az şarkı, çok tekrar |
| Motive | 2.617 | 124 | **21,1** | keşif — çok şarkı, az tekrar |
| Yung Ouzo | 1.228 | 30 | 40,9 | yoğun ama dar (10 aktif ay) |

### 4.5 🟢 Keşif gecikmesi — "erken benimseyen" profili

| Çıkış → ilk dinleme | Şarkı |
|---|---|
| Aynı yıl | **50** |
| 1 yıl sonra | 23 |
| 2-3 yıl | 9 |
| 4-10 yıl | 8 |
| 10+ yıl | 3 |

%50'si çıktığı yıl yakalanmış. Kullanılabilir bir kimlik ifadesi; bugün yok.

### 4.6 Kapsama — örneklemde Katman 1

| Alan | Kapsama |
|---|---|
| Albüm · ISRC · çıkış yılı | %93 |
| Tür | %85 |

Tür dağılımı (çalma ağırlıklı): hip-hop %23,9 · pop %20,6 · alternatif %12,5 ·
rock %9,4 · elektronik %9,4.
Dönem: 2019-2021 %42,1 · 2022+ %39,1 → **%81 son 7 yıl.**

Etiket kapsaması (Last.fm, ≥20 count): 17/20 sanatçıda etiket var ama
**ortalama 2,6 etiket**; Elyas & Taha, Fredd, Chef Bi'de hiç yok.
2026-08-01 bulgusu doğrulandı.

---

## 5. Ne iyileşir, ne yeni doğar

### İyileştirme — mevcut özelliklerin çözünürlüğü

| # | Bugün | Öneri |
|---|---|---|
| 1 | `taste_behavioral`: niyet = kullanıcı geneli tek oran | **şarkı + sanatçı bazında** niyet skoru |
| 2 | `compute_user_track_weights`: `trackdone` → 1.0 | `endplay` ile `fwdbtn` ayrı ağırlık — bırakma ≠ atlama |
| 3 | "En çok dinlenen" tek liste | **niyetle** ve **akışta** ayrı listeler |
| 4 | Tür = düz etiket listesi | ardışıklık kümeleri ile **doğrulanmış** tür |

### Yeni — bugün üretilmeyen anlam

| # | Özellik | Dayanak |
|---|---|---|
| A | **Zevk komşuluk ağı** — kullanıcının kendi sanatçı haritası | §4.2 (%67,3 sanatçılar arası) |
| B | **Şarkı ilişki tipi** — "aradığın" / "denk geldiğin" | §4.3 (niyet %7 ↔ %68) |
| C | **Sadakat tipolojisi** — demirbaş/patlama/geri dönen/taze | §4.4 |
| D | **Sanatçı ilişki tipi** — takıntı ↔ keşif | §4.4 (99,4 ↔ 21,1) |
| E | **Keşif gecikmesi** — erken benimseyen ↔ arşivci | §4.5 |
| F | **Köprü sanatçılar** — iki kümeyi bağlayanlar | §4.2 ağ yapısı |

Hiçbiri yeni dış kaynak istemiyor. Hepsi **elimizdeki veriden** çıkıyor.

---

## 6. Kalite ve güvenlik standardı

| # | Kural |
|---|---|
| 1 | Ardışıklık penceresi (≤10 dk) bir **varsayım**; ikinci kullanıcıda duyarlılık sınanmalı |
| 2 | `incognito_mode = false` süzgeci **her** davranış sorgusunda (mevcut RPC'ler uyguluyor) |
| 3 | Bu sinyaller pahalı → §komponent paketleri mimarisi: cron üretir, UI hesaplamaz |
| 4 | NULL ≠ 0. Niyet skoru yalnız `reason_start` **dolu** kayıtlarda; API verisinde bu alan YOK → yalnız ZIP (Faz 3+) |
| 5 | Tek kullanıcıda ölçüldü — genelleme için ikinci örneklem şart (§4.1) |
| 6 | §4.3 — kullanıcı listesi çıkarılacaksa DB-taraflı `DISTINCT` RPC |

---

## 7. Yöntem — tekrar üretilebilirlik

1. Örneklemi dondur (`smp_track`/`smp_artist`/`smp_album`)
2. Katman 3: tamamlanma · skip · shuffle · niyet · süreklilik · zirve payı
3. Katman 1: tür · yıl · dönem · keşif gecikmesi (kapsama oranıyla birlikte)
4. Ardışıklık: `lead()` + ≤10 dk penceresi → sanatçı çiftleri
5. Katman 2: Last.fm `artist.getsimilar` + `gettoptags` (§4.2 gereği 250 ms geçit)
6. **Kıyas:** Last.fm ağı ↔ kendi ağımız — örtüşme oranı
7. Kod taraması: sinyal bugün üretiliyor mu?

Ölçüm betikleri geçici (scratchpad); yöntem yukarıdaki adımlarda korunur.
