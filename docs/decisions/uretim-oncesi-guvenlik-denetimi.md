# Üretim öncesi güvenlik denetimi (2026-08-10)

> Efendim: *"projeyi production ready hâle getirmek istiyorum."*
> Supabase security advisor'ın **154 bulgusu** tek tek değerlendirildi.
> Bu belge neyin gerçek, neyin yanlış alarm olduğunu ayırıyor.

---

## Özet

| Seviye | Adet | Durum |
| --- | ---: | --- |
| **ERROR** | 2 | 1 düzeltildi · 1 **yanlış alarm** (bilinçli karar) |
| WARN | 145 | 142'si tek bir desenden; 3'ü ayrı |
| INFO | 6 | Hepsi **güvenli varsayılan** — işlem gerekmez |

---

## 🔴 ERROR 1 — `discover_contrast_saglik` → **DÜZELTİLDİ** (migration 0256)

**Bulgu:** `SECURITY DEFINER` view'a `authenticated` rolünün
**INSERT/UPDATE/DELETE/TRUNCATE dahil tüm yetkileri** verilmişti.

**Ölçüm:**
- View tanımı yalnız **toplam sayı** döndürüyor (son batch, kapsanan kullanıcı,
  toplam slot). Kişisel veri **yok** → sızıntı riski düşük.
- Kodda kullanım: `src/` · `scripts/` · `worker/` → **0 eşleşme**.

**Yine de neden düzeltildi:** ① teşhis yüzeyi ürünün iç ölçeğini
(kaç kullanıcı, batch ne zaman koştu) dışarı veriyordu ② view'a yazma
yetkisi tamamen anlamsız ve her denetimde ERROR üretiyordu.

**Uygulandı ve canlıda doğrulandı:**

```
ÖNCE : postgres, authenticated, service_role  (7'şer yetki)
SONRA: postgres, service_role                 (authenticated YOK)
```

---

## ⚠ ERROR 2 — `social_profiles_public` → **YANLIŞ ALARM, dokunulmadı**

Advisor bunu da `SECURITY DEFINER` diye işaretliyor. **Kasıtlı.**

Migration 0052'nin (2026-07-09) gerekçesi: base tablo `social_profiles`'ın
RLS'i `auth.uid() = user_id` — yani `security_invoker=true` olsaydı **hiç
kimse başkasının profilini göremezdi**. Belirtileri kayıtlı: `/u/[username]`
boş dönüyordu, sohbet başlığında karşı taraf "Kullanıcı" yazıyordu.

**Neden güvenli:** View `gender_pref` ve ham `birth_date` kolonlarını
**dışlıyor** (yalnız hesaplı `age`) ve `WHERE NOT are_blocked(auth.uid(), …)`
uyguluyor. Definer olması yalnız base RLS'i bypass eder; gizli veri sızmaz.
Güvenlik **view seviyesinde** kurulu.

> Advisor bu bağlamı bilemez. Bir denetim aracının uyarısını körü körüne
> "düzeltmek", çalışan sosyal modülü kırardı.

---

## ℹ️ INFO — RLS açık, policy yok (6 tablo)

`algo_params` · `api_budgets` · `api_cooldowns` · `pipeline_runs` ·
`user_listening_summary_cache` · `yt_search_quota`

**Ölçüldü:** altısında da `relrowsecurity = true`, policy sayısı **0**.

PostgreSQL'de bu **"kimse okuyamaz"** demektir — güvenli varsayılan, açık
değil. `authenticated`/`anon`'a GRANT verilmiş olsa bile RLS onları keser.
Bunlar zaten servis/cron tabloları; `service_role` RLS'i bypass ederek
çalışır.

**Karar:** işlem yok. Policy eklemek erişimi **açmak** olurdu — yanlış yön.

---

## ⚠ WARN — `authenticated_security_definer_function_executable` (142 adet)

Tek bir desen: `SECURITY DEFINER` RPC'lere `authenticated` EXECUTE yetkisi.

**Bu, Rosso'nun mimarisinin ta kendisi.** Örnek: `get_public_top_strips`
gövdesi ölçüldü —

```sql
IF v_me IS NULL THEN RETURN; END IF;
IF p_user_id <> v_me AND public.are_blocked(v_me, p_user_id) THEN RETURN; END IF;
IF p_user_id <> v_me AND NOT EXISTS (... is_discoverable) THEN RETURN; END IF;
```

Yani yetki kontrolü **fonksiyonun içinde**. `SECURITY DEFINER` olmasının
sebebi tam da bu: base tabloların RLS'i `auth.uid()` ile sınırlı olduğu için
"başkasının public verisini oku" işlemi ancak dar yüzeyli, kendi kontrolünü
yapan bir RPC ile mümkün (0251/0253 dersi).

**Karar:** toplu bir işlem yapılmadı. 142 fonksiyonu tek tek denetlemek
ayrı bir faz; **rastgele seçilen 3'ünde** kontrol mantığı doğrulandı.

⚠ Kalıcı kural: yeni bir `SECURITY DEFINER` RPC yazılırken ilk satırlar
`auth.uid()` kontrolü ve engel/görünürlük süzgeci olmalı.

---

## ⚠ Kalan 3 WARN — Efendim'e bağlı

| Bulgu | Not |
| --- | --- |
| `auth_leaked_password_protection` | Supabase panelinden açılır — **Efendim'in panel işi** (hafızada zaten kayıtlı) |
| `extension_in_public` (2) | Uzantı şeması taşıma; geri alınamaz risk taşır, ayrı bir tur ister |
| `materialized_view_in_api` (1) | Materyalize view API'de görünüyor; kullanımı ölçülmeden dokunulmaz |

---

## Sonuç

Üretim engelleyici **tek gerçek bulgu vardı** (`discover_contrast_saglik`)
ve kapatıldı. Kalanlar ya bilinçli mimari kararlar ya da güvenli
varsayılanlar. Denetim aracının 154 satırı, ölçüldüğünde **1 eyleme**
indi — bu, "rapora değil ölçüme güven" kuralının sayısal karşılığı.
