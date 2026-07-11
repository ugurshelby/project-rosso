# Cursor Görevi — Musical Journey UI + FAZ 2.3 Tazelik Göstergesi

> **Backend TAMAMEN HAZIR ve CANLI** (Claude, 2026-07-11, commit `6b2b867`).
> Migration 0065/0066 uygulandı, RPC'ler ve API route'lar çalışıyor.
> Senin işin **yalnız görsel katman**. Hiçbir veri mantığı yazmayacaksın.

---

## ⛔ SINIR (değişmez)

**DOKUNMA:** `worker/` · `supabase/` · `src/lib/` · `src/app/api/` · `src/types/database.ts`

**Dokunabileceğin:** `src/app/(dashboard)/**` (JSX) · `src/components/**` · yeni CSS modülleri
· yeni client component'ler.

⚠ `src/lib/journey/read.ts` ve `src/lib/journey/narratives.ts` **benim** — okuyabilirsin,
değiştiremezsin. Sayfadan çağırırsın, o kadar.

---

# İŞ 1 — Musical Journey UI (ana iş)

## Bağlam (okumadan başlama)

Otorite doküman: `docs/vision/rosso-recap-module.md` §5 (anket + kilit), §6 (görsel dil),
§10 (Journey modülü). Aşağısı özet, ayrıntı orada.

**Ürün fikri:** Kullanıcı yıllık recap'lerini izler, 4 soruluk bir anket doldurur, sonra
"Musical Journey" açılır — müzik zevkinin yıllar içindeki evrimini anlatan bir sayfa.

---

## 1.1 — MILESTONES Anketi (§5.1)

**Nerede:** Yıllık recap'in **içine gömülü** (story-deck akışının sonuna doğru).
**Nasıl:** Sorular **tek tek** gelir; cevap seçilince bir sonraki soru **slide** eder.

**4 soru — ve cevap değerleri (BU DEĞERLER DEĞİŞTİRİLEMEZ):**

