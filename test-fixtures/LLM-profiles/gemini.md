# Gemini — Test Profilleri

## Örtüşme Haritası

Test için kurguladığım çapraz eşleşme (cross-match) haritası şu şekildedir:

| Çift | Senaryo |
|---|---|
| P1 ve P2 | Yüksek eşleşme (High match). Ortak şarkı ve sanatçı örtüşmeleri yüksek. |
| P3 ve P4 | Orta eşleşme (Medium match). Şarkılar farklı, türler (genres) aynı. |
| P2 ve P5 | Nadir ortak (Rare common). Çoğu kişinin dinlemediği bir şarkıyı paylaşıyorlar. |
| P5 | Düşük eşleşme (Low match/Control group). Diğerleriyle genelde uyumsuz. |

Aşağıda veritabanınıza (database) ekleyebileceğiniz sentetik profil verileri bulunmaktadır. Tüm `track_id` formatları, yönergedeki `küçükharf(şarkı)|küçükharf(sanatçı)` kuralına uygundur.

---

## U1 — Selin

### A) Social Profile

- **username:** `selinnight`
- **birth_date:** 1999-04-12
- **gender:** female
- **gender_pref:** `["male", "female"]`
- **is_discoverable:** true
- **profile_interests:** `["concerts", "vintage"]`

### B) Listening History & Behavior

**Davranış (Behavior):** Gece dinleyicisi (night owl), sabırsız (yüksek skipped oranı).

**play_events Örnekleri:**

- `track_id`: `505|arctic monkeys`
- `track_id`: `fluorescent adolescent|arctic monkeys`
- `genres`: `["indie rock", "alternative"]`

---

## U2 — Cem

### A) Social Profile

- **username:** `cemshuffle`
- **birth_date:** 1997-08-22
- **gender:** male
- **gender_pref:** `["female"]` (P1 ile çift taraflı eşleşme sağlar)
- **is_discoverable:** true

### B) Listening History & Behavior

**Davranış (Behavior):** Sürekli karışık modda (shuffle: true), şarkıları atlamadan dinler (skipped: false).

**play_events Örnekleri:**

- `track_id`: `505|arctic monkeys` (P1 ile %40 ağırlıklı şarkı örtüşmesi)
- `track_id`: `in the waiting line|zero 7` (P5 ile nadir ortak sinyali)

---

## U3 — Kaan

### A) Social Profile

- **username:** `kaanbeat`
- **birth_date:** 2001-11-05
- **gender:** male
- **gender_pref:** `["male"]`
- **is_discoverable:** true

### B) Listening History & Behavior

**Davranış (Behavior):** Bilinçli seçim yapar (`reason_start`: clickrow) ve sonuna kadar dinler (`ms_played` yüksek).

**play_events Örnekleri:**

- `track_id`: `sicko mode|travis scott`
- `track_id`: `god's plan|drake`
- `genres`: `["hip-hop", "rap"]`

---

## U4 — Ali

### A) Social Profile

- **username:** `aliflow`
- **birth_date:** 1995-02-14
- **gender:** male
- **gender_pref:** `["male", "female"]` (P3 ile çift taraflı eşleşir)
- **is_discoverable:** true

### B) Listening History & Behavior

**Davranış (Behavior):** Gündüz saatlerinde dinler (daytime listener), platform genelde YouTube.

**play_events Örnekleri:**

- `track_id`: `c.r.e.a.m.|wu-tang clan`
- `track_id`: `juicy|the notorious b.i.g.`
- `genres`: `["hip-hop", "rap"]` (P3 ile ortak şarkı yok, ancak %30 ağırlıklı tür kosinüsü benzerliği yüksek)

---

## U5 — Eda

### A) Social Profile

- **username:** `edaswing`
- **birth_date:** 1996-09-30
- **gender:** female
- **gender_pref:** `["male"]`
- **is_discoverable:** true

### B) Listening History & Behavior

**Davranış (Behavior):** Uzun oturumlar halinde dinler, düşük sabırsızlık (skipped: false).

**play_events Örnekleri:**

- `track_id`: `take five|the dave brubeck quartet`
- `track_id`: `in the waiting line|zero 7` (P2 ile eşleştiğinde buz kırıcı nadir ortak olarak gösterilir)
- `genres`: `["jazz", "instrumental"]`

---

## Pratik Bir Not

Manuel olarak oluşturulan 5 profil, ana logici (core logic) doğrulamak için yeterlidir. Ancak ağırlıklı skorların (weighted scores) (`0.85 × çekirdek + 0.15 × davranış`) gerçek dünya (real-world) varyasyonlarını test etmek için bu statik yaklaşım yeterli gelmeyecektir. Sistemin dayanıklılığını (robustness) ölçmek için bir sentetik veri jeneratörü (synthetic data generator) yazmanız daha güvenilir sonuçlar verecektir. Sistemin veriyi bu kadar manuel işlemesi uzun vadede hata payını artırabilir.
