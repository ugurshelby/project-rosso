# Mobil APK — Ekran Görüntüsü Denetimi (Jarvis bulguları)

> **Tarih:** 2026-08-09 · **Kaynak:** Efendim'in APK turu, 52 ekran görüntüsü
> `lighthouse/app-gorsel-denetim/09-08-26/` (23:11 – 23:20, `com.rosso.mobile`)
>
> **Yöntem:** Önce yalnız görüntülere bakıp bulgu çıkardım, **sonra** her
> bulgunun kök nedenini kodda doğruladım. Efendim'in kendi raporunu bu
> belge yazıldıktan **sonra** okudum — bulgular bağımsız.
>
> ⚠ Bu belge **teşhis**tir, çözüm listesi değil. Uygulama maddeleri
> `docs/plans/mobil-app-yeniden-kurulum-plani.md`'ye işlenir.

---

## 0. Özet — 4 kök neden, 20+ belirti

Yüzeyde onlarca ayrı hata gibi görünen şey, **dört kök nedene** iniyor:

| # | Kök neden | Kaç ekranı bozuyor | Sınıf |
|---|---|---|---|
| **K1** | Recap kartlarında `fontSize` sabit, **`adjustsFontSizeToFit` yok** | 12 story kartının en az 5'i | 🔴 Kritik |
| **K2** | `WEB_BASE` APK'da **tanımsız** (`eas.json`'da `env` bloğu yok) | Ayarlar'ın 5 girişi + KVKK | 🔴 Kritik |
| **K3** | Journey hero'da `scrim` **JSX'te içerikten sonra** → sahneyi örtüyor | Journey açılışı | 🟠 Yüksek |
| **K4** | Paket bekleyen yüzeyler "hazırlanıyor" diyor ama **veri zaten var** | Listeler'in 3 girişi | 🟠 Yüksek |

**Tek cümle:** Uygulama çalışıyor ve hızlı; kırılan şey **metin ölçekleme,
dış bağlantı yapılandırması ve boş-durum mantığı** — üçü de yapısal, üçü de
tek tek ekran düzeltmesiyle değil, kaynağından çözülür.

---

## 1. 🔴 K1 — Recap story kartlarında metin kırpılması

### Belirti (görüntülerden)

| Kart | Ekranda görünen | Olması gereken |
|---|---|---|
| 1/12 kapak | `JULY 2026` başlığı **yatay kırpık**, harflerin üstü/altı kesik | Tam görünür |
| 2/12 | `4.780` sayısının **üst yarısı yok** | Tam görünür |
| 2/12 | `ŞARK` + alt satırda tek başına `I` — **"ŞARKI" ikiye bölünmüş** | Tek satır |
| 10/12 | `SEHRIME BOMBALAR` — Türkçe **Ş/İ kaybı** + kırpılma | `ŞEHRİME BOMBALAR` |
| 12/12 | `Uğur Acıelma` plaka içinde sıkışık | Nefes payı |

### Kök neden (kodda doğrulandı)

```
components/recap/cards/*  →  fontSize ≥ 30 olan 11 stil
                             adjustsFontSizeToFit kullanımı: 0
                             numberOfLines kullanımı: 3
```

En büyükleri: `streak-card` **96px**, `cover-card` **64px**,
`manifesto-card` **60px**, `obsession-card` **48px**, `discovery-card` **42px**.

React Native'de `Text` **kendiliğinden küçülmez**. Sabit `fontSize` + dar
ekran = kırpılma. Web'de `clamp()` bu işi yapıyordu; mobil porta o mekanizma
**hiç taşınmamış**.

> ⚠ Bu, `TabBar`'ın zaten doğru yaptığı şeyin ta kendisi: orada
> `adjustsFontSizeToFit` var (mobil tarama dersi, 2026-08-08). Recap kartları
> o dersi almamış.

### Neden `numberOfLines` tek başına yetmez

`numberOfLines={1}` kırpılmayı **ellipsis'e çevirir** — ama recap kart
prensipleri **ellipsis'i yasaklıyor** (`recap-kart-tasarim-prensipleri`).
Doğru çözüm `adjustsFontSizeToFit` + `minimumFontScale`.

---

## 2. 🔴 K2 — "Web'de açılır" bağlantılarının tamamı ölü

### Belirti

