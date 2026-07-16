# Aşama D — Admin Ops-Dashboard İyileştirmeleri

> **Bu dosya yeni bir oturuma devir belgesidir.** Aşama A/B/C bitti (admin ayrı
> servis + Railway'de canlı). Bu tur panelin **içeriğini/özelliklerini** düzeltir.
> Kaynak karar: `admin-panel-ayri-servis-plani.md` §9 "Aşama D".
> Yazıldığı tarih: 2026-07-16.
>
> **Durum (2026-07-16 güncellemesi):** **D1 ✅ · D2 ✅** kodda tamam, doğrulandı,
> migration canlıda — **Railway'e deploy edilmedi (push bekliyor).**
> Kalan: **D3 · D4 · D5 · D6**. Sıradaki oturum buradan devam eder.

---

## 1. Nerede kaldık (devralınan durum)

**Aşama A/B/C ✅ TAMAMLANDI + CANLI (2026-07-16).** Detay: `logs/2026-07-16.md`.

- Admin artık ana app'ten ayrı: monorepo `apps/admin` (Next.js 16, dev port 3848)
  + `packages/shared-types` + `packages/shared-admin-auth`.
- **Canlı adres:** https://project-rosso-admin-production.up.railway.app
- **Giriş (2 katman):** Supabase e-posta/şifre (`app_metadata.role='admin'` şart —
  sistemdeki tek admin: `holocraftai@gmail.com`) → sonra PIN (`ADMIN_PIN`).
  Ortam değişkenleri Railway'de tanımlı.
- Railway: proje `rosso-admin` (`57a86bab-8aef-4281-be7a-0ed23191442a`),
  servis `project-rosso-admin` (`f10a5c84-81f5-4189-bf16-22b51f0bbbcc`),
  env `production` (`559d192c-4c40-495f-9f5a-09950b21914d`).
  Build: `npm install && npm run build -w apps/admin` ·
  Start: `npx next start apps/admin -p $PORT` · builder railpack.
- Branch: `feature/phase-5`. İlgili commit'ler: `5f78d81` (taşıma),
  `1f4e598` (CSP fix), `9df8414` (cookie fix).

**Bu turda panelin görünümü/özellikleri DEĞİŞMEDİ** — bilinçli olarak Aşama D'ye bırakıldı.
Efendim'in "hâlâ aynı gibi" gözlemi doğru ve beklenen.

### Bu turda öğrenilen 2 ders (tekrar etmemek için)

Admin'i ana app'ten "daha sıkı" yapmaya çalışırken iki kez ana app'le tutarsızlığa
düşüldü ve ikisi de canlıda bug üretti:

1. **CSP:** `script-src 'self'` → Next.js 16 hydration inline-script'lerini blokladı →
   sayfa hydrate olmadı, form ölüydü. Çözüm: `'unsafe-inline'` (ana app zaten böyle;
   nonce 2026-07-08'de denenmiş, Next 16'ya uygulanamamış).
2. **Cookie:** `admin_session` `SameSite=strict` → verify→/admin yönlendirmesinde
   cookie taşınmadı → sonsuz PIN döngüsü. Çözüm: `'lax'` (ana app'le tutarlı).

**Kural:** admin'de bir güvenlik ayarını ana app'ten farklı/sıkı yapmadan önce
ana app'in neden öyle yaptığına bak — muhtemelen aynı duvara çarpılmış.

---

## 2. Yapılacaklar (Efendim'in ekran görüntüsü incelemesinden + plan §9)

### D1 — ✅ TAMAMLANDI (2026-07-16) — Güvenli/geri-alınabilir kullanıcı silme

**Düzeltme:** Devir belgesi "onay yok" diyordu — yanlıştı. `user-actions.tsx:46`'da
bir `confirm()` vardı. Ama koruma sayılmazdı: tek tık, kullanıcıyı yazdırmıyor,
geri dönüşü yok. CASCADE riski gerçekti.

**Yapılan — iki aşamalı silme:**
- `0100_social_profiles_soft_delete.sql`: `deleted_at` / `deleted_by` /
  `deleted_reason` + `trg_deleted_not_discoverable` trigger'ı + 2 kısmi indeks.
- `DELETE /api/admin/users/[id]` artık **soft-delete** (veri durur, geri alınabilir).
- `POST /api/admin/users/[id]` → geri al.
- `POST /api/admin/users/[id]/purge` → kalıcı silme, **üç kapı**: soft-delete
  edilmiş olmalı + 30 gün geçmeli + e-posta birebir yazılmalı.
- UI: `confirm()` yerine gerçek onay kutusu (sebep alanı, dinleme sayısı dökümü),
  SİLİNMİŞ rozeti, geri-al butonu, süre dolunca e-posta onaylı kalıcı silme kutusu.

**Savunma DB katmanında:** trigger, silinmiş kullanıcıyı keşfe açtırmıyor —
uygulama unutsa bile. Canlıda test edildi: `is_discoverable = true` denendi, DB reddetti.

**Not:** `admin_session` JWT'si kimlik taşımıyor (`sub: 'admin'` sabit), o yüzden
`deleted_by` şimdilik `'admin'` sabiti. Çok admin olursa gerçek kimlik gelmeli.

### D2 — ✅ TAMAMLANDI (2026-07-16) — Test/organik kullanıcı ayrımı

**Ölçüm sürprizi:** `user_metadata.is_test` canlıda zaten **doğru** — 30 test
hesabının 30'unda işaretli, tutarsızlık sıfır. Veri tarafı sağlamdı; sorun sunumdaydı.

**Yapılan:** kullanıcı listesinde organik kullanıcılar üstte, test verisi
"TEST VERİSİ (30)" başlığı altında ayrı ve soluk. Başlıkta "2 gerçek · 30 test"
sayacı. Silinmiş kullanıcılar üstü çizili + SİLİNMİŞ rozetli.

### D3 — "Spotify e-postası: öğrenilemedi (403)"
Gösterge'deki Spotify Erişimi tablosunda her iki hesap da `öğrenilemedi (403)`
gösteriyor (2026-07-16 canlı gözlem). Muhtemelen Spotify Dev Mode kısıtı
(bkz. project rules §1.6) — ama **ölçülmeden varsayılmayacak**.

### D4 — Süresi geçmiş kotalar ayrışmıyor ⬆️ ÖNCELİK ARTTI

"Aktif Kotalar" tablosunda süresi dolmuş cooldown'lar hâlâ aktifmiş gibi listeleniyor.

**Bu yanılgı 2026-07-16'da gerçekten yaşandı:** panele bakıp "deezer cezalı, genre
işi durdu" denildi — **yanlıştı**. `blocked_until` çoktan geçmişti, iş kesintisiz
çalışıyordu. Panel yanlış teşhise sebep oldu.

**Gereken:** `blocked_until > now()` ayrımı — "Aktif" vs "Geçmiş". Ayrıca `hit_count`
gösterilmeli (deezer'da **495** — sürekli 429 yiyoruz, bkz. genre hız notu).

### D5 — Eşik/alarm mantığı (durum ışıkları)
Sayılar var ama "iyi mi kötü mü" belli değil. Eşik + renk/durum ışığı gerekiyor.

### D6 — Railway canlı veri entegrasyonu
Worker'ın Railway'deki durumu panele bağlanacak.

---

## 3. Faydalı canlı bağlam (2026-07-16 ölçümü)

Gösterge'de o an görünen gerçek değerler — D5'te eşik tasarlarken işe yarar:

| Metrik | Değer |
|---|---|
| Kullanıcılar | 32 |
| Dinleme olayları | 254.986 |
| Parçalar | 28.725 |
| Tür tamamlanma | %53 (15.328 / 28.725) |
| Genre zenginleştirme | %53 · 12.817 bekliyor · 580 başarısız |
| İçe aktarma | 2 (0 hatalı) · Kuyruk 0 |
| Spotify Erişimi | 2/5 dolu (holocraftai + slowandreverbaby=Ferzan) |
| Aktif kotalar | spotify `catalog_429_manual` (12.07), deezer `genre_429` (16.07) |

---

## 3.5 D1/D2 turunda öğrenilenler (2026-07-16)

**⚠️ `npm run db:types` SESSİZCE BOZUYOR.** Supabase hesabının bu uca yetkisi yok;
komut hata döndürmüyor, **hata JSON'unu `packages/shared-types/src/database.ts`
İÇİNE yazıyor** — 83KB'lık gerçek tip dosyası 317 byte'lık çöple eziliyor. Build
patlayana kadar fark edilmiyor.
→ Çalıştırdıysan `git status` ile dosya boyutuna bak; bozulduysa
`git checkout packages/shared-types/src/database.ts`. Şema değişince tipleri
**elle** ekle (Row / Insert / Update — üç blok, alfabetik sıra).

**React 19:** render sırasında `Date.now()` çağırma — lint `Cannot call impure
function during render` hatası verir. `useState(() => …)` ile ilk render'da hesapla.

**Next.js route dosyaları** HTTP metodu dışında export kabul etmez — sabitleri
paylaşmak için ayrı modül gerekir (ya da tekrar tanımla, yorumla işaretle).

**Doğrulama kaydı:** type-check ✓ · lint 0 hata (37 uyarı önceden vardı) ·
admin build ✓ · 327/327 test ✓ · canlı trigger testi ✓ (test kullanıcısında
soft-delete → geri al, veri eski hâline döndürüldü, 32 kullanıcı aktif, kayıp yok).

---

## 4. Yeni oturuma başlarken

0. **D1/D2 bitti — D3'ten başla.** Kod canlıya deploy EDİLMEDİ; Efendim push
   isterse `feature/phase-5` → Railway otomatik deploy.
1. Bu dosyayı ve `admin-panel-ayri-servis-plani.md` §9'u oku — sıfırdan brainstorm etme,
   kararlar verilmiş.
2. `logs/2026-07-16.md` — bugünkü işin tam kaydı (bug'lar + kök nedenleri).
3. **D1 ile başla** (en riskli). Şema değişikliği gerekirse `supabase/migrations/`.
4. Ölçmeden varsayma (project rules §1.5) — panelde bir şey "bozuk görünüyorsa" önce
   canlı veriyle doğrula.
5. Efendim'in ayrıca bekleyen büyük bir işi var (docs/vizyon sadeleştirmesi + kapsamlı
   UI review) — bu Aşama D'den ayrı bir tur.
