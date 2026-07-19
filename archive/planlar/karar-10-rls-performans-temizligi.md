# Karar #10 — RLS Performans Temizliği

> **Durum:** ✅ **TAMAMLANDI (2026-07-19)** — migration `0112` ile 77 policy
> `(select auth.uid())` formuna sarmalandı (gece oturumu Bölüm 1 #9).
> Belge 2026-07-19'da `decisions/`'tan buraya taşındı; aşağıdaki "ertelendi"
> gerekçeleri o günün kaydı, tarihsel bağlam olarak korunuyor.
>
> **Kaynak:** Supabase Performance Advisor + `plans/00-rosso-ana-plan.md`
> **Risk seviyesi:** Düşük (davranış değişmez) · **Etki:** Yüksek (sorgu başına `auth.uid()` initplan)

---

## 1. Sorun ne?

Supabase Performance Advisor uyarısı:

> **72 RLS politikasında** `auth.uid()` doğrudan kullanılmış — `(select auth.uid())` ile sarmalanmamış.  
> **44 tablo** etkileniyor.

### Teknik açıklama (sade)

PostgreSQL, policy ifadesindeki `auth.uid()`'yi **her satır için** yeniden değerlendirebilir (InitPlan optimizasyonu kaçırılır). `(select auth.uid())` subquery formu, UID'yi **bir kez** hesaplatır — özellikle büyük tablolarda (`play_events`, `tracks`, mesajlar) ciddi hız kazancı.

**Bu bir güvenlik açığı değil** — yalnızca performans. Policy mantığı aynı kalır.

---

## 2. Neden ertelendi?

| Neden | Açıklama |
|---|---|
| Öncelik | Playlist taşıma, Apple Music, recap revizyonu önde |
| Kapsam | 72 policy — tek seferde migration riski |
| Test | Her tablo için RLS regresyon testi zaman alır |
| Efendim notu | *"Belki işler bitince ekstra çıkar, birlikte yaparız"* |

---

## 3. Ne zaman yapılmalı?

**Önerilen tetikleyiciler** (herhangi biri):

- [ ] Recap/Journey büyük revizyon **deploy** edildi
- [ ] Sosyal modül (eşleşme + mesaj) yoğun kullanıma girdi
- [ ] Supabase advisor'da **slow query** şikayeti arttı
- [ ] Yeni büyük migration'dan **önce** (temiz taban)

**Erken yapılması gereken durum:** `play_events` veya `messages` tablosunda kullanıcı başına sorgu > 500ms görülürse.

---

## 4. Düzeltme kalıbı

### Önce (yavaş)

```sql
CREATE POLICY "own rows" ON public.some_table
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
```

### Sonra (hızlı)

```sql
CREATE POLICY "own rows" ON public.some_table
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);
```

**Kural:** Policy içinde geçen **her** `auth.uid()` → `(select auth.uid())`.

---

## 5. Kapsam tahmini

| Kategori | Örnek tablolar | Policy tipi |
|---|---|---|
| Kullanıcı verisi | `play_events`, `recaps`, `export_jobs` | `user_id = auth.uid()` |
| Sosyal | `social_profiles`, `follows`, `messages` | own + block check |
| Eşleşme | `match_requests`, `match_daily_slots` | katılımcı kontrolü |
| Journey | `journey_milestones`, `recap_views` | own |
| RPC guard | SECURITY DEFINER fonksiyonlar | **Dokunulmaz** — farklı pattern |

**Dikkat:** SECURITY DEFINER RPC'lerdeki `auth.uid()` guard'ları policy değil — ayrı review.

---

## 6. Uygulama planı (erteleme bittiğinde)

| Adım | İş | Süre tahmini |
|---|---|---|
| 1 | Advisor export / `pg_policies` envanter SQL | 1 saat |
| 2 | Tabloları **risk gruplarına** ayır (yüksek trafik önce) | 30 dk |
| 3 | Migration `00XX_rls_auth_uid_initplan.sql` — grup 1 (10–15 policy) | 2 saat |
| 4 | Staging/local: her grup için smoke test (own row ok, başkasının row fail) | 2 saat |
| 5 | Grup 2–N (kalan policy'ler) | 4–6 saat |
| 6 | `docs/reference/teknik-mimari-referansi.md` § güvenlik notu | 15 dk |
| 7 | Production plan maddesini `[x]` | — |

**Toplam:** ~1–2 agent oturumu (brownfield — dikkatli test şart).

---

## 7. Test protokolü (regresyon önleme)

Her migration grubundan sonra:

```text
1. Kullanıcı A ile kendi satırını SELECT → ✅
2. Kullanıcı A ile Kullanıcı B satırını SELECT → ❌ (boş)
3. Kullanıcı A INSERT own → ✅
4. Kullanıcı A INSERT başkası adına → ❌
5. service_role bypass → ✅ (worker cron)
6. anon → ❌ (authenticated policy)
```

Mevcut Vitest/Playwright sosyal testleri varsa tekrar koştur.

---

## 8. Riskler

| Risk | Olasılık | Önlem |
|---|---|---|
| Policy typo → veri sızıntısı | Düşük | Grup küçük; review + test |
| `(select auth.uid())` null edge case | Çok düşük | JWT yoksa zaten authenticated değil |
| Migration lock production'da | Orta | Düşük trafik saati; policy DROP/CREATE hızlı |
| RPC vs policy karışıklığı | Orta | Sadece `CREATE POLICY` dosyalarına dokun |

---

## 9. Envanter nasıl çıkarılır? (Efendim veya Jarvis)

Supabase SQL Editor veya local:

```sql
SELECT schemaname, tablename, policyname, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND (qual::text LIKE '%auth.uid()%' OR with_check::text LIKE '%auth.uid()%')
  AND (qual::text NOT LIKE '%select auth.uid()%' AND with_check::text NOT LIKE '%select auth.uid()%');
```

Çıktı → migration checklist.

---

## 10. Karar soruları (oturum açıldığında)

1. **Tek migration mı, gruplu mu?** (Jarvis: gruplu önerir — 3 migration × ~24 policy)
2. **Staging ortamı var mı?** Yoksa local Supabase + production dikkatli pencere
3. **Advisor dışında manuel yavaş sorgu listesi var mı?** Varsa o tablolar önce
4. **Worker/service_role policy'lerine dokunulmasın mı?** (Evet — yalnızca authenticated USING/WITH CHECK)

---

## 11. Referanslar

| Kaynak | Link / dosya |
|---|---|
| Supabase docs | [RLS Performance](https://supabase.com/docs/guides/database/postgres/row-level-security#call-functions-with-select) |
| Rosso production plan | Hatırlatma notu (~satır 105–109) |
| Örnek mevcut policy | `supabase/migrations/0043_social_rls_and_helpers.sql` |
| Örnek RPC guard (policy DEĞİL) | `supabase/migrations/0062_get_recap_by_label.sql` |

---

## 12. Özet (Efendim için)

| Soru | Cevap |
|---|---|
| Acil mi? | Hayır — performans, güvenlik değil |
| Değer mi? | Evet — özellikle büyüyen tablolarda |
| Ne zaman? | Recap revizyon + playlist işleri sonrası |
| Ne kadar sürer? | 1–2 odak oturumu |
| Senin kararın? | "Başla" dediğinde Jarvis envanter SQL + Grup 1 migration hazırlar |
