# Eşleşme Motoru — Üç Kulvar Ayrı Sıralama Planı

> **Kaynak:** `docs/ROSSO-ARKA-PLAN-REHBERI.md` §8.5, Efendim'in 1. notu (2026-07-12).
> **Durum:** ✅ CANLI (2026-07-13 öğleden sonra) — migration 0079-0082 uygulandı,
> `build_match_batch`+`get_match_slots` üç kulvar ayrı sıralıyor, UI'da (discover-client.tsx)
> üç yüzde+hero gösterimi var, 30 test profiliyle doğrulandı
> (`test-fixtures/ESLESME-TEST-SENARYOLARI.md` "Üç-Kulvar Sonrası" bölümü).
> **Hazırlayan:** Jarvis, 2026-07-13 (gece otonom çalışma + sabah karar turu + öğleden sonra uygulama).

---

## 1. Sorun — Şu An Ne Yapıyor

`build_match_batch` RPC'si (migration `0044_social_match_engine_rpc.sql`) her aday
için **tek bir birleşik skor** hesaplıyor:

```
S_core  = 0.40·şarkı_örtüşme + 0.30·sanatçı_örtüşme + 0.30·tür_kosinüsü
S_final = 0.85·S_core + 0.15·davranış_benzerliği
```

`şarkı_örtüşme` kendi içinde zaten `(now_overlap + evergreen_overlap) / 2` —yani
"Şu An" ve "Değişmeyenler" daha **skorlama aşamasında ortalanıp eritiliyor**. Sonra
tüm adaylar `raw_score DESC` sıralanıp **top-5** alınıyor (`0044` satır 172-177).

**Sonuç:** Nadir ortak sanatçı sinyali güçlü olan ama genel ortalaması düşük bir aday,
genel ortalaması yüksek ama hiçbir eksende öne çıkmayan bir adayın gerisinde kalabiliyor.
Üç farklı "bağlantı tipi" (şu-an ortak, çekirdek-zevk ortak, nadir-keşif ortak) birbirinin
içinde kayboluyor.

## 2. Efendim'in İstediği Tasarım

Üç kulvar **ayrı ayrı sıralanır**, sonra havuzdan en yükseklerden 5 tane seçilir —
kulvarların ortalaması alınmaz. Efendim'in verdiği örnek:

```
Şu An kulvarı        (sıralı): 5x, 4x, 3x, ...
Değişmeyenler kulvarı (sıralı): 4x, 2x, 1x, ...
Nadir Ortak kulvarı   (sıralı): 6x, 2x, 1x, ...
```

Üç kulvarın **birleşik havuzunda** en yüksek 5 değer seçilir: `6x(nadir), 5x(şuan),
4x(şuan), 4x(değişmeyen), 3x(şuan)` gibi — kulvar dağılımı değişken, bazen 5'i de
tek kulvardan çıkabilir. Her eşleşmenin **hangi kulvardan geldiği** (bağlantı tipi)
kullanıcıya gösterilir → "daha karakteristik" bir deneyim.

