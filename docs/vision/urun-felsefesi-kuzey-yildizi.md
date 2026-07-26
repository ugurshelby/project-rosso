# Rosso — Ürün Felsefesi (Kuzey Yıldızı)

> **Bu dosya nedir?** Efendim'in `ROSSO-ARKA-PLAN-REHBERI.md` incelemesi sonrası
> (2026-07-15) netleşen **ürün amacı, farklılaşma ve risk disiplini**. Agent
> (Claude Code / Cursor) yeni özellik önermeden veya öncelik tartışmadan önce
> buraya bakar.
>
> **İlişki:** Anlatı/konumlandırma → `konumlandirma-ve-narratif.md` · Kimlik ilkeleri →
> `kimlik-ve-ilkeler.md` · **Uygulamalı yaratıcı vizyon** → `yaratici-vizyon-ui-copy.md`
> · Teknik → `teknik-mimari-referansi.md` · Yol haritası →
> `plans/rosso-production-continuous-plan.md`.
>
> **Teşhis (2026-07):** Sorun özellik eksikliği değil — hikâyenin ürünün her
> yerine aynı güçle yansımaması. Uygulama tercihler → `yaratici-vizyon-ui-copy.md`.
>
> **Son güncelleme:** 2026-07-15

---

## 1. Tek Cümle — Amaç

**Rosso'nun amacı "en çok özelliği olan uygulama" olmak değildir.**

**Amacı: insanın müzik kimliğini en iyi anlatan uygulama olmak.**

**Daha keskin form (yaratıcı vizyon):**

> Spotify sana ne dinlediğini gösterir. Rosso ise bunu dinleyen insanı anlatır.
>
> Amaç istatistik üretmek değil; unuttuğun hâlleri müzik aracılığıyla yeniden hatırlatmak.

Bu cümleler her özellik kararının süzgecidir. Playlist transfer, Recap, Journey,
Social, Dating — hepsi aynı amaca hizmet ediyorsa kalır; etmiyorsa özellik
çöplüğüne kayma riskidir.

**İstatistikler silinmez** — top artist / dakika / genre / paylaşım kartları
hikâyenin **ilk katmanıdır**; son durak değil. (`yaratici-vizyon-ui-copy.md` §1–2)

---

## 2. Konumlandırma — Rakipler Ne Yapıyor, Rosso Ne Diyor?

| Platform | Ne gösteriyor |
|---|---|
| Spotify | Ne dinlediğini |
| Last.fm | Ne kadar dinlediğini |
| Tinder | İnsan |
| Soundiiz | Playlist taşıma |

**Rosso bunların üzerinde durur ve şunu söyler:**

> *"Müziğin üzerinden seni anlatıyorum."*

**Rakip Spotify değildir — insanın kendi hafızasıdır.**
("Müziğin hafızası senden daha güçlü olabilir." — `yaratici-vizyon-ui-copy.md` §3)

Başarıyı belirleyecek şey fikir değil; **odak, ürün kalitesi ve ölçeklenebilirlik**.
Hikâyenin her yüzeye aynı güçle yansıması.

---

## 3. Mimari Güç — Ortak Veri, Tek Ekosistem

Çoğu girişim tek özellik satar: Wrapped *veya* dating *veya* playlist transfer
*veya* sosyal.

Rosso bunların hepsini **ortak bir müzik veri modeli** üzerinde birleştirir.
Merkezde müzik verisi vardır; o veri:

- Recap olur
- Taste olur
- Journey olur
- Dating olur
- Arkadaş önerisi olur
- Playlist olur

Bu, özellik yığınından daha sağlam bir mimaridir — **ama yalnızca tek amaca
bağlı kalırsa**.

---

## 4. İmza Ürün — Journey

Çoğu kişi en havalı parçanın Recap olduğunu sanır. Spotify zaten Wrapped yapıyor.

**Journey farklıdır:**

> Hayatının yıllarını müzik üzerinden anlatan kişisel hikâye.

Bunu yapan kimse yok. Psikolojik olarak daha güçlüdür: nostalji, kimlik hissi,
kendi gelişimini görme. Uzun vadede Rosso'nun **imzası** Journey olabilir.

Recap dönemsel aynadır; Journey ömür boyu arşiv ve kimlik anlatısıdır.
Detay: `musical-journey-nedir.md`, `recap-journey-backend-mimarisi.md`.

---

## 5. Taste — İki Kişilik

**Şu An** / **Değişmeyenler** ayrımı bilerek vardır.

İnsan iki kişiliğe sahip olabilir: şu an jazz dinliyor olabilir; 8 yıldır rock
insanı olabilir. Bu ayrım "beni gerçekten anlamış" hissi verir — kimlik
anlatısının çekirdeğidir.

---

## 6. Dating / Sosyal — Tinder Klonu Değil

Dating "Tinder ama müzik" değildir. Ortak müzik verisi **kişilik sinyali** olarak
kullanılır. Keşif ve tanışma, müzik kimliğinin doğal uzantısıdır — ayrı bir
ürün değil. Otorite: `sosyal-platform-kararlari.md`.

---

## 7. En Büyük Risk — Özellik Çöplüğü

