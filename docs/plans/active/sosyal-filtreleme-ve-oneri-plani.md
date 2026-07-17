# Sosyal Filtreleme + Zıt-Kutup Öneri Motoru Planı

> **Kaynak:** `docs/ROSSO-ARKA-PLAN-REHBERI.md` §8.5, Efendim'in 2. notu (2026-07-12).
> **Durum:** FAZ 1 (sert filtreler + UI paneli) ✅ CANLI (2026-07-13, migration 0081).
> FAZ 2 (zıt-kutup): tanım ✅ **V1 = Yorum D** (Efendim 2026-07-14) — uygulamaya hazır;
> bkz. `karar-7-zit-kutup-oneri-motoru.md`. FAZ 3 (sosyal çevre) hâlâ 📝 PLAN.
> C ele · B = V2 (`mainstream_ness` olgunlaşınca).
> **Hazırlayan:** Jarvis, 2026-07-13 (gece otonom çalışma + sabah karar turu + öğleden sonra FAZ 1 uygulama).
> **İlişkili:** [[eslesme-motoru-uc-kulvar-plani.md]] — bu plan onun ÜZERİNE oturur
> (önce üç-kulvar netleşmeli, filtreler her kulvara da uygulanacak).

---

## 1. Efendim'in İstediği — İki Ayrı Sistem

Notlardan iki farklı ama ilişkili özellik çıkıyor, **karıştırılmamalı**:

### Sistem A — Kullanıcı Filtreleri (kesin, sert filtre)
Kullanıcının **kendi** eşleşme havuzunu daraltması: yaş aralığı, tek şehir, ilgi
alanı benzerliği. Bunlar **AND** mantığıyla çalışır — filtreye uymayan aday havuza
hiç girmez (tıpkı bugünkü cinsiyet filtresi gibi, `build_match_batch` satır 162-163).

