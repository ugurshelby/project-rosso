# Karar #7 — Zıt-Kutup Öneri Motoru

> **Durum:** ✅ TAMAMLANDI (2026-07-15) — V1=D + FAZ 3 sosyal çevre canlıda
> **Kaynak:** `sosyal-filtreleme-ve-oneri-plani.md` §4, `rosso-production-continuous-plan.md`  
> **İlişkili:** FAZ 1 sert filtreler ✅ canlı (migration 0081) · FAZ 2 zıt-kutup ✅ canlı (migration 0094) · FAZ 3 sosyal çevre ✅ canlı (migration 0094)
> **Hafıza:** `karar-7-zit-kutup-v1-hazir` (Claude memory)

## Doküman-kod taraması + tamamlayıcı iş (2026-07-15, ikinci oturum)

- `docs/reference/sosyal-platform-kararlari.md` §1.11/§2.1/§2.3/§2.5 güncellendi — kod
  dokümanın önündeydi (üç-kulvar, zıt-kutup+sosyal çevre, sert filtreler hiç
  yazılmamıştı), şimdi tutarlı.
- **Ortak sayaç eksikliği bulundu+kapatıldı:** §2.1 "X ortak sanatçı · Y ortak
  şarkı" vaadi hiç kodlanmamıştı (`pair_match_score` yalnız ORAN döndürüyordu,
  gerçek COUNT yoktu). Migration `0096_shared_overlap_counts.sql`:
  `pair_match_score`/`get_match_slots`/`get_suggestions`'a `shared_artist_count`/
  `shared_track_count` eklendi; `discover.ts` + `discover-client.tsx` + CSS
  güncellendi.
- **Block sonrası profil sızıntısı bulundu+kapatıldı:** §3.4 "engelleyenin
  profilini sohbet üstünden de göremez" davranışı `messages.ts`'de hiç yoktu
  (`getConversations`/`getConversation` block durumuna bakmıyordu). `are_blocked`
  RPC'siyle iki yönlü kontrol eklendi, bloklu karşı tarafın adı/avatarı
  "Rosso Kullanıcısı" ile maskeleniyor artık.
- **Zincirleme REVOKE hatası (3. kez) bulundu+kapatıldı:** `0096`'nın
  `pair_match_score` DROP+CREATE'i fonksiyonu yeniden `anon`'a açtı (`0095`'in
  düzelttiği aynı "FROM public unuttu" deseni) — `0097` ile kapatıldı. Genel
  taramada `genre_contrast_raw`'ın da (migration `0094`'ten beri) aynı hatayı
  taşıdığı bulundu — `0098` ile kapatıldı. **Artık `anon`'a açık hiçbir
  SECURITY DEFINER fonksiyon yok** (canlıda ölçüldü, `NULL` döndü).
- type-check/lint (0 error)/test (345/345) temiz.

## Uygulama özeti (2026-07-15)

- `migration 0094_discover_contrast_and_social_circle.sql`: `genre_contrast_raw()`
  yardımcısı + `get_social_circle_candidates()` (takip grafiğinin 2. derecesi) +
  `get_suggestions()` yeniden yazıldı (iki katmanlı: sosyal birincil, zıt-kutup
  fallback sosyal aday < 3 ise).
- **`MIN_BEHAVIOR_THRESHOLD` ölçüldü, tahmin edilmedi:** 30 test profili + gerçek
  kullanıcı, 325 çift üzerinde `behavior_similarity` dağılımı ölçüldü — medyan
  0.94, alt çeyrek (p25) 0.85. Plan taslağındaki "sabit 0.25-0.35" hiçbir adayı
  elemezdi (dağılım çok daha yüksek merkezli) — **0.85** (alt çeyrek) kullanıldı.
- Dedup: `contrast_pool` sorgusu `NOT EXISTS (... social ...)` ile sosyal
  adayları baştan hariç tutuyor — aynı kişi iki listede asla çıkmaz.
