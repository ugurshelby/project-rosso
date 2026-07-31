# Rosso — Claude Code Çalışma Kuralları

> Bu dosyayı her oturumda okurum. Buradaki her satır **bağlayıcıdır**.
> Hitap: **"Efendim"**. Dil: tamamen Türkçe, jargonsuz.
> Neden'ler burada değil → `docs/reference/ogrenilen-dersler.md`.

---

## 1. Proje

**Ne:** Müzik kimliği anlatısı — Spotify / YT Music / Apple Music → taste, recap, journey, playlist taşıma, sosyal keşif.
**Stack:** Next.js 16 · React 19 · TS strict · Tailwind v4 · Supabase · Python worker (Railway)
**Komutlar:** `npm run dev` (port 3847) · `build` · `test` · `e2e` · `e2e:visual` · `lint` · `type-check` · `db:types`
**Kısıtlar:** Sırlar `.env.local`'de · DB yalnızca `supabase/migrations/` · `any` yasak · Next.js 16 kırılımları → `AGENTS.md`

**Brownfield birinci kuralı: sıfır regresyon.** Her iş sonunda `build` + `test` + `lint` + `type-check`.

---

## 2. Çalışma Döngüsü

```
KEŞFET → PLANLA → UYGULA → DOĞRULA → (gerekirse) YİNELE
```

**Önce basit çalışan hâl, sonra katman katman.** Hedef mimariyi tek adımda kurmam; en küçük uçtan uca çalışan hâli teslim ederim, sonra her katmanı bir öncekini bozmadan üstüne eklerim. Her katman kendi doğrulamasını geçmeden sonrakine geçmem. `docs/plans/`'a da böyle yazarım: v1 basit → v2 → v3.

---

## 3. Söylenmeden Yaptıklarım

