# Öğrenilen Dersler — Kuralların Arkasındaki Canlı Bedeller

> Bu dosya **otorite değildir**; `project rules`'deki kuralların *neden* var olduğunu saklar.
> Kural project rules'de, gerekçe burada. Yeni bir canlı hata yaşanınca kural project rules'ye
> tek satır olarak, hikâyesi buraya yazılır.

---

## 1. Doğru kaynağa sahip araç da yanılır → `project rules` «Ölçüme güven»

NotebookLM'in elinde gerçek Spotify/YouTube dokümanları vardı ve yine de yanlış cevap verdi.

| İddia | Gerçek |
|---|---|
| "Spotify toplu uç `/v1/tracks?ids=` çalışıyor" | **403 Forbidden** — tekil uç gerekiyordu; cron ilk turda patladı |
| "duration_ms = 0 → çalınamaz içerik" | Değer **NULL**'du; kök neden bizim kodumuzdaydı |
| "31 fonksiyon `anon`'a açık" | **28'i güvenliydi**; gerçek açık yalnız 3'ündeydi |

**Daha kötüsü:** iddia teste çevrildiğinde test yanlış gerçeği korur.
`test_fetch_batch_50lik_tek_istek_atar` geçiyordu — koruduğu davranış canlıda 403 alıyordu.

Aynısı kendi kodum için: plan limiti `least(NULL, …)` yüzünden sessizce etkisizdi; ancak
uygulamadan sonra ölçünce görüldü.

---

## 2. Spotify 6,4 saatlik ceza (2026-07-12) → `kural-veritabani-islemleri.md` §1

**Zincir:** Toplu uç 403 verdi → tekil uca geçtim → tekil uç **50 kat fazla istek** demek →
cron 50 isteği arka arkaya attı → platform uygulamayı **6,4 saat** cezalandırdı. Tek bir yavaş
istek bile 429 aldı; görseller ve zenginleştirme de durdu. 403'ü çözerken daha büyük bir sorun
yarattım.

**Daha kötüsü:** `catalog_backfill` cooldown'ı hiç kullanmıyordu. Altyapı 0010'dan beri vardı;
kod 429 yiyor, DB'ye yazmıyor, 10 dk sonra yine deniyordu — **cezayı kendi kendine besliyordu.**

**Ders:** 50 kat artış masum bir değişiklikle sessizce gelir. Toplu iş yazarken "bu kaç istek
atıyor?" sorusu zorunlu.

---

## 3. Supabase REST kırpması — sessiz kullanıcı kaybı (2026-07-17) → `kural-veritabani-islemleri.md` §2

**Belirti:** Bir kullanıcının recap'i VE taste'i hiç üretilmedi — hiçbir hata, hiçbir log satırı yok.
İki ayrı cron'da aynı bug, aynı gün.

**Kök neden:** `recap_runner` ve `taste_runner` kullanıcı listesini
`play_events.select("user_id").limit(100000)` ile çekip Python'da `set()` ile tekilleştiriyordu.
Supabase REST ~1000 satırda **sessizce kırpıyor** (hata yok, `.limit(100000)` yazsan bile).
253k satırlık `play_events`'te bu, yalnız **en eski** kullanıcıların görünmesi demekti; tabloda
geç satırlarda olan 2. organik kullanıcı iki cron'dan da düşüyordu.

**Neden yakalanması zor:** Cron `{"outcome":"success","errors":0}` diyordu — işlediği kullanıcılar
için gerçekten başarılıydı. Eksik olan, hiç görülmeyen kullanıcıydı.

**Çözüm:** DB tarafında `DISTINCT` yapan RPC — `recap_user_ids()`, migration 0102.
"Limit'i büyütürsem çözülür" varsayımı yanlış: REST kendi tavanını uyguluyor.

---

## 4. REVOKE boilerplate'i — 7 kez tekrarlayan desen (0052…0106) → `kural-veritabani-islemleri.md` §4

