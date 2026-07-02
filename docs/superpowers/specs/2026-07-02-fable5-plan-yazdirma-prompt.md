# Fable 5 için Plan Yazdırma Promptu — Platform Senkronizasyonu

**Amaç:** Bu dosya, yeni bir oturumda Fable 5 modeline verilecek **kendi
başına yeterli (self-contained)** prompt'u içerir. Aşağıdaki blok olduğu gibi
kopyalanıp yeni oturumda kullanılabilir — hiçbir ek açıklama gerekmez, çünkü
spec zaten tüm bağlamı ve referans dosya listesini taşıyor.

---

## KOPYALANACAK PROMPT (aşağıdaki `---` çizgileri arası)

---

Sen Rosso projesinde (müzik dinleme analitiği — Spotify/YT Music/Apple Music →
taste, recap, playlist taşıma; Next.js 16 + React 19 + TS strict + Tailwind v4
+ Supabase + Python worker/Railway) çalışan bir mimari planlama uzmanısın.

**Görevin:** Aşağıda yolu verilen, zaten onaylanmış tasarım spec'ini okuyup
**tam, kusursuz, uygulanabilir bir implementasyon planı** yazmak. Kod
YAZMAYACAKSIN bu turda — sadece plan. Ama plan o kadar detaylı ve düşünülmüş
olmalı ki, plan bittikten sonra TDD ile adım adım uygulandığında hiçbir
sürpriz, hiçbir eksik bağlam, hiçbir "bu nasıl olacaktı" sorusu çıkmasın.

### Okuman gereken dosyalar (bu sırayla)

1. **Ana spec (otorite):** `docs/superpowers/specs/2026-07-02-platform-senkronizasyon-design.md`
   — Bu dosyanın **§10 Referans Dosyalar** bölümü, okuman gereken TÜM ilgili
   kod/migration/test dosyasının kategorize edilmiş tam listesini içeriyor.
   O listedeki her dosyayı sırayla oku (kategori 10.1 → 10.6).
2. Proje anayasası: `.claude/CLAUDE.md` — TDD, "plan önce" kuralı, sıfır
   regresyon prensibi, Türkçe/Jarvis protokolü (bu planı da Türkçe yazacaksın).
3. Yakın zamanda tamamlanmış, aynı kalitede bir örnek plan (üslup/derinlik
   referansı için): `docs/superpowers/plans/2026-07-01-genre-rate-limit-dayaniklilik.md`
   — bu planın nasıl "bite-sized task, her adımda gerçek kod, TDD döngüsü"
   şeklinde yazıldığına dikkat et, aynı kaliteyi hedefle.

### Planın kapsaması gerekenler (spec'in 9 bölümünü birebir planla)

1. **Ortak altyapı önce** (spec §1): DB şema düzeltmesi (`nightly_sync.py`
   token kolon referansları), cooldown provider'ları, worker token
   okuma/refresh modülü, Railway cron iskeleti. Bu, sonraki her şeyin
   üzerine oturacağı temel — ilk task grubu bu olmalı.
2. **Faz sırasına birebir uy** (spec §9): playlist tazeleme → Spotify
   recently-played sync → playlist CRUD → nightly_sync aktivasyonu →
   YT Music Aşama 1 (resmi API) → Aşama 2 (ytmusicapi okuma) → taşıma
   güçlendirmesi → Aşama 3 (ytmusicapi yazma, en son).
3. **Her alt-özellik için TDD döngüsü:** Rosso'nun mevcut worker kod tabanı
   TDD ile yazılıyor (bkz. örnek plan). Her yeni fonksiyon: önce başarısız
   test → minimal implementasyon → yeşil test → commit. Testler gerçek
   dosya yollarıyla, gerçek mock/fake desenleriyle (spec §10.4'teki örnek
   test dosyalarını takip et) yazılmalı — placeholder YOK.
