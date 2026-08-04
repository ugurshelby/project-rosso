# Vizyon ↔ Ürün Gerilimleri

> **Ne:** Bilinen boşluklar — **karar değil**, Efendim seçer/reddeder.
> **Kaynak:** 2026-07-15 gece analizi + güncel kod taraması özeti.
> **Hedef ton:** [`uygulamali-vizyon.md`](uygulamali-vizyon.md) · [`kuzey-yildizi.md`](kuzey-yildizi.md) §Yakınlık
>
> **Son güncelleme:** 2026-08-05

---

## Landing (`src/app/(marketing)/page.tsx`)

| Gerilim | Mevcut | Hedef |
|---|---|---|
| Ana mesaj | Taşıma + özellik listesi önde | Merak: "Spotify ne dinlediğini; Rosso insanı anlatır" |
| CTA | "Müziğini taşımaya başla" | Kimlik/keşif odaklı; taşıma ikinci sırada |
| Journey | Landing'de yok | İmza ürün görünür olmalı |
| Duygusal giriş | Yok; direkt özellikler | Yıl/yıl kısa hikâye iskeleti (ör. [`uygulamali-vizyon.md`](uygulamali-vizyon.md) §Landing) |

---

## Ürün dili (Taste ve çevresi)

Journey doğru tonda; Taste teknik dil taşıyor:

| Mevcut | Sorun | Yön |
|---|---|---|
| Müzikal Kimlik / Kimliğin | identity jargon | Müzik karakterin / Sen |
| Tür DNA'sı | bilimsel çağrışım | Tür karışımın |
| Kronotype analizi | yabancı + analiz | Gün içindeki ritmin |
| Dönemsel Evrim | evrim | Zaman içinde değişimin |
| Verilerin analiz ediliyor (ZIP) | analiz kelimesi | Geçmişin okunuyor vb. |

Referans iyi örnek: Journey — "Müzikal Yolculuk", "Senin hikâyen".

---

## ZIP bekleme (`/data`)

| Gerilim | Mevcut | Hedef |
|---|---|---|
| Mesaj | Sabit tek cümle | Aşamalı, gerçek sayılara bağlı |
| Ton | "Biraz sürebilir" (özür) | "Geçmişin okunuyor" / ritüel |
| Veri | Worker `processed_events` / `total_events` ölçüyor | UI'ya yansıtılmalı |

Journey şu an anında hesaplanıyor; uzun hazırlık eklenirse aynı mantık geçerli.

---

## Statik sayfalar

| Sayfa | Gerilim |
|---|---|
| `/pricing` | "Analitik" kelimesi; CTA yine taşıma odaklı |
| `/help` | Genel olarak iyi; destek e-postası placeholder (`destek@rosso.app`) |
| `/blog` | İyi örnek — "Geçmişini keşfet" tonu |

**Örüntü:** CTA'lar hâlâ taşıma merkezli; içerik kısmen yeni dile geçmiş. Tek kararla tüm "Müziğini taşımaya başla" tekrarları güncellenebilir.

---

## Sıradaki adım (öneri)

Onaylanan maddeler → [`plans/00-rosso-ana-plan.md`](../plans/00-rosso-ana-plan.md)'e iş maddesi. Çoğu düşük riskli copy/UI değişikliği.

Gece analizi arşivi: [`archive/oturum-notlari/GECE-OZETI-2026-07-15.md`](../../archive/oturum-notlari/GECE-OZETI-2026-07-15.md)