`CREATE FUNCTION` sonrası PUBLIC+anon otomatik EXECUTE alıyor, `REVOKE ... FROM public` satırı
unutuluyordu. Desen en az 7 migration'da tekrarladı. **2026-07-18'de sınıf yapısal olarak
kapatıldı** (0107-0109): global + şema default-privilege'leri söküldü. Canlı probe ile doğrulandı:
yeni fonksiyon ACL'i `{postgres, authenticated, service_role}`.

0113 ile eski `SET search_path` eksikleri kapatıldı; advisor `function_search_path_mutable`
uyarısı sıfırlandı.

---

## 5. Forward-fix disiplininin gerekçesi (2026-07-27) → `kural-veritabani-islemleri.md` §3

**Efendim:** *"Veritabanında bir hata olsa dahi hiçbir veriyi kaybedemeyiz, o yüzden kör kütük
işlem yapılamaz."*

Efendim SQL/DB'ye hâkim değil ve sık sık "sürekli uygula, onaylıyorum" diyor — bu yüzden **tek
koruma katmanı benim disiplinim.** Migration'lar `apply_migration` ile doğrudan tek canlı DB'ye
gidiyor; ayrı lokal DB yok, yani her migration production'dır.

Canlı doğru desen: `0028_fix_...`, `0105_fix_...`.
0138 dersi: CHECK güncellenmezse yeni `run_type` ile cron ilk turda **sessizce** patlar —
`record_run`'ı canlı test kaydıyla denemek şart.

---

## 6. Katman katman büyütme prensibi (2026-07-16) → `project rules` «Önce basit çalışan hâl»

**Efendim:** *"Önce çalışan en basit hâlini yap, sonra istediğimiz kompleksiteye getirene kadar
çalışan katmanın üstüne sağlam adımlarla kat kat çık."*

**Gerekçe:** Kompleks hedefi tek adımda kurmak iki riski birleştirir — "ölçmeden varsayma" ve
"tahminle kod yazma". Basit hâl çalışırken her yeni katman kendi başına doğrulanabilir; hata
nerede belli olur. Tek dev adımda kurulursa hatanın hangi parçadan geldiği belirsizleşir.

---

## 7. Frontend kararlarının gerekçeleri → `kural-frontend-akisi.md`

**Katman + skill zorunluluğu (2026-07-20).** Efendim: *"Her frontend işinde hangi katmanda iş
yapılıyorsa o katmanın design.md'sine uygun iş yapılmalı, skill kullanılsa da buna biat etmeli."*
Ve: *"Ben bir frontend işi verdiğimde bunu otomatik olarak uygun skilleri kullanarak design
klasörü içeriğinden yararlanarak yapmanı istiyorum."*

**Genel skill yasağı kaldırıldı (2026-07-20).** Öncesinde `rosso-frontend` genel skilleri
yasaklıyordu; bu, kalite düşüşünün kök nedeniydi.

**Screenshots skill'i kaldırıldı (2026-07-20).** Efendim: *"iyi çalışmıyor, kullanılmasın"*,
ayrıca *"inanılmaz yavaş"*. Bu bir kısıt değil kalibrasyon: bir gün "test geçti" deyip bitmiş
saydığım recap işi ertesi gün canlıda bozuk çıktı.

**Test sıklığı (2026-07-27).** Efendim: *"Bu tür testleri her faz sonunda değil, ben istedikçe
uygula. Büyük bir UI işini gece oturumunda bıraktım — sen tüm kodu yaptıktan sonra testi
yaparsın, tüm hataları görür düzeltirsin. Her fazda yapmak işi gereksiz yavaşlatıyor."*

---

## 8. Belge düzeni kararları → `docs/README.md` «Belge Yaşam Döngüsü»

**İç klasörleme yok (2026-07-19).** Efendim: *"plan varsa henüz uygulanmamıştır, yani zaten
aktiftir."*

**`archive/` neden var (2026-07-19).** Geçerliliğini yitiren ama çöpe atmak istemediğimiz
dosyalar: *"belki ilerde lazım olur diyebileceğimiz türde."* Silme değil taşıma.