**Analoji (Efendim'in dediği gibi):** üç ayrı yarış, üç ayrı podyum; en hızlı 5 koşucu
hangi yarıştan çıkarsa çıksın alınır — üç yarışın ortalama hızı hesaplanmaz.

## 3. Teknik Tasarım

### 3.1 Kulvar tanımları

| Kulvar | Kaynak skor | Anlamı |
|---|---|---|
| `now` | `strip_overlap(a, b, is_evergreen=false)` | Şu anki dinleme örtüşmesi |
| `evergreen` | `strip_overlap(a, b, is_evergreen=true)` | Çekirdek/kalıcı zevk örtüşmesi |
| `rare` | nadir ortak sanatçı ağırlığı (bkz. 3.2) | "Kimse bilmiyor ama ikimiz de dinliyoruz" |

Mevcut `pair_match_score` içindeki `s_song`, `s_artist`, `s_genre`, `s_behav`
birleşimi **kaldırılmaz** — genel uyum puanı olarak `match_requests.raw_score`
gibi başka yerlerde hâlâ anlamlı. Ama `build_match_batch`'in aday seçim mantığı
değişir.

### 3.2 `rare` kulvarının skora çevrilmesi

Şu an `shared_rare` yalnızca **isim listesi** (`jsonb_agg(artist)`, en fazla 3),
sayısal bir skor değil. Kulvar sıralaması için sayısal bir `rare_score` gerekiyor:

```sql
-- shared_rare hesaplanırken zaten wa.w + wb.w (combined) var (0044 satır 119).
-- rare_score = 1 / combined_ortalaması gibi ters-ağırlıklı bir normalize gerekir
-- (düşük toplam ağırlık = nadir = yüksek rare_score). Aralık normalizasyonu
-- (min-max veya sigmoid) ile 0..1'e çekilir, diğer kulvarlarla kıyaslanabilir olsun.
```

Bu, en hassas kısım — "nadirlik"i tek bir sayıya indirmek. Öneri: adayın tüm nadir
ortak sanatçılarının `combined` değerlerinin **tersinin toplamı**, sonra o kullanıcının
tüm adaylar arası min-max normalize edilmiş hali.

### 3.3 RPC değişikliği

`build_match_batch` içinde:

1. Aday havuzu aynı kalır (cinsiyet/block/pass/anti-tekrar filtreleri — §build_match_batch
   satır 156-171 dokunulmaz).
2. Her aday için üç kulvar skoru ayrı ayrı hesaplanır (`pair_match_score` genişletilir
   veya üç ayrı yardımcı fonksiyon çağrılır).
3. Üç kulvar **ayrı ayrı** `ORDER BY ... DESC` sıralanır (üç ayrı CTE).
4. Birleşik havuzdan en yüksek skorlu 5 satır seçilir, **hangi kulvardan geldiği**
   (`match_type: 'now' | 'evergreen' | 'rare'`) satıra eklenir.
5. Aynı aday birden fazla kulvarda üst sıradaysa **dedup kuralı** (Efendim kararı,
   2026-07-13 — bkz. §3.6): aday **yalnızca bir kez** görünür, hangi kulvardan
   geleceği "en yüksek tekil skor" kuralıyla belirlenir.

### 3.4 Şema değişikliği

`match_daily_slots` tablosuna yeni sütun:

```sql
ALTER TABLE public.match_daily_slots
  ADD COLUMN match_type TEXT NOT NULL DEFAULT 'now'
    CHECK (match_type IN ('now', 'evergreen', 'rare'));
```

Mevcut `now_overlap`/`evergreen_overlap`/`shared_rare` sütunları korunur (görüntüleme
için zaten gerekliler) — yalnızca **hangi kulvarın adayı öne çıkardığını** işaretleyen
yeni bir alan eklenir.

### 3.6 Dedup kuralı (Efendim kararı, 2026-07-13)

Bir aday birden fazla kulvarda üst sıradaysa, **her zaman en yüksek tekil skor
kazanır**. Eşitlik durumunda diğer kulvarlara bakılır (ikinci en yüksek skor
karşılaştırılır, o da eşitse üçüncü — pratikte gerçek sayılarla eşitlik neredeyse
imkânsız, ama tie-break kuralı net olsun diye tanımlı).

**Efendim'in örneği:**
```
Aday X: now=6x, evergreen=4x   → en yüksek tekil skoru 6x (now)
Aday Y: now=5x, evergreen=6x   → en yüksek tekil skoru 6x (evergreen)
```
İkisi de en-yüksek-6x'e sahip → eşitlik → ikinci sıradaki skorlara bakılır:
X'in ikincisi 4x, Y'nin ikincisi 5x → **Y öne geçer** (5x > 4x).

Bu, "üç ayrı yarış, en hızlı 5 koşucu" modelini bozmuyor — yalnızca aynı koşucu
(aday) birden fazla yarışta üst sıradaysa, o koşucunun **en iyi derecesi** hangi
yarıştaysa o yarışın ödülünü kazanıyor, ikinci kez sahneye çıkmıyor.

**SQL karşılığı:** Aday bazında `GREATEST(now_score, evergreen_score, rare_score)`
alınır, bu üç kulvarın **birleşik havuzunda** `ORDER BY greatest_score DESC` ile
sıralanıp top-5 seçilir (eşitlikte ikinci-en-yüksek `ORDER BY` ifadesine ek sütun
olarak eklenir). Aday hangi kulvarda `greatest_score`'a ulaştıysa `match_type` o
kulvar olur.

### 3.7 Hero + diğer skorların gösterimi (Efendim kararı, 2026-07-13)

Her eşleşmede **üç kulvarın skoru da** kullanıcıya gösterilir, baskın olan (dedup
kuralıyla belirlenen kulvar) **hero/vurgulu** olur. Efendim'in örneği: "Şu An %96,
Değişmeyenler %78, Nadir Ortak %54" gibi üçü birden görünür, %96 (now) hero.

**Şema etkisi:** `match_daily_slots`'a üç kulvarın skorunu da (0-1 aralığında,
normalize edilmiş) yazmak gerekiyor — `now_overlap`/`evergreen_overlap` zaten var,
`rare_score` (bkz. §3.2) yeni eklenmeli. `match_type` hangisinin hero olduğunu
işaretler, üçü de satırda birlikte durur (UI hepsini render edip birini büyütür).