**Genişletilmiş fikir:** Kullanıcı yalnızca "benim gibi" filtreleyemez, **karşı
tarafın ilgi alanını** da filtreleyebilir — kendisinde olmayan bir ilgiyi arayabilir.
Örnek (Efendim'in verdiği): "ben makyaj ilgilenmem ama karşı tarafta olsun isterim."

### Sistem B — Öneri Motoru Esnekliği (zıt-kutup + sosyal çevre)
Bugünkü motor yalnızca "sana en yakın zevk" mantığında. Efendim ikinci bir mod
istiyor: **zıt kutupların çekiciliği** + **sosyal çevre yakınlığı** (takip/takipçi
ağı — "arkadaşının arkadaşı" gibi).

> Not: `follows` tablosu zaten var (migration 0042), ama eşleşme motorunda hiç
> kullanılmıyor — şu an yalnızca sosyal takip özelliği olarak duruyor.

## 2. Kapsam Ayrımı — Neden Çok Fazlı Olmalı

Bu tek oturumda bitecek bir iş değil. Üç bağımsız alt-sistem var, her biri kendi
şema + RPC + UI gerektiriyor:

1. **Filtre altyapısı** (yaş/şehir/ilgi alanı — sert AND filtreler)
2. **Ters-ilgi filtresi** (kendinde olmayan ama karşıda istenen ilgi — ayrı bir alan modeli gerektirir)
3. **Zıt-kutup öneri modu** (skorlama mantığında yeni bir "ters benzerlik" ekseni)
4. **Sosyal çevre ağırlığı** (`follows` grafiğinden mesafe hesabı — yeni bir graph query sınıfı)

## 3. FAZ 1 — Sert Filtreler (Sistem A, en düşük risk)

### 3.1 Veri kaynağı — zaten var mı?

- **Yaş:** `social_profiles.birth_date` zaten var (migration 0042). Hesaplanabilir.
- **Şehir:** `social_profiles.city` zaten var (migration 0059, profil kişisel bilgiler fazından).
- **İlgi alanı:** `profile_interests.interest_key` zaten var (~90 sabit key,
  `src/lib/social/profile-constants.ts`).

**Sonuç:** Üçü de şemada mevcut — yeni tablo gerekmiyor, yalnızca **filtre parametrelerini
tutacak bir tercih tablosu** ve `build_match_batch`'in `WHERE` bloğuna ek koşullar
gerekiyor.

### 3.2 Yeni tablo — `user_match_filters`

```sql
CREATE TABLE public.user_match_filters (
  user_id       UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  age_min       SMALLINT,
  age_max       SMALLINT,
  same_city_only BOOLEAN NOT NULL DEFAULT false,
  interest_keys TEXT[] NOT NULL DEFAULT '{}',  -- "bu ilgi alanlarından en az biri olsun"
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 3.3 `build_match_batch` genişletmesi

Aday CTE'sine ek `WHERE` koşulları (kullanıcının filtre satırı varsa):
- `age_min/age_max` → `birth_date` üzerinden yaş hesabı
- `same_city_only` → `sp.city = (kendi city'm)`
- `interest_keys` → `EXISTS (SELECT 1 FROM profile_interests WHERE user_id = cand AND interest_key = ANY(filters.interest_keys))`

**Netleşti (2026-07-13, Efendim kararı):** Filtreleme mantığı hem eşleşme hem öneri
için **aynı**: "benim seçtiğim kriterlerdeki insanları göster, diğerlerini gösterme
bile" — sert bir ön-eleme katmanı. Sistem A'daki tüm filtreler (yaş/şehir/ilgi alanı/
ters-ilgi) yalnızca ana eşleşmede değil, **§4 zıt-kutup önerisinde ve §5 sosyal-çevre
önerisinde de** aday havuzunu daraltmak için kullanılır — üçü de aynı `user_match_filters`
satırını okur. Yani filtre bir kez ayarlanır, tüm öneri kanallarında geçerli olur.

### 3.4 Ters-ilgi filtresi (§1'deki "makyaj" örneği)

Ayrı bir alan gerekiyor çünkü "benim ilgim" ile "karşı taraftan istediğim" farklı
kavramlar:

```sql
ALTER TABLE public.user_match_filters
  ADD COLUMN desired_partner_interests TEXT[] NOT NULL DEFAULT '{}';
```

Filtre: `EXISTS (... interest_key = ANY(desired_partner_interests))` — kendi
ilgi alanlarından bağımsız çalışır.

## 4. FAZ 2 — Zıt-Kutup Öneri Modu (Sistem B, orta risk) — **BU, EŞLEŞME DEĞİL, ÖNERİ MOTORU**

**Netleşti (2026-07-13, Efendim kararı):** Zıt-kutup, `build_match_batch`'in (günlük
5 eşleşme slotu) bir kulvarı DEĞİL — ayrı bir **öneri motoru** özelliği. Efendim'in
sözü: "Öneri de hem sosyal çevre hem de fallback zıt müzik zevki var." Yani öneri
motorunun (keşif/discover akışı, `src/lib/social/discover.ts`) iki beslemesi olacak:
1. **Sosyal çevre** (bkz. §5) — birincil kaynak
2. **Zıt müzik zevki** — sosyal çevre yetersizse (takip ağı zayıfsa) **fallback**

Bu, [[eslesme-motoru-uc-kulvar-plani.md]]'deki üç kulvara **eklenmez** — o plan yalnızca
günlük eşleşme slotlarını kapsıyor. Zıt-kutup, "keşfet" sayfasındaki ayrı bir öneri
akışı için.

**Zıt-kutup tanımı — ✅ KAPANDI (2026-07-14):** V1 = **Yorum D**.
Genre contrast = ana skor; `behavior_similarity` = **eşik** (çarpan değil).
C ele (rare çakışması + soğuk hissiyat). B V2'ye (`mainstream_ness` olgunlaşınca).
Tam kurallar + ikinciller: `docs/plans/done/karar-7-zit-kutup-oneri-motoru.md`.