Rosso şu anda (veya yol haritasında) kabaca şunları içerir: recap, taste,
journey, dating, social, playlist transfer, comments, messaging, discovery,
badges, analytics, admin, enrichment, worker, çoklu platform, AI…

Bu kadar büyük ürünler genelde **tek başına şirket** olur (Wrapped ekibi,
Tinder ekibi, Soundiiz ekibi, Last.fm ekibi). Hepsi tek üründe heyecan verici
ama aynı zamanda en büyük risktir.

**Disiplin:** Yeni özellik varsayılan olarak hayır. Önce §1 süzgecinden geçer;
sonra plana yazılır. Backlog (`fikir-backlogu.md`) fikir deposudur,
taahhüt değildir.

---

## 8. Kritik Öncelik (Teknik Temel Sonrası)

Teknik tarafta ciddi temel oluşmuş (DB-side hesap, worker, cron, enrichment,
queue, cache). Artık asıl ihtiyaç **yeni özellik değil**:

1. İnanılmaz iyi **UX**
2. İnanılmaz iyi **onboarding**
3. İnanılmaz iyi **animasyonlar**
4. İnanılmaz iyi **yazı dili**

İlk **60 saniyede** kullanıcı "Bu uygulama neden var?" sorusunun cevabını
**hissetmeli** — okumamalı.

**Uygulamalı tercihler** (landing merakı, ZIP/Journey bekleme = gerçek analiz,
Veri→Anlam→Kimlik, ürün dili, müzik-anlatıcı): `yaratici-vizyon-ui-copy.md`.

---

## 9. Teknik İlke (Felsefeyle Uyumlu)

Ağır hesaplamalar web uygulamasında değil **veritabanında** yapılır. Worker /
cron / enrichment / queue / cache erken düşünülmüştür. Bu ölçek için doğrudur;
detay: `ROSSO-ARKA-PLAN-REHBERI.md`, `teknik-mimari-referansi.md`.

---

## 10. Yakınlık Takibi — Vizyona Ne Kadar Yakınız?

> Agent ve Efendim bu tabloyu dönem dönem günceller. Amaç: Claude Code ile
> çalışırken "nereye gidiyoruz / neredeyiz" kaymasını önlemek.
> **Ölçüm:** his + somut ürün yüzeyi (tahmin değil).

| Eksen | Hedef | Yakınlık (2026-07-15) | Not |
|---|---|---|---|
| **Amaç netliği** | "Müzik kimliğini en iyi anlatan app" | ●●●●○ | Dokümana yazıldı; ürün yüzeyinde hâlâ özellik listesi gibi okunabilir |
| **Hikâye tutarlılığı** | Aynı hikâye her yüzeye aynı güçle | ●●○○○ | Asıl teşhis (2026-07) — vitrin/beyin hizasızlığı |
| **Ortak veri modeli** | Tek merkez → tüm yüzeyler | ●●●●● | Mimari güçlü; arka plan rehberi bunu doğruluyor |
| **Veri→Anlam→Kimlik** | İstatistik ilk katman, son durak değil | ●●○○○ | Recap/Taste'te kısmen; bilinçli katman disiplini yeni |
| **Journey = imza** | Uzun vadeli farklılaşma | ●●●○○ | Canlı ve güçlü fikir; pazarlama/onboarding'de Recap kadar öne çıkmıyor |
| **Taste Şu An / Değişmeyenler** | İki kişilik hissi | ●●●●○ | Model güçlü; hikâyeleştirme güçlenebilir |
| **Dating = kişilik sinyali** | Tinder klonu değil | ●●●●○ | Karar net; UX'in bunu ilk 60 sn'de hissettirmesi açık |
| **Özellik disiplini** | Yeni özellik varsayılan hayır | ●●○○○ | Yol haritası hâlâ çok kollu; bilinçli süzgeç yeni |
| **UX / onboarding / motion / copy** | İlk 60 sn'de "neden var?" | ●●○○○ | Teknik temel önde; kalite katmanı asıl açık |
| **Ölçeklenebilirlik alışkanlığı** | Rate-limit, DB-side, worker | ●●●●○ | Altyapı var; disiplin kuralları (cooldown vb.) canlı bedellerle pekişti |

**Özet skor (öznel):** mimari/felsefe **yakın**; hissedilen ürün kalitesi ve odak
disiplini **orta — asıl iş burası**.

**Sonraki gözden geçirme tetikleri:** büyük UI/onboarding sprinti sonrası;
yeni modül önerisi geldiğinde; yayın öncesi.

---

## 11. Agent Kontrol Listesi (Her Oturum)

Yeni iş veya öncelik tartışmadan önce:

1. Bu iş §1 amacına hizmet ediyor mu?
2. Yeni özellik mi, yoksa UX/onboarding/copy/motion kalitesi mi?
3. Journey / Taste / kimlik anlatısını zayıflatıyor mu?
4. Özellik çöplüğüne bir adım daha mı?
5. Tablo §10 güncellenmeli mi?

---

*Kaynak metin: Efendim, 2026-07-15 — arka plan rehberi sonrası genel yorum.*
*Uygulama yolu: `plans/rosso-production-continuous-plan.md`.*
