# UI Referans Analizi — Faz 3

> Tarih: 2026-07-10 · Referanslar: makromusic · stats.fm · Spotify Wrapped · Bumble  
> Otorite: `kimlik-ve-ilkeler.md` · `konumlandirma-ve-narratif.md` · Faz 2 çıktıları
>
> **Tam ekran envanteri ve Rosso çıkarım otoritesi:** [`docs/design/references/ui-referans-ekran-spec.md`](../design/referans/ui-referans-ekran-spec.md)
>
> **İlke:** Referanslar ilham ve iyileştirme fikri içindir; Rosso tasarım felsefesi ve özgünlük korunur (spec §0.1).

## Kaynak durumu

| Kaynak | İncelenen ekran | Yöntem |
|---|---|---|
| stats.fm | ~32 ekran (4 paket) | Efendim PNG + oturum analizi |
| makromusic | 16 ekran (2 paket) | Efendim PNG + oturum analizi |
| Spotify | 11 görsel grubu (Wrapped + platform) | Efendim PNG + oturum analizi |
| Bumble | 0 | Literatür (görsel sağlanmadı) |

`rosso-landing-page-redesign-spec/` projede **yok**; çelişki kontrolü atlandı.

---

## 1. makromusic

### Ne işe yarıyor? (ekran görüntüsü yok — literatür/ürün bilgisi)

| Bölüm | Örnek metin / kalıp | Neden işe yarıyor |
|---|---|---|
| Uyumluluk kartı | Sanatçı kolajı + “bu sanatçıları da dinliyorsunuz” | Müziği flört cümlesinden önce konuşur; ortak zemin somut |
| Profil kartı | Favori sanatçı/şarkı görselleri, son dinlenen, platform rozeti | Kimlik müzik artefaktlarıyla okunur — biyografi değil |
| Profile Answers | “Utanarak sevdiğim şarkı…” gibi kısa prompt'lar | Kişisel ama skor değil; sohbet kıvılcımı |
| Profile Strength | “Profilin %72 tamamlandı” | Nazik tamamlama ipucu; baskı değil |
| Keşif filtreleri | “Near me”, “Most listenings” | Bağlam verir; boş kaydırmayı keser |

### Rosso'ya özel çıkarım (kopyalama yok)

- **Alınır:** Müzik-merkezli kimlik dili; prompt'lar; sanatçı kolajı fikri (Discover gelecek faz).
- **Alınmaz:** Dating/boost/superlike/token dili; boy/sigara/alkol alanları; anlık “aynı şarkıyı dinliyorsunuz” (canlı now-playing yok).
- **Landing:** Paylaşım ve profil özelliklerinde “skor/eşleşme yüzdesi” yerine **kimlik kelimeleri + recap kartı** vurgusu.
- **Pricing:** Sosyal keşif ayrı katman olacak (`konumlandirma-ve-narratif.md` §8) — fiyat sayfasında flört paketi gibi sunulmaz.

### Uygulama

| Dosya | Değişiklik |
|---|---|
| `page.tsx` | Paylaşım kartı: kimlik kartı + hikâye formatı dili |

### Ertelenen (onay / gelecek faz)

- Sanatçı-merkezli keşif hero'su → Discover redesign spec'i bekler.
- Profile Strength % → profil sayfası kapsamı, landing değil.

---

## 2. stats.fm (Spotistats)

### Ne işe yarıyor? (ekran görüntüsü yok — literatür/ürün bilgisi)

| Bölüm | Örnek metin / kalıp | Neden işe yarıyor |
|---|---|---|
| Dashboard hero | “12.847 dakika · bu ay” | Tek güçlü sayı; tabular, iddiasız |
| Derinlik sekmeleri | Sanatçı / albüm / şarkı / tür kırılımı | “Ne dinledin” sorusuna katmanlı cevap |
| Karşılaştırma | Arkadaş veya küresel ortalama | Sosyal kanıt — **Rosso ile çelişir** (kıyas yok ilkesi) |
| Premium duvarı | “Tüm zamanlar geçmişi” ücretli | Değer net: derinlik ve süreklilik için ödeme |

### Rosso'ya özel çıkarım