| Soru | Alan | Geçerli değerler (API'ye bunlar gider) |
|---|---|---|
| Kariyer/Akademi | `career` | `focused` · `chaotic` · `static` · `searching` |
| Aşk Hayatı | `love` | `stormy` · `peaceful` · `lone_wolf` · `complicated` |
| Aile/Arkadaşlıklar | `social` | `lone_ranger` · `crowded` · `safe_harbor` · `selective` |
| Genel Vibe | `vibe` | `transformation` · `struggle` · `pause` · `discovery` |

⚠ **Bu 16 değer anlatı motoruna bağlı.** Farklı bir değer gönderirsen DB reddeder (CHECK)
ve anlatı üretilemez. Değerleri değiştirme, yalnız kullanıcıya gösterdiğin **etiketleri**
sen yaz (Türkçe, insani, jargonsuz — aşağıdaki "Metin tonu"na bak).

**Kaydetme:**
```ts
await fetch('/api/journey/milestones', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ career, love, social, vibe }),  // 4'ü birden
})
// 200 → { ok: true }   |   400 → { error: 'invalid_answers' }
```
Tekrar cevaplanabilir (fikir değişebilir) — upsert.

---

## 1.2 — Kilit / Kilitli Kart (§5.2)

Recap sayfasında **kilitli bir Journey kartı** durur. Kilit açılınca kart animasyonla
genişler → `/journey` rotasına gider.

**Kilit kuralı:** Kullanıcının **sahip olduğu TÜM yıllık recap'ler izlenmiş** + **4 soru
cevaplanmış**.

**Durumu okuma** (server component'te):
```ts
import { getJourneyLockStatus } from '@/lib/journey/read'

const lock = await getJourneyLockStatus(user.id)
// {
//   unlocked: boolean
//   yearlyTotal: number       // sahip olduğu yıllık recap sayısı
//   yearlyViewed: number      // kaçını sonuna kadar izledi
//   milestonesAnswered: boolean
// }
```

**Kilitli kartta DÜRÜST ilerleme göster** — "kilitli" deyip bırakma, ne kaldığını söyle:
> *"Yolculuğun için 3 yılı daha izlemen gerekiyor (7/10)"*
> *"Son adım: yılını anlatan 4 soru"*

⚠ **İzleme işaretini BEN bağladım** (story-deck son karta gelince otomatik). Sen bir şey
yapma, sadece `yearlyViewed`'i oku ve göster.

---

## 1.3 — `/journey` Rotası

Yeni rota: `src/app/(dashboard)/journey/page.tsx`

**Kilitliyse:** `/recap`'e yönlendir (kimse URL'yi elle yazıp içeri giremesin).

**Veri okuma:**
```ts
import { getJourneyArc, getJourneyNarrativeText } from '@/lib/journey/read'

const arc = await getJourneyArc(user.id)          // null olabilir (hiç dinleme yok)
const narrative = await getJourneyNarrativeText(user.id)  // null olabilir (anket yok)
```

**`arc` şekli:**
```ts
{
  firstTrack: { title, artist, playedAt },   // kronolojik akışın başı
  lastTrack:  { title, artist, playedAt },   // ve sonu
  eras: [                                     // zevk evrimi — dönemler
    {
      label: 'Eklektik Hip-Hop',
      startYear: 2020,
      endYear: 2024,
      title: 'Eklektik Hip-Hop Dönemi',
      obsession: { title, artist, plays } | null,  // o dönemin takıntısı
    },
    …
  ],
  biggestShift: { from: 'Eklektik Hip-Hop', to: 'Eklektik Pop', year: '2025' } | null,
}
```

**Gerçek örnek (Efendim'in verisi) — tasarımını buna göre kur:**
```
Dua Lipa — "New Rules"  (Kasım 2017)   ← ilk şarkı
  2017        · Pop Dönemi
  2019        · Hip-Hop Dönemi
  2020–2024   · Eklektik Hip-Hop Dönemi   [Chef Bi — Olman Gerekli ×264]
  2025–2026   · Eklektik Pop Dönemi       [Don Toliver — Lose My Mind ×144]
INNA — "Morenito"  (bugün)             ← son şarkı

En büyük kayma: Eklektik Hip-Hop → Eklektik Pop  (2025)
```

**`narrative`:** anketten üretilen edebi paragraf (95–180 kelime). Sayfada bir yerde
göster — hero altı ya da kapanış.

---

## 1.4 — ⚠ GİZLİ MATRİS (§5.3) — dikkatli oku

Efendim'in kararı: kullanıcı, anlatının anketten geldiğini **hissetmemeli**; Rosso'nun
onu müziğinden okuduğunu sanmalı.

**Bunun için:**
- ❌ Anlatının yanına *"cevaplarına göre"*, *"anketine dayanarak"* **YAZMA**.
- ❌ Anket cevaplarını ekranda **geri gösterme** ("Kariyer: Kaotik" gibi bir özet yok).
- ✅ Anlatı sadece anlatı olarak dursun.

**AMA — sınır (Claude'un kararı, uy):**
- ❌ *"Bunu müziğinden okuduk"*, *"Verilerin bize şunu söyledi"* gibi **AÇIK İDDİA da YAZMA.**
- Yanılsama serbest, **yalan değil.** Sessiz kal, iddia etme.

---

## 1.5 — Görsel Dil (§6)

- **Mobil (9:16):** tek ekran, kaydırmasız, `flex-col justify-between`
- **Desktop (16:9):** `grid-cols-12`
- **Spring:** `{ stiffness: 380, damping: 34 }` — Rosso'nun kanonik motion kimliği
- **Geometrik primitifler** tür bazlı: `src/lib/story-deck/genre-geometry.ts` ZATEN VAR,
  story-deck'te kullanılıyor — Journey'de de yeniden kullan (yeni sistem icat etme).
- `prefers-reduced-motion` → animasyonlar sabit.

---

# İŞ 2 — FAZ 2.3 Tazelik Göstergesi (küçük, hazır bekliyor)

> Bu görev daha önce `cursor-faz2-tazelik-gostergesi-gorevi.md`'de verilmişti, **yapılmadı**.
> Backend hâlâ hazır. Ayrıntı o dosyada; özeti:

1. **"Son güncelleme" rozeti** — dashboard üstünde ince satır: *"Son güncelleme: 3 dk önce"*.
   Veri: `platform_connections.last_recently_played_sync_at` (SELECT yalnız, yazma yok).
   `formatRelativeTime` dashboard'da zaten var.
2. **"Yenile" düğmesi** — client component, `router.refresh()` çağırır. 5 sn disable + spinner.
3. Worker'ı **doğrudan çağırma** — tetik zaten server render'ında oluyor.

---

## Metin tonu (her iki iş için)

Rosso fısıldar, bağırmaz. Jargon kullanıcıya sızmaz.

| ❌ Kötü | ✅ İyi |
|---|---|
| "Sync tamamlandı" | "Son güncelleme: 3 dk önce" |
| "Kariyer preset'iniz: chaotic" | (hiç gösterme — Gizli Matris) |
| "Verileriniz analiz edildi" | (sessiz kal) |
| "Musical Journey unlocked!" | "Yolculuğun hazır." |
| "Recap'lerinizi izleyin" | "3 yıl daha, sonra yolculuk başlıyor." |

---

## Teslim kontrolü

- [ ] `npm run type-check` ✓
- [ ] `npm run lint` → **0 error** (uyarı olabilir)
- [ ] `npm run build` ✓
- [ ] Mobilde **390px'te yatay kaydırma YOK** (Rosso'da yasak — `scrollWidth` kontrol et)
- [ ] `prefers-reduced-motion` çalışıyor
- [ ] Sınır kontrolü boş dönmeli:
      `git status --short worker/ supabase/ src/lib/ src/app/api/ src/types/`
- [ ] Anket 4 değeri de API'nin beklediği slug'lardan (yukarıdaki tablo) gönderiyor
- [ ] Gizli Matris: hiçbir yerde anket cevabı geri gösterilmiyor, "müziğinden okuduk"
      iddiası da yok