Ayarlar → *Kişisel Bilgiler* / *Tercihler* / *Verilerimi indir* / *Yardım
merkezi* / *Gizlilik politikası* → **"Bağlantı açılamadı — Cihazında bu
adresi açabilecek bir tarayıcı bulunamadı."**

Efendim'in cihazında tarayıcı **var**. Mesaj yanıltıcı.

### Kök neden (kodda doğrulandı)

```
SettingsScreen.tsx:44
  process.env.EXPO_PUBLIC_WEB_BASE ?? extra.webBase ?? ''
                                                      ↑ APK'da BURASI

eas.json          → hiçbir profilde `env` bloğu YOK
app.json `extra`  → yalnız `eas.projectId`; `webBase` YOK
```

`WEB_BASE = ''` olunca `canOpenURL('')` **false** dönüyor ve kod dürüstçe
"açamadım" diyor. Yani **kod doğru davranıyor, yapılandırma eksik.**

⚠ Ders (yeni): *Bundle'ın derlenmesi env'in geldiği anlamına gelmez.* `dev`
ortamında `.env` okunuyordu, EAS build'de okunmuyor — ikisi **farklı env
kaynağı**. Bu, "cron'da çalışıyor ≠ güvenli" dersinin mobil karşılığı.

### İkincil kusur

