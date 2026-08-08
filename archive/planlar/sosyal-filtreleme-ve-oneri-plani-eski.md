# Sosyal Filtreleme + Zıt-Kutup Öneri Motoru Planı (eski, tam detay — arşiv)

> Bu dosya `docs/plans/sosyal-filtreleme-ve-oneri-plani.md`'nin
> 2026-07-19'da kısaltılan tam hâlidir — kalan iş için aktif dosyaya bakın.

**Kaynak:** `docs/ROSSO-ARKA-PLAN-REHBERI.md` §8.5, Efendim'in 2. notu (2026-07-12).
**İlişkili:** `eslesme-motoru-uc-kulvar-plani.md` — bu plan onun ÜZERİNE oturur.

## 1. Efendim'in İstediği — İki Ayrı Sistem

### Sistem A — Kullanıcı Filtreleri (kesin, sert filtre) ✅ CANLI
Kullanıcının kendi eşleşme havuzunu daraltması: yaş aralığı, tek şehir, ilgi
alanı benzerliği. AND mantığı — filtreye uymayan aday havuza hiç girmez.

**Genişletilmiş fikir:** Kullanıcı karşı tarafın ilgi alanını da filtreleyebilir
— kendisinde olmayan bir ilgiyi arayabilir ("ben makyaj ilgilenmem ama karşı
tarafta olsun isterim").

### Sistem B — Öneri Motoru Esnekliği (zıt-kutup + sosyal çevre)
Zıt kutupların çekiciliği + sosyal çevre yakınlığı (takip/takipçi ağı).
`follows` tablosu zaten var (migration 0042) ama eşleşme motorunda hiç
kullanılmıyor.

## 2. Kapsam Ayrımı

Dört bağımsız alt-sistem: (1) filtre altyapısı, (2) ters-ilgi filtresi,
(3) zıt-kutup öneri modu, (4) sosyal çevre ağırlığı.

## 3. FAZ 1 — Sert Filtreler ✅ TAMAMLANDI (2026-07-13)

### Veri kaynağı (zaten şemada vardı)
- Yaş: `social_profiles.birth_date` (migration 0042)
- Şehir: `social_profiles.city` (migration 0059)
- İlgi alanı: `profile_interests.interest_key` (~90 sabit key)

### `user_match_filters` tablosu

```sql
CREATE TABLE public.user_match_filters (
  user_id       UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  age_min       SMALLINT,
  age_max       SMALLINT,
  same_city_only BOOLEAN NOT NULL DEFAULT false,
  interest_keys TEXT[] NOT NULL DEFAULT '{}',
  desired_partner_interests TEXT[] NOT NULL DEFAULT '{}',
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### `build_match_batch` genişletmesi
Aday CTE'sine ek `WHERE` koşulları: yaş (`birth_date` üzerinden), şehir
(`sp.city`), ilgi alanı (`EXISTS ... interest_key = ANY(...)`).

**Karar (2026-07-13):** Filtreleme mantığı hem eşleşme hem öneri için AYNI —
üçü de aynı `user_match_filters` satırını okur (bir kez ayarlanır, tüm öneri
kanallarında geçerli olur).

### Ters-ilgi filtresi
`desired_partner_interests TEXT[]` — kendi ilgi alanlarından bağımsız çalışır.

## 4. FAZ 2 — Zıt-Kutup Öneri Modu (Sistem B, orta risk)

**Karar (2026-07-13):** Zıt-kutup, `build_match_batch`'in bir kulvarı DEĞİL —
ayrı bir öneri motoru özelliği (`/discover` akışı). Sosyal çevre birincil,
zıt-kutup fallback.

**Tanım kapandı (2026-07-14):** V1 = Yorum D. Genre contrast ana skor,
behavior_similarity eşik (çarpan değil). C ele (rare çakışması + soğuk
hissiyat). B V2'ye (mainstream_ness olgunlaşınca). Tam kurallar:
`docs/archive/plans-done/karar-7-zit-kutup-oneri-motoru.md`.

### V1 yaklaşımı (henüz uygulanmadı)
`build_discover_contrast_batch`: `genre_contrast := 1 - genre_cosine`,
sıralama buna göre; davranış eşiğinin altındakiler elenir. Sosyal aday <3 →
doldur; dedup; UI "Keşif önerisi"; swipe mevcut altyapı; boş havuzda empty-state.
`build_match_batch`'e dokunulmaz.

## 5. FAZ 3 — Sosyal Çevre Ağırlığı (`follows` grafiği)

**Fikir:** Takip ettiklerinin takip ettikleri → bonus ağırlık. Fallback
zenginleştirmesi, ana filtre değil.

```sql
WITH my_follows AS (SELECT followee_id FROM follows WHERE follower_id = p_user_id),
     second_degree AS (
       SELECT DISTINCT f2.followee_id
       FROM follows f2
       WHERE f2.follower_id IN (SELECT followee_id FROM my_follows)
         AND f2.followee_id <> p_user_id
     )
```

Bonus çarpanı olarak skora eklenir (örn. 2. derece takipteyse +%10), tek
başına filtre olmaz. Performans: `follows` büyüdükçe pahalılaşabilir, ilk
sürümde 2. dereceyle sınırlı kalınmalı.

## 6. Filtrelerin Kulvar Sistemiyle İlişkisi

Sistem A → aday havuzunu daraltır, hem eşleşmenin üç kulvarında hem öneri
motorunun iki modunda aynı şekilde geçerli. Sistem B/C → eşleşme motorunun
DIŞINDA, ayrı öneri motoru; zıt-kutup sosyal çevrenin fallback'i.

## 7. Uygulama Sırası

- [x] FAZ 1 — sert filtreler ✅ 2026-07-13
- [x] FAZ 1 UI — filtre paneli ✅ 2026-07-13
- [x] Zıt-kutup tanımı ✅ 2026-07-14 → V1 = D
- [ ] FAZ 2 — `build_discover_contrast_batch` + Discover UI
- [ ] FAZ 3 — sosyal çevre birincil besleme
- [ ] `docs/reference/sosyal-platform-kararlari.md` § öneri motoru güncelle
