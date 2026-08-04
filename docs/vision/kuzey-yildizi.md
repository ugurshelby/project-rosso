# Rosso — Kuzey Yıldızı

> **Otorite:** Her özellik ve öncelik tartışmasının süzgeci.
> **Uygulama:** [`uygulamali-vizyon.md`](uygulamali-vizyon.md) · **Yol haritası:** [`plans/00-rosso-ana-plan.md`](../plans/00-rosso-ana-plan.md)
>
> **Son güncelleme:** 2026-08-05

---

## Amaç

**İnsanın müzik kimliğini en iyi anlatan uygulama** — "en çok özellik" değil.

> Spotify sana ne dinlediğini gösterir. Rosso bunu dinleyen insanı anlatır.
> Unuttuğun hâlleri müzik aracılığıyla yeniden hatırlatmak.

**Rakip:** Spotify değil; insanın kendi hafızası. ("Müziğin hafızası senden daha güçlü olabilir.")

**İstatistikler silinmez** — top artist, dakika, tür, paylaşım kartları hikâyenin **ilk katmanı**; son durak değil.

---

## Teşhis

Sorun özellik eksikliği değil — **hikâyenin ürünün her yerine aynı güçle yansımaması**.

---

## Mimari güç

Ortak müzik veri modeli → Recap, Taste, Journey, sosyal keşif, playlist aynı merkezden beslenir. Bu mimari yalnızca tek amaca bağlı kalırsa değerlidir.

| Platform | Ne gösterir |
|---|---|
| Spotify | Ne dinlediğini |
| Last.fm | Ne kadar dinlediğini |
| Tinder | İnsan |
| Soundiiz | Playlist taşıma |
| **Rosso** | Müziğin üzerinden **seni** |

Teknik detay: [`reference/teknik-mimari-referansi.md`](../reference/teknik-mimari-referansi.md)

---

## İmza: Journey

Recap = dönemsel ayna ("bu ay/yıl ne dinledin"). Journey = ömür boyu arşiv ("nasıl biri oldun"). Uzun vadeli farklılaşma adayı.

Detay: [`journey-kavrami.md`](journey-kavrami.md) · [`recap-journey-ilkeleri.md`](recap-journey-ilkeleri.md) · tasarım: [`design/katmanlar/recap-journey-design.md`](../design/katmanlar/recap-journey-design.md)

---

## Taste

**Şu An** = ruh hali ("Bugün nasılsın?") · **Değişmeyenler** = karakter ("Nasıl biri oldun?")

---

## Sosyal / keşif

Tinder klonu değil — ortak müzik verisi **kişilik sinyali**. Feed yok; kıyas yok, ayna var. Otorite: [`reference/sosyal-platform-kararlari.md`](../reference/sosyal-platform-kararlari.md)

---

## Risk ve öncelik

**En büyük risk:** özellik çöplüğü. Yeni özellik varsayılan **hayır** — önce bu süzgeç, sonra plan. Fikir deposu: [`fikir-backlogu.md`](fikir-backlogu.md) (taahhüt değil).

Teknik temel oluştu; asıl yatırım:

1. UX · 2. Onboarding · 3. Motion · 4. Yazı dili

İlk 60 saniyede "Bu uygulama neden var?" **hissedilmeli**.

---

## Yakınlık takibi

> Öznel skor + somut yüzey gözlemi. Büyük UI sprinti veya yeni modül önerisinde güncelle.

| Eksen | Hedef | Durum (2026-08) | Not |
|---|---|---|---|
| Amaç netliği | Kimlik anlatısı merkezde | ●●●●○ | Dokümanda net; vitrin hâlâ özellik listesi okuyabilir |
| Hikâye tutarlılığı | Aynı hikâye her yüzeyde | ●●○○○ | Asıl açık iş — bkz. [`gerilimler.md`](gerilimler.md) |
| Ortak veri modeli | Tek merkez → tüm modüller | ●●●●● | Mimari güçlü |
| Veri→Anlam→Kimlik | İstatistik ilk katman | ●●○○○ | Bilinçli katman; uygulama kısmi |
| Journey = imza | Pazarlama + onboarding'de görünür | ●●●○○ | Canlı; landing'de zayıf |
| Özellik disiplini | Varsayılan hayır | ●●○○○ | Yol haritası hâlâ çok kollu |
| UX / copy / motion | İlk 60 sn vaat | ●●○○○ | Asıl kalite katmanı |

---

## Agent kontrol listesi

1. §Amaç'a hizmet ediyor mu?
2. Yeni özellik mi, kalite katmanı mı?
3. Journey / Taste / kimlik anlatısını zayıflatıyor mu?
4. Özellik çöplüğüne adım mı?
5. Yakınlık tablosu güncellenmeli mi?