Hata metni kullanıcıyı **yanlış yere bakmaya** yönlendiriyor ("tarayıcın
yok"). Gerçek sebep yapılandırma. Mesaj dürüst olmalı.

---

## 3. 🟠 K3 — Journey açılışı örtülü

### Belirti

Journey ekranı (`23:14:56`): kimlik kartı, eşlik mozaiği ve "Journey"
başlığı **soluk bir perdenin altında**; eşlik karoları neredeyse görünmez.
Web'deki aynı sahne parlak ve katmanlı.

### Kök neden (kodda doğrulandı)

`components/journey/journey-hero.tsx`:

```jsx
<View style={styles.stage}> … kimlik kartı + başlık … </View>

<View style={styles.scrim} />      ← absoluteFill, İÇERİKTEN SONRA
```

React Native'de sonra gelen kardeş **üstte** boyanır. `rgba(10,9,16,0.42)`
bir scrim, korumak istediği içeriğin **üzerine** düşüyor.

Scrim'in işi arka plan sanatını bastırmak; şu an sahneyi bastırıyor.
Doğru yer: art katmanı ile `stage` **arasında**.

---

## 4. 🟠 K4 — "Hazırlanıyor" diyen ama verisi olan yüzeyler

### Belirti

| Ekran | Gösterdiği | Gerçek |
|---|---|---|
| Listeler → **Create** | "Playlist oluştur + otomasyonlar hazırlanıyor… birkaç saat sürebilir" | Kullanıcının **113 listesi** var |
| Listeler → **Mood** | "Anlar (mood listeleri) hazırlanıyor…" | — |
| Listeler → **Liked** | "Beğenilen şarkılar hazırlanıyor…" | Web'de beğeniler **çalışıyor** |

Aynı ekranın üst şeridinde **"113 Liste · 5.685 Şarkı"** yazıyor. Yani UI
kendi kendisiyle çelişiyor: veri var diyor, sonra "veri yok" ekranı basıyor.

### Kök neden (hipotez — ölçülmeli)

Bu üç yüzey büyük olasılıkla **komponent paketi** (`*_pkg`) tazeliğine
bakıyor ve paket yoksa "hazırlanıyor" diyor. Ama:

- `Create` bir **eylem** yüzeyi — paketle ilgisi olmamalı
- `Liked` web'de çalışıyor → veri kaynağı var, mobil **okumuyor**

⚠ **Ölçmeden düzeltme yok.** Bu, "yazılıyor ama okunmuyor" hatasının
(4 kırık dersi) beşinci vakası olabilir. Plan maddesi önce **ölçüm** demeli.

---

## 5. Orta öncelikli bulgular

### 5.1 Ana Sayfa — dönem süzgeci **hiçbir şeyi değiştirmiyor**

Haftalık / Aylık / Yıllık / Tüm Zamanlar sekmelerinin **dördünde de** aynı
5 şarkı, **aynı çalma sayılarıyla**:

```
Olman Gerekli 249 · Vazgeçtim Senden 235 · Ay 225 · Ya Yoksan 209 · HANIMEFENDİ 199
```

Üstelik başlıklar değişiyor ("1 Ağu – 8 Ağu", "Ağustos 2026", "2026") —
yani **etiket dönüyor, sorgu dönmüyor**.

🔴 Bu bir **veri doğruluğu** hatası, kozmetik değil. Haftalık listede 249
çalma matematiksel olarak imkânsız.

> Not: Geçmiş sekmesinde aynı süzgeç **doğru çalışıyor** (Ay/Yıl/Tümü farklı
> sonuç veriyor). Yani kırık olan Ana Sayfa'nın kendi çağrısı.

### 5.2 Recap arşivi — 2026 yıllık kartı boş vaat

"2026 recap'in yıl tamamlandığında hazırlanacak" — doğru bir mesaj ama
**kart görseli yok**, diğer tüm kartlarda var. Görsel tutarsızlığı.

### 5.3 Sosyal — "Şimdilik öneri yok" ile dolu eşleşme çelişkisi

Eşleşme sekmesinde **1 eşleşme kartı var** (Deniz Özkan %58) ama hemen
altında "Şimdilik öneri yok · Zevk profilin olgunlaştıkça…" yazıyor.
Kullanıcı profili olgun (4.669 saat, 8.347 şarkı). Mesaj yanlış.

⚠ Hafızadaki ölçüm bunu doğruluyor: eşleşme motoru **gerçek kullanıcıyı
atlıyor**, slotların hepsi test profili. Deniz/Zeynep/Gizem/Nazlı/Melis
hepsi fixture.

### 5.4 Sohbet ekranı — yatay kayma

Melis Öztürk sohbeti (`23:18:45`): solda **"…etler" sekme şeridi parçası**
ve sağda mor bir blok görünüyor — ekran yatay olarak kaymış durumda.
Sohbete girişte bir geçiş/layout hatası.

🚫 Yatay scroll yasak (bağlayıcı kural).

### 5.5 Ayarlar — sürüm etiketi

"Rosso 0.1.0" — APK dağıtımı başladıysa sürümleme stratejisi netleşmeli.

---

## 6. İyi çalışan yüzeyler (regresyon koruması)

Bunlar bozulmamalı — düzeltme turlarında referans alınacak:

- ✅ **Ana Sayfa üst şeridi** — avatar/⚙/🔔 sırası doğru, dokunma alanları rahat
- ✅ **Geçmiş** — 3 kademeli süzgeç (tür/dönem/ölçü) **doğru çalışıyor**,
  ızgara düzeni temiz, kapaklar dolu
- ✅ **Playlist detayı** (Nowadays) — 30 şarkı, süreler, kapaklar, açıklama
- ✅ **Journey Yıllar** — yıl kartları, tür rozeti, keşif yüzdesi, mozaik
- ✅ **Taste / Müzik Zevkin** — DNA çubukları, saat dağılımı, platform payı
- ✅ **Onboarding 3 adım + auth ekranları** — tutarlı, sakin
- ✅ **TabBar** — 5 sekme, taşma yok, etiketler tam (`adjustsFontSizeToFit` var)

---

## 7. Sınıflandırma — plana nasıl girmeli

| Öncelik | Bulgu | Neden bu öncelik |
|---|---|---|
| **P0** | K1 metin kırpılması | Ürünün imza yüzeyi (Recap) okunamıyor |
| **P0** | K2 ölü web bağlantıları | Kullanıcı KVKK/profil/yardıma **erişemiyor** |
| **P0** | 5.1 dönem süzgeci | **Yanlış veri gösteriyor** — güven kırıcı |
| **P1** | K3 Journey scrim | Sinematik vaadi düşüyor |
| **P1** | K4 sahte "hazırlanıyor" | Var olan içerik gizleniyor |
| **P1** | 5.4 sohbet yatay kayma | Bağlayıcı kural ihlali |
| **P2** | 5.3 sosyal çelişkili boş durum | Metin/mantık |
| **P2** | 5.2 arşiv kart görseli | Görsel tutarlılık |

---

## 8. Ölçülmemiş — iddia etmiyorum

Dürüstlük payı: aşağıdakileri **görüntüden çıkaramam**, plan bunları
"önce ölç" maddesi olarak taşımalı:

- K4'ün gerçek kök nedeni (paket mi, RLS mi, okuma yolu mu)
- 5.1'in hangi katmanda kırıldığı (RPC parametresi mi, önbellek mi)
- Erişilebilirlik: ekran okuyucu turu yapılmadı
- Performans: Efendim "sorun yaşamadım" dedi — ölçüm yok, **iddia da yok**
