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

# ~~P3 + P4~~ ✅ BİTTİ (2026-08-15) — plandan silindi

> Ne yapıldığı `logs/2026-08-15.md`'de. ⚠ **Commit'lendi ve push edildi.**
>
> **P3:** ölü sayfa/uçlar silindi (`/preview/manifesto` + 2 journey API'si;
> CSP beyaz listesi de temizlendi) · `/settings/export` gerçek KVKK indirme
> sayfası oldu, ZIP yükleme TEK yerde (`/data`) kaldı · **mesaj geri alma**
> web + mobil (migration 0277/0280, sağ tık + uzun basma, Instagram deseni).
>
> **P4:** `/settings/automations` gerçek otomasyon yönetimi oldu (toggle ·
> şarkı sayısı · **sıralama ölçütü** · senkron kuralları) · `/playlists/create`
> SIFIRDAN yazıldı: tür/sanatçı/zaman panelleri, şarkı sayısı elle, süre
> toggle'ı, ad + açıklama + **kapak görseli** (migration 0278/0278b/0279).

## ✅ P4.1-worker — BİTTİ (2026-08-15, Efendim onayıyla)

Sıralama ölçütü DB'de ve arayüzde hazırdı; kullanıcı seçebiliyor ve seçim
kaydediliyordu. Ama **worker okumuyordu** — `get_top_tracks_for_rule`'a
`p_sort_by` göndermediği için üretim hep çalma sayısına göre yapılıyordu.
**Sessiz kırık:** hata yok, log yok, üretilen liste "makul" görünüyor.

- [x] `rules.py` → `_fetch_top`/`top_month`/`top_year` `sort_by` alıyor ve
      `p_sort_by` olarak iletiyor. Bilinmeyen değer `'plays'`e düşer +
      uyarı loglanır (DB'deki CHECK'e tek başına güvenmiyoruz).
- [x] `auto_playlist_generator.py` → kural satırından `sort_by` **SELECT'e
      eklendi** (asıl kopukluk buradaydı: alan sorguya bile alınmıyordu) ve
      motora iletiliyor. `or "plays"`: eski satırlarda null olabilir.
- [x] `RuleTrack.score` ölçüte göre hesaplanıyor (süre ölçütünde `total_ms`).
      Aksi hâlde score'a göre sıralayan tüketici RPC'den BAŞKA sıra görürdü.
- [x] **10 yeni test** (644 → 654). Nöbetçi sınandı: `p_sort_by` satırı
      kaldırılınca 4 test kırıldı → testler gerçekten bu bağı koruyor.
- [x] Railway deploy (push ile otomatik).

*Ölçüldü (2026-08-15) — worker'ın gerçek kodu, canlı veri, 2025 top-5:*

| # | Çalma ölçütü | Süre ölçütü |
|---|---|---|
| 1 | Nightcall (112) | Nightcall (398 dk) |
| 2 | Lose My Mind (110) | Six Days - Remix (355 dk) |
| 3 | Six Days - Remix (104) | Cambaz - Saygi1 (330 dk) |
| 4 | Cambaz - Saygi1 (98) | **Sarışın** (320 dk) |
| 5 | Sun (98) | **Saygımdan** (318 dk) |

76 çalmalık "Sarışın", 92 çalmalık parçayı geçiyor — sıralama gerçekten
süreye dayanıyor. Üretici de uçtan uca koşturuldu (`sort_by='duration'`
kuralıyla); Spotify'a yazma taklit edildi, **hiçbir liste gönderilmedi**.

⚠ **Ölçüm tuzağı:** RPC guard'ı `auth.role() = 'service_role'` JWT claim'ine
bakar; `set role service_role` Postgres rolünü değiştirir ama `auth.role()`
**NULL** kalır → sonuç boş döner ve "veri yok" sanılır. Gerçek ölçüm
`set_config('request.jwt.claims', ...)` ile yapıldı.

---


# Özet tablo (kararlar sonrası — 2026-08-14)

| Faz | Durum | Kalan efor | Etki |
|---|---|---|---|
| ~~**P0**~~ | ✅ **BİTTİ** (4 madde) | — | Görünür işlev kaybı bitti |
| ~~**P1**~~ | ✅ **BİTTİ** (4 madde) | — | Ürün değeri arttı |
| ~~**P2**~~ | ✅ **BİTTİ** (9 maddenin 6'sı düzeltildi, 3'ü yanlış pozitif) | — | Cilâ + erişilebilirlik |
| ~~**P3**~~ | ✅ **BİTTİ** (3 madde) | — | Ölü kod · export ayrımı · mesaj geri alma |
| ~~**P4**~~ | ✅ **BİTTİ** (2 madde) | — | Otomasyonlar ↔ Create ayrıştı |
| ~~**P4.1-worker**~~ | ✅ **BİTTİ** | — | Sıralama ölçütü artık üretime yansıyor |

**🎉 PLAN TAMAMEN KAPANDI.** Kullanıcı testinden çıkan 24 maddenin tamamı +
worker maddesi bitti, doğrulandı ve canlıya alındı. **Bu plan arşivlenebilir.**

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
