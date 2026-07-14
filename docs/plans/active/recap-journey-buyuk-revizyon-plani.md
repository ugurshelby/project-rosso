# Recap & Journey — Büyük Revizyon Planı (2026-07-14 karar turu)

> **Kaynak:** `docs/recap&journey-redesign.md` (ChatGPT+Gemini+Claude üç model
> geri bildirimi) + Jarvis kod doğrulaması + Efendim'in 18 karar noktasından
> verdiği seçimler (Artifact karar raporu, 2026-07-14) + 2 ek netleştirme sorusu.
> **Durum:** ✅ UYGULANDI (2026-07-14, tam yetki ile tek oturumda) — journey
> ritüeli, recap kart revizyonları, tür→palet sistemi, Instagram Stories
> navigasyonu, tam ekran, backend düzeltmeleri (Eklektik/SESSİZLİK/anlatı
> hafızası) canlıya işlendi. **İstisna: 9:16 export/paylaşım (Karar #12)
> KAPSAM DIŞI bırakıldı** — gerçek görsel export (`html2canvas` benzeri yeni
> bir npm bağımlılığı gerektiriyor, project rules §5 "bağımlılık güncellemesi onay
> gerektirir" kuralı) — mevcut "çok yakında" toast'ı korunuyor, ayrı bir işe
> bırakıldı.
> **Hazırlayan:** Jarvis, 2026-07-14.

---

## 0. Efendim'in Kararları — Özet Tablo

| # | Konu | Karar |
|---|---|---|
| 1 | Wrapped vs Günlük | **B** — Recap kutlama anı kalır (Wrapped enerjisi); Journey ayrı "arşiv" modu |
| 2 | Journey anlatı tekrarı | **A + C** — modül hafızası/anti-tekrar EKLE, ayrıca metinleri 3-4 cümleye kısalt |
| 3 | Recap veri tekrarı | **A** — Kapanış kartından sayılar tamamen kalkar, yalnız tek cümle + vibe görseli |
| 4 | SESSİZLİK etiketi | **A** — Etiket mantığına dinleme hacmi kontrolü eklenir |
| 5 | Milestones/kilit yeri | **YENİ KONSEPT** (Efendim'in kendi fikri, §1'de detaylı) |
| 6 | Anket güven katmanı | **B** — Yalnız "Geç" seçeneği, güven cümlesi yok |
| 7 | Masaüstü recap | **C** — Gemini'nin bento poster fikri: masaüstünde varsayılan geniş format, hikaye modu opsiyonel |
| 8 | Backend terminolojisi | **A** — Tam tarama, tüm backend terimleri kullanıcı diline çevrilir |
| 9 | Kapak = kapanış aynı etiket | **A** — Kapaktan etiket tekrarı kalkar |
| 10 | Persona isimlendirme | **A** — Hayvan/karakter temalı isimler tamamen kalkar (bkz. §2 — "Eklektik" sorunu) |
| 11 | Sosyal köprü CTA | **A** — Kapanış/vibe kartına Discover CTA eklenir |
| 12 | 9:16 export | **A** — Bu turda gerçek export/paylaşım mekanizması kurulur |
| 13 | Journey mobil kapak grid'i | **A** — Yatay swipe band, + Taste sayfasındaki gibi **endless-loop otomatik kaydırma** |
| 14 | Journey scroll uzunluğu | **A** — Dokunma, mevcut sürekli-scroll korunur |
| 15 | Tür kartı sayı gösterimi | **A** — Gemini'nin mono lejant fikri (`// Pop_Ratio: 0.29`) |
| 16 | Recap odak modu | **A + genişletme** — nav/sidebar gizlenir, ayrıca tam ekran + ESC/F ile çıkış (Efendim'in eklemesi) |
| 17 | Copy revizyonları | **A** — Tüm liste kabul, detaylar mockup'ta netleşir |
| 18 | Nav dil tutarlılığı | **A** — Türkçeleştir ("Zevkin"), İngilizce dil desteği ayrı/gelecek iş |

---

## 1. Journey Kilidi — Yeni Konsept (Efendim'in kendi fikri, en kritik değişiklik)

Bu, karar raporundaki "Milestones Öneri A" (opt-in köprü) yerine geçen, Efendim'in
kendi önerdiği daha güçlü bir konsept:

### 1.1 Akış

1. **Recap'ten anket tamamen kalkar.** 6. kart (Milestones survey) story-deck'ten
   silinir — recap 5 kartlık kutlama deck'i olarak kalır (Karar #1 ile tutarlı).
2. **Journey varsayılan olarak kilitli gelir.** Sayfa ziyaret edilebilir ama
   içerik kilit ekranı gösterir (kilit ikonu + kısa açıklama).
3. **Kilit ikonuna tıklanınca tam sayfayı kaplayan ritüel ekranı açılır.**
   Bu, mevcut "anket" değil — yeni bir soru **tipi**:
   - Sorular **yıl-bazlı sabit** değil, **kategori-bazlı**: "Kariyer/okul zirve
     yılın hangisiydi?", "Kendini kaybettiğin yıl?", "Kendini bulduğun yıl?",
     "Aşkı bulduğun yıl?", "Kendi içine kapandığın yıl?" gibi.
   - Her soru için kullanıcı, **veri yeterli yıllar listesinden** (mevcut
     `year_has_enough_data()` eşiği — bkz. migration 0069) **bir yıl seçer**
     (Efendim'in netleştirmesi: "her soru için kullanıcı listeden 1 yıl seçer").
   - Aynı yıl birden fazla soruya cevap olabilir (örn. 2023 hem "kariyer
     zirvesi" hem "kendini bulma" olabilir) — kısıtlama yok.
4. **Ritüel bir kez tamamlanınca Journey kalıcı olarak açılır** (Efendim'in
   netleştirmesi: "bir kez tamamlanınca kalıcı açık kalır"). Yeni yıl/yeni
   recap geldikçe ritüele dönmeye gerek yok — yeni yıl geldiğinde Journey
   otomatik güncellenir, kilit tekrar kapanmaz.
5. **Tam ekran deneyimi:** Ritüel ekranında (ve/veya Journey'nin kendisinde)
   "Tam Ekrana Geç" butonu olur — tarayıcı Fullscreen API ile. **ESC** veya
   **F** tuşu ile çıkılır (Efendim'in eklemesi, §1.3).

### 1.2 Veri modeli değişikliği

Mevcut `journey_year_milestones` (migration 0069) **kategori→yıl** değil,
**yıl→kategori** modelinde (her yıl için career/love/social/vibe eksenleri).
Yeni akış bunu **tersine çeviriyor**: soru sabit kategori, cevap bir yıl.

Yeni tablo önerisi (uygulama aşamasında netleşecek taslak):

```sql
create table public.journey_ritual_answers (
  user_id      uuid not null references auth.users(id) on delete cascade,
  question_key text not null,  -- 'career_peak' | 'lost_year' | 'found_year' |
                                -- 'love_year' | 'inward_year' (liste mockup'ta netleşir)
  year         int  not null,
  answered_at  timestamptz not null default now(),
  primary key (user_id, question_key),
  constraint year_has_data check (public.year_has_enough_data(user_id, year))
    -- NOT: Postgres CHECK içinde subquery/fonksiyon çağrısı kısıtlı olabilir,
    -- doğrulama RPC katmanında (save_ritual_answer) yapılacak — CHECK burada
    -- tasarım niyetini gösteriyor, gerçek kapı RPC'de.
);
```

`get_journey_lock_status` RPC'si yeniden yazılır: "tüm sorular cevaplanmış mı"
kontrolüne döner (yıl-bazlı "her yılın anketi dolu mu" mantığı yerine).

**Eski `journey_year_milestones` verisi ne olacak?** Anlatı motoru
(`narratives.ts`) hâlâ `career/love/social/vibe` eksenlerini kullanıyor —
bu iki sistem **farklı amaçlara hizmet ediyor**:
- `journey_year_milestones` (mevcut) → **anlatı içeriğini besler** (o yılın
  paragrafı ne anlatacak) — KORUNUR, değişmez.
- `journey_ritual_answers` (yeni) → **yalnızca kilidi açan ritüel** — anlatıya
  karışmaz, ayrı bir amaç.

Yani ritüel ekranı yeni bir katman; mevcut anket akışına dokunmaz, yalnızca
**kilit tetikleyicisini** ve **recap içindeki anket kartını** değiştirir.
Uygulama sırasında bu ayrımın gerçekten doğru olup olmadığı (belki ritüel
sorularının cevapları da anlatıya katkı sağlamalı) mockup aşamasında
tartışılacak — şimdilik iki sistem ayrı tutulacak.

### 1.3 Tam ekran + ESC/F (2026-07-14 genişletme — Instagram Stories navigasyonu)

Efendim'in ek netleştirmesi, hem Journey'yi hem Recap'i kapsıyor ve **mobil
app'i de baştan hesaba katıyor** (ileride gelecek — bkz. [[2026-07-14-bugunun-gorevleri]]
madde 5):

**Navigasyon — alt kontrol butonları kalkıyor:**
- Journey ve Recap ekranlarında (hem desktop hem mobile, hem web hem gelecekteki
  mobil app) **sayfa/kart geçişi için alttaki butonlara gerek yok.**
- **Instagram Stories mantığı:** ekranın **sağına dokunma/tıklama** → sonraki
  karta geçer, **soluna dokunma/tıklama** → önceki karta geçer. Tüm ekran
  tıklanabilir nav-zone'dur (mevcut `.navZones` mekanizması zaten buna yakın —
  uygulama sırasında alt kontrol UI'ı kaldırılıp yalnız bu tıklama modeli kalır).

**Tam ekran davranışı — Journey ve Recap FARKLI:**
- **Journey:** tam ekran **zorunlu** — sayfaya girildiğinde otomatik tam ekrana
  geçer. Çıkış: üstten yavaşça inip yavaşça çıkan bir "çıkmak için buna bas"
  bildirimi, VEYA kenarda bekleyen, dokununca açılan bir çıkış butonu (ikisinden
  biri — mockup'ta netleşir). Ritüel/arşiv hissini güçlendirmek için zorunlu.
- **Recap:** tam ekran **opsiyonel** — bir aksiyon butonu olarak durur
  (kullanıcı isterse tam ekrana geçer), zorunlu değildir. Recap zaten modal
  olarak açılıyor, ek bir zorunluluk katmanına gerek yok.
- Her ikisinde de: `document.documentElement.requestFullscreen()` /
  `exitFullscreen()` Web API'si, `keydown` dinleyicisi ESC + **F** tuşunu yakalar.

**Accessibility — ritüel deneyimi bozulmamalı:**
- Klavye navigasyonu tam çalışır (ok tuşları / tab sırası bozulmaz).
- `prefers-reduced-motion` saygı görür — bildirim animasyonları (üstten
  in/çık) bu ayar açıkken statik/anlık olur.
- Ekran okuyucu duyurusu: tam ekrana geçiş/çıkış `aria-live` ile duyurulur.
- Çıkış her zaman **görünür ve keşfedilebilir** olmalı — "gizli jest" tuzağı
  yasak (design-system §7 ile tutarlı: erişilebilirlik pazarlık konusu değil).
- Odak yönetimi: tam ekrana girişte/çıkışta focus kaybolmamalı, mantıklı bir
  elemana taşınmalı.

---

## 2. "Eklektik Ayı/Yılı" Kök Neden Analizi (Karar #10 ile bağlantılı)

Efendim'in şikayeti: *"Eklektik ayı nedir yahu? Hiç kullanıcı dostu değil...
her ay her yılda bunu gördüm, bu da can sıkıcı."*

**Kod incelemesi (`supabase/migrations/0054_recap_persona.sql:164-186`):**
`fusion_title` deterministik bir formülle kuruluyor: `{Temporal} {Tür} {Ayı/Yılı}`.
Tür etiketi, kullanıcının o dönemki **entropy** (Shannon çeşitlilik) skoru
`>= 2.0` ise otomatik `'Eklektik'` oluyor — gerçek dominant türe hiç bakmadan.

**Neden "sürekli" görünüyor:** Entropy bir kullanıcının **davranışsal
özelliği** — ay ay çok değişmez. Yüksek çeşitlilikte dinleyen bir kullanıcı
(muhtemelen Efendim) HER ay/yıl aynı eşiği geçip HER seferinde "Eklektik"
etiketini alıyor. Bu, hem isimlendirme sorunu (Karar #10) hem de tekrar
sorunu (kod bug'ı değil ama üründe tekrar hissi yaratıyor).

**Çözüm yönü (uygulama aşamasında netleşecek):**
- "Eklektik" kelimesi Karar #10 gereği zaten kalkacak — ama yerine gelecek
  ifade de **statik tek kelime olmamalı**, aksi halde aynı sorun devam eder.
- Öneri: yüksek entropili kullanıcılar için **ikincil bir sinyale** (örn.
  dönemin en güçlü 2. türü, ya da keşif oranı) bakan **birden fazla olası
  etiketten** rastgele/rotasyonlu seçim yapılabilir — ya da tamamen farklı bir
  eksene geçilebilir (örn. entropi yüksekse tür yerine **ruh hali/tempo**
  bazlı bir isim). Bu, mockup aşamasında netleşecek bir tasarım kararı.

---

## 3. Uygulama Sırası (taslak — mockup sonrası netleşir)

### FAZ A — Backend/veri (kod, migration)
- [ ] `journey_ritual_answers` tablosu + `save_ritual_answer`/`get_ritual_state`/
      yeni `get_journey_lock_status` RPC'leri
- [ ] `build_recap`'ten Milestones ile ilgili hiçbir şey çıkarmaya gerek yok
      (zaten recap RPC'sinde anket yok, UI tarafında kart olarak ekleniyordu)
- [ ] `fusion_title` mantığı: "Eklektik" kaldırılır, tekrar-azaltıcı alternatif
      kurulur (§2)
- [ ] Journey anlatı modül hafızası: `journey_year_milestones`'a değil, ayrı bir
      "son kullanılan modüller" takibine ihtiyaç var (kullanıcı bazlı, narratives.ts
      okuma tarafında) — `narratives.ts`/`read.ts` revizyonu
- [ ] SESSİZLİK etiketi: `palette.ts` era atama mantığına dinleme hacmi kontrolü
- [ ] Recap kapanış kartı: sayı alanları kaldırılır
- [ ] Backend terminolojisi tam tarama (Persona/Identity/Frame/Fusion/Discovery
      Rate vb. — kullanıcıya görünen her yerde)

### FAZ B — Frontend (canlı mockup ile birlikte netleşir)
- [ ] Journey kilit ekranı + ritüel tam-ekran UI
- [ ] Instagram Stories navigasyonu (sağ/sol tıklama) — alt kontrol butonları
      kaldırılır, hem Journey hem Recap'te, mobil-app'i baştan hesaba katan
      ortak mekanizma (§1.3)
- [ ] Journey: zorunlu tam ekran + üstten inen/çıkan çıkış bildirimi (veya
      kenar buton) + accessibility (klavye/reduced-motion/aria-live/focus) (§1.3)
- [ ] Recap: opsiyonel tam ekran action butonu + ESC/F kısayolu (§1.3)
- [ ] Recap story-deck: 6. kart (anket) kaldırılır, odak modu (nav/sidebar gizle)
- [ ] Masaüstü recap: bento poster formatı (Gemini önerisi, Karar #7)
- [ ] Journey mobil kapak grid'i → yatay swipe band + endless-loop otomatik kayma
      (Taste sayfasındaki desenle aynı — mevcut bileşen incelenip yeniden kullanılır)
- [ ] Tür kartı: mono lejant gösterimi (Karar #15)
- [ ] Kapanış/vibe kartına Discover CTA (Karar #11)
- [ ] 9:16 export/paylaşım mekanizması (Karar #12 — kapsamlı, ayrı alt-plan
      gerekebilir)
- [ ] Nav Türkçeleştirme ("Taste" → "Zevkin")
- [ ] Copy revizyonları (Karar #17 listesi)
- [ ] Journey ekran-bazlı revizyonlar (§5): kart başlıkları, Yılın Şarkısı +
      O Yılın Yüzleri birleştirme (podyum + endless-loop şerit)
- [ ] Recap ekran-bazlı revizyonlar (§6): tür→palet arka plan sistemi, kart
      1/2/3/4 yerleşim+içerik düzeltmeleri, top-3 podyum + kare sanatçı kartları,
      sanatçı görseli yamukluk bug'ı

### FAZ C — Doğrulama
- [ ] `npm run type-check` / `lint` / `test` / `build`
- [ ] Canlı test: journey kilidi açma akışı, fullscreen, export

---

## 5. Journey — Ekran Bazlı Kararlar (Efendim'in 2026-07-14 turu)

> Genel değerlendirme: bento grid yapısı ve mevcut tasarım dili beğenildi —
> aşağıdakiler **ince ayar**, temel mimariye dokunulmuyor.

### 5.1 "Bu Yılın Türü" kartı → **"Dinlediğin Türler"**
- Başlık değişir: "Bu Yılın Türü" → **"Dinlediğin Türler"**.
- "40 farklı tür" ifadesi kalır (güzel), ama **"en çoğu %48"** gibi tekrar eden
  yüzde cümlesi kaldırılır — oran zaten barda görünüyor, cümlede tekrara gerek yok.
- Bar tasarımı korunur (beğenildi).
- **Baskın tür daha "hero" vurgulu** sunulsun — büyüklük/kontrast farkı artırılır
  (mockup'ta netleşir: font boyutu, renk yoğunluğu veya konum farkı ile).

### 5.2 "Ne Kadar Yeniydin" kartı → **"Keşif"**
- Başlık: "Ne Kadar Yeniydin" → **"Keşif"**.
- Metin ve tasarımın geri kalanı **aynen korunur** (beğenildi).

### 5.3 "Ne Kadar Dinledin" kartı → **"Dinleme"**
- Başlık: "Ne Kadar Dinledin" → **"Dinleme"**.
- İçerik değişir: "1930 farklı şarkı", "X farklı artist" gibi somut sayılar
  eklenir; **"şarkı başına 5.4 tekrar" gibi oran/yoğunluk metni kaldırılır**
  (gereksiz/karışık bulundu).

### 5.4 "Yılın Şarkısı" kartı + "O Yılın Yüzleri" kartı → **BİRLEŞTİRİLİYOR**
Şu an iki ayrı kart: "Yılın Şarkısı" (tekil, bağımsız) ve "O Yılın Yüzleri"
(mobilde 4×3 grid, 12 şarkı kapağı). Efendim'in gözlemi: Yılın Şarkısı zaten
"O Yılın Yüzleri" listesindeki #1 sırası — iki kez gösterilmesine gerek yok.

**Yeni birleşik tasarım:**
- Grid **4×3 yerine 3×4** olur (3 sütun, 4 satır — toplam 12 şarkı için).
- **Üstte "podyum" düzeni** — top 3 şarkı, ortada #1 (en büyük/vurgulu), solda
  #2, sağda #3 (podyum kompozisyonu — ortadaki daha büyük kapak + isim/artist/
  çalma sayısı; yan ikisi daha küçük ama yine isim/artist/çalma sayısı ile).
  #1 diğer ikisinden **boyut ve vurguca ayrışmalı**.
- **Altta kalan 9 şarkı** — yatay **endless-loop** ile yavaşça kayan bir şerit
  (Taste sayfasındaki artist-profili endless-loop deseniyle aynı mekanizma,
  §5.5'te detay).
- Sonuç: üstte büyük podyum (top 3), altta akan şerit (kalan 9) — tek kart,
  "Yılın Şarkısı" ayrı kart olarak **kaldırılır**.

### 5.5 Endless-loop otomatik kaydırma (Taste sayfasından ödünç desen)
- Hem bu birleşik kart (§5.4) hem de mobil kapak grid'i (Karar #13) için
  kullanılacak ortak mekanizma.
- Mevcut Taste sayfasındaki artist-profili endless-loop bileşeni incelenip
  (muhtemelen `src/components/taste/` altında) buraya taşınabilir/genellenir —
  tekerlekten yeniden icat etmeye gerek yok.

### 5.6 Yıl başlıkları/etiketleri, kapanış paragrafı
- Yıl başlıkları ve etiketleri **aynen korunur** (beğenildi).
- Kapanış paragrafı üslubu zaten §0 Karar #2/#17 kapsamında ele alınıyor
  (3-4 cümleye kısaltma + modül hafızası) — burada ek karar yok.

---

## 6. Recap — Ekran Bazlı Kararlar (Efendim'in 2026-07-14 turu, ikinci tur)

### 6.0 En büyük yapısal karar — Desktop ≠ Mobile layout
Zaten önceden konuşulmuştu: **masaüstünde mobil story-deck formatı KULLANILMAZ.**
Desktop için ayrı, yatay/tam-boyut ekran layout'u gelecek (bkz. §0 Karar #7 —
Gemini'nin "bento poster" fikri buna karşılık geliyor). Bu, aşağıdaki tüm
ekran-bazlı kararların **mobil story-deck** versiyonu için geçerli olduğu
anlamına gelir; desktop ayrı bir tasarım turu gerektirir.

### 6.1 Arka plan rengi — türe göre gradyan paleti (yeni sistem)
**Sorun:** Şu an 5 kart arasında arka plan renkleri tutarsız/rastgele hissediyor.

**Çözüm:** Mevcut **genre→palet sistemi** (design-system §6.3c, `GENRE_PALETTES`
— 15 tür için `{from, to}` renk çiftleri) kullanılarak **her recap kartına o
dönemin sıralı baskın türlerinden biri atanır**:
- Kart 1 (Kapak) → dönemin **1. en baskın türü**nün paleti
- Kart 2 (Hacim) → dönemin **2. en baskın türü**nün paleti
- Kart 3 (Top) → dönemin **3. en baskın türü**nün paleti
- Kart 4 (Tür) → dönemin **4. en baskın türü**nün paleti
- Kart 5 (Kapanış) → dönemin **5. en baskın türü**nün paleti (ya da tekrar
  1.'ye dönebilir — 5 tür yoksa fallback stratejisi mockup'ta netleşir)

Örnek (Efendim'in verdiği): Ocak 2023 sırası Pop → Hip-Hop → Rock → Alternatif
→ Ambient ise, 5 kart sırayla bu 5 türün paletini arka plan gradyanı yapar.
Bu hem her kartı görsel olarak ayrıştırır hem de "bu ayın/yılın karakteri"ni
anlatıya katar (Gemini'nin "canlı geometri" önerisiyle de örtüşüyor).
**Not:** `genre-geometry-field.tsx`'teki mevcut `VARIANT_GEOMETRY` (kart-tipine
sabit renk, 2026-07-13'te eklenmişti) bu yeni sistemle **çakışıyor** —
uygulama sırasında hangisinin öncelikli olacağı netleştirilecek (muhtemelen
yeni tür-sıralı sistem `VARIANT_GEOMETRY`'nin yerini alacak).

### 6.2 Kart 1 — Kapak
- "Eklektik Ayı" tabiri vb. zaten §2'de ele alındı (ayrı karar), burada tekrar yok.
- **Metin/yerleşim sorunu:** "8761 dakika - yaklaşık 6 tam gün müzik" metni
  hem **kalitesiz yazılmış** (kötü akış) hem **çok küçük**; "Sadık Dinleyici"
  etiketi alakasız bir konumda; başlık + dakika metni + etiket üçü **birbirinden
  alakasız yerleşimde**. → Bu üç öğe (fusion title, frame sentence, identity
  etiketi) **tutarlı, hiyerarşik bir kompozisyona** kavuşturulacak (mockup'ta
  yerleşim netleşir).

### 6.3 Kart 2 — Hacim (Efendim'in en sevdiği ekran)
- Gün ritmi kartı, hero dakika metni **aynen korunur** (beğenildi, "harika").
- **Tek değişiklik:** şarkı ve sanatçı kartları içindeki metinler şu an **sola
  hizalı** — **ortaya hizalanacak**.

### 6.4 Kart 3 — Top (En Çok Çalınan)
- **Top 3 şarkı** gösterilecek (şu an muhtemelen yalnız 1 — Journey'deki §5.4
  ile **aynı podyum deseni**: ortada #1 büyük, yanlarda #2/#3).
- Altında **top 3 sanatçı** yan yana — ama **kare formatta** kartlar (şu an
  dikdörtgen — düzeltilecek).
- **Bug:** Sanatçı görselleri hâlâ **yamuk/bozuk** görünüyor — yalnızca sol üst
  köşesi görünüyor, muhtemelen placeholder/crop sorunu. Bu görsel altyapısıyla
  (dün kurulan `catalog-images` lazy-cache) ilgili olabilir — **ayrıca
  doğrulanacak bug**, `object-position`/`object-fit` veya cache'lenen görselin
  kendisi hatalı olabilir.

### 6.5 Kart 4 — Tür
- Hero tür yazısı **korunur** (beğenildi).
- **"1/5" ve "dinlediğin her 5 şarkıdan biri bu türdendi"** ifadesi bir işe
  yaramıyor → **kaldırılır**.
- Yerine: **"Şu kadar farklı tür dinledin"** — tür **sayısı** vurgulu şekilde
  öne çıkarılır (Journey'nin §5.1 "Dinlediğin Türler" kartıyla tutarlı bir dil).
- **Layout sorunu:** kart ile hero bölümü birbirinden **uzak/kopuk** duruyor —
  yakınlaştırılacak, tek kompozisyon hissi verilecek.
- Journey'deki gibi burada da **baskın tür hafif hero-vurgulu** olmalı (§5.1
  ile tutarlı davranış).

### 6.6 Kart 5 — Kapanış (Vibe kartı)
- **Değişiklik istenmiyor** — "gayet güzel, net" (§0 Karar #3'teki "sayıları
  kaldır" kararı hâlâ geçerli, ama düzen/kompozisyon olarak dokunulmayacak).
- **📌 Hatırlatma (ayrı, düşük öncelik):** Efendim ileride vibe kartları için
  **yeni assetler** bulacak — o geldiğinde ayrı bir iş olarak ele alınacak.

---

## 7. Sıradaki Adım

Efendim ile canlı dev server üzerinde mockup — tasarım detayları (ritüel ekranının
görsel dili, ritüel soru listesi kesin metni, "Eklektik" yerine ne geleceği,
9:16 export şablonu, §5-§6'daki podyum/grid kompozisyonlarının kesin ölçüleri,
tür→palet atama fallback mantığı) birlikte netleşecek, ardından FAZ A/B/C
sırayla kodlanacak.
