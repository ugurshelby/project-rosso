# Karar #8 — Mobil Uygulama Stratejisi (ESKİ SEÇENEK ANALİZİ — GEÇERSİZ)

> **Durum:** 🗄 **ARŞİV — bu belge artık geçerli değil.** Karar 2026-07-19'da
> VERİLDİ: React Native + Expo (managed), monorepo `apps/mobile`, Android APK
> önce/store sonra. **Geçerli belge:** `docs/decisions/karar-mobil-uygulama-stratejisi.md`
> · **Teknik plan:** `plans/05-mobil-v1-teknik-plan.md`
>
> Bu dosya, karar verilmeden ÖNCEKİ 5 seçenekli analizi (PWA/Capacitor/Expo/
> monorepo/ertele) tarihsel kayıt olarak saklar — "neden Expo seçildi"
> sorusunun cevabı burada.
>
> **Kaynak:** `plans/00-rosso-ana-plan.md` (Belirlenmemiş #8) +
> `docs/decisions/efendim-revizyon-notu-blok-2-3.md` (mobil blokları 4-5)
> **Tetikleyici ihtiyaçlar:** Recap/Journey UX geri bildirimleri (native paylaşım, tam ekran, tab bar gizleme)

---

## 1. Bugün ne var?

| Katman | Durum |
|---|---|
| **Web** | Next.js 16 — responsive, mobil tarayıcıda çalışır |
| **Native app** | **Yok** — App Store / Play Store yok |
| **PWA** | Resmi manifest / install prompt yok (doğrulanmadı) |
| **Worker** | Python (Railway) — platformdan bağımsız |
| **Auth/DB** | Supabase — mobil client SDK ile uyumlu |

Kullanıcılar bugün **mobil web** ile recap/journey/sosyal modüllere erişiyor. UX geri bildirimleri native deneyim eksikliğini vurguluyor:

- Instagram Stories **tek tuş** paylaşım
- Journey/recap **tam ekran** (tab bar gizli)
- Push bildirimi (eşleşme, export bitti, yeni recap)
- App Store varlığı (keşfedilebilirlik, güven)

---

## 2. Neden karar verilmeli?

Mobil yol, **repo yapısı**, **CI/CD**, **OAuth redirect**, **görsel cache**, **paylaşım API'leri** ve **maliyet** modelini değiştirir. Recap büyük revizyonu (9:16 export, odak modu) web'de yapılabilir; **native share** ve **store presence** için ise platform kararı şart.

Bu karar **recap/journey UI revizyonundan bağımsız** ilerleyebilir — ama 9:16 export'un *hedef platformu* (web canvas mı, native share sheet mi) seçimi etkiler.

---

## 2.5 efendim-revizyon-notu-blok-2-3.md'nin netleştirdiği yön (Efendim notu, 2026-07-19)

Aşağıdakiler **karar** — hangi teknolojiyle yapılacağı (§3) hâlâ açık, ama
"ne inşa ediyoruz" sorusunun büyük kısmı artık netleşti:

- **Konumlandırma:** Rosso "yalnızca web sitesi" değil — Instagram gibi, web
  destekleyici, **asıl ürün mobil uygulama.** Gerekçe: sosyal/mesajlaşma/
  profil/keşif/bildirim gibi özellikler doğal olarak mobile ait.
- **UX referansları — iki kaynak, kopyalama değil alışkanlık transferi:**
  - **Instagram'dan:** mesajlaşma/sohbet ekranı, profil (görüntüleme+düzenleme),
    fotoğraf ekleme akışı, takip/etkileşim davranışları, bildirim yapısı,
    genel gezinme mantığı.
  - **Spotify'dan:** müzik odaklı deneyim, sanatçı/albüm sayfaları, geçiş
    animasyonları, mini-player davranışı, liste yapıları, görsel hiyerarşi.
  - Hedef: kullanıcı ilk açılışta "nereye dokunacağını tahmin edebilmeli" —
    öğrenme süresi minimum.
- **Backend:** yeni backend YOK. Mevcut Supabase (DB/auth/depolama) + API'ler
  + Python worker aynen kullanılır, web ile mobil AYNI veri kaynağını paylaşır.
  Admin paneli yalnızca web'de kalır (`apps/admin` zaten ayrı).
- **Öncelik sırası (karar verilirken referans):** Performans > Hız > Güvenlik >
  Kullanılabilirlik > Tasarım. Görsel kalite önemli ama performansın önüne
  geçmez.
- **Sayfa kapsamı:** web'deki TÜM temel sayfalar mobilde de olmalı (Ana Sayfa,
  Keşif, Mesajlar, Recap, Zevkin, Çalma Listeleri, Profil, Ayarlar) — hiçbiri
  eksik bırakılmaz. İkincil ekranlar (otomasyonlar, yardım, hesap silme, hukuki
  sayfalar) alt-akış olarak açılabilir VEYA web'e yönlendirilebilir.
