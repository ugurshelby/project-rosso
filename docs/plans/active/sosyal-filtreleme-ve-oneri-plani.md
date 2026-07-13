# Sosyal Filtreleme + Zıt-Kutup Öneri Motoru Planı

> **Kaynak:** `docs/ROSSO-ARKA-PLAN-REHBERI.md` §8.5, Efendim'in 2. notu (2026-07-12).
> **Durum:** FAZ 1 (sert filtreler) ✅ CANLI (2026-07-13 öğleden sonra, migration 0081) —
> `user_match_filters` tablosu + `build_match_batch`/`get_suggestions` entegrasyonu, SQL
> ile test edildi (`docs/test-users/ESLESME-TEST-SENARYOLARI.md`). FAZ 2 (zıt-kutup) ve
> FAZ 3 (sosyal çevre) hâlâ 📝 PLAN — kapsam dışı bırakıldı, "zıt kutup" tanımı hâlâ açık.
> FAZ 1 UI (gerçek filtre ayarları ekranı) da henüz yok — ayrı bir işe bırakıldı.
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

**Zıt-kutup tanımı — hâlâ netleşmedi, teknik tasarım öncesi karar gerekiyor:**
Efendim "zıt kutup" derken hangi ekseni kastettiğini netleştirmedi — bu, dedup/hero/
filtre-kapsamı kararlarının aksine hâlâ açık. İki olası yorum kod tarafında çok
farklı RPC'ye yol açar:
- **Yorum A:** Tür zevki tamamen farklı ama davranışsal profil (shuffle, ritüel,
  dinleme yoğunluğu) benzer — "farklı müzik ama benzer dinleyici".
- **Yorum B:** Mainstream/niş ekseninde ters (biri mainstream, biri niş) — birbirini
  "keşfe" çıkarır.

**Bu soru olmadan RPC yazılamaz** — bir sonraki oturumda netleştirilmeli.

### Taslak yaklaşım (yorum netleşince uygulanacak)

Yeni bir `contrast_score` RPC'si: genre kosinüsünün **düşüklüğünü** (1 - cosine)
bir sinyal olarak kullanıp, davranışsal benzerlikle çarpan bir "ilginç zıtlık" skoru.
Ayrı bir öneri fonksiyonu olur (`build_discover_batch` gibi), `build_match_batch`'e
dokunmaz.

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

- [ ] **FAZ 1** — sert filtreler (yaş/şehir/ilgi + ters-ilgi): en düşük risk, en
      net tasarım, hemen uygulanabilir
- [ ] **FAZ 1 UI** — filtre ayarları ekranı (Cursor oturumu, `docs/design/` uyumlu)
- [ ] Efendim'le **zıt-kutup tanımını** netleştir (§4 açık soru)
- [ ] **FAZ 2** — zıt-kutup kulvarı, üç-kulvar planıyla birlikte
- [ ] **FAZ 3** — sosyal çevre bonus çarpanı
- [ ] `docs/vision/rosso-social-media.md` §1.11-1.14'ü güncelle

## 8. Açık Sorular (Efendim kararı gerekiyor — güncel, 2026-07-13)

Filtre-kapsamı (§3.3) ve zıt-kutup'un ayrı bir öneri motoru olduğu (§4) netleşti.
Kalan açık sorular:

1. **"Zıt kutup" hangi eksende tanımlanacak?** (§4 — Yorum A: tür farklı/davranış
   benzer, Yorum B: mainstream/niş ters.) **En kritik kalan soru, kod öncesi şart.**
2. Sert filtreler (yaş/şehir) **varsayılan açık mı** yoksa kullanıcı elle mi açar?
   Varsayılan kapalıysa çoğu kullanıcı hiç kullanmayabilir (keşif azalır).
3. Ters-ilgi filtresi ("karşı tarafta olsun isterim") kaç adet seçilebilir — sınırsız
   mı, yoksa 3-5 gibi bir tavan mı (aşırı daraltmayı önlemek için)?
4. Sosyal çevre bonusu yalnızca **karşılıklı takip mi** yoksa tek yönlü takip de
   sayılır mı?