**Paralel hiyerarşi istenmiyor.** Efendim: *"bize paralel bir ikilik yaratıyor, bunu sevmiyorum."*

---

## 9. İnceleme belgesi kendi ölçümünü eskitti (2026-07-31) → `docs/README.md` «İnceleme belgesi»

**Bedel:** `performans-anatomisi.md` **4.447 satır** oldu — project rules'nin (214) **21 katı.**
Yazması uzun sürdü, çok token yedi. Buna rağmen **kapsamlı olması onu doğru yapmadı.**

**Belgenin kendi içinde dört düzeltme turu var** — ve her tur bir öncekinin *ölçülmemiş*
iddiasını çürüttü:

| Tur | Ne çürüdü |
|---|---|
| II | "EXPLAIN = en iyi durum, pg_stat = gerçek durum, fark önbellek" → **yanlış.** Önbellek isabeti %100'dü; suçlu değişken CPU (14 kat oynaklık) |
| II | Cron bütçesi bölümü **hiç yoktu** — belge tüm ağır işi cron'a taşıyıp maliyetini hesaplamamıştı |
| III | "refresh_user_taste 5107 ms" → **505 ms.** İlk sayı **2 örneklik** ölçümdendi |
| IV | Ölçek alarmı ("1.000 kullanıcıda 10 saat") → tasarım kararlarıyla ~3 saate indi |

**Ve uygulama turunda bir kez daha:** Paket #3'ün kapsamı belgede
`user_hourly_play_counts` + `recap_hourly_pattern` yazıyordu. Gerçek:
- Birincisi **zaten paket #2'de çözülmüştü** — kapsamın yarısı boşunaydı
- Belgedeki **1342 + 988 ms**, kimlikli ölçümde **126 + 61 ms** çıktı — **14 kat abartı**
- Sözleşmedeki anahtar (`user`) **yanlıştı**; her iki RPC de dönem parametresi alıyordu

Yani hatalar belge *daha çok yazılarak* değil, **o kısım yeniden ölçülerek** bulundu.

**Efendim'in teşhisi:** *"Belge en iyi olmaya çalışsa da gözden kaçırdığı ve ancak o kısım
yeniden incelendiğinde fark edilen hatalar oldu. Bu denli karmaşık ve kapsamlı olmasına
gerek bile yokmuş — ana başlıkları, yöntemi, kalite ve güvenlik standartlarını içerse
yeterliymiş. Amaç, yöntem, kural bazlı olsa yeterliymiş."*

**Kök neden:** Ölçüm **bozulur**, yöntem bozulmaz. Belge ölçümü *dondurdu* ve dondurduğu
her sayı, okunduğu anda yanlış olma riski taşıdı. 4.447 satırın büyük kısmı bir günlük
`pg_stat_statements` fotoğrafıydı; kalıcı olan kısım ise birkaç sayfalık **yöntem**:
tazelik sınıfları (A/B/C/D), paket sözleşmesi, "paket yoksa hazırlanıyor" kuralı.

**Daha kötüsü — ölçülen sayı kod yorumuna kaçtı:** `insights-row.tsx`'te *"çok
platformluların oranı %91"* yorumu var. Canlı ölçüm: 3 gerçek kullanıcının **üçü de tek
platformlu.** Yorum yazıldığı gün doğruydu; bugün yanlış ve **kimse fark etmedi.**

**Ders:** Belge ne yapılacağını ve hangi standartla yapılacağını yazar; **kaç milisaniye
sürdüğünü yazmaz** — onu ölçüm anında sorgular. Sayı belgeye girecekse yanına ölçüm
tarihi ve *"karar anında yeniden ölç"* damgası girer.

---

## 10. Kararsız (flaky) test avı — üç ayrı kök neden (2026-08-25)

Test paketi haftalardır *"4 tur üst üste geçiyor ama tek turda rastgele bir
test kırılıyor"* diye not düşülmüştü. Av yapıldı; **tek bir sebep değil,
üç ayrı sebep** çıktı — ve biri ölçüm aracının kendisiydi.