- TS: `DiscoverCandidate.source: 'social' | 'contrast'` eklendi
  (`src/lib/social/discover.ts`), UI'da yalnız `contrast` kaynaklı kartlarda
  "Keşif önerisi" etiketi gösteriliyor (`discover-client.tsx`).
- Doğrulama: SQL seviyesinde ham mantığın her parçası ayrı ayrı test edildi
  (sosyal 2.derece havuzu, zıt-kutup havuzu + behavior eşiği, `_affinity_pct`) —
  gerçek kullanıcı JWT'si olmadan `get_suggestions`'ın kendisi uçtan uca
  çağrılamadı (guard `auth.uid()` gerektiriyor, service_role bile geçemiyor —
  tasarım gereği, `get_match_slots` ile aynı desen). type-check/lint(0 error)/
  build/test(345/345) temiz. **Efendim'in gerçek hesabıyla canlı UI testi
  öneriliyor.**

---

## 0. Efendim kararı — özet (bağlayıcı)

| Madde | Karar |
|---|---|
| **V1 tanım** | **D** — Genre contrast ana skor; davranış benzerliği **eşik** (çarpan değil) |
| **Ele** | **C** — `rare` ile kavramsal çakışır; "hiç ortak yok" soğuk; RPC karmaşık |
| **Ertele (V2)** | **B** — Anlatısı en güçlü; `mainstream_ness` henüz launch'a bağlanmayacak |
| **A'nın ruhu** | Korunur — davranış benzerliği atılmaz, yalnızca skor çarpanı olmaktan çıkar |
| **Yol haritası** | D ile V1 çıkar → `mainstream_ness` olgunlaşınca B üstüne eklenir (çakışmaz) |

### İkincil kurallar (kilitli)

| Soru | Cevap |
|---|---|
| Fallback eşiği | Sosyal aday **&lt; 3** → zıt-kutup doldurur |
| Dedup | **Evet** — aynı kişi iki listede çıkmaz |
| UI etiketi V1 | **"Keşif önerisi"** (alt metin opsiyonel, sonra) |
| Swipe/pass | Mevcut eşleşme swipe altyapısı — **ayrı sistem yok** |
| Boş havuz | Sert filtre sonucu / sosyal / zıt hepsi boşsa → **empty-state**, sahte öneri yok |

---

## 1. Bu ne, ne değil?

| | |
|---|---|
| **Zıt-kutup** | Keşfet (Discover) akışındaki **öneri motoru** modu |
| **Değil** | Günlük 5 eşleşme slotunun (`build_match_batch`) kulvarı |
| **Değil** | Üç-kulvar sıralamasının parçası (Şu An / Değişmeyenler / Nadir) |

**Besleme sırası (2026-07-13 + 07-14):**

```
1. Sosyal çevre (birincil) — takip grafiği, 2. derece bağlantılar
2. Zıt müzik zevki (fallback) — sosyal aday < 3 ise D skorıyla doldur
```

Her iki mod da **aynı sert filtreleri** okur (`user_match_filters` — yaş, şehir, ilgi, ters-ilgi).

---

## 2. Neden D seçildi? (karar gerekçesi)

> *"Zıt kutup hangi eksende?"* — cevaplandı: **tür farkı ana eksen, davranış sadece güvenlik eşiği.**

| Aday | Karar | Neden |
|---|---|---|
| **C** | ❌ **Ele** | `rare` kulvarıyla kavramsal çakışır (eşleşmedeki "nadir ortak" vs keşifteki "hiç kesişim yok" — kullanıcı ayrımı yapamaz). RPC karmaşık. "Hiç ortak yok" keşif değil, **soğuk**. Matriste en kötü yanlış-öneri + karmaşıklık. |
| **B** | ⏸ **V2** | Anlatısı en güçlü ("opposites attract", pazarlanabilir). Ama `mainstream_ness` güvenilir mi vs az veri = "niş" görünümü belirsiz — **doğrulanmamış metriğe V1 bağlanmaz**. |
| **A** | 🟡 Ruh korunur | Davranış × genre çarpanı bazen "rastgele insanlar" hissi verir; "zıt" net görünmeyebilir. |
| **D** | ✅ **V1** | A+B'nin ucuz sadeleştirmesi: genre contrast ana skor, davranış **threshold**. Mevcut `TasteProfile` sinyalleriyle hemen uygulanır; matriste en düşük yanlış-öneri riski + en düşük RPC karmaşıklığı. |