- **Alınır:** Sayıların sakin otoritesi; “derinlik = güven” hissi; sürekli erişim (Wrapped'ın tersi).
- **Alınmaz:** Küresel sıralama, “top %1 dinleyici”, arkadaş kıyası — `kimlik-ve-ilkeler.md` §9 kıyas yok.
- **Landing:** Dinleme profili özelliğinde **tabular doğruluk** + kimlik kelimeleri birlikte.
- **Pricing:** `konumlandirma-ve-narratif.md` value-based pricing — analitik/kimlik ücretsiz; taşıma/eşitleme Pro.

### Uygulama

| Dosya | Değişiklik |
|---|---|
| `page.tsx` | Dinleme profili kartı metni |
| `pricing/page.tsx` | Lead + plan açıklamaları (değer katmanı netliği) |

---

## 3. Spotify Wrapped

### Ne işe yarıyor? (ekran görüntüsü yok — literatür/ürün bilgisi)

| Bölüm | Örnek metin / kalıp | Neden işe yarıyor |
|---|---|---|
| Story deck | Tam ekran kartlar, kaydırarak ilerleme | Düşük bilişsel yük; paylaşım için doğal format |
| Kimlik etiketi | “Pirate”, “Night Owl” benzeri tek cümle | “Bu ben” anı — yargısız, kutlama |
| Hacim çerçeveleme | “Bu yıl X saat” + insan ölçeğine çeviri | Ham dakika + anlamlı çerçeve (39 saat gibi) |
| Karşılaştırma cümlesi | “Sen top %0,1'sin” | Hype üretir — **Rosso tonuyla çelişir** |
| Sıklık | Yılda bir kez | Aciliyet ve FOMO — Rosso süreklilik satar |

### Rosso'ya özel çıkarım

- **Alınır:** Story kartı formatı; kimlik etiketi; hacim + çerçeveleme; “işte sen buymuşsun” ama **lehine çerçeveleme** ile.
- **Alınmaz:** Top % dilimi; parti/hype tonu; tek platform sınırı gizleme.
- **Landing:** Mevcut “Wrapped bir yılı gösterir / Rosso tüm geçmişini” korunur; önizleme kartı Wrapped story dilini örnekler.
- **Ton:** `konumlandirma-ve-narratif.md` — “Wrapped bir parti, Rosso bir günlük.”

### Uygulama

| Dosya | Değişiklik |
|---|---|
| `page.tsx` | Hero açılış cümlesi (günlük vs parti); recap önizleme metni |

---

## 4. Bumble

### Ne işe yarıyor? (ekran görüntüsü yok — literatür/ürün bilgisi)

| Bölüm | Örnek metin / kalıp | Neden işe yarıyor |
|---|---|---|
| Onboarding | “Kurallarımız: saygı, güvenlik” kısa liste | Güven zemini hemen görünür |
| Profil netliği | Tek fotoğraf odak, az metin | Squint testi geçer |
| Kadın-önce mesaj | “İlk adım sende” | Kontrol hissi — Rosso'da comment/intro ile benzer felsefe |
| Premium | Özellik listesi değil “daha fazla eşleşme” | **Rosso'da kullanılmaz** — value-based farklı |

### Rosso'ya özel çıkarım

- **Alınır:** Kısa güven cümlesi; tek birincil CTA; net adım adım süreç (zaten var).
- **Alınmaz:** Flört dili, eşleşme romantizmi, “seni beğenenler” — sosyal modül dating app değil (`konumlandirma-ve-narratif.md` §6).
- **Landing:** Süreç bölümünde güven vurgusu (“güvenle bağla” zaten var).
- **Pricing:** Güven notu — veri satılmaz (`konumlandirma-ve-narratif.md` §10); gizlilik linki korunur.

### Uygulama

| Dosya | Değişiklik |
|---|---|
| `pricing/page.tsx` | Alt not: veri sahipliği tek cümle (Bumble güven netliği, flört dili olmadan) |

### Ertelenen

- Sosyal keşif için Bumble tarzı “ilk adım” metni → `/discover` lansmanında, landing'de erken vaat riski.

---

## 5. Çapraz çıkarım matrisi → Rosso dili

| Referans gücü | Rosso karşılığı | Kaçınılacak |
|---|---|---|
| Wrapped kimlik etiketi | Kimlik kelimeleri, marquee | Top %, hype |
| stats.fm derinlik | Tabular recap, taste profili | Küresel sıralama |
| makromusic ortak zemin | Gelecek: sanatçı kolajı keşif | Dating/boost dili |
| Bumble güven netliği | Gizlilik notu, güvenli bağlantı | Romantik eşleşme vaadi |

**Squint testi (landing):** Tek mesaj = “Müzik geçmişin senin; Rosso sürekli anlatır ve taşır.”  
**Squint testi (pricing):** Tek mesaj = “Alfa — analitik ücretsiz; taşıma Pro'da, şimdilik hepsi açık.”

---

## 6. Kimlik / narratif çelişkileri

| Fikir | Çelişki | Karar |
|---|---|---|
| stats.fm “arkadaşınla kıyasla” | Kıyas yok ilkesi | Raporda; **uygulanmadı** |
| makromusic anlık eşleşme | Canlı dinleme yok | Gelecek faz |
| Bumble “daha fazla eşleşme” premium | Value-based + feed yok | **uygulanmadı** |
| Wrapped “top dinleyici” | Lehine çerçeveleme | **uygulanmadı** |
| Landing redesign spec | Klasör yok | — |

---

## 7. Uygulanan metin değişiklikleri (Faz 3)

### `/` — `src/app/(marketing)/page.tsx`

- Hero: narratif açılış (“Müzik geçmişin senin. Rosso onu anlatır.”) + mevcut vaat.
- Dinleme profili: derinlik + kimlik kelimeleri (stats.fm + Wrapped).
- Recap: süreklilik + paylaşılabilir kart (Wrapped).
- Paylaşım: kimlik kartı / hikâye formatı (makromusic profil + Wrapped story).
- Önizleme kartı: kimlik etiketi çerçevesi güçlendirildi.

### Uygulama (güncel)

| Dosya | Değişiklik |
|---|---|
| `page.tsx` (landing) | Hero, recap önizleme, Wrapped vs Rosso, çalma listesi taşıma |
| `pricing/page.tsx` | Value-based, veri sahipliği notu |
| `help/page.tsx` | Platform özellikleri matrisi (stats.fm C5) |
| `spotify-export.tsx` | "dinleme kaydı" terminolojisi |

Faz 4: bkz. [`ui-sozluk.md`](ui-terim-sozlugu.md)

---

## 8. Faz 4

**Tamamlandı (2026-07-10).** Çıktı: [`ui-sozluk.md`](ui-terim-sozlugu.md)

Uygulananlar:
- Terim sözlüğü (çalma listesi, eşitleme, dinleme geçmişi vb.)
- WaveInput `htmlFor`/`id` bağlantısı
- Nav: `Çalma listeleri`
- `alt` düzeltmeleri: recap, taste, discover, messages
- Metadata başlıkları: playlists, migrate

---

## 9. Doğrulama

- `npm run type-check` — teslim kontrolünde
- `npm run lint` — teslim kontrolünde
- `npm run build` — teslim kontrolünde
- Yasak yollarda `M` değişiklik yok — `git status` ile kontrol