### ⚠ Önce: ölçüm aracım beni yanılttı

İlk turlar `npx vitest run --reporter=basic` ile koşuldu ve **"6 tur temiz"**
sonucu alındı. Oysa vitest v4'te `basic` reporter'ı **yok**:

```
Error: Failed to load custom Reporter from basic
```

Yani testler **hiç koşmamıştı**; çıkış kodu 0 olduğu için "geçti" sanıldı.
`grep`'in eşleşme bulamaması da "kırık yok" gibi okundu.

> **Ders:** *"Başarılı döndü"* kanıt değildir — çıkış kodu 0, boş grep
> çıktısı ve "hata görmedim" üçü de aynı yanılgının farklı yüzü.
> Bir koşumun GERÇEKTEN koştuğunu, koştuğu test SAYISINI görerek doğrula.

### Kök neden 1 — `.next/static` canlı bir dizin (ENOENT yarışı)

`bundle-secrets.test.ts` `.next/static`'i gezip her `.js` dosyasını okuyor.
`readdirSync` ile `readFileSync` **arasında** `next dev`/`next build` bir
dosyayı silerse okuma `ENOENT` fırlatır.

Ayrı bir betikle kanıtlandı: *listele → sil → oku* sırası hatayı üretiyor.
35 dosya tarama sırasında silindiğinde eski kod çöküyor, yeni kod 34
dosyayı tarayıp geçiyor.

Düzeltme: hem gezinme hem okuma kaybolan girdiyi atlar. **Ama** nöbetçi
sessizce ölmesin diye `taranan > 0` şartı eklendi — yarışı tolere etmek,
"hiç tarama yapmadan geçti" demeye dönüşmemeli.

Aynı desen üç dosyada vardı: `src/lib/security/bundle-secrets.test.ts`,
`apps/admin/src/lib/admin/bundle-secrets.test.ts`,
`src/lib/security/platform-token-erisimi.test.ts`.

### Kök neden 2 — `vi.mock` + `vi.doMock` yarışı

`api-auth.test.ts`'te iki mock aynı modülü hedefliyordu:

```ts
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))  // → undefined döner
...
vi.doMock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: … }) }))
```

`vi.mock` **hoist edilir** ve modül kaydına önce o yerleşir; `vi.doMock`
yalnız kendinden sonraki import'ları etkiler. `resetModules()` telafi
etmeye çalışıyordu ama 82 dosyalık paralel koşuda kayıt bazen statik
mock'ta kalıyor ve hata gerçek sebepten UZAKTA patlıyordu:

```
TypeError: Cannot read properties of undefined (reading 'auth')
❯ src/lib/auth/index.ts:22  await supabase.auth.getUser()
```

Yığın izi `index.ts`yi gösteriyor — oysa kusur testin mock kurgusunda.
Düzeltme: statik mock kaldırıldı, `doMock` tek otorite. Ayrıca **mock
gerçekten bağlandı mı** diye bir nöbetçi eklendi; bağlanmazsa hata
okunur bir mesajla, doğru yerde patlar.

> **Ders:** Aynı modülü hem `vi.mock` hem `vi.doMock` ile mocklama.
> Birini seç. Hata yığın izinin gösterdiği dosya, kusurun bulunduğu
> dosya olmayabilir.

### Kök neden 3 — ölü kod yanlış güven verir

Aynı dosyada `getCurrentUserMock` tanımlıydı ve **hiçbir yerde
kullanılmıyordu**. Okuyan biri "kullanıcı mock'lanıyor" sanır. Kaldırıldı.

### Yöntem notu

Kararsız test tek koşumda yakalanmaz. Doğru yöntem: **aynı komutu N kez
koş, her turun çıktısını AYRI dosyaya yaz**, sonra kırık turu bul ve tam
hata metnini oku. Özet satırı (`Tests 683 passed`) hangi testin kırıldığını
söylemez.