- **Bilgi mimarisi — Bottom Navigation (KESİN kural):**
  - **En fazla 5 ana sekme.** Bu sınır aşılmaz.
  - Doğal birleşmeler aranmalı — örnek: Keşif + Mesajlar tek sekme altında,
    toggle/segment kontrolüyle geçiş.
  - Her sekme şu kriterlerle değerlendirilir: en sık kullanım, alışkanlık,
    tek-elle/başparmak erişimi, öğrenme kolaylığı, gezinme hızı.
  - Her ekran şu sorularla test edilir: mobilde gerçekten gerekli mi? Daha
    doğal bir akış var mı? Başka ekranla birleşebilir mi? Daha az dokunuşla
    ulaşılabilir mi?
- **Platform-native fırsatlar (araştırılacak, zorunlu değil):** push bildirim,
  widget, dinamik kısayol, share sheet, deep link, kamera/galeri/mikrofon,
  haptik geri bildirim, offline/arka plan senkron, kilit ekranı/canlı etkinlik
  (uygun platformlarda). Yalnız gerçekten UX'i iyileştirenler seçilir —
  liste başlangıç niteliğinde, kapalı değil.
- **Mevcut varlık yeniden kullanılır:** responsive tasarımlar, mobil UI
  bileşenleri, `docs/design/` kararları — sıfırdan tasarım YOK, mobile göre
  yeniden yorumlama.

---

## 3. Seçenekler

### Seçenek 1 — Mobil web + PWA (en düşük maliyet)

**Ne:** Mevcut Next.js'i PWA'ya çevir — manifest, service worker, *"Ana ekrana ekle"*.

| Artı | Eksi |
|---|---|
| Tek codebase | App Store yok — keşif zayıf |
| Hızlı | iOS'ta push kısıtlı; native share sınırlı |
| Recap revizyonuyla paralel | "Gerçek uygulama" algısı düşük |

**Uygun mu?** MVP doğrulama, erken beta, store'suz dağıtım.

---

### Seçenek 2 — Capacitor / WebView sarmalayıcı

**Ne:** Next.js web uygulamasını native shell içinde aç (Capacitor/Ionic).

| Artı | Eksi |
|---|---|
| Çoğu UI paylaşılır | Performans/story animasyonları WebView'da sınırlı |
| Native share, push, store mümkün | OAuth deep link yapılandırması gerekir |
| Orta sürede store'a çıkış | "Hibrit app" kalite tavanı |

**Uygun mu?** Hızlı store varlığı, web ekibinin devam etmesi.

---

### Seçenek 3 — React Native + Expo

**Ne:** Mobil için ayrı UI katmanı; API/Supabase paylaşımlı.

| Artı | Eksi |
|---|---|
| En iyi native UX (share, gesture, fullscreen) | **İki UI** bakımı — recap/story deck yeniden yazım riski |
| Expo ekosistemi olgun | Tasarım sistemi iki yerde senkron |
| App Store standardı | İlk sürüm süresi uzun |

**Uygun mu?** Uzun vadeli consumer app, dating/social ağırlıklı büyüme.

---

### Seçenek 4 — React Native (Expo) + paylaşımlı paketler (monorepo)

**Ne:** `apps/web` (Next) + `apps/mobile` (Expo) + `packages/ui-core`, `packages/api`, `packages/types`.

| Artı | Eksi |
|---|---|
| Admin panel örneğiyle uyumlu (`apps/admin` planı) | Monorepo tooling (Turborepo/pnpm workspaces) kurulumu |
| Tip/API tek kaynak | Ekip disiplini — boundary ihlali riski |
| Ölçeklenebilir | İlk kurulum maliyeti yüksek |

**Uygun mu?** Rosso olgunlaştıkça web + mobil + admin üç yüz.

---

### Seçenek 5 — Ertele — mobil web'i mükemmelleştir

**Ne:** Native kararı 6–12 ay ertele; responsive + PWA iyileştirmeleri.

| Artı | Eksi |
|---|---|
| Recap/journey revizyonuna odak | Store ve native share ertelenir |
| Tek ekip, tek hız | Rakipler native store'da |

**Uygun mu?** Nakit/zaman kısıtlı; product-market fit henüz web'de test ediliyor.

---

