# Rosso — Kimlik & İlkeler

> **Kitle:** Agent, geliştirici ve proje ortakları.
> **Bu dosya ne değildir:** Stack tabloları, API listesi, migration kuralları —
> bunlar `docs/reference/teknik-mimari-referansi.md`'de. Uygulama adımları
> `docs/plans/rosso-production-continuous-plan.md`'de.
>
> **Vizyon & narratif için:** `docs/vision/konumlandirma-ve-narratif.md`
> **Ürün felsefesi (kuzey yıldızı):** `docs/vision/urun-felsefesi-kuzey-yildizi.md`
>
> **Son güncelleme:** 2026-07-15

---

## 1. Rosso Nedir?

**Tek cümle (amaç):** Rosso, insanın **müzik kimliğini** anlatır — "en çok
özelliği olan uygulama" olmak değil; müziğin üzerinden seni anlatmak.

**Tek cümle (ürün):** Spotify · YouTube Music · Apple Music dinleme verisini
ortak bir modelde birleştiren; Taste · Recap · Journey · playlist taşıma ve
uzun vadede **müzik zevki temelli sosyal keşif** sunan bir web uygulamasıdır.

> Felsefe özeti: ortak veri → ekosistem; imza adayı **Journey**; risk =
> özellik çöplüğü. Tam metin → `urun-felsefesi-kuzey-yildizi.md`.

**İki kişilik:**

| Kişilik | Hissiyat | UI'da nasıl görünür |
|---------|----------|---------------------|
| **Veri laboratuvarı / Hi-Fi** | Otoriter, sakin, koyu | Tabular sayılar, monospace metadata, Bento metrik kartları |
| **Müzik platformu** | Tanıdık, ergonomik | Cover art, track satırları, platform rozetleri, playlist ergonomisi |

> Hiyerarşi: veri ciddiyeti **omurga** (güveni taşır), müzik sıcaklığı **yüzey**
> (ilişkiyi kurar). İki kişilik çatışmaz; birinin zemini, diğerinin dokusu.

**Uzun vadeli vizyon** (`docs/reference/sosyal-platform-kararlari.md`): Dinleme
verisinden çıkarılan müzik zevki üzerinden insanların saygılı biçimde
tanışabildiği bir platform. Çekirdek: **Kimlik** (profil kartı) ·
**Keşif** (eşleşme + öneri) · **İletişim** (mesaj + intro).
Feed/gönderi **yok** (v1) — bu teknik değil, değer kararıdır.

---

## 2. Ürün İlkeleri

0. **Kimlik anlatısı > özellik sayısı** — Her özellik "müzik kimliğini anlatmaya
   hizmet ediyor mu?" testinden geçer. Geçmiyorsa plana girmez.
   (`urun-felsefesi-kuzey-yildizi.md` · uygulamalı: `yaratici-vizyon-ui-copy.md`)
0b. **Veri → Anlam → Kimlik** — İstatistik ilk katman (silinmez); her veri anlam
   üretmeli, her anlam kullanıcı hakkında yeni bir şey söylemeli. Sadece veri
   gösterme yasak.
0c. **Ürün dili** — Öne çıkar: hikâye, dönem, değişim, iz, anı, yolculuk,
   alışkanlık, ses. Gizle: identity/analysis/insight/behavioral signals/profile
   jargon. Anlatıcı tercihen müzik, sistem değil.