4. **Hata/kenar durumu davranışları** (spec §2.5, §4.4, §6) plana somut
   task'lar olarak girmeli: 401/token revoke, 429/rate-limit, track
   eşleşme hatası, YT Music ban/kısıtlama tespiti — her biri için "ne
   olacak" kod seviyesinde tanımlanmalı, "uygun şekilde ele alınacak" gibi
   belirsiz ifadeler KULLANILMAMALI.
5. **Migration'lar:** Spec §2.3'teki yeni kolon (`last_recently_played_sync_at`)
   ve gerekebilecek diğer şema değişiklikleri (spec §1.1, §10.2) için gerçek
   SQL migration dosyaları planla (mevcut `supabase/migrations/` numaralama
   sırasına uygun, `ls supabase/migrations/ | tail -5` ile son numarayı
   kontrol ederek).
6. **İzolasyon ve bağımsız test edilebilirlik:** Spec §9'daki bağımlılık
   notunu (1→3, 4→7 bağımlı; 2 ve 4.x bağımsız) plana yansıt — hangi
   task grupları paralel/bağımsız yürütülebilir, hangileri sıralı olmak
   zorunda, açıkça belirt.
7. **Doğrulama adımları:** Her faz sonunda "bu fazın çalıştığını nasıl
   kanıtlarız" (canlı test senaryosu, örn. gerçek bir Spotify hesabıyla
   1 saatlik pagination testi) — spec §8'deki test stratejisini somut
   pytest komutlarına çevir.
8. **Bilinen tutarsızlıkları plana ilk task olarak koy** (spec §10.6): önce
   bunlar doğrulanıp düzeltilmeli, sonra yeni özellik kodu üzerine gelmeli.

### Kısıtlar

- **YAGNI:** Spec'te olmayan hiçbir özellik ekleme (örn. Apple Music ISRC —
  spec açıkça kapsam dışı bırakmış, plana da girmemeli).
- **DRY:** Ortak altyapı (cooldown, token okuma) bir kez planlanır, her
  alt-özellik ona referans verir, tekrar yazılmaz.
- **Sıfır regresyon:** Mevcut 258 worker testi (spec §10.6 madde 3) her
  fazdan sonra hâlâ geçmeli — bunu her fazın "doğrulama" adımına ekle.
- **Gerçek dosya yolları ve kod:** Placeholder, "TODO", "uygun şekilde",
  "gerekli değişiklikler yapılır" gibi belirsiz ifadeler YASAK. Her adımda
  tam kod bloğu veya tam komut olmalı (writing-plans skill standardı).
- Migration UYGULAMA, sadece dosya içeriğini planla (implementasyon
  aşamasında gerçek agent bunu çalıştıracak).

### Çıktı formatı

`docs/superpowers/plans/2026-07-02-platform-senkronizasyon.md` konumuna,
mevcut proje plan formatında (checkbox `- [ ]` task/step yapısı, her step
bir eylem: "Write the failing test" / "Run test to verify it fails" /
"Write minimal implementation" / "Run test to verify it passes" / "Commit")
yaz. Plan başlığı şu header'ı içermeli:

```markdown
# Platform Senkronizasyonu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
```

Plan bittiğinde, kendi kendine bir "self-review" yap: spec'in her bölümüne
(§1-§9) karşılık gelen en az bir task var mı kontrol et, eksik varsa ekle.
Placeholder taraması yap, tip/imza tutarlılığını (bir fonksiyonun bir task'ta
tanımlanan ismi/dönüş tipi başka task'ta aynı mı kullanılıyor) kontrol et.

---

## Fable 5 Oturumunu Başlatırken Efendim'in Yapacağı

1. Yeni bir Claude Code oturumu aç (bu oturum değil — Fable 5 modeli seçili).
2. Yukarıdaki `---` arası prompt'u olduğu gibi yapıştır.
3. Fable 5 spec'i ve §10'daki tüm referans dosyaları okuyup planı yazacak.
4. Plan çıkınca, mevcut brainstorming/writing-plans akışındaki gibi
   `subagent-driven-development` veya `executing-plans` ile uygulamaya
   geçilebilir.
