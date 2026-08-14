# Rosso — Kullanıcı Testi Düzeltmeleri (Açık İşler)

> **Amaç:** 2026-08-14 bağımsız kullanıcı testinden çıkan **yapılacak işleri** izler.
> Bir madde bitince buradan **SİLİNİR** (Belge Yaşam Döngüsü — `docs/README.md`).
> Bu bir durum defteri değil, açık işler listesidir.
>
> **§6.1:** Buradaki bir maddeye güvenmeden önce koda/canlıya karşı **yeniden ölç** —
> aşağıdaki ölçümler 2026-08-14 tarihlidir.

**Kaynak:** 10 tur · ~60 sayfa ziyareti · 19 sayfa iki ekran boyutunda · canlı
(`project-rosso.vercel.app`, deploy `5c70cae`) + Efendim'in gerçek hesabı.
**Yöntem:** Playwright + Chromium, gerçek tarayıcı, gerçek oturum.
**Durum:** Onay bekliyor · **Kod değiştirilmedi**

## Önceliklendirme mantığı

Sıra üç ölçüte göre kuruldu:
1. **Kullanıcı bunu görüyor mu?** (görünür işlev kaybı > sessiz kusur)
2. **Kaç yüzeyi etkiliyor?** (sistematik > tekil)
3. **Düzeltme maliyeti/riski** (aynı etkide ucuz olan öne)

Her madde kodda doğrulandı; tahmini eforlar gerçek dosya/satır ölçümüne dayanıyor.