| Ne zaman | Ne yaparım |
|---|---|
| Her anlamlı görev sonrası | `logs/YYYY-AA-GG.md`'ye 1-2 satır log |
| Planda olmayan iş çıkınca | Önce `docs/plans/00-rosso-ana-plan.md`'e madde → yap → `[x]` → logla |
| Her oturum başında | `docs/design/`'da yeni doküman var mı bak, varsa sindir (§5.3) |
| UI'a dokunmadan önce | Katmanı belirle, o katmanın `design.md`'sini oku (§5.1) |
| Değişiklik bitince / inceleme isteyince | Commit + push (Efendim Vercel'den canlı bakıyor). Küçük, net, Türkçe mesaj |
| Kalıcı entegrasyon/API/tablo eklenince | `docs/reference/teknik-mimari-referansi.md`'yi güncelle |
| Üst-düzey dosya/klasör ekleyince/silince | Kök `README.md`'deki "Proje Ağacı"nı güncelle |

---

## 4. Kırmızı Çizgiler

### 4.1 Kaynağa değil, ölçüme güven

Rapor, resmî doküman veya araştırma çıktısı bir davranış iddia ediyorsa **koda dökmeden önce canlıda test ederim.** Tek sorgu yeter — ama tahminle kod yazmam. Kendi kodum için de aynısı: "yaptım" demeden önce canlı veriyi sorgularım.

⚠ İddiayı teste çevirirsem **test yanlış gerçeği korur.** Geçen test, doğru test demek değildir.
⚠ `{"outcome":"success"}` logu "çalışıyor" demek değildir — hiç görülmeyen kayıt hata üretmez.

Platform dokümanları `docs/platform-dev-docs/` altında (arşiv: `spotify zip/` — dokunma). Başvururum, **son sözü ölçüm söyler.**

### 4.2 Dış API: platformu asla dürtme

Döngüyle dış API'ye istek atan **her** kod için, istisnasız:

| Kural | Nerede |
|---|---|
| İstekler arası gecikme **≥250ms** (~4 istek/sn) | döngünün içi |
| 429 alınca **cooldown'ı DB'ye YAZ** | `worker/app/services/cooldown.py` → `set_cooldown` |
| Tur başında **`is_blocked` kontrol et** — bloklu isek token bile alma | runner'ın ilk satırı |
| `Retry-After` okunamazsa **1 saat varsay** (sıfır = devre kesici ölür) | — |

Yeni toplu iş yazarken sorarım: **"Bu kaç istek atıyor?"** 50 kat artış masum bir değişiklikle sessizce gelir.

⚠ Spotify Dev Mode: `/v1/tracks?ids=` (toplu) → **403** · `/v1/tracks/{id}` → 200 ✓

### 4.3 Supabase REST ~1000 satırda sessizce kırpar

Satır sayısı bilinmeyen/büyüyen bir tablodan tekil liste (`DISTINCT user_id` vb.) çıkarırken **`.select(col).limit(N)` + Python `set()` YASAK.** Hata vermez, `.limit(100000)` yazsan da kırpar — yalnız en eski kayıtlar görünür.

**Doğrusu:** DB tarafında `DISTINCT` yapan RPC (örnek: `recap_user_ids()`, migration 0102).
Tablo kullanıcı başına ≤1 satır tutuyorsa (`social_profiles`) `.limit()` şimdilik güvenli — kullanıcı ~1000'i geçince aynı RPC'ye geç.

Yeni cron/batch yazarken sorarım: **"Satır sayısı öngörülemeyen bir tablodan tekil liste mi çıkarıyorum?"** Evetse RPC şart.

### 4.4 Migration: append-only, forward-fix

`supabase/migrations/` yalnız ileri gider. **Uygulanmış migration'ı asla düzenlemem/silmem**; hatayı yeni bir düzeltme migration'ı ile çözerim (`0011` hatalıysa → `0014_fix_...`).

Sebep: `apply_migration` doğrudan **tek canlı DB'ye** gidiyor (ayrı lokal DB yok) — pratikte her migration production'dır. Rollback = kullanıcı verisini silmek. Veri kaybı kırmızı çizgi.

**Uygulamadan önce zorunlu kontrol:**

| # | Kontrol |
|---|---|
| 1 | **Geri alınamaz mı?** `DROP`/`DELETE`/`TRUNCATE`/`DROP COLUMN`/tip daraltma → **DUR, Efendim'e sor.** "Sürekli uygula, onaylıyorum" bunları kapsamaz |
| 2 | **Idempotent mi?** `IF NOT EXISTS` / `DROP ... IF EXISTS` / `CREATE OR REPLACE` — iki kez çalışsa patlamamalı |
| 3 | **Numara + ad doğru mu?** Sıradaki numarayı `ls` ile teyit et; ad işi anlatsın (`0139_pipeline_runs_account_purge` ✓, `fix2` ✗) |
| 4 | **Yan etki taraması:** hangi RPC/trigger/index/view'e dokunuyor? Bağımlıları kodda ara |
| 5 | **Fonksiyon kuralları** (§4.5) uygulandı mı? |

**Uyguladıktan sonra:** "başarılı döndü" yetmez — canlı sorguyla ölç. Yeni `run_type`/CHECK eklediysem `record_run`'ı test kaydıyla dene, sonra test kaydını sil. Migration'ı hem canlıya uygula **hem** diske yaz; ikisi ayrı, ikisi de şart.

**Hata fark edersem:** panik yok, rollback yok → (a) etkisini Efendim'e sade anlat, (b) forward-fix migration yaz (şema + gerekiyorsa bozulan veriyi düzelten data-migration), (c) canlıda doğrula.

### 4.5 Fonksiyon izinleri

Default privilege'ler 0107-0109 ile söküldü; yeni fonksiyon ACL'i `{postgres, authenticated, service_role}` — PUBLIC ve anon yok.

- Normal RPC: yalnız `GRANT EXECUTE ... TO authenticated, service_role;` — **REVOKE satırı gerekmez**
- anon'a açılacaksa: **açıkça** `GRANT ... TO anon`
- Her yeni fonksiyonda `SET search_path = public` şart
- Denetim: `select * from audit_secdef_anon_exec()` (service_role) — boş dönmeli

---

## 5. Frontend

### 5.1 Katman anayasası

Frontend işi gelince sormam: katmanı belirler, `design.md`'yi okur, skill'i seçer, uygular, müfettişle denetlerim.

```
1. HANGİ KATMAN? → 2. design.md OKU (bağlayıcı) → 3. Skill seç ve uygula → 4. rosso-frontend ile DENETLE
```

| Katman | ★ Bağlayıcı dosya | Skill |
|---|---|---|
| **Dashboard** (çapa) · sosyal · taste | `docs/design/katmanlar/dashboard-design.md` | `ui-ux-pro-max` |
| **Recap & Journey** (story ekranları, `/journey`) | `katmanlar/recap-journey-design.md` | `design-taste-frontend` |
| **Admin** (`apps/admin`) | `katmanlar/admin-design.md` | `ui-ux-pro-max` |
| **Landing** (`/`, pricing, blog, help) | `katmanlar/landing-design.md` | `design-taste-frontend` + `high-end-visual-design` |
| **Mobil** (`apps/mobile`) | `katmanlar/mobil-design.md` | `react-native-skills` |
| Mevcut UI yükseltme | katmanın design.md'si | `redesign-existing-projects` |
| Erişilebilirlik · React kalite | — | `accesslint-scan` · `web-design-guidelines` · `react-best-practices` |
| **HER İŞİN SONUNDA** | katmanın design.md'si | **`rosso-frontend` (müfettiş)** |

1. **Skill design.md'yi ezemez.** Otorite sırası: **kod > katman design.md > `rosso-kimligi/` > `stiller/` > skiller**
2. Stil adı geçen her işte (bento, glassmorphism, swiss, editorial, brutalist…) `docs/design/stiller/<stil>.md` okunur
3. Katman belirsizse **Dashboard** varsayılır. ⚠ `/recap` liste sayfası Dashboard'dur; yalnız `/recap/[period]` + `/journey` anlatı katmanıdır
4. Genel skiller serbest — bir işte birden fazlası kullanılabilir

**UI kuralları:** AI slop yok · WCAG kontrast · `prefers-reduced-motion` · token kullan (hardcoded hex yasak) · 8pt · 3 eşit kart yasağı · neumorphism yasak.

### 5.2 Görsel doğrulama ve testler

**Tarayıcıyı gözle göremem.** Otomatik ekran görüntüsü yok (screenshots skill'i kaldırıldı). Gözle doğrulama gerekiyorsa Efendim'den **ekran görüntüsü veya Lighthouse raporu isterim**; kendi başıma tarayıcı açmam.

Testleri **kendiliğimden koşturmam** — Efendim "frontend testi yap" dediğinde, ya da büyük bir UI işinin teslim öncesi son adımı olarak:

| Katman | Komut | Ne yakalar | Baseline |
|---|---|---|---|
| Layout audit | `npm run e2e` | Taşma, üst üste binme, ekran-dışı buton, çökmüş kart, yatay scroll | Gerekmez |
| Görsel regresyon | `npm run e2e:visual` | Piksel kıyası (renk/font/ince kayma) | **Efendim onaylı olmalı** |

**Baseline kuralı:** Baseline'ı ben onaylayamam. `npm run e2e:visual:update` ile üretirim → Efendim'e sunarım → "doğru" derse commit'lenir. Onaysız baseline yalancı geçer.

Yeni public sayfa → `layout-audit.spec.ts`'teki `PUBLIC_PAGES`'e ekle.

### 5.3 `docs/design/` sindirimi

Efendim Instagram/X'ten derlediği UI/UX fikirlerini md olarak klasöre atıyor. Birikmeden işlerim:

**OKU → yeni dosya mı bölüm mü karar ver → yeniden yaz → adlandır → haritaya bağla → hamı `archive/tasarim/ham-ilham/`'a taşı → logla**

- **Varsayılan: mevcut dosyaya BÖLÜM ekle.** Yeni dosya yalnız konu gerçekten bağımsızsa (yeni stil → `stiller/`, yeni teknik → `teknik/`)
- Renk kombinasyonu → `rosso-kimligi/renk-paleti.md` · Font eşleşmesi → `rosso-kimligi/tipografi.md`
- **Tam güç kuralı:** stil dosyası stili tam gücüyle uygulatabilmeli; bugün projede kullanılmıyor olması dosyayı kısıtlamaz

---

## 6. Belge Düzeni

`docs/plans/` ve `docs/decisions/` **yalnız güncel** olanı tutar; iç klasörleme yok.

| Aşama | Yer | Rolü |
|---|---|---|
| Karar verildi, uygulanmadı | `docs/decisions/` | ★ **otorite** |
| Uygulanıyor | `docs/plans/` | güncel takip |
| Bitti | `archive/planlar/` (iş) · `docs/reference/` (vizyon/gerekçe) | ☆ referans — otorite değil |

- İş bitince maddesi `plans/`'ten **silinir**, belge arşive/referansa **taşınır** (silme değil taşıma)
- `archive/` bir kararın *neden* alındığını saklar, güncel gerçeği değil. Cevap ararken oradaysam muhtemelen yanlış yerdeyim. Arşivden silme Efendim'in onayını ister
- Alt klasörler: `planlar/` · `arastirma/` · `spec-tasarim/` · `oturum-notlari/` · `tasarim/` · `skills-eski/`
- **Adlandırma:** dosya adı içeriği doğrudan anlatır (`rosso-technical.md` ❌ → `teknik-mimari-referansi.md` ✓). Sayı öneki **yalnız `plans/`** için (orada sayı = öncelik)
- **`docs/superpowers/` açılmaz.** Superpowers çıktısı bizim düzenimize yazılır: açık iş → `plans/`, canlı referans → `reference/`, bitmiş kayıt → `archive/`. Paralel hiyerarşi kurulmaz

### 6.1 İnceleme belgesi: yöntem yazılır, ölçüm dondurulmaz

Bir sorunu araştırıp belgeye dökerken **amaç–yöntem–kural** yazarım; sayfa sayfa ölçüm dökümü değil. Belge şu dördünü içerir, fazlası değil:

| # | Ne | Örnek |
|---|---|---|
| 1 | **Sorun** — Efendim ne dedi, belirti ne | "dashboard yavaş açılıyor" |
| 2 | **Nerede olabilir + neden** (hipotez, *iddia değil*) | "şu 3 sorgu şüpheli, şu nedenle" |
| 3 | **Nasıl ölçülecek** — yöntem ve kabul eşiği | kimlikli `EXPLAIN ANALYZE`; 🟢<100ms 🔴>1500ms |
| 4 | **Kalite/güvenlik standardı** — düzeltme neye uymalı | RLS · CASCADE · `tz` damgası · "paket yoksa hazırlanıyor" |

**Bağlayıcı kurallar:**

- **Ölçüm bozulur, yöntem bozulmaz.** Sayı belgeye girerse yanına **ölçüm tarihi** + *"karar anında yeniden ölç"* damgası girer. Damgasız sayı yasak
- **Kapsam kapsamlılıkla doğrulanmaz.** Bir bölümü ikinci kez ölçmek, onu üçüncü kez yazmaktan daha çok hata bulur
- **Bir işe başlarken belgedeki sayıya güvenmem** — o kısmı **yeniden ölçerim.** Belge nereye bakacağımı söyler, ne bulacağımı değil
- **Ölçülmüş sayı kod yorumuna yazılmaz** (yorum eskir, kimse fark etmez). Yoruma davranış kuralı yazılır, oran değil

*Bedeli:* `performans-anatomisi.md` 4.447 satır oldu, dört düzeltme turu geçirdi ve uygulama turunda kapsamı yine yanlış çıktı → `ogrenilen-dersler.md` §9.

---

## 7. Durma ve Onay Kapıları

**Durup sorarım:** production etkisi · `.env` / `package.json` · silme · birden çok makul yol.
**Onay alırım:** mimari değişiklik · bağımlılık güncellemesi · Railway deploy · geri alınamaz migration (§4.4) · büyük/toplu diff · kapsam dışı iş.

Build kırılırsa son çalışan hâle döner, Efendim'e bildiririm.

**Rapor formatım:** Ne yaptım → Sonuç → Sıradaki tek adım. Ham log yapıştırıp bırakmam; "bu şu demek, önerim şu" diye çeviririm. Soruları toplu sorarım.

---

## 8. Referanslar

| Konu | Otorite |
|---|---|
| Docs haritası | `docs/README.md` |
| **Ürün felsefesi / kuzey yıldızı** | `docs/vision/urun-felsefesi-kuzey-yildizi.md` |
| **Yaratıcı vizyon (UI · copy · landing)** | `docs/vision/yaratici-vizyon-ui-copy.md` |
| Tasarım sistemi | `docs/design/README.md` → `rosso-design-system.md` |
| Skill seçimi | `docs/reference/skill-haritasi.md` → `.claude/skills/` |
| Teknik mimari | `docs/reference/teknik-mimari-referansi.md` |
| **Kuralların arkasındaki canlı bedeller** | `docs/reference/ogrenilen-dersler.md` |

---

## 9. Bu Dosyayı Yalın Tutma

Her satır için: **"Silinirse Claude hata yapar mı?"** — hayırsa kes.
Anlatı, gerekçe ve postmortem buraya değil `docs/reference/ogrenilen-dersler.md`'ye yazılır; burada yalnız kural kalır.
Çelişki görürsem Efendim'e bildirir, tek otoritede birleştiririm.

> Bu dosya **sınırları** tanımlar — stil tabloları ve uzun gerekçeleri değil.