### V1 yaklaşım (uygulanacak)

`build_discover_contrast_batch`: `genre_contrast := 1 - genre_cosine`, sıralama buna
göre; davranış eşiğinin altındakiler elenir. Sosyal aday &lt; 3 → doldur; dedup;
UI "Keşif önerisi"; swipe mevcut altyapı; boş havuzda empty-state.
`build_match_batch`'e dokunulmaz.

## 5. FAZ 3 — Sosyal Çevre Ağırlığı (`follows` grafiği)

**Fikir:** Takip ettiklerinin takip ettikleri → "arkadaşının arkadaşı" havuzuna
bonus ağırlık. Efendim'in notu: bu bir **fallback zenginleştirmesi**, ana filtre
değil ("kimse ile takipleşmeyen bir kullanıcı bir şey göremez" riski doğru tespit
edilmiş).

### Teknik yaklaşım

```sql
-- 2. derece takip mesafesi: benim takip ettiklerimin takip ettiği kişiler
WITH my_follows AS (SELECT followee_id FROM follows WHERE follower_id = p_user_id),
     second_degree AS (
       SELECT DISTINCT f2.followee_id
       FROM follows f2
       WHERE f2.follower_id IN (SELECT followee_id FROM my_follows)
         AND f2.followee_id <> p_user_id
     )
```

Bu bir **bonus çarpanı** olarak skora eklenir (örn. 2. derece takipteyse +%10),
tek başına filtre olmaz — Efendim'in "ağırlık fallback gibi çalışır" notuna sadık.

**Performans notu:** `follows` tablosu büyüdükçe bu sorgu pahalılaşabilir
(N-derece graph traversal). İlk sürümde yalnızca 2. dereceyle sınırlı kalınmalı,
indeks (`idx_follows_followee` zaten var) yeterli olur mu ölçülmeli.

## 6. Filtrelerin Kulvar Sistemiyle İlişkisi

Sistem A (sert filtreler) → aday **havuzunu daraltır**, hem eşleşmenin üç kulvarında
hem de öneri motorunun iki modunda (sosyal çevre + zıt-kutup) **aynı şekilde** geçerli
(§3.3 netleşen kararı). Sistem B (zıt-kutup) ve Sistem C (sosyal çevre) → eşleşme
motorunun DIŞINDA, ayrı bir öneri motoru (`build_discover_batch` gibi); zıt-kutup
sosyal çevrenin **fallback**'i.

Bu üçü birbirinden bağımsız fazlanabilir — FAZ 1 tek başına değer üretir, FAZ 2-3
onun üzerine eklenir.

## 7. Uygulama Sırası (öneri)

- [x] **FAZ 1** — sert filtreler (yaş/şehir/ilgi + ters-ilgi) ✅ 2026-07-13
- [x] **FAZ 1 UI** — filtre paneli ✅ 2026-07-13
- [x] Efendim'le **zıt-kutup tanımı** ✅ 2026-07-14 → **V1 = D** (`karar-7-…`)
- [ ] **FAZ 2** — `build_discover_contrast_batch` (D) + Discover UI
- [ ] **FAZ 3** — sosyal çevre birincil besleme (`follows` grafiği)
- [ ] `docs/reference/rosso-social-media.md` § öneri motoru güncelle

## 8. Açık Sorular (güncel, 2026-07-14)

1. ~~**"Zıt kutup" hangi eksende?**~~ → ✅ **D (V1)** · C ele · B = V2.
2. Sert filtreler **varsayılan açık mı** yoksa elle mi? (şu an varsayılan kapalı — ürün kararı hâlâ yumuşak)
3. Ters-ilgi tavanı — plan ≤5 demişti; UI'da doğrulandı mı?
4. Sosyal çevre: yalnızca **karşılıklı takip** mi, tek yönlü de mi? (FAZ 3 öncesi)
5. `MIN_BEHAVIOR_THRESHOLD` — canlı dağılımla kalibre (tahminle sabitlenmez)