**İptal edilenler:** Ş-5 (giriş süresi — 2. ölçüm 3005ms, sorun yok) · Ş-32 (gizlilik
toggle'ları — yanlış pozitif, `window.confirm` koruması devredeymiş) · Ş-1'in "üst üste binme"
kısmı (Efendim: bilinçli tasarım).

---

# ~~P0~~ ✅ BİTTİ (2026-08-14) — plandan silindi

> Dört madde de uygulandı, **yerel tarayıcıda gerçek oturumla doğrulandı**, plandan
> çıkarıldı (Belge Yaşam Döngüsü). Ne yapıldığı `logs/2026-08-14.md`'de.
>
> Kısaca: Journey yıl şeridi geri geldi (iki katmanlı kök neden — geniş CSS seçicisi
> **ve** `overflow-x: hidden`in sticky'yi kırması) · öneri kartlarındaki rakamsız
> "% uyum" rozeti kalktı · aylık recap artık "MONTHLY ISSUE" diyor · "Suresi"→"Süresi"
> ve "Tüm Zamanlar" alt etiketi eklendi.
>
> ⚠ **Commit/push YAPILMADI** — Efendim'in ayrı onayı bekleniyor.

# ~~P1 + P2~~ ✅ BİTTİ (2026-08-14) — plandan silindi

> 13 maddenin tamamı uygulandı, **yerel tarayıcıda gerçek oturumla doğrulandı**.
> Ne yapıldığı `logs/2026-08-14.md`'de. ⚠ **Commit/push YAPILMADI.**
>
> **P1:** recap paylaşım vaadi landing'den kaldırıldı (kod zaten yoktu, kart söz
> veriyordu) · ay adları gösterimde Türkçeleşti (DB/URL'e dokunulmadı) ·
> "Beğeniden kaldır" için **5sn'lik Geri al toast'ı** (Toast bileşenine aksiyon
> desteği eklendi) · çıkış **avatar menüsüne** taşındı (Profil·Ayarlar·Çıkış).
>
> **P2:** vibe kartları tıklanınca öne çıkıyor (JS'siz, `:focus`) · Journey
> kapakları `/track/*`'a gidiyor · `alt=""` kapaklar `aria-hidden` + 4 bölüm
> başlığı `<h2>` oldu · mobil alt nav opaklığı %82→%94 + üst sönümleme ·
> toggle dokunma hedefi 31px→44px (görsel ray korundu) · "male"→"Erkek" ·
> "SPOTİFY"→"SPOTIFY" (`lang="en"`) · recap kart 8 istatistik hizası.
>
> **3 madde yanlış pozitif çıktı, düzeltme gerekmedi:**
> Ş-31 (`aria-expanded` zaten doğru) · Ş-3 (pricing footer sayfa sonunda,
> y=2156 — tam-sayfa ekran görüntüsü yanıltmış) · Ş-18'in "kart 2 sıkışık"
> kısmı (`align-items:flex-start` + sol hizalama **bilinçli editoryal karar**,
> art-direction turunun ürünü — dokunulmadı).

# P3 — Efendim'in kararları alındı (2026-08-14) → İŞE DÖNÜŞTÜ

### ☐ P3.1 · Ölü sayfa/uç temizliği  🔴 K-1 · ⚠️ Ş-4, Ş-22
**✅ KARAR: hepsi SİLİNECEK.**
> *"/preview/manifesto — kaldır, gereksiz ölü link olmasın. api/journey/milestones ve
> api/journey/ritual de aynı şekilde silinsin, gerek yok, journey zaten tek sayfa."*

- [ ] `src/app/(marketing)/preview/manifesto/` sil *(kart gerçek `/recap`'te sorunsuz
      çalışıyor; K-1'in CSS düzeltmesine gerek kalmıyor)*
- [ ] `src/app/api/journey/milestones/route.ts` sil
- [ ] `src/app/api/journey/ritual/route.ts` sil
- [ ] Silmeden önce **referans taraması** (arayüzde sıfır referans ölçüldü, ama testler ve
      `preview/` altındaki başka sayfalar kontrol edilmeli)
**Efor:** ~30 dk · **Risk:** düşük

### ☐ P3.2 · `/settings/export` → yalnızca "Verilerimi talep et"  ⚠️ Ş-34
**✅ KARAR:** ZIP yükleme **tek yerde** kalacak: Veri & Bağlantılar (`/data`).
> *"/settings/export 'verilerimi talep et' olmalı aslında, zip yükleme ise zaten veri
> bağlantılar kısmında var. Eğer iki sayfada da varsa zip yükleme sadece veri bağlantılar
> kısmında olmalı."*

- [ ] `/settings/export` sayfasından ZIP yükleme kaldırılır *(ölçüldü: aynı yükleme alanı
      hem burada hem `/data`'da var — birebir tekrar)*
- [ ] Sayfa KVKK **dışa aktarma** talebine dönüşür (başlık + içerik)
- [ ] `/data`'daki yükleme alanı olduğu gibi kalır
**Efor:** ~1 saat · **Risk:** düşük

### ☐ P3.3 · Mesaj silme / gönderimi geri alma  ⚠️ Ş-27
**✅ KARAR: yapılacak — Instagram deseni.**
> *"Gönderilen mesaja web, mobil ve tablette basılı tutunca, desktop'ta da sağ tıklayınca
> 'mesajı sil / gönderimi geri al' çıkmalı. Mobil uygulamada da yine basılı tutunca —
> tıpkı Instagram'da olduğu gibi, kullanıcının aşina olduğu biçimde."*

- [ ] **Web/tablet:** balona **uzun basma** (long-press) → aksiyon menüsü
- [ ] **Desktop:** balona **sağ tık** (context menu) → aynı menü
- [ ] **Mobil app:** **uzun basma** → aynı menü (mobil oturumla çakışma riski — koordinasyon)
- [ ] Backend: mesaj silme ucu + RLS (yalnız kendi mesajını)
**Efor:** ~3-4 saat (web+mobil+backend) · **Risk:** orta
⚠️ **Çakışma notu:** mobil kısmı `apps/mobile/` altında — paralel mobil oturumu var,
o bölgeye girmeden önce koordinasyon gerekir.

### ☑ P3.4 · Vercel SSO — **karar: açık kalabilir**  📌 N-1
> *"Site şu an internete açık kalabilir, sorun yok, zaten linkini bir yerde paylaşmadım."*
**Aksiyon yok.** Madde kapandı.

---

# P4 — YENİ FAZ: Otomasyonlar ↔ Playlist Oluştur ayrışması  ⚠️ Ş-33

> **✅ Efendim'in kararı (2026-08-14) — bu bir düzeltme değil, yeni tasarım işi.**
> Bugün `/settings/automations` → `/playlists/create` sayfasını gösteriyor. Efendim:
> *"Bunlar birbirine benzer ama FARKLI iki sayfa. Biri sadece otomatik playlistleri
> düzenleme/kontrol etmek için, diğeri playlist oluşturmak için. Sanıyorum
> /playlists/create sayfası kendi oluşturulmamıştı, direkt otomasyonlar sayfası ile
> bağlanmıştı."*

### ☐ P4.1 · `/settings/automations` — Otomasyon YÖNETİMİ sayfası
Tek seferlik playlist oluşturmanın burada **işi yok**. Bu sayfa hazır otomasyonları yönetir:
- [ ] Hazır otomasyonlar listelenir (ör. **aylık 50 şarkı**, **yıllık 100 şarkı**)
- [ ] Her otomasyon **toggle** ile aktif/pasif yapılabilir
- [ ] **Şarkı sayısı** düzenlenebilir
- [ ] **Sıralama ölçütü** seçilebilir: *en çok dinleme* ⇄ *en çok süre*
- [ ] Mevcut kuralları **görme / düzenleme / silme**
- [ ] Buton dili: "yeni playlist oluştur" **değil** → **"yeni otomasyon oluştur"**
**Efor:** ~4-5 saat · **Risk:** orta *(mevcut `sync-rule` altyapısı üstüne kurulur)*

### ☐ P4.2 · `/playlists/create` — sıfırdan tasarım (apple-design)
**Amaç:** Kullanıcı DB'deki kendi verisinden **parametre vererek** tek seferlik playlist üretir.

**Parametreler ve etkileşim biçimi (Efendim'in tarifi = kabul kriteri):**
| Parametre | Etkileşim |
|---|---|
| **Tür** | Tıklanınca **panel açılır**; türler görülür, tek tek veya hepsi seçilebilir |
| **Sanatçı** | Tıklanınca **panel açılır**; belirli sanatçılar seçilir |
| **Zaman aralığı** | Tıklanınca **panel açılır**; istenen aralık seçilir |
| **Şarkı sayısı** | **Elle girilir** |
| **Çalma sayısı / süresi** | **Toggle** ile seçim |

**Olmazsa olmaz (panelden girilebilmeli):**
- [ ] Playlist **adı**
- [ ] **Açıklama**
- [ ] **Kapak görseli**

**Tasarım kuralı:** `apple-design` ile baştan tasarlanır (`kural-frontend-akisi.md` §2).
**Efor:** ~6-8 saat · **Risk:** orta-yüksek *(yeni panel bileşenleri + sunucu tarafı sorgu)*
**Not:** Mevcut form Spotify'a doğrudan yazıyor (`/api/playlists/generate`); yeni tasarımda
"nereye yazılsın" akışı korunur ama parametre yüzeyi tamamen değişir.

---

# Özet tablo (kararlar sonrası — 2026-08-14)

| Faz | Durum | Kalan efor | Etki |
|---|---|---|---|
| ~~**P0**~~ | ✅ **BİTTİ** (4 madde) | — | Görünür işlev kaybı bitti |
| ~~**P1**~~ | ✅ **BİTTİ** (4 madde) | — | Ürün değeri arttı |
| ~~**P2**~~ | ✅ **BİTTİ** (9 maddenin 6'sı düzeltildi, 3'ü yanlış pozitif) | — | Cilâ + erişilebilirlik |
| **P3** | ⏳ açık | ~5 saat | Ölü kod temizliği · export ayrımı · mesaj silme |
| **P4** | ⏳ açık | **~10-13 saat** | 🆕 Otomasyonlar ↔ Create ayrışması (yeni tasarım) |

**Kalan sıra:** P3.1/P3.2 (ucuz temizlik, ~1,5 saat) → **P4** (büyük tasarım işi) →
P3.3 (mesaj silme — mobil kısmı için paralel oturumla koordinasyon gerekiyor)

### Doğrulama kaydı (P0+P1+P2, 2026-08-14)
- **type-check:** değiştirdiğim dosyalarda **0 hata**
- **lint:** **0 hata** (4 uyarı — hepsi önceden vardı)
- **test:** **651/652** · düşen tek test `bundle-secrets` **ortam kaynaklı**
  (5sn timeout; tek başına koşulunca 2,3sn'de geçiyor — `git stash` ile
  değişikliklerim çıkarılıp kanıtlandı). Test sayısı 642→652 (yeni testler).
- **build:** ✅ geçti
- **tarayıcı:** tüm düzeltmeler dev sunucusunda gerçek oturumla doğrulandı,
  konsol hatası 0, mobil 5 sayfada yatay taşma 0.
- **Test verisi geri alındı:** beğeni testi yapılan şarkı geri eklendi,
  gizlilik toggle'ı eski değerine döndürüldü.

---

# ⚠️ Paralel oturum çakışma haritası (2026-08-14)

Efendim: *"Paralel 2 oturum daha çalışıyor."* **Hiçbir oturuma commit/push onayı verilmedi.**

| Oturum | Bölgesi | Bu plandaki temas |
|---|---|---|
| **Mobil app** | `apps/mobile/**` (26 dosya değişik) | ⚠️ **P3.3** (mesaj silme, mobil kısmı) · P2 mobil maddeleri |
| **Kimlik (Spotify/Apple/Google giriş)** | `src/lib/auth/providers.ts`, login/register | Temas yok |
| **Bu oturum (test düzeltmeleri)** | web `src/app/(dashboard)`, `src/components` | — |

**P0 için çakışma kontrolü yapıldı (2026-08-14):** dokunulacak 4 dosyanın **dördü de temiz**,
başka oturum tarafından değiştirilmemiş:
`dashboard-shell.module.css` · `social/match-tab.tsx` · `recap/cards/placard-card.tsx` ·
`recap/[period_label]/page.tsx`

**Kural:** `apps/mobile/**` altına girmeden önce mobil oturumuyla koordinasyon.
Commit/push **Efendim'in ayrı onayıyla**.
