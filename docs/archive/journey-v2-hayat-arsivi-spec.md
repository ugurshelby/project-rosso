# Musical Journey v2 — "Hayat Arşivi" Spec (Efendim geri bildirimi, 2026-07-14)

> **Durum:** ✅ Kararlar tamamlandı. Yarın (2026-07-15) uygulanacak.
> **Kaynak:** Efendim'in Journey v1 üzerine detaylı geri bildirimi.
> **Yön değişikliği:** Journey şu an "müzik + anket + anlatı" — hedef "hayat
> arşivi + müzik." Referans metafor: Spotify Wrapped değil, **Apple Photos
> Memories** — kullanıcı istatistik görmeye değil, kendi hayatını yeniden
> ziyaret etmeye gelmeli.

---

## 0. Efendim'in Genel Değerlendirmesi (özet)

- **En güçlü 3 şey (korunacak, büyütülecek):** Kilit ritüeli ("bu arşiv bana
  ait" hissi), En Büyük Kırılma kartı (Journey'nin en güçlü kartı), Bugün
  kartı (geçmiş↔şimdi bağlantısı).
- **En büyük eksik:** Her yılın kendine ait bir "kapak hissi" yok — şu an
  yıl → istatistik → anket anlatısı → sonraki yıl, düz bir liste gibi.
  Olması gereken: yıllar **bölüm** gibi hissettirmeli.
- **İkinci eksik:** Kullanıcı yalnız veri görüyor, "Aa evet lan" anı
  tetiklenmiyor. Mikro başlıklar bunu tetikleyebilir.
- **Üçüncü eksik:** Timeline dikey ve yıl-merkezli. Üstte yatay, tıklanabilir
  bir zaman çizgisi + "anı-merkezli" küçük milestone'lar (örn. "İlk kez bu
  yıl 100 farklı sanatçı dinledin") eksik.
- **Odak önerisi:** Daha fazla veri eklemek değil, mevcut veriyi daha
  unutulmaz bir anlatı akışına dönüştürmek.

---

## 1. Kararlaştırılan Değişiklikler

### 1.1 Yıl Kapağı (yeni, en kritik değişiklik)

Her yılın bölümü artık bir "kapak" ile açılır — düz istatistik listesiyle
değil. Kapak içeriği:

```
2021
[Mikro başlık — büyük, kapak hissi veren tipografi]
[Ritüel rozeti — varsa, küçük chip]
[O yılın rengi/evresi — arka plan]
```

**Örnek:**
```
2022
🩵 Kendini Bulduğun Yıl     ← ritüel rozeti (varsa)
Cesur Keşifler              ← mikro başlık (milestones vibe'dan)
```

Kapağın ALTINDA (kaydırınca) mevcut içerik devam eder: istatistikler,
top şarkılar/sanatçılar, tür kırılımı, anlatı paragrafı.

### 1.2 Mikro Başlık — Kaynak Kararı

**Milestones anketinin `vibe` ekseninden üretilir.** Ritüelin 5 sabit
sorusu (kariyer zirvesi/kayboluş/buluş/aşk/içe kapanış) **yıl seçmek** için
var, başlık üretmek için değil — bu iki amaç ayrık kalıyor.

`vibe` değeri → mikro başlık eşlemesi (6 sabit, tek seçimse direkt, çoklu
seçimse blend edilebilir ama v1'de İLK seçim kullanılır — sadelik için).
**Kesinleşti (Efendim, 2. tur):** başlık "kitap bölümü adı" gibi hissetmeli
— ne teknik ("Transformation"), ne aşırı dramatik ("Hayatının En Büyük
Dönüşümü"). Kod tabanındaki 6 gerçek `vibe` değerine (bkz. `narratives.ts`,
`milestones-data.ts`) birebir eşlendi:

| `vibe` değeri (kod) | Mikro başlık (nihai) |
|---|---|
| `discovery` | Cesur Keşifler |
| `transformation` | Kendine Dönüş |
| `momentum` | Yükseliş Dönemi |
| `struggle` | Mücadele Günleri |
| `reckoning` | İçe Dönüş |
| `pause` | Sessiz Günler |

(`reckoning`in kod tabanındaki karşılığı "Yüzleşme" idi — Efendim'in
önerdiği "İçe Dönüş" ismi buraya atandı, anlamca yakın: yüzleşme zaten içe
dönük bir muhasebe anı. Kodun 6 değeri değişmedi, yalnızca kullanıcıya
görünen Türkçe metin güncellendi.)

Bir yılın milestones'ı henüz cevaplanmamışsa (bkz. §1.3) mikro başlık
gösterilmez — kapak yalnızca yıl + ritüel rozeti (varsa) + renk taşır, boş
alan bırakmaz (bottom sheet tetiklenene kadar sade kalır).

### 1.3 Ritüel Rozeti — Ayrı Katman, Kapak Üstünde

Ritüelde bir yıl bir kategoriye seçildiyse (örn. 2022 → `found_year`), o
yılın kapağında mikro başlığın ÜSTÜNDE küçük bir rozet/chip görünür:

| Ritüel kategorisi | Rozet metni |
|---|---|
| `career_peak` | Kariyer Zirven |
| `lost_year` | Kendini Kaybettiğin Yıl |
| `found_year` | Kendini Bulduğun Yıl |
| `love_year` | Aşkı Bulduğun Yıl |
| `inward_year` | İçe Döndüğün Yıl |

Bir yıl birden fazla ritüel kategorisine seçilmiş olabilir (çoklu-yıl kararı,
2026-07-14) — bu durumda **birden fazla rozet** üst üste/yan yana gösterilir
(hepsi eşit önemde, tekini seçip diğerini gizlemek bilgi kaybı olur).

**Rol ayrımı netleşti:** Ritüel = Journey'nin kapısını açar + yıla rozet
verir. Milestones = o yılın sayfasını kişiselleştirir + kapak başlığını
üretir. İki ayrı görev, iki ayrı UI anı.

### 1.4 Milestones — Ne Zaman Sorulur (yeni akış)

**Timeline içinde, yıl bazlı, ihtiyaç anında.** Milestones story-deck'ten
zaten kaldırılmıştı (önceki oturum kararı — anket recap'e ait değildi).
Yeni yeri: kullanıcı Journey timeline'ında bir yılın bölümüne **ilk kez**
girdiğinde (scroll ile görünür olduğunda veya üstteki yatay timeline'dan
tıklandığında), eğer o yılın milestones'ı cevaplanmamışsa küçük bir
**bottom sheet** açılır (4 eksen, mevcut `MILESTONE_QUESTIONS` — vibe/career/
love/social, her biri en fazla 2 seçim). Cevaplanınca kapanır, bir daha o
yıl için çıkmaz.

Bu, ritüelden tamamen ayrı bir akış — ritüel tek seferlik "kapı açma"
töreni, milestones her yıl kendi anında, dağınık, düşük sürtünmeli.

### 1.5 Timeline — Yatay, Üstte, Tıklanabilir

Şu an: dikey liste, sayfa en üstten en alta kayar, "8 yıllık arşiv" hissi
ilk saniyede gelmiyor.

Yeni: sayfanın en üstünde **yatay bir zaman çizgisi** — soldan sağa yıllar,
her yıl bir nokta/segment, kullanıcı bir yıla tıklayınca sayfa o yılın
bölümüne kayar (mevcut `IntersectionObserver` + `scrollIntoView` altyapısı
zaten var, `rail` navigasyonu — bu, o navigasyonun dikey-sağ-kenar yerine
yatay-üst konuma taşınması + görsel olarak "8 yıl, uçtan uca" hissi veren
bir çizgi tasarımı).

```
2017 ●────●────●────●────●────●────●────● 2026
```

### 1.6 Anı-Merkezli Mikro Milestone'lar (yeni, küçük ölçekli)

Yıl bölümlerinin arasına, büyük kartlardan bağımsız, küçük tek-cümlelik
"an" vurguları eklenir — örn. "İlk kez bu yıl 100 farklı sanatçı dinledin."
Bunlar **AI gerektirmez**, mevcut yıllık sinyallerden (discovery_rate,
newArtistCount, isBreakpoint) deterministik eşiklerle üretilir (örn.
`newArtistCount >= 100` → bu cümle tetiklenir). V1 kapsamında 2-3 sabit
eşik/şablonla başlanabilir, genişletilebilir bir liste olarak tasarlanır.

### 1.7 En Büyük Kırılma — Büyütme

Zaten "en güçlü kart" olarak onaylandı. Büyütme yönü: kırılmanın timeline
üzerinde bir GEÇİŞ ANI olarak da görünmesi — iki yıl arasına "🔥 Burada bir
şey değişti" gibi bir ara-işaret eklenmesi (mevcut kart korunur, ayrıca
timeline'da da bir görsel iz bırakır). Görsel detay uygulama oturumunda
netleşecek (kart zaten glassmorphism ile güçlendirilmişti, bu oturumda).

### 1.8 Renk = Faz, Tür Değil (mevcut karar, DEĞİŞMİYOR)

Efendim bu kararı özellikle onayladı: "Rock, Rock, Rock, Rock, Rock" gibi
5 yıl aynı renk olma riskini önlüyor. Zaten mevcut sistem (`journey/palette.ts`,
evre/pozisyon bazlı) bu ilkeyle uyumlu, değişiklik gerekmiyor.

---

## 2. Rol Ayrımı — Netleşen Zihin Haritası

| Katman | Görevi | Ne zaman devreye girer |
|---|---|---|
| **Ritüel** (5 soru) | Kilidi açar + seçilen yıllara rozet verir | Bir kez, ilk kilit açılışında |
| **Milestones** (4 eksen) | O yılın kapak başlığını üretir + anlatıyı besler | Yıl bazlı, timeline'da o yıla ilk girildiğinde |
| **Timeline** (yatay) | "8 yıllık arşiv" hissini ilk saniyede verir | Sayfa her açıldığında, üstte sabit |
| **Kapak** (yeni) | Yılı bir bölüm gibi hissettirir | Her yıl bölümünün başında |
| **Mikro milestone** (yeni) | "Aa evet lan" anını tetikler | Yıl içeriğine serpiştirilmiş, deterministik eşik |

---

## 3. Teknik Notlar (uygulama oturumu için)

- **Mikro başlık eşlemesi** (§1.2) — nihai 6 metin kesinleşti (2. tur),
  statik bir sabit tablo olarak `narratives.ts` yanına eklenir, LLM/AI yok.
- **Çoklu ritüel rozeti** (bir yıl 2+ kategoriye seçilebilir) UI'da yer
  kaplayabilir — kaç rozet üst üste sığar, tasarım oturumunda netleşir.
- **Milestones bottom sheet tetikleme mantığı** — "ilk kez görünür olduğunda"
  IntersectionObserver ile mi, yoksa yalnızca timeline tıklamasıyla mı
  tetiklenecek (scroll ile pasif kaydırmada da mı açılsın, yoksa yalnız
  aktif seçimde mi) — küçük bir UX detayı, uygulama oturumunda karar.
- **Kırılma-timeline entegrasyonu** (§1.7) — görsel tasarım netleşmemiş,
  uygulama oturumunda mockup/karar gerekiyor.

---

## 4. V1 Kapsamı (yarın uygulanacak)

Tüm 8 madde (§1.1–1.8) birlikte uygulanabilir boyutta — Recap v2'nin aksine
burada büyük bir "kademeli faz" ayrımına gerek yok, çünkü:
- Kapak (1.1), mikro başlık (1.2), ritüel rozeti (1.3) aynı bileşenin
  parçaları (JourneyView'ın yıl-başlığı bölümü).
- Milestones'ın yeni tetik konumu (1.4) mevcut anket UI'sini taşımak,
  yeni veri modeli gerektirmiyor.
- Timeline'ın yatay hale gelmesi (1.5) mevcut `rail` navigasyonunun yeniden
  konumlandırılması, yeni RPC gerektirmiyor.
- Mikro milestone'lar (1.6) mevcut yıllık sinyallerden (zaten `getJourneyYears`
  RPC'sinde var) deterministik şablon.

Tek büyük belirsizlik §3'teki küçük onay noktaları — bunlar netleşince
uygulama tek oturumda mümkün.
