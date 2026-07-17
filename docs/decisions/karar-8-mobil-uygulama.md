# Karar #8 — Mobil Uygulama Stratejisi

> **Durum:** ⏸ AÇIK KARAR — hiçbir teknik seçim yapılmadı; ayrı plan oturumu gerekir  
> **Kaynak:** `rosso-production-continuous-plan.md` (Belirlenmemiş #8)  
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

1. **Zaman:** App Store / Play Store hedefi var mı? Ne zaman?
2. **Kapsam:** Mobil v1 hangi modülleri içerir? (Sadece recap? Sosyal/dating dahil?)
3. **Paylaşım:** 9:16 export native share sheet mi, web canvas yeterli mi?
4. **Push:** Eşleşme/export/recap bildirimi şart mı?
5. **Bütçe/ekip:** İki UI bakımına hazır mıyız?
6. **OAuth:** Spotify/Supabase redirect'leri mobil deep link — kim yapacak?
7. **Offline:** Gerekli mi? (Recap cache, journey okuma)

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
| `docs/plans/active/admin-panel-ayri-servis-plani.md` | Monorepo `apps/*` precedents |
| `docs/reference/rosso-technical.md` | Stack otoritesi |
| `docs/design/references/ui-referans-ekran-spec.md` | Mobil referans ekranlar |