**Yol haritası:** D iskeleti → kullanıcı / geçmiş derinleşince B zenginleştirmesi. İkisi çelişmez.

---

## 3. Tanım arşivi (tarihsel — seçim gerekçesi için)

### Yorum A — "Farklı tür, benzer dinleyici" (ruhu D'de)

Genre kosinüsü düşük + davranış benzerliği **çarpan**. Hikâye güçlü ama "zıt" hissi zayıf kalabilirdi.

### Yorum B — "Mainstream ↔ Niş" (V2 adayı)

`mainstream_ness` farkı maximize. Anlatı en net; veri olgunluğu şart.

### Yorum C — "Nadir ortak + tür zıtlığı" — ELE

`rare` ile çakışır; soğuk hissiyat; kodlanmayacak.

### Yorum D — V1 (seçilen)

**Genre contrast maksimum skor; davranış yalnız eşik** — çok uçumsuzları ele, skora çarpma.

---

## 4. Karar matrisi (karar anı)

| Kriter | A | B | C | D |
|---|---|---|---|---|
| Mevcut veriyle uygulanabilir | ✅ | 🟡 | ✅ | ✅ |
| Kullanıcıya anlatılabilir | 🟡 | ✅ | ❌ | 🟡 |
| Dating "çekicilik" | 🟡 | ✅ | 🟡 | 🟡 |
| Yanlış öneri riski | Orta | Orta-yüksek | Yüksek | **Düşük** |
| RPC karmaşıklığı | Orta | Düşük | Yüksek | **Düşük** |

---

## 5. Teknik taslak — V1 (D)

**Yeni fonksiyon:** `build_discover_contrast_batch(p_user_id, p_limit)`

- `build_match_batch`'e **dokunmaz**
- `get_suggestions` genişletilir veya ayrı RPC birleştirir
- Akış:

```text
1. user_match_filters → aday havuzu daralt (FAZ 1 ✅)
2. Takip grafiği → sosyal çevre adayları (FAZ 3)
3. Eğer sosyal aday < 3 → genre_contrast sıralı doldur (FAZ 2 / D)
   · behavior_similarity < MIN_BEHAVIOR_THRESHOLD → aday ELENİR (skora çarpılmaz)
4. Dedup (sosyal ∩ zıt boş kesişim) + limit → Discover UI
5. Toplam aday 0 → empty-state (sahte öneri YOK)
```

**contrast_score (D):**

```sql
-- Ana skor: tür zıtlığı
genre_contrast := 1 - genre_cosine(a, b)

-- Davranış: çarpan DEĞİL, kapı
WHERE behavior_similarity(a, b) >= MIN_BEHAVIOR_THRESHOLD

-- Sıralama
ORDER BY genre_contrast DESC
```

`MIN_BEHAVIOR_THRESHOLD` uygulama oturumunda canlı veriyle kalibre edilir (taslak: mevcut
`behavior_similarity` dağılımının alt çeyreği veya sabit 0.25–0.35 — **ölçülerek** seçilir,
tahminle kodlanmaz).

Normalizasyon: kullanıcının adayları arasında min-max veya percentile (üç-kulvar
dersiyle tutarlı).

**UI V1:** Etiket = `"Keşif önerisi"`. Alt metin (*"Farklı zevk, benzer ritim"*) opsiyonel sonraki polish.

**Etkileşim:** Swipe/pass = mevcut match swipe altyapısı.

---

## 6. Ürün kuralları (kilitli)