1. **Netlik > süsleme** — Efekt bilgiyi netleştirmiyorsa kaldırılır.
2. **Tutarlılık > tekil yaratıcılık** — Aynı işi yapan iki bileşen aynı görünür.
3. **Affedici UI** — Yıkıcı işlemlerde 5 sn Undo; işlem bitince özet kartı; boş ekran yok.
4. **ISRC = tek doğru kaynak** — Cross-platform track eşleştirmesi ISRC üzerinden; platform ID'leri ikincil.
5. **Veri kaybı yok** — Eşleşmeyen track silinmez (`track_id` nullable); atlanan şarkılar `skipped=true` ile korunur.
6. **Platform izolasyonu** — Bir platform servisi çökerse ana sistem ayakta kalır (graceful degradation).
7. **Kullanıcı kahramandır** — Her özellik "kullanıcı bununla kim olur?" testinden geçer. Rosso ayna ve sahne; yıldız kullanıcıdır.
8. **Lehine çerçeveleme** — Hiçbir veri metriği kullanıcıyı küçümseyecek şekilde sunulmaz. "Tutarlı bir zevkin var" > "keşif oranın düşük."
9. **Kıyas yok, ayna var** — Feed'in olmaması bir teknik karar değil, bir değer beyanıdır.
10. **Güven, özellik değil zemindir** — Özellikle sosyal modülde, güvenlik en baştan mimaride kurulur.
11. **Kalite katmanı öncelikli** — Teknik temel sonrası asıl yatırım UX, onboarding,
    motion ve yazı dilidir; yeni özellik varsayılan hayır.

---

## 3. Teknik İlkeler

- **TypeScript strict** — `any` yasak. Tüm parametreler ve dönüş tipleri tanımlı.
- **DB değişiklikleri yalnızca migration** — `supabase/migrations/` altında. Doğrudan şema değişikliği yapılmaz.
- **Servis izolasyonu** — Her platform entegrasyonu bağımsız; fail-safe / graceful degradation zorunlu.
- **Cascade delete** — Kullanıcı silinince tüm ilişkili veri kaskad silinir.
- **Hassas veri DB'ye yazılmaz** — `ip_addr` gibi alanlar asla kaydedilmez.
- **Key ayrımı** — Service role key ve Apple JWT private key yalnızca server-side.

---

## 4. Tasarım İlkeleri (Özet)

**Tek otorite:** `docs/design/rosso-design-system.md` (giriş: `docs/design.md`)

- **Dark-first**, saf siyah (`#000`) yasak, generic "AI slop" UI yasak.
- **60-30-10** renk dağılımı: %60 zemin · %30 yapı/metin · %10 accent.
- **8pt grid** her zaman geçerli; kompozisyon asimetrik Bento olabilir.
- **İki yoğunluk modu:** Canvas (özet, nefes alan) vs Index (track listeleri, yoğun ama ritmik).
- **Erişilebilirlik pazarlık konusu değil** — WCAG kontrast, 44px dokunmatik hedef, focus ring.
- **Paylaşım yerleşiktir, sonradan eklenmez** — Living Avatar, identity kelimeleri paylaşılabilir çıktılar olarak tasarlanır.

### Tipografi üçlüsü

| Token | Font | Kullanım |
|-------|------|----------|
| `--font-display` | Archivo | Hero, büyük H1, display metrikler |
| `--font-body` | Hanken Grotesk | UI metni, butonlar, paragraf |
| `--font-mono` | Geist Mono / JetBrains Mono | ISRC, süre, sayaçlar (tabular-nums) |

---

## 5. Rosso Adı & Marka Tonu

- **Rosso** — İtalyanca "kırmızı"; garnet/amber sıcaklığıyla ilişkilendirilir.
- **Ton:** Premium ama cezalandırıcı değil; veri ciddiyeti + müzik sıcaklığı.
- **Dil:** UI Türkçe (`lang="tr"`); teknik dokümantasyon karışık TR/EN.
- **Marka anlamı:** "Neden kırmızı?" sorusunun cevabı henüz belirlenmedi — bu, `konumlandirma-ve-narratif.md`'de kurucunun sesini bekliyor.

---

*Ürün felsefesi (kuzey yıldızı) → `docs/vision/urun-felsefesi-kuzey-yildizi.md`*
*Uygulamalı yaratıcı vizyon → `docs/vision/yaratici-vizyon-ui-copy.md`*
*Teknik detaylar için → `docs/reference/teknik-mimari-referansi.md`*
*Vizyon, narratif, konumlandırma için → `docs/vision/konumlandirma-ve-narratif.md`*
*Aktif geliştirme adımları için → `docs/plans/rosso-production-continuous-plan.md`*