### 3.8 UI etkisi

Eşleşme kartında **üç kulvarın yüzdesi** + hero olan görsel olarak büyük/vurgulu.
Rozet/etiket metinleri ("Şu an aynı şeyleri dinliyorsunuz" / "Yıllardır aynı zevk" /
"Nadir ortak keşif") Cursor'ın UI oturumunda kesinleşir — bu plan yalnızca backend'i
ve veri sözleşmesini (üç skor + hero işareti) kapsıyor.

## 4. Uygulama Adımları (taslak)

- [ ] `rare_score` normalizasyon formülünü netleştir (min-max vs sigmoid, canlı veriyle test)
- [ ] Migration: `match_daily_slots`'a `match_type` (CHECK 'now'/'evergreen'/'rare') +
      `rare_score` sütunları
- [ ] `build_match_batch` RPC'sini üç-CTE + `GREATEST(...)` dedup yapısına çevir
      (migration, yeni dosya `00XX_...`)
- [ ] 40 test profili üzerinde ölç — kulvar dağılımı gerçekten heterojen mi?
      (`test-fixtures/ESLESME-TEST-SENARYOLARI.md`'deki senaryolarla kıyaslanabilir —
      plan öncesi/sonrası aynı kullanıcılarla karşılaştırma yapılacak)
- [ ] `docs/reference/sosyal-platform-kararlari.md` §1.11'i güncelle (otorite doküman)
- [ ] UI: üç skor + hero işareti veri sözleşmesi netleşince Cursor oturumuna devret
      (rozet metinleri orada kesinleşir)

## 5. Açık Sorular — KAPANDI (2026-07-13, Efendim kararı)

Dedup ve hero-gösterim kararları §3.6-3.8'e işlendi. Kalan tek açık soru:

1. **Kulvar başına minimum eşik var mı?** Örn. `rare` kulvarında hiç ortak nadir sanatçı
   yoksa (skor 0), o kulvardan aday seçilmemeli — aksi halde "0 skorlu nadir eşleşme"
   saçma olur. (Efendim'in "her zaman en yüksek skorlu kazanır" kuralı zaten bunu büyük
   ölçüde çözüyor — skor 0 ise zaten en yüksek olamaz — ama üç kulvarın hepsi 0'sa aday
   havuza hiç girmemeli mi, yoksa en azından bir kulvarda pozitif skor yeterli mi netleşmeli.)

## 6. Risk / Geriye Uyum

- Mevcut `pair_match_score` fonksiyonu **korunur**, silinmez (başka çağıranları olabilir
  — kontrol edilecek).
- `match_daily_slots` üzerindeki mevcut satırlar `match_type` default `'now'` alır,
  geriye dönük veri bozulmaz.
- Bu değişiklik yalnızca `build_match_batch`'in **aday seçim mantığını** değiştiriyor;
  RLS/güvenlik guard'ları dokunulmaz.