| Kural | Kaynak |
|---|---|
| Zıt-kutup eşleşme kulvarı **değil** | Efendim 2026-07-13 |
| Sert filtreler tüm öneri kanallarında geçerli | Efendim 2026-07-13 |
| Sosyal çevre **birincil**, zıt-kutup **fallback** (&lt; 3) | Efendim 2026-07-13 / 07-14 |
| Dedup: aynı kişi iki listede **yok** | Efendim 2026-07-14 |
| Boş havuzda sahte öneri **yok** | Efendim 2026-07-14 |
| Takip ağı boş kullanıcıya yine de D ile bir şey gösterilmeli (filtre izin veriyorsa) | Plan §5 + D |
| V2: `mainstream_ness` olgunlaşınca B katmanı | Efendim 2026-07-14 |

---

## 7. Açık sorular

### Ana soru — ✅ KAPANDI

> Zıt-kutup hangi eksende? → **D (V1)** · C ele · B V2

### İkincil — ✅ KAPANDI

Tümü §0 tablosunda. Uygulama sırasında yalnız **kalibrasyon** kalır: `MIN_BEHAVIOR_THRESHOLD` değeri (ölçümle).

---

## 8. Test senaryoları (D)

Mevcut test profilleri: `test-fixtures/ESLESME-TEST-SENARYOLARI.md`

| Profil çifti | Beklenen (D) |
|---|---|
| U1 (shoegaze) ↔ U5 (Türk pop) | Yüksek `genre_contrast` → zıt listede üst sıralar (davranış eşiği geçiyorsa) |
| U1 ↔ U2 (yüksek tür örtüşme) | Düşük contrast → listede olmamalı / sonda |
| Aynı kişi sosyal listede | Zıt listede **yeniden çıkmaz** (dedup) |
| Sosyal aday ≥ 3 | Zıt-kutup **tetiklenmez** (fallback kapalı) |
| Sosyal aday 0–2 | Zıt-kutup doldurur |
| Sert filtre sonrası 0 aday | Empty-state, sahte kart yok |
| Davranış eşiği altı + yüksek genre contrast | **Elenir** (D kapısı) |

---

## 9. Uygulama sırası

| Sıra | İş | Durum |
|---|---|---|
| 1 | Efendim tanım seçer (A/B/C/D) | ✅ D |
| 2 | `docs/reference/sosyal-platform-kararlari.md` § öneri motoru güncelle | ⏭ uygulama oturumu |
| 3 | `build_discover_contrast_batch` migration + threshold kalibrasyonu | ⏭ |
| 4 | FAZ 3 sosyal çevre (birincil besleme; paralel veya önce) | ⏭ |
| 5 | `get_suggestions` / Discover UI — "Keşif önerisi" + swipe reuse | ⏭ |
| 6 | Test profilleriyle doğrula | ⏭ |
| 7 | (V2) `mainstream_ness` olgunlaşınca Yorum B katmanı | ⏸ sonra |

**Tahmini süre:** FAZ 2 (D) tek başına 1–2 implementasyon oturumu; FAZ 3 ayrı.

---

## 10. Referanslar

| Dosya | İçerik |
|---|---|
| `docs/plans/sosyal-filtreleme-ve-oneri-plani.md` | Ana plan §4–§5 |
| `docs/archive/plans-done/eslesme-motoru-uc-kulvar-plani.md` | Eşleşme (ayrı sistem) |
| `src/lib/social/discover.ts` | Keşfet okuma katmanı |
| `src/lib/vibe-cards/match.ts` | Benzer sinyal vektörü örneği |
| `docs/reference/sosyal-platform-kararlari.md` | Sosyal modül otoritesi |

---

## 11. Özet

**Tek cümle:** V1 zıt-kutup = **genre contrast sıralı keşif fallback'i**, davranış yalnız eşik; sosyal &lt; 3'te devreye girer; C yok, B sonra.

**Sıradaki adım:** Uygulama oturumu — RPC + Discover entegrasyonu (plansız kod yok; bu doküman yetki).