## 4. Repo yapısı kararı (Seçenek 3/4 seçilirse)

| Model | Açıklama | Rosso'da örnek |
|---|---|---|
| **Monorepo** | Tek repo, `apps/*` | Admin planı: `apps/admin` + ana site |
| **Ayrı repo** | Mobil tamamen bağımsız | API sözleşmesi + CI ayrı |
| **Submodule** | Paylaşımlı types only | Orta yol — nadiren tercih |

**Jarvis notu:** Admin panel için monorepo tercih edildi (`admin-panel-ayri-servis-plani.md`). Mobil için **aynı monorepo + `apps/mobile`** tutarlı olur.

---

## 5. Karar ağacı (Efendim için)

```
App Store'da olmak şart mı? (6 ay içinde)
├─ HAYIR → Seçenek 1 veya 5 (PWA / mobil web polish)
└─ EVET
   ├─ Mevcut web UI'ı olduğu gibi sarmalamak yeterli mi?
   │  ├─ EVET → Seçenek 2 (Capacitor)
   │  └─ HAYIR → Seçenek 3 veya 4 (Expo)
   └─ Admin gibi ayrı deploy ama tek repo?
      └─ EVET → Seçenek 4 (monorepo)
```

---

## 6. Efendim'den netleştirilmesi gereken sorular

> **2026-07-19 güncellemesi:** efendim-revizyon-notu-blok-2-3.md ile 2 ve kısmen 4 netleşti
> (§2.5'e bkz.) — geri kalanlar hâlâ açık, sonraki mobil oturumunda cevaplanmalı.

1. **Zaman:** App Store / Play Store hedefi var mı? Ne zaman? — **AÇIK.**
2. **Kapsam:** Mobil v1 hangi modülleri içerir? — **KISMEN NETLEŞTİ:** efendim-revizyon-notu-blok-2-3.md
   "web'deki TÜM temel sayfalar" diyor (Ana Sayfa/Keşif/Mesajlar/Recap/Zevkin/
   Playlist/Profil/Ayarlar) — yani sosyal/dating dahil, "sadece recap" değil.
   Ama hangi sayfanın v1'de mi v2'de mi olacağı (aşamalandırma) hâlâ açık.
3. **Paylaşım:** 9:16 export native share sheet mi, web canvas yeterli mi? — **AÇIK.**
4. **Push:** Eşleşme/export/recap bildirimi şart mı? — **KISMEN:** efendim-revizyon-notu-blok-2-3.md
   push'u "araştırılacak platform-native fırsat" listesine koydu (zorunlu
   değil, UX'e katkısı kanıtlanırsa seçilir) — kesin "şart" kararı yok.
5. **Bütçe/ekip:** İki UI bakımına hazır mıyız? — **AÇIK.**
6. **OAuth:** Spotify/Supabase redirect'leri mobil deep link — kim yapacak? — **AÇIK.**
7. **Offline:** Gerekli mi? (Recap cache, journey okuma) — **AÇIK** (efendim-revizyon-notu-blok-2-3.md
   "offline kullanım senaryoları" araştırma listesinde ama karar yok).

---

## 7. Recap revizyonu ile ilişki

| Recap maddesi | Web-only | Native gerekir |
|---|---|---|
| Odak modu + ESC/F | ✅ | — |
| 9:16 canvas export | ✅ (indir/paylaş link) | ✅ (Instagram Stories API) |
| Tab bar gizleme | ✅ CSS/JS | ✅ Otomatik (fullscreen) |
| Discover CTA | ✅ | ✅ |

**Sonuç:** Recap büyük revizyon **web'de başlayabilir**; native kararı paralel planlanır.

---

## 8. Önerilen sonraki adım

**Ayrı Plan Mode oturumu** (30–45 dk):

1. App Store hedefi evet/hayır
2. Seçenek 1–5 oylaması
3. v1 modül listesi
4. Monorepo evet/hayır
5. Çıktı: 1 sayfalık "Mobil v0.1 spec" + production plan maddesi

Jarvis bu oturumda kod yazmaz — yalnızca karar dokümanı + production plan güncellemesi.

---

## 9. Referanslar

| Dosya | Konu |
|---|---|
| `docs/recap&journey-redesign.md` §2 Platform | Mobil tam ekran, native paylaşım ihtiyacı |
| `docs/plans/admin-panel-ayri-servis-plani.md` | Monorepo `apps/*` precedents |
| `docs/reference/teknik-mimari-referansi.md` | Stack otoritesi |
| `docs/design/references/ui-referans-ekran-spec.md` | Mobil referans ekranlar |
